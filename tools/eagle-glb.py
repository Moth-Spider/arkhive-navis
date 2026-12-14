# Builds assets/eagle.glb (eagle vision, src/19-eagle-vision.js) from the eagle model Gabriel sent on 14 Dec 2026.
# Runs in Blender with no window, or with the free `bpy` package from PyPI (Blender 5.0.1, Python 3.11):
#   blender -b -P tools/eagle-glb.py -- <Eagle_1_0.fbx> <textures folder> <out.glb>
#   python3.11 tools/eagle-glb.py <Eagle_1_0.fbx> <textures folder> <out.glb>
# The model came already rigged (a 54-bone armature, skinned) with 13 animation clips. This keeps two of them,
# renamed "fly" (wing beats) and "glide", folds the legs back under the tail for flight (each leg turned back
# 80 degrees at the thigh, the front toes curled), drops the rest, and puts the opacity map into the colour
# texture's alpha at 512 x 512, so the file is about 0.7 MB instead of 14.5 MB.
import bpy, sys, os, math, mathutils
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[-3:]
FBX, TEX, OUT = args
TUCK = 80          # how far each leg turns back at the thigh (degrees)
SIZE = 512         # texture size
KEEP = {'Armature|EagleALL_FlyLoop': 'fly', 'Armature|EagleALL_GlideLoop': 'glide'}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=FBX)
arm = bpy.data.objects['Armature']; mesh = bpy.data.objects['U3DMesh']

# colour + opacity -> one RGBA texture
def img(name): return bpy.data.images.load(os.path.join(TEX, 'CH_NPC_MOB_GEagle_A01_MI_IRS_%s.jpeg' % name))
col, op = img('Diffuse'), img('Opacity')
for i in (col, op): i.scale(SIZE, SIZE)
px = np.empty(SIZE * SIZE * 4, np.float32); col.pixels.foreach_get(px)
ao = np.empty(SIZE * SIZE * 4, np.float32); op.pixels.foreach_get(ao)
px[3::4] = ao[0::4]
tex = bpy.data.images.new('eagle', SIZE, SIZE, alpha=True); tex.pixels.foreach_set(px)
tex.filepath_raw = os.path.join(os.path.dirname(os.path.abspath(OUT)), '_eagle_tex.png'); tex.file_format = 'PNG'; tex.save()

# the two flight clips; legs folded for flight
for a in list(bpy.data.actions):
    if a.name in KEEP: a.name = KEEP[a.name]; a.use_fake_user = True
    else: bpy.data.actions.remove(a)
legs = [b.name for b in arm.data.bones if any(k in b.name for k in ('Thigh', 'Calf', 'HorseLink', 'Foot', 'Toe'))]
def posed(bn, R):   # a turn given in the armature's own axes, as a pose-bone rotation
    B = arm.data.bones[bn].matrix_local.to_quaternion(); return B.inverted() @ R @ B
for a in bpy.data.actions:
    for layer in a.layers:
        for strip in layer.strips:
            for cb in strip.channelbags:
                for fc in list(cb.fcurves):
                    if any('"%s"' % n in fc.data_path for n in legs): cb.fcurves.remove(fc)
    arm.animation_data.action = a
    if a.slots: arm.animation_data.action_slot = a.slots[0]
    for bn in legs:
        pb = arm.pose.bones[bn]; pb.rotation_mode = 'QUATERNION'
        if 'Thigh' in bn: q = posed(bn, mathutils.Quaternion((0, 1, 0), math.radians(TUCK)))
        elif 'Toe' in bn and bn[-1] == '0' and 'Toe0' not in bn: q = posed(bn, mathutils.Quaternion((0, 1, 0), math.radians(-60)))
        else: q = mathutils.Quaternion()
        pb.rotation_quaternion = q; pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
        for f in (int(a.frame_range[0]), int(a.frame_range[1])):
            pb.keyframe_insert('rotation_quaternion', frame=f); pb.keyframe_insert('location', frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = a.name; tr.strips.new(a.name, int(a.frame_range[0]), a)
arm.animation_data.action = None

# one UV set, one plain material
me = mesh.data
while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[1])
mat = me.materials[0]; mat.name = 'eagle'; nt = mat.node_tree
for n in list(nt.nodes):
    if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'): nt.nodes.remove(n)
bsdf = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]
tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = tex
nt.links.new(tx.outputs['Color'], bsdf.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], bsdf.inputs['Alpha'])
bsdf.inputs['Roughness'].default_value = .8; bsdf.inputs['Metallic'].default_value = 0

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS',
    export_skins=True, export_morph=False, export_def_bones=True, export_optimize_animation_size=True, export_yup=True, export_tangents=False)
os.remove(tex.filepath_raw)

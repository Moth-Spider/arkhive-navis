# Builds assets/eagle.glb (eagle vision, src/19-eagle-vision.js) from the eagle model Gabriel sent on 14 Dec 2026.
# Runs in Blender with no window, or with the free `bpy` package from PyPI (Blender 5.0.1, Python 3.11):
#   blender -b -P tools/eagle-glb.py -- <Eagle_1_0.fbx> <textures folder> <out.glb>
#   python3.11 tools/eagle-glb.py <Eagle_1_0.fbx> <textures folder> <out.glb>
# The model came already rigged (a 54-bone armature, skinned) with 13 animation clips. This makes a slow "soar"
# clip from it and keeps "fly" (FlyLoop, wing beats), folds the legs up under the belly, drops the rest, and puts
# the opacity map into the colour texture's alpha at 512 x 512, so the file is under 1 MB instead of 14.5 MB.
# Every setting below can be overridden from the environment (TUCK, HORSE, SOAR, ...) to try variants.
import bpy, sys, os, math, mathutils
import numpy as np

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[-3:]
FBX, TEX, OUT = args
# the legs, folded up under the belly for flight: each joint turned about the eagle's left-right axis (degrees; + swings back)
# (Gabriel, 14 Dec 2026: under the body, not pinned back along the tail)
TUCK = float(os.environ.get('TUCK', 15)); CALF = float(os.environ.get('CALF', 0)); HORSE = float(os.environ.get('HORSE', 150)); FOOT = float(os.environ.get('FOOT', -30)); TOE = float(os.environ.get('TOE', -80))
SIZE = 512         # texture size
KEEP = dict(kv.split('=') for kv in os.environ.get('KEEP', 'Armature|EagleALL_FlyLoop=fly').split(','))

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

# a soaring clip, "soar": every clip in the model is a full wingbeat (the tips swing about 50 cm up and down), which read as a pigeon.
# So it takes the moment in the flap where the wing is flattest and fully spread (frame 8 of FlyLoop), and sways it very slightly
# to the next frame and back over SOARS seconds. "fly" (the full flap) is kept for the odd few wingbeats.
SOAR = os.environ.get('SOAR', '8,7'); SOARS = float(os.environ.get('SOARS', 7))
if SOAR:
    f0, f1 = (int(v) for v in SOAR.split(','))
    sc = bpy.context.scene; fps = sc.render.fps / sc.render.fps_base
    g = bpy.data.actions[os.environ.get('SOARSRC', 'Armature|EagleALL_FlyLoop')]; arm.animation_data.action = g
    if g.slots: arm.animation_data.action_slot = g.slots[0]
    poses = []
    for f in (f0, f1):
        sc.frame_set(f); poses.append({pb.name: (pb.location.copy(), pb.rotation_quaternion.copy() if pb.rotation_mode == 'QUATERNION' else pb.rotation_euler.to_quaternion(), pb.scale.copy()) for pb in arm.pose.bones})
    s_act = bpy.data.actions.new('Armature|soar'); arm.animation_data.action = s_act
    n = int(round(SOARS * fps))
    for fr, p in ((1, poses[0]), (1 + n // 2, poses[1]), (1 + n, poses[0])):
        for pb in arm.pose.bones:
            l, q, sz = p[pb.name]; pb.rotation_mode = 'QUATERNION'; pb.location = l; pb.rotation_quaternion = q; pb.scale = sz
            pb.keyframe_insert('location', frame=fr); pb.keyframe_insert('rotation_quaternion', frame=fr)
    KEEP['Armature|soar'] = 'soar'
    KEEP.pop('Armature|EagleALL_GlideLoop', None)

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
                    if not os.environ.get('NOLEG') and any('"%s"' % n in fc.data_path for n in legs): cb.fcurves.remove(fc)
    arm.animation_data.action = a
    if a.slots: arm.animation_data.action_slot = a.slots[0]
    for bn in ([] if os.environ.get('NOLEG') else legs):   # NOLEG=1 keeps the clips' own legs
        pb = arm.pose.bones[bn]; pb.rotation_mode = 'QUATERNION'
        if 'Thigh' in bn: q = posed(bn, mathutils.Quaternion((0, 1, 0), math.radians(TUCK)))
        elif 'Calf' in bn: q = posed(bn, mathutils.Quaternion((0, 1, 0), math.radians(CALF)))
        elif 'HorseLink' in bn: q = posed(bn, mathutils.Quaternion((0, 1, 0), math.radians(HORSE)))
        elif 'Foot' in bn: q = posed(bn, mathutils.Quaternion((0, 1, 0), math.radians(FOOT)))
        elif 'Toe' in bn and bn[-1] == '0' and 'Toe0' not in bn: q = posed(bn, mathutils.Quaternion((0, 1, 0), math.radians(TOE)))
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

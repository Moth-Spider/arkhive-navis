// 19 · Boat slides along rock instead of sticking (Ady, 13 Dec 2026: "if I go close to any place where my boat might get
// stuck, it automatically adjusts the boat without it looking like a glitch, so I can move freely").
// Used by Yanartas (10) and the session islands (11). It keeps foundation 3: every position and heading it accepts is
// tested first with the same footprint test (HITP hull + oars' reach), so the boat is still stopped before rock, never in it.
//   s       the boat state (x, z, h, v, vb, yv)
//   px, pz, h0   where the boat was last frame (known clear)
//   hit(x, z, h) true if the boat at that place and heading would touch rock
// Returns true if it moved the boat (slid or eased), false if the proposed move was already clear.
window.boatSlide = function (s, px, pz, h0, hit) {
  if (!hit(s.x, s.z, s.h)) return false;
  const mx = s.x - px, mz = s.z - pz, L = Math.hypot(mx, mz);
  const back = s.v + s.vb < 0;
  // 1. A turn that would swing the hull or oars into rock: shift the boat a little off the wall so the turn can still happen.
  let H = s.h;
  if (hit(px, pz, H)) {
    const off = boatSlide.free(px, pz, H, hit, 0.35);
    if (off) { px = off[0]; pz = off[1]; } else { H = h0; s.yv = 0; }
  }
  // 2. Slide: turn the move along the wall, the least angle that is clear, keeping the speed that runs along it.
  if (L > 1e-5) {
    const side = s.slideSide || 1;
    for (let k = 1; k <= 6; k++) {
      const a = k * 0.25, c = Math.cos(a);
      for (const sg of [side, -side]) {
        const sn = Math.sin(a) * sg, nx = px + (mx * c - mz * sn) * c, nz = pz + (mx * sn + mz * c) * c;
        if (hit(nx, nz, H)) continue;
        s.x = nx; s.z = nz; s.h = H; s.slideSide = sg;
        const keep = 0.35 + 0.65 * c; s.v *= keep; s.vb *= keep;
        // the bow eases round to follow the wall, a little each frame, only if that heading is clear too
        let ht = Math.atan2(nz - pz, -(nx - px)); if (back) ht += Math.PI;
        let dh = ht - H; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        const he = H + Math.max(-0.035, Math.min(0.035, dh * 0.12));
        if (!hit(nx, nz, he)) s.h = he;
        return true;
      }
    }
  }
  // 3. Head-on into rock (or no move but a blocked turn): stay put, keep the heading that is clear, and let speed die smoothly.
  s.x = px; s.z = pz; s.h = H;
  s.v *= 0.5; s.vb *= 0.5;
  if (Math.abs(s.v) < 0.5) s.v = 0; if (Math.abs(s.vb) < 0.5) s.vb = 0;
  // 4. Already touching (should not happen; if it does, never leave the boat trapped): ease out to the nearest clear spot.
  if (hit(px, pz, H)) {
    const off = boatSlide.free(px, pz, H, hit, 0.6);
    if (off) { s.x = off[0]; s.z = off[1]; }
  }
  return true;
};
// Nearest clear spot to (x, z) at heading h, searched in small rings (at most 3 steps of `step`), or null.
boatSlide.free = function (x, z, h, hit, step) {
  for (let r = 1; r <= 3; r++) for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + (r & 1) * 0.26, nx = x + Math.cos(a) * r * step, nz = z + Math.sin(a) * r * step;
    if (!hit(nx, nz, h)) return [nx, nz];
  }
  return null;
};

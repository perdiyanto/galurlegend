// Akting: lapisan gerak & ekspresi di atas klip dasar. Diterapkan SEBELUM IK, jadi tangan tetap di stang dan kaki tetap di deck.
// Hit Reaction, Skill Activation, Ultimate Activation, aksen dorong/mendarat, dan sifat tiap monster ada di sini.
const { sin, cos, min, max, abs, PI, exp } = Math, clamp = (x, a, b) => min(b, max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), bell = (u) => sin(PI * clamp(u, 0, 1));
export const EXTRA = ['Hit', 'Skill', 'Ultimate']; // animasi tambahan di Studio
// breath: laju napas, sway: goyang kepala, jit: gemetar, bob: pantulan badan, chin: dagu, brow: kemiringan alis dasar (+ garang)
const SELF = {
  blobby: { breath: 2.2, sway: .05, jit: 0, bob: .010, chin: 0, brow: 0 }, flamo: { breath: 4.2, sway: .025, jit: .006, bob: .005, chin: -.03, brow: .10 }, frosty: { breath: 1.5, sway: .06, jit: 0, bob: .005, chin: -.02, brow: -.05 },
  rocky: { breath: 1.2, sway: .018, jit: 0, bob: .003, chin: .04, brow: .06 }, zappy: { breath: 6.5, sway: .03, jit: .022, bob: .007, chin: -.02, brow: 0 }, shadow: { breath: 1.0, sway: .075, jit: 0, bob: .004, chin: .05, brow: .05 },
};
// gaya Ultimate: hip = turun/naik pinggul, spine = condong, head = angguk, tilt, shake = getar, arm = arah kepalan
export const ULT = {
  blobby: { hip: .02, spine: -.10, head: -.30, tilt: .10, shake: 0, arm: [-.62, .72, .25] }, flamo: { hip: -.02, spine: .10, head: -.34, tilt: 0, shake: .02, arm: [-.35, .92, .30] }, frosty: { hip: .015, spine: -.08, head: -.22, tilt: -.12, shake: 0, arm: [-.75, .62, .15] },
  rocky: { hip: -.03, spine: .12, head: -.16, tilt: 0, shake: .012, arm: [-.42, .88, .10] }, zappy: { hip: .025, spine: -.06, head: -.40, tilt: 0, shake: .055, arm: [-.20, .96, .20] }, shadow: { hip: -.01, spine: .06, head: .02, tilt: .16, shake: 0, arm: [-.80, .52, .32] },
};
const FACE = { // brow [naik, miring], mulut [lebar, buka], lid (0 terbuka)
  calm: [0, 0, 1, 1, 0], focus: [-.006, .14, .96, .85, .16], joy: [.012, -.10, 1.16, 1.35, .05], scare: [.020, -.26, .72, 1.25, -.05], pain: [-.012, -.30, 1.05, .55, .55], rage: [-.012, .34, 1.14, 1.5, .10], smirk: [-.004, .10, 1.14, .75, .24],
};
const BONES = ['Hips', 'Spine', 'Chest', 'Head', 'Mouth', 'EyeL', 'EyeR', 'LidL', 'LidR', 'BrowL', 'BrowR', 'Drip1', 'Drip2', 'EarL', 'EarR', 'Tail', 'UpperArmL', 'LowerArmL', 'HandL', 'UpperArmR', 'LowerArmR', 'HandR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR', 'Steer', 'Lean', 'Scooter'];

export function makeActing(r) {
  const n = r.n, S = SELF[r.data.id], U = ULT[r.data.id], face = [...FACE.calm], save = BONES.map((b) => n[b] && [n[b], n[b].position.clone(), n[b].quaternion.clone(), n[b].scale.clone()]).filter(Boolean), wheels = [n.WheelFront, n.WheelRear].map((w) => [w, w.position.y]);
  let t = Math.random() * 9, hit = 9, hitDur = .6, side = 1, joy = 0, landed = 9, landK = 0, sus = 0, susV = 0, look = 0, fresh = true, gust = 0;
  return {
    get hit() { return hit < hitDur ? 1 - hit / hitDur : 0; }, get face() { return face; }, get sus() { return sus; },
    react(k = 1) { hit = 0; hitDur = .45 + .25 * k; side = -side; susV += 1.1; }, cheer(sec = 1) { joy = max(joy, sec); },
    // Mixer three.js hanya menulis nilai yang berubah; kembalikan dulu hasil klip agar tambahan tidak menumpuk
    before() { if (fresh) return; for (const [b, p, q, s] of save) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); } },
    after() { fresh = false; for (const [b, p, q, s] of save) { p.copy(b.position); q.copy(b.quaternion); s.copy(b.scale); } },
    event(e) { if (e.type === 'land') { landed = 0; landK = clamp(e.impact / 5, .25, 1); susV += 1.2 * landK + .4; } if (e.type === 'push') gust = 1; if (e.type === 'bump') this.react(.5); if (e.type === 'jump') susV -= .8; },
    apply(dt, cw, big, u) {
      t += dt; hit += dt; landed += dt; joy -= dt; gust = max(0, gust - dt * 2.6); const W = r.w, g = 1 - W.Fall; if (g < .02) { sus = susV = 0; return; }
      const v = r.speed, still = W.Idle * g, m = r.motor, H = hit < hitDur ? hit / hitDur : 1, h = bell(H) * g, L = landed < .4 ? bell(landed / .4) * landK * g : 0, jit = (S.jit + (cw && big ? U.shake : 0) * cw) * g, j1 = jit * sin(t * 61), j2 = jit * sin(t * 47 + 1);
      const ub = big ? U : { hip: 0, spine: -.05, head: .10, tilt: .05 }, br = sin(t * S.breath), c = cw * g, wind = big ? bell(u * 1.4) : bell(u * 1.8);
      n.Hips.position.y += (S.bob * br * (.4 + still * .6)) * g + ub.hip * c * wind - .028 * L - .015 * h + j1 * .12; n.Hips.position.z -= .02 * h;
      n.Spine.rotation.x += .02 * br * g + ub.spine * c * wind + .12 * L - .13 * h; n.Chest.rotation.z += side * .12 * h + ub.tilt * .5 * c; n.Chest.rotation.x += .05 * gust * g;
      n.Head.rotation.x += S.chin * g + (ub.head * c) + .16 * L + (.30 * h * (H < .3 ? -1 : .6)) + j1 - .05 * gust * g; n.Head.rotation.z += S.sway * sin(t * S.breath * .5) * (.3 + .7 * still) * g + side * -.26 * h + ub.tilt * c + j2; n.Head.rotation.y += side * .20 * h * cos(H * 9);
      // ekspresi: dari keadaan yang sedang terjadi
      const spun = m && r.preview === null && m.fx && m.fx.grip < .5, F = h > .05 || spun ? 'pain' : c > .3 ? (big ? 'rage' : 'smirk') : W.Falling > .5 ? 'scare' : W.Jump > .4 || joy > 0 ? 'joy' : W.Push > .4 || W.Brake > .4 ? 'focus' : 'calm', T = FACE[F];
      for (let i = 0; i < 5; i++) face[i] = damp(face[i], T[i], 13, dt); if (W.Victory + W.Defeat < .5) { n.Mouth.scale.x *= face[2]; n.Mouth.scale.y *= face[3]; }
      look = damp(look, clamp(r.steer, -1, 1) * .24, 8, dt); for (const [s, S1] of [[1, 'L'], [-1, 'R']]) { n['Brow' + S1].position.y += face[0]; n['Brow' + S1].rotation.z += s * (face[1] + S.brow) * g; n['Lid' + S1].rotation.x += face[4] * 1.3; n['Eye' + S1].rotation.y += look * g * (1 - still); }
      if (abs(v) > 6) { n.EarL.rotation.z += .05 * sin(t * 24); n.EarR.rotation.z -= .05 * sin(t * 24 + 1); } n.Tail.rotation.y += .2 * sin(t * (4 + abs(v))) * g;
      // suspensi kecil: badan skuter turun, roda tetap menapak
      susV += (-sus * 260 - susV * 17) * dt; sus = clamp(sus + susV * dt * .6, -.004, .011); const s0 = sus * g; n.Scooter.position.y -= s0; for (const [w, y] of wheels) w.position.y = y + s0;
    },
  };
}

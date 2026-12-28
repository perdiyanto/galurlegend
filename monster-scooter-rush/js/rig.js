// Ukuran rig dan solver IK. Dipakai bersama oleh tools/build-model.mjs (saat
// membuat klip animasi) dan game.js (menjaga tangan & kaki tetap menempel).
// Satuan meter. Depan = +Z, atas = +Y, kiri karakter = +X.

export const LEG = { upper: 0.195, lower: 0.195 };
export const ARM = { upper: 0.17, lower: 0.165, grip: 0.05 }; // grip: pergelangan -> pusat genggaman
export const RAKE = -14 * Math.PI / 180;                      // kemiringan tiang kemudi
export const SCOOTER = {
  wheelR: 0.085, rear: [0, 0.085, -0.40], front: [0, 0.085, 0.40],
  deckTop: 0.085, bar: 0.68, gripX: 0.205,
};
export const ANKLE = 0.065;                                   // tinggi pergelangan kaki dari telapak
// Kaki tumpuan (kiri) di atas deck, relatif terhadap node Scooter.
export const STANCE = [0.012, SCOOTER.deckTop + ANKLE, 0.03];

/* ukuran bawaan di atas = Blobby */
export function makeIK(THREE, body = { arm: ARM, leg: LEG }) { // body: ukuran lengan & kaki monster
  const { arm: ARM, leg: LEG } = body;
  const V = () => new THREE.Vector3();
  const root = V(), dir = V(), pole = V(), mid = V(), up = V(), lo = V(), x = V(), y = V(), z = V();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pq = new THREE.Quaternion();

  // Arahkan tulang: sumbu Y lokal = yDir, sumbu X lokal sedekat mungkin dengan xHint.
  function setWorldBasis(bone, yDir, xHint) {
    y.copy(yDir).normalize();
    x.copy(xHint).addScaledVector(y, -xHint.dot(y)).normalize();
    z.crossVectors(x, y);
    m.makeBasis(x, y, z);
    setWorldQuat(bone, q.setFromRotationMatrix(m));
  }
  function setWorldQuat(bone, wq) {
    bone.parent.matrixWorld.decompose(tp, pq, ts);
    bone.quaternion.copy(pq.invert().multiply(wq));
    bone.updateWorldMatrix(false, true);
  }
  const tp = V(), ts = V(), n = V();

  // IK dua tulang. target & poleDir dalam ruang dunia.
  function twoBone(upper, lower, l1, l2, target, poleDir) {
    root.setFromMatrixPosition(upper.matrixWorld);
    dir.subVectors(target, root);
    const d = Math.min(Math.max(dir.length(), Math.abs(l1 - l2) + 1e-3), (l1 + l2) * 0.999);
    dir.normalize();
    pole.copy(poleDir).addScaledVector(dir, -poleDir.dot(dir)).normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    mid.copy(root).addScaledVector(dir, a).addScaledVector(pole, h);
    n.crossVectors(pole, dir).normalize();
    up.subVectors(mid, root);
    lo.copy(root).addScaledVector(dir, d).sub(mid);
    setWorldBasis(upper, up, n);
    setWorldBasis(lower, lo, n);
  }

  const wrist = V(), sh = V(), bar = V(), ap = V(), g = V(), ep = V();
  // Tempelkan tangan ke stang. side: +1 kiri, -1 kanan. w: 0..1 campuran dari pose klip.
  function gripHand(b, S, side, steer, w = 1) {
    if (w <= 0) return;
    const [ua, la, ha] = [b['UpperArm' + S], b['LowerArm' + S], b['Hand' + S]];
    const old = [ua.quaternion.clone(), la.quaternion.clone(), ha.quaternion.clone()];
    g.set(side * SCOOTER.gripX, SCOOTER.bar, 0).applyMatrix4(steer.matrixWorld);
    bar.set(-1, 0, 0).transformDirection(steer.matrixWorld);
    sh.setFromMatrixPosition(ua.matrixWorld);
    ap.subVectors(g, sh); ap.addScaledVector(bar, -ap.dot(bar)).normalize();
    wrist.copy(g).addScaledVector(ap, -ARM.grip);
    ep.set(side * 0.9, -0.8, -0.35).transformDirection(b.Chest.matrixWorld);
    twoBone(ua, la, ARM.upper, ARM.lower, wrist, ep);
    setWorldBasis(ha, ap, bar);
    if (w < 1) {
      [ua, la, ha].forEach((o, i) => o.quaternion.slerpQuaternions(old[i], o.quaternion.clone(), w));
      ua.updateWorldMatrix(false, true);
    }
  }
  // Bila lengan tidak sampai ke grip (mis. dorong sambil belok), geser pinggul ke arah stang.
  const over = V(), hp = V();
  function reachGrips(b, steer, w = 1, wR = 1) { // wR: 0 = tangan kanan sedang lepas
    for (let it = 0; it < 3; it++) for (const [S, side] of [['L', 1], ['R', -1]]) {
      if (side < 0 && wR <= 0) continue;
      g.set(side * SCOOTER.gripX, SCOOTER.bar, 0).applyMatrix4(steer.matrixWorld);
      bar.set(-1, 0, 0).transformDirection(steer.matrixWorld);
      sh.setFromMatrixPosition(b['UpperArm' + S].matrixWorld);
      ap.subVectors(g, sh); ap.addScaledVector(bar, -ap.dot(bar)).normalize();
      over.copy(g).addScaledVector(ap, -ARM.grip).sub(sh);
      const ex = over.length() - (ARM.upper + ARM.lower) * 0.985;
      if (ex <= 0) continue;
      hp.setFromMatrixPosition(b.Hips.matrixWorld).addScaledVector(over.normalize(), ex * w * (side < 0 ? wR : 1));
      b.Hips.position.copy(b.Hips.parent.worldToLocal(hp)); b.Hips.updateWorldMatrix(false, true);
    }
  }
  const kp = V();
  function placeFoot(b, S, side, target, footQuat, w = 1) {
    if (w <= 0) return;
    const [ul, ll, f] = [b['UpperLeg' + S], b['LowerLeg' + S], b['Foot' + S]];
    const old = [ul.quaternion.clone(), ll.quaternion.clone(), f.quaternion.clone()];
    kp.set(side * 0.22, 0.1, 1).transformDirection(b.Hips.matrixWorld);
    twoBone(ul, ll, LEG.upper, LEG.lower, target, kp);
    setWorldQuat(f, footQuat);
    if (w < 1) {
      [ul, ll, f].forEach((o, i) => o.quaternion.slerpQuaternions(old[i], o.quaternion.clone(), w));
      ul.updateWorldMatrix(false, true);
    }
  }
  return { reachGrips, twoBone, gripHand, placeFoot, setWorldQuat, setWorldBasis };
}

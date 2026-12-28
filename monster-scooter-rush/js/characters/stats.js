// Statistik karakter -> setelan ScooterMotor. Ubah STEP untuk memperbesar/memperkecil perbedaan antar monster.
export const STATS = [['speed', 'Kecepatan'], ['acceleration', 'Akselerasi'], ['handling', 'Kendali'], ['stability', 'Stabilitas']];
export const NEUTRAL = 5, STEP = { speed: .010, acceleration: .028, handling: .022, stability: .045 };
export const factor = (stats, key) => 1 + ((stats?.[key] ?? NEUTRAL) - NEUTRAL) * STEP[key];
export function applyStats(tune, stats) {
  const f = (k) => factor(stats, k);
  return { ...tune,
    maxSpeed: tune.maxSpeed * f('speed'), airDrag: tune.airDrag / f('speed') ** 2,
    pushGain: tune.pushGain * f('acceleration'),
    turn: tune.turn * f('handling'), steerResponse: tune.steerResponse * f('handling'),
    crashSpeed: tune.crashSpeed * f('stability'), crashRate: tune.crashRate * f('stability'), roughDrag: tune.roughDrag / f('stability'), mass: (tune.mass ?? 1) * f('stability') };
}

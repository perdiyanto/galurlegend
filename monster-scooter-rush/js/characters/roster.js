// Data karakter: satu-satunya sumber identitas, model, animasi, statistik, material, dan ukuran tubuh.
// Menambah monster = menambah satu entri di sini + satu bentuk di tools/monsters.mjs.
// stats 1..10, 5 = netral (lihat stats.js). body = ukuran rig dalam meter, dipakai IK agar tangan & kaki pas di skuter;
// back/headUp menggeser badan ke belakang & menegakkan kepala supaya monster besar tidak menyentuh stang.
export const CLIP_NAMES = ['Idle', 'Push', 'Ride', 'TurnLeft', 'TurnRight', 'Brake', 'Jump', 'Falling', 'Landing', 'Reverse', 'Fall', 'Victory', 'Defeat'];
const arm = (upper, lower) => ({ upper, lower, grip: .05 }), leg = (upper, lower) => ({ upper, lower });

const define = (id, name, trait, stats, materials, body) => ({
  id, name, trait, stats, materials, body,
  model: { lite: `assets/monsters/${id}.glb`, hd: `assets/monsters/${id}-hd.glb` }, // lite berisi klip animasi
  icon: `assets/icons/${id}.png`,
  animation: { clips: CLIP_NAMES, source: 'lite' },
});
export const CHARACTERS = [
  define('blobby', 'Blobby', 'Seimbang', { speed: 5, acceleration: 5, handling: 5, stability: 5 }, { accent: '#16b8a6', rim: [.45, 1, .85], rimPower: .32 }, { arm: arm(.17, .165), leg: leg(.195, .195), knee: .05, seat: 0 }),
  define('flamo', 'Flamo', 'Cepat', { speed: 7, acceleration: 6, handling: 4, stability: 3 }, { accent: '#ff5a2c', rim: [1, .75, .25], rimPower: .40 }, { arm: arm(.172, .167), leg: leg(.198, .198), knee: .045, seat: -.01 }),
  define('frosty', 'Frosty', 'Tenang', { speed: 4, acceleration: 4, handling: 6, stability: 6 }, { accent: '#6cc8f5', rim: [.85, .97, 1], rimPower: .34 }, { arm: arm(.178, .172), leg: leg(.188, .188), knee: .05, seat: .02, back: -.030, headUp: .03 }),
  define('rocky', 'Rocky', 'Kuat', { speed: 5, acceleration: 3, handling: 4, stability: 8 }, { accent: '#8d8a9c', rim: [.9, .88, 1], rimPower: .18 }, { arm: arm(.19, .184), leg: leg(.202, .202), knee: .066, seat: .015, back: -.055, headUp: .04 }),
  define('zappy', 'Zappy', 'Energik', { speed: 4, acceleration: 7, handling: 6, stability: 3 }, { accent: '#ffc917', rim: [1, .95, .5], rimPower: .26 }, { arm: arm(.168, .163), leg: leg(.186, .186), knee: .043, seat: -.01 }),
  define('shadow', 'Shadow', 'Misterius', { speed: 6, acceleration: 4, handling: 6, stability: 4 }, { accent: '#7a4be0', rim: [.72, .5, 1], rimPower: .75 }, { arm: arm(.182, .176), leg: leg(.212, .212), knee: .04, seat: 0 }),
];
export const character = (id) => { const c = CHARACTERS.find((x) => x.id === id); if (!c) throw new Error('Karakter tidak dikenal: ' + id); return c; };

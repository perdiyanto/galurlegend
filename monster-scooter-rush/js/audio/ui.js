// Suara menu: satu pendengar untuk semua tombol.
import { audio } from './manager.js';
import { speak } from './race.js';
// tombol -> suara; yang pertama cocok dipakai. null = tombol itu punya suaranya sendiri
const TABLE = [['[data-hold], #gbody .main, #confirm, #pause, #snd, #paudio, #resume, #yes, #areset, #mute, #quit, #aback', null], ['[data-start]', 'UI/race_start'], ['[data-monster], #cast button', 'UI/character'], ['[data-scooter]', 'UI/scooter'], ['#maps button', 'UI/track'], ['#hback, #menu, #rmenu, #no', 'UI/back'], ['[data-go]', 'UI/open'], ['button', 'UI/press']];
export function initUiSound() {
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (!b || b.disabled) return; const hit = TABLE.find(([s]) => b.matches(s)); if (hit?.[1]) audio.play(hit[1]); if (b.dataset.monster) speak(b.dataset.monster, 'idle', { force: true, delay: .1 }); }, true);
}

/* GENERADO por tools/extraer_simulacion.py desde el juego original 1.2.0. No editar a mano: ver CAMBIOS.md */

const W = 240, H = 160, HUD = 18, T = 16, COLS = 15, ROWS = 9, PLAY_H = H - HUD;

const DOWN = 0, UP = 1, LEFT = 2, RIGHT = 3;
const DX = [0, 0, -1, 1], DY = [1, -1, 0, 0], OPP = [UP, DOWN, RIGHT, LEFT];

function seeded(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

const hash = (x, y, s = 0) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y, size, s) {
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  return (hash(i, j, s) * (1 - p) + hash(i + 1, j, s) * p) * (1 - q) + (hash(i, j + 1, s) * (1 - p) + hash(i + 1, j + 1, s) * p) * q;
}

/* ==================== Audio ==================== */
const audio = { ac: null, out: null, music: null, noise: null, muted: false, zone: '', step: 0, wait: 0 };
function initAudio() {
  if (audio.ac) { if (audio.ac.state === 'suspended') audio.ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ac = audio.ac = new AC();
  audio.out = ac.createGain(); audio.out.gain.value = audio.muted ? 0 : 0.35; audio.out.connect(ac.destination);
  audio.music = ac.createGain(); audio.music.gain.value = 0.32; audio.music.connect(audio.out);
  audio.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = audio.noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function envelope(at, dur, vol, bus) {
  const g = audio.ac.createGain();
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  g.connect(bus || audio.out);
  return g;
}
function tone(from, to, dur, vol = 0.4, delay = 0, type = 'square', bus = null) {
  if (!audio.ac) return;
  const at = audio.ac.currentTime + delay, o = audio.ac.createOscillator();
  o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + dur);
  o.connect(envelope(at, dur, vol, bus)); o.start(at); o.stop(at + dur);
}
function hiss(freq, dur, vol) {
  if (!audio.ac) return;
  const at = audio.ac.currentTime, s = audio.ac.createBufferSource(), f = audio.ac.createBiquadFilter();
  s.buffer = audio.noise; f.type = 'bandpass'; f.frequency.value = freq;
  s.connect(f); f.connect(envelope(at, dur, vol)); s.start(at); s.stop(at + dur);
}
const hz = n => 440 * 2 ** ((n - 69) / 12);
const melody = (notes, step, vol, type) => notes.forEach((n, i) => { if (n) tone(hz(n), hz(n), step * 1.6, vol, i * step, type); });
const sfx = {
  step: () => hiss(420, 0.05, 0.25),
  gallop: () => { hiss(260, 0.06, 0.7); tone(120, 70, 0.05, 0.3, 0.07); },
  alarm: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 660 : 990, i % 2 ? 640 : 970, 0.11, 0.4, i * 0.12); },
  thrust: () => { hiss(2600, 0.1, 0.5); tone(700, 180, 0.09, 0.15); },
  club: () => { hiss(300, 0.18, 1); tone(160, 45, 0.2, 0.6, 0, 'triangle'); },
  hit: () => { hiss(800, 0.12, 0.9); tone(260, 70, 0.13, 0.4); },
  shot: () => { hiss(1400, 0.16, 1); tone(180, 50, 0.12, 0.4); },
  cannon: () => { hiss(200, 0.4, 1.4); tone(90, 30, 0.4, 0.7, 0, 'triangle'); },
  thunder: () => { hiss(140, 0.9, 1.8); hiss(900, 0.2, 0.8); },
  splash: () => hiss(1100, 0.35, 0.7),
  talk: () => tone(620, 580, 0.025, 0.1),
  ok: () => tone(880, 1100, 0.07, 0.2),
  bad: () => tone(170, 110, 0.2, 0.35),
  item: () => melody([67, 72, 76, 79], 0.08, 0.25),
  horn: () => melody([60, 60, 67, 67, 72], 0.14, 0.4, 'sawtooth'),
  lose: () => melody([64, 62, 59, 52], 0.17, 0.3),
  clear: () => melody([67, 67, 72, 0, 71, 72, 76], 0.11, 0.3),
  join: () => melody([60, 64, 67, 72, 67, 72, 76, 79], 0.1, 0.32),
  level: () => melody([72, 76, 79, 84], 0.07, 0.28),
  bow: () => { hiss(3200, 0.07, 0.35); tone(900, 420, 0.07, 0.12); },
  bark: () => { tone(420, 220, 0.09, 0.3); tone(380, 200, 0.09, 0.3, 0.16); },
  victory: () => melody([60, 64, 67, 72, 0, 67, 72, 76, 0, 74, 72, 74, 76, 79, 79, 84], 0.15, 0.35)
};
/* Música por zona: s = cuadros por paso, l = melodía, b = bajo (notas MIDI, 0 = silencio) */
const MUSIC = {
  title: { s: 13, l: [69, 0, 72, 74, 76, 0, 0, 74, 72, 0, 69, 0, 67, 0, 0, 0, 69, 0, 72, 74, 76, 0, 79, 0, 76, 74, 72, 0, 74, 0, 0, 0], b: [45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 50, 0, 40, 0, 47, 0] },
  night: { s: 20, l: [64, 0, 0, 0, 67, 0, 65, 0, 64, 0, 0, 0, 59, 0, 0, 0], b: [40, 0, 0, 0, 0, 0, 41, 0, 40, 0, 0, 0, 0, 0, 35, 0] },
  town: { s: 12, l: [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 74, 0, 71, 0, 0, 0, 72, 0, 76, 0, 79, 81, 79, 0, 76, 74, 71, 0, 72, 0, 0, 0], b: [48, 0, 55, 0, 52, 0, 55, 0, 53, 0, 50, 0, 43, 0, 47, 0] },
  field: { s: 11, l: [67, 0, 69, 71, 74, 0, 71, 0, 69, 0, 67, 0, 64, 0, 0, 0, 67, 0, 69, 71, 74, 0, 76, 0, 74, 0, 71, 0, 69, 0, 0, 0], b: [43, 0, 50, 0, 47, 0, 50, 0, 40, 0, 47, 0, 38, 0, 45, 0] },
  camp: { s: 15, l: [57, 0, 60, 0, 64, 0, 62, 60, 57, 0, 55, 0, 57, 0, 0, 0], b: [33, 0, 33, 45, 33, 0, 33, 45, 31, 0, 31, 43, 33, 0, 33, 45] },
  battle: { s: 8, l: [69, 0, 69, 72, 0, 69, 74, 0, 72, 0, 69, 67, 0, 69, 0, 0, 69, 0, 69, 72, 0, 74, 76, 0, 74, 0, 72, 69, 0, 67, 69, 0], b: [45, 45, 0, 45, 43, 43, 0, 43, 41, 41, 0, 41, 43, 43, 40, 40] },
  fiesta: { s: 9, l: [67, 0, 67, 72, 0, 72, 76, 0, 74, 0, 72, 0, 74, 0, 67, 0, 69, 0, 69, 72, 0, 72, 77, 0, 76, 0, 74, 0, 72, 0, 0, 0], b: [48, 55, 48, 55, 48, 55, 43, 55, 41, 53, 41, 53, 43, 55, 48, 48] },
  sad: { s: 18, l: [69, 0, 67, 0, 64, 0, 0, 0, 65, 0, 64, 0, 60, 0, 0, 0, 62, 0, 64, 0, 65, 0, 64, 62, 60, 0, 59, 0, 57, 0, 0, 0], b: [33, 0, 0, 40, 41, 0, 0, 36, 38, 0, 0, 45, 40, 0, 0, 40] },
  boss: { s: 7, l: [64, 65, 64, 0, 70, 0, 69, 0, 64, 65, 64, 0, 62, 0, 61, 0, 64, 65, 64, 0, 71, 0, 72, 0, 70, 69, 65, 0, 64, 0, 0, 0], b: [40, 0, 40, 40, 0, 40, 41, 0, 40, 0, 40, 40, 0, 40, 46, 45] }
};
function updateMusic(zone) {
  if (!audio.ac) return;
  if (zone !== audio.zone) { audio.zone = zone; audio.step = 0; audio.wait = 20; }
  if (!zone || audio.wait-- > 0) return;
  const m = MUSIC[zone], l = m.l[audio.step % m.l.length], b = m.b[audio.step % m.b.length], d = m.s / 60;
  if (l) tone(hz(l), hz(l), d * 1.8, 0.3, 0, 'square', audio.music);
  if (b) tone(hz(b), hz(b), d * 1.7, 0.7, 0, 'triangle', audio.music);
  audio.step++; audio.wait = m.s - 1;
}
/* La música se detiene cuando la pestaña o la app quedan ocultas */
document.addEventListener('visibilitychange', () => { if (audio.ac) audio.ac[document.hidden ? 'suspend' : 'resume'](); });

/* ==================== Reglas ==================== */
const WEAPONS = {
  vara: { reach: 16, width: 10, dmg: 3, time: 16, label: 'vara' },
  lanza: { reach: 20, width: 10, dmg: 4, time: 16, label: 'lanza' },
  maza: { reach: 15, width: 20, dmg: 7, time: 24, label: 'maza' },
  lazo: { reach: 32, width: 12, dmg: 3, time: 20, label: 'lazo', dismount: true },
  espada: { reach: 12, width: 10, dmg: 4, time: 16, label: 'espada' },
  zarpa: { reach: 6, width: 10, dmg: 3, time: 14, label: 'zarpa' },
  punos: { reach: 8, width: 14, dmg: 3, time: 14, label: 'zarpa', stun: 45 }
};
const LEVELS = [
  { name: 'Very easy', note: ['Para disfrutar la historia.', 'Los golpes casi no duelen.'], hp: 0.5, dmg: 0.35, pace: 1.7, time: 1.6, see: 0.6, extra: -1, muday: 5 },
  { name: 'Easy', note: ['Un viaje tranquilo.', 'Ideal para la primera vez.'], hp: 0.75, dmg: 0.6, pace: 1.3, time: 1.3, see: 0.8, extra: 0, muday: 4 },
  { name: 'Normal', note: ['La aventura como fue pensada.', 'Hay que usar la cabeza.'], hp: 1, dmg: 1, pace: 1, time: 1, see: 1, extra: 0, muday: 3 },
  { name: 'Hard', note: ['Más enemigos y más rápidos.', 'Cuida a tus compañeros.'], hp: 1.25, dmg: 1.35, pace: 0.85, time: 0.88, see: 1.15, extra: 1, muday: 2 },
  { name: 'Very hard', note: ['Solo para toquis de guerra.', 'Cada error se paga caro.'], hp: 1.5, dmg: 1.75, pace: 0.7, time: 0.78, see: 1.3, extra: 1, muday: 1 }
];
/* ch = capítulo en que se une (contado desde 0) */
const MATES = {
  nancu: { name: 'Ñancu', look: 'nancu', ch: 7, hp: 22, bow: 'arrow', skill: 'Flechero: dispara de lejos.', talk: ['¿Te acuerdas del árbol grande de Andalién? Desde ahí aprendí a apuntar.', 'Mis flechas cantan. Las de ellos truenan. Prefiero las mías.', 'Yo cuido tu espalda, tú mira hacia adelante.'] },
  tucapel: { name: 'Tucapel', look: 'tucapel', ch: 10, hp: 40, weapon: 'maza', speed: 0.55, skill: 'Maza: lento, pero demoledor.', talk: ['¿Cuándo peleamos? Ya hablamos demasiado.', 'Mi destino lo hago yo, a golpes de maza.', 'No le temo a nada que pueda caerse.'] },
  chillican: { name: 'Chillicán', look: 'chillican', ch: 10, hp: 48, weapon: 'lanza', skill: 'Veterano: aguanta más que nadie.', talk: ['Un ejército descansado vale por tres.', 'He visto a muchos jefes gritar. Tú escuchas. Sigue así.', 'La fuerza sin justicia se nos vuelve en contra.'] },
  trewa: { name: 'Trewa', look: 'trewa', ch: 12, hp: 24, weapon: 'zarpa', speed: 0.95, dog: true, skill: 'Perro: rápido, muerde primero.', talk: ['¡Guau! Trewa mueve la cola.', 'Trewa olfatea el viento y gruñe hacia el norte.', 'Trewa te trae un palo. Es un buen palo.'] },
  millaray: { name: 'Millaray', look: 'millaray', ch: 15, hp: 32, weapon: 'lanza', speed: 0.75, skill: 'Lanza veloz: ataca sin pausa.', rest: 45, talk: ['Mi batallón no espera permiso para pelear.', 'Quien cuida la siembra también cuida la guerra.', 'Mi nombre es flor de oro, pero prefiero la lanza.'] },
  guacolda: { name: 'Guacolda', look: 'guacolda', ch: 16, hp: 32, weapon: 'lanza', heal: true, skill: 'Cura al grupo en combate.', talk: ['Aquella noche en Santiago olía a naranjos. ¿Te acuerdas?', 'Déjame ver ese hombro. Siempre es el mismo hombro.', 'Donde vayas voy.'] },
  rengo: { name: 'Rengo', look: 'rengo', ch: 17, hp: 44, weapon: 'punos', speed: 0.65, skill: 'Luchador: aturde al enemigo.', talk: ['¿Otra vuelta de lucha? Esta vez te gano.', 'Las armas se rompen. Los brazos se acostumbran.', 'Si alguien te molesta, me lo pasas.'] },
  orompello: { name: 'Orompello', look: 'orompello', ch: 17, hp: 34, weapon: 'espada', speed: 0.85, rest: 40, skill: 'Ágil: entra y sale del combate.', talk: ['¿Viste la celada? Me queda perfecta.', 'Leucotón lanza bien. No se lo digas.', 'Pierdo mal, lo sé. Por eso entreno.'] },
  leucoton: { name: 'Leucotón', look: 'leucoton', ch: 17, hp: 34, bow: 'dart', skill: 'Dardos: pocos, pero muy fuertes.', talk: ['Un dardo, un problema menos.', 'Orompello es rápido. Cuando se calme, será grande.', 'El viento avisa. Hay que escucharlo.'] }
};
const FOES = {
  soldado: { look: 'soldado', hp: 12, speed: 0.5, ai: 'melee', xp: 4 },
  capitan: { look: 'capitan', hp: 40, speed: 0.55, ai: 'boss', boss: true, name: 'Capitán', xp: 16 },
  jinete: { look: 'soldado', hp: 9, speed: 0.8, ai: 'rider', mount: true, xp: 6 },
  gomez: { look: 'capitan', hp: 34, speed: 0.9, ai: 'rider', mount: true, boss: true, name: 'Gómez de Almagro', xp: 18 },
  arcabucero: { look: 'arcabucero', hp: 8, speed: 0.4, ai: 'shooter', xp: 5 },
  canon: { look: 'cannon', hp: 12, speed: 0, ai: 'cannon', fixed: true, xp: 5 },
  dummy: { look: 'dummy', hp: 6, speed: 0, ai: 'idle', fixed: true, xp: 1 },
  puma: { look: 'puma', hp: 5, speed: 0.6, ai: 'puma', weapon: 'zarpa', windup: 50, rest: 90, xp: 3 },
  perro: { look: 'perro', hp: 6, speed: 0.85, ai: 'melee', weapon: 'zarpa', windup: 26, rest: 60, xp: 3 },
  guardia: { look: 'soldado', hp: 1, speed: 0.5, ai: 'patrol', xp: 0 },
  rival: { look: 'tucapel', hp: 34, speed: 0.6, ai: 'boss', boss: true, spar: true, xp: 14 },
  valdivia: { look: 'valdivia', hp: 80, speed: 0.6, ai: 'boss', boss: true, name: 'Pedro de Valdivia', xp: 40 },
  villagra: { look: 'villagra', hp: 105, speed: 0.65, ai: 'boss', boss: true, pistol: true, name: 'Francisco de Villagra', xp: 60 }
};

/* ==================== Partida guardada y estado ==================== */
const SAVE_KEY = 'lautaro-64';
const save = { diff: 2, best: 0, started: false, lvl: 1, xp: 0, active: [], muday: 3, rival: 'orompello' };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { save.started = false; }
function store() { if (game.arena) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { save.volatile = true; } }
const D = () => LEVELS[save.diff];

const game = {
  state: 'TITLE', chapter: 0, scene: 0, frame: 0, cursor: 0, menu: 0, back: 'TITLE', pick: 2, map: [], layers: [], actors: [], npcs: [], items: [], shots: [], fx: [], hazards: [], bushes: [],
  player: null, steed: null, trail: [], joined: [], task: 0, ts: {}, check: null, dialog: null, fade: null, toast: null, alert: 0, dying: 0, reason: '', scroll: 0, shake: 0, flash: 0,
  bolt: null, escaped: 0, broken: false, rally: 0, hornWait: 0, lazy: 0, card: 0, pause: null, cam: { x: 0, y: 0 }
};
const etapa = ch => game.arena ? arenaActual : STORY[ch];
const chapter = () => etapa(game.chapter);
const step = () => chapter().steps[game.task];
/* Propiedad vigente: la fija un paso de la misma escena, la escena o el capítulo */
function cur(name) {
  const c = chapter();
  for (let i = game.task; i >= 0; i--) {
    if (name in c.steps[i]) return c.steps[i][name];
    if ('scene' in c.steps[i]) break;
  }
  const s = c.scenes[game.scene];
  return name in s ? s[name] : c[name];
}
const foes = () => game.actors.filter(a => a.team === 'foe' && a.hp > 0);
const puff = (x, y, kind = 'hit') => game.fx.push({ x, y, t: 14, kind });
const number = (x, y, val, color) => game.fx.push({ x, y, t: 34, kind: 'num', val: String(val), color });
const toast = msg => { if (msg) game.toast = { msg, t: 230 }; };
const mapW = () => game.map[0].length * T, mapH = () => game.map.length * T;

/* ==================== Compañeros y experiencia ==================== */
const team = () => Object.keys(MATES).filter(id => (MATES[id].ch < game.chapter || game.joined.includes(id)) && !(['orompello', 'leucoton'].includes(id) && id !== save.rival));
function activeMates() {
  const all = team(), on = save.active.filter(id => all.includes(id));
  return on.length || !all.length || save.active.includes('ninguno') ? on.slice(0, 3) : all.slice(-3);
}
function spawnMates() {
  game.actors = game.actors.filter(a => !a.mate);
  if (cur('solo')) return;
  activeMates().forEach((id, i) => {
    const m = new Ally(MATES[id].look, 0, 0, MATES[id]);
    const [dx, dy] = [[-14, 0], [14, 0], [0, 14]][i], { x, y } = game.player, free = !blocked(game.player, x + dx, y + dy);
    Object.assign(m, { x: free ? x + dx : x, y: free ? y + dy : y, mate: id, place: i });
    game.actors.push(m);
  });
}
function join(id) {
  if (!game.joined.includes(id)) game.joined.push(id);
  save.active = [id, ...activeMates().filter(o => o !== id)].slice(0, 3);
  spawnMates(); sfx.join();
}
const needXp = () => 14 + save.lvl * 8;
const maxHp = () => 24 + save.lvl * 3;
function gainXp(n) {
  save.xp += n;
  while (save.xp >= needXp() && save.lvl < 20) {
    save.xp -= needXp(); save.lvl++;
    const p = game.player;
    p.max = maxHp(); p.hp = Math.min(p.max, p.hp + 8);
    number(p.x, p.y - 8, 'NIVEL ' + save.lvl, '#f8e048'); sfx.level();
  }
}

/* ==================== Física y caminos ==================== */
const SOLID = '#ToAPGMXhFfCR~VBYON';
const box = (e, x = e.x, y = e.y) => ({ x: x + 2, y: y + 2, w: 12, h: 12 });
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const tileAt = (px, py) => { const row = game.map[Math.floor(py / T)]; return row ? row[Math.floor(px / T)] : undefined; };
const solidAt = (px, py) => { const t = tileAt(px, py); return t === undefined || SOLID.includes(t); };
function blocked(e, x, y) {
  const b = box(e, x, y), r = b.x + 11.99, d = b.y + 11.99;
  if (solidAt(b.x, b.y) || solidAt(r, b.y) || solidAt(b.x, d) || solidAt(r, d)) return true;
  const to = { x, y };
  if (game.npcs.some(n => n !== e && !n.flat && overlap(b, box(n)) && dist(n, to) < dist(n, e))) return true;
  if (e.wanders && overlap(b, box(game.player))) return true;
  return game.actors.some(o => o !== e && o.fixed && o.hp > 0 && !(o.convoy && e === game.player) && overlap(b, box(o)) && dist(o, to) < dist(o, e));
}
/* Avanza y, si choca con una esquina, se desliza hasta 7 px para rodearla */
function slide(e, dir, speed) {
  const nx = e.x + DX[dir] * speed, ny = e.y + DY[dir] * speed;
  if (!blocked(e, nx, ny)) { e.x = nx; e.y = ny; return true; }
  for (let off = 1; off <= 7; off++) for (const s of [-1, 1]) {
    const sx = DY[dir] ? s : 0, sy = DX[dir] ? s : 0;
    if (!blocked(e, nx + sx * off, ny + sy * off) && !blocked(e, e.x + sx * speed, e.y + sy * speed)) { e.x += sx * speed; e.y += sy * speed; return true; }
  }
  return false;
}
const dirTo = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y; return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? RIGHT : LEFT) : (dy > 0 ? DOWN : UP); };
function frontBox(e, length, width) {
  if (e.ang !== undefined && e.ang !== null) return cajaOrientada(e, length, width);
  const cx = e.x + 8, cy = e.y + 8, h = width / 2;
  if (e.dir === RIGHT) return { x: cx + 6, y: cy - h, w: length, h: width };
  if (e.dir === LEFT) return { x: cx - 6 - length, y: cy - h, w: length, h: width };
  if (e.dir === DOWN) return { x: cx - h, y: cy + 6, w: width, h: length };
  return { x: cx - h, y: cy - 6 - length, w: width, h: length };
}
const cell = e => [Math.floor((e.x + 8) / T), Math.floor((e.y + 8) / T)];
/* Primer paso del camino más corto entre dos puntos (búsqueda en anchura desde el destino) */
function nextCell(from, to) {
  const cols = game.map[0].length, rows = game.map.length, [fx, fy] = cell(from), [tx, ty] = cell(to), goal = fy * cols + fx, start = ty * cols + tx;
  if (goal === start) return null;
  const walls = new Set(game.npcs.filter(n => !n.flat && n !== to).map(n => { const [x, y] = cell(n); return y * cols + x; }));
  for (const a of game.actors) if (a.fixed && !a.convoy && a !== to && a !== from && a.hp > 0) { const [x, y] = cell(a); walls.add(y * cols + x); }
  const seen = new Int32Array(cols * rows).fill(-1), queue = [start];
  seen[start] = start;
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i], x = c % cols, y = (c - x) / cols;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d], n = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[n] >= 0) continue;
      if (n === goal) return [x, y];
      if (SOLID.includes(game.map[ny][nx]) || walls.has(n)) continue;
      seen[n] = c; queue.push(n);
    }
  }
  return null;
}

/* ==================== Entidades ==================== */
/* Los aliados ayudan, pero no ganan solos: si Lautaro lleva 5 segundos sin pelear, no rematan */
const aided = (by, foe, dmg) => foe.team === 'foe' && by !== game.player && game.lazy > 300 ? Math.min(dmg, foe.hp - 1) : dmg;

class Actor {
  constructor(look, side, cx, cy, hp) {
    Object.assign(this, { look, team: side, x: cx * T, y: cy * T, hp, max: hp, dir: DOWN, face: RIGHT, walk: 0, moving: false, inv: 0, kb: 0, kbDir: 0, atk: 0, wind: 0, cool: 0, stun: 0, weapon: null, mount: false, fixed: false, safe: 18, rest: 50, windup: 20, speed: 0.5, way: null, wayT: 0 });
  }
  get extended() { return this.atk > 3 && this.atk <= this.weapon.time - 4; }
  get power() { return this.weapon.dmg; }
  attack() { this.atk = this.weapon.time; this.moving = false; (this.weapon === WEAPONS.maza ? sfx.club : sfx.thrust)(); }
  hurt(dmg, dir, weapon = null) {
    if (this.inv > 0 || this.hp <= 0 || dmg <= 0) return false;
    if (this.team === 'hero') dmg = Math.max(1, Math.round(dmg * D().dmg));
    this.hp = Math.max(0, this.hp - dmg);
    Object.assign(this, { inv: this.safe, wind: 0, atk: 0, stun: weapon && weapon.stun ? weapon.stun : 0 });
    if (!this.fixed) { this.kb = 4; this.kbDir = dir; }
    number(this.x, this.y, dmg, this.team === 'hero' ? '#f87868' : '#f8f8f8');
    puff(this.x, this.y); sfx.hit();
    return true;
  }
  /* Devuelve true si el personaje puede decidir en este cuadro */
  body() {
    if (this.inv > 0) this.inv--;
    if (this.cool > 0) this.cool--;
    if (this.kb > 0) {
      this.kb--;
      const nx = this.x + DX[this.kbDir] * 2, ny = this.y + DY[this.kbDir] * 2;
      if (!blocked(this, nx, ny)) { this.x = nx; this.y = ny; }
      else if (this.team === 'foe' && tileAt(nx + 8 + DX[this.kbDir] * 6, ny + 8 + DY[this.kbDir] * 6) === 'V') { this.hp = 0; this.kb = 0; puff(nx, ny + 8, 'splash'); sfx.splash(); }
      return false;
    }
    if (this.stun > 0) { this.stun--; this.moving = false; return false; }
    if (this.atk > 0) {
      if (this.extended) {
        const area = frontBox(this, this.weapon.reach, this.weapon.width);
        for (const o of game.actors) if (o.team !== this.team && o.hp > 0 && alcanza(area, box(o))) o.hurt(aided(this, o, this.power), this.dir, this.weapon);
      }
      if (this.atk > 0 && --this.atk === 0) this.cool = this.rest;
      return false;
    }
    return true;
  }
  get pace() { return this.speed * (tileAt(this.x + 8, this.y + 8) === 'm' && this.team === 'foe' ? 0.35 : 1); }
  /* Sigue el camino hacia el objetivo; true cuando está alineado y a distancia de ataque */
  chase(target, engage) {
    const dx = target.x - this.x, dy = target.y - this.y, ax = Math.abs(dx), ay = Math.abs(dy), horizontal = ax >= ay;
    const toX = dx > 0 ? RIGHT : LEFT, toY = dy > 0 ? DOWN : UP, major = horizontal ? toX : toY, minor = horizontal ? toY : toX;
    const far = Math.max(ax, ay) - 12;
    if (far <= engage && Math.min(ax, ay) <= 5) { this.dir = major; this.moving = false; return true; }
    let dir = far <= engage ? minor : major;
    if (Math.max(ax, ay) > T + 4) {
      if (--this.wayT <= 0) { this.way = nextCell(this, target); this.wayT = 10; }
      if (this.way) {
        const wx = this.way[0] * T - this.x, wy = this.way[1] * T - this.y, [cx, cy] = cell(this);
        if (this.way[0] === cx && this.way[1] === cy) this.wayT = 0;
        const sideways = this.way[0] !== cx, off = sideways ? wy : wx;
        if (Math.abs(off) > 1.5) dir = sideways ? (wy > 0 ? DOWN : UP) : (wx > 0 ? RIGHT : LEFT);
        else if (Math.abs(wx) + Math.abs(wy) > 1) dir = Math.abs(wx) > Math.abs(wy) ? (wx > 0 ? RIGHT : LEFT) : (wy > 0 ? DOWN : UP);
      }
    }
    this.dir = dir;
    this.moving = slide(this, dir, this.pace);
    if (this.moving) this.walk += 0.6;
    return false;
  }
  melee(target) {
    if (this.wind > 0) { if (--this.wind === 0) this.attack(); return; }
    if (this.chase(target, this.weapon.reach - 3) && this.cool === 0) this.wind = this.windup;
  }
  nearest(side, max = 9999) {
    let best = null;
    for (const o of game.actors) if (o.team === side && o.hp > 0 && dist(this, o) < max && (!best || dist(this, o) < dist(this, best))) best = o;
    return best;
  }
  shootAt(target, speed, kind, dmg) {
    const dx = target.x - this.x, dy = target.y - this.y, d = Math.hypot(dx, dy) || 1;
    game.shots.push(new Projectile(this.x + 8 + dx / d * 9, this.y + 8 + dy / d * 9, dx / d * speed, dy / d * speed, kind, this.team, dmg));
    if (kind === 'bullet') { puff(this.x + dx / d * 8, this.y + dy / d * 8, 'smoke'); sfx.shot(); } else sfx.bow();
  }
}

class Player extends Actor {
  constructor(look, cx, cy) {
    super(look, 'hero', cx, cy, maxHp());
    Object.assign(this, { dir: UP, safe: 45, rest: 4, still: 0 });
  }
  get power() { return this.weapon.dmg + Math.floor(save.lvl * 0.35) + (game.rally ? 2 : 0); }
  get hidden() { return cur('camo') && (this.still > 12 || tileAt(this.x + 8, this.y + 8) === 'b'); }
  hurt(dmg, dir, weapon) {
    const done = super.hurt(dmg, dir, weapon);
    if (done) { game.shake = 6; if (game.scroll) this.kb = 0; }
    return done;
  }
  update() {
    this.moving = false; this.still++;
    if (!this.body()) return;
    if (input.mira !== null) orientar(this, input.mira);
    if (hit('ok') && interact()) return;
    if (hit('horn')) blowHorn();
    if (hit('attack') && this.weapon && this.cool === 0) { this.still = 0; game.lazy = 0; this.attack(); return; }
    if (!input.held.length && !input.vec) return;
    const libre = !input.held.length && !game.scroll, tope = this.mount ? 1.8 : cur('camo') ? 0.75 : tileAt(this.x + 8, this.y + 8) === 'm' ? 0.9 : 1.2;
    if (libre) { if (input.mira === null) orientar(this, Math.atan2(input.vec.y, input.vec.x)); }
    else { this.ang = null; this.dir = input.held.length ? MOVE[input.held[input.held.length - 1]] : dirDe(input.vec.x, input.vec.y); }
    if (DX[this.dir] && !game.scroll) this.face = this.dir;
    this.moving = libre ? deslizar(this, input.vec, tope) : slide(this, this.dir, tope);
    if (!this.moving) return;
    this.still = 0; this.walk++;
    if (!game.scroll) { game.trail.unshift({ x: this.x, y: this.y, dir: this.dir }); if (game.trail.length > 60) game.trail.pop(); }
    if (this.mount && !game.scroll) { if (this.walk % 14 === 0) sfx.gallop(); } else if (!this.mount && this.walk % 16 === 0) sfx.step();
  }
}
/* El cuerno reúne al grupo: más daño, más rapidez y enemigos aturdidos */
function blowHorn() {
  if (!cur('horn')) return;
  if (game.hornWait > 0) { sfx.bad(); return; }
  game.rally = 330; game.hornWait = Math.round(1100 * D().pace); sfx.horn(); toast('¡A la carga!');
  for (const f of foes()) if (!f.boss && f.ai !== 'patrol' && dist(f, game.player) < 90) f.stun = 50;
  for (const a of game.actors) if (a.team === 'hero' && !a.fixed) a.cool = 0;
}

class Enemy extends Actor {
  constructor(kind, cx, cy, opt = {}) {
    const f = FOES[kind], hp = kind === 'guardia' ? 1 : Math.max(1, Math.round(f.hp * D().hp * (1 + game.chapter * 0.04)));
    super(f.look, 'foe', cx, cy, hp);
    Object.assign(this, f, { kind, hp, max: hp, weapon: WEAPONS[f.weapon || 'espada'], dir: LEFT, face: LEFT, t: 0, dash: 0, mode: 'aim' }, opt);
    this.windup = Math.round((f.windup || 24) * D().pace); this.rest = Math.round((f.rest || 60) * D().pace);
  }
  get power() { return this.boss ? 6 : this.weapon.dmg; }
  hurt(dmg, dir, weapon) {
    if (this.kind === 'valdivia' && !game.broken && this.hp - dmg <= this.max * 0.6) {
      if (this.inv > 0) return false;
      game.broken = true;
      const p = game.player;
      this.hp = Math.round(this.max * 0.6); this.inv = 60; this.stun = 90; p.weapon = null; p.atk = 0;
      game.items.push({ kind: 'mazaItem', x: (p.x < mapW() / 2 ? game.map[0].length - 4 : 3) * T, y: 5 * T });
      sfx.hit();
      say(['La lanza queda clavada en un escudo. ¡Lautaro está desarmado!', 'Entre las ruinas hay una maza de madera. ¡Recógela!']);
      return true;
    }
    if (weapon && weapon.dismount && this.mount && this.inv === 0) {
      Object.assign(this, { mount: false, kind: 'soldado', ai: 'melee', speed: 0.5, inv: 20, stun: 70, dash: 0, wind: 0, mode: 'aim' });
      game.fx.push({ x: this.x, y: this.y, t: 60, kind: 'horse' });
      sfx.hit(); sfx.gallop();
      return true;
    }
    const done = super.hurt(dmg, dir, weapon);
    if (done) { this.dash = 0; if (this.mode === 'charge') { this.mode = 'rest'; this.t = 40; } if (this.boss) { this.kb = 2; this.stun = Math.min(this.stun, 15); } }
    return done;
  }
  update() {
    if (this.ai === 'patrol') { this.patrolStep(); return; }
    const p = game.player;
    if (!this.fixed && this.hp > 0 && this.kind !== 'puma' && overlap(box(this), box(p))) p.hurt(3, dirTo(this, p));
    if (!this.body()) return;
    for (const o of game.actors) if (o !== this && o.team === 'foe' && !o.fixed && dist(o, this) < 9 && !this.fixed) {
      const d = this.x === o.x && this.y === o.y ? game.frame % 4 : OPP[dirTo(this, o)];
      if (!blocked(this, this.x + DX[d] * 0.4, this.y + DY[d] * 0.4)) { this.x += DX[d] * 0.4; this.y += DY[d] * 0.4; }
    }
    const target = this.nearest('hero');
    if (this.flee) {
      this.chase({ x: mapW() - 20, y: this.fleeY ?? this.y }, 0);
      if (this.x >= mapW() - 26) { this.hp = 0; this.gone = true; game.escaped++; sfx.bad(); toast('Escaparon ' + game.escaped + ' de ' + step().maxEscape); }
      return;
    }
    if (!target) { this.moving = false; return; }
    this['ai_' + this.ai](target);
    if (DX[this.dir]) this.face = this.dir;
  }
  ai_idle() { this.moving = false; }
  ai_melee(target) { this.melee(target); }
  ai_puma(target) { this.melee(game.actors.find(a => a.convoy) || target); }
  ai_cannon() {
    const every = Math.round(180 * Math.max(0.85, D().pace));
    if (++this.t % every !== this.phase % every) return;
    game.shots.push(new Projectile(this.x + 8 + DX[this.dir] * 10, this.y + 8 + DY[this.dir] * 10, DX[this.dir] * 1.7, DY[this.dir] * 1.7, 'ball', 'foe', 5));
    puff(this.x + DX[this.dir] * 10, this.y + DY[this.dir] * 10, 'smoke');
    if (dist(this, game.player) < 200) sfx.cannon();
  }
  ai_shooter(target) {
    this.moving = false;
    if (this.wind > 0) { if (--this.wind === 0) { this.shootAt(target, 2, 'bullet', 4); this.cool = Math.round(120 * D().pace); } return; }
    if (dist(this, target) > 150) { if (!cur('camo')) this.chase(target, 90); return; }
    this.dir = dirTo(this, target);
    if (this.cool === 0 && !(target === game.player && target.hidden)) this.wind = Math.round(40 * D().pace);
  }
  ai_rider(target) {
    const dx = target.x - this.x, dy = target.y - this.y;
    this.moving = false;
    if (this.mode === 'rest') { if (--this.t <= 0) this.mode = 'aim'; return; }
    if (this.mode === 'charge') {
      this.moving = true; this.walk += 1.4;
      const mud = tileAt(this.x + 8, this.y + 8) === 'm';
      if (--this.t <= 0 || !slide(this, this.dir, mud ? 0.5 : 1.9)) { this.mode = 'rest'; this.t = mud ? 110 : 55; return; }
      if (this.t % 12 === 0) sfx.gallop();
      for (const o of game.actors) if (o.team === 'hero' && o !== game.player && o.hp > 0 && overlap(box(this), box(o))) o.hurt(4, this.dir);
      return;
    }
    if (this.wind > 0) { if (--this.wind === 0) { this.mode = 'charge'; this.t = 60; } return; }
    if ((Math.abs(dx) < 7 || Math.abs(dy) < 7) && dist(this, target) < 130) { this.dir = dirTo(this, target); this.wind = Math.round(28 * D().pace); return; }
    this.chase(dist(this, target) > 90 ? target : { x: Math.abs(dx) < Math.abs(dy) ? target.x : this.x, y: Math.abs(dx) < Math.abs(dy) ? this.y : target.y }, 0);
  }
  ai_boss(target) {
    this.t++;
    if (this.dash > 0) {
      this.dash--; this.moving = true; this.walk += 1.5;
      const nx = this.x + DX[this.dir] * 2.3, ny = this.y + DY[this.dir] * 2.3;
      if (blocked(this, nx, ny)) { this.dash = 0; this.stun = 45; game.shake = 5; } else { this.x = nx; this.y = ny; }
      if (this.dash === 0 && !this.stun) this.stun = 30;
      return;
    }
    if (this.charging > 0) { if (--this.charging === 0) { this.dash = 34; sfx.gallop(); } return; }
    if (this.wind === 0 && this.t > 170 && dist(this, target) < 130) {
      this.t = 0; this.moving = false; this.dir = dirTo(this, target);
      if (this.pistol && dist(this, target) > 50 && (this.trick = !this.trick)) { this.shootAt(target, 2.1, 'bullet', 5); this.stun = 25; } else this.charging = Math.round(32 * D().pace);
      return;
    }
    this.melee(target);
  }
  visionLength() {
    const max = 48 * D().see;
    let n = 0;
    while (n < max && !solidAt(this.x + 8 + DX[this.dir] * (8.5 + n), this.y + 8 + DY[this.dir] * (8.5 + n))) n++;
    return n;
  }
  sees(p) {
    const dx = p.x - this.x, dy = p.y - this.y, along = dx * DX[this.dir] + dy * DY[this.dir], across = Math.abs(dx * DY[this.dir] + dy * DX[this.dir]);
    return along > 0 && along <= 14 + this.visionLength() && across <= 8 + along * 0.08;
  }
  patrolStep() {
    const p = game.player, sign = DX[this.dir] + DY[this.dir], axis = DX[this.dir] ? 'x' : 'y';
    if (this.pause > 0) { this.moving = false; if (--this.pause === 0) this.dir = OPP[this.dir]; }
    else { this[axis] += sign * 0.5; this.moving = true; this.walk++; if (this[axis] === this.range[sign > 0 ? 1 : 0]) this.pause = 40; }
    if (this.sees(p) || overlap(box(this), box(p))) { game.alert = 70; this.spotted = true; p.moving = false; sfx.alarm(); }
  }
}

class Ally extends Actor {
  constructor(look, cx, cy, info = {}) {
    super(look, 'hero', cx, cy, Math.round((info.hp || 26) * (1 + game.chapter * 0.04)));
    Object.assign(this, { info, weapon: WEAPONS[info.weapon || 'lanza'], speed: info.speed || 0.6, base: info.speed || 0.6, windup: 16, rest: info.rest || 80, dir: UP, down: 0, t: 0 });
  }
  get power() { return Math.round((this.weapon.dmg + game.chapter * 0.12) * (game.rally ? 1.6 : 1)); }
  update() {
    if (this.fixed || this.convoy) { if (this.inv > 0) this.inv--; return; }
    if (this.hp <= 0) { this.moving = false; this.kb = 0; if (++this.down > 540 || !foes().length) { this.down = 0; this.hp = Math.ceil(this.max / 2); this.inv = 40; } return; }
    this.speed = this.base * (game.rally ? 1.5 : 1);
    if (!this.body()) return;
    this.t++;
    if (this.info.heal && this.t % 420 === 0 && foes().length) {
      for (const a of game.actors) if (a.team === 'hero' && !a.fixed && a.hp > 0 && a.hp < a.max) { const n = Math.min(4, a.max - a.hp); a.hp += n; number(a.x, a.y, '+' + n, '#78e878'); }
    }
    const target = this.nearest('foe', 150), p = game.player;
    if (target && target.kind !== 'dummy' && !target.spar && target.ai !== 'patrol' && dist(target, p) < 210) {
      if (!this.info.bow) { this.melee(target); return; }
      this.moving = false; this.dir = dirTo(this, target);
      if (dist(this, target) < 40) { const away = OPP[this.dir]; this.moving = slide(this, away, this.speed); if (this.moving) this.walk++; }
      if (this.cool === 0) { const dart = this.info.bow === 'dart'; this.shootAt(target, dart ? 2.2 : 2.6, this.info.bow, Math.round((dart ? 9 : 4) * (game.rally ? 1.6 : 1) + game.chapter * 0.1)); this.cool = dart ? 150 : 75; }
      return;
    }
    this.wind = 0;
    if (this.mate) this.follow(p); else { this.moving = false; if (dist(this, p) > 48) this.chase(p, 8); }
  }
  /* Fila india: cada compañero pisa las huellas de Lautaro */
  follow(p) {
    const spot = game.trail[Math.min(game.trail.length - 1, 14 * (this.place + 1))];
    this.moving = false;
    if (!spot) return;
    if (dist(this, spot) > 190) { this.x = spot.x; this.y = spot.y; return; }
    if (dist(this, spot) > 40 && this.chase(spot, -8) === false && this.moving) return;
    const dx = spot.x - this.x, dy = spot.y - this.y, v = p.mount ? 2.2 : 1.4;
    if (Math.abs(dx) + Math.abs(dy) < 2) { if (!p.moving) return; }
    if (Math.abs(dx) > 0.5) this.x += Math.sign(dx) * Math.min(v, Math.abs(dx));
    if (Math.abs(dy) > 0.5) this.y += Math.sign(dy) * Math.min(v, Math.abs(dy));
    this.dir = Math.abs(dx) + Math.abs(dy) > 1 ? dirTo(this, spot) : spot.dir;
    if (DX[this.dir]) this.face = this.dir;
    this.moving = Math.abs(dx) + Math.abs(dy) > 0.5; this.walk++;
  }
}

class Projectile {
  constructor(x, y, vx, vy, kind, side, dmg) { Object.assign(this, { x, y, vx, vy, kind, side, dmg, life: 170, alive: true }); }
  update() {
    this.x += this.vx; this.y += this.vy;
    const t = tileAt(this.x, this.y);
    if (--this.life <= 0 || t === undefined || (SOLID.includes(t) && !'P#G~VFfNO'.includes(t))) { this.alive = false; if (t) puff(this.x - 8, this.y - 8, 'smoke'); return; }
    const r = this.kind === 'ball' ? 4 : 2, area = { x: this.x - r, y: this.y - r, w: r * 2, h: r * 2 };
    for (const o of game.actors) if (o.team !== this.side && o.hp > 0 && overlap(area, box(o))) {
      o.hurt(aided(this, o, this.dmg), Math.abs(this.vx) > Math.abs(this.vy) ? (this.vx > 0 ? RIGHT : LEFT) : (this.vy > 0 ? DOWN : UP));
      this.alive = false;
      return;
    }
  }
  draw() {
    const x = Math.round(this.x), y = Math.round(this.y);
    if (this.kind === 'ball') { rect(INK, x - 4, y - 3, 8, 6); rect(INK, x - 3, y - 4, 6, 8); rect('#586078', x - 3, y - 3, 6, 6); rect('#c0c8d8', x - 2, y - 3, 2, 2); return; }
    if (this.kind === 'bullet') { rect(INK, x - 2, y - 2, 4, 4); rect('#f8e080', x - 1, y - 1, 2, 2); return; }
    const d = Math.hypot(this.vx, this.vy), n = this.kind === 'dart' ? 10 : 7;
    for (let i = 0; i < n; i++) rect(i < 2 ? '#f8f8f8' : i > n - 3 ? '#d82828' : WOOD[2], Math.round(x - this.vx / d * i), Math.round(y - this.vy / d * i), 2, 2);
  }
}

/* ==================== Mapas ==================== */
/* mk(ancho, alto, borde, piezas, adornos, cantidad): piezas = [tile, x, y, ancho, alto] */
function mk(w, h, edge, parts, decor = '', n = 0) {
  const m = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => x === 0 || y === 0 || x === w - 1 || y === h - 1 ? edge[(x * 7 + y * 5) % edge.length] : '.'));
  for (const [t, x, y, pw = 'CR'.includes(t) ? 3 : t === 'N' ? 3 : t === 'O' ? 2 : 1, ph = 'CRON'.includes(t) ? 2 : 1] of parts) for (let j = y; j < y + ph; j++) for (let i = x; i < x + pw; i++) if (m[j] && i >= 0 && i < w) m[j][i] = t;
  const r = seeded(w * 31 + h * 7 + n);
  for (let tries = 0; n > 0 && tries < 4000; tries++) {
    const x = 2 + Math.floor(r() * (w - 4)), y = 2 + Math.floor(r() * (h - 4));
    let free = true;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (m[y + j][x + i] !== '.') free = false;
    if (free) { m[y][x] = decor[n % decor.length]; n--; }
  }
  return m.map(row => row.join(''));
}
function repaint() {
  game.mapaVersion = (game.mapaVersion || 0) + 1;
  game.bushes = []; game.map.forEach((row, y) => row.forEach((c, x) => { if (c === 'b') game.bushes.push([x, y]); }));
}
/* Despeja los adornos sueltos que caen sobre personajes u objetos */
function clearSpots() {
  const c = chapter(), s = c.scenes[game.scene], spots = [s.start, ...(s.npcs || []).map(n => [n[2], n[3]]), ...(s.loot || []), ...(s.guests || []).map(g => [g[1], g[2]])];
  if (s.horse) spots.push(s.horse);
  c.steps.forEach((t, i) => {
    let sc = 0;
    for (let k = 0; k <= i; k++) if ('scene' in c.steps[k]) sc = c.steps[k].scene;
    if (sc !== game.scene) return;
    spots.push(...(t.items || []), ...(t.spots || []), ...(t.guests || []).map(g => [g[1], g[2]]), ...(t.list || []).flat().map(f => [f[1], f[2]]), ...(t.horses || []));
    if (t.at) spots.push(t.at);
  });
  for (const [x, y] of spots) if (game.map[y] && 'ToAbB'.includes(game.map[y][x]) && x > 0 && y > 0 && x < game.map[0].length - 1 && y < game.map.length - 1) game.map[y][x] = '.';
}

/* ==================== Carga de capítulos y pasos ==================== */
const makeNpc = ([id, look, x, y, lines, opt = {}]) => ({ id, look, x: x * T, y: y * T, hx: x * T, hy: y * T, dir: DOWN, lines, walk: 0, ...opt, flat: look === 'none', wanders: !!opt.w });
const makeGuest = ([look, x, y]) => new Ally(look, x, y, { hp: 24 });
const makePatrol = ([x, y, dir, min, max]) => new Enemy('guardia', x, y, { dir, range: [min * T, max * T], pause: 0 });
function loadStep(ch, task, check = null) {
  const c = etapa(ch);
  if (ch !== game.chapter || task === 0) game.joined = game.arena ? [...arenaActual.equipo] : [];
  let scene = 0;
  for (let k = 0; k <= task; k++) if ('scene' in c.steps[k]) scene = c.steps[k].scene;
  Object.assign(game, {
    state: 'PLAYING', chapter: ch, scene, task, actors: [], npcs: [], items: [], shots: [], fx: [], hazards: [], dialog: null, toast: null, trail: [], steed: null,
    alert: 0, dying: 0, reason: '', scroll: 0, shake: 0, flash: 0, bolt: null, escaped: 0, broken: false, rally: 0, hornWait: 0, lazy: 0, pause: null
  });
  if (task === 0) {
    save.lvl = Math.max(save.lvl, 1 + Math.floor(ch * 0.6)); save.started = true; save.at = ch; save.best = Math.max(save.best, ch);
    store();
  }
  const s = c.scenes[scene], start = s.start;
  game.map = s.map.map(r => [...r]);
  clearSpots();
  const p = game.player = new Player(cur('look') || 'hero', start[0], start[1]);
  if (check) { p.x = check.x; p.y = check.y; }
  if (cur('mounted')) { p.mount = true; p.dir = RIGHT; }
  game.actors.push(p);
  if (s.horse) game.steed = { x: s.horse[0] * T, y: s.horse[1] * T, face: LEFT };
  for (const [x, y] of s.loot || []) game.items.push({ kind: 'pot', x: x * T, y: y * T });
  for (const f of s.foes || []) game.actors.push(new Enemy(...f));
  for (const g of cur('guests') || []) game.actors.push(makeGuest(g));
  for (const q of cur('patrols') || []) game.actors.push(makePatrol(q));
  if (s.banner) game.actors.push(Object.assign(new Ally('banner', ...s.banner, { hp: 60 }), { fixed: true, flag: true }));
  spawnMates();
  repaint();
  moveCamera(true);
  startTask();
  if (!check && step().intro) say(step().intro, cur('horn') && step().type === 'waves' ? sfx.horn : null);
}
function startTask(advanced = false) {
  const t = step(), p = game.player;
  game.ts = { t: 0 };
  game.check = { task: game.task, x: p.x, y: p.y };
  const look = cur('look') || 'hero', weapon = cur('weapon');
  p.look = look;
  p.weapon = weapon ? WEAPONS[weapon] : null;
  if (advanced) {
    if ('guests' in t) { game.actors = game.actors.filter(a => a.team !== 'hero' || a === p || a.mate || a.flag); for (const g of t.guests) game.actors.push(makeGuest(g)); }
    if ('patrols' in t) { game.actors = game.actors.filter(a => a.ai !== 'patrol'); for (const q of t.patrols) game.actors.push(makePatrol(q)); }
    if ('solo' in t) spawnMates();
  }
  const old = game.npcs;
  game.npcs = (chapter().scenes[game.scene].npcs || []).filter(n => !(n[5] && n[5].in) || n[5].in.includes(game.task)).map(n => old.find(o => o.id === n[0]) || makeNpc(n));
  TASKS[t.type].start(t, game.ts);
  toast(t.text);
}
function finishTask() {
  const t = step();
  if (t.type !== 'talk') gainXp(6);
  const next = () => {
    const c = chapter();
    if (game.task + 1 < c.steps.length) {
      const n = c.steps[game.task + 1];
      if ('scene' in n) { transition(() => loadStep(game.chapter, game.task + 1)); return; }
      game.task++; startTask(true);
      if (n.intro) say(n.intro);
      return;
    }
    game.shots = []; sfx.clear();
    say(c.outro, () => transition(() => {
      if (game.arena || game.chapter + 1 >= muestra.etapas) { game.state = 'MUESTRA'; game.frame = 0; }
      else if (game.chapter < STORY.length - 1) openChapter(game.chapter + 1);
      else { game.state = 'VICTORY'; game.frame = 0; save.done = true; store(); sfx.victory(); }
    }));
  };
  if (t.wound) game.player.hp = Math.min(game.player.hp, 12);
  if (t.after) say(t.after, next); else next();
}
function openChapter(ch) { game.state = 'CARD'; game.card = 0; game.chapter = ch; game.task = 0; game.scene = 0; }
function fail(reason) { if (!game.dying) { game.reason = reason; game.dying = 50; } }
function transition(action) { if (!game.fade) game.fade = { t: 0, action }; }
/* Busca la casilla libre más cercana para que nadie aparezca dentro de un muro */
function freeCell(x, y) {
  for (let r = 0; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const row = game.map[y + j];
    if (Math.max(Math.abs(i), Math.abs(j)) === r && row && row[x + i] !== undefined && !SOLID.includes(row[x + i])) return [x + i, y + j];
  }
  return [x, y];
}
const spawnWave = list => list.forEach(([kind, x, y, opt]) => { const [cx, cy] = kind === 'canon' ? [x, y] : freeCell(x, y), e = new Enemy(kind, cx, cy, opt); game.actors.push(e); puff(e.x, e.y, 'smoke'); });
/* Ajusta el tamaño de la oleada según la dificultad */
function sizedWave(list) {
  const plain = list.filter(f => f[0] === 'soldado');
  if (D().extra < 0 && list.length > 2 && plain.length) return list.filter(f => f !== plain[plain.length - 1]);
  if (D().extra > 0 && plain.length) return [...list, plain[0]];
  return list;
}

const TASKS = {
  talk: { start(t, s) { s.left = new Set(Object.keys(t.say)); }, update: (t, s) => s.left.size === 0 },
  reach: {
    start() { if (game.map.some(r => r.includes('G'))) { game.map = game.map.map(r => r.map(c => c === 'G' ? 'd' : c)); repaint(); } },
    update(t) { const p = game.player; return Math.abs(p.x - t.at[0] * T) < 11 && Math.abs(p.y - t.at[1] * T) < 11; }
  },
  collect: {
    start(t) { for (const [x, y] of t.items) game.items.push({ kind: t.kind || 'arms', x: x * T, y: y * T, goal: true }); },
    update: () => !game.items.some(i => i.goal)
  },
  tame: {
    start(t, s) { s.horses = t.horses.map(([x, y, coat]) => ({ x: x * T, y: y * T, coat, calm: 0, run: 0, dir: LEFT, face: LEFT, walk: 0, moving: false })); },
    update(t, s) {
      for (const h of s.horses) {
        h.moving = false;
        if (h.calm >= 3) continue;
        if (h.run > 0) { h.run--; h.moving = true; if (!slide(h, h.dir, 1.3 / D().pace)) h.dir = Math.floor(Math.random() * 4); }
        else if (Math.random() < 0.012) { h.dir = Math.floor(Math.random() * 4); h.run = 14; }
        if (DX[h.dir]) h.face = h.dir;
        if (h.moving) h.walk++;
      }
      return s.horses.every(h => h.calm >= 3);
    }
  },
  escort: {
    start(t, s) {
      s.cart = Object.assign(new Ally('valdivia', t.from[0], t.from[1], { hp: 34 }), { convoy: true, mount: true, fixed: true, dir: RIGHT, face: RIGHT });
      s.n = 0; game.actors.push(s.cart);
    },
    update(t, s) {
      const c = s.cart, near = foes().some(f => dist(f, c) < 34);
      c.moving = !near && dist(c, game.player) < 100;
      if (c.moving) { c.x += 0.32; c.walk += 0.5; }
      if (s.t++ % Math.round(210 * D().pace) === 60 && foes().length < 3) {
        const [cx, cy] = cell(c), side = [[5, -4], [-4, 4], [5, 4], [-4, -4]][s.n++ % 4];
        spawnWave([['puma', Math.max(1, Math.min(game.map[0].length - 2, cx + side[0])), cy + side[1]]]);
      }
      if (c.hp <= 0) fail('Los pumas alcanzaron la columna');
      return c.x >= t.to * T;
    }
  },
  ride: {
    start(t, s) { game.scroll = 1; s.next = 40; },
    update(t, s) {
      const p = game.player;
      s.t++; game.scroll += 2.2; p.walk += 0.8; p.moving = true; p.face = RIGHT;
      s.done = s.t / (t.sec * 60);
      if (s.t % 16 === 0) (t.water ? sfx.step : sfx.gallop)();
      if (--s.next <= 0 && s.done < 0.95) {
        s.next = Math.round((56 - s.done * 18) * Math.sqrt(D().pace));
        const lane = Math.random() < 0.4 ? Math.round(p.y / T) : 1 + Math.floor(Math.random() * 7), k = t.kinds[Math.floor(Math.random() * t.kinds.length)];
        game.hazards.push({ kind: k, x: 244, y: Math.max(1, Math.min(7, lane)) * T, v: k === 'jinete' ? 3.4 : 2.2 });
      }
      for (const h of game.hazards) { h.x -= h.v; if (overlap(box(h), box(p))) p.hurt(4, LEFT); }
      game.hazards = game.hazards.filter(h => h.x > -24);
      return s.done >= 1;
    }
  },
  rhythm: {
    start(t, s) {
      let at = 110; s.notes = []; s.energy = 8; s.good = 0; s.mark = null; s.slack = Math.round(12 * D().time);
      for (let i = 0; i < t.notes; i++) { s.notes.push({ at, dir: Math.floor(Math.random() * 4) }); at += Math.round((i < 10 ? 48 : i < 20 ? 38 : 30) * Math.sqrt(D().time)); }
      s.end = at + 30;
    },
    update(t, s) {
      s.t++;
      const miss = () => { s.energy--; s.mark = { ok: false, t: 14 }; sfx.bad(); };
      if (s.mark && --s.mark.t <= 0) s.mark = null;
      for (let d = 0; d < 4; d++) if (hit('dir' + d)) {
        const n = s.notes.find(o => !o.done && Math.abs(o.at - s.t) <= s.slack);
        if (n && n.dir === d) { n.done = true; s.good++; s.energy = Math.min(8, s.energy + 0.25); s.mark = { ok: true, t: 14 }; sfx.ok(); }
        else if (n) { n.done = true; miss(); }
      }
      for (const n of s.notes) if (!n.done && s.t > n.at + s.slack) { n.done = true; miss(); }
      if (s.energy <= 0) fail('El tronco cayó antes del alba');
      return s.t >= s.end && s.energy > 0;
    }
  },
  flags: {
    start(t, s) { s.n = 0; s.left = 0; s.full = Math.round(230 * D().time); },
    update(t, s) {
      const p = game.player;
      if (s.at && Math.abs(p.x - s.at.x) < 10 && Math.abs(p.y - s.at.y) < 10) { s.n++; s.at = null; sfx.ok(); if (s.n < t.n) toast((t.word || 'Relevo') + ' ' + s.n + ' de ' + t.n); }
      if (s.n >= t.n) return true;
      if (s.at && --s.left <= 0) { s.at = null; sfx.bad(); toast('¡Tarde! Otra vez'); }
      if (!s.at) {
        const spots = [];
        for (let y = 1; y < game.map.length - 1; y++) for (let x = 1; x < game.map[0].length - 1; x++) { const o = { x: x * T, y: y * T }; if (!solidAt(o.x + 8, o.y + 8) && dist(o, p) > 70 && dist(o, p) < 150 && !game.npcs.some(n => dist(n, o) < 14) && nextCell(p, o)) spots.push(o); }
        if (spots.length) { s.at = spots[Math.floor(Math.random() * spots.length)]; s.left = s.full; }
      }
      return false;
    }
  },
  waves: {
    start(t, s) { s.n = 0; spawnWave(sizedWave(t.list[0])); },
    update(t, s) {
      if (t.maxEscape && game.escaped > t.maxEscape) fail('Demasiados enemigos escaparon');
      if (chapter().scenes[game.scene].banner && !game.actors.some(a => a.flag && a.hp > 0)) fail('Cayó el estandarte');
      if (foes().length || ++s.t < 40) return false;
      s.t = 0;
      if (++s.n >= t.list.length) return true;
      spawnWave(sizedWave(t.list[s.n]));
      toast('Oleada ' + (s.n + 1) + ' de ' + t.list.length);
      return false;
    }
  },
  survive: {
    start(t, s) { s.n = 0; },
    update(t, s) {
      s.t++; s.done = s.t / (t.sec * 60);
      if (s.t % Math.round(150 * D().pace) === 60 && foes().length < 4) spawnWave([['soldado', ...t.spots[s.n++ % t.spots.length]]]);
      if (s.t % 110 === 100) { const p = game.player, aim = p.still > 90 ? 0.4 : 1; game.bolt = { x: Math.max(20, Math.min(mapW() - 20, p.x + 8 + (Math.random() - 0.5) * 40 * aim)), y: Math.max(24, Math.min(mapH() - 20, p.y + 8 + (Math.random() - 0.5) * 30 * aim)), t: Math.round(55 * D().time) }; }
      const b = game.bolt;
      if (b && --b.t <= 0) {
        game.flash = 16; game.shake = 8; sfx.thunder(); game.bolt = null;
        game.fx.push({ x: b.x, y: b.y, t: 12, kind: 'bolt' });
        for (const a of game.actors) if (Math.hypot(a.x + 8 - b.x, a.y + 8 - b.y) < 18) a.hurt(a === game.player ? 8 : 5, dirTo(b, { x: a.x + 8, y: a.y + 8 }));
      }
      if (s.done < 1) return false;
      for (const f of foes()) { puff(f.x, f.y, 'smoke'); f.hp = 0; f.gone = true; }
      return true;
    }
  }
};

/* ==================== Diálogo e interacción ==================== */
/* Un diálogo mezcla frases con acciones: {ask, opts}, {join}, {give}, {heal} */
function paginate(items) {
  const pages = [];
  for (const p of items) {
    if (typeof p !== 'string') {
      if (p.join) pages.push({ who: '', lines: ['¡' + MATES[p.join].name + ' se une a tu grupo!', MATES[p.join].skill], act: () => join(p.join) });
      else if (p.give) pages.push({ who: '', lines: ['Recibes muday x' + p.give + '. Úsalo desde el menú (M).'], act: () => { save.muday += p.give; sfx.item(); } });
      else if (p.heal) pages.push({ who: '', lines: ['Te sientes con fuerzas renovadas.'], act: () => { game.player.hp = game.player.max; sfx.item(); } });
      else pages.push({ who: 'Lautaro', lines: wrap(p.ask, 36), opts: p.opts, key: p.key });
      continue;
    }
    const m = p.match(/^([A-ZÁÉÍÓÚÑ][\p{L} ]{1,18}): (.*)$/u), lines = wrap(m ? m[2] : p, 36);
    for (let i = 0; i < lines.length; i += 3) pages.push({ who: m ? m[1] : '', lines: lines.slice(i, i + 3) });
  }
  return pages;
}
function wrap(str, max) {
  const lines = [''];
  for (const word of str.split(' ')) {
    const joined = (lines[lines.length - 1] + ' ' + word).trim();
    if (joined.length > max) lines.push(word); else lines[lines.length - 1] = joined;
  }
  return lines;
}
function say(items, after = null) { game.dialog = { pages: paginate(items), page: 0, shown: 0, pick: 0, after }; game.state = 'DIALOG'; openPage(); }
function openPage() { const p = game.dialog.pages[game.dialog.page]; game.dialog.shown = 0; if (p.act) { p.act(); p.act = null; } }
function updateDialog() {
  const d = game.dialog, page = d.pages[d.page], total = page.lines.join('').length;
  if (d.shown < total) { d.shown++; if (d.shown % 4 === 0) sfx.talk(); }
  if (page.opts && d.shown >= total) {
    const n = page.opts.length;
    if (hit('dir0')) { d.pick = (d.pick + 1) % n; sfx.talk(); }
    if (hit('dir1')) { d.pick = (d.pick + n - 1) % n; sfx.talk(); }
  }
  if (!hit('ok') && !hit('attack')) return;
  if (d.shown < total) { d.shown = total; return; }
  if (page.opts) {
    const [, lines, value] = page.opts[d.pick];
    if (page.key) { save[page.key] = value; store(); }
    d.pages.splice(d.page + 1, 0, ...paginate(lines)); d.pick = 0; sfx.ok();
  }
  if (++d.page < d.pages.length) { openPage(); return; }
  game.dialog = null; game.state = 'PLAYING';
  if (d.after) d.after();
}
const reachable = t => alcanza(frontBox(game.player, 10, 14), box(t));
const calm = () => !foes().some(f => f.ai !== 'patrol' && f.kind !== 'dummy');
function interactTarget() {
  const h = (game.ts.horses || []).find(o => o.calm < 3 && (reachable(o) || overlap(box(game.player), box(o))));
  if (h) return h;
  const p = game.player, left = step().type === 'talk' ? game.ts.left : null, near = game.npcs.filter(n => reachable(n) || (n.flat && dist(n, p) < 18));
  return near.find(n => left && left.has(n.id)) || near[0]
    || (calm() && !p.mount ? game.actors.find(a => a.mate && a.hp > 0 && reachable(a)) : null)
    || (game.steed && !p.mount && (reachable(game.steed) || dist(game.steed, p) < 14) ? game.steed : null) || null;
}
function interact() {
  const o = interactTarget(), p = game.player;
  if (!o) {
    if (!p.mount || game.scroll || cur('mounted')) return false;
    p.mount = false; game.steed = { x: p.x, y: p.y, face: p.face }; sfx.gallop();
    return true;
  }
  if (o === game.steed) { p.mount = true; p.x = o.x; p.y = o.y; game.steed = null; sfx.gallop(); return true; }
  if ('calm' in o) {
    o.calm++;
    if (o.calm >= 3) { o.run = 0; sfx.item(); } else { sfx.gallop(); o.dir = OPP[dirTo(o, p)]; o.run = 22; }
    return true;
  }
  if (o.mate) {
    const m = MATES[o.mate];
    o.dir = dirTo(o, p); o.said = ((o.said ?? game.chapter - 1) + 1) % m.talk.length;
    if (m.dog) { sfx.bark(); say([m.talk[o.said]]); } else say([m.name + ': ' + m.talk[o.said]]);
    return true;
  }
  const t = step(), s = game.ts;
  o.dir = dirTo(o, p);
  if (t.type === 'talk' && s.left.has(o.id)) say(t.say[o.id], () => { s.left.delete(o.id); gainXp(3); });
  else if (o.lines) { say(o.once && o.told ? o.once : o.lines); o.told = true; }
  else if (!o.flat) say(['Mari mari, peñi.']);
  else return false;
  return true;
}
function drinkMuday() {
  const p = game.player;
  if (save.muday <= 0 || p.hp >= p.max) { sfx.bad(); return; }
  save.muday--; const n = Math.min(p.max - p.hp, Math.ceil(p.max * 0.5)); p.hp += n; number(p.x, p.y, '+' + n, '#78e878'); sfx.item();
}

/* ==================== Actualización ==================== */
function moveCamera(snap = false) {
  const p = game.player, x = Math.max(0, Math.min(mapW() - W, p.x + 8 - W / 2)), y = Math.max(0, Math.min(mapH() - PLAY_H, p.y + 8 - PLAY_H / 2)), k = snap ? 1 : 0.14;
  if (game.scroll) { game.cam.x = 0; game.cam.y = 0; return; }
  game.cam.x += (x - game.cam.x) * k; game.cam.y += (y - game.cam.y) * k;
}
function updateNpcs() {
  for (const n of game.npcs) {
    if (!n.w) continue;
    n.moving = false;
    if (n.steps > 0) { n.steps--; const nx = n.x + DX[n.dir] * 0.5, ny = n.y + DY[n.dir] * 0.5; if (!blocked(n, nx, ny) && Math.abs(nx - n.hx) <= n.w * T && Math.abs(ny - n.hy) <= n.w * T) { n.x = nx; n.y = ny; n.moving = true; n.walk++; } else n.steps = 0; }
    else if (Math.random() < 0.01 && dist(n, game.player) > 30) { n.dir = Math.floor(Math.random() * 4); n.steps = 32; }
  }
}
function updatePlaying() {
  const p = game.player;
  if (hit('restart')) { transition(() => loadStep(game.chapter, 0)); return; }
  if (game.alert > 0) { if (--game.alert === 0) transition(() => loadStep(game.chapter, game.check.task, game.check)); return; }
  if (game.toast && --game.toast.t <= 0) game.toast = null;
  game.lazy++;
  if (game.rally > 0) game.rally--;
  if (game.hornWait > 0) game.hornWait--;
  if (game.dying > 0) { if (--game.dying === 0) transition(() => { game.state = 'GAMEOVER'; sfx.lose(); }); return; }
  if (step().type !== 'rhythm') p.update();
  if (game.state !== 'PLAYING') return;
  updateNpcs();
  for (const a of game.actors) {
    if (a !== p && !game.alert) a.update();
    if (game.state !== 'PLAYING') return;
  }
  for (const s of game.shots) s.update();
  if (game.state !== 'PLAYING') return;
  game.shots = game.shots.filter(s => s.alive);
  for (const f of game.fx) f.t--;
  game.fx = game.fx.filter(f => f.t > 0);
  for (const a of game.actors) if (a.team === 'foe' && a.hp <= 0 && !a.kb) {
    a.dead = true;
    if (a.gone) continue;
    if (SPR[a.look] && SPR[a.look][DOWN]) game.fx.push({ x: a.x, y: a.y, t: 50, kind: 'fall', look: a.look, dir: a.dir }); else puff(a.x, a.y, 'smoke');
    gainXp(a.xp);
    if (!a.fixed && !a.boss && Math.random() < 0.4 && !solidAt(a.x + 8, a.y + 8)) game.items.push({ kind: 'berry', x: a.x, y: a.y });
  }
  game.actors = game.actors.filter(a => !a.dead);
  for (const i of game.items) if (overlap(box(p), box(i))) {
    i.taken = true; sfx.item();
    if (i.goal) { const left = game.items.filter(o => o.goal && !o.taken).length; if (left) toast('Faltan ' + left); }
    if (i.kind === 'berry') { const n = Math.min(6, p.max - p.hp); p.hp += n; if (n) number(p.x, p.y, '+' + n, '#78e878'); }
    if (i.kind === 'pot' && !i.goal) { save.muday++; toast('Encontraste muday (menú M)'); }
    if (i.kind === 'mazaItem') { p.weapon = WEAPONS.maza; toast('¡Maza! Golpea fuerte, pero lento'); }
  }
  game.items = game.items.filter(i => !i.taken);
  moveCamera();
  if (p.hp <= 0) { fail(cur('look') === 'caupolican' ? 'Caupolicán ha caído' : 'Lautaro ha caído'); return; }
  if (TASKS[step().type].update(step(), game.ts) && !game.dying && !game.alert) finishTask();
}

/* ==================== La historia: 20 capítulos ====================
   Mapa: . suelo  d tierra  T árbol  A araucaria  o roca  ~ agua  u vado  m pantano  = puente  # muro  P empalizada  G portón
         C casa(3x2)  R ruka(3x2)  O fuente(2x2)  N barco(3x2)  h heno  b matorral  B barril  Y rewe  w trigo  M cerro  V mar  F fogata  f incendio  X ruina
   npcs: [id, aspecto, x, y, frases, {in: pasos en que aparece, w: radio de paseo}]
   patrols: [x, y, dirección, mín, máx]   guests: [aspecto, x, y] */
const BLOCKS = ['El Conquistador y su paje', 'La insurrección', 'El toqui joven', 'La campaña final'];
const santiago = () => mk(28, 18, '#', [['C', 2, 2], ['C', 7, 2], ['C', 12, 2], ['C', 18, 2], ['C', 23, 2], ['O', 13, 8], ['T', 10, 7], ['T', 17, 7], ['T', 10, 10], ['T', 17, 10], ['C', 2, 13], ['C', 7, 13], ['C', 18, 13], ['C', 23, 13], ['h', 2, 8], ['h', 3, 8], ['B', 5, 7], ['h', 2, 10], ['B', 22, 8], ['B', 23, 8], ['T', 25, 10], ['G', 13, 17]]);
const STORY = [];

/* ---------- I. El Conquistador y su paje ---------- */
STORY.push(
  {
    name: 'ANDALIÉN', title: 'Noche en Andalién', when: 'Río Andalién, 1550', icon: 'spr:curinancu', look: 'paje', zone: 'town',
    memo: 'Una aldea junto al río, un amigo y un padre que mira lejos.',
    scenes: [
      {
        ground: 'grass', start: [11, 10], loot: [[21, 12]],
        map: mk(24, 16, 'TTAT', [['R', 4, 3], ['R', 10, 2], ['R', 17, 4], ['F', 11, 7], ['Y', 14, 7], ['~', 1, 13, 7, 2], ['w', 16, 9, 4, 2]], 'bTo', 9),
        npcs: [
          ['nancu', 'nino', 7, 9, ['Ñancu: Los piñones están cerca de los árboles grandes. ¡Te gano!']],
          ['machi', 'machi', 15, 6, ['Anciana: El humo se fue hacia el sur. No me gusta cuando el humo se apura.']],
          ['padre', 'curinancu', 12, 5, ['Curiñancu: Anda con tu amigo, hijo. Los jefes tenemos que conversar.']],
          ['mujer', 'mujer', 18, 7, ['Mujer: El trigo viene bueno este año, si nos dejan cosecharlo.'], { w: 1 }],
          ['pescador', 'aldeano', 4, 11, ['Pescador: Vi hombres de metal al otro lado del río. Venían con animales enormes.']]]
      },
      {
        ground: 'grass', dark: 'night', zone: 'night', start: [2, 13],
        map: mk(24, 16, 'TTAT', [['R', 4, 3], ['R', 10, 2], ['f', 18, 5], ['f', 5, 6], ['f', 13, 10], ['X', 17, 10], ['d', 2, 8, 20, 1], ['d', 9, 4, 1, 10], ['d', 15, 3, 1, 11], ['T', 12, 12], ['T', 6, 11], ['o', 7, 11], ['T', 12, 6], ['b', 18, 12], ['T', 19, 12]]),
        patrols: [[5, 8, RIGHT, 2, 12], [15, 4, DOWN, 3, 12], [20, 8, LEFT, 16, 21]],
        npcs: [['padre', 'curinancu', 21, 3]]
      }],
    steps: [
      {
        type: 'talk', text: 'Habla con tu gente',
        intro: ['Mucho antes de ser toqui, Lautaro fue un muchacho de una aldea a orillas del río Andalién.', 'Muévete con las flechas y acércate a las personas. Con X conversas.'],
        say: {
          nancu: ['Ñancu: ¡Lautaro! Mi mamá quiere piñones para la noche.', { ask: '¿Qué le respondes?', opts: [['¡Vamos!', ['Ñancu: ¡Sabía que dirías eso!']], ['¿Y si vienen?', ['Ñancu: Si vienen los hombres de metal, corremos. Nadie corre como nosotros.']]] }],
          padre: ['Curiñancu: Hijo, los extranjeros cruzaron el gran río. Traen animales que parecen parte de su cuerpo.', 'Lautaro: ¿Son dioses, padre?', 'Curiñancu: No lo sé. Por eso hay que mirar bien antes de temer.'],
          machi: ['Anciana: Tú, el de los ojos quietos. Las aves dicen tu nombre y no entiendo por qué.']
        }
      },
      { type: 'collect', kind: 'basket', text: 'Junta 5 canastos de piñones', items: [[2, 7], [20, 2], [15, 2], [21, 10], [9, 13]], after: ['Ñancu: ¡Llegamos a tiempo! Mira, ya se hace de noche.', 'Un trueno sin nubes sacude la aldea. No es un trueno. Son arcabuces.'] },
      {
        type: 'talk', scene: 1, text: 'Llega hasta tu padre sin ser visto',
        intro: ['Los hombres de Valdivia cayeron sobre el campamento. Todo arde.', 'Cruza cuando los guardias miren hacia otro lado. La luz amarilla es lo que alcanzan a ver.'],
        say: { padre: ['Curiñancu: ¡Hijo! Quédate a mi lado y no bajes la mirada.', 'Valdivia: ¿Quién es este joven? No tiembla. Vendrá conmigo y aprenderá a servir a mi rey.', 'Curiñancu: Llévatelo, extranjero. Volverá solo, cuando sea la hora de guiarnos.', 'Valdivia: ¿Cómo te llamas, muchacho?', 'Lautaro: Lautaro.'] }
      }],
    outro: ['Esa noche Lautaro dejó su aldea caminando junto al caballo del Conquistador.', 'No lloró. Iba contando los soldados.']
  },
  {
    name: 'CABALLERIZAS', title: 'Las caballerizas de Penco', when: 'Fuerte de Penco, 1551', icon: 'horse:overo', look: 'paje', zone: 'town',
    memo: 'El caballo y el jinete no son un solo ser. Son dos, y los dos se cansan.',
    scenes: [{
      ground: 'dirt', start: [12, 13], loot: [[24, 2]],
      map: mk(26, 16, 'P', [['C', 11, 2], ['C', 20, 4], ['h', 2, 2, 5, 1], ['P', 1, 7, 4, 1], ['P', 7, 7, 3, 1], ['B', 16, 3], ['B', 17, 3], ['h', 2, 13, 2, 1], ['B', 24, 13], ['P', 19, 10, 3, 1]]),
      npcs: [
        ['mozo', 'mozo', 10, 5, ['Mozo: ¡Con calma, que muerden!']],
        ['marcos', 'marcos', 15, 9, ['Marcos Veas: Cuando quieras aprender otra palabra en castellano, me buscas.'], { w: 1 }],
        ['artillero', 'arcabucero', 22, 9, ['Artillero: Si ves humo en la mecha, hazte a un lado.']],
        ['canon', 'cannon', 20, 9, ['Un cañón de bronce. Está frío. Apunta siempre al mismo lugar.']],
        ['soldado', 'soldado', 18, 13, ['Soldado: Esta armadura pesa más que mis pecados.']],
        ['fraile', 'fraile', 8, 11, ['Fraile: Todos somos hijos de Dios, muchacho. Ojalá aquí lo recordaran.'], { w: 1 }],
        ['valdivia', 'valdivia', 14, 5, ['Valdivia: Sigue así. En la corte me envidiarían un paje como tú.']]]
    }],
    steps: [
      { type: 'talk', text: 'Habla con el mozo de cuadra', intro: ['Lautaro trabaja en las caballerizas de Pedro de Valdivia. Habla poco y mira mucho.'], say: { mozo: ['Mozo: Tú eres el paje nuevo. Tres caballos se soltaron y a mí no me hacen caso.', 'Mozo: Acércate y cálmalos con X. Se asustan: a cada uno hay que insistirle tres veces.'] } },
      { type: 'tame', text: 'Calma los 3 caballos con X', horses: [[4, 10, 'cafe'], [18, 6, 'overo'], [7, 4, 'negro']], after: ['El caballo overo apoya la cabeza en el hombro de Lautaro. Está empapado de sudor.', 'Lautaro: Te cansas igual que yo. Entonces no eres un demonio.'] },
      {
        type: 'talk', text: 'Aprende de 3 personas cómo pelean',
        say: {
          marcos: ['Marcos Veas: Soy el capitán Marcos Veas. No pongas esa cara, no muerdo.', { ask: '¿Qué le preguntas?', opts: [['¿Por qué vinieron?', ['Marcos Veas: Unos por oro, otros por fama. Yo ya no me acuerdo, amigo.']], ['¿Cómo se pelea?', ['Marcos Veas: En línea y sin miedo. Si la línea se rompe, cada uno está solo.']]] }, 'Marcos Veas: Me caes bien. Aquí tienes un amigo.'],
          artillero: ['Artillero: Un cañón es lento. Entre tiro y tiro alcanzas a rezar un Padrenuestro.', 'Lautaro cuenta en silencio cuánto dura un Padrenuestro.'],
          soldado: ['Soldado: ¿Correr con esto puesto? En el barro me hundo hasta la rodilla.', 'Lautaro mira el barro. Después mira los pantanos, más allá del fuerte.']
        }
      },
      { type: 'talk', text: 'Preséntate ante Valdivia', say: { valdivia: ['Valdivia: Me dicen que calmaste a mis caballos. Tienes un don.', 'Valdivia: Mañana volvemos a Santiago. Vendrás conmigo. Verás una ciudad de verdad.', 'Lautaro: Sí, señor.'] } }],
    outro: ['Los caballos se cansan. El cañón es lento. La armadura se hunde.', 'Lautaro guardó las tres cosas como quien guarda semillas.']
  },
  {
    name: 'CAMINO AL NORTE', title: 'Camino al norte', when: 'Fines del invierno de 1552', icon: 'spr:puma', look: 'paje', weapon: 'vara', zone: 'field',
    memo: 'La primera vez que Lautaro deja su tierra. La Cruz del Sur queda atrás.',
    scenes: [{
      ground: 'grass', start: [4, 7], loot: [[22, 1], [36, 9]],
      map: mk(46, 11, 'TTA', [['d', 0, 5, 46, 1], ['~', 14, 1, 2, 9], ['=', 14, 5, 2, 1], ['~', 32, 1, 2, 9], ['=', 32, 5, 2, 1], ['R', 21, 7]], 'Tob', 26),
      npcs: [
        ['alderete', 'capitan', 3, 3, ['Alderete: ¡No te separes de la columna!'], { in: [0] }],
        ['anciana', 'machi', 25, 8, ['Anciana: Hijo, tienes la cara de Curiñancu. Sigue. No digas nada. Sigue.']]]
    }],
    steps: [
      { type: 'talk', text: 'Habla con el capitán Alderete', intro: ['Valdivia parte a Santiago antes de la primavera. El viaje dura semanas.'], say: { alderete: ['Alderete: Paje, los pumas siguen a la columna. Toma esta vara y no te alejes del Gobernador.', 'Pulsa Z para golpear con la vara.'] } },
      { type: 'escort', text: 'Cuida la marcha de Valdivia', from: [1, 5], to: 43 }],
    outro: ['Valdivia: Detrás de esos cerros está Santiago. ¿Qué miras tanto hacia el sur?', 'Lautaro: Las montañas, señor.', 'No miraba las montañas. Estaba aprendiendo el camino de vuelta.']
  },
  {
    name: 'SANTIAGO', title: 'La casa del Gobernador', when: 'Santiago, primavera de 1552', icon: 'spr:guacolda', look: 'paje', zone: 'town',
    memo: 'Dos calles, una plaza y una puerta al sur. La capital cabe en la memoria.',
    scenes: [{
      ground: 'stone', start: [5, 9], loot: [[26, 16]], map: santiago(),
      npcs: [
        ['valdivia', 'valdivia', 13, 5, ['Valdivia: Esta casa ya parece una corte.']],
        ['dama', 'dama', 19, 6, ['Dama: Dicen que el sur es tan verde que duele mirarlo.'], { w: 1 }],
        ['fraile', 'fraile', 8, 6, ['Fraile: Ve con Dios, hijo.'], { w: 1 }],
        ['marcos', 'marcos', 16, 12, ['Marcos Veas: El que conoce una ciudad por la noche la conoce de verdad.']],
        ['capitan', 'capitan', 15, 5, ['Capitán: ¡Págueme, Gobernador!'], { in: [2, 3] }],
        ['caballo', 'horse', 4, 9, ['El overo resopla y te empuja con el hocico.']],
        ['guacolda', 'guacolda', 3, 11, ['Guacolda: Disimula. Nos miran.'], { in: [3] }],
        ['nino', 'nino', 21, 11, ['Niño: Mi papá trabaja en las minas. Hace mucho que no vuelve.'], { w: 1 }]]
    }],
    steps: [
      { type: 'talk', text: 'Preséntate ante Valdivia', intro: ['Santiago del Nuevo Extremo. Casas de adobe, una plaza y mucho ruido de campanas.'], say: { valdivia: ['Valdivia: ¡El sur está ganado, señores! Paje, esta noche hay banquete. Avisa a mis invitados.'] } },
      {
        type: 'talk', text: 'Avisa a los tres invitados',
        say: {
          dama: ['Dama: ¿Un banquete? Iré, si el Gobernador no vuelve a contar la batalla de Pavía.', 'Dama: Por la puerta del sur entra el trigo. Sin ese trigo aquí no se come.'],
          fraile: ['Fraile: Iré a bendecir la mesa. Alguien tiene que hablar por los que trabajan en las minas.', 'Lautaro: ¿Y lo escuchan, padre?', 'Fraile: Casi nunca.'],
          marcos: ['Marcos Veas: ¡Amigo! Esta ciudad se sostiene con treinta arcabuces y mucha suerte. No le digas a nadie.', { ask: 'Marcos se ríe. ¿Y tú?', opts: [['Reír con él', ['Marcos Veas: Así me gusta. Un día tú y yo vamos a comer pan en paz.']], ['Guardar silencio', ['Marcos Veas: A veces me pregunto qué piensas cuando te callas. Un día comeremos pan en paz y me lo cuentas.']]] }]
        }
      },
      { type: 'talk', dark: 'dusk', zone: 'night', text: 'Atiende la mesa del Gobernador', intro: ['Esa noche corren el vino y los dados.'], say: { valdivia: ['Capitán: Gana la casa. Me debe trescientos pesos, Gobernador.', 'Valdivia: No tengo oro aquí. Le apuesto un cacique.', 'Los dados ruedan. Valdivia pierde.', 'Valdivia: ¡No le debo nada! ¡Los dados estaban cargados!', 'Lautaro sostiene la jarra. Acaba de ver a su señor apostar a un hombre, perderlo y mentir.'] } },
      {
        type: 'talk', dark: 'night', text: 'Alguien te llama en la caballeriza',
        say: { guacolda: ['Guacolda: Lautaro, no te asustes.', 'Lautaro: ¿Cómo sabes mi nombre? Aquí todos me dicen paje.', 'Guacolda: Soy Guacolda. Sirvo en la casa de Villagra. Hay un hombre escondido en el jardín.', 'Guacolda: Trae un mensaje de Cayumanque, de tu tierra. Solo hablará contigo.', { ask: '¿Qué le dices?', opts: [['Iré esta noche', ['Guacolda: Cuídate de la ronda. A los nuestros nos prohíben andar de noche.']], ['¿Por qué me ayudas?', ['Guacolda: Porque hace años que nadie me hablaba en nuestra lengua.']]] }] }
      }],
    outro: ['La mano de Guacolda estaba tibia. Lautaro se quedó mirando la puerta mucho después de que ella se fue.']
  },
  {
    name: 'LA SAETA', title: 'La saeta ensangrentada', when: 'Santiago, esa misma noche', icon: 'tile:arrow', look: 'paje', zone: 'night', dark: 'night',
    memo: 'Una flecha roja cruzó ríos y montañas para llegar a tu mano.',
    scenes: [{
      ground: 'stone', start: [5, 9], loot: [[2, 16]], map: santiago(),
      npcs: [['mensajero', 'cayumanque', 26, 5, null, { in: [0] }], ['naranjo', 'none', 9, 11, null, { in: [1] }]]
    }],
    steps: [
      {
        type: 'talk', text: 'Llega al jardín de Villagra, al este', wound: true, patrols: [[8, 5, RIGHT, 2, 21], [6, 11, RIGHT, 2, 22], [16, 5, DOWN, 5, 15], [23, 6, DOWN, 5, 7]],
        intro: ['Toque de queda. Si la ronda te descubre, se acabó.', 'Las casas y los árboles tapan la vista de los guardias. Espera y cruza.'],
        say: { mensajero: ['Mensajero: ¿Lautaro, hijo de Curiñancu?', 'El hombre pone algo en tu mano y desaparece sin decir más.', 'Es una flecha manchada de sangre. En tu tierra quiere decir una sola cosa: guerra.', 'Guardia: ¡Alto ahí! ¡Un indio en la calle!', 'Un golpe de espada te abre el hombro. El guardia te da por muerto y sigue su ronda.'] }
      },
      { type: 'talk', text: 'Vuelve al jardín de los naranjos', patrols: [[20, 5, LEFT, 12, 22], [14, 11, RIGHT, 13, 22]], say: { naranjo: ['Caes junto a los naranjos. Una mano pequeña te aprieta la herida.', 'Guacolda: No hables. Ya pasó. Ya pasó.', 'Lautaro: Me llaman, Guacolda. Tengo que volver.', 'Guacolda: Entonces vuelve. Pero no me olvides aquí.', { ask: 'Guacolda espera.', opts: [['Volveré por ti', ['Lautaro: Volveré por ti. Y no vendré solo.']], ['Te llevaré al sur', ['Lautaro: Vas a ver de nuevo la selva. Te lo prometo.']]] }] } }],
    outro: ['Desde esa noche Lautaro llevó la flecha escondida bajo el poncho.', 'Y esperó. El que espera también está peleando.']
  }
);

/* ---------- II. La insurrección ---------- */
STORY.push(
  {
    name: 'EL CONSEJO', title: 'El consejo de Colocolo', when: 'Arauco, 1553', icon: 'spr:colocolo', look: 'caupolican', zone: 'camp',
    memo: 'Muy al sur, los caciques buscan un solo jefe. Tú eres Caupolicán.',
    scenes: [{
      ground: 'grass', start: [11, 11], loot: [[2, 2]],
      map: mk(24, 14, 'TAT', [['R', 10, 1], ['F', 11, 6], ['Y', 14, 3], ['R', 3, 8], ['R', 18, 9], ['o', 7, 4]], 'bT', 6),
      npcs: [
        ['colocolo', 'colocolo', 11, 4, ['Colocolo: La paciencia también es un arma.']],
        ['lincoyan', 'chillican', 7, 7, ['Lincoyán: Un día y una noche. Supera eso.']],
        ['puren', 'leucoton', 16, 6, ['Purén: Me duelen hasta los dientes.']],
        ['tucapel', 'tucapel', 14, 9, ['Tucapel: Menos palabras y más mazas.']],
        ['cayumanque', 'cayumanque', 7, 10, ['Cayumanque: Mi flecha ya va camino a Santiago.']]]
    }],
    steps: [
      { type: 'talk', text: 'Preséntate ante Colocolo', intro: ['Mientras Lautaro espera en Santiago, los caciques se reúnen en un claro del sur.', 'Ahora eres Caupolicán. Has caminado días enteros para llegar.'], say: { colocolo: ['Colocolo: Caupolicán, por fin. Todos quieren mandar y ninguno quiere obedecer.', 'Colocolo: Propuse una prueba: será toqui quien más tiempo cargue un tronco. En verdad, te estaba esperando.'] } },
      {
        type: 'talk', text: 'Habla con los otros caciques',
        say: {
          lincoyan: ['Lincoyán: Lo cargué un día, una noche y medio día más. Y bailando.', 'Caupolicán: Entonces tendré que bailar más.'],
          puren: ['Purén: Al principio no pesa. Después pesa el tronco. Al final pesa uno mismo.', 'Caupolicán: Gracias por el consejo.'],
          tucapel: ['Tucapel: Yo aguanté catorce horas. Me aburrí, no me cansé. Que quede claro.', { ask: 'Tucapel te mira fijo.', opts: [['Te creo', ['Tucapel: Más te vale.']], ['¿Te aburriste?', ['Tucapel: ¡Y ahora me estoy aburriendo de ti!']]] }],
          cayumanque: ['Cayumanque: En la casa de Valdivia vive un hijo de Curiñancu. Sabe todo lo que ellos saben.', 'Cayumanque: Si gana el que piensa, y no solo el que empuja, ese muchacho vendrá con nosotros.']
        }
      },
      { type: 'talk', dark: 'dusk', text: 'Dile a Colocolo que estás listo', say: { colocolo: ['Colocolo: ¿Listo?', 'Caupolicán: Me falta un ojo, no los hombros.', 'Sigue el ritmo y pulsa la flecha indicada cuando entre en el cuadro.'] } },
      { type: 'rhythm', text: '', notes: 30 }],
    outro: ['El sol salió dos veces y el tronco seguía en alto.', 'Colocolo: ¡Sobre esos hombros descansa Arauco! Caupolicán es nuestro toqui.']
  },
  {
    name: 'LOS LEÑADORES', title: 'Los leñadores de Arauco', when: 'Fuerte de Arauco, 1553', icon: 'tile:wood', look: 'caupolican', zone: 'field',
    memo: 'Ochenta hombres cargados de leña. Debajo de la leña, las mazas.',
    scenes: [{
      ground: 'grass', start: [13, 15], loot: [[24, 15]],
      map: mk(28, 18, 'TTA', [['P', 5, 1, 18, 1], ['P', 5, 8, 18, 1], ['P', 5, 1, 1, 8], ['P', 22, 1, 1, 8], ['d', 6, 2, 16, 6], ['C', 7, 2], ['C', 18, 2], ['B', 12, 2], ['B', 13, 2], ['F', 14, 5], ['G', 13, 8], ['d', 13, 9, 1, 6]], 'Tbo', 12),
      npcs: [
        ['l1', 'guerrero', 10, 12, ['Leñador: Pesa más la espera que la leña.'], { in: [0, 1] }],
        ['l2', 'guerrero', 17, 12, ['Leñador: Cara de cansado. Ya la tengo.'], { in: [0, 1] }],
        ['l3', 'aldeano', 7, 14, ['Leñador: Mi abuelo decía: el que golpea primero, conversa después.'], { in: [0, 1] }],
        ['guardia', 'soldado', 12, 9, ['Guardia: Hoy hace frío. ¡Apúrense con esa leña!'], { in: [0, 1, 2] }],
        ['l4', 'guerrero', 9, 5, null, { in: [4] }]]
    }],
    steps: [
      { type: 'collect', kind: 'wood', text: 'Junta 4 atados de leña', items: [[3, 11], [24, 12], [4, 16], [21, 15]], intro: ['El fuerte de Arauco tiene cañones y puente levadizo. De frente no se puede.', 'Caupolicán: Ellos necesitan leña. Nosotros se la vamos a llevar.'] },
      {
        type: 'talk', carry: true, text: 'Reparte la leña a tus hombres',
        say: { l1: ['Caupolicán: La maza va adentro del atado. Nadie la toca hasta mi señal.', 'Leñador: ¿Cuál es la señal?', 'Caupolicán: Cuando yo bote la leña.'], l2: ['Leñador: Caminaré despacio y mirando el suelo. Ellos creen que así somos.'], l3: ['Leñador: Los demás esperan entre los árboles, cerrando los caminos.'] }
      },
      { type: 'talk', carry: true, zone: 'night', text: 'Convence al guardia del portón', say: { guardia: ['Guardia: ¡Alto! ¿Qué traen ahí?', { ask: '¿Qué respondes?', opts: [['Leña, señor', ['Guardia: Ya era hora. Pasen, pasen.']], ['El frío es malo', ['Guardia: Y que lo digas. Pasen, y dejen algo en la garita.']]] }] } },
      { type: 'reach', carry: true, text: 'Entra a la plaza del fuerte', at: [13, 6] },
      { type: 'talk', carry: true, text: 'Da la señal junto a las casas', say: { l4: ['Leñador: Estamos todos adentro, toqui.', 'Caupolicán deja caer la leña.', 'Caupolicán: ¡AHORA!'] } },
      { type: 'waves', weapon: 'maza', carry: false, zone: 'battle', text: 'Toma el fuerte de Arauco', guests: [['guerrero', 9, 6], ['guerrero', 17, 6], ['guerrero', 11, 4]], list: [[['soldado', 16, 3], ['soldado', 19, 5], ['soldado', 8, 7]], [['soldado', 20, 7], ['arcabucero', 16, 2], ['soldado', 7, 4]], [['capitan', 15, 7, { name: 'Un joven hidalgo' }], ['soldado', 19, 6]]] }],
    outro: ['Un joven español salió solo a desafiar a todo un ejército. Le abrieron paso con respeto.', 'Los demás huyeron de noche. Por primera vez, un fuerte de Valdivia cambiaba de dueño.', 'Caupolicán: Ahora, Tucapel.']
  },
  {
    name: 'LA VÍSPERA', title: 'La víspera', when: 'Concepción, diciembre de 1553', icon: 'spr:nancu', look: 'paje', zone: 'town',
    memo: 'Tres mil flecheros marchan con Valdivia. Las flechas miran a quien las lleva.',
    scenes: [
      {
        ground: 'stone', start: [9, 9], map: mk(20, 12, '#', [['C', 2, 2], ['C', 8, 2], ['C', 15, 2], ['B', 6, 3], ['B', 13, 3], ['T', 3, 8], ['T', 16, 8], ['G', 10, 11]]),
        npcs: [
          ['valdivia', 'valdivia', 9, 5, ['Valdivia: Mi yelmo, paje. El de las esmeraldas.']],
          ['cayumanque', 'cayumanque', 12, 6, ['Cayumanque: Es un honor servir al Gobernador.']],
          ['c1', 'capitan', 5, 6, ['Bobadilla: Un par de cargas y a casa.']],
          ['c2', 'marcos', 14, 9, ['Marcos Veas: No me toca ir esta vez. Cuídate, amigo.']]]
      },
      {
        ground: 'hill', dark: 'night', zone: 'night', start: [5, 11], loot: [[2, 2]],
        map: mk(28, 16, 'TTA', [['F', 7, 10], ['F', 12, 5], ['F', 18, 11], ['h', 11, 11], ['B', 14, 11], ['B', 9, 4], ['h', 16, 6], ['T', 15, 9], ['T', 16, 9], ['T', 21, 6], ['T', 21, 7], ['o', 10, 7], ['d', 9, 8, 13, 1], ['d', 19, 2, 1, 12], ['d', 13, 2, 1, 12]]),
        npcs: [
          ['nancu', 'nancu', 8, 12, ['Ñancu: Ve. Yo te cubro.']],
          ['f1', 'guerrero', 6, 9, ['Guerrero: Dicen que mañana disparamos contra los nuestros. Yo no sé si pueda.']],
          ['valdivia', 'valdivia', 11, 3, ['Valdivia: Demasiado silencio. No me gusta esta selva.']],
          ['cayumanque', 'cayumanque', 25, 3]]
      }],
    steps: [
      {
        type: 'talk', text: 'Escucha al cacique y a Valdivia', intro: ['El fuerte de Arauco ha caído. Valdivia se arma para castigar a los rebeldes.', 'Entonces llega una visita que nadie esperaba.'],
        say: {
          cayumanque: ['Cayumanque: Gobernador, vengo en paz. Le ofrezco tres mil flecheros contra los rebeldes.', 'Lautaro aprieta los dientes. ¡Cayumanque, el que envió la flecha, vendiéndose!'],
          valdivia: ['Valdivia: Paje, tú mandarás a esos flecheros. Hablan tu lengua.', 'Valdivia te mira un instante más de lo normal. Después de tres años se da cuenta de que no sabe nada de ti.']
        }
      },
      {
        type: 'talk', scene: 1, text: 'Habla con el flechero de la fogata', intro: ['Última noche antes de Tucapel. El bosque está demasiado callado.'],
        say: { nancu: ['Ñancu: Nadie corre como nosotros.', 'Lautaro: ¿Qué dijiste?', 'Ñancu: Andalién. Los piñones. ¿Tanto he crecido?', 'Lautaro: ¡Ñancu!', 'Ñancu: Baja la voz. Cayumanque está en el bosque, al noreste. Quiere verte. Los centinelas no duermen.'] }
      },
      {
        type: 'talk', text: 'Llega al bosque sin que te vean', patrols: [[11, 8, RIGHT, 9, 21], [19, 4, DOWN, 2, 13], [13, 12, UP, 2, 13]],
        say: { cayumanque: ['Cayumanque: En Concepción me miraste con odio. Bien hecho. Si tú me creíste, Valdivia también.', 'Lautaro: Entonces los tres mil flecheros...', 'Cayumanque: Son tuyos. Yo puse las flechas en tus manos. Tú decides hacia dónde apuntan.', { ask: 'La flecha de la guerra pesa en tu poncho.', opts: [['Estoy listo', ['Cayumanque: Tu padre lo sabía. Los demás hemos tenido que esperar.']], ['Tengo miedo', ['Cayumanque: Bien. El miedo afina la mirada. Que no te tape la boca.']]] }] }
      },
      { type: 'talk', patrols: [], text: 'Vuelve con Ñancu', say: { nancu: ['Lautaro: Mañana, cuando toque la trompeta, los flecheros apuntarán hacia el otro lado.', 'Ñancu: Llevo tres años esperando que alguien diga eso. Voy contigo. Desde ahora y hasta el final.', { join: 'nancu' }] } }],
    outro: ['Al amanecer el ejército siguió su marcha. Entre los árboles, miles de ojos lo miraban pasar.']
  },
  {
    name: 'TUCAPEL', title: 'Tucapel', when: '25 de diciembre de 1553', icon: 'tile:fire', look: 'paje', zone: 'night',
    memo: 'En lo alto de la loma, con la trompeta en la mano, un paje deja de serlo.',
    scenes: [{
      ground: 'hill', start: [4, 9], loot: [[2, 15]],
      map: mk(32, 18, 'TTA', [['P', 20, 1, 11, 1], ['X', 21, 2], ['X', 24, 2], ['f', 27, 3], ['X', 29, 2], ['f', 22, 5], ['M', 9, 1, 1, 5], ['M', 9, 12, 1, 5], ['o', 9, 6], ['o', 9, 11], ['X', 28, 14], ['f', 25, 14]], 'obT', 8),
      npcs: [
        ['valdivia', 'valdivia', 7, 9, null, { in: [0] }],
        ['f1', 'guerrero', 3, 6, ['Guerrero: Esperamos tu señal.'], { in: [0] }],
        ['f2', 'mujer', 5, 12, ['Guerrera: La cuerda está tensa.'], { in: [0] }]]
    }],
    steps: [
      {
        type: 'talk', text: 'Prepara a los flecheros', intro: ['El fuerte de Tucapel humea en ruinas. De los cerros bajan miles de guerreros.', 'La batalla va mal. Los guerreros empiezan a retroceder.'],
        say: {
          valdivia: ['Valdivia: ¡Ya casi son nuestros! Paje, quédate en la loma con tus flecheros.', 'Valdivia: Tú eres mi última carta. Cuando toque atacar, ¡ataca!', 'Lautaro: Atacaré, señor.'],
          f1: ['Guerrero: Los nuestros retroceden. ¿Qué hacemos?', 'Lautaro: Mirar los caballos. ¿Ves la espuma? Un poco más. Solo un poco más.'],
          f2: ['Guerrera: ¿Es verdad que serviste la mesa de Valdivia?', 'Lautaro: Es verdad. Hoy retiro los platos.']
        }
      },
      {
        type: 'waves', look: 'hero', weapon: 'lanza', horn: true, zone: 'battle', text: 'Cambia el rumbo de la batalla', guests: [['guerrero', 3, 7], ['guerrero', 5, 11], ['guerrero', 6, 8]],
        intro: ['Lautaro se arranca la camisa de paje, sube a la loma y hace sonar la trompeta.', 'Lautaro: ¡Hermanos! ¡Sus caballos no tienen aliento! ¡Los hombres de metal también se cansan!', 'Lautaro: ¡No hay batalla perdida mientras quede uno de pie! ¡Por nuestra tierra!', 'Pulsa C para tocar el cuerno: tu grupo ataca con más fuerza y el enemigo cercano vacila.'],
        list: [[['soldado', 13, 6, { stun: 200 }], ['soldado', 14, 9, { stun: 200 }], ['soldado', 13, 12, { stun: 200 }]], [['soldado', 22, 7], ['jinete', 24, 9], ['soldado', 22, 12], ['arcabucero', 23, 10]], [['jinete', 26, 7], ['jinete', 26, 11], ['soldado', 22, 8], ['capitan', 23, 9, { name: 'Capitán Bobadilla' }]]]
      }],
    outro: ['Los guerreros que huían se dieron vuelta. Nadie había visto nunca algo así.', 'En la loma, Colocolo sonrió. Y entre el humo apareció un jinete de capa grana.']
  },
  {
    name: 'EL DUELO', title: 'El Conquistador y el héroe', when: 'Tucapel, al atardecer', icon: 'spr:valdivia', look: 'hero', weapon: 'lanza', horn: true, zone: 'boss',
    memo: 'El maestro y el alumno, frente a frente.',
    scenes: [
      { ground: 'ash', dark: 'dusk', start: [8, 9], solo: true, map: mk(17, 12, 'P', [['X', 2, 2], ['X', 14, 2], ['f', 5, 2], ['f', 11, 2], ['X', 2, 9], ['X', 14, 9]]) },
      {
        ground: 'grass', dark: 'night', zone: 'camp', start: [10, 10], map: mk(22, 13, 'TAT', [['F', 10, 5], ['R', 3, 2], ['R', 16, 2], ['Y', 13, 3]], 'bT', 4),
        npcs: [
          ['valdivia', 'valdivia', 10, 7, ['Valdivia: Mira qué claras se ven las estrellas aquí.']], ['colocolo', 'colocolo', 8, 4, ['Colocolo: Hoy tu nombre dará la vuelta a la tierra.']],
          ['caupolican', 'caupolican', 12, 5, ['Caupolicán: Peleas como si el suelo te empujara.']], ['cacique', 'puchecalco', 14, 7, ['El viejo cacique aprieta su garrote y no contesta.']]]
      }],
    steps: [
      { type: 'waves', text: 'Vence a Pedro de Valdivia', intro: ['Valdivia: ¿Tú? ¿Mi paje?', 'Lautaro: Me llamo Lautaro. Se lo dije la primera noche.', 'Lautaro: ¡Huya, Valdivia! ¡Todavía puede irse!', 'Valdivia: ¿Huir? ¡Traidor! ¡En guardia!'], list: [[['valdivia', 8, 3]]] },
      {
        type: 'talk', scene: 1, text: 'Habla en el consejo', intro: ['Esa noche los caciques juzgan al prisionero.'],
        say: {
          valdivia: ['Valdivia: Te lo di todo, muchacho.', 'Lautaro: Me dio un oficio que no pedí. Lo demás lo aprendí mirando.', { ask: '¿Qué pides al consejo?', opts: [['Que viva', ['Lautaro: Pido su vida. No quiero que nos parezcamos a ellos.']], ['Que se vaya lejos', ['Lautaro: Que se vaya al norte y cuente lo que vio. Eso vale más que su muerte.']]] }],
          colocolo: ['Colocolo: El muchacho pide clemencia. Sus razones pesan. Caciques, hablemos con calma.'],
          caupolican: ['Caupolicán: Sin ti, hoy estaríamos corriendo. Desde ahora mandas a mi lado.']
        }
      }],
    outro: ['Lautaro estaba convenciendo al consejo. Pero un viejo cacique, ciego de rabia, no quiso esperar.', 'Un solo golpe de garrote terminó con el juicio y con el conquistador de Chile.', 'Lautaro no celebró esa muerte. Se quedó junto al fuego hasta la mañana.']
  }
);

/* ---------- III. El toqui joven ---------- */
STORY.push(
  {
    name: 'LOS RELEVOS', title: 'Muchos ejércitos', when: 'Arauco, fines de 1553', icon: 'spr:tucapel', look: 'hero', weapon: 'lanza', horn: true, zone: 'camp',
    memo: 'Ellos tienen un ejército. Nosotros tendremos muchos, uno detrás de otro.',
    scenes: [{
      ground: 'grass', start: [14, 14], loot: [[27, 2]], horse: [18, 14],
      map: mk(30, 18, 'TTA', [['R', 13, 1], ['R', 4, 4], ['R', 23, 4], ['F', 14, 7], ['Y', 17, 4], ['R', 3, 12], ['w', 23, 12, 5, 3]], 'bTo', 10),
      npcs: [
        ['colocolo', 'colocolo', 12, 5, ['Colocolo: Hasta los viejos te escuchan. No lo malgastes.']],
        ['caupolican', 'caupolican', 16, 6, ['Caupolicán: Yo soy el tronco. Tú eres el viento. Hacen falta los dos.']],
        ['tucapel', 'tucapel', 21, 9, ['Tucapel: ¿Vienes a hablar o a pelear?'], { in: [0, 1, 3] }],
        ['chillican', 'chillican', 7, 10, ['Chillicán: Muéstrame orden, no gritos.'], { in: [0, 1, 2, 3, 4, 6] }],
        ['nina', 'nino', 10, 14, ['Niña: ¿Es verdad que hablas con los caballos?'], { w: 2 }],
        ['mujer', 'mujer', 24, 10, ['Mujer: Guarda parte del trigo, toqui. La guerra también come.'], { w: 1 }]]
    }],
    steps: [
      {
        type: 'talk', text: 'Habla con los toquis', intro: ['El consejo nombra a Lautaro capitán general. Tiene menos de veinte años.'],
        say: {
          caupolican: ['Caupolicán: Vencimos una vez. Volverán con más caballos y más cañones.', 'Lautaro: Que vuelvan. Pelearemos por turnos: un escuadrón ataca, otro descansa y otro espera.'],
          colocolo: ['Colocolo: Buena idea. Pero necesitas capitanes que no se rindan. Tucapel no respeta a nadie, y Chillicán respeta solo el orden.']
        }
      },
      { type: 'talk', text: 'Busca a Tucapel, al este', say: { tucapel: ['Tucapel: ¿El paje viene a darme órdenes? Mis órdenes me las da mi maza.', 'Lautaro: Si te gano, peleas conmigo.', 'Tucapel: ¿Y si gano yo?', 'Lautaro: Te cuento cómo es el vino de Valdivia.', 'Tucapel: ¡Ja! ¡Trato hecho!'] } },
      { type: 'waves', solo: true, zone: 'boss', text: 'Gana el combate amistoso', list: [[['rival', 21, 9, { look: 'tucapel', name: 'Tucapel', weapon: WEAPONS.maza }]]] },
      { type: 'talk', solo: false, zone: 'camp', text: 'Ayuda a Tucapel a levantarse', say: { tucapel: ['Tucapel: Hacía años que nadie me botaba. ¡Otra vez! No, mañana. Hoy me duele todo.', 'Tucapel: Iré donde vayas, muchacho. Alguien tiene que cuidarte de los que piensan demasiado.', { join: 'tucapel' }] } },
      { type: 'talk', text: 'Busca a Chillicán, al oeste', say: { chillican: ['Chillicán: He visto a muchos valientes morir en desorden. Tus relevos me interesan.', 'Chillicán: Corre tú primero. Si llegas a cada estandarte a tiempo, mis hombres te seguirán.'] } },
      { type: 'flags', text: 'Llega a cada estandarte a tiempo', n: 6 },
      { type: 'talk', text: 'Vuelve con Chillicán', say: { chillican: ['Chillicán: No gritaste ni una vez y todos entendieron. Eso es mandar.', 'Chillicán: Mi lanza es tuya, toqui. Y también mi consejo, aunque no lo pidas.', { join: 'chillican' }] } }],
    outro: ['Un mensajero interrumpe la fiesta. Catorce jinetes con armadura bajan por la cordillera de Nahuelbuta.', 'Lautaro: No esperen que vengan. Vamos a su encuentro.']
  },
  {
    name: 'LOS CATORCE', title: 'Los Catorce de la Fama', when: 'Nahuelbuta, enero de 1554', icon: 'horse:negro', look: 'hero', weapon: 'lanza', horn: true, zone: 'battle', ground: 'hill',
    memo: 'Catorce jinetes buscan a un Gobernador que ya no existe.',
    scenes: [{
      start: [4, 7], horse: [2, 9], loot: [[17, 1], [32, 11]],
      map: mk(36, 14, 'MMA', [['~', 14, 10, 7, 3], ['M', 10, 1, 2, 3], ['M', 24, 9, 2, 4], ['d', 1, 6, 34, 1], ['A', 8, 10], ['A', 27, 3]], 'ooT', 9),
      npcs: [['mensajero', 'cayumanque', 6, 5, null, { in: [0] }]]
    }],
    steps: [
      { type: 'talk', text: 'Escucha al mensajero', zone: 'camp', say: { mensajero: ['Mensajero: Son catorce, toqui. Los manda Gómez de Almagro. No saben que Valdivia ha muerto.', 'Lautaro: El jinete carga siempre en línea recta. Háganse a un lado y golpeen cuando se detenga.', 'Lautaro: Y si alguien quiere montar, mi overo está ahí atrás.'] } },
      { type: 'waves', zone: 'battle', text: 'Detén a los jinetes', list: [[['jinete', 24, 4], ['jinete', 25, 6], ['jinete', 24, 8], ['jinete', 28, 5]], [['jinete', 30, 4], ['jinete', 31, 6], ['jinete', 30, 8], ['jinete', 33, 5], ['jinete', 33, 7]]], after: ['El cielo se cierra. Los adversarios se separan para respirar.', 'Un flechazo hiere a un jinete. Él mismo se arranca la flecha y vuelve a montar.', 'Lautaro: Son valientes. Que nadie se confíe.'] },
      { type: 'waves', dark: 'storm', text: 'Última carga bajo la tormenta', list: [[['jinete', 28, 4], ['jinete', 29, 8], ['jinete', 31, 5], ['jinete', 31, 7], ['gomez', 27, 6]]] }],
    outro: ['El granizo separó a los que quedaban. Unos pocos llegaron a Purén, a pie y sin yelmo.', 'Mensajero: ¡Lautaro! Francisco de Villagra viene con ocho cañones. Su casa de Concepción lo espera.', 'La casa de Villagra. Allí está Guacolda.']
  },
  {
    name: 'MARIHUENU', title: 'La cuesta de Marihuenu', when: 'Febrero de 1554', icon: 'tile:cannon', look: 'hero', weapon: 'lanza', horn: true, zone: 'camp', ground: 'hill',
    memo: 'Una cuesta frente al mar, unos lazos de enredadera y una buena broma.',
    scenes: [
      {
        start: [12, 12], loot: [[2, 11]],
        map: mk(26, 15, 'MMA', [['V', 1, 1, 3, 9], ['R', 12, 1], ['R', 18, 4], ['F', 12, 6], ['d', 5, 9, 20, 1]], 'Tob', 9),
        npcs: [
          ['tejedor', 'aldeano', 9, 6, ['Aldeano: Enredadera trenzada. Aguanta un caballo entero.']],
          ['millaray', 'millaray', 16, 7, ['Millaray: Los niños ya discuten quién hace de general.']],
          ['nina', 'nino', 18, 8, ['Niña: ¡Yo soy un ejército!'], { w: 1 }],
          ['trewa', 'trewa', 21, 11, ['¡Guau!'], { in: [0, 1] }],
          ['vigia', 'guerrero', 6, 11, ['Guerrero: Suben por la costa. Arrastran los cañones cuesta arriba.']]]
      },
      {
        zone: 'battle', weapon: 'lazo', start: [7, 11], loot: [[24, 13]],
        map: mk(28, 16, 'MMA', [['V', 1, 1, 3, 14], ['V', 4, 14, 8, 1], ['o', 9, 8], ['o', 17, 9], ['o', 13, 5], ['A', 22, 12]], 'obT', 5),
        guests: [['guerrero', 6, 9], ['guerrero', 9, 11]]
      }],
    steps: [
      {
        type: 'talk', text: 'Prepara la batalla', intro: ['Villagra acampa abajo, junto al río. Lautaro lo dejará subir.'],
        say: {
          tejedor: ['Aldeano: Aquí están los lazos, toqui. Varas largas con un nudo corredizo en la punta.', 'Lautaro: Se pasan por el cuello del jinete y se tira. Sin jinete, el caballo se va a su casa.'],
          millaray: ['Millaray: Mis mujeres quieren pelear, no mirar.', 'Lautaro: Hoy harán algo mejor. Tomen lanzas, junten a los niños y párense en el fondo del valle.', 'Millaray: ¿Para qué?', 'Lautaro: Para que Villagra crea que son el segundo ejército.', 'Millaray: Eso me gusta. Pero la próxima vez, lanzas de verdad.'],
          vigia: ['Guerrero: Son ocho cañones, toqui. Cada uno espanta como un volcán.', 'Lautaro: Y cada uno tarda lo que dura un Padrenuestro. Cuenten y avancen.']
        }
      },
      {
        type: 'talk', dark: 'night', text: 'Un perro ladra. ¡Que se calle!', intro: ['De noche, con el ejército escondido, un perro empieza a ladrar.'],
        say: { trewa: ['El perro te muestra los dientes. Está flaco y tiene miedo.', { ask: '¿Qué haces?', opts: [['Darle comida', ['Le das tu charqui. Lo piensa un momento y se lo traga entero.']], ['Sentarte a su lado', ['Te sientas en el suelo. Después de un rato apoya el hocico en tu rodilla.']]] }, 'Lautaro: Te llamarás Trewa. Quiere decir perro. No tengo mucha imaginación a esta hora.', { join: 'trewa' }] }
      },
      {
        type: 'waves', scene: 1, text: 'Silencia los 8 cañones', intro: ['Amanece. Villagra ya está en la cumbre y los caminos se cierran detrás de él.', 'Lautaro: ¡Primero un escuadrón, después otro! ¡Que no descansen!', 'El lazo llega lejos y desmonta a los jinetes de un solo golpe.'],
        list: [
          [['canon', 8, 1, { dir: DOWN, phase: 0 }], ['canon', 12, 1, { dir: DOWN, phase: 45 }], ['canon', 16, 1, { dir: DOWN, phase: 90 }], ['canon', 20, 1, { dir: DOWN, phase: 60 }], ['canon', 26, 4, { dir: LEFT, phase: 20 }], ['canon', 26, 7, { dir: LEFT, phase: 65 }], ['canon', 26, 10, { dir: LEFT, phase: 100 }], ['canon', 26, 13, { dir: LEFT, phase: 40 }], ['jinete', 20, 6], ['arcabucero', 22, 9]],
          [['jinete', 23, 4], ['jinete', 23, 8], ['jinete', 22, 12], ['soldado', 20, 10]]]
      }],
    outro: ['Villagra: ¡Otro ejército en el valle! ¡Nos rodean!', 'En el valle, las mujeres levantan las lanzas y los niños gritan más fuerte que nadie.', 'Lautaro se ríe a carcajadas. Hacía años que no se reía así.']
  },
  {
    name: 'CONCEPCIÓN', title: 'La ciudad vacía', when: 'Concepción, febrero de 1554', icon: 'tile:boat', look: 'hero', weapon: 'lanza', horn: true, zone: 'battle',
    memo: 'Ganar una batalla y llegar tarde a lo único que uno quería.',
    scenes: [
      { ground: 'hill', start: [15, 4], loot: [[28, 2]], map: mk(32, 10, 'MMA', [['.', 0, 2, 32, 5], ['V', 0, 7, 32, 3], ['o', 8, 3], ['o', 13, 5], ['o', 21, 3], ['o', 24, 5]]), guests: [['guerrero', 18, 3], ['guerrero', 18, 6]] },
      {
        ground: 'dirt', zone: 'sad', dark: 'dusk', start: [12, 14], loot: [[2, 13]],
        map: mk(28, 17, 'P', [['V', 1, 1, 26, 3], ['N', 18, 1], ['=', 13, 3, 2, 1], ['C', 3, 6], ['C', 9, 6], ['C', 17, 6], ['C', 23, 6], ['C', 5, 11], ['C', 19, 11], ['B', 12, 9], ['B', 15, 6], ['O', 13, 11], ['G', 13, 16]]),
        npcs: [
          ['puerta', 'none', 18, 8, ['La puerta de Villagra golpea con el viento.']],
          ['cinta', 'none', 24, 9, ['Quedan pisadas pequeñas en el polvo.']],
          ['muelle', 'none', 13, 4, ['El mar no devuelve nada.'], { in: [2] }],
          ['fraile', 'fraile', 7, 9, ['Fraile: Me quedé con los enfermos. Alguien tenía que quedarse.']],
          ['mujer', 'mujer', 21, 14, ['Mujer: Se llevaron todo. Hasta el pan caliente.'], { w: 1 }]]
      }],
    steps: [
      { type: 'waves', text: 'No dejes escapar a más de 5', maxEscape: 5, intro: ['Chivilingo. Los españoles huyen por la cornisa, sobre el mar.', 'Córtales el paso. El que cae al abismo no vuelve a pelear.'], list: [[['soldado', 1, 2, { flee: 1, fleeY: 32 }], ['soldado', 1, 4, { flee: 1, fleeY: 64 }], ['soldado', 2, 6, { flee: 1, fleeY: 96 }]], [['soldado', 1, 3, { flee: 1, fleeY: 48 }], ['soldado', 1, 5, { flee: 1, fleeY: 80 }], ['soldado', 2, 6, { flee: 1, fleeY: 96 }]], [['soldado', 1, 2, { flee: 1, fleeY: 32 }], ['soldado', 2, 4, { flee: 1, fleeY: 64 }], ['soldado', 1, 5, { flee: 1, fleeY: 80 }], ['soldado', 1, 6, { flee: 1, fleeY: 96 }]]], after: ['Lautaro: ¡A Concepción! ¡Ahora mismo!', 'Guerrero: Toqui, no podemos dar un paso más.', 'Lautaro quiere gritarles. Los mira. Tienen razón. Espera tres días, los más largos de su vida.'] },
      {
        type: 'talk', scene: 1, text: 'Busca a Guacolda en la ciudad', intro: ['Concepción. Las puertas están abiertas y nadie responde.'],
        say: { puerta: ['La casa de Villagra. En una silla hay un paño a medio bordar: dos naranjas y una flecha.', 'Lautaro: Estuvo aquí. Hace poco.'], cinta: ['Una cinta de lana enredada en la reja. Apunta hacia el puerto.'], fraile: ['Fraile: Acaban de huir. Los soldados por tierra. Las mujeres y los sirvientes, en los barcos.'] }
      },
      { type: 'talk', text: 'Corre al muelle', say: { muelle: ['Un barco se aleja en la bruma. En la popa hay una figura pequeña que no se mueve.', 'Lautaro: ¡Guacolda!', 'El viento viene del mar. No puede oírte.', 'Tus compañeros se quedan atrás, en silencio. Trewa se sienta a tu lado.'] } }],
    outro: ['Esa tarde ardió Concepción. Lautaro gritó su nombre y sus victorias frente al mar.', 'Sus guerreros lo aclamaban. Solo Ñancu notó que le temblaba la voz.']
  },
  {
    name: 'LA IMPERIAL', title: 'La batalla de las nubes', when: 'La Imperial, 1554', icon: 'tile:araucaria', look: 'hero', weapon: 'lanza', horn: true, zone: 'camp', ground: 'grass',
    memo: 'Hay enemigos que no llevan armadura. El miedo es uno de ellos.',
    scenes: [{
      start: [13, 13], loot: [[2, 14]],
      map: mk(28, 17, 'TTA', [['F', 13, 8], ['R', 5, 3], ['R', 20, 3], ['Y', 13, 4], ['o', 9, 12], ['o', 18, 11]], 'Tob', 14),
      npcs: [
        ['caupolican', 'caupolican', 15, 9, ['Caupolicán: Yo cargué un tronco dos días. Esto pesa más.'], { in: [0, 1] }],
        ['g1', 'guerrero', 6, 8, ['Guerrero: Míralos. Pelean por nosotros.'], { in: [0, 1] }],
        ['g2', 'guerrero', 21, 9, ['Guerrero: No quiero mirar.'], { in: [0, 1] }],
        ['machi', 'machi', 14, 6, ['Machi: Antes de la guerra se le pregunta a la tierra.'], { in: [0, 1] }]]
    }],
    steps: [
      { type: 'talk', text: 'Habla con Caupolicán', intro: ['Queda un gran fuerte español en el sur: la Imperial. Los dos ejércitos se juntan para atacarlo.'], say: { caupolican: ['Caupolicán: Somos miles. Mañana la ciudad será nuestra.', 'Un relámpago parte el cielo en dos. La gente deja caer las armas.'] } },
      {
        type: 'talk', dark: 'storm', zone: 'boss', text: 'Habla con los que tienen miedo',
        say: {
          g1: ['Guerrero: ¡Mira las nubes, toqui! ¡Son nuestros muertos peleando contra los de ellos!', { ask: '¿Qué le dices?', opts: [['Es solo lluvia', ['Guerrero: No, toqui. Tú viviste lejos. Por eso no los ves.']], ['¿Quién va ganando?', ['Guerrero: Las nubes de ellos empujan. Nos están corriendo.']]] }],
          g2: ['Guerrero: Mi abuelo está ahí arriba. Reconocí su manera de caminar.', 'Lautaro mira el cielo. Le gustaría ver algo. Solo ve nubes, y se siente muy solo.'],
          machi: ['Machi: Tú no crees en esto. No importa. Respeta el miedo de tu gente y tu gente respetará tu valor.']
        }
      },
      { type: 'survive', text: 'Resiste hasta que pase la tormenta', sec: 45, intro: ['Los españoles salen de la ciudad aprovechando la confusión.', 'Lautaro: ¡Cubran a los que huyen!', 'Aléjate de las marcas del suelo: ahí caerá el rayo.'], spots: [[2, 2], [25, 14], [25, 2], [2, 13]] }],
    outro: ['Las nubes amigas se perdieron detrás de los cerros. Para los guerreros, la batalla ya había terminado.', 'Nadie pudo detenerlos. Lautaro caminó solo hasta la ruka de su padre.', 'Curiñancu: Ganaste a los hombres de metal, hijo. El miedo es más viejo que ellos. Ten paciencia.']
  }
);

/* ---------- IV. La campaña final ---------- */
const mataquito = () => mk(28, 17, 'T', [['R', 4, 2], ['R', 10, 2], ['R', 4, 11], ['F', 9, 7], ['F', 17, 8], ['Y', 13, 5], ['~', 1, 15, 26, 1], ['m', 19, 11, 6, 3], ['d', 14, 7, 13, 1], ['o', 21, 3], ['b', 24, 5]], 'bTo', 6);
STORY.push(
  {
    name: 'EL HAMBRE', title: 'La voluntad de vivir', when: 'Arauco, invierno de 1554', icon: 'tile:basket', look: 'hero', weapon: 'lanza', horn: true, zone: 'sad', ground: 'winter',
    memo: 'Un cofre de oro no alcanza para hacer una sopa.',
    scenes: [{
      start: [15, 15], loot: [[2, 2]],
      map: mk(32, 18, 'TTA', [['R', 5, 4], ['R', 14, 3], ['R', 24, 5], ['F', 15, 8], ['~', 1, 13, 6, 3], ['Y', 18, 6], ['R', 23, 12]], 'Tbo', 16),
      npcs: [
        ['anciana', 'machi', 7, 7, ['Anciana: Come tú también. Un toqui flaco asusta poco.']],
        ['nino', 'nino', 16, 10, ['Niño: Trewa me prestó su palo.'], { w: 1 }],
        ['madre', 'mujer', 25, 8, ['Mujer: Hoy hay sopa. Mañana veremos.']],
        ['millaray', 'millaray', 20, 14, ['Millaray: Los campos no se siembran solos, toqui.'], { in: [0, 1, 2, 4] }],
        ['cofre', 'barrel', 12, 9, ['Un barril con monedas de oro españolas. Los niños las usan para jugar.']]]
    }],
    steps: [
      {
        type: 'talk', text: 'Habla con la gente de la aldea', intro: ['Por pelear nadie cosechó. Llegaron el invierno, el hambre y la peste.', 'Lautaro lo había advertido. Tener razón no le sirve a nadie para comer.'],
        say: {
          anciana: ['Anciana: Los míos comen una vez al día. Los niños, dos. Yo ya comí ayer.'],
          nino: ['Niño: Toqui, ¿el oro se come?', 'Lautaro: No. Por eso ellos siempre tienen hambre.'],
          millaray: ['Millaray: Mis mujeres están buscando comida. ¿Nos ayudas o viniste a dar un discurso?', { ask: 'Millaray se cruza de brazos.', opts: [['Dime dónde busco', ['Millaray: Entre los árboles y junto al agua. Todavía queda algo.']], ['Tienes razón', ['Millaray: Ya lo sé. Vamos.']]] }]
        }
      },
      { type: 'collect', kind: 'basket', text: 'Encuentra 7 canastos de comida', items: [[2, 11], [10, 15], [29, 2], [20, 2], [29, 15], [10, 2], [2, 8]] },
      {
        type: 'talk', text: 'Reparte la comida',
        say: { anciana: ['Anciana: Primero los niños.', 'Lautaro: Alcanza para todos. Hoy alcanza.'], madre: ['Mujer: Mi hombre murió en Marihuenu. Usted le enseñó a usar el lazo.', 'Lautaro no encuentra qué decir. Le deja su propia parte.'], nino: ['Niño: ¡Piñones! ¡Trewa, mira, piñones!'] },
        after: ['Ladridos en el bosque. No es Trewa.', 'Millaray: ¡Los perros de Pedro de Villagra! ¡A las rukas, rápido!']
      },
      { type: 'waves', zone: 'battle', text: 'Defiende la aldea', guests: [['millaray', 18, 12], ['mujer', 13, 11]], list: [[['perro', 2, 4], ['perro', 29, 9], ['perro', 11, 15], ['perro', 29, 4]], [['perro', 2, 10], ['perro', 28, 14], ['soldado', 28, 10], ['soldado', 2, 5]], [['perro', 12, 15], ['jinete', 29, 9], ['soldado', 3, 9], ['capitan', 28, 9, { name: 'Capitán de los perros' }]]] },
      { type: 'talk', zone: 'sad', guests: [], text: 'Habla con Millaray', say: { millaray: ['Millaray: No se llevaron a ninguno. A ninguno, Lautaro.', 'Lautaro: Hoy el discurso lo diste tú.', 'Millaray: Sembraremos en primavera, y esta vez nadie tocará esa cosecha. Mi batallón y yo vamos contigo.', { join: 'millaray' }] } }],
    outro: ['Desde todos los rincones de la selva fueron llegando los que habían sobrevivido.', 'Traían pocas armas y mucha memoria. Una voz sola le pedía a Lautaro que volviera a tocar el cuerno.']
  },
  {
    name: 'EL BOSQUE', title: 'El bosque que camina', when: 'Penco, diciembre de 1555', icon: 'tile:bush', look: 'hero', weapon: 'lanza', horn: true, zone: 'night',
    memo: 'Una flecha diminuta con una flor. Alguien espera dentro del fuerte.',
    scenes: [
      {
        ground: 'grass', dark: 'dawn', solo: true, start: [3, 16], loot: [[25, 16]],
        map: mk(28, 19, 'TTA', [['#', 1, 1, 26, 1], ['P', 1, 4, 26, 1], ['d', 23, 4], ['d', 23, 3], ['b', 5, 13], ['b', 10, 15], ['b', 9, 11], ['b', 14, 13], ['b', 13, 9], ['b', 18, 11], ['b', 18, 7], ['b', 22, 9], ['b', 23, 6], ['o', 7, 9], ['o', 15, 7], ['o', 21, 13], ['T', 4, 9], ['T', 25, 11]]),
        foes: [['arcabucero', 4, 2], ['arcabucero', 10, 2], ['arcabucero', 16, 2], ['arcabucero', 21, 2]],
        npcs: [['nino', 'nino', 5, 16, ['Niño: ¡Suerte, toqui!']]]
      },
      {
        ground: 'dirt', zone: 'battle', start: [13, 14], loot: [[2, 14]],
        map: mk(27, 17, 'P', [['C', 3, 2], ['C', 9, 2], ['C', 15, 2], ['C', 21, 2], ['O', 12, 7], ['B', 7, 10], ['B', 8, 10], ['B', 18, 10], ['C', 3, 11], ['C', 21, 11]]),
        guests: [['mujer', 11, 14], ['mujer', 16, 14]],
        npcs: [['guacolda', 'guacolda', 13, 10, null, { in: [3] }]]
      }],
    steps: [
      { type: 'talk', text: 'Habla con el niño', intro: ['Los españoles han reconstruido Concepción. Lautaro vuelve por segunda vez.'], say: { nino: ['Niño: Toqui, me dieron esto para ti. Una mujer, adentro.', 'Es una flecha del largo de un dedo. Cerca de la punta lleva atada una flor seca de naranjo.', 'Lautaro: Guacolda.'] } },
      { type: 'reach', camo: true, text: 'Avanza hasta la brecha', at: [23, 3], intro: ['Cada guerrero avanza cubierto de ramas. Desde lejos parecen un bosque.', 'Los arcabuceros disparan a lo que se mueve. Quédate quieto, o entra en un matorral, y no te verán.'], after: ['Vigía: ¡El bosque camina! ¡El bosque camina!', 'Lautaro: ¡Arriba! ¡Salten la empalizada!'] },
      { type: 'waves', scene: 1, text: 'Despeja la plaza', intro: ['Lautaro cruza el foso de un salto. Detrás de él entran las mujeres de Millaray.'], list: [[['soldado', 6, 5], ['soldado', 13, 5], ['soldado', 19, 5]], [['soldado', 4, 8], ['arcabucero', 13, 4], ['arcabucero', 23, 8], ['soldado', 20, 9]], [['capitan', 13, 5, { name: 'Capitán de Concepción' }], ['soldado', 8, 6], ['soldado', 18, 6], ['jinete', 23, 6]]] },
      { type: 'talk', zone: 'sad', guests: [], text: 'Hay alguien en la plaza', say: { guacolda: ['Una muchacha con una lanza en la mano y las trenzas deshechas. Te mira. No dice nada.', 'Lautaro: Te demoraste.', 'Guacolda: ¿Yo? ¡Tú te demoraste tres años!', { ask: 'Guacolda se ríe y llora a la vez.', opts: [['Tomarle la mano', ['La mano sigue tibia, como aquella noche.']], ['Perdóname', ['Guacolda: Te perdono. Pero la próxima vez vengo yo a buscarte.']]] }, 'Lautaro: En mi tierra hay un lugar para ti.', 'Guacolda: No me rescates, Lautaro. Camina conmigo.', { join: 'guacolda' }] } }],
    outro: ['Concepción cayó por segunda vez. En todo Chile se hablaba de un solo hombre.', 'Él, en cambio, hablaba con una sola persona.']
  },
  {
    name: 'GRANDES DÍAS', title: 'Los grandes días de Arauco', when: 'Arauco, verano de 1556', icon: 'spr:rengo', look: 'hero', weapon: 'lanza', horn: true, zone: 'fiesta', ground: 'grass',
    memo: 'Hubo una vez una fiesta tan grande que hasta los volcanes se callaron.',
    scenes: [{
      start: [16, 17], loot: [[30, 2]], horse: [28, 17],
      map: mk(34, 20, 'TTA', [['R', 4, 2], ['R', 10, 1], ['R', 20, 1], ['R', 27, 3], ['F', 9, 8], ['F', 16, 11], ['F', 25, 9], ['Y', 16, 5], ['R', 3, 13], ['~', 27, 13, 6, 2], ['w', 8, 16, 4, 2]], 'bT', 8),
      npcs: [
        ['caupolican', 'caupolican', 15, 7, ['Caupolicán: Hoy no soy toqui. Hoy soy juez de carreras.']],
        ['colocolo', 'colocolo', 18, 6, ['Colocolo: He visto muchas fiestas. Esta la van a contar.']],
        ['rengo', 'rengo', 24, 11, ['Rengo: ¡El que quiera luchar, que pase!'], { in: [0, 1, 2, 4] }],
        ['orompello', 'orompello', 11, 11, ['Orompello: ¡Fue empate! ¡Todos lo vieron!'], { in: [0, 1, 2, 3, 4, 5] }],
        ['leucoton', 'leucoton', 13, 12, ['Leucotón: El dardo no miente. El mío llegó más lejos.'], { in: [0, 1, 2, 3, 4, 5] }],
        ['puchecalco', 'puchecalco', 30, 7, ['Puchecalco: Todavía no me preguntes.']],
        ['nina', 'nino', 7, 11, ['Niña: ¡Trewa sabe bailar!'], { w: 2 }],
        ['mujer', 'mujer', 20, 14, ['Mujer: Prueba el muday, toqui. Lo hice yo.', 'Mujer: ¿Cómo que quién paga? ¡Es una fiesta!'], { w: 2 }],
        ['padre', 'curinancu', 6, 5, ['Curiñancu: Tu madre habría bailado hasta caerse.']],
        ['guacolda', 'guacolda', 7, 14, null, { in: [6] }]]
    }],
    steps: [
      { type: 'talk', text: 'Saluda a los toquis', intro: ['Vienen de la selva, de la montaña y de las islas. Arauco celebra.'], say: { caupolican: ['Caupolicán: ¡Por fin! Falta uno para la carrera de estandartes. El premio es un lebrel, pero ya tienes perro.', 'Lautaro: Corro igual.'], colocolo: ['Colocolo: Diviértete, muchacho. También eso se aprende.'] } },
      { type: 'flags', text: 'Gana la carrera de estandartes', word: 'Estandarte', n: 6 },
      { type: 'talk', text: 'Acepta el reto de Rengo', say: { rengo: ['Rengo: Corres bien. ¿Y quieto? ¿Cómo eres quieto?', 'Lautaro: ¿Es una invitación?', 'Rengo: Es lucha. Sin rencores y sin costillas rotas. Bueno, sin rencores.'] } },
      { type: 'waves', solo: true, text: 'Gana la lucha contra Rengo', list: [[['rival', 24, 11, { look: 'rengo', name: 'Rengo', weapon: WEAPONS.punos }]]] },
      { type: 'talk', solo: false, text: 'Ayuda a Rengo a levantarse', say: { rengo: ['Rengo: ¡JA! ¡Me encantó! ¿Quién te enseñó eso?', 'Lautaro: Un caballo.', 'Rengo: Donde haya más de esto, yo voy.', { join: 'rengo' }] } },
      {
        type: 'talk', text: 'Colocolo necesita un consejo',
        say: { colocolo: ['Colocolo: Orompello y Leucotón lucharon y cayeron juntos. Los dos quieren la celada de plata.', 'Orompello: ¡Es mía!', 'Leucotón: Es de quien se la ganó.', 'Colocolo: Daré un premio a cada uno. Pero solo uno marchará contigo. Elige tú.', { ask: '¿Quién se une a tu grupo?', key: 'rival', opts: [['Orompello', ['Orompello: ¡No te vas a arrepentir!', { join: 'orompello' }], 'orompello'], ['Leucotón', ['Leucotón: Buena decisión. Y sin gritar.', { join: 'leucoton' }], 'leucoton']] }] }
      },
      {
        type: 'talk', solo: true, dark: 'night', text: 'Guacolda te espera junto a la ruka', intro: ['Cae la noche. Según la costumbre, el novio llega a caballo y rapta a la novia.', 'Ella, según la costumbre, finge sorpresa.'],
        say: { guacolda: ['Guacolda: ¡Oh, no! ¡Un raptor! ¿Quién podrá ayudarme?', 'Lautaro: Finges muy mal.', 'Guacolda: Y tú llegas tarde otra vez.', 'El caballo se los lleva entre los árboles. Detrás quedan las risas, los tambores y las flautas.', { heal: 1 }] }
      },
      { type: 'talk', solo: false, zone: 'night', dark: 'night', text: 'Escucha a Puchecalco, al este', say: { puchecalco: ['Puchecalco: Tendrán libertad por un tiempo breve. Las aves de la noche vuelan de día.', 'Puchecalco: La muerte camina a tu lado, Lautaro. Se detiene. Te mira. Espera un amanecer.', { ask: 'Todos callan. ¿Qué respondes?', opts: [['Entonces me apuro', ['Lautaro: Entonces no tengo tiempo que perder.']], ['Que espere sentada', ['Lautaro: Que espere. Tengo cosas que hacer.']]] }, 'Lautaro: Colocolo tiene razón. Hay que llegar al corazón: Santiago. Llevaré solo a seiscientos. Los mejores.'] } }],
    outro: ['Tucapel no soportó la profecía y levantó la maza contra el adivino. Costó mucho separar a todos.', 'Lautaro: ¡Basta! ¡Si nos rompemos entre nosotros, ellos no tendrán que venir!', 'Al alba seiscientos jóvenes marcharon al norte.']
  },
  {
    name: 'PETEROA', title: 'A las puertas de Santiago', when: 'Río Mataquito, julio de 1556', icon: 'spr:marcos', look: 'hero', weapon: 'lanza', horn: true, zone: 'night', dark: 'night',
    memo: 'Santiago está cerca. Los aliados, no.',
    scenes: [
      {
        ground: 'winter', solo: true, start: [2, 14], loot: [[25, 14]],
        map: mk(28, 17, 'TTA', [['F', 13, 8], ['h', 9, 6], ['B', 17, 6], ['B', 9, 11], ['h', 18, 11], ['T', 6, 7], ['T', 6, 8], ['T', 21, 8], ['T', 21, 9], ['o', 13, 12], ['d', 4, 5, 20, 1], ['d', 4, 10, 20, 1], ['d', 11, 3, 1, 11], ['d', 16, 3, 1, 11], ['P', 20, 2, 1, 2]]),
        patrols: [[6, 10, RIGHT, 4, 20], [18, 5, LEFT, 6, 22], [11, 4, DOWN, 3, 13], [16, 12, UP, 3, 13]],
        npcs: [['caballo', 'horse', 24, 2]]
      },
      {
        ground: 'winter', start: [5, 8], banner: [3, 8], loot: [[2, 2]],
        map: mk(32, 17, 'TTA', [['P', 1, 4, 9, 1], ['P', 1, 12, 9, 1], ['P', 9, 4, 1, 3], ['P', 9, 10, 1, 3], ['F', 5, 5], ['m', 12, 2, 6, 4], ['m', 12, 11, 7, 4], ['m', 20, 5, 5, 3], ['m', 14, 8, 3, 1], ['~', 1, 14, 9, 2], ['o', 27, 11], ['T', 27, 3]]),
        npcs: [
          ['voz', 'none', 8, 7, ['Al otro lado solo cantan las ranas.'], { in: [1] }],
          ['promauca', 'promauca', 6, 10, ['Promauca: Mi pueblo quiere la libertad. También quiere seguir vivo.'], { in: [1] }]],
        guests: [['guerrero', 8, 8], ['guerrero', 8, 10]]
      },
      { ground: 'winter', solo: true, zone: 'boss', dark: 'dusk', mounted: true, weapon: null, start: [3, 4], map: ['~~~~~~~~~~~~~~~', 'uuuuuuuuuuuuuuu', 'uuuuuuuuuuuuuuu', 'uuuuuuuuuuuuuuu', 'uuuuuuuuuuuuuuu', 'uuuuuuuuuuuuuuu', 'uuuuuuuuuuuuuuu', 'uuuuuuuuuuuuuuu', '~~~~~~~~~~~~~~~'] }],
    steps: [
      { type: 'talk', text: 'Llega al corral, al noreste', intro: ['Seiscientos guerreros llegaron al Mataquito. Pedro de Villagra acampa muy cerca.', 'Lautaro entra solo al campamento enemigo. Quiere contar sus lanzas. Y hacerles una broma.'], say: { caballo: ['Un caballo inquieto. Le quitas la cuerda y le das una palmada.', 'El animal sale al galope entre las tiendas. ¡Gritos! ¡Nos atacan! ¿Dónde? ¡Por todas partes!', 'Lautaro vuelve a su fortín muerto de la risa.'] } },
      {
        type: 'talk', scene: 1, text: 'Alguien te llama en la oscuridad', intro: ['Fortín de Peteroa. Antes del alba, una voz conocida llega desde el pantano.'],
        say: {
          voz: ['Marcos Veas: ¡Lautaro! Soy yo, Marcos Veas. ¿Te acuerdas del pan que íbamos a comer en paz?', 'Lautaro: Me acuerdo, amigo. ¿Vienes a tenderme una trampa?', 'Marcos Veas: Vengo a pedirte que te vayas. Van a matarlos a todos.', { ask: '¿Qué le respondes?', opts: [['Vete tú, Marcos', ['Lautaro: Vuelve a Santiago. No quiero encontrarte mañana entre los muertos.']], ['Ven con nosotros', ['Marcos Veas: No puedo. Y tú tampoco puedes venir conmigo. Qué tontería es todo esto.']]] }, 'Lautaro: Dile al Gobernador que el río Maule sea la frontera. Ustedes al norte y nosotros al sur. En paz.', 'Lautaro: Y si quiere seguir viviendo aquí, ¡que pague en capas de grana!', 'Marcos Veas: Siempre tuviste sentido del humor. Adiós, amigo.', 'Junto a Marcos se mueve otra sombra. Pedro de Villagra ha estado midiendo tu fortín.'],
          promauca: ['Promauca: Mi gente prometió hombres y comida, toqui.', 'Lautaro: ¿Y vendrán?', 'El promauca mira el suelo. Eso ya es una respuesta.']
        }
      },
      { type: 'waves', dark: 'dawn', zone: 'battle', text: 'Defiende el estandarte', intro: ['Lautaro: En el barro la armadura pesa el doble. Dejen que entren al pantano.', 'Los enemigos que pisan el pantano se mueven muy lento.'], list: [[['soldado', 28, 6], ['soldado', 29, 8], ['soldado', 28, 10]], [['jinete', 28, 8], ['soldado', 27, 5], ['soldado', 27, 12], ['arcabucero', 26, 8]], [['jinete', 28, 6], ['jinete', 28, 10], ['soldado', 27, 7], ['soldado', 27, 9]], [['capitan', 28, 8, { look: 'pedro', name: 'Pedro de Villagra' }], ['soldado', 27, 6], ['soldado', 27, 10]]], after: ['Vencieron. Pero quedan pocos, llueve sin parar y no llega nadie del Maule.', 'Lautaro espera toda la tarde y media noche. Ni un hombre. Ni un saco de trigo.', 'Lautaro: Nos vamos. Vivos. Otro día será Santiago.', 'Godínez: ¡Ahí están! ¡Que no crucen el río!', 'Lautaro: ¡Al agua! ¡Todos al agua!'] },
      { type: 'ride', scene: 2, water: true, text: 'Cruza el Maule', sec: 32, kinds: ['rock', 'wood', 'wood', 'barrel'], intro: ['El Maule baja furioso. Esquiva las rocas y los troncos.'] }],
    outro: ['Uno a uno salieron del agua. En la otra orilla los españoles se quedaron mirando el río.', 'Ñancu: Nadie corre como nosotros.', 'Lautaro: Ni nada como nosotros. Vamos a casa. Pero voy a volver.']
  },
  {
    name: 'LA ALBORADA', title: 'La última alborada', when: 'Mataquito, abril de 1557', icon: 'spr:villagra', look: 'hero', weapon: 'lanza', horn: true, zone: 'sad', ground: 'grass',
    memo: 'La Cruz del Sur brilla hasta tarde esa noche.',
    scenes: [
      {
        solo: true, dark: 'dusk', start: [14, 11], loot: [[2, 13]], map: mataquito(),
        npcs: [
          ['chillican', 'chillican', 7, 8, ['Chillicán: Descansa. Yo hago la primera guardia.']],
          ['nancu', 'nancu', 19, 6, ['Ñancu: Cuando esto acabe, volvemos a buscar piñones.']],
          ['tucapel', 'tucapel', 17, 10, ['Tucapel: Si duermo, no me despierten. Si pelean, sí.']],
          ['guacolda', 'guacolda', 11, 5, ['Guacolda: Ven a dormir. Santiago no se va a mover.']],
          ['millaray', 'millaray', 9, 12, ['Millaray: En casa el trigo está alto. Esta vez lo van a cosechar.']],
          ['trewa', 'trewa', 13, 8, ['Trewa duerme con una oreja levantada.']]]
      },
      { dark: 'dawn', zone: 'boss', start: [10, 5], map: mataquito(), guests: [['guerrero', 8, 9], ['guerrero', 13, 10], ['guerrero', 15, 6]] }],
    steps: [
      {
        type: 'talk', text: 'Conversa con tus compañeros', intro: ['Tercera marcha hacia Santiago. El campamento descansa junto al Mataquito, entre el cerro y los carrizos.', 'Los espías dicen que Villagra huye. La gente celebra. Tal vez demasiado pronto.'],
        say: {
          chillican: ['Chillicán: Te lo debo decir, toqui. Hemos castigado a pueblos que eran hermanos nuestros.', { ask: 'Chillicán te sostiene la mirada.', opts: [['Fue un error', ['Lautaro: Estaba lleno de rabia porque nos dejaron solos. Fue un error, y es mío.', 'Chillicán: Entonces todavía eres el que yo seguí.']], ['No vinieron', ['Lautaro: Los esperé toda la noche, y no vinieron.', 'Chillicán: Lo sé. El miedo también es una herida. No se cura a golpes.']]] }],
          nancu: ['Ñancu: ¿Te acuerdas de lo que nos daba miedo cuando chicos?', 'Lautaro: Los hombres de metal.', 'Ñancu: Míralos ahora. Ellos duermen con miedo a nosotros. Qué raro es crecer.'],
          tucapel: ['Tucapel: Nunca te lo dije. Aquella vez te dejé ganar.', 'Lautaro: Mentira.', 'Tucapel: Sí. Es mentira.']
        }
      },
      { type: 'talk', dark: 'night', text: 'Guacolda ha despertado', intro: ['Pasada la medianoche, el viento baja frío de la cordillera.'], say: { guacolda: ['Guacolda: Soñé que caías. Un hombre cubierto de hierro. Lautaro, vámonos de aquí.', 'Lautaro: Yo soñé lo mismo.', 'Se quedan callados. A lo lejos canta el río.', { ask: '¿Qué le dices?', opts: [['Lo que sueño', ['Lautaro: Sueño que estas tribus vivan juntas en sus valles. Sin amo. Riéndose.']], ['Lo que temo', ['Lautaro: No temo morir. Temo que se olviden de por qué peleábamos.']]] }, 'Guacolda: No se van a olvidar. Yo me encargo.', { heal: 1 }] } },
      { type: 'waves', scene: 1, text: '¡Defiende el campamento!', intro: ['Una trompeta suena en la oscuridad. No es la de Lautaro.', 'Un traidor guió a los españoles por el cerro. Están en todas partes.', 'Lautaro: ¡A las lanzas! ¡Conmigo!'], list: [[['soldado', 24, 7], ['soldado', 25, 5], ['soldado', 23, 9]], [['jinete', 25, 7], ['soldado', 24, 4], ['soldado', 22, 10], ['arcabucero', 24, 8]], [['jinete', 25, 6], ['jinete', 25, 8], ['soldado', 23, 3], ['capitan', 24, 7, { name: 'Juan Godínez' }]]], after: ['Villagra: ¡El muchacho de los caballos de Valdivia! ¡Lo quiero vivo!', 'Lautaro: Míreme bien, Villagra. Vivo es como siempre me va a recordar.'] },
      { type: 'waves', text: 'Enfrenta a Francisco de Villagra', list: [[['villagra', 23, 7]]] }],
    outro: ['Villagra retrocede con el yelmo roto. En el oriente, el cielo se aclara.', 'Lautaro levanta la lanza para llamar a los suyos. Entonces, desde la penumbra, vuela una flecha.', 'No la lanzó un español. La lanzó un hombre de su misma tierra, de los que servían al invasor.', 'Lautaro cae frente a su ruka, con la mirada puesta en el amanecer. Tenía poco más de veinte años.', 'Los seiscientos rodearon a su toqui. Ninguno se rindió.', 'Guacolda volvió a la selva y contó la historia. Los que la oyeron la contaron otra vez.', 'Por eso, cada vez que su pueblo se levantó, alguien juró haber visto en la loma la sombra de un joven a caballo.']
  }
);

/* ==================== Entrada ==================== */
const MOVE = { ArrowDown: DOWN, KeyS: DOWN, ArrowUp: UP, KeyW: UP, ArrowLeft: LEFT, KeyA: LEFT, ArrowRight: RIGHT, KeyD: RIGHT };
const ACTION = { KeyZ: 'attack', Space: 'attack', KeyX: 'ok', Enter: 'ok', NumpadEnter: 'ok', KeyC: 'horn', KeyR: 'restart', KeyM: 'menu', Escape: 'menu', KeyN: 'mute' };
/* held: cruceta de 4 direcciones del original (la usa el robot). vec y mira: movimiento libre y ángulo del objetivo fijado */
const input = { held: [], pressed: new Set(), vec: null, mira: null };
const hit = name => input.pressed.has(name);
/* ==================== Lógica de pantallas ==================== */
const MENU = () => [...(save.started ? ['Continuar'] : []), 'Nueva partida', 'Etapas', 'Arenas de prueba', 'Personajes', 'Opciones'];
const FADE = 20;
function openSelect() { game.back = game.state === 'STAGE_SELECT' ? 'TITLE' : game.state; game.cursor = game.state === 'TITLE' || game.state === 'VICTORY' ? save.best : game.chapter; game.state = 'STAGE_SELECT'; sfx.ok(); }
function updateTitle() {
  const items = MENU(), n = items.length;
  if (hit('dir0')) { game.menu = (game.menu + 1) % n; sfx.talk(); }
  if (hit('dir1')) { game.menu = (game.menu + n - 1) % n; sfx.talk(); }
  if (hit('menu') && save.started) openSelect();
  else if (hit('ok') || hit('attack')) {
    sfx.item();
    const pick = items[game.menu];
    if (pick === 'Opciones') abrirOpciones();
    else if (pick === 'Arenas de prueba') { game.state = 'ARENAS'; sfx.ok(); }
    else if (pick === 'Personajes') abrirGaleria();
    else if (pick === 'Etapas' && save.started) openSelect();
    else if (pick === 'Continuar') transition(() => openChapter(Math.min(save.at || 0, STORY.length - 1)));
    else { game.state = 'DIFFICULTY'; game.pick = save.diff; game.toStages = pick === 'Etapas'; }
  }
}
function updateDifficulty() {
  const n = LEVELS.length;
  if (hit('dir0')) { game.pick = (game.pick + 1) % n; sfx.talk(); }
  if (hit('dir1')) { game.pick = (game.pick + n - 1) % n; sfx.talk(); }
  if (hit('menu') || hit('restart')) { game.state = 'TITLE'; return; }
  if (!hit('ok') && !hit('attack')) return;
  Object.assign(save, { diff: game.pick, lvl: 1, xp: 0, active: [], muday: LEVELS[game.pick].muday, rival: 'orompello', started: true, at: 0, best: save.best });
  store(); sfx.item();
  transition(() => { if (game.toStages) { game.state = 'TITLE'; openSelect(); } else openChapter(0); });
}
function updateSelect() {
  const c = game.cursor;
  if (hit('dir3')) game.cursor = (c + 1) % 20;
  if (hit('dir2')) game.cursor = (c + 19) % 20;
  if (hit('dir0')) game.cursor = (c + 5) % 20;
  if (hit('dir1')) game.cursor = (c + 15) % 20;
  if (game.cursor !== c) sfx.talk();
  if (hit('menu') || hit('restart')) game.state = game.back;
  else if (hit('ok') || hit('attack')) { if (game.cursor >= muestra.etapas) { sfx.bad(); return; } sfx.item(); transition(() => { cerrarArena(); openChapter(game.cursor); }); }
}
const PAUSE = ['Diario', 'Grupo', 'Bolsa', 'Nivel', 'Opciones', 'Sonido', 'Etapas', 'Portada'];
function openPause() { game.pause = { row: 0, sub: -1 }; game.state = 'MENU'; sfx.ok(); }
function updatePause() {
  const m = game.pause, all = team(), inGroup = m.sub >= 0, n = inGroup ? all.length : PAUSE.length, key = inGroup ? 'sub' : 'row';
  if (hit('dir0')) { m[key] = (m[key] + 1) % n; sfx.talk(); }
  if (hit('dir1')) { m[key] = (m[key] + n - 1) % n; sfx.talk(); }
  if (hit('menu') || (inGroup && hit('dir2'))) { if (inGroup) { m.sub = -1; spawnMates(); } else { game.state = 'PLAYING'; game.pause = null; } sfx.ok(); return; }
  if (!hit('ok') && !hit('attack') && !(hit('dir3') && !inGroup && PAUSE[m.row] === 'Grupo')) return;
  if (inGroup) {
    const id = all[m.sub], on = activeMates();
    if (on.includes(id)) { const rest = on.filter(o => o !== id); save.active = rest.length ? rest : ['ninguno']; sfx.ok(); }
    else if (on.length < 3) { save.active = [...on, id]; sfx.join(); }
    else sfx.bad();
    store();
    return;
  }
  const pick = PAUSE[m.row];
  if (pick === 'Diario') { game.state = 'PLAYING'; game.pause = null; }
  else if (pick === 'Grupo') { if (all.length && !cur('solo')) { m.sub = 0; sfx.ok(); } else sfx.bad(); }
  else if (pick === 'Bolsa') drinkMuday();
  else if (pick === 'Nivel') { save.diff = (save.diff + 1) % LEVELS.length; store(); sfx.ok(); }
  else if (pick === 'Opciones') abrirOpciones();
  else if (pick === 'Sonido') toggleSound();
  else if (pick === 'Etapas') { openSelect(); }
  else transition(() => { cerrarArena(); game.state = 'TITLE'; game.menu = 0; game.pause = null; });
}
function toggleSound() { audio.muted = !audio.muted; if (audio.out) audio.out.gain.value = audio.muted ? 0 : 0.35; }
function update() {
  game.frame++;
  if (hit('mute')) toggleSound();
  if (game.shake > 0) game.shake--;
  if (game.flash > 0) game.flash--;
  if (game.fade) { const f = game.fade; if (++f.t === FADE) f.action(); if (f.t >= FADE * 2) game.fade = null; }
  else if (game.state === 'TITLE') updateTitle();
  else if (game.state === 'DIFFICULTY') updateDifficulty();
  else if (game.state === 'STAGE_SELECT') updateSelect();
  else if (game.state === 'CARD') { if (++game.card > 170 || (game.card > 20 && (hit('ok') || hit('attack')))) transition(() => loadStep(game.chapter, 0)); }
  else if (game.state === 'MENU') updatePause();
  else if (game.state === 'OPCIONES') updateOpciones();
  else if (game.state === 'MUESTRA') updateMuestra();
  else if (game.state === 'ARENAS') updateArenas();
  else if (game.state === 'GALERIA') updateGaleria();
  else if (game.state === 'PLAYING') { if (hit('menu') && !game.dying && !game.alert) openPause(); else updatePlaying(); }
  else if (game.state === 'DIALOG') updateDialog();
  else if (game.state === 'GAMEOVER') { if (hit('menu')) openSelect(); else if (hit('restart') || hit('ok')) transition(() => loadStep(game.chapter, game.check.task, game.check)); }
  else if (game.frame > 60 && (hit('restart') || hit('ok') || hit('menu'))) transition(() => { game.state = 'TITLE'; game.menu = 0; });
  updateMusic({ TITLE: 'title', DIFFICULTY: 'title', STAGE_SELECT: 'title', CARD: '', VICTORY: 'sad', GAMEOVER: '', OPCIONES: audio.zone, MUESTRA: 'title', ARENAS: 'title', GALERIA: 'title' }[game.state] ?? cur('zone'));
  input.pressed.clear();
}


const WHO = { Lautaro: 'hero', Valdivia: 'valdivia', Curiñancu: 'curinancu', Machi: 'machi', Colocolo: 'colocolo', Caupolicán: 'caupolican', Cayumanque: 'cayumanque', Guacolda: 'guacolda', 'Marcos Veas': 'marcos', Ñancu: 'nancu', Tucapel: 'tucapel', Chillicán: 'chillican', Millaray: 'millaray', Rengo: 'rengo', Orompello: 'orompello', Leucotón: 'leucoton', Puchecalco: 'puchecalco', Lincoyán: 'chillican', Purén: 'leucoton', Villagra: 'villagra', 'Pedro de Villagra': 'pedro', Godínez: 'capitan', Mensajero: 'cayumanque', Mozo: 'mozo', Fraile: 'fraile', Soldado: 'soldado', Guardia: 'soldado', Artillero: 'arcabucero', Alderete: 'capitan', Dama: 'dama', Niña: 'nino', Niño: 'nino', Anciana: 'machi', Mujer: 'mujer', Pescador: 'aldeano', Leñador: 'guerrero', Guerrero: 'guerrero', Vigía: 'arcabucero', Promauca: 'promauca', Vecino: 'marcos', Capitán: 'capitan', Aldeano: 'aldeano', Bobadilla: 'capitan', Guerrera: 'millaray' };

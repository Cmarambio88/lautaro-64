/* ==================== Agregados a la lógica (todos anotados en CAMBIOS.md) ==================== */
/* Catálogo de aspectos: la simulación solo pregunta si algo es persona, bestia u objeto */
const SPR = {}, HORSE = { cafe: 1, overo: 1, negro: 1 }, TILE = {};
for (const k of ['paje', 'hero', 'guacolda', 'mujer', 'guerrero', 'caupolican', 'colocolo', 'curinancu', 'cayumanque', 'mozo', 'soldado', 'arcabucero', 'capitan', 'valdivia', 'villagra', 'nancu', 'tucapel', 'chillican', 'rengo', 'orompello', 'leucoton', 'millaray', 'machi', 'puchecalco', 'nino', 'aldeano', 'promauca', 'marcos', 'fraile', 'dama', 'pedro']) SPR[k] = [1, 1, 1, 1];
for (const k of ['puma', 'trewa', 'perro']) SPR[k] = [undefined, undefined, 1, 1];
for (const k of ['berry', 'arms', 'mazaItem', 'arrow', 'pot', 'wood', 'basket', 'horn', 'heart', 'tree', 'araucaria', 'rock', 'bush', 'ruka', 'rewe', 'ruin', 'fire', 'casa', 'casona', 'hay', 'barrel', 'gate', 'cannon', 'cannonUp', 'dummy', 'flag', 'fuente', 'boat', 'stalks', 'fountain', 'banner']) TILE[k] = 1;

/* Cuántas etapas se ofrecen. Con más de 20 la última lleva al final del juego */
const muestra = { etapas: 21 };

const dirDe = (x, y) => Math.abs(x) >= Math.abs(y) ? (x > 0 ? RIGHT : LEFT) : (y > 0 ? DOWN : UP);
const anguloDe = e => e.ang ?? Math.atan2(DY[e.dir], DX[e.dir]);
function orientar(e, ang) { e.ang = ang; e.dir = dirDe(Math.cos(ang), Math.sin(ang)); }
/* La misma caja de frontBox (empieza a 6 px del centro), girada al ángulo exacto */
function cajaOrientada(e, largo, ancho) {
  const c = Math.cos(e.ang), s = Math.sin(e.ang), d = 6 + largo / 2;
  return { cx: e.x + 8 + c * d, cy: e.y + 8 + s * d, c, s, a: largo / 2, b: ancho / 2 };
}
/* Caja girada contra caja recta por ejes separadores. Con cajas rectas es el overlap original */
function alcanza(q, r) {
  if (q.cx === undefined) return overlap(q, r);
  const hx = r.w / 2, hy = r.h / 2, dx = r.x + hx - q.cx, dy = r.y + hy - q.cy, c = Math.abs(q.c), s = Math.abs(q.s), e = 1e-9;
  return Math.abs(dx) < hx + q.a * c + q.b * s - e && Math.abs(dy) < hy + q.a * s + q.b * c - e
    && Math.abs(dx * q.c + dy * q.s) < q.a + hx * c + hy * s - e && Math.abs(dy * q.c - dx * q.s) < q.b + hx * s + hy * c - e;
}
/* Avanza en cualquier ángulo sin pasar de la velocidad tope; en un muro resbala y en una esquina la rodea como el original */
function deslizar(e, vec, tope) {
  const n = Math.hypot(vec.x, vec.y);
  if (n < 0.01) return false;
  const v = tope * Math.min(1, n), dx = vec.x / n * v, dy = vec.y / n * v, x = e.x, y = e.y;
  if (!blocked(e, x + dx, y + dy)) { e.x += dx; e.y += dy; return true; }
  const lado = () => { if (Math.abs(dx) > 0.01 && !blocked(e, e.x + dx, e.y)) e.x += dx; if (Math.abs(dy) > 0.01 && !blocked(e, e.x, e.y + dy)) e.y += dy; return Math.hypot(e.x - x, e.y - y); };
  if (lado() > v * 0.4) return true;
  e.x = x; e.y = y;
  return slide(e, dirDe(dx, dy), v) || lado() > 0.01;
}

/* ==================== Arena de prueba ==================== */
let guardadoPrevio = null;
let arenaActual = null;
function abrirArena(n = 0) {
  if (!game.arena) guardadoPrevio = JSON.stringify(save);
  game.arena = true; arenaActual = ARENAS[n];
  Object.assign(save, { lvl: arenaActual.nivel || 5, xp: 0, active: [...arenaActual.equipo], muday: 3, rival: arenaActual.rival || save.rival });
  openChapter(8);
}
function cerrarArena() {
  if (!game.arena) return;
  game.arena = false; game.chapter = 0; game.task = 0; game.scene = 0;
  if (guardadoPrevio) { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, JSON.parse(guardadoPrevio)); guardadoPrevio = null; }
}

/* ==================== Opciones propias de la versión 64 ==================== */
const OPCION_KEY = 'lautaro-64-opciones';
const opciones = { fijar: 'Alternar', imagen: 'Televisor', sensibilidad: 3, invertirX: false, invertirY: false, musica: 4, efectos: 4 };
try { Object.assign(opciones, JSON.parse(localStorage.getItem(OPCION_KEY) || '{}')); } catch { /* sin almacenamiento: quedan las de fábrica */ }
/* El volumen va de 0 a 5 y da la vuelta con el botón de acción */
const cambiaVolumen = k => d => { opciones[k] = d < 0 ? Math.max(0, opciones[k] - 1) : (opciones[k] + 1) % 6; aplicarVolumen(); };
const cambiaPantalla = () => { try { const r = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (r && r.catch) r.catch(() => {}); } catch { /* el navegador no lo permite: sigue en ventana */ } };
const OPCIONES = [
  ['Música', () => opciones.musica ? String(opciones.musica) : 'No', cambiaVolumen('musica')],
  ['Efectos', () => opciones.efectos ? String(opciones.efectos) : 'No', cambiaVolumen('efectos')],
  ['Imagen', () => opciones.imagen, () => { opciones.imagen = opciones.imagen === 'Nítido' ? 'Televisor' : 'Nítido'; }],
  ['Fijar objetivo', () => opciones.fijar, () => { opciones.fijar = opciones.fijar === 'Alternar' ? 'Mantener' : 'Alternar'; }],
  ['Sensibilidad', () => String(opciones.sensibilidad), d => { opciones.sensibilidad = (opciones.sensibilidad - 1 + (d < 0 ? 4 : 1)) % 5 + 1; }],
  ['Invertir giro', () => opciones.invertirX ? 'Sí' : 'No', () => { opciones.invertirX = !opciones.invertirX; }],
  ['Invertir altura', () => opciones.invertirY ? 'Sí' : 'No', () => { opciones.invertirY = !opciones.invertirY; }],
  ...(document.fullscreenEnabled ? [['Pantalla completa', () => document.fullscreenElement ? 'Sí' : 'No', cambiaPantalla]] : []),
  ['Ver controles', () => '', () => { game.controles = true; }],
  ['Volver', () => '', null]
];
function abrirOpciones() { game.antes = game.state; game.opcion = 0; game.state = 'OPCIONES'; sfx.ok(); }
function updateOpciones() {
  if (game.controles) { if (hit('ok') || hit('attack') || hit('menu')) { game.controles = false; sfx.ok(); } return; }
  const n = OPCIONES.length;
  if (hit('dir0')) { game.opcion = (game.opcion + 1) % n; sfx.talk(); }
  if (hit('dir1')) { game.opcion = (game.opcion + n - 1) % n; sfx.talk(); }
  const [, , cambia] = OPCIONES[game.opcion], ok = hit('ok') || hit('attack');
  if (hit('menu') || (ok && !cambia)) { game.state = game.antes; sfx.ok(); return; }
  if (cambia && (ok || hit('dir2') || hit('dir3'))) { cambia(hit('dir2') ? -1 : 1); sfx.ok(); try { localStorage.setItem(OPCION_KEY, JSON.stringify(opciones)); } catch { /* igual rige en esta sesión */ } }
}
/* Lista de arenas */
let cursorArena = 0;
function updateArenas() {
  const n = ARENAS.length, mueve = d => { cursorArena = (cursorArena + d + n) % n; sfx.talk(); }; if (hit('dir0')) mueve(1); if (hit('dir1')) mueve(-1); if (hit('dir2') || hit('dir3')) mueve(n / 2);
  if (hit('menu')) { game.state = 'TITLE'; sfx.ok(); } else if (hit('ok') || hit('attack')) { sfx.item(); const k = cursorArena; transition(() => abrirArena(k)); }
}
function updateMuestra() {
  if (game.frame < 40 || !(hit('ok') || hit('attack') || hit('menu'))) return;
  const vuelve = game.arena; transition(() => { cerrarArena(); game.state = vuelve ? 'ARENAS' : 'TITLE'; game.menu = 0; });
}

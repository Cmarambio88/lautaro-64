/* ==================== Vista: lee la simulación y la dibuja en 3D. No la modifica ==================== */
let escena = null, claveEscena = '', invitado = null, perroAldea = null, relojVista = 0, nacidos = 0; /* la vista usa su propio azar para no alterar el de la simulación */
const PANTALLAS = ['TITLE', 'DIFFICULTY', 'STAGE_SELECT', 'CARD', 'MUESTRA', 'ARENAS', 'GALERIA', 'VICTORY'];
const estados = new WeakMap(), HUECO = new Float32Array(18 * 12), PO = new Float32Array(POSE), PO2 = new Float32Array(POSE);
const giroDe = e => Math.PI / 2 - anguloDe(e);
const ARMA_DE = w => !w ? null : w === WEAPONS.lanza ? 'lanza' : w === WEAPONS.vara ? 'vara' : w === WEAPONS.maza ? 'maza' : w === WEAPONS.espada ? 'espada' : w === WEAPONS.lazo ? 'lazo' : null;

/* Al cambiar la hora dentro de un mismo lugar la luz pasa de una a otra sin corte */
let claveSitio = '', paso_hora = null, lugarActual = {};
/* Arma la escena que corresponde al estado del juego; solo se rehace cuando cambia */
function sincronizarEscena() {
  const enPortada = PANTALLAS.includes(game.state) || (game.state === 'OPCIONES' && game.antes === 'TITLE') || !game.map.length;
  const lugar = enPortada ? LUGARES[0][0] : game.arena ? {} : LUGARES[game.chapter][game.scene], hora = enPortada ? 'alba' : horaDe(lugar, cur('dark'), step().type), sitio = enPortada ? 'portada' : [game.arena ? 'arena' + ARENAS.indexOf(arenaActual) : game.chapter, game.scene, game.mapaVersion].join(':'), clave = enPortada ? 'portada' : sitio + ':' + hora;
  if (clave === claveEscena) return false; const mismo = sitio === claveSitio && escena, previa = escena && escena.amb;
  const s = enPortada ? STORY[0].scenes[0] : chapter().scenes[game.scene], mapa = enPortada ? s.map : game.map.map(r => r.join('')), nueva = construirEscena(mapa, { ambiente: hora, suelo: game.arena || enPortada ? s.ground : cur('ground') || 'grass', semilla: game.arena && !enPortada ? 7 : 1 + (enPortada ? 0 : game.chapter), lugar });
  if (escena) escena.soltar(); escena = nueva; claveEscena = clave; claveSitio = sitio; lugarActual = lugar; if (mismo) { const b = q => [0, 1, 2].map(i => q.ambiente[i] + q.solCol[i] * 0.6 + q.niebla[i] * 0.5), a = b(previa), c = b(nueva.amb); paso_hora = { de: a.map((v, i) => acota(v / c[i], 0.3, 2.2)), t: 0 }; return true; }
  paso_hora = null; invitado = null; limpiarVista();
  perroAldea = enPortada || (!game.arena && game.chapter === 0 && game.scene === 0) ? { look: 'trewa', x: 0, y: 0, dir: RIGHT, visual: true, t: 0, ruta: enPortada ? [[11.05, 9.3]] : [[9.6, 9.2], [13.4, 9.4]], i: 0, modo: 'sentado', w: 0 } : null;
  if (perroAldea) { [perroAldea.wx, perroAldea.wz] = perroAldea.ruta[0]; perroAldea.giro = 0.6; }
  return true;
}
/* La simulación borra a quien cae. La vista recuerda a los caballos que pierden a su jinete y a las fieras, para que no desaparezcan de golpe */
const seguidos = new Map(); let sueltos = [], gestoCalma = 0, ladoCaballo = 1, signoCaballo = 1, giroMontura = 0;
function limpiarVista() { seguidos.clear(); sueltos = []; gestoCalma = 0; ladoCaballo = 1; }
function huye(a) { const [wx, wz] = mundoDe(a), [px, pz] = mundoDe(game.player), base = Math.atan2(wx - px, wz - pz); sueltos.push({ tipo: 'caballo', look: caballoDe(a.look), wx, wz, giro: base, ini: estados.get(a) && estados.get(a).cab ? estados.get(a).cab.giro : base, t: 96 }); }
function seguirCaidos() {
  if (game.state !== 'PLAYING' || !game.player) return; if (gestoCalma > 0) gestoCalma--;
  for (const h of game.ts.horses || []) { const s = estadoDe(h); if (h.calm > (s.calma || 0)) gestoCalma = 36; s.calma = h.calm; }
  for (const a of game.actors) { if (a === game.player || a.hp <= 0) continue; const era = seguidos.get(a); if (a.mount) seguidos.set(a, 'caballo'); else if (era === 'caballo') { huye(a); seguidos.delete(a); } else if (BESTIAS[a.look] && a.team === 'foe') seguidos.set(a, 'fiera'); }
  for (const [a, tipo] of seguidos) if (!game.actors.includes(a)) { seguidos.delete(a); if (a.gone || a.hp > 0) continue; if (tipo === 'caballo') huye(a); else { const [wx, wz] = mundoDe(a), s = estados.get(a); sueltos.push({ tipo: 'fiera', look: a.look, wx, wz, giro: s ? s.giro : giroDe(a), pose: s && s.pose, t: 56 }); } }
  for (const c of sueltos) { c.t--; if (c.tipo !== 'caballo') continue; const v = 0.105, libre = g => { const x = c.wx + Math.sin(g) * 0.7, z = c.wz + Math.cos(g) * 0.7; return !solidAt(x * T, z * T); }; if (!libre(c.giro)) { const g = [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].map(q => c.giro + q).find(libre); if (g === undefined) continue; c.giro = g; } c.wx += Math.sin(c.giro) * v; c.wz += Math.cos(c.giro) * v; }
  sueltos = sueltos.filter(c => c.t > 0);
}
/* Un paso de los personajes que solo existen en la vista */
function pasoVista() {
  /* A lo sumo tres caballos huyendo a la vez: el más antiguo se desvanece */
  { const l = sueltos.filter(c => c.tipo === 'caballo' && c.t > 21); if (l.length > 3) l[0].t = 21; }
  relojVista++; seguirCaidos(); if (paso_hora && ++paso_hora.t >= 100) paso_hora = null;
  /* Valdivia entra en escena cuando habla, sin ocupar lugar en la simulación */
  if (game.state === 'DIALOG' && game.dialog) {
    const pag = game.dialog.pages[game.dialog.page], look = lookDe(pag.who);
    if (look === 'valdivia' && !invitado && !game.npcs.some(n => n.look === look)) {
      const o = conversador() || game.player, p = game.player; let mejor = null;
      for (let k = 0; k < 24; k++) for (const r of [26, 32]) { const a = k / 24 * 6.283, x = (o.x + p.x) / 2 + Math.cos(a) * r, y = (o.y + p.y) / 2 + Math.sin(a) * r, cab = [(x + 8) / T, 0, (y + 8) / T]; if (blocked({ x, y }, x, y) || dist({ x, y }, p) < 22 || dist({ x, y }, o) < 22) continue; const s = Math.abs(Math.hypot(x - p.x, y - p.y) - 28) + (y < p.y ? 0 : 6) + (camara.seVen([cab[0], 1.2, cab[2]], [mundoDe(p)[0], 1.2, mundoDe(p)[1]], escena) ? 0 : 50); if (!mejor || s < mejor.s) mejor = { s, x, y }; }
      if (mejor) invitado = { look, x: mejor.x, y: mejor.y, dir: DOWN, ang: Math.atan2(p.y - mejor.y, p.x - mejor.x), visual: true };
    }
  }
  const q = perroAldea; if (!q || claveEscena === 'portada') return;
  if (game.state !== 'PLAYING') return;
  q.t++; const p = game.player, [px, pz] = mundoDe(p), lejos = Math.hypot(px - q.wx, pz - q.wz);
  if (q.modo === 'anda') { const [mx, mz] = q.ruta[q.i], dx = mx - q.wx, dz = mz - q.wz, l = Math.hypot(dx, dz); if (l < 0.06) { q.modo = 'sentado'; q.t = 0; } else if (lejos > 0.7 || (px - q.wx) * dx + (pz - q.wz) * dz < 0) { q.wx += dx / l * 0.024; q.wz += dz / l * 0.024; q.giro = Math.atan2(dx, dz); } }
  else { if (lejos < 2.6) q.giro += vuelta(Math.atan2(px - q.wx, pz - q.wz) - q.giro) * 0.08; q.modo = q.t < 380 ? 'sentado' : q.t < 460 ? 'ladrido' : q.t < 560 ? 'quieto' : 'anda'; if (q.modo === 'anda') q.i = (q.i + 1) % q.ruta.length; }
}
const estadoDe = e => { let s = estados.get(e); if (!s) estados.set(e, s = { pose: null, fase: 0, vel: 0, giro: e.giro ?? giroDe(e), semilla: hash(++nacidos, 3, 77) * 100, quieto: 0, sal: new Float32Array(18 * 12) }); return s; };
const suma3 = (p, h, x, y, z) => { p[h * 3] += x; p[h * 3 + 1] += y; p[h * 3 + 2] += z; };
function porte(p, arma, como) { const v = PORTE[arma][como]; p.set(v, 57); }

/* Arma que se ve en la mano */
function armaEn(a) {
  if (a.info && a.info.bow) return a.info.bow === 'dart' ? 'dardo' : 'arco';
  if (a.convoy) return null; if (a.look === 'arcabucero' && a.team) return 'arcabuz'; if (a.ai === 'rider' && a.mount) return 'lanzaJ';
  if (a.weapon) return ARMA_DE(a.weapon); return game.npcs.includes(a) ? LLEVA[a.look] || null : null;
}
/* Copia solo de la cintura hacia arriba, con el arma: sirve para pelear montado */
const ARRIBA = [B.PEC, B.CAB, B.HOI, B.COI, B.MAI, B.HOD, B.COD, B.MAD];
function riendas(p) { p.set([-0.5, 0, 0.1], B.HOI * 3); p.set([-1.0, 0, -0.25], B.COI * 3); p.set([-0.5, 0, -0.1], B.HOD * 3); p.set([-1.0, 0, 0.25], B.COD * 3); }
function apuntarPistola(p) { p.set([-1.5, 0.05, 0.05], B.HOI * 3); p.set([-0.06, 0, 0], B.COI * 3); p.set([0, 0, 0], B.MAI * 3); p[B.PEC * 3 + 1] = -0.3; p[B.CAB * 3 + 1] = 0.25; }
function cargarLena(p) { suma3(p, B.PEC, 0.26, 0, 0); suma3(p, B.CAB, -0.16, 0, 0); p.set([-0.5, 0, 0.75], B.HOI * 3); p.set([-2.1, 0, 0], B.COI * 3); p.set([-0.5, 0, -0.75], B.HOD * 3); p.set([-2.1, 0, 0], B.COD * 3); p[63] = 0; }
const VUELO_LAZO = 1.95;
/* ¿Villagra va a sacar la pistola? Sigue las mismas condiciones de la simulación */
const apuntaPistola = a => { if (!a.pistol || a.trick || a.hp <= 0 || a.stun > 0 || a.charging > 0 || a.dash > 0 || a.wind > 0 || a.atk > 0 || !(a.t > 126)) return null; const t = a.nearest('hero'); return t && dist(a, t) > 50 && dist(a, t) < 130 ? t : null; };
/* Elige la pose de una persona. Devuelve { k: rapidez de mezcla, arma: modelo en la mano, estira: largo del lazo, atras: carga, pistola } */
function posar(a, s, dt, hablando) {
  const p = PO, montado = !!a.mount && !(a.max && a.hp <= 0), corre = !montado && s.vel > 3.1, anda = !montado && s.vel > 0.25, esJugador = a === game.player, vivo = a.hp > 0;
  let arma = armaEn(a), k = 15, boca = 0, estira = 0, atras = null, pistola = false;
  const cerca = vivo && a.team === 'hero' && !a.fixed && foes().some(f => f.ai !== 'patrol' && dist(f, a) < 110), guardia = a.wind > 0 || (esJugador && fijado()) || (a.boss && vivo && !hablando) || (a.mate && (cerca || (a.info.bow && a.nearest('foe', 150)))), herido = a.team && vivo && !a.fixed && a.max > 1 && a.hp / a.max < 0.28;
  if (anda) {
    s.fase += s.avance / (corre ? 2.05 : 1.25); muestrear(corre ? CLIPS.correr : CLIPS.caminar, s.fase * (corre ? 12 : 16), p);
    if (arma) porte(p, arma, guardia ? 'guardia' : 'corre');
    if (esJugador && cur('camo')) { suma3(p, B.PEC, 0.32, 0, 0); suma3(p, B.CAB, -0.22, 0, 0); suma3(p, B.MUI, -0.3, 0, 0); suma3(p, B.MUD, -0.3, 0, 0); suma3(p, B.ROI, 0.5, 0, 0); suma3(p, B.ROD, 0.5, 0, 0); p[55] -= 0.075; }
    if (herido) { suma3(p, B.PEC, 0.2, 0, 0.07 * S2(s.fase)); suma3(p, B.CAB, -0.05, 0, 0.05); p[55] -= 0.02 + 0.03 * Math.max(0, S2(s.fase)); if (!(p[63] > 1)) { p.set([-0.15, 0, 0.32], B.HOI * 3); p.set([-1.75, 0, -0.75], B.COI * 3); } }
    /* Con el objetivo fijado las piernas van hacia el avance y el pecho mira al enemigo */
    if (s.rumbo !== null) { let d = vuelta(s.rumbo - s.giro); if (Math.abs(d) > 1.75) { d = vuelta(d + Math.PI); s.fase -= 2 * s.avance / (corre ? 2.05 : 1.25); } if (Math.abs(d) > 0.12) { p[B.PEL * 3 + 1] += d * 0.75; p[B.VIE * 3 + 1] -= d * 0.45; p[B.PEC * 3 + 1] -= d * 0.3; } }
  } else {
    const c = hablando ? CLIPS.hablar : guardia || (esJugador && arma && cerca) ? CLIPS.defensa : herido ? CLIPS.herido : CLIPS.reposo;
    muestrear(c, (relojVista / 60 * CLAVES) + s.semilla, p); if (herido && c === CLIPS.defensa) { suma3(p, B.PEC, 0.14, 0, 0); p[55] -= 0.02; }
    if (arma) porte(p, arma, c === CLIPS.defensa && !(montado && arma === 'lanzaJ') ? 'guardia' : 'quieto'); else if (montado && !hablando) riendas(p);
    if (esJugador && cur('camo') && !hablando && game.state === 'PLAYING') { suma3(p, B.PEC, 0.38, 0, 0); suma3(p, B.CAB, -0.3, 0, 0); suma3(p, B.MUI, -0.85, 0, 0); suma3(p, B.ROI, 1.25, 0, 0); suma3(p, B.PII, -0.4, 0, 0); suma3(p, B.MUD, -0.35, 0, 0); suma3(p, B.ROD, 1.35, 0, 0); suma3(p, B.PID, -0.3, 0, 0); p[55] -= 0.16; }
  }
  /* El lazo gira sobre la cabeza mientras se espera el momento */
  if (arma === 'lazo' && guardia && !(a.atk > 0)) { p[61] = relojVista * 0.34; p[60] = 0.08; arma = 'lazoVuelo'; estira = 0.62; p[B.PEC * 3 + 2] += Math.sin(relojVista * 0.34) * 0.03; }
  if (a.ai === 'rider' && montado) { if (a.wind > 0) { const q = 1 - a.wind / Math.max(1, Math.round(28 * D().pace)); p.set([-0.28, 0.96, 0.08, mezcla(1.2, 0.15, q), 0.03, 0, 1], 57); boca = 2; k = 22; } else if (a.mode === 'charge') { porte(p, 'lanzaJ', 'guardia'); boca = 2; k = 24; } }
  else if (a.wind > 0) { const q = (1 - a.wind / a.windup) * 5; if (arma === 'arcabuz') { muestrear(CLIPS.apunta, 0, p); k = 10; } else { muestrear(arma === 'maza' ? CLIPS.mazaAmago : arma === 'espada' ? CLIPS.amago : arma ? CLIPS.asta : CLIPS.punoAmago, arma === 'lanza' ? 0 : q, p); k = 22; } boca = 2; }
  else if (arma === 'arcabuz' && a.cool > (a.disparo || 0) - 14 && a.cool > 60) { muestrear(CLIPS.apunta, 0, p); p[59] -= 0.05; p[60] += 0.14; }
  /* Flecheros: la cuerda se tensa antes de cada tiro y el brazo sigue el disparo */
  if ((arma === 'arco' || arma === 'dardo') && a.info && a.nearest('foe', 150) && vivo && !(a.inv > 0)) { const total = arma === 'arco' ? 75 : 150, pasado = total - a.cool; if (a.cool > 0 && pasado < 14) { if (arma === 'arco') { muestrear(CLIPS.tensa, 5, p); p[59] -= 0.03; arma = 'arcoSuelto'; } else { muestrear(CLIPS.dardoSale, pasado / 14 * 5, p); arma = null; } k = 45; } else if (a.cool < 34 && a.nearest('foe', 150)) { muestrear(arma === 'arco' ? CLIPS.tensa : CLIPS.dardoAtras, (34 - a.cool) / 34 * 5, p); if (arma === 'arco') arma = 'arcoTenso'; k = 18; } }
  if (a.charging > 0) { muestrear(CLIPS.embiste, relojVista / 60 * CLAVES * 1.5, p); if (!arma) p[63] = 0; k = 20; boca = 2; }
  else if (a.dash > 0) { if (arma) { p.set([-0.16, 0.9, 0.36, 0.02, 0.05, 0, arma === 'maza' ? 2 : 1], 57); } else { p.set([-1.3, 0, 0.35], B.HOI * 3); p.set([-0.5, 0, 0], B.COI * 3); p.set([-1.3, 0, -0.35], B.HOD * 3); p.set([-0.5, 0, 0], B.COD * 3); } suma3(p, B.PEC, 0.16, 0, 0); boca = 2; k = 30; }
  else if (apuntaPistola(a)) { apuntarPistola(p); pistola = true; k = 14; }
  else if (a.pistol && a.trick && a.stun > 0 && a.t < 2 && !(a.inv > 0)) pistola = true;
  if (a.atk > 0 && a.weapon) { const pa = a.weapon.time - a.atk, t = pa <= 3 ? pa / 3 : 1 + (pa - 3) / (a.weapon.time - 7) * 3; muestrear(arma === 'lanza' || arma === 'vara' ? CLIPS.asta : arma === 'maza' ? CLIPS.mazazo : arma && arma.startsWith('lazo') ? CLIPS.lazada : arma ? CLIPS.tajo : CLIPS.puno, t, p); k = 60; boca = 2; if (arma && arma.startsWith('lazo')) { arma = pa > 1 ? 'lazoVuelo' : 'lazo'; estira = VUELO_LAZO * (pa <= 4 ? pa / 4 : t < 3 ? 1 : 1 - (t - 3) * 0.7); } }
  if (esJugador && gestoCalma > 0 && !anda) { muestrear(CLIPS.caricia, (36 - gestoCalma) / 36 * 11, p); arma = null; k = 25; }
  if (esJugador && game.rally > 285) { muestrear(CLIPS.cuerno, (330 - game.rally) / 45 * 13, p); arma = 'cuerno'; k = 30; }
  if (esJugador && vivo && game.state === 'PLAYING' && step().type === 'rhythm') { muestrear(CLIPS.tronco, relojVista / 60 * 12, p); arma = null; atras = 'tronco'; }
  else if (esJugador && cur('carry')) { cargarLena(p); arma = null; atras = 'wood'; }
  if (a.stun > 0 && !pistola) { muestrear(CLIPS.dano, 1.2, PO2); for (let i = 0; i < 57; i++) p[i] = PO2[i] * 0.55; suma3(p, B.CAB, 0.35, 0, Math.sin(relojVista * 0.12) * 0.3); boca = 2; }
  if (pistola && a.stun > 0) { muestrear(CLIPS.defensa, 0, p); if (arma) porte(p, arma, 'guardia'); apuntarPistola(p); p[B.HOI * 3] -= 0.35 * a.stun / 25; k = 40; }
  const desde = (a.safe || 0) - (a.inv || 0); if (a.inv > 0 && desde < 14) { muestrear(CLIPS.dano, desde / 3.4, PO2); for (let i = 0; i < 57; i++) p[i] = PO2[i]; k = 45; boca = 2; }
  if (presenta && presenta.a === a) { muestrear(CLIPS.desafio, presenta.t / DURA_PRESENTA * 27, p); arma = armaEn(a); if (!arma) p[63] = 0; else if (arma === 'maza') p[60] += 0.2; boca = presenta.t > 30 && presenta.t < 90 ? 2 : 0; k = 20; pistola = false; estira = 0; }
  if ((esJugador && game.dying > 0 && !vivo) || (!vivo && a.down > 0)) { muestrear(CLIPS.caida, esJugador ? (50 - game.dying) / 50 * 15 : Math.min(15, a.down / 2.2), p); if (a.mate && a.down > 510) { muestrear(CLIPS.caida, (540 - a.down) / 30 * 15, p); } arma = null; atras = null; k = 40; boca = 2; }
  if (montado) { const t = a.atk > 0; p[B.PEC * 3] *= 0.7; sentar(p, s.cab ? s.cab.vel : s.vel, s.cab ? s.cab.fase : 0); if (t && arma) p[60] -= 0.26; }
  return { k, arma, boca, estira, atras, pistola };
}
/* Alarga un arma a lo largo de su eje: la cuerda del lazo */
function estirar(m, e) { if (!e) return m; const r = Float32Array.from(m); for (const i of [2, 6, 10]) r[i] *= e; return r; }
const enSilla = (sal, esc) => por(sal.subarray(HC.PEC * 12, HC.PEC * 12 + 12), enMundo(0, SILLA[1] - 0.66 * esc, SILLA[2], 0, esc));
const enPuno = sal => { const c = PERSONA.piv[B.MAI]; return enHueso(sal, B.MAI, mat(c[0], c[1] - 0.07, c[2], Math.PI / 2, 0, 0)); };
function objetoAtras(sal, n, velo = 0) { gfx.modelo(modelo(n), n === 'tronco' ? enHueso(sal, B.PEC, mat(0, 1.12, -0.17, 0, 0, 0)) : enHueso(sal, B.PEC, mat(0, 0.86, -0.27, 0, Math.PI / 2, 0)), { velo }); }

/* ---------- Caballo: elige el paso por la velocidad real y devuelve sus matrices ---------- */
const estadoCaballo = (giro, sem = 0) => ({ giro, fase: 0, vel: 0, pose: null, sal: new Float32Array(216), sem });
function dibujarCaballo(c, look, e, x, y, z, dt, op = {}) {
  const v = c.vel, clase = v > 4.6 ? 'galope' : v > 2.2 ? 'trote' : v > 0.22 ? 'paso' : 'quieto', t = relojVista / 60 * CLAVES + c.sem; let cl = CLIPS_CABALLO[clase], q = t * (clase === 'quieto' ? 0.5 : 1), k = 12;
  if (clase !== 'quieto') { c.fase += op.avance / ZANCADA[clase]; q = c.fase * cl.n; }
  if (op.clip) { cl = CLIPS_CABALLO[op.clip]; q = cl.bucle ? t * 0.5 : op.t * (cl.n - 1); k = 24; }
  muestrear(cl, q, PO2); if (!c.pose) c.pose = Float32Array.from(PO2); else { const m = 1 - Math.exp(-dt * k); for (let i = 0; i < 57; i++) c.pose[i] += (PO2[i] - c.pose[i]) * m; }
  const o = modelo(look), ve = camara.enCuadro(x, y + 0.9, z, 1.3); armarEsqueleto(CABALLO, c.pose, enMundo(x, y, z, c.giro), c.sal);
  if (ve && !op.oculto) { luzDeFuego(x, z); gfx.modelo(mallaDe(look, e, x, y, z), c.sal, { velo: op.velo || 0, tinte: op.tinte || null }); }
  return c.sal;
}
/* Caballo sin jinete: el de Lautaro cuando se baja, los que hay que calmar y los que escapan */
function dibujarSuelto(e, look, dt, op = {}) {
  let [x, z] = e.wx !== undefined ? [e.wx, e.wz] : mundoDe(e); const s = estadoDe(e), c = s.cab || (s.cab = estadoCaballo(op.giro ?? giroDe(e), s.semilla));
  if (s.cuadro !== relojVista) { const av = Math.hypot(x - (s.x ?? x), z - (s.z ?? z)), salto = av > 0.6; c.vel = salto ? 0 : mezcla(c.vel, av / Math.max(1, relojVista - (s.cuadro ?? relojVista - 1)) * 60, 0.4); s.avance = salto ? 0 : av; s.x = x; s.z = z; s.cuadro = relojVista; } else s.avance = 0;
  c.giro += vuelta((op.giro ?? giroDe(e)) - c.giro) * (1 - Math.exp(-dt * 6)); if (op.lado) { x += op.lado[0]; z += op.lado[1]; }
  dibujarCaballo(c, look, e, x, escena.alto(x, z), z, dt, { avance: s.avance, velo: op.velo, clip: op.clip, t: op.t });
}
/* Dibuja una persona. e: entidad con x,y de la simulación o wx,wz del mundo */
function dibujarPersona(e, dt, op = {}) {
  const [x, z] = e.wx !== undefined ? [e.wx, e.wz] : mundoDe(e), y = escena.alto(x, z), s = estadoDe(e), o = modelo(e.look), d = o.def, esc = d.esc || 1;
  /* Velocidad y rumbo medidos por lo que la simulación ya movió */
  const dx = x - (s.x ?? x), dz = z - (s.z ?? z), av = Math.hypot(dx, dz), dtv = Math.max(dt, 1e-3), salto = av > 0.6;
  if (s.cuadro !== relojVista) { const medida = salto ? 0 : av / Math.max(1, relojVista - (s.cuadro ?? relojVista - 1)) * 60; s.vel = e.kb > 0 || e.moving === false ? s.vel * 0.55 : mezcla(s.vel, medida, 0.45); s.avance = salto || e.kb > 0 ? 0 : av; s.rumbo = av > 0.005 && !salto ? Math.atan2(dx, dz) : null; s.x = x; s.z = z; s.cuadro = relojVista; } else { s.avance = 0; }
  const pag = game.state === 'DIALOG' && game.dialog ? game.dialog.pages[game.dialog.page] : null, habla = pag && hablante(pag) === e, letra = habla && game.dialog.shown < pag.lines.join('').length;
  let meta = op.giro ?? giroDe(e);
  if (pag && !e.wx && conversador()) { const otro = e === game.player ? hablante(pag) && hablante(pag) !== e ? hablante(pag) : conversador() : e === conversador() || e === invitado ? game.player : null; if (otro) { const [ox, oz] = mundoDe(otro); meta = Math.atan2(ox - x, oz - z); } }
  s.giro += vuelta(meta - s.giro) * (salto ? 1 : 1 - Math.exp(-dt * (e.atk > 0 ? 40 : 14)));
  /* Montura: el caballo sigue el rumbo y quien monta puede girar el cuerpo hacia el objetivo */
  const montado = !!e.mount && !op.pose, arriba = montado && !(e.max && e.hp <= 0); if (s.sube === undefined) s.sube = arriba ? 1 : 0; s.sube = acota(s.sube + (arriba ? 1 : -1) * dt / 0.45, 0, 1);
  const tapa = op.pose ? 0 : velarPaso(e, s, x, z, e.mount ? 0.75 : 0.5); let torsion = 0, silla = null; const oculto = !camara.enCuadro(x, y + 0.9, z, 1.7) || sobra(e);
  if (montado) {
    const c = s.cab || (s.cab = estadoCaballo(e === game.player ? giroMontura || s.giro : s.giro, s.semilla)); c.vel = s.vel; let mc = meta; if (e === game.player) { if (s.rumbo !== null && s.vel > 0.4) mc = s.rumbo; else if (fijado() && Math.abs(vuelta(meta - c.giro)) < 1.15) mc = c.giro; if (game.scroll) c.vel = Math.max(c.vel, 6.5); }
    c.giro += vuelta(mc - c.giro) * (salto ? 1 : 1 - Math.exp(-dt * (e.wind > 0 || e.mode === 'charge' ? 14 : 8))); s.giro = c.giro; torsion = acota(vuelta(meta - c.giro), -1.35, 1.35); const golpe0 = e.inv > 0 && e.team && e.safe - e.inv < 5;
    const clipC = e.ai === 'rider' ? e.wind > 0 ? ['alzado', acota(1 - e.wind / Math.max(1, Math.round(28 * D().pace)), 0, 1) * 0.8] : e.mode === 'rest' ? e.t > 34 ? ['frena', acota((55 - e.t) / 21, 0, 1)] : ['cansado', 0] : null : null, l = e === game.player ? ladoDe(c.giro, ladoCaballo) : [0, 0];
    if (e === game.player) { giroMontura = c.giro; ladoCaballo = Math.max(0, ladoCaballo - dt / 0.4); }
    silla = dibujarCaballo(c, caballoDe(e.look), e, x + l[0], y, z + l[1], dt, { avance: game.scroll && e === game.player ? 0.11 : s.avance, oculto, clip: clipC && clipC[0], t: clipC ? clipC[1] : 0, tinte: golpe0 ? [1, 0.16, 0.08, 0.35] : null, velo: e === game.player && e.inv > 0 && (relojVista >> 2) & 1 ? 0.45 : tapa });
  } else if (s.cab && e === game.player) { giroMontura = s.cab.giro; s.cab = null; }
  const r = op.pose ? { k: 999, arma: op.arma || null, boca: op.boca || 0 } : posar(e, s, dt, habla); if (torsion) torcer(PO, torsion);
  if (op.pose) PO.set(op.pose);
  if (!s.pose || salto) { s.pose = Float32Array.from(PO); } else { const q = 1 - Math.exp(-dt * r.k); for (let i = 0; i < 63; i++) s.pose[i] += (PO[i] - s.pose[i]) * q; s.pose[63] = PO[63]; }
  const pose = PO2; pose.set(s.pose); if (d.joroba) { suma3(pose, B.PEC, d.joroba, 0, 0); suma3(pose, B.CAB, -d.joroba * 0.7, 0, 0); }
  if (oculto) return; let mundo = enMundo(x, y, z, s.giro, esc);
  /* Subir y bajar: del suelo a la silla con un arco, mientras la pierna pasa por encima */
  if (silla) { const q = suave(s.sube), m = enSilla(silla, esc); if (q < 1) { for (let i = 0; i < 12; i++) mundo[i] += (m[i] - mundo[i]) * q; mundo[7] += Math.sin(q * Math.PI) * 0.22; suma3(pose, B.MUD, 0, 0, -Math.sin(q * Math.PI) * 0.9); } else mundo = m; } else if (s.sube > 0) { const q = suave(s.sube); mundo[7] += 0.44 * q + Math.sin(q * Math.PI) * 0.1; suma3(pose, B.MUD, 0, 0, -Math.sin(q * Math.PI) * 0.6); }
  const arma = armarEsqueleto(PERSONA, pose, mundo, s.sal, SEGUNDA[r.arma] || 0.34);
  /* Parpadeo cada pocos segundos; boca según habla o esfuerzo */
  const c = (relojVista + s.semilla * 37) % 190, ojo = op.dormido || (e.hp <= 0 && e.max) ? 2 : c < 3 || (c > 6 && c < 9) ? 1 : c < 7 ? 2 : 0, boca = letra ? (relojVista >> 2) % 3 === 0 ? 0 : 1 : r.boca;
  const golpeado = e.inv > 0 && e.team, tinte = golpeado && (e.safe - e.inv) < 5 ? [1, 0.16, 0.08, 0.5] : null, cerca = e === game.player && !op.pose ? suave((1.35 - v3.largo(v3.resta(camara.real, [x, y + 1.0, z]))) / 0.6) * 0.8 : 0;
  const velo = Math.max(op.velo || 0, cerca, tapa, e === game.player && e.inv > 0 && e.hp > 0 && (relojVista >> 2) & 1 ? 0.45 : 0, e === game.player && e.hidden ? 0.35 : 0);
  luzDeFuego(x, z);
  gfx.modelo(op.pose && e.kind !== 'fall' ? o : mallaDe(e.look, e, x, y, z), s.sal, { cara: [o.caras.ojos[ojo], o.caras.boca[boca]], velo, tinte });
  if (arma && r.arma) gfx.modelo(modelo(r.arma), estirar(arma, r.estira), { velo });
  if (r.atras) objetoAtras(s.sal, r.atras, velo); if (r.pistola) gfx.modelo(modelo('pistola'), enPuno(s.sal), { velo });
  if (gfx.vigila) gfx.vigila(e, arma, s);
}
/* El caballo de Lautaro espera al costado: la simulación lo deja en el mismo punto donde se bajó */
/* Quien queda entre la cámara y Lautaro se vuelve translúcido poco a poco, para no perderlo de vista */
function velarPaso(e, s, x, z, ancho) {
  const p = game.player; if (!p || e === p || game.state !== 'PLAYING' || camara.plano === 'jefe') return s.tapa = 0;
  const [px, pz] = mundoDe(p), cx = camara.real[0], cz = camara.real[2], ux = px - cx, uz = pz - cz, l2 = ux * ux + uz * uz || 1, t = ((x - cx) * ux + (z - cz) * uz) / l2, d = Math.abs((x - cx) * uz - (z - cz) * ux) / Math.sqrt(l2);
  s.tapa = (s.tapa || 0) + ((t > -0.05 && t < 0.93 && d < ancho ? (e.mate || e.visual ? 0.82 : 0.55) : 0) - (s.tapa || 0)) * 0.16; return s.tapa < 0.03 ? 0 : s.tapa;
}
function ladoDe(giro, k) { if (!k) return [0, 0]; const q = 0.72 * suave(k) * signoCaballo; return [Math.cos(giro) * q, -Math.sin(giro) * q]; }
/* Trewa, perros de guerra y pumas comparten esqueleto y clips */
function dibujarPerro(e, dt, op = {}) {
  const look = e.look, b = BESTIAS[look], [x, z] = e.wx !== undefined ? [e.wx, e.wz] : mundoDe(e), y = escena.alto(x, z), s = estadoDe(e);
  if (s.cuadro !== relojVista) { const av = Math.hypot(x - (s.x ?? x), z - (s.z ?? z)); s.vel = mezcla(s.vel, av > 0.6 || e.kb > 0 ? 0 : av / Math.max(1, relojVista - (s.cuadro ?? relojVista - 1)) * 60, 0.4); s.avance = av > 0.6 ? 0 : av; s.x = x; s.z = z; s.cuadro = relojVista; s.quieto = s.vel > 0.3 ? 0 : s.quieto + 1; } else s.avance = 0;
  const amigo = e.team !== 'foe', enemigo = e.team && amigo && foes().some(f => dist(f, e) < 120), t = relojVista / 60 * CLAVES + s.semilla, C = CLIPS_PERRO; let c = C.quieto, q = t, k = 10;
  if (op.caida || (e.hp <= 0 && e.max)) c = C.echado; else if (e.atk > 0) { c = C.salto; q = (e.weapon.time - e.atk) / e.weapon.time * 5; k = 40; } else if (e.wind > 0) { c = amigo ? C.ladrido : C.acecho; k = 16; }
  else if (s.vel > 0.3) { const n = s.vel > 4.2 ? 'galopa' : s.vel > 1.7 ? 'trote' : 'andar', paso = n === 'galopa' ? 1.9 : n === 'trote' ? 0.95 : 0.72; c = C[n]; s.fase += s.avance / paso; q = s.fase * c.n; }
  else if (e.modo && e.modo !== 'anda') c = C[e.modo]; else if (s.quieto > 130 && !enemigo && amigo) c = C.sentado; else if (e.stun > 0) c = C.acecho;
  muestrear(c, q, PO); if (!s.pose) s.pose = op.pose ? Float32Array.from(op.pose) : Float32Array.from(PO); else { const m = 1 - Math.exp(-dt * k); for (let i = 0; i < 57; i++) s.pose[i] += (PO[i] - s.pose[i]) * m; }
  s.giro += vuelta((e.giro ?? giroDe(e)) - s.giro) * (1 - Math.exp(-dt * 10));
  if (!camara.enCuadro(x, y + 0.4, z, 0.9) || sobra(e)) return;
  armarEsqueleto(b.esq, s.pose, enMundo(x, y, z, s.giro, b.esc), s.sal); luzDeFuego(x, z); gfx.modelo(mallaDe(look, e, x, y, z), s.sal, { velo: op.velo || 0, tinte: e.inv > 0 && e.team && e.safe - e.inv < 5 ? [1, 0.16, 0.08, 0.5] : null });
}
/* Cañón: pasos que faltan para el disparo y pasos desde el último, con la misma cuenta de la simulación */
function relojCanon(a) { const cada = Math.round(180 * Math.max(0.85, D().pace)), k = (((a.t - a.phase) % cada) + cada) % cada; return { falta: cada - k, hace: a.t > 0 && a.t >= a.phase % cada ? k : 999 }; }
/* Cañones, muñecos, barriles y estandartes: cosas que ocupan el lugar de un personaje */
function dibujarCosa(a) {
  const look = a.look === 'banner' ? 'flag' : a.look, [x, z] = mundoDe(a), y = escena.alto(x, z); if (!camara.enCuadro(x, y + 0.8, z, 1.4) || sobra(a)) return; let g = look === 'flag' ? 0.25 + Math.sin(relojVista * 0.04) * 0.12 : giroDe(a), X = x, Z = z, inc = 0;
  if (a.ai === 'cannon') { const h = relojCanon(a).hace, q = h < 50 ? Math.sin(Math.min(1, h / 8) * Math.PI / 2) * Math.max(0, 1 - h / 50) * 0.34 : 0; X -= Math.sin(g) * q; Z -= Math.cos(g) * q; inc = -q * 0.25; }
  if (look === 'dummy' && a.inv > 0) inc = Math.sin(a.inv * 0.9) * 0.35 * a.inv / a.safe;
  luzDeFuego(x, z); gfx.modelo(look === 'cannon' ? mallaDe(look, a, x, y, z) : modelo(look), new Float32Array(por(enMundo(X, y, Z, g), mat(0, 0, 0, inc, 0, 0))), { dosCaras: look === 'flag', tinte: a.inv > 0 && a.team && a.safe - a.inv < 5 ? [1, 0.16, 0.08, 0.5] : null });
}
/* Reparte a cada quien según su aspecto */
function dibujarActor(a, dt) { if (GENTE[a.look]) { dibujarPersona(a, dt, a === game.player && enRitmo() ? { giro: 0 } : undefined); if (a.team === 'hero' && cur('camo')) cubrirDeRamas(a); } else if (BESTIAS[a.look]) dibujarPerro(a, dt); else if (a.look === 'horse') dibujarSuelto(a, 'caballo:overo:pelero', dt); else dibujarCosa(a); }
/* Quieto, todo es matorral; al andar, las ramas van sobre la espalda */
function cubrirDeRamas(a) { const [x, z] = mundoDe(a), y = escena.alto(x, z), s = estadoDe(a); if (!camara.enCuadro(x, y + 0.7, z, 1)) return; const oculto = a === game.player ? a.hidden : s.vel < 0.2; s.rama = (s.rama ?? 0) + ((oculto ? 1 : 0) - (s.rama ?? 0)) * 0.15; const q = s.rama; luzDeFuego(x, z); gfx.modelo(modelo('ramas'), new Float32Array(enMundo(x - Math.sin(s.giro) * 0.24 * (1 - q), y + 0.5 * (1 - q) - 0.04, z - Math.cos(s.giro) * 0.24 * (1 - q), s.giro + Math.sin(s.fase * 6.28) * 0.12, mezcla(0.62, 1.05, q))), { dosCaras: true, velo: a === game.player ? 0.12 : 0 }); }
/* Alto de cada quien en casillas, para marcas y barras */
const altoDe = e => e.look === 'puma' || e.look === 'perro' ? 0.95 : e.look === 'trewa' ? 0.85 : e.look === 'cannon' ? 1.05 : e.look === 'banner' ? 2.1 : e.mount ? 2.35 : 1.45 * escalaDe(e);
/* Segunda luz: la fogata más cercana tiñe a los personajes */
function luzDeFuego(x, z) {
  let m = null, md = 5; for (const f of escena.fuegos) { const d = Math.hypot(f.x - x, f.z - z); if (d < md) { md = d; m = f; } }
  if (!m) { gfx.luz2([0, 1, 0], [0, 0, 0]); return; }
  const k = (1 - md / 5) ** 1.5 * (escena.nombre === 'night' ? 1.15 : 'dawn dusk ceniza storm'.includes(escena.nombre) ? 0.7 : 0.4) * (0.85 + 0.15 * Math.sin(relojVista * 0.31) * Math.sin(relojVista * 0.17)); gfx.luz2(v3.uni([m.x - x, 0.7, m.z - z]), [1 * k, 0.55 * k, 0.22 * k]);
}

/* Objetos chicos: malla liviana a pocos pasos. Los cañones siguen el mismo criterio que la gente */
function cosaDe(n, x, y, z) { const o = modelo(n); if (!Number.isFinite(x) || Math.hypot(x - camara.real[0], y - camara.real[1], z - camara.real[2]) < Math.min(5, lejosGente)) return o; return o.simple || (o.simple = gfx.deMalla(o.malla.simple(0.5))); }
/* Gente lejana: malla simple. Con mucha gente en cuadro el cambio ocurre más cerca. Nunca para Lautaro, el fijado o quien conversa */
let lejosGente = 7.5, lejosMini = 14, exceso = 0, genteAntes = 0;
function mallaDe(look, e, x, y, z) {
  const o = modelo(look); if (game.state === 'VICTORY') return mallaLejos(look); if ((!GENTE[look] && !BESTIAS[look] && look !== 'cannon' && !look.startsWith('caballo:')) || e === game.player || camara.plano === 'portada' || (game.state === 'DIALOG' && (e === conversador() || e === invitado)) || !Number.isFinite(x)) return o;
  const d = Math.hypot(x - camara.real[0], y + 0.8 - camara.real[1], z - camara.real[2]); if (d < lejosGente) return o;
  /* El blanco fijado conserva todo su detalle, salvo en las batallas más llenas */
  const fijo = e === fijado(); if (fijo && lejosGente > 2) return o;
  if (!fijo && d > Math.max(exceso > 700 ? 2.1 : exceso > 400 ? 2.8 : 5.5, lejosMini * 1.4)) { if (!o.nano) { o.nano = gfx.deMalla(o.malla.simple(look.startsWith('caballo:') ? 0.3 : 0.38, 9)); o.nano.caras = o.caras; } return o.nano; }
  if (!fijo && d > lejosMini) { if (!o.mini) { o.mini = gfx.deMalla(o.malla.simple(look.startsWith('caballo:') ? 0.38 : 0.44, 0.85)); o.mini.caras = o.caras; } return o.mini; }
  if (!o.simple) { o.simple = gfx.deMalla(o.malla.simple(look.startsWith('caballo:') ? 0.5 : 0.68)); o.simple.caras = o.caras; } return o.simple;
}

/* ---------- Escenario por tramos, con carteles a lo lejos y velo en lo que tapa ---------- */
/* En un plano de conversación con mucha gente solo se dibuja a quienes participan o están cerca */
const sobra = e => gfx.soloCharla && e !== game.player && e !== invitado && e !== conversador() && !(e.wx === undefined && dist(e, game.player) < 60);
/* El escenario usa lo que dejan libre los personajes visibles, para no pasar de 6.000 triángulos por cuadro */
function cupoEscenario() {
  if (claveEscena === 'portada') return game.state === 'VICTORY' ? 1700 : 3000; let n = 0; gfx.soloCharla = false; const cuenta = (look, e) => { if (sobra(e)) return; const [x, z] = e.wx !== undefined ? [e.wx, e.wz] : mundoDe(e), y = escena.alto(x, z); if (!camara.enCuadro(x, y + 0.8, z, 1.8)) return; n += (look === 'horse' ? 560 : look[0] === '*' ? cosaDe(look.slice(1), x, y, z).n / 3 : mallaDe(look === 'banner' ? 'flag' : look, e, x, y, z).n / 3) + 55; if (e.mount) n += mallaDe(caballoDe(look), e, x, y, z).n / 3; };
  const sumar = () => { n = (escena.agua ? Math.max(0, escena.agua.n / 3 - 60) : 0) + game.hazards.length * 40 + (escena.amb.lluvia || lugarActual.nieve ? 110 : 0); for (const a of game.actors) cuenta(a.look, a); for (const a of game.npcs) if (!a.flat) cuenta(a.look, a); for (const f of game.fx) if (f.kind === 'fall') cuenta(f.look, f); for (const i of game.items) cuenta('*' + i.kind, i); if (invitado) cuenta(invitado.look, invitado); if (perroAldea) cuenta('trewa', perroAldea); for (const c of sueltos) cuenta(c.look, c); for (const h of game.ts.horses || []) cuenta('caballo:' + h.coat + ':libre', h); if (game.steed) cuenta('caballo:overo:pelero', game.steed);
  return n; };
  lejosGente = 7.5; lejosMini = 14; /* Lo que gastó el resto del cuadro anterior permite prever este antes de dibujarlo */ const resto = camara.corte || !genteAntes ? 2700 : acota(gfx.trisAntes - genteAntes, 1500, 4500); let n2 = sumar(); for (const [l, mini, tope] of [[5.5, 10, 2600], [4.6, 8.5, 2800], [3.6, 7.5, 2900], [2.6, 6.5, 3000], [2.2, 5.6, 3000], [1.8, 4.8, 3100], [1.5, 4, 3150], [1.3, 3, 3150], [1, 2, 3150], [0.8, 1.4, 3100]]) if (n2 > tope - exceso * 0.6 && (l > 1.6 || exceso > 200 || n2 + resto > 5500)) { /* las mallas más livianas, solo si el cuadro de verdad se acercó al tope */ lejosGente = l; lejosMini = mini; n2 = sumar(); } if (game.state === 'DIALOG' && n2 > (camara.plano.startsWith('habla') ? 2100 : 2900)) { gfx.soloCharla = true; n2 = sumar(); }
  /* Si el cuadro anterior se acercó al tope, este gasta menos; el margen vuelve de a poco */
  if (camara.corte) exceso = 0; const previsto = n2 + resto; exceso = acota(exceso + (previsto > 5600 ? previsto - 5500 : -24), 0, 1400);
  if (previsto > 5800) { lejosGente = 0.8; lejosMini = 1.4; n2 = sumar(); } genteAntes = n2;
  return acota(5100 - n2 - exceso, exceso > 700 ? 450 : 600, 2800);
}
function dibujarCielo() {
  const c = escena.cielo, a = escena.amb, g = gfx.gl, tv = Math.tan(camara.fov / 2) * 4 / 3, medio = Math.atan(tv * 1.1) + 0.1 + Math.abs(camara.ade[1]) * 0.8, ve = q => Math.abs(vuelta(q - camara.rumbo)) < medio + 0.13;
  const lista = [...c.domo.filter(q => ve(q[2])), ...c.monte.filter(q => ve(q[2]))], [x, y, z] = camara.real;
  g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); const base = IDENT.slice(); base[3] = x; base[7] = y - 0.4; base[11] = z;
  gfx.tramos(c.malla, lista.slice(0, lista.length - c.monte.filter(q => ve(q[2])).length), 0, base);
  gfx.abrirLote();
  const cartel = (d, r, tam, alto, tex, col3, al) => { const p = [x + d[0] * r, y + d[1] * r, z + d[2] * r]; panel3(p, tam, alto, tex, col3, al, M.SINNIEBLA); };
  if (a.estrellas) for (let k = 0; k < 46; k++) { const t = hash(k, 1, 5) * 6.283, e = 0.12 + hash(k, 2, 5) * 0.9, d = [Math.sin(t) * Math.cos(e), Math.sin(e), -Math.cos(t) * Math.cos(e)]; if (v3.punto(d, camara.ade) > 0.5) cartel(d, 55, 0.5 + hash(k, 3, 5) * 0.5, 0.5 + hash(k, 3, 5) * 0.5, TX.destello, [0.9, 0.94, 1], 0.55 + 0.4 * Math.sin(relojVista * 0.03 + k)); }
  if (a.astro && v3.punto(a.astroDir, camara.ade) > 0) { cartel(a.astroDir, 55, a.astroT * 2.4, a.astroT * 2.4, TX.destello, a.astroCol, 0.32); cartel(a.astroDir, 55, a.astroT, a.astroT, TX[a.astro], a.astroCol, 1); }
  for (let k = 0; k < 9; k++) { const t = k * 0.71 + hash(k, 4, 5) + relojVista * 0.00004, e = 0.2 + hash(k, 5, 5) * 0.28, d = [Math.sin(t) * Math.cos(e), Math.sin(e), -Math.cos(t) * Math.cos(e)]; if (v3.punto(d, camara.ade) > 0.3) cartel(d, 54, 15 + hash(k, 6, 5) * 10, 5 + hash(k, 7, 5) * 2.5, TX.nube, a.nubes, 0.8); }
  gfx.cerrarLote({ profundidad: false });
  g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); gfx.tramos(c.malla, c.monte.filter(q => ve(q[2])), 0, base); g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE);
}
/* Cuadrilátero mirando a la cámara, centrado en p */
function panel3(p, an, al, tex, c, alfa, modo = 0, u0 = 0, u1 = 1) {
  const D = camara.der, A = camara.arr, w = an / 2, h = al / 2; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) gfx.punto(p[0] + D[0] * a * w + A[0] * b * h, p[1] + D[1] * a * w + A[1] * b * h, p[2] + D[2] * a * w + A[2] * b * h, a > 0 ? u1 : u0, b > 0 ? 0 : 1, c[0], c[1], c[2], alfa, tex, modo);
}
/* Cuadrilátero tendido sobre el relieve */
function calco(x, z, dx, dz, ex, ez, tex, c, alfa, alza = 0.012, a2 = alfa) {
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + dx * a + ex * b, pz = z + dz * a + ez * b; gfx.punto(px, Math.max(escena.alto(px, pz), -0.16) + alza, pz, a > 0 ? 1 : 0, b > 0 ? 0 : 1, c[0], c[1], c[2], b > 0 ? a2 : alfa, tex, 0); }
}
function dibujarEscenario() {
  if (escena.rio) { const g = gfx.gl; g.disable(g.CULL_FACE); tramosRio(escena.rio.orillas); g.enable(g.CULL_FACE); return; }
  const E = escena, [cx, cy, cz] = camara.real, p = game.player && claveEscena !== 'portada' ? mundoDe(game.player) : null, pecho = p ? [p[0], E.alto(p[0], p[1]) + 0.85, p[1]] : null, visibles = [], velados = [], fin = E.amb.nieblaA + 2, alta = p && enSigilo();
  for (const o of E.objs) {
    const d = Math.hypot(o.x - cx, o.y - cy, o.z - cz); if (d - o.r > fin || (o.chico && d > 13) || !camara.enCuadro(o.x, o.y, o.z, o.r)) { o.velo = 0; continue; }
    if (o.muro) { /* Muro o empalizada entre la cámara y Lautaro */ let v = 0; if (pecho && d < 9) for (const hh of [0.4, -0.45]) for (let k = 1; k < 24 && !v; k++) { const f = k / 24, c = o.muro; if (dentroDe(c, mezcla(cx, pecho[0], f), mezcla(cy, pecho[1] + hh, f), mezcla(cz, pecho[2], f), 0.1)) v = 0.75; } o.velo += (v - o.velo) * 0.22; if (o.velo < 0.03) o.velo = 0; }
    if (o.follaje) { const f = o.follaje; let v = 0; if (pecho) { const dentro = Math.hypot(o.x - cx, o.z - cz) < f.r + 1.3 && cy > f.y0 - 0.9 && cy < f.y1 + 0.5, ax = pecho[0] - cx, az = pecho[2] - cz, t = acota(((o.x - cx) * ax + (o.z - cz) * az) / (ax * ax + az * az || 1), 0, 1), l = Math.hypot(cx + ax * t - o.x, cz + az * t - o.z), h = cy + (pecho[1] - cy) * t; if (dentro || alta && Math.hypot(o.x - cx, o.z - cz) < f.r + 2 && cy > f.y0 - 0.9) v = 1; else if ((t < 0.93 && l < 0.32) || (t < 0.93 && l < f.r * 0.9 && h > f.y0 - 0.15 && h < f.y1)) v = camara.plano === 'ritmo' ? 1 : 0.62; if (o.mata && Math.hypot(p[0] - o.x, p[1] - o.z) < 0.7) v = 0.5; } o.velo += (v - o.velo) * 0.22; if (o.velo < 0.03) o.velo = 0; if (o.velo > 0.95) continue; }
    visibles.push([o, d]);
  }
  /* Baja el detalle desde lejos hasta caber en el cupo */
  const cupo = cupoEscenario(); let lod = 12, lejos = 99, lista, ls = 13; do { let n = 0; lista = []; for (const [o, d] of visibles) { const t = o.lejos && d > (o.suelo ? ls : lod) && !o.velo ? o.lejos : [o.i0, o.n]; if ((o.chico && d > lod + 1) || (!o.suelo && d > lejos)) continue; if (!o.velo) lista.push(t); n += t[1] / 3; } if (n <= cupo || lejos < (exceso > 700 ? 6.5 : exceso > 400 ? 8.5 : 11)) break; if (ls > (exceso > 400 ? 1.5 : 2.5)) ls -= 1; if (lod > 2.5) lod -= 0.9; else lejos = lejos > 40 ? 26 : lejos - 2; } while (true);
  gfx.lod = lod; gfx.detalle = { cupo, lejos, suelo: visibles.filter(([o]) => o.suelo).reduce((s, [o]) => s + o.n / 3, 0), velados: visibles.filter(([o]) => o.velo).reduce((s, [o]) => s + o.n / 3, 0) }; const g = gfx.gl; g.disable(g.CULL_FACE); gfx.tramos(E.malla, lista);
  const niveles = new Map(); for (const [o] of visibles) if (o.velo) { const k = Math.round(o.velo * 8) / 8; niveles.set(k, [...(niveles.get(k) || []), [o.i0, o.n]]); }
  for (const [k, l] of niveles) gfx.tramos(E.malla, l, k); g.enable(g.CULL_FACE);
}
function dibujarAgua() { if (!escena.agua && !escena.rio) return; const g = gfx.gl; g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); if (escena.rio) tramosRio(escena.rio.agua, { dosCaras: true }); else gfx.modelo(escena.agua, IDENT, { dosCaras: true }); g.depthMask(true); g.disable(g.BLEND); }

/* ---------- Marcas del suelo ---------- */
const ROJO = [1, 0.24, 0.12], AMARILLO = [1, 0.86, 0.3], BLANCO = [1, 1, 1];
function franjaSuelo(x, z, ux, uz, desde, hasta, a0, a1, c, alfa, alfa1, tex = TX.blanco) {
  const n = Math.max(1, Math.ceil((hasta - desde) / 0.7)); for (let k = 0; k < n; k++) { const p = mezcla(desde, hasta, k / n), q = mezcla(desde, hasta, (k + 1) / n), wp = mezcla(a0, a1, k / n), wq = mezcla(a0, a1, (k + 1) / n), ap = mezcla(alfa, alfa1, k / n), aq = mezcla(alfa, alfa1, (k + 1) / n); for (const [d, w, al, u, v] of [[p, -wp, ap, 0, 1], [p, wp, ap, 1, 1], [q, wq, aq, 1, 0], [q, -wq, aq, 0, 0]]) { const X = x + ux * d - uz * w, Z = z + uz * d + ux * w; gfx.punto(X, escena.alto(X, Z) + 0.02, Z, u, v, c[0], c[1], c[2], al, tex, 0); } }
}
/* Casillas despejadas por delante, para que las franjas no atraviesen muros */
function libreHasta(a, max) { let n = 0; while (n < max && !solidAt(a.x + 8 + DX[a.dir] * n * T, a.y + 8 + DY[a.dir] * n * T)) n += 0.25; return Math.max(1, n); }
const giroCorcel = () => { const h = game.steed, s = estadoDe(h); return s.fijo ?? (s.fijo = giroMontura && dist(h, game.player) < 3 ? giroMontura : giroDe({ dir: h.face })); };
function dibujarMarcas() {
  if (escena.rio) return;
  gfx.abrirLote(); const sombra = (x, z, r, a = 0.55) => calco(x, z, r, 0, 0, r * 0.9, TX.sombra, [0, 0, 0], a), sombraCaballo = (x, z, g, a = 0.55) => calco(x, z, Math.cos(g) * 0.42, -Math.sin(g) * 0.42, -Math.sin(g) * 0.95, -Math.cos(g) * 0.95, TX.sombra, [0, 0, 0], a);
  const gente = [...game.actors, ...game.npcs.filter(n => !n.flat), ...(invitado ? [invitado] : [])];
  for (const a of gente) { const [x, z] = mundoDe(a); if (!camara.enCuadro(x, 0.2, z, 0.8)) continue; if (a.mount) { const c = estados.get(a), g = c && c.cab ? c.cab.giro : giroDe(a); sombraCaballo(x, z, g); } else if (a.look === 'horse') sombraCaballo(x, z, giroDe(a)); else sombra(x, z, (BESTIAS[a.look] ? 0.36 : a.look === 'cannon' ? 0.6 : 0.36) * escalaDe(a)); }
  for (const h of game.ts.horses || []) { const [x, z] = mundoDe(h), c = estados.get(h); sombraCaballo(x, z, c && c.cab ? c.cab.giro : giroDe(h)); } if (game.steed) { const [x, z] = mundoDe(game.steed), g = giroCorcel(), l = ladoDe(g, ladoCaballo); sombraCaballo(x + l[0], z + l[1], g); } for (const c of sueltos) if (c.tipo === 'caballo') sombraCaballo(c.wx, c.wz, c.giro, 0.5 * Math.min(1, c.t / 24)); else sombra(c.wx, c.wz, 0.4, 0.5 * Math.min(1, c.t / 20));
  if (perroAldea) sombra(perroAldea.wx, perroAldea.wz, 0.32);
  for (const i of game.items) { const [x, z] = mundoDe(i); sombra(x, z, 0.25, 0.45); if (i.goal || i.kind === 'pot') calco(x, z, 0.5, 0, 0, 0.5, TX.destello, [1, 0.9, 0.5], 0.4 + 0.15 * Math.sin(relojVista * 0.08)); }
  for (const f of game.fx) if (f.kind === 'fall') { const [x, z] = mundoDe(f); sombra(x, z, 0.5, 0.4 * Math.min(1, f.t / 14)); }
  if (step().type === 'reach') { const x = step().at[0] + 0.5, z = step().at[1] + 0.5; calco(x, z, 0.8, 0, 0, 0.8, TX.destello, [1, 0.9, 0.4], 0.7); }
  for (const a of game.actors) {
    if (a.team !== 'foe' || a.hp <= 0) continue; const [x, z] = mundoDe(a), ux = DX[a.dir], uz = DY[a.dir];
    if (a.ai === 'patrol') { /* Igual a la regla de sees(): 8 px de medio ancho que crece 8% */ const l = (14 + a.visionLength()) / T, b = game.alert > 0 && a.spotted ? ROJO : AMARILLO; franjaSuelo(x, z, ux, uz, 0.3, l, 0.52, 0.5 + l * 0.08, b, 0.46, 0.2); for (const s of [-1, 1]) { const X = x - uz * s * 0.5, Z = z + ux * s * 0.5; franjaSuelo(X, Z, ux, uz, 0.3, l, 0.025, 0.025, b, 0.9, 0.5); } }
    else if (a.ai === 'cannon') { const { falta } = relojCanon(a); if (falta < 50) { const f = 1 - falta / 50, l = libreHasta(a, 12); franjaSuelo(x, z, ux, uz, 0.6, l, 0.28, 0.28, ROJO, 0.2 + 0.2 * f, 0.12); franjaSuelo(x, z, ux, uz, 0.6, 0.6 + (l - 0.6) * f, 0.28, 0.28, ROJO, 0.4, 0.4); } }
    else if (a.charging > 0 || (a.ai === 'rider' && a.mount && a.wind > 0)) { const jin = a.ai === 'rider', f = 1 - (jin ? a.wind / Math.max(1, Math.round(28 * D().pace)) : a.charging / Math.max(1, Math.round(32 * D().pace))), l = libreHasta(a, jin ? 7.2 : 5.3), w = jin ? 0.5 : 0.45; franjaSuelo(x, z, ux, uz, 0.4, l, w, w, ROJO, 0.26, 0.26); franjaSuelo(x, z, ux, uz, 0.4, 0.4 + (l - 0.4) * f, w, w, ROJO, 0.45, 0.6); }
    else if (apuntaPistola(a)) { const f = acota((a.t - 126) / 44, 0, 1), [tx, tz] = mundoDe(apuntaPistola(a)), l = Math.hypot(tx - x, tz - z) || 1; franjaSuelo(x, z, (tx - x) / l, (tz - z) / l, 0.5, l, 0.14 - 0.08 * f, 0.15 - 0.1 * f, ROJO, 0.35 + 0.5 * f, 0.35 + 0.5 * f); calco(tx, tz, 0.55 - 0.2 * f, 0, 0, 0.55 - 0.2 * f, TX.destello, ROJO, 0.4 + 0.5 * f); }
    else if (a.wind > 0) { const f = 1 - a.wind / Math.max(a.windup || 1, a.wind, a.ai === 'shooter' ? Math.round(40 * D().pace) : 1); if (a.ai === 'shooter') { const t = a.nearest('hero'); if (t) { const [tx, tz] = mundoDe(t), l = Math.hypot(tx - x, tz - z) || 1; franjaSuelo(x, z, (tx - x) / l, (tz - z) / l, 0.5, l, 0.06 + 0.08 * (1 - f), 0.05 + 0.1 * (1 - f), ROJO, 0.35 + 0.5 * f, 0.35 + 0.5 * f); calco(tx, tz, 0.55 - 0.2 * f, 0, 0, 0.55 - 0.2 * f, TX.destello, ROJO, 0.4 + 0.5 * f); } } else { const l = (6 + a.weapon.reach + 5) / T; franjaSuelo(x, z, ux, uz, 0.32, l, 0.42, 0.55, ROJO, 0.25, 0.25); franjaSuelo(x, z, ux, uz, 0.32, 0.32 + (l - 0.32) * f, 0.42, 0.42 + 0.13 * f, ROJO, 0.5, 0.65); } }
  }
  for (const s of game.shots) { const x = s.x / T, z = s.y / T, v = Math.hypot(s.vx, s.vy); sombra(x, z, 0.16, 0.6); if (s.side === 'foe') franjaSuelo(x, z, s.vx / v, s.vy / v, 0.2, 2.6, s.kind === 'ball' ? 0.16 : 0.07, 0.04, ROJO, 0.65, 0); }
  if (game.bolt) { /* Aquí caerá el rayo: anillo del mismo radio que daña la simulación */ const b = game.bolt, x = b.x / T, z = b.y / T, r = 18 / T, q = b.t % 8 < 5 ? [1, 0.94, 0.42] : [1, 0.6, 0.2], f = acota(1 - b.t / 55, 0, 1); calco(x, z, r, 0, 0, r, TX.sombra, q, 0.35 + 0.4 * f); for (let k = 0; k < 18; k++) { const a0 = k / 18 * 6.283, a1 = (k + 0.7) / 18 * 6.283; for (const [a, l] of [[a0, r - 0.09], [a1, r - 0.09], [a1, r + 0.05], [a0, r + 0.05]]) { const X = x + Math.cos(a) * l, Z = z + Math.sin(a) * l; gfx.punto(X, escena.alto(X, Z) + 0.03, Z, 0, 0, q[0], q[1], q[2], 1, TX.blanco, 0); } } }
  if (step().type === 'flags' && game.ts.at) { const x = game.ts.at.x / T + 0.5, z = game.ts.at.y / T + 0.5, q = 0.6 + 0.12 * Math.sin(relojVista * 0.12); calco(x, z, q, 0, 0, q, TX.destello, [1, 0.9, 0.4], 0.7); }
  const o = fijado(); if (o) { const [x, z] = mundoDe(o), g = relojVista * 0.05, r = 0.55; calco(x, z, Math.cos(g) * r, Math.sin(g) * r, -Math.sin(g) * r, Math.cos(g) * r, TX.i_mira, [1, 0.8, 0.4], 0.9, 0.03); }
  gfx.cerrarLote({ calco: true });
}
/* ---------- Fuego, humo, golpes y señales: planos hacia la cámara ---------- */
function dibujarEfectos() {
  if (escena.amb.lluvia || lugarActual.nieve || lugarActual.lluvia && lugarActual.lluvia === escena.nombre) dibujarTiempo();
  gfx.abrirLote(); const lista = [], pon = (p, an, al, tex, c, a, modo = 0, prof = 0) => { if (camara.enCuadro(p[0], p[1], p[2], an)) lista.push([v3.punto(v3.resta(p, camara.real), camara.ade) - prof, p, an, al, tex, c, a, modo]); }, t = relojVista;
  for (const f of escena.fuegos) { const g = f.grande ? 1.35 : 0.85, k = (t >> 2) + Math.floor(f.x * 3); for (let i = 0; i < (f.grande ? 3 : 2); i++) { const o = [[0, 0], [0.2, 0.08], [-0.2, -0.05]][i]; pon([f.x + o[0] * g, f.y + (i ? 0.36 : 0.52) * g, f.z + o[1] * g], (i ? 0.55 : 0.8) * g, (i ? 0.72 : 1.1) * g, TX['fuego' + (k + i * 2) % 4], [1, 1, 1], 1, 0, i ? 0 : 0.02); } pon([f.x, f.y + 0.4, f.z], 2.6 * g, 2.6 * g, TX.destello, [1, 0.55, 0.2], ('dia manana tarde nublado invierno'.includes(escena.nombre) ? 0.12 : 0.3) + 0.04 * Math.sin(t * 0.4)); for (let i = 0; i < 4; i++) { const q = ((t * 0.012 + i * 0.27 + f.x) % 1); pon([f.x + Math.sin(i * 2.4 + q * 5) * 0.25 * g, f.y + 0.4 + q * 1.9 * g, f.z + Math.cos(i * 3.1 + q * 4) * 0.2 * g], 0.07, 0.07, TX.destello, [1, 0.75, 0.3], 1 - q); } }
  for (const c of escena.chorros || []) for (let k = 0; k < 7; k++) { const q = (t * 0.02 + k / 7) % 1, a = k * 0.9 + 0.4, r = q * 0.42; pon([c.x + Math.cos(a) * r, c.y + 0.12 * Math.sin(q * 3.14) * 2 - q * q * 0.55, c.z + Math.sin(a) * r], 0.1, 0.13, TX.destello, [0.85, 0.95, 1], 0.9 - q * 0.4); }
  if (escena.rio) { const p = game.player, [px, pz] = mundoDe(p), chispa = (x, z, r, n, f) => { for (let k = 0; k < n; k++) { const q = (t * 0.045 + k / n) % 1, l = k & 1 ? 1 : -1; pon([x + r * 0.7 - q * 1.7, NIVEL_RIO + 0.08 + Math.sin(q * 3.14) * 0.2 * f, z + l * (0.2 + q * 0.55 * r)], 0.28 + q * 0.35, 0.2 + q * 0.2, TX.humo, [0.95, 0.98, 1], (1 - q) * 0.85); } }; chispa(px, pz, 0.9, 10, 1); for (const h of game.hazards) { const [x, z] = mundoDe(h); chispa(x, z, 0.7, 5, 0.7); } }
  for (const h of escena.humos) for (let i = 0; i < 4; i++) { const q = (t * 0.0035 + i / 4 + h.x * 0.13) % 1, r = 0.4 + q * 1.3; pon([h.x + q * q * 1.3 + Math.sin(q * 5 + i) * 0.12, h.y + q * 3.2, h.z + Math.sin(i * 2 + q * 3) * 0.15], r, r, TX.humo, escena.nombre === 'night' ? [0.36, 0.34, 0.42] : [0.86, 0.86, 0.9], Math.min(1, q * 5) * (1 - q) * 0.5 * h.f); }
  if (claveEscena !== 'portada') {
    for (const f of game.fx) { const [x, z] = mundoDe(f), y = escena.alto(x, z); if (f.kind === 'hit') { const q = 1 - f.t / 14; pon([x, y + 0.85, z], 0.5 + q * 1.1, 0.5 + q * 1.1, TX.destello, [1, 0.95, 0.6], 1 - q, 0, 0.5); for (let k = 0; k < 5; k++) { const a = k * 1.257 + f.x; pon([x + Math.cos(a) * q * 0.8, y + 0.85 + Math.sin(a) * q * 0.7, z + Math.sin(a * 2) * q * 0.4], 0.16 * (1 - q) + 0.04, 0.16 * (1 - q) + 0.04, TX.destello, [1, 0.7, 0.3], 1, 0, 0.5); } } else if (f.kind === 'smoke' || f.kind === 'splash') { const q = 1 - f.t / 14; for (let k = 0; k < 3; k++) pon([x + Math.cos(k * 2.1) * q * 0.3, y + 0.7 + q * 0.35 + k * 0.08, z + Math.sin(k * 2.1) * q * 0.3], 0.4 + q * 0.7, 0.4 + q * 0.7, TX.humo, [0.95, 0.95, 0.95], (1 - q) * 0.85); } }
    for (const s of game.shots) { const x = s.x / T, z = s.y / T, v = Math.hypot(s.vx, s.vy), y = escena.alto(x, z) + 0.85, amigo = s.side !== 'foe'; if (amigo) { for (let k = 3; k > 0; k--) pon([x - s.vx / v * (0.4 + k * 0.16), y, z - s.vy / v * (0.4 + k * 0.16)], 0.09, 0.09, TX.destello, [0.9, 0.95, 1], 0.5 - k * 0.12); continue; } for (let k = 4; k >= 0; k--) pon([x - s.vx / v * k * 0.13, y, z - s.vy / v * k * 0.13], 0.34 - k * 0.05, 0.34 - k * 0.05, TX.destello, k ? [1, 0.5, 0.2] : [1, 0.95, 0.7], 1 - k * 0.18); }
    for (const i of game.items) if (i.goal) { const [x, z] = mundoDe(i), y = escena.alto(x, z); pon([x, y + 1.3, z], 0.55, 2.4, TX.destello, [1, 0.88, 0.45], 0.42 + 0.12 * Math.sin(t * 0.07 + x)); }
    if (step().type === 'talk' && game.state === 'PLAYING') for (const n of game.npcs) if (game.ts.left && game.ts.left.has(n.id)) { const [x, z] = mundoDe(n); pon([x, escena.alto(x, z) + 1.5 * escalaDe(n) + 0.28 + Math.sin(t * 0.08) * 0.04, z], 0.36, 0.36, TX.i_habla, BLANCO, 1, M.SINNIEBLA); }
    const o = fijado(); if (o) { const [x, z] = mundoDe(o); pon([x, escena.alto(x, z) + altoDe(o) + 0.27 + Math.sin(t * 0.12) * 0.05, z], 0.34, 0.34, TX.i_mira, BLANCO, 1, M.SINNIEBLA, 0.3); }
    for (const a of game.actors) { const [x, z] = mundoDe(a), y = escena.alto(x, z) + altoDe(a); if (a.ai === 'cannon') { const { falta } = relojCanon(a); if (falta < 50) { const ux = DX[a.dir], uz = DY[a.dir], q = 0.16 + 0.12 * Math.sin(t * 0.9) + 0.18 * (1 - falta / 50); pon([x - ux * 0.36, escena.alto(x, z) + 0.68, z - uz * 0.36], q * 1.6, q * 1.6, TX.destello, [1, 0.8, 0.3], 1, 0, 0.2); pon([x, y + 0.1, z], 0.32, 0.32, TX.i_aviso, BLANCO, 1, M.SINNIEBLA, 0.3); } } if (a.ai === 'rider' && a.mode === 'charge' || a.dash > 0) for (let k = 0; k < 3; k++) { const q = ((t * 0.07 + k / 3) % 1); pon([x - DX[a.dir] * (0.5 + q * 0.9) + Math.sin(k * 2.2) * 0.2, escena.alto(x, z) + 0.12 + q * 0.3, z - DY[a.dir] * (0.5 + q * 0.9) + Math.cos(k * 2.2) * 0.2], 0.3 + q * 0.4, 0.3 + q * 0.4, TX.humo, [0.86, 0.78, 0.62], (1 - q) * 0.6); } if (a.team === 'foe' && (a.wind > 0 || a.charging > 0 || apuntaPistola(a))) pon([x, y + 0.12, z], 0.36, 0.36, TX.i_aviso, BLANCO, 1, M.SINNIEBLA, 0.3); if (a.stun > 0 && a.hp > 0) for (let k = 0; k < 3; k++) { const q = t * 0.12 + k * 2.09; pon([x + Math.cos(q) * 0.24, y + 0.02, z + Math.sin(q) * 0.24], 0.16, 0.16, TX.destello, [1, 0.95, 0.5], 1); } }
    for (const h of game.ts.horses || []) { const [x, z] = mundoDe(h), y = escena.alto(x, z) + 1.95; for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.3; pon([x + camara.der[0] * o, y + (k < h.calm ? Math.abs(Math.sin(t * 0.07 + k)) * 0.05 : 0), z + camara.der[2] * o], 0.27, 0.27, TX.i_corazon, k < h.calm ? BLANCO : [0.3, 0.26, 0.32], k < h.calm ? 1 : 0.75, M.SINNIEBLA); } }
    if (step().type === 'flags' && game.ts.at) { const x = game.ts.at.x / T + 0.5, z = game.ts.at.y / T + 0.5; pon([x, escena.alto(x, z) + 1.3, z], 0.6, 2.6, TX.destello, [1, 0.88, 0.45], 0.45 + 0.12 * Math.sin(t * 0.1)); }
    /* Estela del golpe: sigue la punta durante los pasos en que la simulación hace daño */
    const p = game.player; if (p.atk > 0 && p.extended) { const a = anguloDe(p), [x, z] = mundoDe(p), r = (6 + p.weapon.reach) / T + 0.25; pon([x + Math.cos(a) * r, escena.alto(x, z) + (p.mount ? 1.05 : 0.88), z + Math.sin(a) * r], 0.5, 0.5, TX.destello, [1, 1, 0.85], 0.85); }
  }
  lista.sort((a, b) => b[0] - a[0]); for (const [, p, an, al, tex, c, a, modo] of lista) panel3(p, an, al, tex, c, acota(a, 0, 1), modo); for (const f of game.fx) if (f.kind === 'bolt' && claveEscena !== 'portada') dibujarRayo(f); gfx.cerrarLote();
}

/* Costado donde cabe el caballo suelto */
function ladoLibre(h, g) { const [x, z] = mundoDe(h), ux = Math.cos(g), uz = -Math.sin(g), libre = s => !solidAt((x + ux * 0.9 * s) * T, (z + uz * 0.9 * s) * T), lejos = ux * camara.ade[0] + uz * camara.ade[2] >= 0 ? 1 : -1; return libre(lejos) || !libre(-lejos) ? lejos : -lejos; }
/* ---------- Cuadro completo del mundo ---------- */
function dibujarMundo(dt) {
  /* Luz general del cuadro: cambio de hora, alba del tronco y relámpago */
  gfx.hora = [1, 1, 1]; if (paso_hora) { const q = suave(paso_hora.t / 100); gfx.hora = paso_hora.de.map(v => mezcla(v, 1, q)); } if (game.player && claveEscena !== 'portada' && step().type === 'rhythm') { const q = suave((game.ts.t || 0) / game.ts.end * 1.1); gfx.hora = [mezcla(0.5, 1, q), mezcla(0.56, 1, q), mezcla(0.86, 1, q)]; } if (game.flash > 0) gfx.hora = gfx.hora.map(v => v * (1 + game.flash / 16));
  const E = escena; gfx.empezar({ vp: camara.vp, ojo: camara.real, der: camara.der, arr: camara.arr, ade: camara.ade }, E.amb, relojVista / 60);
  const partes = gfx.partes = {}, marca = n => { partes[n] = gfx.tris; }; dibujarCielo(); marca('cielo'); dibujarEscenario(); marca('escenario');
  if (game.state === 'GALERIA') { dibujarGaleria(dt); dibujarAgua(); dibujarEfectos(); return; }
  if (claveEscena === 'portada') { if (game.state === 'VICTORY') elencoFinal(dt); else elencoPortada(dt); dibujarAgua(); dibujarEfectos(); return; }
  dibujarMarcas(); marca('marcas');
  const p = game.player;
  for (const a of game.actors) { if (a !== p && a.gone) continue; dibujarActor(a, dt); }
  for (const n of game.npcs) if (!n.flat) dibujarActor(n, dt);
  if (game.steed) { const g = giroCorcel(); if (!p.mount) { if (ladoCaballo === 0) signoCaballo = ladoLibre(game.steed, g); ladoCaballo = Math.min(1, ladoCaballo + dt / 0.4); } dibujarSuelto(game.steed, 'caballo:overo:pelero', dt, { giro: g, lado: ladoDe(g, ladoCaballo) }); }
  for (const h of game.ts.horses || []) dibujarSuelto(h, 'caballo:' + h.coat + ':libre', dt);
  for (const h of game.hazards) { const [x, z] = mundoDe(h), y = NIVEL_RIO + Math.sin(relojVista * 0.11 + h.y) * 0.05; if (!camara.enCuadro(x, y, z, 0.8)) continue; luzDeFuego(x, z); const n = h.kind === 'wood' ? 'tronco' : h.kind, e = n === 'tronco' ? 0.62 : n === 'rock' ? 1.35 : 1.1; gfx.modelo(modelo(n), new Float32Array(por(enMundo(x, y - (n === 'rock' ? 0.12 : n === 'barrel' ? 0.2 : 0), z, n === 'tronco' ? Math.sin(h.y) * 0.25 : h.y, e), mat(0, 0, 0, n === 'tronco' ? relojVista * 0.06 : n === 'barrel' ? 0.35 : 0, 0, 0)))); }
  if (step().type === 'flags' && game.ts.at) { const x = game.ts.at.x / T + 0.5, z = game.ts.at.y / T + 0.5; if (camara.enCuadro(x, 1, z, 1.4)) { luzDeFuego(x, z); gfx.modelo(modelo('flag'), new Float32Array(enMundo(x, escena.alto(x, z), z, 0.25 + Math.sin(relojVista * 0.05) * 0.2)), { dosCaras: true }); } }
  for (const c of sueltos) { const velo = c.t < 22 ? 1 - c.t / 22 : 0; if (c.tipo === 'caballo') dibujarSuelto(c, c.look, dt, { giro: c.giro, velo }); else dibujarPerro(c, dt, { caida: true, pose: c.pose, velo }); }
  if (invitado) dibujarPersona(invitado, dt); if (perroAldea) dibujarPerro(perroAldea, dt);
  for (const f of game.fx) if (f.kind === 'fall') { if (!GENTE[f.look]) continue; muestrear(CLIPS.caida, (50 - f.t) / 34 * 15, PO); dibujarPersona(f, dt, { pose: Float32Array.from(PO), giro: Math.PI / 2 - Math.atan2(DY[f.dir], DX[f.dir]), dormido: f.t < 30, boca: 2, velo: f.t < 14 ? 1 - f.t / 14 : 0 }); }
  for (const s of game.shots) { const x = s.x / T, z = s.y / T, y = escena.alto(x, z) + 0.85; if (!camara.enCuadro(x, y, z, 0.7)) continue; const n = { arrow: 'flecha', dart: 'dardo', ball: 'bola', bullet: 'bala' }[s.kind]; if (n) gfx.modelo(modelo(n), new Float32Array(por(enMundo(x, y, z, Math.atan2(s.vx, s.vy)), mat(0, 0, 0, s.kind === 'ball' ? relojVista * 0.2 : 0, 0, 0)))); }
  for (const i of game.items) { const [x, z] = mundoDe(i); if (!camara.enCuadro(x, 0.4, z, 0.6)) continue; luzDeFuego(x, z); gfx.modelo(cosaDe(i.kind, x, escena.alto(x, z), z), new Float32Array(enMundo(x, escena.alto(x, z) + 0.1 + Math.sin(relojVista * 0.06 + x) * 0.05, z, relojVista * 0.025 + x, 1.1))); }
  marca('modelos'); dibujarAgua(); dibujarEfectos(); marca('efectos');
}
/* Lluvia y nieve: cuadriláteros alrededor de la cámara, siempre los mismos, que vuelven a empezar arriba */
function dibujarTiempo() {
  gfx.abrirLote(); const [cx, cy, cz] = camara.real, nieva = lugarActual.nieve, D = camara.der, L = 13, n = (nieva ? 46 : 64) >> (exceso > 500 ? 1 : 0), mod = (a, b) => ((a % b) + b) % b;
  for (let k = 0; k < n; k++) { const v = nieva ? 0.02 + hash(k, 4, 9) * 0.012 : 0.24 + hash(k, 4, 9) * 0.06, x = cx + mod(hash(k, 1, 9) * L + (nieva ? Math.sin(relojVista * 0.01 + k) * 0.7 : relojVista * 0.03) - cx, L) - L / 2, z = cz + mod(hash(k, 2, 9) * L - cz, L) - L / 2, y = cy + 4 - mod(hash(k, 3, 9) * 7 + relojVista * v + cy, 7), a = nieva ? 0.045 : 0.011, h = nieva ? 0.045 : 0.36, c = nieva ? [1, 1, 1, 0.9] : [0.75, 0.84, 0.96, 0.42]; if ((x - cx) * camara.ade[0] + (y - cy) * camara.ade[1] + (z - cz) * camara.ade[2] < 1.7) continue;
    for (const [s, q, u, w] of [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, 1, 0, 0]]) gfx.punto(x + D[0] * a * s - (nieva ? 0 : q * 0.05), y + h * q, z + D[2] * a * s, u, w, c[0], c[1], c[2], c[3], nieva ? TX.humo : TX.blanco, 0); }
  gfx.cerrarLote();
}
/* El rayo cae como una cinta quebrada desde la nube */
function dibujarRayo(f) {
  const x = f.x / T, z = f.y / T, D = camara.der; let px = x, py = escena.alto(x, z); for (let k = 0; k < 12; k++) { const nx = x + (hash(k, f.x | 0, 5) - 0.5) * 1.5 * Math.min(1, k / 3 + 0.3), ny = py + 0.95; for (const [w, a, c] of [[0.2, 0.35, [0.7, 0.8, 1]], [0.06, 1, [1, 1, 0.92]]]) for (const [X, Y, s] of [[px, py, -1], [px, py, 1], [nx, ny, 1], [nx, ny, -1]]) gfx.punto(X + D[0] * w * s, Y, z + D[2] * w * s, 0, 0, c[0], c[1], c[2], a * Math.min(1, f.t / 6), TX.blanco, M.SINNIEBLA); px = nx; py = ny; }
}
/* Final: su gente frente al volcán y, sobre la loma, la sombra de un joven a caballo */
const genteFinal = {}; const sombraFinal = { sal: new Float32Array(216), cab: new Float32Array(216) };
function elencoFinal(dt) {
  const quienes = ['nancu', 'tucapel', 'chillican', 'caupolican', 'guacolda', 'colocolo', 'millaray', 'rengo', save.rival || 'orompello'], [ox, , oz] = camara.ojo, l = Math.hypot(14.2 - 8.75, 7.9 - 12.5), d = [(14.2 - 8.75) / l, (7.9 - 12.5) / l], r = [-d[1], d[0]], lista = quienes.map((look, i) => { const q = (i - 4) * 0.57 - 0.24, f = 4.5 + (i % 2) * 0.55; return genteFinal[look] || (genteFinal[look] = { look, wx: 8.75 + d[0] * f + r[0] * q, wz: 12.5 + d[1] * f + r[1] * q, dir: DOWN, visual: true, team: null, weapon: look === 'colocolo' || look === 'guacolda' ? null : WEAPONS.lanza }); });
  gfx.abrirLote(); for (const e of [...lista, perroAldea]) if (e) calco(e.wx, e.wz, 0.36, 0, 0, 0.34, TX.sombra, [0, 0, 0], 0.5); gfx.cerrarLote({ calco: true });
  const pulso = 0.24 + 0.1 * Math.sin(relojVista * 0.02), pos = [8.75 + d[0] * 17 + r[0] * 3.4, 0, 12.5 + d[1] * 17 + r[1] * 3.4], y = 2.75, g = Math.atan2(r[0], r[1]), t = relojVista / 60 * CLAVES * 0.5, tin = [0.2, 0.1, 0.26, 1];
  muestrear(CLIPS_CABALLO.quieto, t, PO2); armarEsqueleto(CABALLO, PO2, enMundo(pos[0], y, pos[2], g, 2.3), sombraFinal.cab); gfx.modelo(mallaLejos(caballoDe('hero')), sombraFinal.cab, { tinte: tin, velo: pulso }); muestrear(CLIPS.reposo, t, PO); porte(PO, 'lanza', 'quieto'); sentar(PO, 0, 0); const arma = armarEsqueleto(PERSONA, PO, enSillaDe(sombraFinal.cab, 2.3), sombraFinal.sal, SEGUNDA.lanza || 0.34), o = modelo('hero'); gfx.modelo(mallaLejos('hero'), sombraFinal.sal, { tinte: tin, velo: pulso, cara: [o.caras.ojos[0], o.caras.boca[0]] }); if (arma) gfx.modelo(modelo('lanza'), arma, { tinte: tin, velo: pulso });
  for (const e of lista) dibujarPersona(e, dt, { giro: Math.atan2(ox - e.wx, oz - e.wz) * 0.8 }); perroAldea.modo = 'sentado'; perroAldea.giro = 0.25; dibujarPerro(perroAldea, dt);
}
function mallaLejos(look) { const o = modelo(look); if (!o.simple) { o.simple = gfx.deMalla(o.malla.simple(look.startsWith('caballo:') ? 0.5 : 0.68)); o.simple.caras = o.caras; } return o.simple; }
/* La silla ya viene en la escala del caballo */
const enSillaDe = (sal, e) => por(sal.subarray(HC.PEC * 12, HC.PEC * 12 + 12), enMundo(0, SILLA[1] - 0.66, SILLA[2], 0, 1));
/* Lautaro y Trewa miran el volcán junto a la aldea, al amanecer */
const actorPortada = { look: 'hero', wx: 10.35, wz: 9.6, dir: UP, visual: true, team: null, weapon: WEAPONS.lanza };
function elencoPortada(dt) {
  gfx.abrirLote(); for (const [x, z, r] of [[actorPortada.wx, actorPortada.wz, 0.38], [perroAldea.wx, perroAldea.wz, 0.32]]) calco(x, z, r, 0, 0, r, TX.sombra, [0, 0, 0], 0.5); gfx.cerrarLote({ calco: true });
  dibujarPersona(actorPortada, dt, { giro: 0.5 }); perroAldea.modo = relojVista % 600 < 70 ? 'ladrido' : 'sentado'; perroAldea.giro = 0.25; dibujarPerro(perroAldea, dt);
}

/* ---------- Modelos listos antes de que hagan falta ----------
   En la tarjeta de etapa, los textos y los menús se arma una malla por paso, para que ninguna batalla se trabe al empezar */
const espera = { de: '', cola: [] };
function adelantarModelos() {
  const s = game.state, clave = game.chapter + (game.arena ? 'a' + arenaActual.corto : ''); if (s === 'PLAYING' && !game.fade || s === 'GALERIA' || s === 'OPCIONES') return;
  if (espera.de !== clave) { espera.de = clave; const txt = JSON.stringify(chapter()), l = new Set(['hero', ...save.active.filter(k => GENTE[k] || BESTIAS[k]), 'soldado', 'arcabucero', 'capitan', 'caballo:cafe:silla', 'guerrero', ...[...Object.keys(GENTE), ...Object.keys(BESTIAS)].filter(k => txt.includes('"' + k + '"'))]); if (/gomez|negro/.test(txt)) l.add('caballo:negro:silla'); espera.cola = [...l].flatMap(k => [[k, ''], [k, 'simple'], [k, 'mini'], [k, 'nano']]); }
  while (espera.cola.length) { const [k, q] = espera.cola.shift(); if (!modelos[k]) { modelo(k); if (q) espera.cola.unshift([k, q]); return; } const o = modelos[k]; if (!q || o[q]) continue; armarNivel(o, k, q); return; }
}
function armarNivel(o, look, q) { const c = look.startsWith('caballo:'), [p, r] = q === 'simple' ? [c ? 0.5 : 0.68, 0.52] : q === 'mini' ? [c ? 0.38 : 0.44, 0.85] : [c ? 0.3 : 0.38, 9]; o[q] = gfx.deMalla(o.malla.simple(p, r)); o[q].caras = o.caras; return o[q]; }

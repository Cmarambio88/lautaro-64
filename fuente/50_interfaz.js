/* ==================== Interfaz propia, dibujada con los mismos planos del motor (320x240) ==================== */
const GREDA = '#c8643c', TRIGO = '#f8d878', HUESO = '#fff4dc', CENIZA = '#b8a8b0', MUSGO = '#90d070', CIELO = '#98d0f0';
/* Rectángulo con textura en píxeles de pantalla */
function ui(x, y, w, h, tex, c = HUESO, a = 1, u0 = 0, v0 = 0, u1 = 1, v1 = 1) { const k = col(c); gfx.punto(x, y, 0, u0, v0, k[0], k[1], k[2], a, tex, 32); gfx.punto(x + w, y, 0, u1, v0, k[0], k[1], k[2], a, tex, 32); gfx.punto(x + w, y + h, 0, u1, v1, k[0], k[1], k[2], a, tex, 32); gfx.punto(x, y + h, 0, u0, v1, k[0], k[1], k[2], a, tex, 32); }
const lleno = (x, y, w, h, c, a = 1) => ui(x, y, w, h, TX.blanco, c, a);
function degrade(x, y, w, h, c0, a0, c1, a1) { const p = col(c0), q = col(c1); for (const [X, Y, k, a] of [[x, y, p, a0], [x + w, y, p, a0], [x + w, y + h, q, a1], [x, y + h, q, a1]]) gfx.punto(X, Y, 0, 0, 0, k[0], k[1], k[2], a, TX.blanco, 32); }
/* Icono girado alrededor de su centro */
function giro2(x, y, r, ang, tex, c = HUESO, a = 1) { const k = col(c), s = Math.sin(ang) * r, q = Math.cos(ang) * r; for (const [i, j, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) gfx.punto(x + i * q - j * s, y + i * s + j * q, 0, u, v, k[0], k[1], k[2], a, tex, 32); }
const anchoTexto = (s, e = 1) => { let n = 0; for (const ch of s) n += ch === ' ' ? 3.6 : (FUENTE[ch] ? FUENTE[ch].an + 0.9 : 5); return n * e; };
/* al: 0 izquierda, 0.5 centrado, 1 derecha */
function texto(s, x, y, { c = HUESO, e = 1, al = 0, a = 1, sombra = '#180c14' } = {}) {
  s = String(s); x -= anchoTexto(s, e) * al; const quads = [];
  for (const ch of s) { const f = FUENTE[ch]; if (f) quads.push([x, f]); x += (ch === ' ' ? 3.6 : f ? f.an + 0.9 : 5) * e; }
  const pone = (dx, dy, cc, al2) => { for (const [px, f] of quads) { const w = f.an + 2.2; ui(px + dx, y + dy, w * e, 16 * e, f.hoja, cc, al2, f.u / 64, f.v / 64, (f.u + w) / 64, (f.v + 16) / 64); } };
  if (sombra) pone(0.9 * e, 1 * e, sombra, a); pone(0, 0, c, a);
}
function parrafo(s, x, y, n, op = {}) { const l = wrap(s, n); l.forEach((r, i) => texto(r, x, y + i * 12, op)); return y + l.length * 12 + 4; }
/* Marco de greda en nueve partes */
function panel(x, y, w, h, a = 0.92, c = '#ffffff') { const b = 8, X = [x, x + b, x + w - b, x + w], Y = [y, y + b, y + h - b, y + h], U = [0, 0.25, 0.75, 1]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ui(X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], TX.panel, c, a, U[i], U[j], U[i + 1], U[j + 1]); }
const barra2 = (x, y, w, h, f, c) => { lleno(x - 1, y - 1, w + 2, h + 2, '#180c14'); lleno(x, y, w, h, '#50404c'); const l = w * acota(f, 0, 1); lleno(x, y, l, h, c); lleno(x, y, l, h * 0.35, '#ffffff', 0.35); };
const cursor = (x, y) => giro2(x + Math.sin(relojUI * 0.12) * 1.2, y + 7, 6, Math.PI / 2, TX.i_flecha, '#f08048');
const guarda = (x, y, w, c = '#ffffff') => ui(x, y, w, 6, TX.guardaRoja, c, 1, 0, 0, w / 32, 0.75);
let relojUI = 0, bandas = 0, vidaVista = -1, dispositivo = 'teclado';
const TECLA = { teclado: { attack: 'Z', ok: 'X', horn: 'C', menu: 'M', fija: 'Shift' }, mando: { attack: 'X', ok: 'A', horn: 'Y', menu: 'Start', fija: 'LT' }, tactil: { attack: '', ok: '', horn: '', menu: '', fija: '' } };

/* Palabra del botón de acción según lo que Lautaro tiene delante */
function contexto() {
  if (!game.player || game.state !== 'PLAYING') return game.state === 'DIALOG' ? 'Seguir' : '';
  const o = interactTarget(); if (!o) return game.player.mount && !game.scroll && !cur('mounted') ? 'Bajar' : '';
  if (o === game.steed) return 'Montar'; if ('calm' in o) return 'Calmar'; if (o.flat) return 'Mirar'; return 'Hablar';
}
function botonUI(x, y, r, tinte, icono, tecla, letra, apagado = 0) {
  ui(x - r, y - r, r * 2, r * 2, TX.boton, tinte); if (icono !== null) ui(x - r * 0.72, y - r * 0.72, r * 1.44, r * 1.44, icono);
  if (letra) texto(letra, x, y - 8, { al: 0.5 }); if (apagado > 0) { const n = 10, k = col('#180c14'); for (let i = 0; i < n * apagado; i++) { const a0 = i / n * 6.283 - 1.571, a1 = Math.min(i + 1, n * apagado) / n * 6.283 - 1.571; for (const [q, w] of [[a0, 0], [a0, r], [a1, r], [a1, 0]]) gfx.punto(x + Math.cos(q) * w, y + Math.sin(q) * w, 0, 0, 0, k[0], k[1], k[2], 0.62, TX.blanco, 32); } }
  if (tecla) texto(tecla, x + r * 0.95, y + r - 9, { al: 0.5, c: TRIGO });
}
/* Mapa chico: una textura de un punto por casilla */
let mapaDe = '', mapaTam = [1, 1];
function pintarMapa() {
  if (mapaDe === claveEscena) return; mapaDe = claveEscena; const m = game.map, w = m[0].length, h = m.length, C = { d: '#d0ac78', T: '#386c3c', A: '#2c5c44', o: '#a8a4a0', b: '#5c9048', '~': '#4c94c8', '#': '#e8dcc4', P: '#9c6c44', R: '#e8b860', F: '#e87838', f: '#f85828', Y: '#c87850', w: '#e8d070', X: '#584850', M: '#94704c', V: '#285c98', N: '#805030', '=': '#b88450', m: '#4c6c44', C: '#d87850', O: '#a0d0e8', G: '#a06030', h: '#e0b850', B: '#885830' }, base = { stone: '#c0b8a8', dirt: '#ccac78', ash: '#a09088', winter: '#d0dccc', hill: '#a0b464' }[cur('ground')] || '#7cac5c', tw = 32, th = h > 32 || w > 32 ? 64 : 32;
  const paso = Math.max(1, w / tw, h / th); mapaTam = [w / paso, h / paso, paso];
  formula('mapa', tw, th, '16', (x, y) => { const c = (m[Math.floor(y * paso)] || [])[Math.floor(x * paso)]; if (c === undefined) return [0, 0, 0, 0]; const k = col(C[c] || base); return k.map(v => v * 255); }, { rx: FIJ, ry: FIJ });
}
function minimapa() {
  pintarMapa(); const [w, h, paso] = mapaTam, th = gfx.porNombre.mapa.h, e = Math.min(2.5, 62 / w, 46 / h), an = w * e, al = h * e, x = 312 - an, y = 232 - al, t = gfx.porNombre.mapa, pone = (o, r, c) => { const [a, b] = mundoDe(o); lleno(x + a / paso * e - r, y + b / paso * e - r, r * 2, r * 2, c); };
  lleno(x - 3, y - 3, an + 6, al + 6, '#180c14', 0.85); lleno(x - 2, y - 2, an + 4, al + 4, '#e0bc78'); ui(x, y, an, al, TX.mapa, '#ffffff', 1, 0, 0, w / t.w, h / th);
  for (const h of [...(game.ts.horses || []), ...(game.steed ? [game.steed] : [])]) pone(h, 1.8, '#e8a860'); for (const n of game.npcs) if (!n.flat) pone(n, game.ts.left && game.ts.left.has && game.ts.left.has(n.id) && relojUI % 40 < 26 ? 2.4 : 1.4, game.ts.left && game.ts.left.has && game.ts.left.has(n.id) ? '#fff070' : '#ffffff');
  for (const i of game.items) if (i.goal && relojUI % 40 < 30) pone(i, 1.9, '#fff070'); for (const a of game.actors) if (a !== game.player && a.hp > 0) pone(a, 1.6, a.team === 'foe' ? '#f83828' : '#70c8f8');
  /* La flecha indica hacia dónde mira la cámara; el punto es Lautaro */
  const [px, pz] = mundoDe(game.player), X = x + px / paso * e, Y = y + pz / paso * e; giro2(X + Math.sin(camara.yaw) * 5, Y - Math.cos(camara.yaw) * 5, 4.5, camara.yaw, TX.i_flecha, '#ffffff'); lleno(X - 1.8, Y - 1.8, 3.6, 3.6, '#180c14'); lleno(X - 1.2, Y - 1.2, 2.4, 2.4, '#f04030');
  texto('N', x + an / 2, y - 14, { al: 0.5, c: TRIGO });
}
/* Lo que falta para cumplir el objetivo */
function avance() { const t = step(), s = game.ts; if (t.type === 'collect') { const n = t.items.length, f = game.items.filter(i => i.goal).length; return n - f + '/' + n; } if (t.type === 'waves') return 'Oleada ' + (s.n + 1) + '/' + t.list.length + (t.maxEscape ? '   Escaparon ' + game.escaped + ' de ' + t.maxEscape : ''); if (t.type === 'flags') return (t.word || 'Estandarte') + ' ' + s.n + '/' + t.n; if (t.type === 'tame') return s.horses.filter(h => h.calm >= 3).length + '/' + s.horses.length; if (t.type === 'escort') return Math.floor(acota((s.cart.x / T - t.from[0]) / (t.to - t.from[0]), 0, 1) * 100) + '% del camino'; if (t.type === 'talk' && Object.keys(t.say).length > 1) return Object.keys(t.say).length - s.left.size + '/' + Object.keys(t.say).length; return ''; }
function hud() {
  const p = game.player, tec = TECLA[dispositivo], o = fijado(); vidaVista = vidaVista < 0 ? p.hp : vidaVista + (p.hp - vidaVista) * 0.12;
  bandas += ((o && game.state === 'PLAYING' ? 1 : 0) - bandas) * 0.16; if (bandas > 0.02) { lleno(0, 0, 320, 17 * bandas, '#000000'); lleno(0, 240 - 17 * bandas, 320, 17 * bandas, '#000000'); }
  /* Vida: vasija con el nivel y barra tejida */
  const f = p.hp / p.max, c = f > 0.5 ? '#68c848' : f > 0.25 ? '#f0b030' : relojUI % 30 < 15 ? '#f04830' : '#ff9070';
  barra2(34, 12, 78, 8, vidaVista / p.max, '#fff0c0'); lleno(34, 12, 78 * acota(Math.min(p.hp, vidaVista) / p.max, 0, 1), 8, c); lleno(34, 12, 78 * acota(f, 0, 1), 2.6, '#ffffff', 0.35); for (let k = 1; k < 6; k++) lleno(34 + 13 * k, 12, 1, 8, '#180c14', 0.35);
  barra2(34, 23, 52, 2.4, save.xp / needXp(), '#78c8f0'); ui(8, 6, 26, 26, TX.boton, '#b85838'); texto(save.lvl, 21, 11, { al: 0.5 }); texto(p.hp + '/' + p.max, 116, 8, { c: HUESO });
  game.actors.filter(a => a.mate).forEach((a, i) => { const cae = a.hp <= 0; texto(MATES[a.mate].name, 12, 32 + i * 13, { c: cae ? '#f0a070' : CIELO }); barra2(74, 39 + i * 13, 30, 3, cae ? a.down / 540 : a.hp / a.max, cae ? '#f0a030' : a.hp / a.max < 0.28 ? '#f05838' : '#70c8f0'); if (cae) texto('caído', 109, 32 + i * 13, { c: '#f0a070' }); });
  /* Jefe: nombre y barra ancha. Estandarte o columna que se cuida */
  const jefe = game.actors.find(a => a.boss && a.hp > 0); if (jefe && game.state === 'PLAYING') { const s = estadoDe(jefe); s.vidaVista = mezcla(s.vidaVista ?? jefe.hp, jefe.hp, 0.1); texto(jefe.name || 'Rival', 180, 38, { al: 0.5, c: '#ffd0a0' }); barra2(109, 54, 142, 6, s.vidaVista / jefe.max, '#fff0c0'); const l = 142 * jefe.hp / jefe.max; lleno(109, 54, l, 6, '#d83830'); lleno(109, 54, l, 2, '#ffffff', 0.35); for (let k = 1; k < 4; k++) lleno(109 + 35.5 * k, 54, 1, 6, '#180c14', 0.5); }
  if (game.state === 'PLAYING') for (const a of game.actors) if (a.flag || a.convoy) { texto(a.flag ? 'Estandarte' : 'Columna', 160, 38, { al: 0.5, c: TRIGO }); barra2(115, 54, 90, 5, a.hp / a.max, a.hp / a.max > 0.35 ? '#78c858' : '#f05838'); }
  /* Objetivo */
  if (step().text && game.state === 'PLAYING') { const s = step().text, v = avance(), y = 214 + (bandas > 0.5 ? -16 : 0); texto(s, 12, y - (v ? 12 : 0), { c: TRIGO }); if (v) texto(v, 12, y, { c: HUESO }); }
  /* Tiempo que falta: tormenta, río o estandarte */
  if (game.state === 'PLAYING') { const s = game.ts; if ('done' in s) { texto(step().type === 'ride' ? 'Orilla' : 'Tormenta', 165, 38, { al: 0.5, c: TRIGO }); barra2(112, 54, 106, 5, s.done, '#f0c848'); } else if (step().type === 'flags' && s.at) barra2(110, 44, 100, 5, s.left / s.full, s.left / s.full > 0.3 ? '#f0c848' : '#f05838'); }
  /* Botones */
  const ctx2 = contexto(); if (dispositivo !== 'tactil') { if (p.weapon) botonUI(296, 24, 15, '#e07048', TX['i_' + (ARMA_DE(p.weapon) || 'puno')] ?? TX.i_puno, tec.attack, ''); if (cur('horn')) botonUI(258, 24, 13, '#e0b050', TX.i_cuerno, tec.horn, '', game.hornWait / (1100 * D().pace)); }
  if (ctx2 && game.state === 'PLAYING' && dispositivo !== 'tactil') { const yb = p.weapon ? 55 : 24; botonUI(296, yb, 11, '#68a0b8', null, '', tec.ok); texto(ctx2, 280, yb - 8, { al: 1, c: HUESO }); }
  if (dispositivo !== 'tactil' && game.state === 'PLAYING' && p.weapon && !o && candidatos().length) texto(tec.fija + ': fijar', 312, 70, { al: 1, c: CENIZA });
  if (step().type === 'tame' && game.state === 'PLAYING') { const h = game.ts.horses, n = h.filter(o => o.calm >= 3).length; for (let i = 0; i < h.length; i++) ui(138 + i * 16, 34, 15, 15, TX.i_corazon, i < n ? '#ffffff' : '#584858'); }
  if (game.state === 'PLAYING') { if (!game.scroll) minimapa(); avisosBorde(); numeros(); }
  if (p.hidden && game.state === 'PLAYING') texto('Oculto', 160, 196, { al: 0.5, c: MUSGO });
  if (game.toast && game.state === 'PLAYING' && !game.alert) { const w = anchoTexto(game.toast.msg) + 26, a = Math.min(1, game.toast.t / 20), y = (game.actors.some(a => (a.boss && a.hp > 0) || a.flag || a.convoy) || 'done' in game.ts ? 68 : game.actors.filter(a => a.mate).length > 1 ? 74 : 52) + (1 - Math.min(1, (230 - game.toast.t) / 10)) * -10; panel(160 - w / 2, y, w, 22, a * 0.92); texto(game.toast.msg, 160, y + 3, { al: 0.5, a }); }
  if (game.alert > 0) { lleno(0, 0, 320, 240, '#c02010', 0.18); texto('¡Te vieron!', 160, 84, { al: 0.5, e: 2, c: '#ffd0a0' }); }
}
/* Enemigos fuera de cámara que están por atacar: aviso en el borde y sonido */
const avisados = new WeakSet();
function fueraDeVista(a) { const [x, z] = mundoDe(a), q = camara.proyecta([x, escena.alto(x, z) + 0.8, z]); return q.w < 0.1 || q.x < 4 || q.x > 316 || q.y < 4 || q.y > 236; }
const amenazas = () => game.actors.filter(a => a.team === 'foe' && a.hp > 0 && (a.wind > 0 || a.charging > 0 || a.mode === 'charge' || (a.ai === 'cannon' && relojCanon(a).falta < 50) || apuntaPistola(a)) && dist(a, game.player) < 170 && fueraDeVista(a));
function avisosBorde() {
  for (const a of amenazas()) { const [x, z] = mundoDe(a), [px, pz] = mundoDe(game.player), g = vuelta(Math.atan2(z - pz, x - px) + Math.PI / 2 - camara.rumbo), s = Math.sin(g), c = -Math.cos(g), k = Math.min(140 / Math.max(0.01, Math.abs(s)), 92 / Math.max(0.01, Math.abs(c))), X = 160 + s * k, Y = 120 + c * k, r = 10 + Math.sin(relojUI * 0.4) * 1.5; giro2(X, Y, r, 0, TX.i_aviso); giro2(X + s * 13, Y + c * 13, 6, g, TX.i_flecha, '#ff7048'); }
}
/* Se llama una vez por paso, para que el sonido no dependa de los cuadros dibujados */
function sonarAvisos() { if (game.state !== 'PLAYING' || !escena || !camara.vp) return; for (const a of game.actors) if (!(a.wind > 0 || a.charging > 0 || a.mode === 'charge' || (a.ai === 'cannon' && relojCanon(a).falta < 50) || apuntaPistola(a))) avisados.delete(a); for (const a of amenazas()) if (!avisados.has(a)) { avisados.add(a); tone(880, 620, 0.09, 0.28); tone(620, 880, 0.09, 0.24, 0.1); } }
function numeros() { for (const f of game.fx) if (f.kind === 'num') { const [x, z] = mundoDe(f), q = camara.proyecta([x, escena.alto(x, z) + 1.6 + (34 - f.t) * 0.016, z]); if (q.w > 0.2) texto(f.val, q.x, q.y - 8, { al: 0.5, c: f.color === '#f8f8f8' ? '#ffffff' : f.color, e: f.t > 28 ? 1.35 : 1.1, a: Math.min(1, f.t / 8) }); } }

/* Prueba del tronco: las flechas llegan a la marca al compás */
function ritmoUI() {
  const s = game.ts, f = acota(s.t / s.end, 0, 1), bajo = s.energy < 3; panel(12, 164, 296, 68, 0.9); texto('Fuerza', 26, 171, { c: HUESO }); barra2(68, 176, 92, 6, s.energy / 8, bajo ? '#f04830' : '#68c848'); texto('Alba ' + Math.floor(f * 100) + '%', 292, 171, { al: 1, c: TRIGO });
  lleno(24, 194, 272, 28, '#2c1c28', 0.9); guarda(24, 190, 272); const c = s.mark ? s.mark.ok ? '#70d860' : '#f05040' : '#98d0f0'; lleno(40, 193, 30, 30, c, 0.95); lleno(43, 196, 24, 24, '#180c14');
  for (const n of s.notes) { const x = 55 + (n.at - s.t) * 1.9; if (n.done || x < 32 || x > 288) continue; const cerca = Math.abs(n.at - s.t) <= s.slack; giro2(x, 208, 10, [Math.PI, 0, -Math.PI / 2, Math.PI / 2][n.dir], TX.i_flecha, cerca ? '#fff070' : ['#f08048', '#78c8f0', '#90d070', '#f0a8c8'][n.dir]); }
  texto('Pulsa la dirección cuando la flecha llegue a la marca', 160, 8, { al: 0.5, c: HUESO }); if (s.mark) texto(s.mark.ok ? '¡Firme!' : 'Tropieza', 160, 144, { al: 0.5, c, e: 1.2 });
}
function finalUI() {
  const f = game.frame, k = suave((f - 60) / 60); degrade(0, 0, 320, 90, '#1c1030', 0.6 * k, '#1c1030', 0); if (k <= 0) return; tituloGrande(160, 4, 0.62); texto('Basado en la obra de Fernando Alegría', 160, 48, { al: 0.5, c: TRIGO, a: k }); guarda(100, 66, 120); if (f > 200) texto((TECLA[dispositivo].ok || 'Acción') + ': volver a la portada', 160, 222, { al: 0.5, c: HUESO, a: suave((f - 200) / 40) });
}
function dialogoUI() {
  const d = game.dialog, pag = d.pages[d.page], total = pag.lines.join('').length; let q = d.shown;
  if (hablante(pag)) { lleno(0, 0, 320, 14, '#000000'); }
  panel(26, 170, 268, 60, 0.93); guarda(38, 174, 244, '#e8d8d0');
  if (pag.who) { const w = anchoTexto(pag.who) + 20; panel(34, 153, w, 20, 1, '#ffd8b0'); texto(pag.who, 44, 155, { c: TRIGO }); }
  pag.lines.forEach((l, i) => { texto(l.slice(0, Math.max(0, q)), 42, 182 + i * 14, { c: pag.who ? HUESO : '#f0e0c0' }); q -= l.length; });
  if (d.shown >= total && !pag.opts) giro2(280, 219 + Math.sin(relojUI * 0.14) * 1.6, 6, Math.PI, TX.i_flecha, '#f0a050');
  if (pag.opts && d.shown >= total) { const w = Math.max(...pag.opts.map(o => anchoTexto(o[0]))) + 40, h = pag.opts.length * 16 + 14, x = 290 - w, y = 164 - h; panel(x, y, w, h, 0.96); pag.opts.forEach((o, i) => { zona(x, y + 5 + i * 16, w, 16, i === d.pick, () => { d.pick = i; }, true); texto(o[0], x + 24, y + 6 + i * 16, { c: i === d.pick ? TRIGO : HUESO }); if (i === d.pick) cursor(x + 13, y + 7 + i * 16); }); }
}
/* Zonas que se pueden tocar o pulsar con el mouse: [x, y, ancho, alto, elegida, qué hace]. Se rehacen en cada cuadro */
let zonas = [];
const zona = (x, y, w, h, elegida, pone, directo = false) => zonas.push([x, y, w, h, elegida, pone, directo]);
/* Recibe un punto de la ventana. Si cae en una opción la marca, y si ya estaba marcada (o es directa) la activa */
function tocarMenu(cx, cy) {
  const r = gfx.lienzo.getBoundingClientRect(), e = Math.min(r.width / 320, r.height / 240), x = (cx - r.left - (r.width - 320 * e) / 2) / e, y = (cy - r.top - (r.height - 240 * e) / 2) / e, s = game.state;
  for (const [X, Y, w, h, elegida, pone, directo] of zonas) if (x >= X && x < X + w && y >= Y && y < Y + h) { if (!elegida) sfx.talk(); pone(); if (elegida || directo) input.pressed.add('ok'); return true; }
  if (!zonas.length && (s === 'DIALOG' || s === 'CARD' || s === 'GAMEOVER' || s === 'MUESTRA' || s === 'VICTORY' || s === 'OPCIONES')) { input.pressed.add('ok'); return true; } return false;
}
const listaUI = (items, x, y, alto, sel, op = () => ({}), pone = null, directo = false) => items.forEach((m, i) => { if (pone) zona(x - 20, y + i * alto, 130, alto, i === sel, () => pone(i), directo); texto(m, x, y + i * alto, { c: i === sel ? TRIGO : HUESO, ...op(i) }); if (i === sel) cursor(x - 12, y + 1 + i * alto); });
function tituloGrande(cx, y, e) { const s = 'LAUTARO', an = [...s].map(ch => FUENTE[ch].an * e * 5.1 + e * 6), w = an.reduce((a, b) => a + b, 0); let x = cx - w / 2; [...s].forEach((ch, i) => { const g = 64 * e; ui(x + an[i] / 2 - g / 2, y + Math.sin(relojUI * 0.02 + i * 0.6) * 0.8, g, g, TX['T_' + ch], '#ffffff'); x += an[i]; }); }
function portadaUI() {
  degrade(0, 0, 320, 110, '#1c1030', 0.5, '#1c1030', 0); degrade(0, 150, 320, 90, '#1c1030', 0, '#1c1030', 0.72);
  tituloGrande(160, 8, 0.86); texto('Joven Libertador de Arauco', 160, 62, { al: 0.5, c: HUESO }); guarda(90, 80, 140);
  texto('Basado en el libro de Fernando Alegría', 160, 219, { al: 0.5, c: TRIGO });
  if (game.state === 'TITLE') { const it = MENU(), h = it.length * 14 + 14; panel(178, 212 - h, 134, h, 0.82); listaUI(it, 202, 217 - h, 14, game.menu, undefined, i => { game.menu = i; }, true); }
}
function dificultadUI() {
  lleno(0, 0, 320, 240, '#180c20', 0.55); texto('Elige la dificultad', 160, 10, { al: 0.5, e: 1.3, c: TRIGO }); const C = ['#68c878', '#68b0e0', '#e8c048', '#f09040', '#e04838'];
  panel(14, 38, 138, 104); LEVELS.forEach((l, i) => { zona(20, 45 + i * 17, 130, 17, i === game.pick, () => { game.pick = i; }); lleno(42, 49 + i * 17, 9, 9, C[i]); texto(l.name, 58, 46 + i * 17, { c: i === game.pick ? TRIGO : HUESO }); if (i === game.pick) cursor(31, 46 + i * 17); });
  const l = LEVELS[game.pick]; panel(160, 38, 146, 104); [['Vida rival', l.hp / 1.5], ['Daño', l.dmg / 1.75], ['Rapidez', 0.7 / l.pace], ['Vista', l.see / 1.3]].forEach(([n, f], i) => { texto(n, 172, 46 + i * 17); barra2(236, 51 + i * 17, 56, 6, f, C[game.pick]); }); texto('Muday', 172, 114); for (let i = 0; i < l.muday; i++) ui(214 + i * 16, 112, 17, 17, TX.i_muday);
  panel(14, 150, 292, 62); l.note.forEach((n, i) => texto(n, 30, 160 + i * 14)); texto(`${TECLA[dispositivo].ok || 'Acción'}: empezar    ${TECLA[dispositivo].menu || 'Menú'}: volver`, 30, 190, { c: TRIGO });
}
function etapasUI() {
  lleno(0, 0, 320, 240, '#180c20', 0.62); texto('Etapas', 160, 6, { al: 0.5, e: 1.3, c: TRIGO });
  for (let i = 0; i < 20; i++) { const x = 20 + i % 5 * 57, y = 32 + Math.floor(i / 5) * 32, on = i === game.cursor, ab = i < muestra.etapas; zona(x, y, 54, 30, on, () => { game.cursor = i; }); panel(x, y, 52, 28, 0.95, on ? '#ffd890' : ab ? '#ffffff' : '#80788c'); texto(i + 1, x + 26, y + 6, { al: 0.5, c: ab ? on ? TRIGO : HUESO : '#807888' }); }
  const ab = game.cursor < muestra.etapas; panel(20, 166, 280, 58); texto((game.cursor + 1) + '. ' + STORY[game.cursor].title, 34, 174, { c: ab ? TRIGO : CENIZA }); texto(STORY[game.cursor].when, 34, 190); texto(`${TECLA[dispositivo].ok || 'Acción'}: jugar    ${TECLA[dispositivo].menu || 'Menú'}: volver`, 34, 205, { c: CENIZA });
}
function tarjetaUI() {
  const c = chapter(), k = suave(game.card / 30); lleno(0, 0, 320, 240, '#140c1c', 0.93); for (let x = 0; x < 320; x += 16) { ui(x, 0, 16, 16, TX.trama, '#ffffff', k); ui(x, 224, 16, 16, TX.trama, '#ffffff', k); }
  if (!game.arena) { texto(BLOCKS[Math.floor(game.chapter / 5)], 160, 62, { al: 0.5, c: CENIZA, a: k }); texto('Etapa ' + (game.chapter + 1), 160, 82, { al: 0.5, c: GREDA, a: k }); }
  texto(c.title, 160, 104, { al: 0.5, e: 1.7, c: TRIGO, a: k }); lleno(160 - 90 * k, 136, 180 * k, 1.4, GREDA); if (c.when) texto(c.when, 160, 144, { al: 0.5, a: k }); texto(LEVELS[save.diff].name, 160, 192, { al: 0.5, c: CENIZA, a: k });
}
function pausaUI() {
  lleno(0, 0, 320, 240, '#180c20', 0.6); const m = game.pause, p = game.player, all = team(), on = activeMates(), T2 = TECLA[dispositivo], ok = T2.ok || 'Acción'; panel(12, 14, 104, 212); listaUI(PAUSE, 40, 26, 18, m.row, undefined, i => { m.row = i; if (m.sub >= 0) { m.sub = -1; spawnMates(); } }); zona(124, 16, 182, 24, true, () => {}); texto('Nivel ' + save.lvl, 28, 182, { c: CIELO }); texto('Vida ' + p.hp + '/' + p.max, 28, 198);
  panel(122, 14, 186, 212); const X = 136, t = (s, y, c = HUESO) => texto(s, X, y, { c }), b = (s, y, c = HUESO) => parrafo(s, X, y, 27, { c }), pick = PAUSE[m.row];
  if (pick === 'Diario') { let y = b((game.arena ? '' : (game.chapter + 1) + '. ') + chapter().title, 24, TRIGO); t('Objetivo', y, CIELO); y = b(step().text || 'Aguanta el ritmo', y + 13); t('Recuerdo', y, CIELO); y = b(chapter().memo, y + 13); if (cur('horn')) t((T2.horn || 'Cuerno') + ': tocar el cuerno', 200, GREDA); }
  else if (pick === 'Grupo') { t('Compañeros (máx. 3)', 24, TRIGO); if (!all.length) b('Todavía caminas solo. Habla con la gente: alguien querrá acompañarte.', 44); else if (cur('solo')) b('En este momento tu grupo no puede ir contigo.', 44); else { all.forEach((id, i) => { if (m.sub >= 0) zona(X - 6, 44 + i * 16, 170, 16, false, () => { m.sub = i; }, true); texto(MATES[id].name, X + 14, 44 + i * 16, { c: on.includes(id) ? MUSGO : CENIZA }); if (on.includes(id)) texto('activo', 292, 44 + i * 16, { al: 1, c: MUSGO }); if (m.sub === i) cursor(X + 4, 45 + i * 16); }); b(m.sub >= 0 ? MATES[all[m.sub]].skill : ok + ': cambiar el grupo', 190, GREDA); } }
  else if (pick === 'Bolsa') { t('Bolsa', 24, TRIGO); ui(X, 42, 32, 32, TX.i_muday); t('Muday x' + save.muday, 50); texto('Muday x' + save.muday, X + 40, 50, { sombra: null, a: 0 }); b('Bebida de trigo. Devuelve la mitad de la vida.', 84); t(ok + ': beber', 200, GREDA); }
  else if (pick === 'Nivel') { t('Dificultad', 24, TRIGO); t(save.diff + ' ' + LEVELS[save.diff].name, 42, CIELO); let y = 60; for (const n of LEVELS[save.diff].note) y = b(n, y); b(ok + ': cambiar. Rige para los próximos enemigos.', 186, GREDA); }
  else if (pick === 'Opciones') { t('Opciones', 24, TRIGO); let y = 44; for (const [n, v] of OPCIONES.slice(0, -2)) { t(n, y); texto(v(), 294, y, { al: 1, c: CIELO }); y += 15; } t(ok + ': cambiar', 200, GREDA); }
  else if (pick === 'Sonido') { t('Sonido', 24, TRIGO); t(audio.muted ? 'Apagado' : 'Encendido', 42, CIELO); t(ok + ': cambiar', 200, GREDA); }
  else if (pick === 'Etapas') { t('Etapas', 24, TRIGO); b('Vuelve a cualquier etapa que ya conozcas.', 44); }
  else { t('Portada', 24, TRIGO); b('Deja la partida y vuelve a la portada. La etapa se retoma desde su comienzo.', 44); }
}
/* Qué hace cada botón en el aparato que se está usando */
const CONTROLES = {
  teclado: ['Teclado y mouse', ['Moverse', 'WASD o flechas'], ['Girar la vista', 'Mouse'], ['Fijar o centrar', 'Shift o botón derecho'], ['Atacar', 'Z, Espacio o clic'], ['Hablar, montar', 'X o Enter'], ['Cuerno', 'C'], ['Menú', 'M o Esc'], ['Silencio', 'N']],
  mando: ['Mando', ['Moverse', 'Palanca izquierda'], ['Girar la vista', 'Palanca derecha'], ['Fijar o centrar', 'LT o LB'], ['Atacar', 'X'], ['Hablar, montar', 'A'], ['Cuerno', 'Y'], ['Menú', 'Start'], ['Silencio', 'Select']],
  tactil: ['Pantalla táctil', ['Moverse', 'Dedo a la izquierda'], ['Girar la vista', 'Arrastrar a la derecha'], ['Fijar o centrar', 'Botón Fijar'], ['Atacar', 'Botón Atacar'], ['Hablar, montar', 'Botón celeste'], ['Cuerno', 'Botón Cuerno'], ['Menú', 'Botón Menú']]
};
function controlesUI() {
  const [titulo, ...filas] = CONTROLES[dispositivo]; lleno(0, 0, 320, 240, '#180c20', 0.6); panel(16, 14, 288, 212); texto('Controles', 160, 20, { al: 0.5, e: 1.3, c: TRIGO }); texto(titulo, 160, 42, { al: 0.5, c: CENIZA });
  filas.forEach(([q, c], i) => { texto(q, 32, 60 + i * 16); texto(c, 288, 60 + i * 16, { al: 1, c: CIELO }); }); texto((TECLA[dispositivo].ok || 'Acción') + ': volver', 160, 204, { al: 0.5, c: GREDA });
}
function opcionesUI() { if (game.controles) return controlesUI(); const n = OPCIONES.length, a = 16, y = Math.round(120 - n * a / 2) + 10; lleno(0, 0, 320, 240, '#180c20', 0.6); panel(42, y - 36, 236, n * a + 46); texto('Opciones', 160, y - 28, { al: 0.5, e: 1.3, c: TRIGO }); listaUI(OPCIONES.map(o => o[0]), 74, y, a, game.opcion); OPCIONES.forEach((o, i) => zona(50, y + i * a, 220, a, i === game.opcion, () => { game.opcion = i; }, true)); OPCIONES.forEach((o, i) => { if (/^(Música|Efectos)$/.test(o[0])) { const v = opciones[i ? 'efectos' : 'musica']; for (let k = 0; k < 5; k++) lleno(202 + k * 12, y + i * a + 12 - k * 1.6, 9, 3 + k * 1.6, k < v ? '#f0c848' : '#50404c'); } else texto(o[1](), 262, y + i * a, { al: 1, c: CIELO }); }); }
function derrotaUI() { lleno(0, 0, 320, 240, '#200810', 0.82); texto('Has caído', 160, 54, { al: 0.5, e: 2.2, c: '#f0a050' }); texto(game.reason, 160, 100, { al: 0.5 }); texto((TECLA[dispositivo].ok || 'Acción') + ': levantarse aquí mismo', 160, 140, { al: 0.5, c: TRIGO }); texto((TECLA[dispositivo].menu || 'Menú') + ': etapas', 160, 158, { al: 0.5, c: CENIZA }); texto('Dificultad: ' + LEVELS[save.diff].name, 160, 190, { al: 0.5, c: CENIZA }); }
function muestraUI() { lleno(0, 0, 320, 240, '#180c20', 0.55); panel(40, 66, 240, 100); texto('Arena superada', 160, 78, { al: 0.5, e: 1.5, c: TRIGO }); guarda(70, 102, 180); texto(chapter().title, 160, 112, { al: 0.5 }); texto('Quedan otras por probar.', 160, 126, { al: 0.5 }); texto((TECLA[dispositivo].ok || 'Acción') + ': elegir otra arena', 160, 145, { al: 0.5, c: CENIZA }); }
function arenasUI() {
  lleno(0, 0, 320, 240, '#180c20', 0.62); texto('Arenas de prueba', 160, 6, { al: 0.5, e: 1.3, c: TRIGO }); const n = ARENAS.length, m = n / 2;
  panel(10, 32, 300, 134); ARENAS.forEach((a, i) => { const x = i < m ? 34 : 178, y = 42 + (i % m) * 19; zona(x - 18, y - 2, 140, 19, i === cursorArena, () => { cursorArena = i; }); texto(a.corto, x, y, { c: i === cursorArena ? TRIGO : HUESO }); if (i === cursorArena) cursor(x - 12, y + 1); });
  const a = ARENAS[cursorArena]; panel(10, 172, 300, 60); texto(a.when, 24, 180, { c: CIELO }); texto(a.equipo.length ? 'Te acompañan: ' + a.equipo.map(q => MATES[q].name).join(', ') : 'Vas en solitario', 24, 195); texto(`${TECLA[dispositivo].ok || 'Acción'}: entrar    ${TECLA[dispositivo].menu || 'Menú'}: volver`, 24, 211, { c: CENIZA });
}
function galeriaUI() {
  const f = GALERIA[galeria.i], ac = accionesDe(f), v = 8, d = acota(galeria.a - 3, 0, Math.max(0, ac.length - v)); panel(196, 12, 118, 176, 0.86); texto('Animaciones', 208, 19, { c: TRIGO }); ac.slice(d, d + v).forEach((a, i) => { const on = i + d === galeria.a; texto(a[0], 216, 38 + i * 17, { c: on ? TRIGO : HUESO }); if (on) cursor(206, 39 + i * 17); }); if (d > 0) giro2(302, 33, 4, 0, TX.i_flecha, CENIZA); if (d + v < ac.length) giro2(302, 178, 4, Math.PI, TX.i_flecha, CENIZA);
  panel(8, 194, 306, 40, 0.9); giro2(20, 214, 6, -Math.PI / 2, TX.i_flecha, TRIGO); giro2(302, 214, 6, Math.PI / 2, TX.i_flecha, TRIGO); texto(f.nombre, 34, 199, { c: TRIGO }); texto(f.nota, 34, 214, { c: HUESO }); texto((galeria.i + 1) + '/' + GALERIA.length, 288, 199, { al: 1, c: CENIZA }); texto((TECLA[dispositivo].menu || 'Menú') + ': volver', 288, 214, { al: 1, c: CENIZA });
}
function presentaUI() {
  const { a, t } = presenta, k = suave(t / 16) * suave((DURA_PRESENTA - t) / 14); lleno(0, 0, 320, 26 * k, '#000000'); lleno(0, 240 - 26 * k, 320, 26 * k, '#000000'); degrade(0, 150, 320, 90, '#180c14', 0, '#180c14', 0.75 * k); texto(a.name, 160, 158, { al: 0.5, e: 1.9, c: TRIGO, a: k }); guarda(80, 183, 160 * k); if (LEMA[a.name]) texto(LEMA[a.name], 160, 191, { al: 0.5, a: k });
}
function dibujarInterfaz() {
  relojUI++; zonas = []; gfx.plano2d(); gfx.abrirLote(); const s = game.state === 'OPCIONES' ? game.antes : game.state;
  if (s === 'TITLE') portadaUI(); else if (s === 'DIFFICULTY') dificultadUI(); else if (s === 'STAGE_SELECT') etapasUI(); else if (s === 'CARD') tarjetaUI(); else if (s === 'MUESTRA') muestraUI(); else if (s === 'VICTORY') finalUI(); else if (s === 'ARENAS') arenasUI(); else if (s === 'GALERIA') galeriaUI();
  else if (s === 'PLAYING') { if (presenta) presentaUI(); else if (enRitmo()) ritmoUI(); else hud(); } else if (s === 'DIALOG') { if (game.dialog) dialogoUI(); } else if (s === 'MENU' && game.state === 'MENU') pausaUI(); else if (s === 'GAMEOVER') derrotaUI();
  if (game.state === 'OPCIONES') opcionesUI();
  if (game.dying > 0) lleno(0, 0, 320, 240, '#300810', 0.5 * (1 - game.dying / 50)); if (game.flash > 0) lleno(0, 0, 320, 240, '#ffffff', game.flash / 16 * 0.8);
  if (game.fade) { const t = game.fade.t; lleno(0, 0, 320, 240, '#000000', t < FADE ? t / FADE : (FADE * 2 - t) / FADE); }
  gfx.cerrarLote({ profundidad: false, ui: true });
}

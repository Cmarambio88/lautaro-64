/* ==================== Controles: teclado, mouse, mando y pantalla táctil ====================
   Todo termina en input.vec (dirección en el mapa), input.mira (ángulo del objetivo) e input.pressed */
const control = {
  teclas: new Set(), mx: 0, my: 0, fijaAbajo: false, fijaPulso: false, fijaT: 0, objetivo: null, oculto: 0, sx: 0, sy: 0, tx: 0, ty: 0, mando: {}, repite: 0, dirMenu: -1, muestraMouse: false, activo: true
};
/* ---------- Fijación de objetivo ---------- */
const fijado = () => control.objetivo;
const ALCANCE_FIJAR = 150, SUELTA = 200;
const visibleDesde = (a, b) => { const [x, z] = mundoDe(a), [u, v] = mundoDe(b); return camara.seVen([x, escena.alto(x, z) + 1.0, z], [u, escena.alto(u, v) + 1.0, v], escena); };
/* Enemigos que se pueden fijar, del más cercano al centro de la vista al más lejano */
function candidatos() {
  const p = game.player; if (!p || !camara.vp || !escena || claveEscena === 'portada') return [];
  return game.actors.filter(a => a.team === 'foe' && a.hp > 0 && a.ai !== 'patrol' && Math.hypot(a.x - p.x, a.y - p.y) < ALCANCE_FIJAR).map(a => { const [x, z] = mundoDe(a), q = camara.proyecta([x, escena.alto(x, z) + 0.8, z]); return { a, q, s: Math.hypot((q.x - 160) / 160, (q.y - 120) / 240) }; }).filter(c => c.q.w > 0.2 && c.q.x > -10 && c.q.x < 330 && c.q.y > -40 && c.q.y < 280 && visibleDesde(p, c.a)).sort((a, b) => a.s - b.s).map(c => c.a);
}
function soltarObjetivo() { control.objetivo = null; control.oculto = 0; }
function pulsarFijar() {
  if (game.state !== 'PLAYING') return; const lista = candidatos(), o = control.objetivo;
  if (!lista.length) { if (o) soltarObjetivo(); else { camara.centrar = anguloDe(game.player) + Math.PI / 2; camara.quieta = 999; } return; }
  if (!o) { control.vistos = new Set([lista[0]]); control.objetivo = lista[0]; tone(660, 990, 0.07, 0.25); return; }
  /* Otra pulsación: el siguiente que aún no se haya elegido; tras dar la vuelta, suelta */
  const resto = lista.filter(a => !control.vistos.has(a)); if (resto.length) { control.vistos.add(resto[0]); control.objetivo = resto[0]; tone(660, 990, 0.07, 0.25); }
  else if (lista.length > 1 && opciones.fijar === 'Mantener') { control.vistos = new Set([lista.find(a => a !== o)]); control.objetivo = [...control.vistos][0]; tone(660, 990, 0.07, 0.25); }
  else { soltarObjetivo(); tone(700, 440, 0.07, 0.2); }
}
function pasoFijar() {
  const abajo = control.fijaAbajo;
  if (control.fijaPulso) { control.fijaPulso = false; control.fijaT = 0; if (opciones.fijar === 'Mantener' && control.soltadoHace > 18) soltarObjetivo(); pulsarFijar(); }
  if (abajo) { control.soltadoHace = 0; control.fijaT++; if (opciones.fijar === 'Alternar' && control.fijaT === 28 && control.objetivo) soltarObjetivo(); }
  else { control.soltadoHace = (control.soltadoHace || 0) + 1; if (opciones.fijar === 'Mantener' && control.soltadoHace > 14 && control.objetivo) soltarObjetivo(); }
  const o = control.objetivo; if (!o) return; const p = game.player;
  if (game.state === 'GAMEOVER' || !game.actors.includes(o) || o.hp <= 0 || !p || p.hp <= 0 || Math.hypot(o.x - p.x, o.y - p.y) > SUELTA) { soltarObjetivo(); return; }
  if (game.state === 'PLAYING') { control.oculto = visibleDesde(p, o) ? 0 : control.oculto + 1; if (control.oculto > 60) soltarObjetivo(); }
}
/* ---------- Un paso de control antes de cada paso de simulación ---------- */
control.paso = function () {
  const k = this.teclas, sens = 0.4 + opciones.sensibilidad * 0.2; let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
  let gx = this.mx * 0.0042 * sens, gy = this.my * 0.0034 * sens; this.mx = this.my = 0;
  this.leerMando(); if (Math.hypot(this.sx, this.sy) > 0.22) { const n = Math.hypot(this.sx, this.sy), q = Math.min(1, (n - 0.22) / 0.62); x = this.sx / n * q; y = this.sy / n * q; } if (Math.hypot(this.tx, this.ty) > 0.14) { x = this.tx; y = this.ty; }
  if (this.cx || this.cy) { gx += this.cx * 0.05 * sens; gy += this.cy * 0.034 * sens; }
  const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
  pasoFijar(); const ritmo = enRitmo(), jugando = game.state === 'PLAYING' && !ritmo, giroX = gx * (opciones.invertirX ? -1 : 1), giroY = gy * (opciones.invertirY ? -1 : 1);
  /* En menús la palanca hace de cruceta */
  if (!jugando) { const d = n > 0.55 ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? RIGHT : LEFT) : y > 0 ? DOWN : UP) : -1; if (d !== this.dirMenu) { this.dirMenu = d; this.repite = 24; if (d >= 0 && this.analogico) input.pressed.add('dir' + d); } else if (d >= 0 && !ritmo && --this.repite <= 0) { this.repite = 8; input.pressed.add('dir' + d); } }
  this.palanca = jugando && n > 0.1;
  if (this.palanca) {
    /* Relativo a la cámara. Si la vista cambió de golpe, conserva la dirección anterior hasta soltar */
    if (camara.ref !== null && this.ang0 !== undefined && Math.abs(vuelta(Math.atan2(y, x) - this.ang0)) > 0.9) camara.ref = null;
    const g = camara.ref !== null ? camara.ref : camara.yaw, s = Math.sin(g), c = Math.cos(g); this.ang0 = Math.atan2(y, x); input.vec = { x: c * x - s * y, y: s * x + c * y };
  } else { input.vec = null; camara.ref = null; this.ang0 = undefined; }
  const o = fijado(), p = game.player; input.mira = jugando && o ? Math.atan2(o.y - p.y, o.x - p.x) : null;
  return { giroX, giroY, palanca: this.palanca };
};
control.leerMando = function () {
  const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(q => q && q.connected && q.mapping === 'standard'); this.sx = this.sy = this.cx = this.cy = 0; if (!g) return;
  const m = this.mando, b = i => g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4), zona = v => Math.abs(v) < 0.2 ? 0 : (v - Math.sign(v) * 0.2) / 0.8; [this.sx, this.sy] = [g.axes[0] || 0, g.axes[1] || 0]; this.cx = zona(g.axes[2] || 0); this.cy = zona(g.axes[3] || 0);
  if (b(12)) this.sy = -1; if (b(13)) this.sy = 1; if (b(14)) this.sx = -1; if (b(15)) this.sx = 1;
  let uso = Math.hypot(this.sx, this.sy) > 0.4 || this.cx || this.cy; for (const [i, a] of [[2, 'attack'], [0, 'ok'], [3, 'horn'], [9, 'menu'], [8, 'mute']]) { const v = b(i); if (v && !m[i]) { input.pressed.add(a); uso = true; } m[i] = v; }
  if (b(1) && !m[1] && game.state !== 'PLAYING') input.pressed.add('menu'); m[1] = b(1);
  const f = b(6) || b(4); if (f && !m.f) { this.fijaPulso = true; uso = true; } if (f) this.fijaAbajo = true; else if (m.f) this.fijaAbajo = false; m.f = f; if (uso) { dispositivo = 'mando'; this.analogico = true; initAudio(); }
};
/* ---------- Eventos ---------- */
function conectarControles(lienzo) {
  const libera = () => { control.teclas.clear(); control.fijaAbajo = false; control.tx = control.ty = 0; };
  addEventListener('keydown', e => {
    const usa = e.code in MOVE || e.code in ACTION || e.code.startsWith('Shift'); if (!usa || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); initAudio(); dispositivo = 'teclado'; control.analogico = false; if (e.repeat && game.state === 'PLAYING') return;
    if (e.code in MOVE) { control.teclas.add(e.code); if (!e.repeat) input.pressed.add('dir' + MOVE[e.code]); } if (e.code in ACTION && !e.repeat) input.pressed.add(ACTION[e.code]); if (e.code.startsWith('Shift') && !e.repeat) { control.fijaAbajo = control.fijaPulso = true; }
  });
  addEventListener('keyup', e => { control.teclas.delete(e.code); if (e.code.startsWith('Shift')) control.fijaAbajo = false; }); addEventListener('blur', libera); document.addEventListener('visibilitychange', () => { if (document.hidden) libera(); });
  /* Mouse: el primer clic captura el puntero; desde ahí gira la cámara */
  lienzo.addEventListener('mousedown', e => { if (dispositivo === 'tactil' && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; e.preventDefault(); initAudio(); window.focus(); dispositivo = 'teclado'; const libre = !document.pointerLockElement; if (libre && e.button === 0 && game.state !== 'PLAYING') { tocarMenu(e.clientX, e.clientY); return; } if (!document.pointerLockElement && lienzo.requestPointerLock) { try { const r = lienzo.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* sin captura se juega igual con teclado */ } } if (e.button === 0) input.pressed.add('attack'); if (e.button === 2) control.fijaAbajo = control.fijaPulso = true; });
  addEventListener('mouseup', e => { if (e.button === 2) control.fijaAbajo = false; }); lienzo.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('mousemove', e => { if (document.pointerLockElement === lienzo) { control.mx += acota(e.movementX, -120, 120); control.my += acota(e.movementY, -120, 120); } });
  conectarTactil(libera);
}
/* Palanca a la izquierda, giro arrastrando la mitad derecha y botones propios */
function conectarTactil(libera) {
  const capa = document.getElementById('tactil'), base = document.getElementById('base'), bola = document.getElementById('bola'); let mueve = null, gira = null, ox = 0, oy = 0, gx = 0, gy = 0; const R = 52;
  const activa = () => { dispositivo = 'tactil'; control.analogico = true; capa.hidden = false; initAudio(); };
  addEventListener('touchstart', activa, { passive: true }); if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) { capa.hidden = false; dispositivo = 'tactil'; }
  capa.addEventListener('pointerdown', e => {
    e.preventDefault(); activa(); const b = e.target.closest('button'); if (b) { const a = b.dataset.a; b.classList.add('on'); b.setPointerCapture(e.pointerId); if (navigator.vibrate) { try { navigator.vibrate(8); } catch { /* opcional */ } } if (a === 'fijar') control.fijaAbajo = control.fijaPulso = true; else input.pressed.add(a); return; }
    if (game.state !== 'PLAYING' && tocarMenu(e.clientX, e.clientY)) return;
    if (e.clientX < innerWidth * 0.45 && mueve === null) { mueve = e.pointerId; ox = e.clientX; oy = e.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); bola.style.transform = ''; } else if (gira === null) { gira = e.pointerId; gx = e.clientX; gy = e.clientY; }
    try { capa.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ }
  });
  capa.addEventListener('pointermove', e => { if (e.pointerId === mueve) { let x = e.clientX - ox, y = e.clientY - oy; const n = Math.hypot(x, y); if (n > R) { x *= R / n; y *= R / n; } bola.style.transform = `translate(${x}px,${y}px)`; control.tx = x / R; control.ty = y / R; } else if (e.pointerId === gira) { control.mx += (e.clientX - gx) * 1.7; control.my += (e.clientY - gy) * 1.7; gx = e.clientX; gy = e.clientY; } });
  const fin = e => { const b = e.target.closest && e.target.closest('button'); if (b) { b.classList.remove('on'); if (b.dataset.a === 'fijar') control.fijaAbajo = false; } if (e.pointerId === mueve) { mueve = null; control.tx = control.ty = 0; base.classList.remove('on'); } if (e.pointerId === gira) gira = null; }; capa.addEventListener('pointerup', fin); capa.addEventListener('pointercancel', fin);
}
/* Muestra en los botones táctiles solo lo que sirve en este momento */
let botonesPrevios = '';
function actualizarTactil() {
  const capa = document.getElementById('tactil'); if (capa.hidden) return; const jug = game.state === 'PLAYING', c = jug ? contexto() : '', conArma = jug && game.player.weapon, cuerno = jug && cur('horn'), clave = [game.state, c, !!conArma, cuerno].join(); if (clave === botonesPrevios) return; botonesPrevios = clave;
  const b = a => capa.querySelector(`[data-a="${a}"]`); b('attack').hidden = jug && !conArma; b('attack').textContent = jug ? 'Atacar' : 'Elegir'; b('ok').hidden = !(c || (!jug && game.state === 'DIALOG')); b('ok').textContent = c || 'Seguir'; if (game.state === 'DIALOG') b('attack').hidden = true; b('fijar').hidden = !jug; b('horn').hidden = !cuerno;
}

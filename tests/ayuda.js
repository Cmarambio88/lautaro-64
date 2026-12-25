/* Herramientas comunes de las pruebas: detiene el bucle normal y avanza la simulación a mano */
const errores = []; addEventListener('error', e => errores.push(e.message + ' @' + e.lineno)); addEventListener('unhandledrejection', e => errores.push(String(e.reason)));
const guardar = (ruta, datos) => fetch('/guardar/' + ruta, { method: 'POST', body: typeof datos === 'string' || datos instanceof Blob ? datos : JSON.stringify(datos, null, 1) });
const pausarBucle = () => { control.activo = false; };
const pulsa = (...a) => a.forEach(x => input.pressed.add(x));
/* Avanza n pasos; cada 2 dibuja para que las animaciones corran */
function correr(n, cada = 0, fn = null) { for (let i = 0; i < n; i++) { avanzarPaso(); if (cada && i % cada === 0) dibujar(cada / 60); if (fn) fn(i); } if (!cada) dibujar(1 / 60); }
/* Captura del lienzo ampliado, tal como lo ve quien juega */
async function captura(nombre, w = 960, h = 720) { const c = gfx.lienzo; if (c.width !== w) { c.width = w; c.height = h; } dibujar(1 / 60); const b = await new Promise(r => { const k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').drawImage(c, 0, 0); k.toBlob(r, 'image/png'); }); await guardar(nombre + '.png', b); return gfx.tris; }
function empezarEtapa(ch = 0, tarea = 0) { game.fade = null; save.diff = 2; loadStep(ch, tarea); sincronizarEscena(); }
function empezarArena() { game.fade = null; abrirArena(); loadStep(8, 0); }
function saltarDialogo() { let n = 0; while (game.state === 'DIALOG' && n++ < 4000) { pulsa('ok'); avanzarPaso(); } }
/* Retrato de un modelo en el centro de la arena, para revisarlo de cerca */
async function retrato(nombre, look, { clip = null, t = 0, giros = [0.5, 3.6], dist = 2.3, alto = 0.75, arma = null, perro = null, w = 480 } = {}) {
  const X = 11.5, Z = 9.5, y = escena.alto(X, Z), sal = new Float32Array(216), p = new Float32Array(POSE);
  for (let k = 0; k < giros.length; k++) {
    const g = giros[k]; camara.ojo = [X + Math.sin(g) * dist, y + alto + 0.25, Z + Math.cos(g) * dist]; camara.mira = [X, y + alto, Z]; camara.fov = 0.7; camara.matriz();
    gfx.empezar({ vp: camara.vp, ojo: camara.real, der: camara.der, arr: camara.arr, ade: camara.ade }, escena.amb, 1); dibujarCielo(); dibujarEscenario(); luzDeFuego(X, Z); const o = modelo(look);
    if (o.esq) { muestrear(clip || (look === 'trewa' ? CLIPS_PERRO.quieto : CLIPS.reposo), t, p); if (arma && !(p[63] > 0)) porte(p, arma, 'quieto'); const m = armarEsqueleto(o.esq, p, enMundo(X, y, Z, 0, o.def.esc || 1), sal, SEGUNDA[arma] || 0.34); gfx.modelo(o, sal, { cara: o.caras ? [o.caras.ojos[0], o.caras.boca[0]] : null }); if (m && arma) gfx.modelo(modelo(arma), m); } else gfx.modelo(o, new Float32Array(enMundo(X, y + 0.3, Z, 0, 1)));
    gfx.plano2d(); gfx.terminar(false); const c = gfx.lienzo, q = document.createElement('canvas'); c.width = w; c.height = w * 3 / 4; gfx.terminar(false); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); await guardar(nombre + '_' + k + '.png', await new Promise(r => q.toBlob(r, 'image/png')));
  }
}
function irA(x, y, ang) { const p = game.player; p.x = x * 16; p.y = y * 16; orientar(p, ang); camara.plano = ''; }

/* Hoja de revisión: varios modelos o poses en una sola imagen. lista: [{ look, clip, t, giro, dist, alto, arma, mano }] */
async function hoja(nombre, lista, { cols = 6, w = 320, dist = 2.5, alto = 0.75, giro = 0.5 } = {}) {
  const X = 11.5, Z = 9.5, y = escena.alto(X, Z), sal = new Float32Array(216), p = new Float32Array(POSE), h = w * 3 / 4, q = document.createElement('canvas'), c = gfx.lienzo; q.width = cols * w; q.height = Math.ceil(lista.length / cols) * h; const g2 = q.getContext('2d'); c.width = w; c.height = h;
  lista.forEach((e, k) => {
    if (typeof e === 'string') e = { look: e }; const g = e.giro ?? giro, D = e.dist ?? dist, A = e.alto ?? alto; camara.ojo = [X + Math.sin(g) * D, y + A + 0.25, Z + Math.cos(g) * D]; camara.mira = [X, y + A, Z]; camara.fov = 0.7; camara.matriz();
    gfx.empezar({ vp: camara.vp, ojo: camara.real, der: camara.der, arr: camara.arr, ade: camara.ade }, escena.amb, 1); dibujarCielo(); dibujarEscenario(); luzDeFuego(X, Z);
    if (e.dibuja) e.dibuja([X, y, Z], sal, p); else { const o = modelo(e.look); if (o.esq) { const cl = e.clip || (o.esq === PERSONA ? CLIPS.reposo : o.esq === CABALLO ? CLIPS_CABALLO.quieto : CLIPS_PERRO.quieto); muestrear(cl, e.t || 0, p); if (e.arma && !(p[63] > 0)) porte(p, e.arma, e.porte || 'quieto'); const m = armarEsqueleto(o.esq, p, enMundo(X, y, Z, 0, (o.def && o.def.esc) || (BESTIAS[e.look] || {}).esc || 1), sal, SEGUNDA[e.arma] || 0.34); gfx.modelo(o, sal, { cara: o.caras ? [o.caras.ojos[e.ojo || 0], o.caras.boca[e.boca || 0]] : null }); if (m && e.arma) gfx.modelo(modelo(e.arma), m); } else gfx.modelo(o, new Float32Array(enMundo(X, y + (e.alza ?? 0), Z, 0, 1))); }
    gfx.plano2d(); gfx.terminar(false); g2.drawImage(c, k % cols * w, Math.floor(k / cols) * h);
  });
  await guardar(nombre + '.png', await new Promise(r => q.toBlob(r, 'image/png')));
}

/* Foto de la escena en curso desde un punto libre, mirando a un personaje */
async function foto(nombre, e, giro = 0.8, dist = 3, alto = 0.9, sinUI = true) {
  const [x, z] = mundoDe(e), y = escena.alto(x, z); camara.ojo = [x + Math.sin(giro) * dist, y + alto + 0.35, z + Math.cos(giro) * dist]; camara.mira = [x, y + alto, z]; camara.fov = 0.8; camara.matriz(); const u = dibujarInterfaz; if (sinUI) dibujarInterfaz = () => { gfx.plano2d(); }; try { await captura(nombre, 480, 360); } finally { dibujarInterfaz = u; }
}

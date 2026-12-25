/* Pruebas automáticas de las fases 1 a 3. Se cargan con /prueba?js=ayuda,robot,pruebas y se corren con Pruebas.todo() */
window.Pruebas = (() => {
  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* ---------- Vigilante de cámara: corre después de cada paso ---------- */
  const vigia = () => ({ pasos: 0, dentro: 0, bajoSuelo: 0, tapado: 0, peorTapado: 0, saltoMax: 0, saltos: 0, giroMax: 0, corta: 0, ant: null, yaw: 0, ejemplos: [], muyCerca: 0, invalida: 0, vacio: 0, fallas0: camara.fallas || 0 });
  function vigila(v) {
    if (claveEscena === 'portada' || camara.plano === 'jefe' || !game.player || !['PLAYING', 'DIALOG'].includes(game.state)) { v.ant = null; return; }
    v.pasos++; const [x, y, z] = camara.ojo, p = game.player, [px, pz] = mundoDe(p), py = escena.alto(px, pz), anota = q => { if (v.ejemplos.length < 8) v.ejemplos.push(`${q} etapa ${game.arena ? 'arena ' + arenaActual.corto : game.chapter} esc ${game.scene} pj ${(p.x / 16).toFixed(1)},${(p.y / 16).toFixed(1)} yaw ${camara.yaw.toFixed(2)} dist ${camara.dist.toFixed(2)} ${camara.plano}`); };
    /* Cámara con valores válidos, que recupera el mundo y no deja la pantalla vacía */
    if (![x, y, z, ...camara.mira, camara.yaw, camara.beta, camara.dist].every(Number.isFinite) || (camara.fallas || 0) > v.fallas0) { v.invalida++; v.fallas0 = camara.fallas || 0; anota('invalida'); }
    { const q = camara.proyecta([px, py + 0.9, pz]); if (camara.plano === 'sigue' && !camara.corte && !(q.w > 0 && q.x > 0 && q.x < 320 && q.y > 0 && q.y < 250)) { v.vacio++; anota('fuera de cuadro'); } }
    if (escena.col3.some(c => dentroDe(c, x, y, z, 0.02))) { v.dentro++; anota('dentro'); }
    if (y < escena.alto(x, z) + 0.1) { v.bajoSuelo++; anota('suelo'); }
    if (camara.plano === 'sigue') { const ve = [1.25, 0.8].some(h => camara.seVen([x, y, z], [px, py + h, pz], escena, false)) && ([1.25, 0.8].some(h => camara.seVen([x, y, z], [px, py + h, pz], escena)) || escena.objs.some(o => o.muro && o.velo > 0.4)); /* un muro bajo solo cuenta como visible si de verdad se dibuja translúcido */ v.tapado = ve ? 0 : v.tapado + 1; if (v.tapado === 31) anota('tapado'); v.peorTapado = Math.max(v.peorTapado, v.tapado); if (camara.libreDist < 0.9) v.muyCerca++; } else v.tapado = 0;
    if (v.ant && !camara.corte) { const d = Math.max(0, Math.hypot(x - v.ant[0], y - v.ant[1], z - v.ant[2]) - Math.abs(v.pedido || 0) * camara.dist); if (d > v.saltoMax) v.saltoMax = d; if (d > 0.75) { v.saltos++; anota('salto ' + d.toFixed(2) + ' [' + [x - v.ant[0], y - v.ant[1], z - v.ant[2], camara.aprieto, camara.piv[0] - v.piv[0], camara.piv[2] - v.piv[2], camara.yaw - v.y2, camara.dist - v.d2].map(q => q.toFixed(2)) + ']'); } v.giroMax = Math.max(v.giroMax, Math.abs(vuelta(camara.rumbo - v.yaw))); } else if (v.ant) v.corta++;
    v.piv = [...camara.piv]; v.y2 = camara.yaw; v.d2 = camara.dist; v.ant = [x, y, z]; v.yaw = camara.rumbo;
  }
  const cierra = v => { delete v.ant; delete v.piv; delete v.pedido; delete v.y2; delete v.d2; delete v.yaw; delete v.tapado; v.saltoMax = +v.saltoMax.toFixed(3); v.giroMax = +v.giroMax.toFixed(3); delete v.fallas0; v.ok = !v.invalida && !v.vacio && !v.dentro && !v.bajoSuelo && v.peorTapado <= 30 && !v.saltos; return v; };
  /* ---------- Robot con palanca: usa el control y la cámara verdaderos ---------- */
  let palX = 0, palY = 0;
  function palanca(wx, wy, suaviza = 0.45) { palX += (wx - palX) * suaviza; palY += (wy - palY) * suaviza; if (!wx && !wy) palX = palY = 0; const g = camara.ref ?? camara.yaw, c = Math.cos(g), s = Math.sin(g); control.tx = c * palX + s * palY; control.ty = -s * palX + c * palY; }
  function pensar(skill) { if (enRitmo()) { Robot.think(skill); input.held = []; control.tx = control.ty = 0; return; } input.held = []; Robot.think(skill); const k = input.held[0]; input.held = []; const d = k ? MOVE[k] : -1; palanca(d < 0 ? 0 : DX[d], d < 0 ? 0 : DY[d], game.actors.some(a => a.ai === 'patrol') ? 1 : 0.45); }
  function jugarLibre({ ch = 0, diff = 2, skill = 8, arena = false, manual = false, limite = 60 * 60 * 8, semilla = 1 } = {}) {
    const real = Math.random, v = vigia(); Math.random = azar(semilla * 77 + diff); cerrarArena(); game.fade = null; game.dialog = null; game.frame = 0; soltarObjetivo(); opciones.fijar = 'Alternar'; control.teclas.clear();
    Object.assign(save, { diff, lvl: 1, xp: 0, active: [], muday: LEVELS[diff].muday, at: ch, best: 0, started: true }); if (arena !== false) abrirArena(+arena || 0); else openChapter(ch);
    let muertes = 0, alertas = 0, golpes = 0, prev = '', al = false, trisMax = 0, partes = null, r = null, fij = 0, quieto = 0, sitio = [0, 0]; const giro = azar(semilla + 5); let gx = 0, gy = 0;
    for (let f = 0; f < limite; f++) {
      if (game.state === 'PLAYING') {
        if (!game.dying && !game.alert && !game.fade) { pensar(skill); if (Math.abs(game.player.x - sitio[0]) + Math.abs(game.player.y - sitio[1]) > 6) { sitio = [game.player.x, game.player.y]; quieto = 0; } else if (++quieto > 300 && step().type === 'talk' && !game.actors.some(a => a.ai === 'patrol')) { const d = quieto >> 4 & 3; palanca(DX[d], DY[d]); if (quieto > 340) quieto = 0; } else if (quieto > 90 && fijado()) { /* pegado a la esquina de un blanco fijo: golpea en diagonal, como haría una persona */ const o = fijado(), p = game.player; palanca(Math.sign(o.x - p.x), Math.sign(o.y - p.y), 1); if (f % 4 === 0) input.pressed.add('attack'); } } else control.tx = control.ty = 0;
        if (!fijado() && f % 40 === 0 && candidatos().length) { control.fijaPulso = true; fij++; }
        if (manual) { if (f % 90 === 0) { gx = (giro() - 0.5) * 26; gy = (giro() - 0.5) * 12; } if (f % 400 < 220) { control.mx += gx; control.my += gy; } }
      } else { control.tx = control.ty = 0; if (f % 3 === 0) input.pressed.add('ok'); }
      v.pedido = control.mx * 0.0042; avanzarPaso(); vigila(v); if (f % 5 === 0) { dibujar(5 / 60); if (gfx.tris > trisMax) { trisMax = gfx.tris; partes = { ...gfx.partes, total: gfx.tris, lod: gfx.lod, detalle: gfx.detalle, gente: [...game.actors, ...game.npcs, invitado, perroAldea].filter(Boolean).map(e => e.look || 'trewa').join(), escena: claveEscena, estado: game.state }; } }
      if (game.state === 'GAMEOVER' && prev !== 'GAMEOVER') muertes++; if (game.alert && !al) alertas++; al = !!game.alert; prev = game.state;
      if (muertes > 12) { r = { FALLA: 'muere' }; break; } if (game.state === 'MUESTRA' || game.state === 'VICTORY' || arena === false && game.chapter !== ch) { r = { ok: true, seg: Math.round(f / 60) }; break; }
    }
    control.tx = control.ty = 0; Math.random = real; const donde = game.player && [game.task, game.player.x / 16, game.player.y / 16, game.state]; cerrarArena(); soltarObjetivo(); return { arena: arena === false ? false : ARENAS[+arena || 0].corto, ch, diff, manual, ...(r || { FALLA: 'sin terminar', donde }), muertes, alertas, fijaciones: fij, trisMax, partes, camara: cierra(v) };
  }
  /* ---------- Texturas, modelos y color ---------- */
  function recursos() {
    const mal = [], porTex = gfx.texturas.map(t => ({ n: t.nombre, w: t.w, h: t.h, fmt: t.fmt, peso: t.peso })); for (const t of porTex) { const f = FORMATOS[t.fmt]; if (t.peso > f.tope || t.peso > 4096) mal.push('textura ' + t.n); if (t.w * t.h * f.bits / 8 > 4096) mal.push('nivel base ' + t.n); }
    const T3 = {}; for (const n of [...Object.keys(GENTE), ...Object.keys(BESTIAS), ...CABALLOS, ...Object.keys(ARMAS3D), ...Object.keys(COSAS3D)]) T3[n] = modelo(n).n / 3; for (const [n, t] of Object.entries(T3)) { const [a, b] = TOPES[n] || (GENTE[n] ? [250, 450] : n.startsWith('caballo') ? [450, 600] : n === 'cannon' ? [80, 250] : [1, 120]); if (t < a || t > b) mal.push(`modelo ${n}: ${t}`); }
    const huesos = {}; for (const k of Object.keys(SPR)) if (!GENTE[k] && !BESTIAS[k]) mal.push('sin modelo: ' + k); for (const f of GALERIA) for (const [, c] of accionesDe(f)) if (c && !(CLIPS[c] || CLIPS_CABALLO[c] || CLIPS_PERRO[c] || ['monta1', 'monta3', 'pistola', 'lena'].includes(c))) mal.push('galería: ' + f.nombre + ' ' + c); const colores = {}; for (const n of [...Object.keys(GENTE), ...Object.keys(BESTIAS), ...CABALLOS]) { const m = modelo(n).malla, u = new Set(m.v.map(v => v.h)); const e = m.esq === PERRO || m.esq === PUMA ? 17 : 18; huesos[n] = `${e} (${u.size} con piel)`; if (e < 15 || e > 20 || [...u].some(h => h >= e)) mal.push('huesos ' + n); }
    dibujar(1 / 60); const d = gfx.leer(), col5 = new Set(); let fuera = 0; for (let i = 0; i < d.length; i += 4) { for (let c = 0; c < 3; c++) { const q = d[i + c] * 31 / 255; if (Math.abs(q - Math.round(q)) > 0.07) fuera++; } col5.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); }
    if (fuera) mal.push('colores fuera de 5 bits: ' + fuera); return { ok: !mal.length, mal, texturas: porTex.length, mayor: porTex.sort((a, b) => b.peso - a.peso)[0], triangulos: T3, huesos, coloresEnCuadro: col5.size };
  }
  const CABALLOS = ['cafe', 'overo', 'negro', 'bayo'].flatMap(c => ['libre', 'pelero', 'silla', 'gala'].map(a => `caballo:${c}:${a}`));
  /* ---------- Cada arma toca al blanco cuando la simulación hace daño ---------- */
  function contacto() {
    const mal = [], r = {}, LARGO = { lanza: 1.12, vara: 1.05, maza: 0.75, espada: 0.8, lazoVuelo: 1 };
    for (const [nombre, montado] of [['lanza', 0], ['vara', 0], ['maza', 0], ['lazo', 0], ['espada', 0], ['punos', 0], ['lanza', 1], ['maza', 1]]) {
      cerrarArena(); game.fade = null; abrirArena(9); loadStep(8, 0); saltarDialogo(); const p = game.player, w = WEAPONS[nombre], lejos = w.reach + 7; game.actors = [p]; p.weapon = w; p.x = 150; p.y = 130; p.mount = !!montado; const o = new Enemy('soldado', 11, 6); o.update = () => {}; o.hp = o.max = 9999; game.actors.push(o); let punta = null, peor = 0, n = 0;
      gfx.vigila = (e, m, s) => { if (e !== p) return; punta = p.weapon === WEAPONS.punos ? aplica(s.sal.subarray(B.MAD * 12, B.MAD * 12 + 12), PERSONA.piv[B.MAD]) : m ? aplica(m, [0, 0, LARGO[nombre === 'lazo' ? 'lazoVuelo' : nombre] * (nombre === 'lazo' ? VUELO_LAZO : 1)]) : null; };
      for (const ang of [-Math.PI / 2, 0.4, 2.2]) { orientar(p, ang); const pon = () => { o.x = p.x + Math.cos(ang) * lejos; o.y = p.y + Math.sin(ang) * lejos; o.inv = o.kb = o.stun = 0; }; pon(); correr(40, 1); p.cool = 0; orientar(p, ang); pulsa('attack'); for (let k = 0; k < w.time + 2; k++) { pon(); const h0 = o.hp; avanzarPaso(); dibujar(1 / 60); if (o.hp < h0 && punta) { const [sx, sz] = mundoDe(o); peor = Math.max(peor, Math.hypot(Math.max(0, Math.abs(punta[0] - sx) - 0.375), Math.max(0, Math.abs(punta[2] - sz) - 0.375))); n++; } } }
      gfx.vigila = null; const k = nombre + (montado ? ' a caballo' : ''); r[k] = +peor.toFixed(3); if (!n) mal.push(k + ': no tocó'); if (peor > 0.45) mal.push(k + ': a ' + peor.toFixed(2) + ' casillas');
    } cerrarArena(); return { ok: !mal.length, mal, distancias: r };
  }
  /* ---------- Montar, bajar, soltar al jinete y recordar a los que caen ---------- */
  function monturas() {
    const mal = [], q = (c, m) => { if (!c) mal.push(m); }; cerrarArena(); game.fade = null; abrirArena(1); loadStep(8, 0); saltarDialogo(); const p = game.player; correr(3, 1); q(game.steed, 'falta el caballo de Lautaro'); game.actors.forEach(a => { if (a !== p) a.update = () => {}; }); p.x = game.steed.x - 8; p.y = game.steed.y; correr(2, 1); pulsa('ok'); correr(40, 1); q(p.mount && estadoDe(p).cab, 'no montó'); const alto = camara.ojo[1]; q(estadoDe(p).sube === 1, 'no quedó en la silla');
    control.ty = -1; let vm = 0; for (let i = 0; i < 40; i++) { const x = p.x, y = p.y; correr(1, 1); vm = Math.max(vm, Math.hypot(p.x - x, p.y - y)); } control.ty = 0; q(vm <= 1.8 + 1e-9 && vm > 1.7, 'velocidad montado ' + vm); correr(30, 1); pulsa('ok'); correr(60, 1); q(!p.mount && game.steed && estadoDe(p).sube === 0, 'no bajó'); q(camara.ojo[1] < alto, 'la cámara no bajó');
    const j = game.actors.find(a => a.mount); correr(2, 1); j.hurt(3, RIGHT, WEAPONS.lazo); correr(3, 1); q(!j.mount && sueltos.length === 1, 'el caballo del jinete no huyó'); correr(100, 1); q(!sueltos.length, 'el caballo suelto no se fue'); cerrarArena(); return { ok: !mal.length, mal };
  }
  /* ---------- Reglas agregadas ---------- */
  function reglas() {
    const mal = [], q = (c, m) => { if (!c) mal.push(m); }; empezarArena(); saltarDialogo(); const p = game.player; let n = 0;
    /* La caja girada es idéntica a la original en los cuatro ángulos rectos */
    for (let d = 0; d < 4; d++) for (const w of Object.values(WEAPONS)) for (let k = 0; k < 400; k++) { const r = { x: p.x + (hash(k, 1, d) - 0.5) * 90, y: p.y + (hash(k, 2, d) - 0.5) * 90, w: 12, h: 12 }; p.dir = d; p.ang = null; const a = overlap(frontBox(p, w.reach, w.width), r); p.ang = Math.atan2(DY[d], DX[d]); const b = alcanza(frontBox(p, w.reach, w.width), r); if (a !== b) n++; } q(!n, 'caja girada distinta en ángulos rectos: ' + n);
    /* La velocidad nunca pasa del máximo original, en ningún ángulo ni contra muros */
    let vm = 0; for (let k = 0; k < 720; k++) { const a = k * 0.5 * Math.PI / 180; p.x = 11 * 16 + (k % 7) * 12 - 40; p.y = 8 * 16 + (k % 5) * 9; if (blocked(p, p.x, p.y)) continue; const x = p.x, y = p.y; deslizar(p, { x: Math.cos(a), y: Math.sin(a) }, 1.2); vm = Math.max(vm, Math.hypot(p.x - x, p.y - y)); q(!blocked(p, p.x, p.y), 'quedó dentro de un sólido'); } q(vm <= 1.2 + 1e-9, 'velocidad ' + vm);
    /* El arma está donde la simulación hace daño, y no antes */
    let peor = 0, muestras = 0; game.actors = game.actors.filter(a => a === p); p.x = 176; p.y = 140; const soldado = new Enemy('soldado', 11, 6); soldado.update = () => {}; soldado.hp = soldado.max = 999; game.actors.push(soldado); let punta = null; gfx.vigila = (e, m) => { if (e === p && m) punta = aplica(m, [0, 0, 1.12]); };
    for (const ang of [-Math.PI / 2, -0.6, 0.4, 2.2, 3.0]) { orientar(p, ang); soldado.x = p.x + Math.cos(ang) * 27; soldado.y = p.y + Math.sin(ang) * 27; camara.plano = ''; correr(30, 1); p.cool = 0; orientar(p, ang); pulsa('attack'); let toco = false; for (let k = 0; k < 18; k++) { const h0 = soldado.hp; soldado.inv = 0; soldado.kb = 0; soldado.x = p.x + Math.cos(ang) * 27; soldado.y = p.y + Math.sin(ang) * 27; avanzarPaso(); dibujar(1 / 60); if (soldado.hp < h0 && punta) { const [sx, sz] = mundoDe(soldado), dx = Math.max(0, Math.abs(punta[0] - sx) - 0.375), dz = Math.max(0, Math.abs(punta[2] - sz) - 0.375); peor = Math.max(peor, Math.hypot(dx, dz)); muestras++; toco = true; } } q(toco, 'no tocó en ángulo ' + ang); } gfx.vigila = null;
    q(peor < 0.35, 'la punta queda a ' + peor.toFixed(2) + ' casillas del blanco al hacer daño'); cerrarArena(); return { ok: !mal.length, mal: [...new Set(mal)], velocidadMax: +vm.toFixed(4), distanciaPuntaBlanco: +peor.toFixed(3), muestras };
  }
  /* ---------- Cámara puesta a prueba: recorre todo el mapa girando, contra muros y en el paso estrecho ---------- */
  function camaraDificil(prepara, nombre) {
    prepara(); saltarDialogo(); game.actors = game.actors.filter(a => a === game.player || a.ai === 'patrol'); game.actors.forEach(a => { if (a.ai === 'patrol') a.update = () => {}; }); game.player.hurt = () => {}; const v = vigia(), p = game.player, w = game.map[0].length, h = game.map.length, lista = []; const guardadas = Object.entries(TASKS).map(([k, t]) => [k, t.update]); for (const [k] of guardadas) TASKS[k].update = () => false;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (!solidAt(x * 16 + 8, y * 16 + 8)) lista.push([x, y]); const giro = azar(9); let gx = 0;
    for (let n = 0; n < 46; n++) { const [tx, ty] = lista[Math.floor(giro() * lista.length)], meta = { x: tx * 16, y: ty * 16 }; if (!nextCell(p, meta)) continue; gx = n % 3 === 0 ? (giro() - 0.5) * 30 : 0; for (let f = 0; f < 700; f++) { if (game.state !== 'PLAYING' || game.fade || game.alert) { game.alert = 0; break; } const c = nextCell(p, meta), m = c ? { x: c[0] * 16, y: c[1] * 16 } : meta, dx = m.x - p.x, dy = m.y - p.y, l = Math.hypot(dx, dy); if (!c && l < 2) break; palanca(l > 0.5 ? dx / l : 0, l > 0.5 ? dy / l : 0, 0.6); if (gx && f % 200 < 90) control.mx += gx; v.pedido = control.mx * 0.0042; avanzarPaso(); vigila(v); if (f % 6 === 0) dibujar(0.1); } }
    control.tx = control.ty = 0; for (const [k, u] of guardadas) TASKS[k].update = u; cerrarArena(); return { nombre, ...cierra(v) };
  }
  /* La batería son tareas independientes: parte(k, n) corre una de cada n y así varias pestañas trabajan a la vez */
  /* La primera tarea de cada escenario, para recorrerlos todos con la cámara */
  const escenarios = () => STORY.flatMap((c, i) => c.scenes.map((s, k) => { let actual = 0; const t = c.steps.findIndex(q => (actual = q.scene ?? actual) === k); return [i, Math.max(0, t), k]; })).filter(([i, , k]) => !c0(i, k)); const c0 = (i, k) => STORY[i].scenes[k].map.some(f => f.includes('u'));
  /* El compás se puede tocar con palanca, no solo con teclado */
  function compas() { const mal = []; empezarEtapa(5, 3); saltarDialogo(); control.analogico = true; correr(2, 1); for (const [x, y, d] of [[0, 1, 0], [0, -1, 1], [-1, 0, 2], [1, 0, 3]]) { control.tx = control.ty = 0; control.paso(); input.pressed.clear(); control.tx = x; control.ty = y; control.paso(); if (!input.pressed.has('dir' + d)) mal.push('palanca no da dir' + d); input.pressed.clear(); } control.tx = control.ty = 0; return { ok: !mal.length, mal }; }
  function tareas() {
    const l = [['reglas', reglas], ['contacto', contacto], ['monturas', monturas], ['compas', compas], ['recursos', () => { empezarEtapa(0, 0); correr(3, 1); return recursos(); }]], j = o => l.push(['partida', () => jugarLibre(o)]);
    for (let d = 0; d < 5; d++) { for (let ch = 0; ch < 20; ch++) j({ ch, diff: d, semilla: 1 + ch }); j({ arena: 0, diff: d, semilla: 3 }); } j({ manual: true, semilla: 4 }); j({ arena: 0, manual: true, semilla: 5 });
    for (let a = 1; a < ARENAS.length; a++) for (const d of [1, 2, 3]) j({ arena: a, diff: d, semilla: 6 + a });
    for (const [i, t, k] of escenarios()) l.push(['camara', () => camaraDificil(() => empezarEtapa(i, t), `etapa ${i + 1}, escena ${k}`)]);
    for (const [n, f] of [['aldea de día', () => empezarEtapa(0, 0)], ['aldea, canastos', () => empezarEtapa(0, 1)], ['arena', empezarArena], ['a caballo', () => { game.fade = null; abrirArena(1); loadStep(8, 0); game.player.mount = true; }]]) l.push(['camara', () => camaraDificil(f, n)]);
    return l;
  }
  const bien = (n, r) => r.ok && (n !== 'partida' || r.camara.ok && r.trisMax <= 6000);
  function parte(k = 0, n = 1, filtro = null) {
    pausarBucle(); const ac = audio.ac; audio.ac = null; const t0 = performance.now(), l = tareas().filter((q, i) => !filtro || filtro(i)), r = { k, n, total: l.length, hechas: [] };
    for (let i = k; i < l.length; i += n) { let q; try { q = l[i][1](); } catch (e) { q = { ok: false, error: String(e.stack || e).slice(0, 500) }; } r.hechas.push({ i, tipo: l[i][0], bien: !!bien(l[i][0], q), r: q }); }
    r.errores = errores; r.seg = Math.round((performance.now() - t0) / 1000); r.ok = r.hechas.every(h => h.bien) && !errores.length; audio.ac = ac; guardar(`pruebas_${k}.json`, r); document.title = 'LISTO ' + k; return r;
  }
  const todo = () => parte(0, 1);
  return { todo, parte, contacto, monturas, reglas, recursos, jugarLibre, camaraDificil };
})();

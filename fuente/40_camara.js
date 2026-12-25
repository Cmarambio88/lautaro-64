/* ==================== Cámara ====================
   Giro (yaw) 0 mira al norte; crece hacia el este. Altura (beta) positiva mira hacia abajo.
   Solo lee la simulación: nunca la cambia */
const mundoDe = e => [(e.x + 8) / T, (e.y + 8) / T];
const ALTURA_BASE = 0.3, DIST_BASE = 3.75, FOV = 0.96;
/* Con guardias cerca o cubierto de ramas, la vista sube para leer los conos de visión */
const enSigilo = () => !!cur('camo') || game.actors.some(a => a.ai === 'patrol');
const enRitmo = () => !!game.player && game.state === 'PLAYING' && step().type === 'rhythm';
const camara = {
  yaw: 0, beta: ALTURA_BASE, dist: DIST_BASE, aprieto: 0, piv: [0, 1.15, 0], ojo: [0, 2, 4], mira: [0, 1, 0], fov: FOV, quieta: 999, centrar: null, ref: null, corte: true, plano: '', lado: 1, ladoFijo: 1, libreDist: DIST_BASE, vp: null, der: [1, 0, 0], arr: [0, 1, 0], ade: [0, 0, -1], golpe: 0,

  /* Hasta dónde puede alejarse la cámara desde un punto sin tocar nada sólido */
  alcance(p, d, max, esc, mg = 0.22) {
    const cerca = esc.col3.filter(c => { const x = c.t === 'caja' ? acota(p[0], c.x0, c.x1) : c.x, z = c.t === 'caja' ? acota(p[2], c.z0, c.z1) : c.z; return c.t !== 'tronco' && Math.hypot(x - p[0], z - p[2]) < max + 2; });
    const mal = t => { const x = p[0] + d[0] * t, y = p[1] + d[1] * t, z = p[2] + d[2] * t; return y < esc.alto(x, z) + mg + 0.04 || cerca.some(c => dentroDe(c, x, y, z, mg)); };
    for (let t = 0; t < max; t += 0.12) if (mal(Math.min(max, t + 0.12))) { let a = t, b = t + 0.12; for (let k = 0; k < 5; k++) { const m = (a + b) / 2; if (mal(m)) b = m; else a = m; } return a; }
    return max;
  },
  /* Rodea los troncos: si el punto cae dentro de uno, lo empuja hacia afuera de su contorno */
  sinTronco(q, esc) {
    const c = esc.col3.find(c => c.t === 'tronco' && q[1] < c.y1 && Math.hypot(q[0] - c.x, q[2] - c.z) < c.r + 0.12); if (!c) { this.tronco = null; return q; }
    const a = Math.atan2(q[2] - c.z, q[0] - c.x), r = c.r + 0.12, s = this.tronco && this.tronco.c === c ? this.tronco : (this.tronco = { c, a: Math.atan2(this.ojo[2] - c.z, this.ojo[0] - c.x) }); s.a += acota(vuelta(a - s.a), -0.45, 0.45);
    q[0] = c.x + Math.cos(s.a) * r; q[2] = c.z + Math.sin(s.a) * r; return q;
  },
  /* ¿Se ven dos puntos entre sí? Los árboles no tapan: se vuelven translúcidos. Con bajos = false tampoco los muros y empalizadas */
  seVen(a, b, esc, bajos = true) {
    const d = v3.resta(b, a), l = v3.largo(d), n = Math.ceil(l / 0.12);
    for (let k = 1; k < n; k++) { const f = k / n, x = a[0] + d[0] * f, y = a[1] + d[1] * f, z = a[2] + d[2] * f; if (y < esc.alto(x, z) || esc.col3.some(c => c.t !== 'tronco' && (bajos || !c.bajo) && dentroDe(c, x, y, z, 0))) return false; }
    return true;
  },
  hacia: (yaw, beta) => [-Math.sin(yaw) * Math.cos(beta), Math.sin(beta), Math.cos(yaw) * Math.cos(beta)],

  /* Coloca la cámara detrás de Lautaro sin transición */
  reiniciar(esc) {
    const p = game.player; if (!p) return;
    const [x, z] = mundoDe(p); this.yaw = anguloDe(p) + Math.PI / 2; this.beta = enSigilo() ? 0.62 : ALTURA_BASE; this.aprieto = 0; this.piv = [x, esc.alto(x, z) + (p.mount ? 1.75 : 1.15), z]; this.dist = this.libreDist = DIST_BASE; this.quieta = 999; this.centrar = null; this.corte = true; this.ref = null;
    this.seguir(esc, true);
  },
  /* Un paso de 1/60 s */
  paso(esc, ctl) {
    this.corte = false; if (this.golpe > 0) this.golpe--;
    const antes = this.plano, est = game.state === 'OPCIONES' || game.state === 'MENU' ? null : game.state;
    if (est === null && this.vp) return;
    if (game.state === 'GALERIA') { camaraGaleria(esc); this.plano = 'galeria'; }
    else if (PANTALLAS.includes(game.state) || game.state === 'OPCIONES' || !game.player) { this.portada(esc); this.plano = 'portada'; }
    else if (esc.rio) { this.rio(esc, antes !== 'rio'); this.plano = 'rio'; }
    else if (enRitmo()) { this.ritmo(esc); this.plano = 'ritmo'; }
    else if (presenta) { this.presentar(esc); this.plano = 'jefe'; }
    else if (game.state === 'DIALOG' && this.conversacion(esc)) { /* el plano ya quedó puesto */ }
    else {
      if (antes === 'portada' || antes === '') this.reiniciar(esc);
      /* Si la simulación llevó a Lautaro a otro lugar, es un corte y no un barrido */
      const [x, z] = mundoDe(game.player), lejos = Math.hypot(x - this.piv[0], z - this.piv[2]) > 1.6; if (lejos) this.corte = true;
      this.plano = 'sigue'; this.girar(ctl); this.seguir(esc, antes !== 'sigue' || lejos);
    }
    if (this.plano !== antes) { this.corte = true; if (this.plano === 'sigue') this.ref = ctl && ctl.palanca ? this.ref ?? this.yaw : null; }
    this.matriz();
  },
  girar(ctl) {
    if (!ctl) return;
    if (ctl.giroX || ctl.giroY) {
      this.yaw += ctl.giroX; this.beta = acota(this.beta + ctl.giroY, -0.08, 1.12); this.quieta = 0; this.centrar = null; this.ref = null;
    } else this.quieta++;
  },
  seguir(esc, salto) {
    const p = game.player, [x, z] = mundoDe(p), sigilo = enSigilo(), o = fijado(), y = esc.alto(x, z);
    /* El punto de apoyo persigue a Lautaro con un retraso suave */
    const k = salto ? 1 : 0.24; this.piv[0] += (x - this.piv[0]) * k; this.piv[2] += (z - this.piv[2]) * k; this.piv[1] += (y + (p.mount ? 1.75 : 1.15) - this.piv[1]) * (salto ? 1 : p.mount || this.piv[1] > y + 1.3 ? 0.07 : 0.15);
    if (esc.col3.some(c => c.t !== 'tronco' && dentroDe(c, this.piv[0], this.piv[1], this.piv[2], 0.24))) { this.piv[0] += (x - this.piv[0]) * 0.6; this.piv[2] += (z - this.piv[2]) * 0.6; }
    /* Giro */
    let meta = sigilo ? 5.3 : p.mount ? 4.9 : DIST_BASE, betaMeta = sigilo ? 0.62 : p.mount ? 0.36 : ALTURA_BASE;
    const cerca = foes().filter(f => f.ai !== 'patrol' && Math.hypot(f.x - p.x, f.y - p.y) < 130).length;
    if (o) {
      const [ox, oz] = mundoDe(o), rumbo = Math.atan2(oz - z, ox - x) + Math.PI / 2, d = Math.hypot(ox - x, oz - z), dif = vuelta(rumbo - this.yaw);
      if (Math.abs(dif) > 0.5) this.ladoFijo = dif > 0 ? 1 : -1;
      const rumbo2 = rumbo - this.ladoFijo * 0.3 * suave((4.5 - d) / 3 + 0.35), q = vuelta(rumbo2 - this.yaw);
      if (this.quieta > 40 || Math.abs(q) > 1.1) this.yaw += acota(q * 0.11, -0.085, 0.085);
      meta = 3.5 + acota(d - 2, 0, 5) * 0.16 + (o.boss ? 0.9 : 0) + (p.mount ? 1.1 : 0); betaMeta = o.boss ? 0.38 : 0.34;
    } else if (this.centrar !== null) {
      const q = vuelta(this.centrar - this.yaw); this.yaw += acota(q * 0.22, -0.16, 0.16); if (Math.abs(q) < 0.02) this.centrar = null;
    } else if (p.moving && this.quieta > 120) {
      /* Se acomoda hacia donde avanza; si Lautaro camina hacia la cámara, se queda quieta */
      const v = Math.hypot(p.x - (this.px ?? p.x), p.y - (this.py ?? p.y)), rumbo = Math.atan2(p.y - this.py, p.x - this.px) + Math.PI / 2, dif = v > 0.05 && v < 6 ? vuelta(rumbo - this.yaw) : 0, a = Math.abs(dif), vuelve = suave((this.quieta - 120) / 60);
      if (a > 0.04 && a < 2.55) this.yaw += Math.sin(dif) * 0.021 * suave((2.55 - a) / 0.6) * vuelve * Math.min(1, v / 1.2);
    }
    this.px = p.x; this.py = p.y;
    if (cerca > 1 && !p.mount) meta += Math.min(1.5, (cerca - 1) * 0.5);
    if (this.quieta > 120 && (p.moving || o || salto)) this.beta += (betaMeta - this.beta) * (salto ? 1 : 0.035);
    this.yaw = vuelta(this.yaw);
    /* En una estrechez el apoyo sube por encima de los muros y la vista se inclina */
    const piv0 = [...this.piv], libre0 = this.alcance(piv0, this.hacia(this.yaw, this.beta), meta, esc);
    /* Se anticipa: mira dónde estará según lo que gira la vista y lo que avanza Lautaro */
    const vy = salto ? 0 : vuelta(this.yaw - this.yawAntes); this.vy = salto ? 0 : mezcla(this.vy || 0, vy, 0.5); this.yawAntes = this.yaw;
    const vx = salto ? 0 : x - this.xAntes, vz = salto ? 0 : z - this.zAntes; this.xAntes = x; this.zAntes = z; const av = Math.hypot(vx, vz) < 0.2 ? 10 : 0, luego = [[0.4, 0], [0.8, 0], [1, 0], [0.5, 1], [0, 1]].filter(q => q[0] ? Math.abs(this.vy) > 0.004 : av && (vx || vz)).map(([q, w]) => ({ yaw: this.yaw + acota(this.vy * 24 * q, -1.4 * q, 1.4 * q), dx: vx * av * w, dz: vz * av * w, q: Math.max(q, w * 0.6) }));
    const futuro = Math.min(9, ...luego.map(l => this.alcance([piv0[0] + l.dx, piv0[1], piv0[2] + l.dz], this.hacia(l.yaw, this.beta), meta, esc)));
    if (libre0 < 1.75 || futuro < 1.5) this.apretada = true; else if (Math.min(libre0, futuro) > Math.min(2.6, meta - 0.1)) this.apretada = false;
    this.aprieto = salto ? (this.apretada ? 1 : 0) : acota(this.aprieto + (this.apretada ? libre0 < 1.2 ? 0.09 : 0.06 : -0.02), 0, 1);
    const s = suave(this.aprieto), piv = [piv0[0], piv0[1] + s * 1.35, piv0[2]];
    /* Sobre un muro bajo basta una inclinación suave, porque el muro se vuelve translúcido; entre casas hay que mirar desde arriba */
    if (this.aprieto > 0) { const d6 = this.hacia(this.yaw, 0.36), alta = [piv0[0], piv0[1] + 1.35, piv0[2]], cabe = this.alcance(alta, d6, 3.1, esc) >= 3 && this.seVen(v3.suma(alta, d6, 3.1), [x, y + 1, z], esc, false), q = cabe ? 0.36 : 0.98; this.inclina = salto || s < 0.02 || !Number.isFinite(this.inclina) ? q : this.inclina + acota(q - this.inclina, -0.012, 0.055); }
    const beta = mezcla(this.beta, Math.max(this.beta, this.inclina ?? 0.98), s), llano = suave((0.98 - (this.inclina ?? 0.98)) / 0.62), max = mezcla(meta, Math.min(meta, mezcla(2.7, 3.1, llano)), s), dir = this.hacia(this.yaw, beta);
    /* Bigotes: miran a los lados y acercan la cámara antes de llegar a una esquina */
    let quiere = this.alcance(piv, dir, max, esc); const tope = quiere;
    for (const [g, q] of [[-0.16, 0.5], [0.16, 0.5], [-0.36, 1.3], [0.36, 1.3]]) quiere = Math.min(quiere, this.alcance(piv, this.hacia(this.yaw + g, beta), max, esc) + q);
    for (const l of luego) quiere = Math.min(quiere, this.alcance([piv[0] + l.dx, piv[1], piv[2] + l.dz], this.hacia(l.yaw, beta), max, esc) + l.q * 0.2);
    const previa = this.dist; if (salto) this.dist = quiere; else this.dist += Math.max(-0.3, (quiere - this.dist) * (quiere < this.dist ? 0.28 : 0.035));
    if (this.dist > tope) { /* Entra rápido, pero por pasos, siempre que ese punto no quede dentro de algo */
      const paso = Math.max(tope, Math.min(this.dist, previa - 0.34)), q = v3.suma(piv, dir, paso); this.dist = !salto && paso > tope && q[1] > esc.alto(q[0], q[2]) + 0.12 && !esc.col3.some(c => dentroDe(c, q[0], q[1], q[2], 0.2)) ? paso : tope; }
    const d = Math.max(0.35, this.dist);
    this.libreDist = d; const ojo = this.sinTronco(v3.suma(piv, dir, d), esc);
    /* Ningún paso mueve la vista de golpe: si el salto es grande lo reparte, siempre que el punto intermedio esté libre */
    if (!salto && !this.corte) { const l = Math.hypot(ojo[0] - this.ojo[0], ojo[1] - this.ojo[1], ojo[2] - this.ojo[2]), tope2 = 0.42 + Math.abs(vy) * d; if (l > tope2) { const q = this.ojo.map((v, i) => v + (ojo[i] - v) * tope2 / l); if (q[1] > esc.alto(q[0], q[2]) + 0.12 && !esc.col3.some(c => dentroDe(c, q[0], q[1], q[2], 0.1))) { ojo[0] = q[0]; ojo[1] = q[1]; ojo[2] = q[2]; } } }
    /* Hacia dónde mira: con objetivo fijado, a un punto entre los dos */
    let mira = [piv0[0], piv0[1] + 0.12 - s * mezcla(0.35, -0.12, llano), piv0[2]];
    if (o) { const [ox, oz] = mundoDe(o), l = Math.hypot(ox - x, oz - z), q = 0.42 * Math.min(1, 5 / l) * (1 - s * 0.6); mira = [mezcla(mira[0], ox, q), mezcla(mira[1], esc.alto(ox, oz) + (o.mount ? 1.4 : 0.85), q), mezcla(mira[2], oz, q)]; }
    /* Muy cerca, la vista baja hacia Lautaro para que no salga del cuadro */
    const pega = acota((2.3 - d) / 1.1, 0, 1) * 0.85; if (pega > 0) mira = [mezcla(mira[0], x, pega), mezcla(mira[1], y + (p.mount ? 1.4 : 0.95), pega), mezcla(mira[2], z, pega)];
    if (salto) { this.mira = mira; this.ojo = ojo; } else { this.mira = this.mira.map((m, i) => m + (mira[i] - m) * (0.2 + pega * 0.25)); this.ojo = ojo; }
    this.fov += (FOV - this.fov) * (salto ? 1 : 0.1);
  },

  /* Plano de quien habla, siempre del mismo lado de la línea que une a los dos */
  conversacion(esc) {
    const d = game.dialog, pag = d && d.pages[d.page]; if (!pag) return false;
    if (this.charla !== d) { this.charla = d; const c = conversador(); this.ladoCharla = 0; if (c) { const [ax, az] = mundoDe(game.player), [bx, bz] = mundoDe(c), ex = bx - ax, ez = bz - az; this.ladoCharla = ex * (this.ojo[2] - az) - ez * (this.ojo[0] - ax) > 0 ? 1 : -1; } }
    const quien = hablante(pag), clave = quien ? 'habla:' + (quien === game.player ? 'L' : quien.id || quien.look) : 'narra';
    if (!quien) { if (this.plano.startsWith('habla')) return true; if (this.plano === 'portada' || this.plano === '') this.reiniciar(esc); this.plano = 'narra'; this.seguir(esc, false); return true; }
    if (this.plano === clave) return true;
    const otro = quien === game.player ? conversador() : game.player; if (!otro) return false;
    const [qx, qz] = mundoDe(quien), [ox, oz] = mundoDe(otro), l = Math.hypot(qx - ox, qz - oz) || 1, u = [(qx - ox) / l, (qz - oz) / l], eq = escalaDe(quien), eo = escalaDe(otro), cab = [qx, esc.alto(qx, qz) + 1.24 * eq + (quien.mount ? 0.5 : 0), qz], hombro = [ox, esc.alto(ox, oz) + 1.2 * eo + (otro.mount ? 0.5 : 0), oz];
    /* El signo se invierte al cambiar de hablante porque también se invierte la línea */
    const s = (this.ladoCharla || 1) * (quien === game.player ? 1 : -1), n = [u[1] * s, -u[0] * s];
    const planos = [[1.15, 0.62, 0.22], [0.75, 0.95, 0.12], [0.2, 1.35, 0.1], [-0.35, 1.25, 0.08], [1.5, 0.4, 0.7], [0.4, 0.8, 0.9]];
    for (const [atras, lado, sube] of planos) {
      const ojo = [ox - u[0] * atras + n[0] * lado, 0, oz - u[1] * atras + n[1] * lado]; ojo[1] = Math.max(esc.alto(ojo[0], ojo[2]) + 0.5, Math.max(hombro[1], cab[1]) + sube);
      if (esc.col3.some(c => dentroDe(c, ojo[0], ojo[1], ojo[2], 0.24)) || !this.seVen(ojo, cab, esc) || !this.seVen(ojo, hombro, esc)) continue;
      this.ojo = ojo; this.mira = [cab[0] - n[0] * 0.12, cab[1] - 0.16, cab[2] - n[1] * 0.12]; this.fov = 0.82; this.plano = clave; return true;
    }
    return false;
  },
  /* Cruce del río: detrás del caballo, mirando corriente arriba, con todos los carriles a la vista */
  rio(esc, salto) {
    const [x, z] = mundoDe(game.player), k = salto ? 1 : 0.1, cz = mezcla(z, 4.5, 0.45); this.riz = salto ? cz : this.riz + (cz - this.riz) * k; this.rix = salto ? x : this.rix + (x - this.rix) * k;
    this.yaw = Math.PI / 2; this.ref = null; this.ojo = [this.rix - 5.0, 3.1, this.riz]; this.mira = [this.rix + 3.2, 0.1, mezcla(this.riz, 4.5, 0.3)]; this.fov = 0.98; this.piv = [x, 1, z];
  },
  /* Prueba del tronco: de frente, con el oriente detrás para ver aclarar el cielo */
  ritmo(esc) {
    const [x, z] = mundoDe(game.player), y = esc.alto(x, z), a = Math.sin(game.ts.t * 0.004) * 0.3 - 0.12, dir = v3.uni([Math.sin(a), 0.1, Math.cos(a)]), piv = [x, y + 0.95, z], d = this.alcance(piv, dir, 3.5, esc);
    this.yaw = -a; this.ojo = v3.suma(piv, dir, d); this.mira = [x, y + 1.12, z]; this.fov = 0.86; this.piv = [x, y + 1.15, z];
  },
  /* Vista de la portada: la aldea al amanecer frente al volcán */
  portada(esc) {
    const t = game.frame / 60, p = PORTADA.camara, x = p.ojo[0] + Math.sin(t * 0.13) * 0.35, z = p.ojo[2] + Math.cos(t * 0.1) * 0.15;
    this.ojo = [x, esc.alto(x, z) + p.ojo[1] + Math.sin(t * 0.17) * 0.05, z]; this.mira = [...p.mira]; this.fov = p.fov;
  },
  /* Presentación de un jefe: plano bajo que sube por la figura mientras gira a su alrededor */
  presentar(esc) {
    const { a, t } = presenta, [x, z] = mundoDe(a), y = esc.alto(x, z), g0 = giroDe(a), m = a.mount, e = escalaDe(a), q = suave(t / DURA_PRESENTA), largo = (m ? 4.3 : 2.9) * e, piv = [x, y + (m ? 1.35 : 0.75) * e, z], dir = g => { const v = [Math.sin(g), 0.16, Math.cos(g)]; return v3.uni(v); };
    if (presenta.g === undefined) { let mejor = null; for (const d of [0.55, -0.55, 0.15, 1.1, -1.1, 1.7, -1.7, 2.6]) { const l = Math.min(this.alcance(piv, dir(g0 + d), largo, esc), this.alcance(piv, dir(g0 + d - 0.35), largo, esc)); if (!mejor || l > mejor.l + 0.3) mejor = { l, g: g0 + d }; } presenta.g = mejor.g; }
    const u = dir(presenta.g - q * 0.35), d = Math.max(0.9, this.alcance(piv, u, largo, esc)); this.ojo = v3.suma(piv, u, d); this.mira = [x, y + mezcla(m ? 1.1 : 0.62, m ? 1.6 : 1.02, q) * e, z]; this.fov = 0.78;
  },
  matriz() {
    /* Red de seguridad: si algún cálculo fallara, la vista vuelve detrás de Lautaro en vez de perder el mundo */
    if (![...this.ojo, ...this.mira, this.yaw, this.fov].every(Number.isFinite)) { this.fallas = (this.fallas || 0) + 1; this.yaw = 0; this.beta = ALTURA_BASE; this.inclina = undefined; this.fov = FOV; this.vy = 0; this.yawAntes = 0; if (game.player && !this.salvando) { this.salvando = true; const [x, z] = mundoDe(game.player); this.xAntes = x; this.zAntes = z; this.reiniciar(escena); this.salvando = false; } }
    let [x, y, z] = this.ojo; if (game.shake > 0 && game.state === 'PLAYING') { y += Math.sin(game.shake * 2.6) * 0.035; x += Math.cos(game.shake * 3.1) * 0.03; }
    const ade = v3.uni(v3.resta(this.mira, [x, y, z])), der = v3.uni(v3.cruz(ade, [0, 1, 0])), arr = v3.cruz(der, ade), o = [x, y, z];
    const V = [der[0], arr[0], -ade[0], 0, der[1], arr[1], -ade[1], 0, der[2], arr[2], -ade[2], 0, -v3.punto(der, o), -v3.punto(arr, o), v3.punto(ade, o), 1];
    Object.assign(this, { der, arr, ade, real: o, vp: multiplica(perspectiva(this.fov, 4 / 3, 0.12, 90), V), rumbo: Math.atan2(ade[0], -ade[2]) });
  },
  /* Punto del mundo a pantalla de 320x240; w negativo si queda detrás */
  proyecta(p) { const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], q = Math.abs(w) < 1e-4 ? 1e-4 : w; return { x: 160 + 160 * (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / q, y: 120 - 120 * (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / q, w }; },
  /* ¿Una esfera entra en el cuadro? */
  enCuadro(x, y, z, r) {
    const d = [x - this.real[0], y - this.real[1], z - this.real[2]], f = v3.punto(d, this.ade); if (f < -r) return false;
    const tv = Math.tan(this.fov / 2), th = tv * 4 / 3; return Math.abs(v3.punto(d, this.der)) < f * th + r * Math.hypot(1, th) && Math.abs(v3.punto(d, this.arr)) < f * tv + r * Math.hypot(1, tv);
  }
};
const PORTADA = { camara: { ojo: [8.75, 1.2, 12.5], mira: [14.2, 2.35, 7.9], fov: 0.95 } };

/* ---------- Presentación de cada jefe, solo la primera vez ---------- */
const DURA_PRESENTA = 140, LEMA = { Tucapel: 'El que no conoce el miedo', Rengo: 'Los brazos más fuertes de Arauco', 'Gómez de Almagro': 'Los Catorce de la Fama', 'Pedro de Valdivia': 'Gobernador de Chile', 'Francisco de Villagra': 'El que vuelve siempre', 'Capitán': 'Oficial del rey' };
let presenta = null, jefesVistos = []; try { jefesVistos = JSON.parse(localStorage.getItem('lautaro-64-jefes') || '[]'); } catch { /* sin almacenamiento: se presentan otra vez */ }
/* Detiene el juego mientras dura. Devuelve true si este paso le pertenece */
function pasoPresentar() {
  if (!presenta) {
    if (game.state !== 'PLAYING' || game.fade || game.dying > 0 || claveEscena === 'portada') return false; const a = game.actors.find(o => o.boss && o.hp > 0 && o.name && !jefesVistos.includes(o.name)); if (!a) return false;
    presenta = { a, t: 0 }; jefesVistos.push(a.name); try { localStorage.setItem('lautaro-64-jefes', JSON.stringify(jefesVistos)); } catch { /* igual se recuerda en esta sesión */ } tone(196, 98, 0.5, 0.3); tone(147, 73, 0.6, 0.3, 0.12);
  }
  const salta = presenta.t > 20 && (hit('ok') || hit('attack') || hit('menu')); input.pressed.clear(); if (++presenta.t >= DURA_PRESENTA || salta || !game.actors.includes(presenta.a)) { presenta = null; return false; } return true;
}
/* ---------- Quién habla con quién ---------- */
const escalaDe = e => (e && GENTE[e.look] && GENTE[e.look].esc) || 1;
const lookDe = quien => quien === 'Ñancu' && game.chapter === 0 ? 'nino' : WHO[quien];
/* Persona con la que Lautaro conversa ahora */
function conversador() {
  const d = game.dialog; if (!d) return null;
  if (d.otro !== undefined) return d.otro;
  const nombres = d.pages.map(p => p.who).filter(w => w && w !== 'Lautaro'), look = nombres.length ? lookDe(nombres[0]) : null, p = game.player;
  const cand = [...game.npcs, ...game.actors.filter(a => a.mate || a.team === 'hero' && a !== p)].filter(n => n.look === look && !n.flat && dist(n, p) < 60).sort((a, b) => dist(a, p) - dist(b, p));
  d.otro = cand[0] || (look === null && d.pages.length === 1 ? game.actors.find(a => a.mate && dist(a, p) < 26) : null) || null;
  return d.otro;
}
/* Personaje visible que dice la frase, o null si es narración */
function hablante(pag) {
  if (!pag.who) return null;
  const otro = conversador(); if (pag.who === 'Lautaro') return otro ? game.player : null;
  const look = lookDe(pag.who); if (otro && otro.look === look) return otro;
  if (invitado && invitado.look === look) return invitado;
  return game.npcs.find(n => n.look === look && dist(n, game.player) < 60) || null;
}

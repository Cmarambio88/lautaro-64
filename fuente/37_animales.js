/* ==================== Caballos y fieras: modelos, esqueletos y pasos ====================
   Miran hacia +z. 1 unidad = 1 casilla. El caballo tiene 18 huesos: cuerpo, cuello, cabeza, cuatro patas de tres tramos y cola */
const HC = { PEL: 0, PEC: 1, CUE: 2, CAB: 3, DD: 4, DD2: 5, DD3: 6, DI: 7, DI2: 8, DI3: 9, TD: 10, TD2: 11, TD3: 12, TI: 13, TI2: 14, TI3: 15, CO1: 16, CO2: 17 };
const CABALLO = {
  piv: [[0, 0.95, -0.28], [0, 0.95, 0.12], [0, 1.02, 0.36], [0, 1.43, 0.64], [-0.115, 0.76, 0.3], [-0.115, 0.44, 0.3], [-0.115, 0.13, 0.3], [0.115, 0.76, 0.3], [0.115, 0.44, 0.3], [0.115, 0.13, 0.3], [-0.125, 0.86, -0.38], [-0.125, 0.47, -0.47], [-0.125, 0.13, -0.44], [0.125, 0.86, -0.38], [0.125, 0.47, -0.47], [0.125, 0.13, -0.44], [0, 1.06, -0.56], [0, 0.8, -0.67]],
  padre: [-1, 0, 1, 2, 1, 4, 5, 1, 7, 8, 0, 10, 11, 0, 13, 14, 0, 16]
};
const PELAJES = {
  cafe: { c: '#b07448', claro: '#c88c5c', osc: '#583828', crin: '#3c2c30', casco: '#403438', lucero: 1 },
  overo: { c: '#ffffff', claro: '#ffffff', osc: '#e8dccc', crin: '#74503c', casco: '#584844', tex: 'manchas' },
  negro: { c: '#5c5c78', claro: '#6c6c88', osc: '#34344a', crin: '#202028', casco: '#302830' },
  bayo: { c: '#d8b070', claro: '#e8c488', osc: '#58422c', crin: '#4c3828', casco: '#403438' }
};
/* apero: libre (suelto), pelero (manta tejida y riendas de cuero), silla (montura española), gala (silla y gualdrapa) */
function caballo(capa = 'cafe', apero = 'libre') {
  const m = new Malla(), k = PELAJES[capa], t = { tex: TX[k.tex || 'pelaje'], ru: 2, rv: 1.6 }, br = M.LUZ | M.BRILLO, P = (z, rx, ra, rb, cy, h, c = k.c) => ({ y: z, x: rx, z: ra, zb: rb, cz: cy, h, c });
  m.tuboZ(apero === 'libre' ? 9 : 8, [P(-0.62, 0, 0, 0, 0.94, 0), P(-0.57, 0.12, 0.12, 0.16, 0.95, 0), P(-0.42, 0.2, 0.19, 0.24, 0.93, 0, k.claro), P(-0.16, 0.2, 0.16, 0.24, 0.93, 0, k.claro), P(0.1, 0.205, 0.16, 0.255, 0.93, 1, k.claro), P(0.3, 0.185, 0.2, 0.22, 0.93, 1), P(0.44, 0.115, 0.15, 0.15, 0.95, 1), P(0.49, 0, 0, 0, 0.96, 1)], t);
  /* Cuello y cabeza */
  let v0 = m.v.length; m.barra([0, 0.98, 0.3], [0, 1.25, 0.52], 0.2, 0.14, 6, { ...t, c0: k.c, h0: 1, h1: 2 }); m.barra([0, 1.25, 0.52], [0, 1.45, 0.645], 0.14, 0.1, 6, { ...t, c0: k.c, h0: 2, h1: 3 }); m.ajustar(v0, v => { v.p[0] *= 0.66; });
  v0 = m.v.length; m.barra([0, 1.5, 0.58], [0, 1.41, 0.74], 0.08, 0.105, 6, { ...t, c0: k.c, h0: 3 }); m.barra([0, 1.41, 0.74], [0, 1.24, 0.93], 0.105, 0.07, 6, { ...t, c0: k.c, h0: 3 }); m.barra([0, 1.24, 0.93], [0, 1.17, 1.0], 0.07, 0.06, 6, { ...t, c0: k.osc, h0: 3, tapa: true });
  m.ajustar(v0, v => { v.p[0] *= 0.8; if (k.lucero && Math.abs(v.p[0]) < 0.03 && v.p[2] > 0.76 && v.p[1] > 1.3) v.c = [1.3, 1.25, 1.2, 1]; });
  for (const s of [-1, 1]) { m.barra([0.045 * s, 1.52, 0.6], [0.062 * s, 1.67, 0.6], 0.034, 0, 4, { ...t, c0: k.c, c1: k.osc, h0: 3 }); m.hueso = 3; m.caja(0.077 * s, 1.41, 0.745, 0.022, 0.042, 0.046, '#1c1418', { tex: TX.piel, k: 0.7 }); }
  /* Crin y copete */
  const crin = [[0, 1.08, 0.2], [0, 1.26, 0.34], [0, 1.44, 0.48], [0, 1.57, 0.58]]; for (let j = 0; j < 3; j++) { v0 = m.v.length; m.barra(crin[j], crin[j + 1], [0.07, 0.1, 0.09][j], [0.1, 0.09, 0.05][j], 4, { tex: TX.pelo, c0: k.crin, h0: j ? 2 : 1, h1: j < 2 ? 2 : 3 }); m.ajustar(v0, v => { v.p[0] *= 0.42; }); }
  m.barra([0, 1.56, 0.6], [0.01, 1.42, 0.76], 0.045, 0, 4, { tex: TX.pelo, c0: k.crin, h0: 3 });
  /* Patas: tres tramos y casco */
  for (const [b, x] of [[4, -0.115], [7, 0.115]]) { m.tubo(5, [{ y: 0.1, x: 0.034, z: 0.038, cx: x, cz: 0.3, h: b + 2, c: k.osc }, { y: 0.17, x: 0.03, z: 0.034, cx: x, cz: 0.3, h: b + 1, c: k.osc }, { y: 0.44, x: 0.043, z: 0.05, cx: x, cz: 0.305, h: b + 1, c: k.osc }, { y: 0.66, x: 0.066, z: 0.085, cx: x, cz: 0.3, h: b, c: k.c }, { y: 0.92, x: 0.06, z: 0.12, cx: x * 0.95, cz: 0.28, h: b, c: k.c }], t); m.tubo(5, [{ y: 0, x: 0.062, z: 0.074, cx: x, cz: 0.318, h: b + 2, c: k.casco }, { y: 0.105, x: 0.042, z: 0.048, cx: x, cz: 0.302, h: b + 2, c: col(k.casco, 1.3) }], { tex: TX.piel }); }
  for (const [b, x] of [[10, -0.125], [13, 0.125]]) { m.tubo(5, [{ y: 0.1, x: 0.035, z: 0.04, cx: x, cz: -0.44, h: b + 2, c: k.osc }, { y: 0.17, x: 0.031, z: 0.036, cx: x, cz: -0.445, h: b + 1, c: k.osc }, { y: 0.47, x: 0.045, z: 0.06, cx: x, cz: -0.475, h: b + 1, c: k.osc }, { y: 0.68, x: 0.076, z: 0.11, cx: x, cz: -0.4, h: b, c: k.c }, { y: 0.98, x: 0.075, z: 0.165, cx: x * 0.9, cz: -0.38, h: b, c: k.c }], t); m.tubo(5, [{ y: 0, x: 0.062, z: 0.074, cx: x, cz: -0.422, h: b + 2, c: k.casco }, { y: 0.105, x: 0.043, z: 0.05, cx: x, cz: -0.438, h: b + 2, c: col(k.casco, 1.3) }], { tex: TX.piel }); }
  m.barra([0, 1.05, -0.57], [0, 0.84, -0.69], 0.04, 0.075, apero === 'libre' ? 6 : 5, { tex: TX.pelo, c0: k.crin, h0: 16, h1: 17 }); m.barra([0, 0.84, -0.69], [0, 0.42, -0.72], 0.075, 0.018, apero === 'libre' ? 6 : 5, { tex: TX.pelo, c0: k.crin, h0: 17 });
  /* Aperos */
  const manta = (y, z0, z1, ex, tex, c, vz = 1, ar = 3.7) => { const v1 = m.v.length, i1 = m.i.length; m.tubo(8, [{ y: z0, x: 0.2 + ex, z: 0.165 + ex, c, h: 0, v: 0 }, { y: z1, x: 0.205 + ex, z: 0.165 + ex, c, h: 1, v: vz }], { tex, ru: 3, desde: -ar / 2, arco: ar }); for (let q = v1; q < m.v.length; q++) { const p = m.v[q].p, baja = p[2] < -0.02; m.v[q].p = [-p[0] * (baja ? 1.06 : 1), y + (baja ? p[2] * 1.5 : p[2]), p[1]]; } m.normales(v1, i1); };
  if (apero !== 'libre') {
    const cu = apero === 'pelero' ? '#8c5030' : '#583428', oro = '#e8c050';
    if (apero === 'gala') { const c = capa === 'negro' ? '#d86820' : '#b83048'; for (const [z0, z1, h] of [[-0.55, -0.22, 0], [0.16, 0.4, 1]]) { const v1 = m.v.length, i1 = m.i.length; m.tubo(8, [{ y: z0, x: 0.225, z: 0.21, c, h }, { y: z1, x: 0.225, z: 0.21, c, h }], { tex: TX.tela, ru: 5, rv: 3, desde: -1.95, arco: 3.9 }); for (let q = v1; q < m.v.length; q++) { const p = m.v[q].p, b = p[2] < 0.02; m.v[q].p = [-p[0] * (b ? 1.12 : 1), 0.945 + (b ? p[2] * 3.4 - 0.05 : p[2]), p[1]]; if (b) m.v[q].c = [...col(oro), 1]; } m.normales(v1, i1); } }
    manta(0.935, -0.24, 0.16, 0.014, apero === 'pelero' ? TX.guardaRoja : TX.tela, apero === 'pelero' ? '#ffffff' : apero === 'gala' ? '#e8d8b0' : '#a83038', apero === 'pelero' ? 2 : 1);
    m.tubo(6, [{ y: 0.0, x: 0.22, z: 0.265, c: cu, h: 1 }, { y: 0.05, x: 0.22, z: 0.265, c: cu, h: 1 }], { tex: TX.cuero, ru: 5, desde: 1.9, arco: 2.5 }); { const n = 14; for (let q = m.v.length - n; q < m.v.length; q++) { const p = m.v[q].p; m.v[q].p = [-p[0], 0.93 + p[2], p[1]]; } }
    if (apero !== 'pelero') { m.hueso = 0; v0 = m.v.length; m.caja(0, 1.095, -0.04, 0.2, 0.045, 0.3, cu, { tex: TX.cuero, k: 0.8, kz: 0.95 }); m.hueso = 1; m.barra([0, 1.1, 0.1], [0, 1.24, 0.14], 0.07, 0.045, 5, { tex: TX.cuero, c0: cu, tapa: true }); m.hueso = 0; m.barra([0, 1.1, -0.2], [0, 1.24, -0.25], 0.11, 0.095, 5, { tex: TX.cuero, c0: cu, tapa: true }); }
    m.hueso = 1; for (const s of [-1, 1]) { m.barra([0.205 * s, 1.0, 0.03], [0.25 * s, 0.68, 0.05], 0.014, 0.012, 3, { tex: TX.cuero, c0: cu }); if (apero !== 'pelero') m.caja(0.255 * s, 0.63, 0.05, 0.09, 0.025, 0.09, '#b8bcc8', { tex: TX.metal, modo: br }); else m.barra([0.25 * s, 0.68, 0.0], [0.25 * s, 0.66, 0.1], 0.016, 0.016, 3, { tex: TX.cuero, c0: cu }); }
    /* Cabezada y riendas */
    m.barra([0, 1.275, 0.89], [0, 1.245, 0.925], 0.079, 0.075, 6, { tex: TX.cuero, c0: apero === 'gala' ? oro : cu, h0: 3 }); for (const s of [-1, 1]) { m.barra([0.064 * s, 1.27, 0.9], [0.068 * s, 1.5, 0.63], 0.009, 0.009, 3, { tex: TX.cuero, c0: cu, h0: 3 }); m.barra([0.07 * s, 1.24, 0.9], [0.05 * s, 1.3, 0.24], 0.008, 0.008, 3, { tex: TX.cuero, c0: cu, h0: 3, h1: 1 }); }
  }
  m.esq = CABALLO; return m;
}

/* ---------- Poses del caballo ---------- */
function poseH(o) { const p = new Float32Array(POSE); for (const k in o) if (k in HC) p.set(o[k], HC[k] * 3); if (o.pos) p.set(o.pos, 54); return p; }
const clipH = (n, bucle, f) => ({ n, bucle, claves: Array.from({ length: n }, (_, k) => poseH(f(k / (bucle ? n : n - 1)))) });
/* Una pata delantera o trasera en la fase f: vuela mientras el coseno es positivo. La rodilla dobla hacia atrás y el corvejón hacia adelante */
const manoH = (b, f, A, K, base = 0) => { const v = Math.max(0, C2(f)) ** 1.2; return { [b]: [base - A * S2(f), 0, 0], [b + '2']: [K * v, 0, 0], [b + '3']: [K * 0.75 * v, 0, 0] }; };
const patalH = (b, f, A, K, base = 0) => { const v = Math.max(0, C2(f)) ** 1.2; return { [b]: [base - A * S2(f) - K * 0.28 * v, 0, 0], [b + '2']: [K * 0.95 * v, 0, 0], [b + '3']: [K * 0.4 * v - 0.1, 0, 0] }; };
const CLIPS_CABALLO = {
  quieto: clipH(48, true, f => ({ CUE: [0.1 + S2(f) * 0.05, S2(f) * 0.05, 0], CAB: [0.06 + S2(f * 2) * 0.04, S2(f) * 0.08, 0], CO1: [0.05, S2(f * 3) * 0.22, 0], CO2: [0, S2(f * 3 - 0.1) * 0.3, 0], TD: [0.0, 0, 0], TI: [-0.12, 0, 0], TI2: [0.22, 0, 0], TI3: [0.25, 0, 0], pos: [0, S2(f) * 0.004 - 0.004, 0] })),
  /* Cuatro tiempos: trasera izquierda, delantera izquierda, trasera derecha, delantera derecha */
  paso: clipH(16, true, f => ({ PEL: [0.015 * C2(f * 2), 0, 0.025 * S2(f)], CUE: [0.08 + 0.07 * C2(f * 2), 0, 0], CAB: [0.05, 0, 0], ...patalH('TI', f, 0.34, 0.5), ...manoH('DI', f - 0.25, 0.34, 0.6), ...patalH('TD', f - 0.5, 0.34, 0.5), ...manoH('DD', f - 0.75, 0.34, 0.6), CO1: [0.05, 0.12 * S2(f), 0], CO2: [0, 0.18 * S2(f - 0.1), 0], pos: [0, 0.008 * C2(f * 2) - 0.008, 0] })),
  /* Dos tiempos en diagonal, con salto entre uno y otro */
  trote: clipH(12, true, f => ({ CUE: [-0.06 + 0.03 * C2(f * 2), 0, 0], CAB: [0.12, 0, 0], ...patalH('TI', f, 0.44, 0.85), ...manoH('DD', f, 0.46, 1.15), ...patalH('TD', f - 0.5, 0.44, 0.85), ...manoH('DI', f - 0.5, 0.46, 1.15), CO1: [-0.35, 0.08 * S2(f), 0], CO2: [-0.15, 0.12 * S2(f), 0], pos: [0, 0.035 * C2(f * 2 - 0.12) - 0.005, 0] })),
  /* Tres tiempos: el cuerpo cabecea y las patas se recogen juntas bajo el vientre */
  galope: clipH(12, true, f => ({ PEL: [0.13 * S2(f + 0.05), 0, 0], PEC: [-0.05 * S2(f), 0, 0], CUE: [0.3 - 0.16 * S2(f + 0.05), 0, 0], CAB: [-0.18 + 0.08 * S2(f), 0, 0], ...patalH('TD', f, 0.78, 1.1, -0.06), ...patalH('TI', f - 0.13, 0.78, 1.1, -0.06), ...manoH('DD', f - 0.42, 0.82, 1.45, -0.05), ...manoH('DI', f - 0.55, 0.82, 1.45, -0.05), CO1: [-0.75, 0.05 * S2(f), 0], CO2: [-0.3 + 0.2 * C2(f), 0, 0], pos: [0, 0.055 * C2(f - 0.2), 0] })),
  /* Se alza de manos antes de cargar */
  alzado: clipH(14, false, f => { const q = Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.62) / 0.93, b = S2(f * 1.6); return { PEL: [-0.72 * q, 0, 0], PEC: [-0.1 * q, 0, 0], CUE: [0.35 * q, 0, 0], CAB: [0.3 * q, 0, 0], DD: [-0.55 * q + 0.3 * b * q, 0, 0], DD2: [1.5 * q, 0, 0], DD3: [0.8 * q, 0, 0], DI: [-0.75 * q - 0.3 * b * q, 0, 0], DI2: [1.25 * q, 0, 0], DI3: [0.8 * q, 0, 0], TD: [0.42 * q, 0, 0], TD2: [0.42 * q, 0, 0], TD3: [-0.1 * q, 0, 0], TI: [0.62 * q, 0, 0], TI2: [0.3 * q, 0, 0], CO1: [0.45 * q, 0, 0], pos: [0, -0.075 * q, -0.1 * q] }; }),
  /* Frena: se sienta sobre las patas traseras y baja la cabeza */
  frena: clipH(10, false, f => { const q = Math.sin(f * Math.PI); return { PEL: [-0.14 * q, 0, 0], CUE: [-0.2 * q, 0, 0], CAB: [0.35 * q, 0, 0], ...{ DD: [-0.5 * q, 0, 0], DI: [-0.35 * q, 0, 0], TD: [-0.35 * q, 0, 0], TD2: [0.3 * q, 0, 0], TI: [-0.45 * q, 0, 0], TI2: [0.35 * q, 0, 0] }, pos: [0, -0.05 * q, 0] }; }),
  cansado: clipH(40, true, f => ({ CUE: [0.55 + S2(f) * 0.04, 0, 0], CAB: [0.35, 0, 0], PEC: [S2(f * 2) * 0.012, 0, 0], TI: [-0.12, 0, 0], TI2: [0.22, 0, 0], TI3: [0.25, 0, 0], CO1: [0.05, S2(f * 2) * 0.12, 0], pos: [0, S2(f * 2) * 0.006 - 0.006, 0] }))
};
/* Punto de la silla en el modelo, y largo de cada zancada en casillas */
const SILLA = [0, 1.1, -0.05], ZANCADA = { paso: 1.55, trote: 2.3, galope: 3.5 };

/* ---------- Puma: cuerpo largo y bajo, cabeza chica y cola gruesa ---------- */
const PUMA = {
  piv: [[0, 0.36, -0.2], [0, 0.36, 0.14], [0, 0.4, 0.3], [0, 0.47, 0.38], [-0.075, 0.33, 0.2], [-0.075, 0.17, 0.19], [0.075, 0.33, 0.2], [0.075, 0.17, 0.19], [-0.075, 0.35, -0.26], [-0.075, 0.18, -0.31], [0.075, 0.35, -0.26], [0.075, 0.18, -0.31], [0, 0.4, -0.36], [0, 0.32, -0.6], [0, 0.45, 0.45], [-0.05, 0.54, 0.38], [0.05, 0.54, 0.38], [0, 0, 0]],
  padre: PERRO.padre
};
function puma() {
  const m = new Malla(), c = '#e0a864', cl = '#f4dcb4', osc = '#584034', t = { tex: TX.pelaje, ru: 2, rv: 2 }, P = (z, rx, ra, rb, cy, h, k = c) => ({ y: z, x: rx, z: ra, zb: rb, cz: cy, h, c: k });
  m.tuboZ(6, [P(-0.42, 0, 0, 0, 0.36, 0), P(-0.37, 0.085, 0.085, 0.09, 0.36, 0), P(-0.18, 0.102, 0.092, 0.1, 0.36, 0), P(0.2, 0.108, 0.105, 0.115, 0.36, 1), P(0.31, 0.075, 0.085, 0.09, 0.38, 1), P(0.36, 0, 0, 0, 0.4, 1)], t);
  m.ajustar(0, v => { if (v.p[1] < 0.3) v.c = [...col(cl), 1]; });
  m.barra([0, 0.4, 0.24], [0, 0.48, 0.39], 0.088, 0.078, 6, { ...t, c0: c, h0: 1, h1: 3 });
  let v0 = m.v.length; m.tuboZ(6, [P(0.33, 0, 0, 0, 0.485, 3), P(0.355, 0.07, 0.06, 0.06, 0.485, 3), P(0.43, 0.094, 0.084, 0.076, 0.485, 3), P(0.485, 0.078, 0.06, 0.056, 0.474, 3), P(0.52, 0.05, 0.036, 0.04, 0.456, 3), P(0.532, 0, 0, 0, 0.456, 3)], t); m.ajustar(v0, v => { if (v.p[2] > 0.5 || v.p[1] < 0.44) v.c = [...col(cl), 1]; });
  m.hueso = 3; m.barra([0, 0.468, 0.5], [0, 0.466, 0.545], 0.026, 0.012, 3, { tex: TX.piel, c0: '#a05048', tapa: true }); for (const s of [-1, 1]) { m.barra([0.044 * s, 0.496, 0.47], [0.05 * s, 0.497, 0.5], 0.022, 0.014, 3, { tex: TX.piel, c0: '#e8d048', c1: '#e8d048', tapa: true }); const h = s < 0 ? 15 : 16; m.barra([0.052 * s, 0.535, 0.395], [0.07 * s, 0.592, 0.385], 0.036, 0.012, 3, { ...t, c0: osc, h0: h, tapa: true }); }
  m.hueso = 14; m.caja(0, 0.409, 0.46, 0.062, 0.02, 0.1, cl, { tex: TX.pelaje, kz: 0.9, abajo: true });
  for (const [b, x, z] of [[4, -0.075, 0.2], [6, 0.075, 0.2]]) { m.tubo(4, [{ y: 0.03, x: 0.03, z: 0.032, cx: x, cz: z - 0.01, h: b + 1, c }, { y: 0.17, x: 0.034, z: 0.038, cx: x, cz: z - 0.012, h: b + 1, c }, { y: 0.38, x: 0.05, z: 0.07, cx: x, cz: z, h: b, c }], t); m.hueso = b + 1; m.caja(x, 0, z + 0.012, 0.076, 0.042, 0.1, cl, { tex: TX.pelaje, k: 0.8 }); }
  for (const [b, x] of [[8, -0.075], [10, 0.075]]) { m.tubo(4, [{ y: 0.03, x: 0.03, z: 0.032, cx: x, cz: -0.275, h: b + 1, c }, { y: 0.17, x: 0.032, z: 0.038, cx: x, cz: -0.31, h: b + 1, c }, { y: 0.27, x: 0.055, z: 0.08, cx: x, cz: -0.27, h: b, c }, { y: 0.41, x: 0.045, z: 0.08, cx: x * 0.75, cz: -0.25, h: b, c }], t); m.hueso = b + 1; m.caja(x, 0, -0.25, 0.074, 0.04, 0.1, cl, { tex: TX.pelaje, k: 0.8 }); }
  m.barra([0, 0.41, -0.35], [0, 0.32, -0.6], 0.036, 0.032, 4, { ...t, c0: c, h0: 12, h1: 13 }); m.barra([0, 0.32, -0.6], [0, 0.35, -0.83], 0.032, 0.03, 4, { ...t, c0: c, h0: 13 }); m.barra([0, 0.35, -0.83], [0, 0.4, -0.93], 0.034, 0.014, 4, { ...t, c0: osc, h0: 13 });
  m.esq = PUMA; return m;
}
const BESTIAS = {
  trewa: { malla: () => perro(), esq: PERRO, esc: 1.06 },
  perro: { malla: () => perro({ c: '#6c5c60', claro: '#a08c7c', osc: '#302830', ancho: 1.3, collar: '#a83028', orejas: 0.55 }), esq: PERRO, esc: 1.28 },
  puma: { malla: puma, esq: PUMA, esc: 1.22 }
};
Object.assign(CLIPS_PERRO, {
  /* Cuatro tiempos, para cuando va despacio */
  andar: clipPerro(16, true, f => { const pata = (a, b, q, A, K) => ({ [a]: [-A * S2(q), 0, 0], [b]: [K * Math.max(0, C2(q)), 0, 0] }); return { CUE: [0, 0, 0.03 * S2(f)], CUL: [0.08 + 0.04 * C2(f * 2), 0, 0], CAB: [-0.05, 0.06 * S2(f), 0], ...pata('TI', 'TI2', f, 0.4, 0.45), ...pata('DI', 'DI2', f - 0.25, 0.4, 0.55), ...pata('TD', 'TD2', f - 0.5, 0.4, 0.45), ...pata('DD', 'DD2', f - 0.75, 0.4, 0.55), CO1: [0.1, S2(f * 2) * 0.35, 0], CO2: [0, S2(f * 2 - 0.12) * 0.4, 0], pos: [0, 0.006 * C2(f * 2) - 0.004, 0] }; }),
  /* Agazapado antes del salto */
  acecho: clipPerro(12, true, f => ({ CUE: [0.12, 0, 0], PEC: [-0.02, 0, 0], CUL: [0.32, 0, 0], CAB: [-0.3, 0, 0], QUI: [0.22, 0, 0], DD: [-0.55, 0, 0], DD2: [0.95, 0, 0], DI: [-0.45, 0, 0], DI2: [0.85, 0, 0], TD: [-0.62, 0, 0], TD2: [1.05 + 0.08 * S2(f * 2), 0, 0], TI: [-0.7, 0, 0], TI2: [1.1 - 0.08 * S2(f * 2), 0, 0], CO1: [0.2, S2(f) * 0.5, 0], CO2: [0, S2(f - 0.15) * 0.8, 0], ORD: [-0.7, 0, 0], ORI: [-0.7, 0, 0], pos: [0, -0.1, -0.03 + 0.008 * S2(f * 4)] })),
  /* Mordida o zarpazo: salto corto con la boca abierta */
  salto: clipPerro(6, false, f => { const q = Math.sin(Math.min(1, f * 1.25 + 0.12) * Math.PI); return { CUE: [-0.38 * q, 0, 0], CUL: [0.2 * q, 0, 0], CAB: [-0.05 * q, 0, 0], QUI: [0.75 * q, 0, 0], DD: [-1.15 * q, 0, -0.12 * q], DD2: [0.25 * q, 0, 0], DI: [-0.95 * q, 0, 0.12 * q], DI2: [0.35 * q, 0, 0], TD: [0.65 * q, 0, 0], TI: [0.55 * q, 0, 0], CO1: [-0.4 * q, 0, 0], ORD: [-0.6, 0, 0], ORI: [-0.6, 0, 0], pos: [0, 0.13 * q, 0.3 * q] }; }),
  galopa: clipPerro(10, true, f => { const v = q => Math.max(0, C2(q)); return { CUE: [0.2 * S2(f + 0.05), 0, 0], CUL: [0.1 - 0.15 * S2(f), 0, 0], CAB: [-0.08, 0, 0], DD: [-0.95 * S2(f - 0.45), 0, 0], DD2: [0.9 * v(f - 0.45), 0, 0], DI: [-0.95 * S2(f - 0.55), 0, 0], DI2: [0.9 * v(f - 0.55), 0, 0], TD: [-0.95 * S2(f), 0, 0], TD2: [0.7 * v(f), 0, 0], TI: [-0.95 * S2(f - 0.1), 0, 0], TI2: [0.7 * v(f - 0.1), 0, 0], CO1: [-0.25, 0, 0], CO2: [0.2 * S2(f), 0, 0], pos: [0, 0.035 * C2(f - 0.2), 0] }; })
});

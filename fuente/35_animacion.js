/* ==================== Animación: poses clave a 20 por segundo, con interpolación ====================
   Una pose son 64 números: 18 huesos x 3 giros, posición de la raíz (54-56), arma (57-62: x, y, z, inclinación, giro, rodado) y agarre (63: 0 libre, 1 una mano, 2 dos manos) */
const POSE = 64, CLAVES = 20;
function pose(o) {
  const p = new Float32Array(POSE);
  for (const k in o) if (k in B) p.set(o[k], B[k] * 3);
  if (o.pos) p.set(o.pos, 54); if (o.arma) p.set(o.arma, 57); p[63] = o.manos || 0;
  return p;
}
/* n poses clave; f(fase 0..1, número de clave) devuelve los giros de cada hueso */
const clip = (n, bucle, f) => ({ n, bucle, claves: Array.from({ length: n }, (_, k) => pose(f(k / (bucle ? n : n - 1), k))) });
/* Toma el clip en la clave t (con decimales) e interpola entre las dos vecinas */
function muestrear(c, t, sal) {
  if (c.bucle) t = ((t % c.n) + c.n) % c.n; else t = acota(t, 0, c.n - 1);
  const a = Math.floor(t), f = t - a, p = c.claves[a], q = c.claves[c.bucle ? (a + 1) % c.n : Math.min(a + 1, c.n - 1)];
  for (let i = 0; i < POSE; i++) sal[i] = p[i] + (q[i] - p[i]) * f;
  sal[63] = f < 0.5 ? p[63] : q[63];
  return sal;
}
const S2 = x => Math.sin(x * Math.PI * 2), C2 = x => Math.cos(x * Math.PI * 2);
const paso = (A, K, k0, inclina, codo, bote, brazo) => f => {
  const iz = Math.max(0, C2(f)) ** 1.3, de = Math.max(0, -C2(f)) ** 1.3;
  return {
    PEL: [inclina * 0.4, S2(f) * 0.1, C2(f) * 0.03], VIE: [inclina * 0.3, 0, 0], PEC: [inclina * 0.5, -S2(f) * 0.22, 0], CAB: [-inclina * 0.8, S2(f) * 0.1, 0],
    MUI: [-A * S2(f) - A * 0.15, 0, 0.03], ROI: [k0 + K * iz, 0, 0], PII: [-0.25 * iz + 0.2 * Math.max(0, -S2(f)), 0, 0], MUD: [A * S2(f) - A * 0.15, 0, -0.03], ROD: [k0 + K * de, 0, 0], PID: [-0.25 * de + 0.2 * Math.max(0, S2(f)), 0, 0],
    HOI: [brazo * S2(f), 0, 0.16], COI: [-codo - 0.2 * Math.max(0, -S2(f)), 0, 0], HOD: [-brazo * S2(f), 0, -0.16], COD: [-codo - 0.2 * Math.max(0, S2(f)), 0, 0],
    EXT: [-0.08 - Math.abs(inclina) * 0.6 + C2(f * 2) * 0.05, 0, 0], pos: [0, -0.02 - A * 0.03 + bote * C2(f * 2), 0]
  };
};
const flexion = q => ({ MUI: [-0.55 * q, 0.1, 0.1], ROI: [0.95 * q, 0, 0], PII: [-0.4 * q, 0, 0], MUD: [0.15 * q, -0.1, -0.12], ROD: [0.5 * q, 0, 0], PID: [-0.65 * q, 0, 0] });
/* Golpes: cada clave dura 3 pasos de simulación. El daño corre desde el paso 4, así que el arma ya está extendida en la clave 1 */
const CLIPS = {
  reposo: clip(48, true, f => ({ PEC: [0.02 + S2(f) * 0.018, 0, 0], CAB: [-0.02, S2(f) * 0.05, 0], HOI: [0.04, 0, 0.13 + S2(f) * 0.015], COI: [-0.2, 0, 0], HOD: [0.04, 0, -0.13 - S2(f) * 0.015], COD: [-0.2, 0, 0], MUI: [-0.03, 0.12, 0.05], MUD: [0.02, -0.12, -0.05], ROI: [0.05, 0, 0], ROD: [0.05, 0, 0], EXT: [S2(f) * 0.03, 0, 0], pos: [0, -0.004 + S2(f) * 0.003, 0] })),
  caminar: clip(16, true, paso(0.5, 0.75, 0.08, 0.05, 0.3, 0.012, 0.42)),
  correr: clip(12, true, paso(0.92, 1.45, 0.22, 0.3, 1.35, 0.03, 0.95)),
  hablar: clip(56, true, f => ({ PEC: [0.03, S2(f) * 0.06, 0], CAB: [0.05 * S2(f * 3), S2(f) * 0.08, 0.04 * S2(f * 2)], HOI: [-0.35 - 0.2 * S2(f * 2), 0, 0.3], COI: [-1.05 - 0.3 * S2(f * 3), 0, 0], HOD: [-0.2 - 0.25 * Math.max(0, S2(f)), 0, -0.24], COD: [-0.7 - 0.5 * Math.max(0, S2(f)), 0, 0], MUI: [-0.03, 0.12, 0.05], MUD: [0.02, -0.12, -0.05], ROI: [0.05, 0, 0], ROD: [0.05, 0, 0] })),
  defensa: clip(32, true, f => ({ ...flexion(0.75), PEL: [0.04, 0.35, 0], PEC: [0.16, -0.05 + S2(f) * 0.02, 0], CAB: [-0.12, -0.3, 0], HOI: [-0.5, 0, 0.3], COI: [-1.3, 0, 0], HOD: [-0.4, 0, -0.3], COD: [-1.4, 0, 0], EXT: [0.05, 0, 0], pos: [0, -0.075 + S2(f) * 0.006, 0] })),
  dano: clip(5, false, f => { const q = Math.sin(Math.min(1, f + 0.35) * Math.PI); return { PEL: [-0.12 * q, 0, 0], PEC: [-0.38 * q, 0.2 * q, 0], CAB: [-0.3 * q, 0, 0.15 * q], HOI: [-0.7 * q, 0, 0.8 * q], COI: [-0.8 * q, 0, 0], HOD: [-0.5 * q, 0, -0.9 * q], COD: [-0.9 * q, 0, 0], MUI: [-0.4 * q, 0, 0.1], ROI: [0.5 * q, 0, 0], MUD: [0.25 * q, 0, -0.1], ROD: [0.4 * q, 0, 0], pos: [0, -0.05 * q, -0.06 * q] }; }),
  /* Dolor, de rodillas, y de espaldas en el suelo. La raíz baja lo justo para apoyar el cuerpo */
  caida: clip(16, false, f => { const r = suave(f / 0.4), e = suave((f - 0.38) / 0.5); return { PEL: [-1.5 * e, 0, 0], PEC: [0.45 * r * (1 - e), 0, 0], CAB: [0.5 * r * (1 - e) - 0.1 * e, 0.4 * e, 0], HOI: [-0.4 * r * (1 - e), 0, 0.2 + 1.0 * e], COI: [-0.6 * r, 0, 0], HOD: [-0.4 * r * (1 - e), 0, -0.2 - 0.8 * e], COD: [-0.5 * r, 0, 0], MUI: [-0.35 * r * (1 - e) - 0.25 * e, 0, 0.12], ROI: [1.75 * r * (1 - e) + 0.35 * e, 0, 0], PII: [0.5 * r * (1 - e), 0, 0], MUD: [-0.2 * r * (1 - e), 0, -0.14], ROD: [1.75 * r * (1 - e) + 0.05 * e, 0, 0], PID: [0.5 * r * (1 - e), 0, 0], pos: [0, -0.3 * r - 0.29 * e, -0.05 * e] }; }),
  cuerno: clip(14, false, f => { const q = suave(f * 4) * suave((1 - f) * 5); return { PEC: [-0.24 * q, 0, 0], CAB: [-0.22 * q, 0, 0], HOI: [-0.3 * q, 0, 0.35], COI: [-0.9 * q, 0, 0], MUI: [-0.15, 0.1, 0.1], MUD: [0.1, -0.1, -0.1], ROI: [0.1, 0, 0], ROD: [0.1, 0, 0], arma: [-0.02, 1.02 + 0.13 * q, 0.2, 0.25 + 0.35 * q, 0, 0], manos: 1 }; }),
  asta: clip(6, false, (f, k) => { const q = [0, 1, 1, 0.92, 0.45, 0][k], a = k === 0 ? 1 : 0; return { PEL: [0.05 + 0.1 * q, 0.35 - 0.6 * q - 0.2 * a, 0], VIE: [0.08 * q, -0.1 * q, 0], PEC: [0.12 + 0.2 * q, -0.1 - 0.25 * q, 0], CAB: [-0.25 * q - 0.05, -0.2 + 0.85 * q - 0.35 * q, 0], MUI: [-0.75 * q - 0.35, 0, 0.08], ROI: [0.8 * q + 0.45, 0, 0], PII: [-0.15 * q - 0.15, 0, 0], MUD: [0.6 * q + 0.1, 0, -0.08], ROD: [0.25 + 0.05 * q, 0, 0], PID: [-0.2, 0, 0], EXT: [-0.2 * q, 0, 0], pos: [0, -0.07 - 0.07 * q, 0.13 * q - 0.07 * a], arma: [-0.13 + 0.03 * q, 0.86 + 0.04 * q, -0.04 + 0.42 * q - 0.12 * a, 0.02, 0.05 * (1 - q), 0], manos: 2 }; }),
  tajo: clip(6, false, (f, k) => { const q = [-0.2, 0.72, 1, 1, 0.8, 0.5][k]; return { PEL: [0.06, -0.3 + 0.6 * q, 0], PEC: [0.02 + 0.28 * q, -0.4 + 0.8 * q, 0], CAB: [-0.15 * q, 0.3 - 0.6 * q, 0], HOI: [0.2 - 0.6 * q, 0, 0.45], COI: [-0.7, 0, 0], MUI: [-0.55, 0, 0.1], ROI: [0.65, 0, 0], PII: [-0.15, 0, 0], MUD: [0.4, 0, -0.1], ROD: [0.25, 0, 0], pos: [0, -0.07, 0.08 * q], arma: [-0.26 + 0.2 * q, 1.2 - 0.38 * q, 0.08 + 0.36 * q, 1.75 - 2.0 * q, -0.4 + 0.65 * q, 0], manos: 1 }; }),
  amago: clip(6, false, f => { const q = suave(f); return { ...flexion(0.6), PEL: [0.02, -0.3 * q, 0], PEC: [-0.08 * q, -0.45 * q, 0], CAB: [0.02, 0.55 * q, 0], HOI: [-0.7 * q, 0, 0.35], COI: [-0.9 * q, 0, 0], pos: [0, -0.05, -0.05 * q], arma: [-0.25, 0.9 + 0.34 * q, 0.16 - 0.1 * q, 0.6 + 1.35 * q, -0.45 * q, 0], manos: 1 }; }),
  apunta: clip(2, true, () => ({ ...flexion(0.35), PEL: [0, 0.5, 0], PEC: [0.05, 0.1, 0], CAB: [0.02, -0.55, -0.12], pos: [0, -0.03, 0], arma: [-0.09, 1.09, 0.24, 0, 0.0, 0], manos: 2 }))
};
/* Cómo se lleva cada arma cuando no se golpea: quieto, corriendo, en guardia */
const PORTE = {
  lanza: { quieto: [-0.245, 0.8, 0.09, 1.5, 0, 0, 1], corre: [-0.22, 0.7, 0.12, 0.22, 0.05, 0, 1], guardia: [-0.12, 0.86, 0.06, 0.06, 0.1, 0, 2] },
  espada: { quieto: [-0.24, 0.66, 0.1, -0.75, 0.05, 0, 1], corre: [-0.24, 0.76, 0.1, 0.55, 0.1, 0, 1], guardia: [-0.2, 0.86, 0.24, 0.75, 0.25, 0, 1] },
  arcabuz: { quieto: [-0.16, 0.8, 0.14, 1.05, 0.5, 0, 2], corre: [-0.14, 0.8, 0.16, 0.7, 0.75, 0, 2], guardia: [-0.12, 0.92, 0.18, 0.25, 0.3, 0, 2] }
};
PORTE.vara = PORTE.lanza; PORTE.maza = PORTE.espada;
/* Distancia del puño izquierdo por delante del derecho sobre el arma */
const SEGUNDA = { lanza: 0.34, vara: 0.34, arcabuz: 0.3 };

/* ---------- Perro ---------- */
const PH = { CUE: 0, PEC: 1, CUL: 2, CAB: 3, DD: 4, DD2: 5, DI: 6, DI2: 7, TD: 8, TD2: 9, TI: 10, TI2: 11, CO1: 12, CO2: 13, QUI: 14, ORD: 15, ORI: 16 };
function posePerro(o) { const p = new Float32Array(POSE); for (const k in o) if (k in PH) p.set(o[k], PH[k] * 3); if (o.pos) p.set(o.pos, 54); return p; }
const clipPerro = (n, bucle, f) => ({ n, bucle, claves: Array.from({ length: n }, (_, k) => posePerro(f(k / (bucle ? n : n - 1)))) });
const sentado = f => ({ CUE: [-0.72, 0, 0], PEC: [-0.12, 0, 0], CUL: [0.45, 0, 0], CAB: [0.4, S2(f) * 0.12, 0], DD: [0.84, 0, 0], DI: [0.84, 0, 0], TD: [-0.85, 0, -0.12], TD2: [1.55, 0, 0], TI: [-0.85, 0, 0.12], TI2: [1.55, 0, 0], CO1: [0.55, S2(f * 4) * 0.45, 0], CO2: [0, S2(f * 4 - 0.1) * 0.5, 0], pos: [0, -0.15, -0.02] });
const CLIPS_PERRO = {
  quieto: clipPerro(24, true, f => ({ CUL: [S2(f) * 0.03, 0, 0], CAB: [0, S2(f) * 0.08, 0], CO1: [0, S2(f * 3) * 0.5, 0], CO2: [0, S2(f * 3 - 0.12) * 0.6, 0], ORD: [0, 0, S2(f) * 0.06] })),
  trote: clipPerro(10, true, f => { const a = S2(f), b = Math.max(0, C2(f)), c = Math.max(0, -C2(f)); return { CUE: [0.03 * C2(f * 2), 0, 0], CUL: [0.12, 0, 0], CAB: [-0.1 + 0.05 * C2(f * 2), 0, 0], DD: [-0.6 * a, 0, 0], DD2: [0.7 * b, 0, 0], TI: [-0.6 * a, 0, 0], TI2: [0.6 * b, 0, 0], DI: [0.6 * a, 0, 0], DI2: [0.7 * c, 0, 0], TD: [0.6 * a, 0, 0], TD2: [0.6 * c, 0, 0], CO1: [0.1, 0.25 * a, 0], CO2: [0, 0.3 * a, 0], ORD: [0.2 * b, 0, 0], ORI: [0.2 * b, 0, 0], pos: [0, 0.016 * C2(f * 2), 0] }; }),
  sentado: clipPerro(40, true, sentado),
  ladrido: clipPerro(8, true, f => { const q = Math.max(0, S2(f * 2)); return { CUE: [0.05 * q, 0, 0], CUL: [-0.25 * q, 0, 0], CAB: [-0.35 * q, 0, 0], QUI: [0.55 * q, 0, 0], DD: [-0.12 * q, 0, 0], DI: [-0.12 * q, 0, 0], CO1: [0, S2(f) * 0.3, 0], ORD: [0.3 * q, 0, 0], ORI: [0.3 * q, 0, 0], pos: [0, 0.02 * q, 0.01 * q] }; }),
  echado: clipPerro(2, true, () => ({ CUL: [0.5, 0, 0], CAB: [0.2, 0, 0], DD: [-1.3, 0, 0], DI: [-1.3, 0, 0], TD: [-1.1, 0, -0.2], TD2: [1.9, 0, 0], TI: [-1.1, 0, 0.2], TI2: [1.9, 0, 0], CO1: [0.5, 0, 0], pos: [0, -0.25, 0] }))
};

/* ---------- Esqueleto: de la pose a las matrices (3x4 por filas) ---------- */
function mat(px, py, pz, x, y, z) { const a = Math.sin(x), b = Math.cos(x), c = Math.sin(y), d = Math.cos(y), e = Math.sin(z), f = Math.cos(z); return [d * f + c * a * e, -d * e + c * a * f, c * b, px, b * e, b * f, -a, py, -c * f + d * a * e, c * e + d * a * f, d * b, pz]; }
function por(a, b) { const r = new Array(12); for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) r[f * 4 + c] = a[f * 4] * b[c] + a[f * 4 + 1] * b[4 + c] + a[f * 4 + 2] * b[8 + c] + (c === 3 ? a[f * 4 + 3] : 0); return r; }
const aplica = (m, p) => [0, 4, 8].map(f => m[f] * p[0] + m[f + 1] * p[1] + m[f + 2] * p[2] + m[f + 3]);
/* Giro mínimo que lleva la dirección a hasta b, con origen en p */
function giroMin(a, b, p) { const v = v3.cruz(a, b), c = v3.punto(a, b), k = 1 / (1 + Math.max(c, -0.999)); return [v[0] * v[0] * k + c, v[0] * v[1] * k - v[2], v[0] * v[2] * k + v[1], p[0], v[1] * v[0] * k + v[2], v[1] * v[1] * k + c, v[1] * v[2] * k - v[0], p[1], v[2] * v[0] * k - v[1], v[2] * v[1] * k + v[0], v[2] * v[2] * k + c, p[2]]; }
/* Lleva la mano a un punto: calcula el codo con el largo real del brazo */
function brazoA(W, piv, h, meta, polo) {
  const s = aplica(W[2], v3.resta(piv[h], piv[2])), l1 = v3.largo(v3.resta(piv[h + 1], piv[h])), l2 = v3.largo(v3.resta(piv[h + 2], piv[h + 1])), d = v3.resta(meta, s), dist = acota(v3.largo(d), 0.06, l1 + l2 - 0.002), u = v3.uni(d);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), alto = Math.sqrt(Math.max(0, l1 * l1 - a * a)), q = v3.uni(v3.resta(polo, v3.suma([0, 0, 0], u, v3.punto(polo, u)))), codo = v3.suma(v3.suma(s, u, a), q, alto), mano = v3.suma(s, u, dist);
  W[h] = giroMin(v3.uni(v3.resta(piv[h + 1], piv[h])), v3.uni(v3.resta(codo, s)), s); W[h + 1] = giroMin(v3.uni(v3.resta(piv[h + 2], piv[h + 1])), v3.uni(v3.resta(mano, codo)), codo); W[h + 2] = [...W[h + 1].slice(0, 3), mano[0], ...W[h + 1].slice(4, 7), mano[1], ...W[h + 1].slice(8, 11), mano[2]];
}
/* Calcula las matrices. mundo: matriz 3x4 del modelo. Devuelve también la del arma */
function armarEsqueleto(esq, p, mundo, sal, segunda = 0.34) {
  const { piv, padre } = esq, W = [];
  for (let b = 0; b < 18; b++) {
    if (b === B.ARM && esq === PERSONA) { W[b] = null; continue; }
    const q = padre[b], o = q < 0 ? [piv[0][0] + p[54], piv[0][1] + p[55], piv[0][2] + p[56]] : v3.resta(piv[b], piv[q]), L = mat(o[0], o[1], o[2], p[b * 3], p[b * 3 + 1], p[b * 3 + 2]);
    W[b] = q < 0 ? L : por(W[q], L);
  }
  let arma = null;
  if (esq === PERSONA && p[63] > 0) {
    const g = [p[57] + p[54], p[58] + p[55] * 0.6, p[59] + p[56]]; arma = mat(g[0], g[1], g[2], -p[60], p[61], p[62]);
    const eje = [arma[2], arma[6], arma[10]], muneca = q => [q[0], q[1] + 0.03, q[2] - 0.035];
    brazoA(W, piv, B.HOD, muneca(g), [-0.55, -0.7, -0.55]);
    if (p[63] > 1) brazoA(W, piv, B.HOI, muneca(v3.suma(g, eje, segunda)), [0.6, -0.9, -0.1]);
  }
  for (let b = 0; b < 18; b++) { if (!W[b]) { sal.set(IDENT, b * 12); continue; } const c = piv[b], w = W[b], r = por(mundo, [w[0], w[1], w[2], w[3] - w[0] * c[0] - w[1] * c[1] - w[2] * c[2], w[4], w[5], w[6], w[7] - w[4] * c[0] - w[5] * c[1] - w[6] * c[2], w[8], w[9], w[10], w[11] - w[8] * c[0] - w[9] * c[1] - w[10] * c[2]]); sal.set(r, b * 12); }
  return arma ? new Float32Array(por(mundo, arma)) : null;
}
/* Matriz de mundo: posición, giro sobre el eje vertical y escala */
function enMundo(x, y, z, giro, e = 1) { const s = Math.sin(giro) * e, c = Math.cos(giro) * e; return [c, 0, s, x, 0, e, 0, y, -s, 0, c, z]; }

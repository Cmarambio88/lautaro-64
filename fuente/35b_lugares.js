/* ==================== Lugares: cielo, luz, niebla y paisaje de cada etapa ====================
   Una hora fija el color del cielo, la luz y la niebla. Un sitio fija la cordillera, el mar y lo que se ve alrededor */
const rgb = c => col(c).slice(0, 3);
const AMBIENTES = {
  dia: { alto: '#3a74c0', medio: '#7eb4e4', niebla: rgb('#cfe0dc'), nieblaDe: 13, nieblaA: 46, sol: v3.uni([-0.55, 0.75, 0.42]), solCol: [0.62, 0.56, 0.4], ambiente: [0.56, 0.58, 0.64], astro: 'astro', astroCol: [1, 0.96, 0.78], astroT: 9, astroDir: v3.uni([-0.75, 0.42, -0.6]), nubes: [1, 1, 1], monte: ['#7c9a8c', '#8fa6b8', '#f4f8fc'], agua: [0.95, 1, 1, 0.78] },
  manana: { alto: '#4a84c4', medio: '#a4cce0', niebla: rgb('#f0ead0'), nieblaDe: 9, nieblaA: 42, sol: v3.uni([0.65, 0.6, 0.35]), solCol: [0.72, 0.6, 0.38], ambiente: [0.52, 0.55, 0.62], astro: 'astro', astroCol: [1, 0.95, 0.72], astroT: 10, astroDir: v3.uni([0.85, 0.28, -0.5]), nubes: [1, 0.96, 0.88], monte: ['#90a890', '#a4b4b8', '#fcf6e8'], agua: [0.98, 1, 0.95, 0.78] },
  tarde: { alto: '#3c68ac', medio: '#a8b8c8', niebla: rgb('#f4d8a4'), nieblaDe: 11, nieblaA: 44, sol: v3.uni([-0.72, 0.5, 0.32]), solCol: [0.8, 0.58, 0.3], ambiente: [0.52, 0.5, 0.54], astro: 'astro', astroCol: [1, 0.86, 0.52], astroT: 11, astroDir: v3.uni([-0.9, 0.24, -0.4]), nubes: [1, 0.9, 0.74], monte: ['#a09878', '#a8a098', '#fcecd0'], agua: [1, 0.94, 0.8, 0.8] },
  nublado: { alto: '#6c8098', medio: '#98a8b4', niebla: rgb('#bcc8c8'), nieblaDe: 8, nieblaA: 36, sol: v3.uni([-0.3, 0.9, 0.3]), solCol: [0.36, 0.36, 0.34], ambiente: [0.62, 0.65, 0.7], astro: 'astro', astroCol: [0.9, 0.92, 0.92], astroT: 7, astroDir: v3.uni([-0.4, 0.5, -0.8]), nubes: [0.8, 0.84, 0.88], monte: ['#788c90', '#8c9ca4', '#dce4e8'], agua: [0.78, 0.86, 0.9, 0.82] },
  invierno: { alto: '#7c98b8', medio: '#b0c4d4', niebla: rgb('#dce4e8'), nieblaDe: 7, nieblaA: 34, sol: v3.uni([-0.5, 0.62, 0.45]), solCol: [0.48, 0.47, 0.44], ambiente: [0.58, 0.62, 0.72], astro: 'astro', astroCol: [1, 0.98, 0.9], astroT: 8, astroDir: v3.uni([-0.65, 0.3, -0.7]), nubes: [0.94, 0.96, 1], monte: ['#90a0ac', '#b8c4d0', '#ffffff'], agua: [0.74, 0.86, 0.94, 0.84] },
  alba: { alto: '#34468c', medio: '#c0849c', niebla: rgb('#f4c89c'), nieblaDe: 12, nieblaA: 52, sol: v3.uni([0.6, 0.45, 0.5]), solCol: [0.74, 0.5, 0.3], ambiente: [0.5, 0.46, 0.56], astro: 'astro', astroCol: [1, 0.9, 0.6], astroT: 13, astroDir: v3.uni([0.32, 0.13, -1]), nubes: [1, 0.78, 0.66], monte: ['#84748c', '#9c7c98', '#fcdcc4'], agua: [1, 0.86, 0.84, 0.8] },
  dawn: { alto: '#3c4c90', medio: '#9c90bc', niebla: rgb('#e4bcb0'), nieblaDe: 8, nieblaA: 38, sol: v3.uni([0.75, 0.42, 0.3]), solCol: [0.6, 0.42, 0.32], ambiente: [0.48, 0.48, 0.62], astro: 'astro', astroCol: [1, 0.84, 0.62], astroT: 11, astroDir: v3.uni([1, 0.1, -0.25]), nubes: [0.94, 0.72, 0.72], monte: ['#6c6c90', '#8880a4', '#f4d0c8'], agua: [0.86, 0.82, 0.96, 0.8] },
  dusk: { alto: '#2c3470', medio: '#a8607c', niebla: rgb('#d89478'), nieblaDe: 9, nieblaA: 38, sol: v3.uni([-0.8, 0.4, 0.2]), solCol: [0.66, 0.38, 0.22], ambiente: [0.46, 0.4, 0.5], astro: 'astro', astroCol: [1, 0.7, 0.4], astroT: 12, astroDir: v3.uni([-1, 0.12, -0.3]), nubes: [0.9, 0.55, 0.5], monte: ['#5c4c6c', '#745878', '#e0a498'], agua: [0.94, 0.72, 0.76, 0.82] },
  ceniza: { alto: '#4c4450', medio: '#98685c', niebla: rgb('#c08468'), nieblaDe: 5, nieblaA: 28, sol: v3.uni([-0.8, 0.4, 0.2]), solCol: [0.6, 0.36, 0.22], ambiente: [0.5, 0.44, 0.46], astro: 'astro', astroCol: [1, 0.56, 0.34], astroT: 12, astroDir: v3.uni([-0.9, 0.2, -0.5]), nubes: [0.5, 0.36, 0.36], monte: ['#6c5050', '#846060', '#b88878'], agua: [0.8, 0.66, 0.62, 0.82] },
  storm: { alto: '#1c2438', medio: '#3c4860', niebla: rgb('#5c6c80'), nieblaDe: 5, nieblaA: 27, sol: v3.uni([-0.3, 0.9, 0.3]), solCol: [0.24, 0.26, 0.3], ambiente: [0.47, 0.52, 0.62], astro: null, astroCol: [1, 1, 1], astroT: 1, astroDir: [0, 1, 0], nubes: [0.24, 0.28, 0.36], monte: ['#3c4858', '#4c5868', '#8c98a8'], agua: [0.52, 0.62, 0.74, 0.86], lluvia: 1 },
  night: { alto: '#070b24', medio: '#141d48', niebla: rgb('#26305c'), nieblaDe: 6, nieblaA: 34, sol: v3.uni([0.45, 0.8, 0.35]), solCol: [0.24, 0.29, 0.44], ambiente: [0.31, 0.35, 0.52], astro: 'luna', astroCol: [0.95, 0.96, 1], astroT: 7, astroDir: v3.uni([0.5, 0.42, -0.75]), nubes: [0.2, 0.24, 0.4], estrellas: 1, monte: ['#1c2648', '#28345c', '#7484b0'], agua: [0.42, 0.5, 0.78, 0.8] }
};
/* Horizonte de cada región: cumbres [rumbo, ancho, alto], altura general de los cerros y hacia dónde se abre el mar */
const SITIOS = {
  sur: { cumbres: [[1.15, 0.36, 15], [0.35, 0.27, 10.5], [2.2, 0.3, 11]], cerros: 1 },
  valle: { cumbres: [[1.5, 0.5, 13], [0.7, 0.4, 9.5], [2.4, 0.45, 10]], cerros: 1.1 },
  santiago: { cumbres: [[1.57, 0.8, 17], [0.8, 0.5, 13], [2.35, 0.55, 13.5], [0.15, 0.3, 8]], cerros: 1.25 },
  sierra: { cumbres: [[1.3, 0.5, 14], [-0.6, 0.4, 9], [2.6, 0.5, 10]], cerros: 1.7 },
  costa: { cumbres: [[1.4, 0.4, 11], [2.2, 0.3, 8]], cerros: 0.8 }
};
/* Un renglón por escenario: [etapa][escena]. mar: lado del mapa que da al agua; hondo: nivel del mar bajo un acantilado; pueblo: casas afuera */
const LUGARES = [
  [{ rio: true }, { rio: true }],
  [{ hora: 'tarde', sitio: 'costa', mar: 'o', pasto: 'hill', afuera: 60 }],
  [{ hora: 'manana', sitio: 'valle' }],
  [{ sitio: 'santiago', pueblo: 1, afuera: 46 }],
  [{ sitio: 'santiago', pueblo: 1, afuera: 46 }],
  [{ sitio: 'sur' }],
  [{ hora: 'nublado', sitio: 'costa', mar: 'o' }],
  [{ hora: 'dia', sitio: 'costa', mar: 'n', pueblo: 1, afuera: 34 }, { sitio: 'valle' }],
  [{ hora: 'manana', sitio: 'sur' }],
  [{ hora: 'ceniza', horas: { dusk: 'ceniza' }, sitio: 'sur', afuera: 40 }, { sitio: 'sur' }],
  [{ hora: 'tarde', sitio: 'sur' }],
  [{ hora: 'nublado', sitio: 'sierra' }],
  [{ hora: 'tarde', sitio: 'costa', mar: 'o', hondo: -5 }, { hora: 'dia', sitio: 'costa', mar: 'o', hondo: -5 }],
  [{ hora: 'tarde', sitio: 'costa', mar: 's', hondo: -6 }, { sitio: 'costa', mar: 'n', pueblo: 1, barcos: 1, afuera: 34 }],
  [{ hora: 'nublado', sitio: 'valle' }],
  [{ hora: 'invierno', sitio: 'sur', nieve: 1 }],
  [{ sitio: 'costa', pueblo: 1 }, { hora: 'dia', sitio: 'costa', mar: 'n', pueblo: 1, barcos: 1, afuera: 34 }],
  [{ hora: 'dia', sitio: 'sur' }],
  [{ sitio: 'valle' }, { hora: 'invierno', sitio: 'valle', lluvia: 'dawn' }, { sitio: 'valle' }],
  [{ sitio: 'valle', rio: true }, { sitio: 'valle', rio: true }]
];
/* La hora que pide el paso en curso; el ritmo ocurre entre la noche y el alba */
function horaDe(lugar, dark, tipo) { if (tipo === 'rhythm') return 'alba'; return dark ? lugar.horas && lugar.horas[dark] || dark : lugar.hora || 'dia'; }

/* ---------- Texturas de los lugares ---------- */
function crearTexturasLugares() {
  const mip = { mips: 2 }, F = { rx: FIJ, ry: FIJ };
  /* Adoquín: hiladas trabadas de piedra de río */
  formula('adoquin', 32, 32, '16', (x, y) => { const f = y >> 3, q = (x + (f & 1) * 5) & 31, k = q < 9 ? 0 : q < 17 ? 1 : q < 25 ? 2 : 3, x0 = [0, 9, 17, 25][k], an = [9, 8, 8, 7][k], u = q - x0, v = y & 7, borde = u === 0 || v === 0, claro = v === 1 || u === 1; const n = hash(k, f, 301) * 0.5 + ruidoP(x, y, 4, 8, 302) * 0.35; return borde ? entre('#6c6458', '#847a6c', n) : entre('#a09888', '#e0d8c8', n + (claro ? 0.2 : 0) - (u === an - 1 ? 0.15 : 0)); }, mip);
  formula('ceniza', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 8, 4, 311) * 0.55 + ruidoP(x, y, 4, 8, 312) * 0.3 + hash(x, y, 313) * 0.15, b = hash(x, y, 314) > 0.985; return b ? [236, 120, 60] : entre('#5c5250', '#b0a49c', n); }, mip);
  formula('pastoFrio', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 8, 4, 321) * 0.5 + ruidoP(x, y, 4, 8, 322) * 0.3 + hash(x, y, 323) * 0.2, e = hash(x, y >> 1, 324) > 0.9 ? 0.4 : 0; return entre('#707c58', '#c0c4a0', n + e); }, mip);
  /* Puerta de tablas con clavos y ventana con reja de madera */
  trazo('puerta', 32, 64, '16', g => { g.fillStyle = '#3c241c'; g.fillRect(0, 0, 32, 64); for (let k = 0; k < 4; k++) { const c = entre('#6c4428', '#9c6c40', hash(k, 1, 331)); g.fillStyle = `rgb(${c.map(Math.round)})`; g.fillRect(3 + k * 6.6, 4, 5.8, 60); } g.fillStyle = '#4c3020'; for (const y of [12, 34, 54]) g.fillRect(3, y, 26, 4); g.fillStyle = '#d8b878'; for (const y of [13, 35, 55]) for (const x of [6, 12, 19, 26]) g.fillRect(x, y, 2, 2); g.fillStyle = '#e0c070'; g.fillRect(25, 30, 3, 3); }, F);
  trazo('ventana', 32, 32, '16', g => { g.fillStyle = '#6c4830'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#281c28'; g.fillRect(4, 4, 24, 24); g.fillStyle = '#a07448'; for (const x of [8, 15, 22]) g.fillRect(x, 4, 2.6, 24); g.fillRect(4, 14, 24, 3); g.fillStyle = '#c89c68'; g.fillRect(0, 0, 32, 2); }, F);
  trazo('ventanaLuz', 32, 32, '16', g => { g.fillStyle = '#6c4830'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#ffc860'; g.fillRect(4, 4, 24, 24); g.fillStyle = '#fff0a8'; g.fillRect(9, 10, 14, 14); g.fillStyle = '#7c4c30'; for (const x of [8, 15, 22]) g.fillRect(x, 4, 2.6, 24); g.fillRect(4, 14, 24, 3); }, F);
  trazo('vela', 32, 32, '16', g => { g.fillStyle = '#efe4cc'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#d0c0a0'; for (const x of [7, 15, 23]) g.fillRect(x, 0, 1.4, 32); g.fillStyle = '#b8a888'; g.fillRect(0, 29, 32, 3); }, F);
  /* Follaje con fruta o con escarcha, a partir del propio */
  const deriva = (nombre, base, fn) => { const t = gfx.porNombre[base], d = new Uint8ClampedArray(t.datos); for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const i = (y * t.w + x) * 4; if (d[i + 3] < 128) { d[i] = d[i + 1] = d[i + 2] = 0; continue; } const c = fn(x, y, [d[i], d[i + 1], d[i + 2]]); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } registrar(nombre, t.w, t.h, t.fmt, d, { rx: t.rx, ry: t.ry, mips: t.mips }); };
  const frutas = Array.from({ length: 15 }, (_, k) => { const a = k * 2.4, r = 6 + Math.sqrt(k) * 5.2; return [32 + Math.cos(a) * r, 32 + Math.sin(a) * r * 0.9]; });
  deriva('hojasNar', 'hojas', (x, y, c) => { const f = frutas.find(q => Math.hypot(q[0] - x, q[1] - y) < 2.7); return f ? (x < f[0] && y < f[1] ? [255, 196, 88] : [240, 132, 32]) : [c[0] * 0.82, c[1] * 0.92, c[2] * 0.8]; });
  const helada = k => (x, y, c) => { const l = (c[0] + c[1] + c[2]) / 480 + (hash(x >> 1, y >> 1, 341) - 0.5) * 0.4 + k * (1 - y / 48), q = acota((l - 0.55) * 1.7, 0, 0.92); return [mezcla(c[0] * 0.85, 246, q), mezcla(c[1] * 0.85, 250, q), mezcla(c[2] * 0.98, 255, q)]; };
  deriva('hojasN', 'hojas', helada(0.3)); deriva('ramaN', 'ramaA', helada(0.1)); deriva('arbolN', 'arbolLejos', helada(0.4)); deriva('pinoN', 'pinoLejos', helada(0.3)); deriva('mataN', 'mata', helada(0.15)); deriva('matorralN', 'matorral', helada(0.3));
}

/* ---------- El Maule: un tramo de río que se repite mientras el caballo nada ---------- */
const LARGO_RIO = 24, NIVEL_RIO = -0.12;
function construirRio(mapa, ambiente, lugar) {
  const amb = { ...AMBIENTES[ambiente], nieblaDe: 8, nieblaA: 27 }, m = new Malla(), ag = new Malla(), w = mapa[0].length, h = mapa.length, L = LARGO_RIO, per = (x, s) => { const a = x / L * 6.2832; return noise(20 + Math.cos(a) * 9, 20 + Math.sin(a) * 9, 4, s); };
  const luz = n => { const d = Math.max(0, v3.punto(n, amb.sol)); return [0, 1, 2].map(i => amb.ambiente[i] + amb.solCol[i] * d).concat(0); };
  for (const lado of [-1, 1]) {
    const filas = [[-0.2, -0.9], [0.6, 0.02], [1.6, 0.35], [4.2, 1.1], [8, 2.6], [14, 4.2], [22, 5]], bor = lado < 0 ? 0.7 : h - 0.7, v0 = m.v.length, i0 = m.i.length, n = 12;
    filas.forEach(([d, y], j) => { for (let k = 0; k <= n; k++) { const x = k / n * L, q = per(x, 30 + j + (lado > 0 ? 9 : 0)), t = 0.8 + q * 0.4, nv = j > 1 ? 0.72 + q * 0.4 : 0.2, c = j < 2 ? '#c8bca8' : '#dce0c4', zz = bor + lado * (d + (q - 0.5) * (j ? 1.1 : 0.3) * Math.min(1.6, 0.6 + j * 0.3)); m.vert(x, y + (j > 1 ? (q - 0.5) * 0.5 * j * 0.6 : 0), zz, x / 2, zz / 2, [...col(c, t).slice(0, 3), acota(nv, 0, 1)], j < 2 ? TX.tierra : TX.pastoFrio, M.LUZ | M.DOS, { t1: TX.nieve }); } });
    for (let j = 0; j + 1 < filas.length; j++) for (let k = 0; k < n; k++) { const a = v0 + j * (n + 1) + k, b = a + 1, c = b + n + 1, d = a + n + 1; if (lado > 0) { m.tri(a, d, c); m.tri(a, c, b); } else { m.tri(a, c, d); m.tri(a, b, c); } } m.normales(v0, i0);
    for (let k = 0; k < 11; k++) { const x = (k + hash(k, lado + 2, 351) * 0.8) / 11 * L, d = 3.4 + hash(k, lado + 2, 352) * 7, p = hash(k, lado + 2, 353) > 0.65, e = 0.8 + hash(k, lado + 2, 354) * 0.4; m.cartel(x, 0.7 + (d - 3) * 0.3, bor + lado * d, 2.5 * e, (p ? 4.6 : 3.4) * e, '#dce8d8', p ? TX.pinoN : TX.arbolN, { espejo: k & 1 }); }
    for (let k = 0; k < 7; k++) { const x = hash(k, lado + 2, 361) * L; m.cartel(x, -0.15, bor + lado * (0.45 + hash(k, lado + 2, 362) * 0.4), 0.6, 1.05, '#d8dcb8', TX.junco, { viento: 0.6 }); }
    for (let k = 0; k < 3; k++) { const x = (k + 0.4) / 3 * L, z = bor + lado * 0.5, r = 0.4 + hash(k, lado + 2, 363) * 0.35; m.en(x, -0.3, z, k); m.tubo(6, [{ y: 0, x: r, z: r, c: '#90887c' }, { y: r * 0.8, x: r * 0.8, z: r * 0.8, c: '#c0b8b0' }, { y: r * 1.2, x: 0, z: 0, c: '#f0f0f4' }], { tex: TX.roca, ru: 3 }); m.en(0, 0, 0); }
  }
  /* Agua con vetas de espuma alargadas por la corriente */
  const A = amb.agua, NW = 8; for (let k = 0; k < NW; k++) for (let j = 0; j < 4; j++) { const x = k / NW * L, X = (k + 1) / NW * L, z0 = -0.2 + j * (h + 0.4) / 4, z1 = z0 + (h + 0.4) / 4, c = (j === 0 || j === 3 ? 1 : 0.86); ag.plano([x, NIVEL_RIO, z1], [X, NIVEL_RIO, z1], [X, NIVEL_RIO, z0], [x, NIVEL_RIO, z0], [1, 1, 1, 1].map(() => [A[0] * c, A[1] * c, A[2] * c, 0.88]), TX.agua, 0, { u: [x / 4, X / 4], v: [z1 / 2, z0 / 2], n: [0, 0, 0] }); }
  for (let k = 0; k < 26; k++) { const x = hash(k, 1, 371) * (L - 3), z = 0.4 + hash(k, 2, 371) * (h - 0.8), l = 0.9 + hash(k, 3, 371) * 2, a = 0.06 + hash(k, 4, 371) * 0.08; ag.plano([x, NIVEL_RIO + 0.02, z + a], [x + l, NIVEL_RIO + 0.02, z + a], [x + l, NIVEL_RIO + 0.02, z - a], [x, NIVEL_RIO + 0.02, z - a], [1, 1, 1, 1].map(() => [1, 1, 1, 0.55]), TX.humo, 0, { n: [0, 0, 0] }); }
  m.hornear(luz); const vacia = gfx.deMalla(new Malla()), orillas = gfx.deMalla(m), agua = gfx.deMalla(ag), cielo = construirCielo(amb, SITIOS[lugar.sitio || 'valle']); vacia.indices = new Uint16Array(0);
  const esc = { w, h, mapa, amb, nombre: ambiente, alto: () => -0.62, malla: vacia, objs: [], col3: [], fuegos: [], humos: [], agua: null, cielo, luz, mancha: () => 0, rio: { orillas, agua } };
  esc.soltar = () => { for (const o of [vacia, orillas, agua, cielo.malla]) gfx.soltar(o); }; return esc;
}
const matX = x => new Float32Array([1, 0, 0, x, 0, 1, 0, 0, 0, 0, 1, 0]);
function tramosRio(o, op) { const off = game.scroll / 16 % LARGO_RIO, x0 = camara.real[0]; for (let k = -1; k < 3; k++) { const x = k * LARGO_RIO - off; if (x + LARGO_RIO < x0 - 0.5 || x > x0 + escena.amb.nieblaA + 1) continue; gfx.modelo(o, matX(x), op); } }

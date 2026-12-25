/* ==================== Texturas originales, generadas por código ====================
   Formatos permitidos y su tope en los 4 KB de memoria de texturas (TMEM):
     '16'  RGBA 5-5-5-1, hasta 32x64      'c8' 256 colores, hasta 32x64      'c4' 16 colores, hasta 64x64      'ia' gris y transparencia de 16 niveles, hasta 64x64 */
const TX = {};
const FORMATOS = { 16: { bits: 16, tope: 4096, colores: Infinity }, c8: { bits: 8, tope: 2048, colores: 256 }, c4: { bits: 4, tope: 2048, colores: 16 }, ia: { bits: 8, tope: 4096, colores: 256 } };
const REP = 0, ESP = 1, FIJ = 2;
/* Reduce a n colores agrupando por cercanía (k-medias con partida repartida por brillo) */
function paletizar(d, n) {
  const cuenta = new Map();
  for (let i = 0; i < d.length; i += 4) { const k = d[i] << 24 | d[i + 1] << 16 | d[i + 2] << 8 | d[i + 3]; cuenta.set(k, (cuenta.get(k) || 0) + 1); }
  if (cuenta.size <= n) return;
  const pts = [...cuenta].map(([k, c]) => [k >>> 24, k >> 16 & 255, k >> 8 & 255, k & 255, c, k]).sort((a, b) => (a[3] - b[3]) * 4 || (a[0] * 3 + a[1] * 6 + a[2]) - (b[0] * 3 + b[1] * 6 + b[2]));
  const cen = Array.from({ length: n }, (_, i) => pts[Math.floor((i + 0.5) * pts.length / n)].slice(0, 4)), cual = new Map();
  for (let v = 0; v < 7; v++) {
    const s = cen.map(() => [0, 0, 0, 0, 0]);
    for (const p of pts) { let m = 0, e = 1e9; cen.forEach((c, i) => { const q = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2 + 4 * (c[3] - p[3]) ** 2; if (q < e) { e = q; m = i; } }); cual.set(p[5], m); for (let j = 0; j < 4; j++) s[m][j] += p[j] * p[4]; s[m][4] += p[4]; }
    s.forEach((q, i) => { if (q[4]) cen[i] = q.slice(0, 4).map(x => x / q[4]); });
  }
  const f = cen.map(c => [q5(c[0]), q5(c[1]), q5(c[2]), c[3] > 127 ? 255 : 0]);
  for (let i = 0; i < d.length; i += 4) { const c = f[cual.get(d[i] << 24 | d[i + 1] << 16 | d[i + 2] << 8 | d[i + 3])]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3]; }
}
const q5 = v => Math.round(Math.round(acota(v, 0, 255) / 255 * 31) / 31 * 255);
function registrar(nombre, w, h, fmt, d, { rx = REP, ry = REP, mips = 0 } = {}) {
  const f = FORMATOS[fmt], sinDos = n => n & (n - 1);
  if (sinDos(w) || sinDos(h) || w > 64 || h > 64) throw new Error('Medida no permitida en ' + nombre);
  let peso = 0; for (let l = 0; l <= mips; l++) peso += (w >> l) * (h >> l) * f.bits / 8;
  if (peso > f.tope) throw new Error(`La textura ${nombre} pesa ${peso} bytes y no cabe`);
  for (let i = 0; i < d.length; i += 4) if (fmt === 'ia') { const g = Math.round(d[i] / 17) * 17; d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = Math.round(d[i + 3] / 17) * 17; } else { for (let c = 0; c < 3; c++) d[i + c] = q5(d[i + c]); d[i + 3] = d[i + 3] > 127 ? 255 : 0; }
  if (f.colores < 256) paletizar(d, f.colores);
  /* Lo transparente toma el color del vecino para que el filtro no traiga bordes negros */
  if (fmt !== 'ia') for (let v = 0; v < 3; v++) { const o = d.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (o[i + 3] || o[i] + o[i + 1] + o[i + 2]) continue; let n = 0, s = [0, 0, 0]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (((y + b + h) % h) * w + (x + a + w) % w) * 4; if (o[j] + o[j + 1] + o[j + 2]) { n++; for (let c = 0; c < 3; c++) s[c] += o[j + c]; } } if (n) for (let c = 0; c < 3; c++) d[i + c] = s[c] / n; } }
  let t = gfx.porNombre[nombre];
  if (!t) { t = gfx.porNombre[nombre] = { nombre, capa: gfx.texturas.length }; if (t.capa >= CAPAS) throw new Error('Demasiadas texturas'); gfx.texturas.push(t); TX[nombre] = t.capa; }
  Object.assign(t, { w, h, fmt, peso, datos: new Uint8Array(d.buffer, d.byteOffset, d.byteLength), rx, ry, mips });
  if (gfx.gl) gfx.subirTextura(t);
  return t.capa;
}
/* Textura por fórmula: fn(x, y) devuelve [r,g,b,a?] de 0 a 255 */
function formula(nombre, w, h, fmt, fn, op) { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y); d.set([c[0], c[1], c[2], c[3] ?? 255], (y * w + x) * 4); } return registrar(nombre, w, h, fmt, d, op); }
/* Textura trazada: dibuja con líneas y curvas sobre un lienzo pequeño */
function trazo(nombre, w, h, fmt, fn, op) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; fn(g, w, h); return registrar(nombre, w, h, fmt, g.getImageData(0, 0, w, h).data, op); }
/* Ruido suave que se repite cada "per" celdas: sirve para texturas sin costura */
function ruidoP(x, y, tam, per, s) { const u = x / tam, v = y / tam, i = Math.floor(u), j = Math.floor(v), a = suave(u - i), b = suave(v - j), H = (p, q) => hash((p % per + per) % per, (q % per + per) % per, s); return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b; }
const entre = (a, b, f) => { const p = col(a), q = col(b); return [0, 1, 2].map(i => 255 * mezcla(p[i], q[i], acota(f, 0, 1))); };

function crearTexturas() {
  const mip = { mips: 2 };
  formula('blanco', 8, 8, '16', () => [255, 255, 255], { rx: FIJ, ry: FIJ });
  /* Suelo: tonos claros y neutros; el color final lo da el vértice */
  formula('pasto', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 8, 4, 1) * 0.5 + ruidoP(x, y, 4, 8, 2) * 0.3 + hash(x, y, 3) * 0.2, brizna = hash(x, y >> 2, 4) > 0.78 ? 0.16 : 0; return entre('#6f9a48', '#b9dc80', n * 1.1 - 0.08 + brizna); }, mip);
  formula('trebol', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 4, 8, 11) * 0.6 + ruidoP(x, y, 2, 16, 12) * 0.4; return entre('#4f7f3c', '#9cc868', n); }, mip);
  formula('tierra', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 8, 4, 21) * 0.5 + ruidoP(x, y, 4, 8, 22) * 0.3 + hash(x, y, 23) * 0.2, p = hash(x, y, 24) > 0.975; return p ? entre('#b89c78', '#dcc298', n) : entre('#9a744c', '#d4ac78', n); }, mip);
  formula('arena', 32, 32, '16', (x, y) => entre('#a88c60', '#dcc490', ruidoP(x, y, 4, 8, 31) * 0.6 + hash(x, y, 32) * 0.4), mip);
  formula('roca', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 8, 4, 41) * 0.55 + ruidoP(x, y, 4, 8, 42) * 0.3 + hash(x, y, 43) * 0.15, g = Math.abs(ruidoP(x, y, 8, 4, 44) - 0.5) < 0.035 ? -0.35 : 0; return entre('#5c5a60', '#c8c4bc', n * 1.1 + g); }, mip);
  formula('agua', 32, 32, '16', (x, y) => { const a = Math.sin((x + 5 * Math.sin(y * Math.PI / 8)) * Math.PI / 8) * Math.sin((y + 4 * Math.sin(x * Math.PI / 16)) * Math.PI / 8), n = ruidoP(x, y, 4, 8, 51); const v = 0.42 + a * 0.18 + n * 0.25; return Math.abs(a) < 0.07 && n > 0.42 ? [214, 240, 246] : entre('#2a6c9c', '#7cc4dc', v); }, mip);
  /* Cortezas, paja, maderas */
  formula('corteza', 32, 32, '16', (x, y) => { const n = ruidoP(x * 2, y * 0.5, 4, 16, 61), g = ruidoP(x, y / 4, 2, 16, 62); return entre('#4a3424', '#a88460', n * 0.6 + (g > 0.5 ? 0.35 : 0)); }, mip);
  formula('escama', 32, 32, '16', (x, y) => { const f = y >> 3, q = (x + (f & 1) * 4) & 7, r = y & 7, b = q === 0 || r === 7; return entre('#4c4038', '#b0a090', (b ? 0.05 : 0.45) + hash((x + (f & 1) * 4) >> 3, f, 63) * 0.4 + (r < 2 ? 0.15 : 0)); }, mip);
  formula('paja', 32, 32, '16', (x, y) => { const b = (y + Math.floor(hash(x >> 1, 7, 71) * 4)) % 11, h = hash(x, (y + Math.floor(hash(x >> 1, 7, 71) * 4)) / 11 | 0, 72); return entre('#6a4a26', '#e4c47c', 0.72 - (b > 8 ? 0.5 : b > 6 ? 0.2 : 0) + (h - 0.5) * 0.5); }, mip);
  formula('madera', 32, 32, '16', (x, y) => { const t = x >> 3, b = (x & 7) === 7, n = ruidoP(x, y / 4, 2, 16, 81); return entre('#4a3020', '#b48658', b ? 0 : 0.35 + hash(t, 1, 82) * 0.25 + n * 0.35); }, mip);
  formula('adobe', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 8, 4, 91) * 0.6 + hash(x, y, 92) * 0.25; return entre('#cdb48a', '#fbf0d2', n + 0.15); }, mip);
  formula('teja', 32, 32, '16', (x, y) => { const f = y >> 3, q = (x + (f & 1) * 4) & 7, r = y & 7, c = Math.sin((q + 0.5) / 8 * Math.PI); return entre('#6a2c1c', '#e08a5c', c * 0.75 - (r > 6 ? 0.6 : 0) + hash((x + (f & 1) * 4) >> 3, f, 95) * 0.2); }, mip);
  /* Vegetación recortada */
  const hoja = (g, x, y, l, a, ancho, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -ancho, l, 0); g.quadraticCurveTo(l * 0.5, ancho, 0, 0); g.fill(); g.restore(); };
  trazo('hojas', 64, 64, 'c4', g => {
    for (let k = 0; k < 190; k++) { const f = k / 190, a = hash(k, 1, 101) * 6.283, r = Math.sqrt(hash(k, 2, 101)) * (30 - f * 7), x = 32 + Math.cos(a) * r, y = 33 + Math.sin(a) * r * 0.92 - f * 3, luz = f * 0.6 + (32 - y) / 90 + hash(k, 3, 101) * 0.25; const c = entre('#27502c', '#c4dc7c', luz); hoja(g, x, y, 6 + hash(k, 4, 101) * 4, a + (hash(k, 5, 101) - 0.5) * 2, 2.6, `rgb(${c.map(Math.round)})`); }
  }, { rx: FIJ, ry: FIJ });
  /* Rama de araucaria vista desde arriba: brazos gruesos cubiertos de escamas verdes */
  trazo('ramaA', 64, 64, 'c4', g => {
    for (const [a, l] of [[-1.05, 26], [-0.78, 38], [-0.52, 48], [-0.26, 54], [0, 57], [0.26, 54], [0.52, 48], [0.78, 38], [1.05, 26]]) for (let p = 0; p < 3; p++) {
      g.strokeStyle = ['#1f4a34', '#3a7a4c', '#7cb468'][p]; g.lineWidth = [8, 5.5, 2][p]; g.beginPath(); g.moveTo(32, 62); g.quadraticCurveTo(32 + Math.sin(a) * l * 0.5, 62 - Math.cos(a) * l * 0.62, 32 + Math.sin(a) * l * 1.02 - (p === 2 ? 1 : 0), 62 - Math.cos(a) * l * 0.98); g.stroke();
      if (p === 1) for (let k = 4; k < l; k += 4) for (const s of [-1, 1]) { const x = 32 + Math.sin(a) * k, y = 62 - Math.cos(a) * k; hoja(g, x, y, 5.5, a - Math.PI / 2 + s * 0.9, 1.6, '#2c6440'); }
    }
  }, { rx: FIJ, ry: FIJ });
  trazo('arbolLejos', 32, 64, 'c8', g => { g.fillStyle = '#5a4430'; g.fillRect(14, 38, 5, 26); for (let k = 0; k < 120; k++) { const f = k / 120, a = hash(k, 1, 111) * 6.283, r = Math.sqrt(hash(k, 2, 111)), x = 16 + Math.cos(a) * r * 13, y = 24 + Math.sin(a) * r * 21; const c = entre('#28502e', '#a8c868', f * 0.5 + (30 - y) / 70 + 0.1); hoja(g, x, y, 6, a, 2.6, `rgb(${c.map(Math.round)})`); } }, { rx: FIJ, ry: FIJ });
  /* Araucaria: pisos de ramas que bajan y vuelven a subir en la punta, con aire entre ellos */
  trazo('pinoLejos', 32, 64, 'c8', g => {
    g.fillStyle = '#6a5a4c'; g.fillRect(14.5, 8, 3, 56); g.fillStyle = '#4c4038'; g.fillRect(16.5, 8, 1, 56);
    for (const [y, r, cae] of [[25, 11, 5], [19, 15, 4], [13.5, 14, 2], [8.5, 10, -1], [5, 5, -2.5]]) for (const [f, c, w] of [[1, '#24523a', 3], [0.95, '#3f7a4a', 2], [0.86, '#7fb068', 0.9]]) for (const s of [-1, 1]) for (const [q, b] of [[1, 0], [0.72, 1.6], [0.45, 2.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(16, y - (3 - w) * 0.4); g.quadraticCurveTo(16 + s * r * q * 0.6, y + cae + b - (3 - w) * 0.5, 16 + s * r * q * f, y + cae * 0.35 + b * 0.6 - 2 - (3 - w) * 0.4); g.stroke(); }
  }, { rx: FIJ, ry: FIJ });
  trazo('mata', 32, 32, '16', g => { for (let k = 0; k < 15; k++) { const x = 4 + k * 1.7, a = -Math.PI / 2 + (k - 7) * 0.1 + (hash(k, 1, 121) - 0.5) * 0.3, c = entre('#4c8438', '#c4e084', hash(k, 2, 121)); hoja(g, x, 32, 16 + hash(k, 3, 121) * 14, a, 1.7, `rgb(${c.map(Math.round)})`); } }, { rx: FIJ, ry: FIJ });
  trazo('flores', 32, 32, '16', g => { for (let k = 0; k < 9; k++) { const x = 5 + k * 2.7, a = -Math.PI / 2 + (k - 4) * 0.12; hoja(g, x, 32, 15 + hash(k, 3, 122) * 9, a, 1.4, '#5c9440'); } for (const [x, y, c] of [[8, 10, '#f4f0e4'], [17, 6, '#f0c848'], [25, 12, '#e07088'], [13, 17, '#f4f0e4']]) { g.fillStyle = c; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.257) * 2.4, y + Math.sin(p * 1.257) * 2.4, 1.7, 0, 7); g.fill(); } g.fillStyle = '#c87828'; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); } }, { rx: FIJ, ry: FIJ });
  trazo('trigo', 32, 64, 'c8', g => { for (let k = 0; k < 13; k++) { const x = 3 + k * 2.2, y = 6 + hash(k, 1, 131) * 16, d = (hash(k, 2, 131) - 0.5) * 5; g.strokeStyle = k % 2 ? '#b48c3c' : '#8c7034'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x, 34, x + d, y + 8); g.stroke(); for (let p = 0; p < 5; p++) for (const s of [-1, 1]) hoja(g, x + d * (1 - p * 0.1), y + 11 - p * 2.6, 4.4, -Math.PI / 2 + s * 0.45, 1.5, p > 2 ? '#fce498' : '#dcb044'); } }, { rx: FIJ, ry: FIJ });
  trazo('junco', 32, 64, 'c8', g => { for (let k = 0; k < 9; k++) { const x = 4 + k * 3, y = 8 + hash(k, 1, 141) * 22; g.strokeStyle = k % 2 ? '#4c8c48' : '#8cb45c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x, 36, x + (hash(k, 2, 141) - 0.5) * 9, y); g.stroke(); if (k % 3 === 1) { g.strokeStyle = '#6c4428'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y + 14); g.stroke(); } } }, { rx: FIJ, ry: FIJ });
  trazo('matorral', 64, 64, 'c4', g => { for (let k = 0; k < 150; k++) { const f = k / 150, a = hash(k, 1, 151) * 6.283, r = Math.sqrt(hash(k, 2, 151)), x = 32 + Math.cos(a) * r * 29, y = 40 + Math.sin(a) * r * 23, c = entre('#254c2a', '#a4cc6c', f * 0.55 + (44 - y) / 80); hoja(g, x, y, 8, a, 2.8, `rgb(${c.map(Math.round)})`); } for (const [x, y] of [[18, 34], [30, 25], [44, 33], [36, 45], [22, 50], [50, 47]]) { g.fillStyle = '#c83050'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); g.fillStyle = '#f4a0a8'; g.fillRect(x - 1, y - 1, 1.4, 1.4); } }, { rx: FIJ, ry: FIJ });
  /* Ropa: neutras, se tiñen con el vértice */
  formula('tela', 32, 32, '16', (x, y) => { const v = 200 + ((x + y) % 4 < 2 ? 14 : -6) + (ruidoP(x, y, 8, 4, 161) - 0.5) * 50 + ((x >> 1) + (y >> 1) & 1 ? 8 : 0); return [v, v, v * 0.98]; });
  formula('cuero', 32, 32, '16', (x, y) => { const c = (x & 15) === 0 || (y & 15) === 0, p = (x & 15) === 2 && y % 4 < 2, v = 190 + (ruidoP(x, y, 4, 8, 162) - 0.5) * 80 - (c ? 70 : 0) + (p ? 50 : 0); return [v, v * 0.97, v * 0.92]; });
  formula('piel', 16, 16, '16', (x, y) => { const v = 236 + (ruidoP(x, y, 4, 4, 163) - 0.5) * 24; return [v, v, v]; });
  formula('pelo', 32, 32, '16', (x, y) => { const v = 150 + hash(x, 1, 164) * 70 + ruidoP(x, y / 2, 4, 8, 165) * 50 + (y > 6 && y < 11 ? 30 : 0); return [v, v, v * 1.04]; });
  formula('pelaje', 32, 32, '16', (x, y) => { const v = 176 + (hash(x, y >> 2, 166) - 0.5) * 50 + (ruidoP(x, y, 8, 4, 167) - 0.5) * 60; return [v, v, v]; });
  /* Caballo overo: manchas grandes sobre blanco. Cuerda del lazo */
  formula('manchas', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 16, 2, 171) * 0.6 + ruidoP(x, y, 8, 4, 172) * 0.4, v = 214 + (hash(x, y >> 2, 173) - 0.5) * 40; return n > 0.53 ? [v * 0.62, v * 0.4, v * 0.27] : [v * 1.12, v * 1.08, v]; });
  formula('cuerda', 16, 16, '16', (x, y) => { const v = (x + y) % 5 < 2 ? 130 : 222; return [v, v * 0.93, v * 0.8]; });
  /* Metal con reflejo por entorno: la coordenada la calcula el vértice según su normal */
  formula('metal', 32, 32, '16', (x, y) => { const v = y / 31, h = v < 0.42 ? mezcla(250, 176, v / 0.42) : v < 0.5 ? mezcla(90, 120, (v - 0.42) * 12) : mezcla(130, 205, (v - 0.5) * 2), l = Math.exp(-((x - 10) ** 2 + (y - 8) ** 2) / 18) * 90; return [h + l, h + l, h * 1.05 + l]; }, { rx: FIJ, ry: FIJ });
  /* Guarda tejida: motivo escalonado propio, sin copiar un diseño ritual específico */
  const guarda = (n, a, b, c) => formula(n, 32, 16, '16', (x, y) => { const q = x & 15, d = Math.abs(q - 7.5) | 0, e = Math.abs(y - 7.5) | 0; if (e > 6) return entre(c, c, 0); return (d >> 1) + (e >> 1) < 3 ? ((d >> 1) + (e >> 1) < 1 ? entre(c, c, 0) : entre(b, b, 0)) : (d >> 1) + (e >> 1) === 3 ? entre(a, a, 0) : entre(a, '#101010', 0.35); });
  guarda('guardaRoja', '#a83028', '#f0e4c4', '#281820'); guarda('guardaNegra', '#2c2434', '#f0e8d4', '#a83028'); guarda('guardaAzul', '#2c4878', '#f0e4c4', '#c84838'); guarda('guardaVerde', '#3c6838', '#f0e4c4', '#28201c');
  formula('plata', 16, 16, '16', (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5), v = d < 6 ? 235 - Math.abs(d - 4) * 22 : 120; return [v, v, v * 1.05]; });
  /* Efectos: gris con transparencia */
  formula('sombra', 32, 32, 'ia', (x, y) => { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5; return [255, 255, 255, 255 * suave((1 - d) * 1.5)]; }, { rx: FIJ, ry: FIJ });
  formula('humo', 32, 32, 'ia', (x, y) => { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5, n = ruidoP(x, y, 8, 4, 171); return [200 + n * 55, 0, 0, 255 * acota((1 - d) * 1.6 * (0.55 + n * 0.7), 0, 1)]; }, { rx: FIJ, ry: FIJ });
  formula('destello', 32, 32, 'ia', (x, y) => { const a = Math.abs(x - 15.5) / 15.5, b = Math.abs(y - 15.5) / 15.5, d = Math.hypot(a, b); return [255, 0, 0, 255 * acota(Math.max(1 - a * 7 - b, 1 - b * 7 - a, 1 - d * 2.2), 0, 1)]; }, { rx: FIJ, ry: FIJ });
  formula('franja', 16, 16, 'ia', (x, y) => [255, 0, 0, (x + y & 7) < 4 ? 255 : 150]);
  formula('estela', 32, 32, 'ia', (x, y) => [255, 0, 0, 255 * suave(x / 31) * suave(1 - Math.abs(y - 15.5) / 15.5)], { rx: FIJ, ry: FIJ });
  formula('nube', 64, 32, 'ia', (x, y) => { let v = 0; for (const [cx, cy, r] of [[18, 20, 11], [31, 14, 13], [45, 19, 11], [10, 24, 6], [55, 24, 6], [32, 24, 12]]) v = Math.max(v, 1 - Math.hypot((x - cx) / r, (y - cy) / (r * 0.75))); return [190 + acota(20 - y, 0, 14) * 5, 0, 0, 255 * suave(v * 2.2) * (y > 30 ? 0.4 : 1)]; }, { rx: FIJ, ry: FIJ });
  formula('astro', 32, 32, 'ia', (x, y) => { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5; return [255, 0, 0, d < 0.42 ? 255 : 255 * suave((1 - d) * 0.9) * 0.6]; }, { rx: FIJ, ry: FIJ });
  formula('luna', 32, 32, 'ia', (x, y) => { const d = Math.hypot(x - 15.5, y - 15.5) / 12, n = ruidoP(x, y, 8, 4, 181); return [215 + (n > 0.55 ? -34 : 20), 0, 0, d < 1 ? 255 : 255 * suave(1 - (d - 1) * 4) * 0.4]; }, { rx: FIJ, ry: FIJ });
  /* Fuego en 4 cuadros */
  for (let f = 0; f < 4; f++) formula('fuego' + f, 32, 32, '16', (x, y) => { const h = (31 - y) / 31, n = ruidoP(x, y + f * 8, 4, 8, 191) * 0.55 + ruidoP(x + f * 5, y + f * 8, 8, 4, 192) * 0.45, m = Math.abs(x - 15.5 + Math.sin(y * 0.35 + f * 1.571) * 3 * h) / (13 * (1 - h * 0.75)) + h * 0.55 + (n - 0.5) * 0.9; return m > 0.92 ? [0, 0, 0, 0] : m < 0.32 ? [255, 250, 206] : m < 0.55 ? [255, 214, 74] : m < 0.76 ? [246, 144, 40] : [210, 62, 28]; }, { rx: FIJ, ry: FIJ });
  /* Montaña: bosque abajo, roca y nieve arriba */
  formula('nieve', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 4, 8, 201) * 0.5 + ruidoP(x, y, 8, 4, 202) * 0.5; return entre('#b8c8dc', '#ffffff', n * 1.2); }, mip);
  formula('monte', 32, 32, '16', (x, y) => { const n = ruidoP(x, y, 4, 8, 211) * 0.5 + hash(x, y, 212) * 0.5; return entre('#808890', '#e8ece8', n); }, mip);
  crearTexturasLugares(); crearCaras(); crearIconos(); crearLetras();
}

/* ---------- Rostros: tres miradas y tres bocas por tipo, intercambiables ---------- */
function crearCaras() {
  const tipos = {
    joven: { iris: '#4a2c18', ceja: '#201820', g: 2.2 }, mujer: { iris: '#4a2c18', ceja: '#282028', g: 1.4, pestana: 1, labio: '#a04840' },
    nino: { iris: '#40281a', ceja: '#282028', g: 1.5, grande: 1.18 }, viejo: { iris: '#40281c', ceja: '#a8a4a8', g: 2.8, arruga: 1 }, vieja: { iris: '#40281c', ceja: '#b8b4b8', g: 1.8, arruga: 1, labio: '#905048' },
    soldado: { iris: '#4a5a60', ceja: '#583420', g: 2.4, barba: '#6a4028' }, noble: { iris: '#40586c', ceja: '#58402c', g: 2.6, barba: '#7c5c3c', arruga: 0.6 },
    fuerte: { iris: '#3c2414', ceja: '#1c1820', g: 3.2, cen: 2 }, tuerto: { iris: '#3c2414', ceja: '#1c1820', g: 3.4, cen: 2, ciego: 1, arruga: 0.5 }, bravo: { iris: '#4a2814', ceja: '#2c1618', g: 3.8, cen: 3.6, cicatriz: 1 },
    moreno: { iris: '#38302c', ceja: '#1c181c', g: 3.4, cen: 3, barba: '#2c2428', arruga: 0.6 }, hidalgo: { iris: '#4c6048', ceja: '#4c3018', g: 2.2, bigote: '#583818' }, claro: { iris: '#4c6470', ceja: '#785030', g: 1.9 }, dama: { iris: '#4c6048', ceja: '#6c3820', g: 1.3, pestana: 1, labio: '#c03848' }
  };
  for (const [k, t] of Object.entries(tipos)) {
    const e = t.grande || 1;
    [1, 0.5, 0].forEach((abre0, n) => trazo('ojos_' + k + n, 64, 32, 'c4', g => {
      for (const s of [-1, 1]) {
        const abre = t.ciego && s > 0 ? 0 : abre0;
        const x = 32 + s * 13.5, y = 18;
        g.save(); g.translate(x, y); g.scale(s, 1);
        if (abre > 0) {
          g.save(); g.beginPath(); g.ellipse(0, 0, 7.6 * e, 6.2 * e, 0, 0, 7); g.clip(); g.beginPath(); g.rect(-10, -7 * e + (1 - abre) * 8.5, 20, 16); g.clip();
          g.fillStyle = '#f4ece0'; g.fillRect(-10, -8, 20, 16); g.fillStyle = t.iris; g.beginPath(); g.ellipse(-0.6, 0.2, 4 * e, 5 * e, 0, 0, 7); g.fill(); g.fillStyle = '#140c0c'; g.beginPath(); g.arc(-0.6, 0.4, 2.1 * e, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(-0.6 - 2.4 * s, -3, 2.2, 2.2); g.restore();
          g.strokeStyle = '#20141a'; g.lineWidth = t.pestana ? 2.4 : 1.9; g.beginPath(); if (abre === 1) { g.moveTo(-7.4 * e, 0.4); g.quadraticCurveTo(-1, -8.6 * e, 7.8 * e, -0.6); if (t.pestana) g.lineTo(9.6, -2.6); } else { g.moveTo(-7.2 * e, 0.6); g.quadraticCurveTo(0, -0.8, 7.8 * e, 0.4); } g.stroke();
        } else { g.strokeStyle = '#20141a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-7 * e, 1); g.quadraticCurveTo(0, 5.4, 7.6 * e, 0.6); g.stroke(); }
        g.strokeStyle = t.ceja; g.lineWidth = t.g; const c = abre === 1 ? 0 : 1.4; const ce = t.cen || 0; g.beginPath(); g.moveTo(-6.6, -9.4 * e + c + ce); g.quadraticCurveTo(1, -13 * e + c + ce * 0.6, 8.6, -8.6 * e + c - ce * 0.5); g.stroke();
        if (t.ciego && s > 0) { g.strokeStyle = '#8c4c34'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-2, -13); g.lineTo(3, 11); g.stroke(); } if (t.cicatriz && s < 0) { g.strokeStyle = '#8c4c34'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(8, 3); g.lineTo(13, 11); g.stroke(); }
        if (t.arruga) { g.strokeStyle = '#6c4430'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-5, 7.6); g.quadraticCurveTo(1, 10.4, 7, 7); g.moveTo(9.4, 1); g.lineTo(12.6, 3); g.stroke(); }
        g.restore();
      }
    }, { rx: FIJ, ry: FIJ }));
    ['neutra', 'habla', 'esfuerzo'].forEach((b, n) => trazo('boca_' + k + n, 64, 32, 'c4', g => {
      const y = 15;
      if (t.barba) { g.fillStyle = t.barba; g.beginPath(); g.moveTo(10, -2); g.quadraticCurveTo(12, 32, 32, 32); g.quadraticCurveTo(52, 32, 54, -2); g.lineTo(46, 6); g.quadraticCurveTo(32, 3, 18, 6); g.fill(); }
      if (t.bigote) { g.strokeStyle = t.bigote; g.lineWidth = 3; g.beginPath(); g.moveTo(21.5, 11.5); g.quadraticCurveTo(27, 6.5, 32, 9); g.quadraticCurveTo(37, 6.5, 42.5, 11.5); g.stroke(); g.fillStyle = t.bigote; g.beginPath(); g.moveTo(29, 23); g.lineTo(35, 23); g.lineTo(32, 31); g.fill(); }
      g.lineWidth = 1.9; g.strokeStyle = t.labio || '#7c3c30';
      if (b === 'neutra') { g.beginPath(); g.moveTo(24.5, y); g.quadraticCurveTo(32, y + 2.4, 39.5, y); g.stroke(); g.lineWidth = 1; g.strokeStyle = '#6c402c'; if (!t.barba) { g.beginPath(); g.moveTo(28.5, y + 4.6); g.lineTo(35.5, y + 4.6); g.stroke(); } }
      else if (b === 'habla') { g.fillStyle = '#4c1418'; g.beginPath(); g.ellipse(32, y + 1.5, 5.6, 4.8, 0, 0, 7); g.fill(); g.fillStyle = '#c86058'; g.beginPath(); g.ellipse(32, y + 4, 3.4, 1.8, 0, 0, 7); g.fill(); g.fillStyle = '#f4ece0'; g.fillRect(28.4, y - 2.4, 7.2, 1.6); g.beginPath(); g.ellipse(32, y + 1.5, 5.8, 5, 0, 0, 7); g.stroke(); }
      else { g.fillStyle = '#f0e8dc'; g.fillRect(24.6, y - 2.2, 14.8, 5.2); g.strokeStyle = '#5c2020'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(24.6, y + 0.4); g.lineTo(39.4, y + 0.4); g.stroke(); g.lineWidth = 1.8; g.strokeRect(24.6, y - 2.4, 14.8, 5.6); }
      if (t.arruga) { g.strokeStyle = '#6c4430'; g.lineWidth = 1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 9, 3); g.quadraticCurveTo(32 + s * 13, 9, 32 + s * 12, 17); g.stroke(); } }
    }, { rx: FIJ, ry: FIJ }));
  }
}

/* ---------- Iconos y marcos de la interfaz ---------- */
function crearIconos() {
  const F = { rx: FIJ, ry: FIJ }, linea = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const asta = (g, x0, y0, x1, y1) => { linea(g, '#281c18', 5, x0, y0, x1, y1); linea(g, '#a87444', 2.6, x0, y0, x1, y1); };
  trazo('i_lanza', 32, 32, '16', g => { asta(g, 5, 27, 21, 11); g.fillStyle = '#281c18'; g.beginPath(); g.moveTo(17, 11); g.lineTo(29, 3); g.lineTo(21, 15); g.fill(); g.fillStyle = '#e4ecf0'; g.beginPath(); g.moveTo(19, 11.4); g.lineTo(27, 5); g.lineTo(21, 13); g.fill(); linea(g, '#c83828', 2.4, 16.5, 12.5, 19.5, 15.5); }, F);
  trazo('i_vara', 32, 32, '16', g => asta(g, 5, 27, 27, 5), F);
  trazo('i_maza', 32, 32, '16', g => { asta(g, 5, 27, 18, 14); linea(g, '#281c18', 13, 19, 13, 23, 9); linea(g, '#8c5c34', 9.5, 19, 13, 23, 9); linea(g, '#c89460', 3, 18, 11, 21, 8); }, F);
  trazo('i_puno', 32, 32, '16', g => { g.fillStyle = '#281c18'; g.beginPath(); g.arc(16, 16, 10, 0, 7); g.fill(); g.fillStyle = '#c88c5c'; g.beginPath(); g.arc(16, 16, 8, 0, 7); g.fill(); for (const x of [12, 16, 20]) linea(g, '#7c4c30', 1.4, x, 9, x, 15); }, F);
  trazo('i_corazon', 32, 32, '16', g => { const c = (r, q) => { g.fillStyle = q; g.beginPath(); g.moveTo(16, 16 + 12 * r); g.bezierCurveTo(16 - 20 * r, 16 - 1 * r, 16 - 11 * r, 16 - 15 * r, 16, 16 - 5 * r); g.bezierCurveTo(16 + 11 * r, 16 - 15 * r, 16 + 20 * r, 16 - 1 * r, 16, 16 + 12 * r); g.fill(); }; c(1.12, '#301018'); c(0.9, '#e84848'); g.fillStyle = '#ffc0b0'; g.beginPath(); g.ellipse(10.5, 11, 2.6, 2, -0.6, 0, 7); g.fill(); }, F);
  trazo('i_espada', 32, 32, '16', g => { linea(g, '#281c18', 7, 8, 24, 27, 5); linea(g, '#e4ecf0', 4, 9, 23, 26, 6); linea(g, '#281c18', 6, 6, 18, 14, 26); linea(g, '#e8c050', 3.4, 7, 19, 13, 25); linea(g, '#8c5430', 4, 4, 28, 9, 23); }, F);
  trazo('i_lazo', 32, 32, '16', g => { for (const [w, c] of [[6, '#281c18'], [3.4, '#e0c070']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(19, 12, 9, 7, -0.4, 0, 7); g.stroke(); linea(g, c, w, 11, 16, 4, 28); } }, F);
  trazo('i_cuerno', 32, 32, '16', g => { g.strokeStyle = '#281c18'; g.lineWidth = 9; g.beginPath(); g.arc(12, 8, 13, 0.2, 1.75); g.stroke(); g.strokeStyle = '#e8d8a8'; g.lineWidth = 6; g.beginPath(); g.arc(12, 8, 13, 0.2, 1.75); g.stroke(); g.strokeStyle = '#a83028'; g.lineWidth = 6; g.beginPath(); g.arc(12, 8, 13, 0.85, 1.05); g.stroke(); g.fillStyle = '#684428'; g.beginPath(); g.ellipse(25, 9, 5.4, 3, -0.1, 0, 7); g.fill(); }, F);
  trazo('i_muday', 32, 32, '16', g => { g.fillStyle = '#281c18'; g.beginPath(); g.ellipse(16, 19, 11, 10.5, 0, 0, 7); g.fill(); g.fillRect(9, 4, 14, 8); g.fillStyle = '#b8683c'; g.beginPath(); g.ellipse(16, 19, 9, 8.5, 0, 0, 7); g.fill(); g.fillRect(11, 6, 10, 6); g.fillStyle = '#f0e0b8'; g.fillRect(8, 16, 16, 3); g.fillStyle = '#e09868'; g.fillRect(11, 6, 10, 2); }, F);
  trazo('i_canasto', 32, 32, '16', g => { g.fillStyle = '#281c18'; g.beginPath(); g.ellipse(16, 18, 13, 10, 0, 0, 7); g.fill(); g.fillStyle = '#c89448'; g.beginPath(); g.ellipse(16, 19, 11, 8, 0, 0, 7); g.fill(); g.fillStyle = '#8c5428'; for (const x of [10, 15, 20]) { g.beginPath(); g.ellipse(x, 12, 3, 4, 0.2, 0, 7); g.fill(); } }, F);
  trazo('i_mira', 32, 32, '16', g => { for (let k = 0; k < 4; k++) { g.save(); g.translate(16, 16); g.rotate(k * Math.PI / 2); g.fillStyle = '#381410'; g.beginPath(); g.moveTo(0, -5); g.lineTo(-6, -15); g.lineTo(0, -12); g.lineTo(6, -15); g.fill(); g.fillStyle = '#f8c040'; g.beginPath(); g.moveTo(0, -7); g.lineTo(-3.6, -13); g.lineTo(0, -10.8); g.lineTo(3.6, -13); g.fill(); g.restore(); } }, F);
  trazo('i_flecha', 32, 32, '16', g => { g.fillStyle = '#201418'; g.beginPath(); g.moveTo(16, 2); g.lineTo(29, 28); g.lineTo(16, 22); g.lineTo(3, 28); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(16, 7); g.lineTo(24.5, 24); g.lineTo(16, 19.5); g.lineTo(7.5, 24); g.fill(); }, F);
  trazo('i_aviso', 32, 32, '16', g => { g.fillStyle = '#301010'; g.beginPath(); g.moveTo(16, 1); g.lineTo(31, 16); g.lineTo(16, 31); g.lineTo(1, 16); g.fill(); g.fillStyle = '#e83c28'; g.beginPath(); g.moveTo(16, 4); g.lineTo(28, 16); g.lineTo(16, 28); g.lineTo(4, 16); g.fill(); g.fillStyle = '#fff4d0'; g.fillRect(14.4, 8, 3.4, 9.6); g.fillRect(14.4, 20, 3.4, 3.4); }, F);
  trazo('i_habla', 32, 32, '16', g => { g.fillStyle = '#281c18'; g.beginPath(); g.ellipse(16, 13, 13, 11, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(9, 20); g.lineTo(8, 31); g.lineTo(18, 22); g.fill(); g.fillStyle = '#fff8e8'; g.beginPath(); g.ellipse(16, 13, 10.8, 8.8, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(11, 19); g.lineTo(10, 27); g.lineTo(17, 21); g.fill(); g.fillStyle = '#a83028'; for (const x of [11, 16, 21]) { g.beginPath(); g.arc(x, 13, 1.8, 0, 7); g.fill(); } }, F);
  /* Botón redondo y marco de panel: greda pulida con borde claro, tomados de la alfarería, no de otro juego */
  trazo('boton', 32, 32, '16', g => { g.fillStyle = '#18101a'; g.beginPath(); g.arc(16, 16, 15.5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(16, 16, 13.6, 0, 7); g.fill(); g.fillStyle = '#b8b0b4'; g.beginPath(); g.arc(16, 17, 12, 0, 7); g.fill(); g.fillStyle = '#d8d2d4'; g.beginPath(); g.arc(16, 15, 10.6, 0, 7); g.fill(); }, F);
  formula('panel', 32, 32, '16', (x, y) => { const e = Math.min(x, y, 31 - x, 31 - y), r = Math.hypot(Math.max(0, 6 - Math.min(x, 31 - x)), Math.max(0, 6 - Math.min(y, 31 - y))); if (r > 6) return [0, 0, 0, 0]; if (r > 4.9 || e < 1) return [30, 20, 28]; if (r > 3.6 || e < 2) return [226, 190, 120]; if (e === 2) return [120, 72, 44]; return [42, 30, 48]; }, F);
  formula('trama', 16, 16, '16', (x, y) => { const d = Math.abs((x & 7) - 3.5) + Math.abs((y & 7) - 3.5); return d < 2 ? [168, 48, 40] : d < 3.2 ? [226, 190, 120] : [58, 36, 46]; });
}

/* ---------- Letras propias: cada una es un trazo a pluma sobre una caja de 9 de alto ---------- */
const LETRAS = {
  A: [7, 'M.6 9L3.5 0L6.4 9M1.7 6H5.3'], B: [6.4, 'M1 0V9H3.3C6.6 9 6.6 4.4 3.3 4.4H1M3 4.4C5.8 4.4 5.8 0 3 0H1'], C: [6.6, 'M6 1.5C4.4-.7 .9 0 .9 4.5S4.4 9.7 6 7.5'], D: [7, 'M1 0V9H2.5C7.2 9 7.2 0 2.5 0H1'], E: [5.6, 'M5 0H1V9H5M1 4.4H4.4'], F: [5.4, 'M5 0H1V9M1 4.4H4.3'],
  G: [7, 'M6 1.5C4.4-.7 .9 0 .9 4.5S4.4 9.7 6 7.5V5H3.9'], H: [7, 'M1 0V9M6 0V9M1 4.4H6'], I: [2.2, 'M1 0V9'], J: [5, 'M4 0V6.5C4 9.6 1.1 9.6 .6 7.2'], K: [6.2, 'M1 0V9M5.5 0L1 5.2M2.6 3.6L5.8 9'], L: [5.4, 'M1 0V9H5'], M: [8.4, 'M1 9V0L4.2 6L7.4 0V9'], N: [7, 'M1 9V0L6 9V0'],
  O: [7.8, 'M3.9 0C-.1 0-.1 9 3.9 9S7.9 0 3.9 0'], P: [6.2, 'M1 9V0H3.2C6.5 0 6.5 5 3.2 5H1'], Q: [7.8, 'M3.9 0C-.1 0-.1 9 3.9 9S7.9 0 3.9 0M4.6 6.4L7 9.6'], R: [6.4, 'M1 9V0H3.2C6.5 0 6.5 4.8 3.2 4.8H1M3.4 4.8L5.9 9'], S: [6, 'M5.1 1.4C3.9-.5 .9-.2 .9 2.3C.9 5 5.3 3.9 5.3 6.6C5.3 9.6 1.7 9.7 .6 7.5'], T: [6.4, 'M.4 0H6M3.2 0V9'],
  U: [7, 'M1 0V6C1 10 6 10 6 6V0'], V: [6.8, 'M.5 0L3.4 9L6.3 0'], W: [9.8, 'M.5 0L2.7 9L4.9 2L7.1 9L9.3 0'], X: [6.4, 'M.7 0L5.7 9M5.7 0L.7 9'], Y: [6.4, 'M.5 0L3.2 4.6L5.9 0M3.2 4.6V9'], Z: [6.2, 'M.8 0H5.5L.7 9H5.7'],
  a: [5.8, 'M4.8 3V9M4.8 5.5C4.3 2.2 .8 2.4 .8 6S4.3 9.8 4.8 6.5'], b: [5.8, 'M1 0V9M1 5.5C1.5 2.2 5 2.4 5 6S1.5 9.8 1 6.5'], c: [5, 'M4.4 4C3.3 2.3 .8 2.9 .8 6S3.3 9.7 4.4 8'], d: [5.8, 'M4.8 0V9M4.8 5.5C4.3 2.2 .8 2.4 .8 6S4.3 9.8 4.8 6.5'], e: [5.6, 'M.9 5.8H4.9C4.9 2 .8 2 .8 6S3.8 9.8 4.7 7.8'], f: [3.9, 'M3.7 .3C2.2-.4 1.6 .6 1.6 2V9M.3 3.3H3.3'],
  g: [5.8, 'M4.8 3V9.5C4.8 12.6 1.6 12.4 1 11M4.8 5.5C4.3 2.2 .8 2.4 .8 6S4.3 9.8 4.8 6.5'], h: [5.8, 'M1 0V9M1 5.2C1.6 2.4 4.8 2.2 4.8 5.4V9'], i: [2.2, 'M1 3.2V9M1 .5V.6'], j: [3, 'M2 3.2V10C2 11.8 .9 12 .3 11.7M2 .5V.6'], k: [5.2, 'M1 0V9M4.4 3L1 6.5M2.3 5.3L4.7 9'], l: [2.2, 'M1 0V9'], m: [8.6, 'M1 3V9M1 5C1.5 2.5 4.3 2.3 4.3 5.2V9M4.3 5C4.8 2.5 7.6 2.3 7.6 5.2V9'], n: [5.8, 'M1 3V9M1 5.2C1.6 2.4 4.8 2.2 4.8 5.4V9'],
  o: [6, 'M3 3C-.1 3-.1 9 3 9S6.1 3 3 3'], p: [5.8, 'M1 3V12M1 5.5C1.5 2.2 5 2.4 5 6S1.5 9.8 1 6.5'], q: [5.8, 'M4.8 3V12M4.8 5.5C4.3 2.2 .8 2.4 .8 6S4.3 9.8 4.8 6.5'], r: [4, 'M1 3V9M1 5.4C1.3 3.4 2.5 2.8 3.6 3.2'], s: [4.8, 'M4.1 4C3.2 2.6 .9 2.7 .9 4.4C.9 6.2 4.2 5.8 4.2 7.6C4.2 9.5 1.4 9.5 .6 8'], t: [4, 'M1.6 1V7.4C1.6 9 2.5 9.3 3.5 8.8M.3 3.3H3.4'],
  u: [5.8, 'M1 3V6.6C1 9.8 4.2 9.6 4.8 6.8M4.8 3V9'], v: [5.4, 'M.5 3L2.7 9L4.9 3'], w: [8, 'M.5 3L2.2 9L4 4.4L5.8 9L7.5 3'], x: [5.2, 'M.7 3L4.5 9M4.5 3L.7 9'], y: [5.6, 'M.6 3L2.8 9M5 3L2.4 10.5C2 11.8 1.2 12 .6 11.7'], z: [5, 'M.8 3H4.2L.7 9H4.5'],
  0: [6.4, 'M3.2 0C-.1 0-.1 9 3.2 9S6.5 0 3.2 0'], 1: [4.6, 'M1 2L3 0V9'], 2: [6, 'M.9 2.2C1.2-.9 5.4-.6 5.1 2.6C4.9 4.6 2 6.4 .8 9H5.3'], 3: [6, 'M.9 1.3C2.2-.9 5.1 0 4.9 2.4C4.7 4 3.4 4.3 2.4 4.3C4 4.3 5.4 5 5.2 6.8C5 9.6 1.7 9.8 .7 7.6'], 4: [6.2, 'M4.3 9V0L.6 6.2H5.7'], 5: [6, 'M4.9 0H1.5L1.1 4.1C3 3 5.3 3.8 5.2 6.2C5.1 9.4 1.8 9.7 .7 7.8'],
  6: [6.2, 'M4.7 .4C2.4 .8 .9 3.3 .9 6C.9 10 5.3 9.9 5.3 6.5C5.3 3.2 1.6 3.3 1 6'], 7: [5.8, 'M.7 0H5.1L2.2 9'], 8: [6.2, 'M3.1 0C.5 0 .5 4.2 3.1 4.2S5.7 0 3.1 0M3.1 4.2C-.1 4.2-.1 9 3.1 9S6.3 4.2 3.1 4.2'], 9: [6.2, 'M1.5 8.6C3.8 8.2 5.3 5.7 5.3 3C5.3-1 .9-.9 .9 2.5C.9 5.8 4.6 5.7 5.2 3'],
  '.': [2.6, 'M1.2 8.8V8.9'], ',': [2.6, 'M1.4 8.6L.8 10.6'], ':': [2.6, 'M1.2 4.2V4.3M1.2 8.6V8.7'], ';': [2.6, 'M1.4 4.2V4.3M1.4 8.6L.8 10.6'], '!': [2.6, 'M1.2 0V6M1.2 8.8V8.9'], '¡': [2.6, 'M1.2 3.2V3.3M1.2 6V12'], '?': [5.4, 'M.8 1.8C1.2-.8 4.8-.6 4.6 2.2C4.5 4 2.6 4.2 2.6 6.2M2.6 8.8V8.9'], '¿': [5.4, 'M2.8 3.2V3.3M2.8 5.8C2.8 7.8 .9 8 .8 9.8C.6 12.6 4.2 12.8 4.6 10.2'],
  '-': [4.2, 'M.8 5H3.4'], '+': [6, 'M.8 5H5.2M3 2.8V7.2'], '/': [4.6, 'M.6 9.6L4-.4'], '%': [8, 'M1.4 9L6.4 0M1.8 .6V1.8M6 7.4V8.6'], '(': [3, 'M2.4-.8C.4 2.4 .4 7 2.4 10.2'], ')': [3, 'M.6-.8C2.6 2.4 2.6 7 .6 10.2'], '"': [4, 'M1 0V2M3 0V2'], "'": [2.2, 'M1 0V2'], '>': [5, 'M1 2.4L4 5L1 7.6'], '×': [5.4, 'M1 3.4L4.4 7.4M4.4 3.4L1 7.4']
};
const FUENTE = {};
const TILDES = { '\u0301': (m, y) => `M${m - 0.4} ${y}L${m + 1.2} ${y - 1.7}`, '\u0303': (m, y) => `M${m - 2} ${y - 0.4}C${m - 1} ${y - 2.2} ${m + 0.8} ${y + 0.8} ${m + 2} ${y - 1.2}`, '\u0308': (m, y) => `M${m - 1.4} ${y - 0.6}V${y - 0.5}M${m + 1.4} ${y - 0.6}V${y - 0.5}` };
function crearLetras() {
  const todas = [...Object.keys(LETRAS), ...'áéíóúüñÁÉÍÓÚÑ'], porHoja = 20;
  for (let h = 0; h * porHoja < todas.length; h++) {
    trazo('letras' + h, 64, 64, 'ia', g => {
      g.strokeStyle = '#fff'; g.lineWidth = 1.45;
      todas.slice(h * porHoja, (h + 1) * porHoja).forEach((ch, k) => {
        const [base, marca] = ch.normalize('NFD'), x = k % 5 * 12, y = Math.floor(k / 5) * 16; let [an, d] = LETRAS[ch] || LETRAS[base];
        if (marca && base === 'i') d = 'M1 3.2V9';
        FUENTE[ch] = { u: x, v: y, an, hoja: 'letras' + h };
        g.save(); g.translate(x + 0.9, y + 3.2); g.stroke(new Path2D(d)); if (marca) { g.lineWidth = 1.2; g.stroke(new Path2D(TILDES[marca](an / 2 + (marca === '\u0301' ? -0.4 : 0), base === base.toUpperCase() ? -1.1 : 1.8))); } g.restore();
      });
    }, { rx: FIJ, ry: FIJ });
    for (const ch of todas.slice(h * porHoja, (h + 1) * porHoja)) FUENTE[ch].hoja = TX['letras' + h];
  }
  /* Letras grandes de la portada: talladas en madera con luz de fuego */
  for (const ch of 'LAUTRO') trazo('T_' + ch, 64, 64, 'c4', g => {
    const [an, d] = LETRAS[ch], p = new Path2D(d), e = 5.1; g.translate(32 - an * e / 2, 9); g.scale(e, e); g.lineJoin = 'miter'; g.lineCap = 'square';
    g.save(); g.translate(0.35, 0.45); g.strokeStyle = '#200c10'; g.lineWidth = 3.1; g.stroke(p); g.restore(); g.strokeStyle = '#4c1414'; g.lineWidth = 3; g.stroke(p);
    const q = g.createLinearGradient(0, -1, 0, 10); q.addColorStop(0, '#fff2a8'); q.addColorStop(0.45, '#f4a83c'); q.addColorStop(0.55, '#d8642c'); q.addColorStop(1, '#a02c1c'); g.strokeStyle = q; g.lineWidth = 1.9; g.stroke(p); g.save(); g.translate(-0.28, -0.3); g.strokeStyle = 'rgba(255,250,210,.55)'; g.lineWidth = 0.35; g.stroke(p); g.restore();
  }, { rx: FIJ, ry: FIJ });
}

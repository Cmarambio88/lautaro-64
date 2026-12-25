/* ==================== Escenarios: del mapa 2D al relieve 3D ====================
   El plano (x, y) del mapa es el suelo (x, z). 16 píxeles = 1 unidad. La altura es solo visual */
const MG = 16, SOLIDO_ALTO = '#PMRCXhGNK';
const enMapa = (mapa, x, z) => (mapa[z] && mapa[z][x]) || '';

function construirEscena(mapa, { ambiente = 'dia', suelo = 'grass', semilla = 1, lugar = {} } = {}) {
  if (mapa.some(f => f.includes('u'))) return construirRio(mapa, ambiente, lugar);
  const { rio = false, afuera = 95, mar = '', hondo = 0, pueblo = 0 } = lugar, sitio = SITIOS[lugar.sitio || 'sur'], frio = suelo === 'winter', noche = ambiente === 'night', w = mapa[0].length, h = mapa.length, amb = AMBIENTES[ambiente], m = new Malla(), ag = new Malla(), objs = [], col3 = [], fuegos = [], humos = [];
  const gw = (w + MG * 2) * 2 + 1, gh = (h + MG * 2) * 2 + 1, H = new Float32Array(gw * gh), g = (ix, iz) => iz * gw + ix;
  const es = (x, z, s) => { const c = enMapa(mapa, x, z); return c !== '' && s.includes(c); };
  mapa.forEach((f, z) => [...f].forEach((c, x) => { if (c === 'F' || c === 'f') fuegos.push({ x: x + 0.5, z: z + 0.5, grande: c === 'f' }); }));
  /* --- Relieve --- */
  const fuera = (x, z) => Math.max(-x, x - w, -z, z - h, 0), ejeRio = x => h + 4.6 + Math.sin(x * 0.22) * 1.3;
  const cerril = mapa[0].includes('M') || lugar.sitio === 'sierra', alMar = (x, z) => mar === 'n' ? -z : mar === 's' ? z - h : mar === 'o' ? -x : mar === 'e' ? x - w : -99, fondoV = hondo ? hondo - 1.1 : -0.6;
  const base = (x, z) => {
    const d = fuera(x, z), r = Math.hypot(Math.max(-x, x - w, 0), Math.max(-z, z - h, 0));
    let y = 0.06 + 0.24 * noise(x + 60, z + 60, 5, semilla) + suave((r - 4.5) / 9) * (0.9 + 2.3 * noise(x + 90, z + 90, 8, semilla + 2)) - suave(d / 2) * 0.05;
    if (suelo === 'stone' && r < 4) y = 0.06 + (y - 0.06) * 0.35;
    if (cerril) y += 0.9 + suave(r / 6) * 2.4;
    if (mar) { const q = alMar(x, z); y = mezcla(y, hondo - 1.1, suave((q + (hondo ? 1.5 : -1.2)) / (hondo ? 1.5 : 3))); }
    if (rio) { const q = Math.abs(z - ejeRio(x)); y = mezcla(-0.75, y, suave((q - 1.4) / 2.2)); if (z > ejeRio(x)) y = Math.max(y, suave((q - 2.6) / 5) * 2.2); }
    return y;
  };
  for (let iz = 0; iz < gh; iz++) for (let ix = 0; ix < gw; ix++) {
    const x = ix / 2 - MG, z = iz / 2 - MG; let y = base(x, z);
    if (x >= 0 && z >= 0 && x <= w && z <= h) {
      const c = [[-0.01, -0.01], [0.01, -0.01], [-0.01, 0.01], [0.01, 0.01]].map(([a, b]) => enMapa(mapa, Math.floor(x + a), Math.floor(z + b))).filter(t => t);
      const todos = s => c.length && c.every(t => s.includes(t)), alguno = s => c.some(t => s.includes(t)), n = noise(x * 3 + 11, z * 3 + 11, 4, semilla + 21);
      if (alguno('~=')) y = todos('~=') ? -0.6 : 0.02; else if (alguno('m')) y = todos('m') ? -0.17 + n * 0.1 : 0.01;
      if (alguno('VN')) y = todos('VN=') ? hondo && !mapa.slice(Math.max(0, Math.floor(z) - 1), Math.floor(z) + 2).some(f => /VV/.test(f.slice(Math.max(0, Math.floor(x) - 1), Math.floor(x) + 3))) ? -1.1 : fondoV : 0.02;
      if (todos('M')) y = 1.55 + n * 1.5;
      if (cerril && (x === 0 || z === 0 || x === w || z === h) && c.length && !alguno('V~')) y = Math.max(y, 0.9 + n * 0.5);
      if (alguno('RY')) y = 0.16; if (alguno('CO')) y = 0.1;
    }
    H[g(ix, iz)] = y;
  }
  /* Deja lineales los puntos intermedios de las casillas grandes para que no haya grietas */
  const lineal = (ix, iz, n) => { const a = H[g(ix, iz)], b = H[g(ix + n, iz)], c = H[g(ix, iz + n)], d = H[g(ix + n, iz + n)]; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n; H[g(ix + i, iz + j)] = u >= v ? a + (b - a) * u + (d - b) * v : a + (c - a) * v + (d - c) * u; } };
  const ancha = (x, z) => x < 0 || z < 0 || x >= w || z >= h;
  /* Lejos del área de juego, detrás del bosque, basta una losa de 4 x 4: deja triángulos para lo que se ve de cerca */
  const enorme = (x, z) => x + 4 <= w + MG && z + 4 <= h + MG && (x + 4 <= -3 || x >= w + 3 || z + 4 <= -3 || z >= h + (rio ? 14 : 3));
  for (let z = -MG; z < h + MG; z += 4) for (let x = -MG; x < w + MG; x += 4) if (enorme(x, z)) lineal((x + MG) * 2, (z + MG) * 2, 8);
  for (let z = -MG; z < h + MG; z += 2) for (let x = -MG; x < w + MG; x += 2) if (ancha(x, z)) lineal((x + MG) * 2, (z + MG) * 2, 4);
  const finas = new Set(), BORDES = '~dF=mVNM';
  const parejo = (x, z) => { for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const c = enMapa(mapa, x + i, z + j); if ('RYFf~d=TARo#PXMVNmCO'.includes(c || '#') || (i >= 0 && j >= 0 && i < 2 && j < 2 && finas.has((z + j) * w + x + i))) return false; } return true; };
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { let f = es(x, z, 'RY'); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = enMapa(mapa, x + i, z + j); if (c && BORDES.includes(c)) f = f || c !== enMapa(mapa, x, z) || c === 'F' || '~VMm'.includes(c) && [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([a, b]) => enMapa(mapa, x + a, z + b) !== c); } if (f) finas.add(z * w + x); }
  /* Pasto parejo: cuatro casillas en una sola losa */
  const lisa = new Map(); for (let z = (MG % 2); z + 1 < h; z += 2) for (let x = (MG % 2); x + 1 < w; x += 2) if (parejo(x, z)) { lineal((x + MG) * 2, (z + MG) * 2, 4); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) lisa.set((z + b) * w + x + a, !a && !b); }
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (!finas.has(z * w + x) && !lisa.has(z * w + x)) lineal((x + MG) * 2, (z + MG) * 2, 2);
  const alto = (x, z) => {
    const u = acota((x + MG) * 2, 0, gw - 1.001), v = acota((z + MG) * 2, 0, gh - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = H[g(i, j)], q = H[g(i + 1, j)], r = H[g(i, j + 1)], s = H[g(i + 1, j + 1)];
    const y = a >= b ? p + (q - p) * a + (s - q) * b : p + (r - p) * b + (s - r) * a; return y < 0.09 && enMapa(mapa, Math.floor(x), Math.floor(z)) === '=' ? 0.09 : y;
  };
  /* --- Luz fija: sol, ambiente y resplandor de las fogatas --- */
  const luz = (n, p) => {
    const d = Math.max(0, v3.punto(n, amb.sol)), r = [0, 1, 2].map(i => amb.ambiente[i] + amb.solCol[i] * d); let f = 0;
    for (const q of fuegos) { const k = Math.hypot(p[0] - q.x, p[2] - q.z); f += acota(1 - k / (q.grande ? 5 : 4), 0, 1) ** 2 * (noche ? 1.5 : 0.35); }
    return [...r, Math.min(1, f)];
  };
  /* --- Pintura del suelo: sombra junto a lo sólido, tierra gastada donde se pisa --- */
  const puntosTierra = []; mapa.forEach((f, z) => [...f].forEach((c, x) => { if (c === 'F') puntosTierra.push([x + 0.5, z + 0.5, 2.3]); if (c === 'f') puntosTierra.push([x + 0.5, z + 0.5, 1.8]); if (c === 'R' && enMapa(mapa, x - 1, z) !== 'R' && enMapa(mapa, x, z - 1) !== 'R') puntosTierra.push([x + 1.5, z + 2.5, 1.7]); if (c === 'Y') puntosTierra.push([x + 0.5, z + 1, 1.5]); }));
  const mancha = (x, z) => {
    let t = 0, n = 0; for (const [a, b] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { n++; if (es(Math.floor(x + a), Math.floor(z + b), 'd')) t++; }
    t /= n; for (const [px, pz, r] of puntosTierra) t = Math.max(t, suave((1 - Math.hypot(x - px, z - pz) / r) * 1.6));
    if (z > -0.5 && x > -0.5 && x < w + 0.5 && z < h + 0.5) for (const [a, b] of [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]]) if (es(Math.floor(x + a), Math.floor(z + b), '~=')) t = Math.max(t, 0.65);
    if (rio && z > h) t = Math.max(t, 1 - suave((Math.abs(z - ejeRio(x)) - 1.6) / 2));
    return acota(t + (noise(x * 4 + 40, z * 4 + 40, 3, 9) - 0.5) * 0.35 * (t > 0.05 && t < 0.95 ? 1 : 0), 0, 1);
  };
  const sombra = (x, z) => { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = enMapa(mapa, Math.floor(x) + i, Math.floor(z) + j); if (c && 'TARo#PXYCMBhON'.includes(c)) { const dx = Math.max(Math.abs(x - Math.floor(x) - i - 0.5) - 0.5, 0), dz = Math.max(Math.abs(z - Math.floor(z) - j - 0.5) - 0.5, 0); s = Math.max(s, 1 - Math.hypot(dx, dz) / 0.8); } } return acota(s, 0, 1); };
  const vs = new Map(), verde = lugar.pasto || (suelo === 'hill' ? 'hill' : 'grass');
  /* Cada material mezcla dos texturas según el vértice: 0 suelo propio, 1 campo de afuera, 2 roca, 3 pantano */
  const TONO = { grass: '#e4f4c0', hill: '#f4f4b0', dirt: '#fff0d8', stone: '#f4ecdc', ash: '#e8dcd4', winter: '#f0f4e8' }, nevado = (x, z) => suave((noise(x * 2 + 15, z * 2 + 15, 6, semilla + 31) * 0.75 + noise(x * 4 + 9, z * 4 + 9, 3, semilla + 32) * 0.25 - 0.4) * 5);
  const PASTO = frio ? [TX.pastoFrio, TX.nieve, TONO.winter] : [TX.pasto, TX.tierra, TONO[verde]], MAT = [{ stone: [TX.adoquin, TX.tierra, TONO.stone], ash: [TX.ceniza, TX.tierra, TONO.ash], dirt: [TX.tierra, TX.pasto, TONO.dirt] }[suelo] || PASTO, PASTO, [TX.roca, frio ? TX.nieve : TX.pasto, suelo === 'hill' || hondo ? '#e8ccA4' : '#d8d0c0'], [TX.pasto, TX.tierra, '#8c9c74']];
  const tapiz = (x, z, y, mat, ny) => {
    if (mat === 2) return ny > 0.72 && y > 0.5 ? acota((ny - 0.72) * 4, 0, 0.8) : 0; if (mat === 3) return acota(noise(x * 3 + 5, z * 3 + 5, 4, 51) * 1.3 - 0.1, 0, 0.9);
    const d = mancha(x, z); if (frio) return nevado(x, z) * (1 - d * 0.9); if (mat === 1) return d; if (suelo === 'stone') return acota(noise(x * 3 + 8, z * 3 + 8, 5, 52) * 1.6 - 1, 0, 0.55); if (suelo === 'dirt') return acota(noise(x * 2 + 8, z * 2 + 8, 5, 53) * 1.8 - 1.05, 0, 0.6) * (1 - d); return d;
  };
  const vert = (ix, iz, mat) => {
    const kh = g(ix, iz), k = kh + mat * gw * gh; if (vs.has(k)) return vs.get(k);
    const x = ix / 2 - MG, z = iz / 2 - MG, y = H[kh], e = 0.5, n = v3.uni([(alto(x - e, z) - alto(x + e, z)), 2 * e, (alto(x, z - e) - alto(x, z + e))]);
    const t = 0.78 + noise(x * 3 + 70, z * 3 + 70, 9, semilla + 5) * 0.42, s = 1 - sombra(x, z) * 0.42, c = col(MAT[mat][2]), pardo = frio && mat < 2 ? mancha(x, z) : 0, seco = noise(x * 2 + 30, z * 2 + 30, 7, semilla + 8), bajo = y < -0.25 ? 0.6 : 1;
    m.pos = [0, 0, 0]; m.giro = 0; m.esc = 1;
    const v = m.vert(x, y, z, mat === 2 ? (x + z) * 0.6 : x / 2, mat === 2 ? y * 0.6 + (x - z) * 0.2 : z / 2, [c[0] * t * s * bajo * (0.92 + seco * 0.16), c[1] * t * s * bajo * (1 - pardo * 0.16), c[2] * t * s * bajo * (1 - pardo * 0.34), tapiz(x, z, y, mat, n[1])], MAT[mat][0], M.LUZ | M.DOS, { t1: MAT[mat][1], n: [...n, 0] });
    vs.set(k, v); return v;
  };
  const objeto = (i0, x, y, z, r, extra = {}) => { const o = { i0, n: m.i.length - i0, x, y, z, r, velo: 0, ...extra }; objs.push(o); return o; };
  const losa = (x, z, n) => { const a = (x + MG) * 2, b = (z + MG) * 2, c = enMapa(mapa, Math.floor(x), Math.floor(z)), k = x < 0 || z < 0 || x >= w || z >= h ? 1 : c && 'MVN'.includes(c) ? 2 : c === 'm' ? 3 : 0, mat = k < 2 && Math.max(H[g(a, b)], H[g(a + n, b)], H[g(a, b + n)], H[g(a + n, b + n)]) - Math.min(H[g(a, b)], H[g(a + n, b)], H[g(a, b + n)], H[g(a + n, b + n)]) > n * 0.42 ? 2 : k, p = vert(a, b, mat), q = vert(a + n, b, mat), r = vert(a + n, b + n, mat), s = vert(a, b + n, mat); m.tri(p, s, r); m.tri(p, r, q); };
  /* Cresta de cerro en cuatro caras: conserva la altura del medio con la mitad de triángulos */
  const cresta = (x, z) => { const a = (x + MG) * 2, b = (z + MG) * 2, t = (p, q, r, s) => { const [A, B, C, D] = [p, q, r, s].map(([i, j]) => vert(a + i, b + j, 2)); m.tri(A, D, C); m.tri(A, C, B); }; if (es(x - 1, z, 'M') || es(x + 1, z, 'M')) { t([0, 0], [2, 0], [2, 1], [0, 1]); t([0, 1], [2, 1], [2, 2], [0, 2]); } else { t([0, 0], [1, 0], [1, 2], [0, 2]); t([1, 0], [2, 0], [2, 2], [1, 2]); } };
  for (let z = -MG; z < h + MG; z += 4) for (let x = -MG; x < w + MG; x += 4) {
    const i0 = m.i.length;
    if (enorme(x, z)) losa(x, z, 8); else for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const X = x + i, Z = z + j; if (Z >= h + MG || X >= w + MG) continue; if (ancha(X, Z)) { const u = X - (X + MG) % 2, v = Z - (Z + MG) % 2; if (!ancha(u, v) || !ancha(u + 1, v) || !ancha(u, v + 1)) losa(X, Z, 2); else if (u === X && v === Z && X + 2 <= w + MG && Z + 2 <= h + MG) losa(X, Z, 4); } else if (finas.has(Z * w + X)) for (const [a, b] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) losa(X + a, Z + b, 1); else if (lisa.has(Z * w + X)) { if (lisa.get(Z * w + X)) losa(X, Z, 4); } else losa(X, Z, 2); }
    if (m.i.length > i0) { const y = alto(x + 2, z + 2); const o = objeto(i0, x + 2, y, z + 2, 3.4 + Math.abs(y) * 0.4, { suelo: true });
      /* Versión lejana: una losa por casilla en caminos y orillas. Los cerros conservan su forma porque son un obstáculo */
      let hay = false; const l0 = m.i.length; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const X = x + i, Z = z + j, k = Z * w + X; if (Z >= h + MG || X >= w + MG || enorme(x, z)) continue; if (ancha(X, Z)) { const u = X - (X + MG) % 2, v = Z - (Z + MG) % 2; if (!ancha(u, v) || !ancha(u + 1, v) || !ancha(u, v + 1)) losa(X, Z, 2); else if (u === X && v === Z && X + 2 <= w + MG && Z + 2 <= h + MG) losa(X, Z, 4); } else if (finas.has(k)) { if (es(X, Z, 'M')) cresta(X, Z); else losa(X, Z, 2); hay = true; } else if (lisa.has(k)) { if (lisa.get(k)) losa(X, Z, 4); } else losa(X, Z, 2); }
      if (hay) o.lejos = [l0, m.i.length - l0]; else m.i.length = l0; }
  }
  /* --- Agua --- */
  const NA = -0.17, NM = hondo || NA, charco = (x, z, n, NA = -0.17, tinte = null, alfa = amb.agua[3]) => { ag.plano([x, NA, z + n], [x + n, NA, z + n], [x + n, NA, z], [x, NA, z], [1, 1, 1, 1].map(() => tinte ? tinte.map((q, i) => i < 3 ? q * amb.agua[i] : q) : [...amb.agua.slice(0, 3), alfa]), TX.agua, M.AGUA, { u: [x / 2, (x + n) / 2], v: [(z + n) / 2, z / 2], n: [0, 0, 0] }); };
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (es(x, z, '~=')) charco(x, z, 1); else if (es(x, z, 'm')) charco(x, z, 1, -0.05, [0.42, 0.52, 0.3, 0.66]); else if (es(x, z, 'VN')) charco(x, z, 1, NM);
  /* Mar abierto: losas grandes hasta perderse en la niebla */
  const losaMar = (x, z, s) => { const n = Math.hypot(Math.max(-x - s, x - w, 0), Math.max(-z - s, z - h, 0)); if (n > amb.nieblaA + 3) return; if (s > 4 && n < (s === 16 ? 14 : 5)) { const q = s / 2; for (const [i, j] of [[0, 0], [q, 0], [0, q], [q, q]]) losaMar(x + i, z + j, q); return; }
    const c = [[0, 0], [s, 0], [0, s], [s, s]]; if (Math.max(...c.map(([i, j]) => alMar(x + i, z + j))) <= 0.5) return; const fondo = c.some(([i, j]) => Math.hypot(Math.max(-x - i, x + i - w, 0), Math.max(-z - j, z + j - h, 0)) > MG - 1); if (!fondo && Math.min(...c.map(([i, j]) => alto(x + i, z + j))) > NM) return; charco(x, z, s, NM, null, fondo ? 1 : 0.86); };
  if (mar) for (let z = -64; z < h + 64; z += 16) for (let x = -64; x < w + 64; x += 16) losaMar(x, z, 16);
  if (rio) for (let z = h; z < h + MG; z += 2) for (let x = -MG; x < w + MG; x += 2) if (Math.min(alto(x, z), alto(x + 2, z), alto(x, z + 2), alto(x + 2, z + 2), alto(x + 1, z + 1)) < NA) charco(x, z, 2);
  for (const v of ag.v) v.t1 = TX.agua;
  /* --- Objetos --- */
  const az = (x, z, s) => hash(x + 50, z + 50, s + semilla * 13);
  const MATA = frio ? TX.mataN : TX.mata, LEJOS = frio ? TX.arbolN : TX.arbolLejos, PINO = frio ? TX.pinoN : TX.pinoLejos;
  /* Nieve posada en lo que mira hacia arriba */
  const nevar = v0 => { if (frio) for (let k = v0; k < m.v.length; k++) { const v = m.v[k]; if (v.m !== M.LUZ) continue; v.m |= M.DOS; v.t1 = TX.nieve; v.c = [...v.c.slice(0, 3), acota((v.n[1] - 0.25) * 1.4, 0, 0.92)]; } };
  const cierra = (i0, v0, x, y, z, r, extra) => { nevar(v0); m.en(0, 0, 0); return objeto(i0, x, y, z, r, extra); };
  /* Casa de adobe con techo de teja. Dos fachadas: puerta al medio, o corredor con pilares */
  const casa = (x, z, sola = false) => {
    const X = x + 1.5, Z = z + 1, y = alto(X, Z) - 0.03, i0 = m.i.length, v0 = m.v.length, tipo = az(x, z, 31) > 0.5, muroC = ['#fff4dc', '#fce4b8', '#f8ecd8'][Math.floor(az(x, z, 32) * 3)], tejaC = col('#ffe4d0', 0.86 + az(x, z, 33) * 0.2), VEN = noche && az(x, z, 34) > 0.35 ? TX.ventanaLuz : TX.ventana, al = 1.72;
    if (!sola) { m.en(X, y, Z); m.caja(0, -0.1, 0, 2.96, 0.34, 1.96, '#b8ac9c', { tex: TX.roca }); m.caja(0, 0.2, tipo ? -0.16 : 0, 2.84, al - 0.2, tipo ? 1.52 : 1.84, muroC, { tex: TX.adobe, rep: 0.6 });
      const f = tipo ? 0.602 : 0.922, cara = (cx, y0, an, h, tex, s = 1, c = '#ffffff') => m.plano([cx - an / 2 * s, y0, (s > 0 ? f : tipo ? -0.922 : -0.922) + 0.012 * s], [cx + an / 2 * s, y0, (s > 0 ? f : -0.922) + 0.012 * s], [cx + an / 2 * s, y0 + h, (s > 0 ? f : -0.922) + 0.012 * s], [cx - an / 2 * s, y0 + h, (s > 0 ? f : -0.922) + 0.012 * s], c, tex, tex === TX.ventanaLuz ? M.SINNIEBLA * 0 : M.LUZ, { n: [0, 0, s] }), px = tipo ? -0.55 : 0;
      cara(px, 0.16, 0.62, 1.24, TX.puerta); m.barra([px - 0.4, 1.44, f + 0.03], [px + 0.4, 1.44, f + 0.03], 0.055, 0.055, 4, { c0: '#8c6040' }); for (const cx of tipo ? [0.62] : [-0.95, 0.95]) { cara(cx, 0.72, 0.5, 0.52, VEN); m.caja(cx, 0.64, f + 0.03, 0.6, 0.07, 0.1, '#a87c50', { tex: TX.madera }); } for (const cx of [-0.7, 0.7]) cara(cx, 0.76, 0.46, 0.48, VEN, -1);
      if (tipo) { for (const cx of [-1.3, -0.1, 1.3]) m.barra([cx, 0.2, 0.86], [cx, 1.6, 0.86], 0.06, 0.05, 5, { c0: '#a87848' }); m.barra([-1.42, 1.62, 0.86], [1.42, 1.62, 0.86], 0.06, 0.06, 4, { c0: '#906038' }); }
      for (const s of [-1, 1]) m.plano([1.62 * -s, al - 0.14, 1.14 * s], [1.62 * s, al - 0.14, 1.14 * s], [1.62 * s, al + 0.86, 0], [1.62 * -s, al + 0.86, 0], [tejaC, tejaC, col('#ffffff'), col('#ffffff')], TX.teja, M.LUZ, { u: [0, 5], v: [2.2, 0] });
      for (const s of [-1, 1]) m.plano([1.42 * s, al - 0.1, 0.95 * s], [1.42 * s, al - 0.1, -0.95 * s], [1.42 * s, al + 0.8, 0], [1.42 * s, al + 0.8, 0], muroC, TX.adobe, M.LUZ, { n: [s, 0, 0] });
      m.barra([-1.64, al + 0.87, 0], [1.64, al + 0.87, 0], 0.075, 0.075, 4, { tex: TX.teja, c0: '#e8a888', rv: 2 }); if (!tipo) m.caja(0.9, al + 0.2, -0.4, 0.3, 0.85, 0.3, '#f0dcc0', { tex: TX.adobe });
      cierra(i0, v0, X, y + 1.2, Z, 2.1); if (!tipo) humos.push({ x: X + 0.9, y: y + al + 1.05, z: Z - 0.4, f: 0.45 }); col3.push({ t: 'caja', x0: x, x1: x + 3, z0: z, z1: z + 2, y1: y + al + 0.75 }); }
    const l0 = m.i.length, v1 = m.v.length; m.en(X, y, Z, sola ? (az(x, z, 35) - 0.5) * 0.8 : 0, sola ? 1.15 : 1); m.caja(0, -0.3, 0, 2.84, al + 0.3, 1.84, muroC, { tex: TX.adobe, rep: 0.6 }); for (const s of [-1, 1]) { m.plano([1.62 * -s, al - 0.14, 1.14 * s], [1.62 * s, al - 0.14, 1.14 * s], [1.62 * s, al + 0.86, 0], [1.62 * -s, al + 0.86, 0], tejaC, TX.teja, M.LUZ, { u: [0, 5], v: [2.2, 0] }); m.plano([1.42 * s, al - 0.1, 0.95 * s], [1.42 * s, al - 0.1, -0.95 * s], [1.42 * s, al + 0.8, 0], [1.42 * s, al + 0.8, 0], muroC, TX.adobe, M.LUZ, { n: [s, 0, 0] }); m.plano([-0.28 * s, 0.1, 0.94 * s], [0.28 * s, 0.1, 0.94 * s], [0.28 * s, 1.3, 0.94 * s], [-0.28 * s, 1.3, 0.94 * s], '#ffffff', TX.puerta, M.LUZ, { n: [0, 0, s] }); }
    nevar(v1); m.en(0, 0, 0); if (sola) objeto(l0, X, y + 1.2, Z, 2.4); else objs[objs.length - 1].lejos = [l0, m.i.length - l0];
  };
  const heno = (x, z) => { const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), i0 = m.i.length, v0 = m.v.length, e = 0.92 + az(x, z, 36) * 0.16; m.en(X, y, Z, az(x, z, 37) * 6, e); m.tubo(8, [{ y: -0.08, x: 0.52, z: 0.5, c: '#b08c54' }, { y: 0.35, x: 0.53, z: 0.51, c: '#e4c480' }, { y: 0.75, x: 0.4, z: 0.4, c: '#f8dc98' }, { y: 1.08, x: 0, z: 0, c: '#fff0b8' }], { tex: TX.paja, ru: 5, rv: 1.4 }); m.barra([0, 0.9, 0], [0.04, 1.35, 0.02], 0.03, 0.02, 4, { c0: '#8c6440' }); cierra(i0, v0, X, y + 0.6, Z, 0.9); col3.push({ t: 'bulto', x: X, z: Z, rx: 0.5, rz: 0.5, y, al: 1.1, k: 2 }); };
  const barril = (x, z) => { const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), i0 = m.i.length, v0 = m.v.length; m.en(X, y, Z, az(x, z, 38) * 6, 1.45); COSAS3D.barrel(m); cierra(i0, v0, X, y + 0.45, Z, 0.7); col3.push({ t: 'bulto', x: X, z: Z, rx: 0.42, rz: 0.42, y, al: 0.9, k: 4 }); };
  /* Pila de piedra con agua en dos platos */
  const fuente = (x, z) => { const X = x + 1, Z = z + 1, y = alto(X, Z), i0 = m.i.length, v0 = m.v.length, T = { tex: TX.roca, ru: 6, rv: 1.4 }; m.en(X, y, Z);
    m.tubo(10, [{ y: -0.1, x: 0.98, z: 0.98, c: '#a8a094' }, { y: 0.42, x: 0.94, z: 0.94, c: '#d8d0c0' }, { y: 0.5, x: 0.99, z: 0.99, c: '#f0e8d8' }, { y: 0.52, x: 0.82, z: 0.82, c: '#f0e8d8' }, { y: 0.34, x: 0.8, z: 0.8, c: '#8c8880' }], T); m.tubo(6, [{ y: 0.2, x: 0.2, z: 0.2, c: '#b8b0a4' }, { y: 0.95, x: 0.12, z: 0.12, c: '#d8d0c4' }, { y: 1.08, x: 0.4, z: 0.4, c: '#e8e0d0' }, { y: 1.18, x: 0.42, z: 0.42, c: '#f0e8d8' }], T);
    m.barra([0, 1.1, 0], [0, 1.45, 0], 0.07, 0.05, 5, { tex: TX.roca, c0: '#d8d0c4' }); const w0 = m.v.length; for (const [yy, r] of [[0.4, 0.8], [1.17, 0.37]]) { const c0 = m.vert(0, yy, 0, 0.5, 0.5, [0.86, 0.96, 1], TX.agua, M.LUZ, { n: [0, 1, 0, 0] }); for (let k = 0; k <= 8; k++) m.vert(Math.sin(k * 0.7854) * r, yy, Math.cos(k * 0.7854) * r, 0.5 + Math.sin(k * 0.7854) * r * 0.5, 0.5 + Math.cos(k * 0.7854) * r * 0.5, [0.8, 0.92, 1], TX.agua, M.LUZ, { n: [0, 1, 0, 0] }); for (let k = 0; k < 8; k++) m.tri(c0, c0 + k + 1, c0 + k + 2); }
    cierra(i0, v0, X, y + 0.7, Z, 1.5); chorros.push({ x: X, y: y + 1.45, z: Z }); col3.push({ t: 'bulto', x: X, z: Z, rx: 0.98, rz: 0.98, y, al: 0.62, k: 2 }, { t: 'bulto', x: X, z: Z, rx: 0.42, rz: 0.42, y, al: 1.4, k: 2 }); };
  /* Portón de dos hojas entre dos postes */
  const porton = (x, z) => { const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), i0 = m.i.length, v0 = m.v.length, alza = es(x, z - 1, '#P') || es(x, z + 1, '#P'); m.en(X, y, Z, alza ? Math.PI / 2 : 0); for (const s of [-1, 1]) { m.caja(0.24 * s, -0.05, 0, 0.46, 1.68, 0.16, s > 0 ? '#c89868' : '#bc8c5c', { tex: TX.madera, rep: 1.6 }); for (const yy of [0.35, 1.2]) m.caja(0.24 * s, yy, 0, 0.47, 0.12, 0.22, '#84808c', { tex: TX.roca }); m.barra([0.53 * s, -0.1, 0], [0.53 * s, 2.15, 0], 0.11, 0.1, 6, { c0: '#a07048', tapa: true }); } m.barra([-0.75, 1.95, 0], [0.75, 1.95, 0], 0.1, 0.1, 6, { c0: '#906440', tapa: true }); cierra(i0, v0, X, y + 1, Z, 1.4); col3.push({ t: 'caja', x0: x, x1: x + 1, z0: z, z1: z + 1, y1: y + 2.05 }); };
  /* Nave de un palo mayor y un trinquete. La proa mira a +x */
  const barco = (X, y, Z, giro = 0, e = 1, solido = true) => { const i0 = m.i.length, v0 = m.v.length; m.en(X, y, Z, giro, e); const S = [[-1.7, 0.42, 1.15, 0.3], [-0.9, 0.66, 0.78, 0.44], [0.1, 0.72, 0.66, 0.5], [1.1, 0.56, 0.74, 0.34], [1.95, 0.03, 1.05, 0.02]];
    for (let k = 0; k + 1 < S.length; k++) for (const s of [-1, 1]) { const [xa, wa, ya, qa] = S[k], [xb, wb, yb, qb] = S[k + 1], P = (x, w, y) => [x, y, w * s], A = P(xa, qa, -0.35), B2 = P(xb, qb, -0.35), C = P(xb, wb, yb), D2 = P(xa, wa, ya), L = s > 0 ? [A, B2, C, D2] : [B2, A, D2, C]; m.plano(...L, ['#6c4830', '#6c4830', '#c89060', '#c89060'].map(c => col(c)), TX.madera, M.LUZ, { u: [0, 1.2], v: [1.4, 0] }); }
    m.plano([-1.7, 0.6, 0.45], [1.6, 0.6, 0.2], [1.6, 0.6, -0.2], [-1.7, 0.6, -0.45], '#d8b080', TX.madera, M.LUZ, { u: [0, 3], n: [0, 1, 0] }); m.plano([-1.7, -0.35, -0.3], [-1.7, -0.35, 0.3], [-1.7, 1.15, 0.42], [-1.7, 1.15, -0.42], '#a87048', TX.madera, M.LUZ, { n: [-1, 0, 0] }); m.caja(-1.25, 0.6, 0, 0.8, 0.5, 0.86, '#c08c5c', { tex: TX.madera });
    for (const [x, hh, an, al] of [[-0.35, 3.7, 1.9, 1.5], [0.85, 3.0, 1.5, 1.15]]) { m.barra([x, 0.4, 0], [x, hh, 0], 0.06, 0.035, 5, { c0: '#8c6040' }); m.barra([x, hh - 0.35, -an / 2], [x, hh - 0.35, an / 2], 0.035, 0.035, 4, { c0: '#8c6040' }); for (const [a, b, d0, d1] of [[0, 0.5, 0.03, 0.26], [0.5, 1, 0.26, 0.12]]) m.plano([x + d1, hh - 0.35 - al * b, an * 0.47], [x + d1, hh - 0.35 - al * b, -an * 0.47], [x + d0, hh - 0.35 - al * a, -an * 0.47], [x + d0, hh - 0.35 - al * a, an * 0.47], '#fff8e8', TX.vela, M.LUZ, { v: [b, a], n: [0.5, 0.7, 0.2] }); } m.barra([1.7, 0.95, 0], [2.6, 1.4, 0], 0.045, 0.025, 4, { c0: '#8c6040' });
    cierra(i0, v0, X, y + 1.5 * e, Z, 2.9 * e); if (solido) col3.push({ t: 'caja', x0: X - 1.8, x1: X + 2, z0: Z - 0.8, z1: Z + 0.8, y1: y + 1.4 }, { t: 'caja', x0: X - 0.5, x1: X + 1.2, z0: Z - 1, z1: Z + 1, y1: y + 3.7 }); };
  /* Tablones con barandas bajas donde hay agua al lado */
  const puente = (x, z, a, b) => { const i0 = m.i.length, v0 = m.v.length, este = es(x - 1, z, 'd.') || es(x + a, z, 'd.'), nT = Math.round((este ? a : b) / 0.5) + 1; m.en(0, 0, 0); for (let k = 0; k < nT; k++) { const q = -0.12 + k * ((este ? a : b) + 0.24 - 0.44) / Math.max(1, nT - 1) + 0.22, c = col('#d0a474', 0.86 + hash(k, x, 391) * 0.24); if (este) m.caja(x + q, -0.02, z + b / 2, 0.42, 0.11, b * 0.98, c, { tex: TX.madera, rep: 1 }); else m.caja(x + a / 2, -0.02, z + q, a * 0.98, 0.11, 0.42, c, { tex: TX.madera, rep: 1 }); }
    for (const s of [0, 1]) { const L = este ? a : b; for (const q of [0.05, 0.5, 0.95]) { const px = este ? x + q * L : x + s * a, pz = este ? z + s * b : z + q * L; m.barra([px, -0.75, pz], [px, 0.52, pz], 0.055, 0.045, 5, { c0: '#946440', tapa: true }); } const p = este ? [x, 0.46, z + s * b] : [x + s * a, 0.46, z], q = este ? [x + a, 0.46, z + s * b] : [x + s * a, 0.46, z + b]; m.barra(p, q, 0.035, 0.035, 4, { c0: '#b88c5c' }); } cierra(i0, v0, x + a / 2, 0.2, z + b / 2, Math.max(a, b) / 2 + 0.8); };
  const chorros = [];
  /* Peñascos sobre el filo de los cerros */
  const risco = (x, z) => { if (az(x, z, 41) < 0.45) return; const X = x + 0.3 + az(x, z, 42) * 0.4, Z = z + 0.3 + az(x, z, 43) * 0.4, y = alto(X, Z) - 0.15, r = 0.24 + az(x, z, 44) * 0.24, i0 = m.i.length, v0 = m.v.length; m.en(X, y, Z, az(x, z, 45) * 6); m.tubo(5, [{ y: 0, x: r, z: r * 0.9, c: '#b0a08c' }, { y: r * 1.3, x: r * 0.7, z: r * 0.75, cx: 0.05, c: '#dcd0b8' }, { y: r * 1.9, x: 0, z: 0, cx: 0.06, c: '#f0e4c8' }], { tex: TX.roca, ru: 3 }); cierra(i0, v0, X, y + r, Z, r + 0.4, { chico: true }); };
  const arbol = (x, z, k) => {
    const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), e = 0.92 + az(x, z, 1) * 0.3, gi = az(x, z, 2) * 6.28, i0 = m.i.length, ver = az(x, z, 3), tono = col(ver > 0.66 ? '#f4f0b4' : ver > 0.33 ? '#dcf0c0' : '#c4e0b8');
    m.en(X, y, Z, gi, e); m.tubo(6, [{ y: -0.15, x: 0.36, z: 0.34, c: '#b0a090' }, { y: 0.16, x: 0.19, z: 0.19, c: '#c8b8a4' }, { y: 1.35, x: 0.125, z: 0.13, cx: 0.05, c: '#d8c8b0' }, { y: 2.3, x: 0.05, z: 0.05, cx: -0.02, c: '#887868' }], { tex: TX.corteza, ru: 3, rv: 1.2 });
    const hojas = (cx, cy, cz, an, al, giro, inc = 0) => { const s = Math.sin(giro) * an / 2, c = Math.cos(giro) * an / 2, u = [-Math.cos(giro) * 0, 0, 0], ix = Math.sin(giro + 1.57) * inc, iz = Math.cos(giro + 1.57) * inc, o = col(tono, 0.55), l = col(tono, 1.12), TH = frio ? TX.hojasN : suelo === 'stone' ? TX.hojasNar : TX.hojas; m.plano([cx - c - ix, cy, cz + s - iz], [cx + c - ix, cy, cz - s - iz], [cx + c + ix, cy + al, cz - s + iz], [cx - c + ix, cy + al, cz + s + iz], [o, o, l, l], TH, M.LUZ | M.CORTE | M.VIENTO, { n: [0.1, 0.72, 0.2], w: [0.4, 0.4, 1, 1] }); return u; };
    hojas(0, 1.2, 0, 2.3, 2.1, 0); hojas(0, 1.25, 0, 2.3, 2.1, 1.05); hojas(0, 1.2, 0, 2.3, 2.1, 2.1); hojas(0.45, 1.05, 0.35, 1.45, 1.3, 0.6, 0.12); hojas(-0.5, 1.15, 0.1, 1.45, 1.3, 1.9, -0.1); hojas(0.1, 1.1, -0.5, 1.45, 1.3, 2.7, 0.1); hojas(0, 1.6, 0, 1.9, 0.5, 0.3, 0.85);
    m.en(0, 0, 0); for (const [a, b] of [[0.28, 0.26], [-0.3, 0.2], [0.02, -0.32]]) m.cartel(X + a, y - 0.05, Z + b, 0.6, 0.4 + az(x, z, 5) * 0.2, '#b8d49c', MATA, { viento: 0.4 });
    const o = objeto(i0, X, y + 1.7, Z, 2.1, { follaje: { r: 1.05 * e, y0: y + 1.05 * e, y1: y + 3.3 * e } });
    const l0 = m.i.length; m.cartel(X, y - 0.05, Z, 2.3 * e, 3.35 * e, tono, LEJOS, { espejo: ver > 0.5 }); o.lejos = [l0, m.i.length - l0];
    col3.push({ t: 'tronco', x: X, z: Z, r: 0.2, y1: y + 2.2 });
  };
  const araucaria = (x, z) => {
    const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), e = 0.92 + az(x, z, 1) * 0.28, i0 = m.i.length;
    m.en(X, y, Z, az(x, z, 2) * 6.28, e); m.tubo(6, [{ y: -0.15, x: 0.33, z: 0.33, c: '#a89c94' }, { y: 0.2, x: 0.18, z: 0.18, c: '#c8bcb0' }, { y: 3.9, x: 0.09, z: 0.09, c: '#b8aca0' }], { tex: TX.escama, ru: 3, rv: 1 });
    [[2.75, 1.6, -0.42, 5], [3.35, 1.45, -0.18, 5], [3.85, 1.05, 0.16, 4], [4.05, 0.6, 0.45, 3]].forEach(([yy, r, sube, n], p) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + p * 0.7, s = Math.sin(a), c = Math.cos(a), q = r * 0.62, o = col('#b8d0a0', 0.6 + p * 0.1), l = col('#dcecb8', 0.95 + p * 0.06); m.plano([-c * q * 0.75, yy, s * q * 0.75], [c * q * 0.75, yy, -s * q * 0.75], [s * r + c * q, yy + sube, c * r - s * q], [s * r - c * q, yy + sube, c * r + s * q], [o, o, l, l], frio ? TX.ramaN : TX.ramaA, M.LUZ | M.CORTE | M.VIENTO, { n: [0, 0.86, 0.1], w: [0, 0, 0.8, 0.8] }); } });
    m.en(0, 0, 0); for (const [a, b] of [[0.25, 0.25], [-0.28, 0.12]]) m.cartel(X + a, y - 0.05, Z + b, 0.6, 0.42, '#b8d49c', MATA, { viento: 0.4 });
    const o = objeto(i0, X, y + 2.3, Z, 2.8, { follaje: { r: 1.35 * e, y0: y + 2.3 * e, y1: y + 4.5 * e } });
    const l0 = m.i.length; m.cartel(X, y - 0.05, Z, 2.5 * e, 4.55 * e, '#dcecc8', PINO); o.lejos = [l0, m.i.length - l0];
    col3.push({ t: 'tronco', x: X, z: Z, r: 0.18, y1: y + 3 });
  };
  const roca = (X, Z, r, al, s) => { const y = alto(X, Z), i0 = m.i.length, v0 = m.v.length; m.en(X, y, Z, az(X | 0, Z | 0, 6) * 6); m.tubo(7, [{ y: -0.15, x: r * 1.02, z: r, c: '#a8a098' }, { y: al * 0.45, x: r * 0.96, z: r * 0.94, c: '#d0c8bc' }, { y: al * 0.85, x: r * 0.62, z: r * 0.66, c: '#ece6da' }, { y: al, x: 0, z: 0, c: '#f4eee0' }], { tex: TX.roca, ru: 3, rv: 1.4 }); const nv = m.v.length; for (let k = v0; k < nv; k++) { const p = m.v[k].p, q = hash(Math.round(p[0] * 40), Math.round(p[2] * 40), s) - 0.5; p[1] += q * 0.12 * (p[1] > y ? 1 : 0); } m.normales(v0, i0); cierra(i0, v0, X, y + al / 2, Z, r + 0.3); col3.push({ t: 'bulto', x: X, z: Z, rx: r, rz: r, y: y, al, k: 2 }); };
  const ruka = (x, z) => {
    const X = x + 1.5, Z = z + 1, y = alto(X, Z) - 0.02, i0 = m.i.length, v0 = m.v.length; m.en(X, y, Z);
    m.tubo(12, [{ y: -0.12, x: 1.47, z: 0.97, c: '#b89868' }, { y: 0.5, x: 1.5, z: 1.0, c: '#d8b880' }, { y: 0.98, x: 1.4, z: 0.92, c: '#ecd098' }, { y: 1.45, x: 1.1, z: 0.7, c: '#f4dca8' }, { y: 1.85, x: 0.66, z: 0.38, c: '#e8cc94' }, { y: 2.05, x: 0.26, z: 0.1, c: '#a88858' }], { tex: TX.paja, ru: 7, rv: 1.5, cuadro: 3.1, tapa1: true });
    for (const s of [-1, 1]) { m.barra([s * 0.35, 1.75, 0.14], [s * 0.12, 2.32, -0.1], 0.03, 0.022, 3, { c0: '#8c6844' }); m.barra([s * 0.35, 1.75, -0.14], [s * 0.12, 2.32, 0.1], 0.03, 0.022, 3, { c0: '#8c6844' }); }
    /* Entrada baja, abierta hacia el frente */
    for (const [y0, z0, a0, y1, z1, a1] of [[-0.05, 1.03, 0.36, 0.5, 1.045, 0.34], [0.5, 1.045, 0.34, 1.02, 0.965, 0.3]]) m.plano([-a0, y0, z0], [a0, y0, z0], [a1, y1, z1], [-a1, y1, z1], [y0, y0, y1, y1].map(q => col(q < 0 ? '#4c3024' : q < 0.6 ? '#2c1c1c' : '#140e14')), TX.blanco, 0, { n: [0, 0, 0] });
    for (const s of [-1, 1]) m.barra([s * 0.4, -0.1, 1.06], [s * 0.34, 1.08, 0.985], 0.055, 0.045, 5, { c0: '#a87c50' }); m.barra([-0.44, 1.05, 0.99], [0.44, 1.05, 0.99], 0.06, 0.06, 5, { c0: '#b88858' });
    m.barra([-0.52, 1.12, 0.93], [0.52, 1.12, 0.93], 0.1, 0.1, 5, { tex: TX.paja, c0: '#e4c484' });
    cierra(i0, v0, X, y + 1, Z, 1.95); col3.push({ t: 'bulto', x: X, z: Z, rx: 1.5, rz: 1.0, y, al: 2.1, k: 3.1 }); humos.push({ x: X, y: y + 2.1, z: Z, f: 0.5 });
  };
  const fogata = (x, z, ardiendo) => { const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), i0 = m.i.length; m.en(X, y, Z, az(x, z, 7) * 6);
    if (ardiendo) { m.tubo(6, [{ y: -0.05, x: 0.46, z: 0.44, c: '#40302c' }, { y: 0.14, x: 0.3, z: 0.3, c: '#201818' }, { y: 0.2, x: 0, z: 0, c: '#181214' }], { tex: TX.roca, ru: 3 }); for (let k = 0; k < 5; k++) { const a = k * 1.257; m.barra([Math.sin(a) * 0.42, 0.02, Math.cos(a) * 0.42], [Math.sin(a + 2.2) * 0.12, 0.62 + hash(k, x, 8) * 0.3, Math.cos(a + 2.2) * 0.12], 0.05, 0.035, 4, { c0: '#503830', c1: '#281c1c', tapa: true }); } }
    else { for (let k = 0; k < 7; k++) { const a = k * 0.8976; m.caja(Math.sin(a) * 0.4, -0.03, Math.cos(a) * 0.4, 0.21, 0.16, 0.17, k % 2 ? '#c0b8b0' : '#a8a098', { tex: TX.roca, k: 0.7, gy: a }); } for (let k = 0; k < 3; k++) { const a = k * 1.05; m.barra([Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3], [-Math.sin(a) * 0.3, 0.12, -Math.cos(a) * 0.3], 0.05, 0.045, 4, { c0: '#8c6040', tapa: true }); } }
    m.en(0, 0, 0); objeto(i0, X, y + 0.3, Z, 0.8); const f = fuegos.find(q => q.x === X && q.z === Z); f.y = y; humos.push({ x: X, y: y + 0.9, z: Z, f: ardiendo ? 1 : 0.6 }); };
  const rewe = (x, z) => { const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), i0 = m.i.length; m.en(X, y, Z); [[0, 0.44, 0.4], [0.3, 0.4, 0.3], [0.6, 0.36, 0.2], [0.9, 0.32, 0.1], [1.2, 0.29, 0.02]].forEach(([yy, an, zz], k) => m.caja(0, yy - 0.04, -0.12 + zz / 2 - 0.05, an, 0.34, 0.2 + zz, k % 2 ? '#c89c70' : '#b48860', { tex: TX.madera, rep: 1.4 })); m.caja(0, 1.5, -0.15, 0.3, 0.3, 0.28, '#d8b080', { tex: TX.madera, k: 0.92 }); m.caja(0, 1.8, -0.15, 0.4, 0.07, 0.36, '#a87c54', { tex: TX.madera });
    for (const s of [-1, 1]) { m.barra([s * 0.36, -0.1, -0.15], [s * 0.34, 1.5, -0.16], 0.03, 0.02, 4, { tex: TX.corteza, c0: '#b0a088' }); m.plano([s * 0.36 - 0.36, 0.9, -0.12], [s * 0.36 + 0.36, 0.9, -0.12], [s * 0.36 + 0.36, 2.05, -0.12], [s * 0.36 - 0.36, 2.05, -0.12], ['#8cb080', '#8cb080', '#f0ffd0', '#f0ffd0'].map(c => col(c)), TX.hojas, M.LUZ | M.CORTE | M.VIENTO, { n: [0, 0.7, 0.4], w: [0.2, 0.2, 0.6, 0.6] }); } m.en(0, 0, 0); objeto(i0, X, y + 1, Z, 1.3); col3.push({ t: 'bulto', x: X, z: Z, rx: 0.42, rz: 0.42, y, al: 1.9, k: 4 }); };
  const ruina = (x, z) => { const X = x + 0.5, Z = z + 0.5, y = alto(X, Z), i0 = m.i.length; m.en(X, y, Z); m.tubo(6, [{ y: -0.05, x: 0.52, z: 0.5, c: '#58484c' }, { y: 0.2, x: 0.3, z: 0.32, c: '#383034' }, { y: 0.28, x: 0, z: 0, c: '#282024' }], { tex: TX.roca, ru: 3 }); for (let k = 0; k < 6; k++) { const a = k * 1.047, r = 0.4; m.barra([Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r * 0.75, 0.7 + hash(k, x, 9) * 0.8, Math.cos(a) * r * 0.75], 0.065, 0.045, 4, { c0: '#604c48', c1: '#2c2224', tapa: true }); } m.en(0, 0, 0); objeto(i0, X, y + 0.7, Z, 1.1); col3.push({ t: 'bulto', x: X, z: Z, rx: 0.5, rz: 0.5, y, al: 1.2, k: 3 }); humos.push({ x: X, y: y + 0.4, z: Z, f: 0.7 }); };
  const mata = (x, z) => { const X = x + 0.5, Z = z + 0.5, y = alto(X, Z) - 0.05, i0 = m.i.length, gi = az(x, z, 4) * 3; for (let k = 0; k < 3; k++) { const a = gi + k * 1.047, s = Math.sin(a) * 0.56, c = Math.cos(a) * 0.56; m.plano([X - c, y, Z + s], [X + c, y, Z - s], [X + c, y + 0.95, Z - s], [X - c, y + 0.95, Z + s], ['#8cac80', '#8cac80', '#ffffff', '#ffffff'].map(q => col(q)), frio ? TX.matorralN : TX.matorral, M.LUZ | M.CORTE | M.VIENTO, { n: [0, 0.9, 0.2], w: [0, 0, 0.7, 0.7] }); } objeto(i0, X, y + 0.45, Z, 0.85, { mata: true, follaje: { r: 0.5, y0: y, y1: y + 0.8 } }); };
  const muro = (x, z, a, b) => { const y = Math.min(alto(x, z), alto(x + a, z + b), alto(x + a, z), alto(x, z + b)) - 0.1, i0 = m.i.length, X = x + a / 2, Z = z + b / 2, largoX = a >= b, v0 = m.v.length, l = largoX ? a : b, an = largoX ? b : a, gi = largoX ? 0 : Math.PI / 2; m.en(X, y, Z, gi);
    m.caja(0, 0, 0, l, 0.3, an * 0.98, '#c0b4a4', { tex: TX.roca }); m.caja(0, 0.28, 0, l - 0.04, 1.2, an * 0.86, '#fff4dc', { tex: TX.adobe, rep: 0.6 });
    for (const s of [-1, 1]) m.plano([-l / 2 * s, 1.4, an * 0.56 * s], [l / 2 * s, 1.4, an * 0.56 * s], [l / 2 * s, 1.86, 0], [-l / 2 * s, 1.86, 0], '#ffe0c8', TX.teja, M.LUZ, { u: [0, l * 1.5], v: [1.2, 0] });
    for (const s of [-1, 1]) m.plano([l / 2 * s, 1.4, an * 0.56], [l / 2 * s, 1.4, -an * 0.56], [l / 2 * s, 1.86, 0], [l / 2 * s, 1.86, 0], '#e8d8bc', TX.adobe, M.LUZ, { n: [s, 0, 0] });
    const q = { t: 'caja', x0: x, x1: x + a, z0: z, z1: z + b, y1: y + 1.9 }; q.bajo = cierra(i0, v0, X, y + 0.9, Z, l / 2 + 1, { muro: q }); col3.push(q); };
  const empalizada = (x, z, a, b) => { const y = Math.min(alto(x, z), alto(x + a, z + b), alto(x + a, z), alto(x, z + b)) - 0.1, i0 = m.i.length, v0 = m.v.length, X = x + a / 2, Z = z + b / 2; m.en(X, y, Z); m.caja(0, 0, 0, a - 0.06, 1.45, b - 0.06, '#d8b48c', { tex: TX.madera, rep: 1 });
    for (let j = 0.25; j < b; j += 0.5) for (let i = 0.25; i < a; i += 0.5) { if (i > 0.5 && i < a - 0.5 && j > 0.5 && j < b - 0.5) continue; const px = i - a / 2, pz = j - b / 2, al = 0.22 + hash(Math.round(px * 4), Math.round(pz * 4), x) * 0.16; m.barra([px, 1.43, pz], [px, 1.5 + al, pz], 0.33, 0, 4, { c0: '#e4c49c', c1: '#fff0d0', giro: Math.PI / 4 }); }
    const q = { t: 'caja', x0: x, x1: x + a, z0: z, z1: z + b, y1: y + 1.75 }; q.bajo = cierra(i0, v0, X, y + 0.9, Z, Math.max(a, b) / 2 + 0.9, { muro: q }); col3.push(q); };
  /* Une casillas iguales en tramos rectos */
  const tramosDe = (c, fn, tope = 99) => { const visto = new Set(); mapa.forEach((f, z) => [...f].forEach((q, x) => { if (q !== c || visto.has(z * w + x)) return; let a = 1, b = 1; while (a < tope && enMapa(mapa, x + a, z) === c && !visto.has(z * w + x + a)) a++; if (a === 1) while (b < tope && enMapa(mapa, x, z + b) === c) b++; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) visto.add((z + j) * w + x + i); fn(x, z, a, b); })); };
  tramosDe('#', muro, 4); tramosDe('P', empalizada, 4); tramosDe('=', puente);
  mapa.forEach((f, z) => [...f].forEach((c, x) => {
    if ('.d~#P=V'.includes(c)) return; const cabeza = enMapa(mapa, x - 1, z) !== c && enMapa(mapa, x, z - 1) !== c;
    if (c === 'C') { if (cabeza) casa(x, z); return; } if (c === 'O') { if (cabeza) fuente(x, z); return; } if (c === 'N') { if (cabeza) barco(x + 1.4, NM + 0.1, z + 1, 0); return; }
    if (c === 'h') { heno(x, z); return; } if (c === 'B') { barril(x, z); return; } if (c === 'G') { porton(x, z); return; } if (c === 'M') { risco(x, z); return; }
    if (c === 'm') { if (az(x, z, 46) > 0.35) { const i0 = m.i.length; for (let k = 0; k < 2; k++) { const X = x + 0.2 + az(x + k, z, 47) * 0.6, Z = z + 0.2 + az(x, z + k, 48) * 0.6; m.cartel(X, alto(X, Z) - 0.04, Z, 0.55, 0.75 + az(x, z, 49) * 0.35, '#dce4b0', TX.junco, { viento: 0.6, espejo: k }); } objeto(i0, x + 0.5, 0.4, z + 0.5, 0.8, { chico: true }); } return; }
    if (c === 'T') arbol(x, z); else if (c === 'A') araucaria(x, z); else if (c === 'o') roca(x + 0.5, z + 0.5, 0.49, 0.72 + az(x, z, 9) * 0.25, 3); else if (c === 'b') mata(x, z);
    else if (c === 'R') { if (enMapa(mapa, x - 1, z) !== 'R' && enMapa(mapa, x, z - 1) !== 'R') ruka(x, z); } else if (c === 'F') fogata(x, z, false); else if (c === 'f') fogata(x, z, true); else if (c === 'Y') rewe(x, z); else if (c === 'X') ruina(x, z);
    else if (c === 'w') { const i0 = m.i.length; for (let k = 0; k < 5; k++) { const X = x + 0.12 + (k % 3) * 0.36 + az(x + k, z, 3) * 0.1, Z = z + 0.25 + (k & 1) * 0.5; m.cartel(X, alto(X, Z) - 0.05, Z, 0.62, 0.86 + az(x, z + k, 4) * 0.2, '#fff4d0', TX.trigo, { viento: 0.8, espejo: k % 2 }); } objeto(i0, x + 0.5, alto(x + 0.5, z + 0.5) + 0.4, z + 0.5, 0.9); }
    else throw new Error('Falta el modelo de la casilla "' + c + '": corresponde a otra fase');
  }));
  /* Pasto alto y flores sueltas */
  const ralo = { stone: 14, ash: 0, dirt: 46 }[suelo] ?? 230;
  for (let k = 0; k < ralo; k++) { const x = hash(k, 1, semilla + 40) * w, z = hash(k, 2, semilla + 40) * h, c = enMapa(mapa, Math.floor(x), Math.floor(z)); if (c !== '.' || mancha(x, z) > 0.3) continue; const i0 = m.i.length, f = ralo > 200 && noise(x + 20, z + 20, 4, 6) > 0.62 && hash(k, 3) > 0.35; m.cartel(x, alto(x, z) - 0.03, z, f ? 0.42 : 0.5, f ? 0.36 : 0.26 + hash(k, 4) * 0.18, f ? '#ffffff' : '#d8ecb0', f && !frio ? TX.flores : MATA, { viento: 0.5, espejo: k & 1 }); objeto(i0, x, alto(x, z) + 0.2, z, 0.4, { chico: true }); }
  if (mapa.some(f => f.includes('~'))) mapa.forEach((f, z) => [...f].forEach((c, x) => { if (c === '~' && [[1, 0], [0, -1], [-1, 0]].some(([a, b]) => enMapa(mapa, x + a, z + b) !== '~') && az(x, z, 12) > 0.4) { const i0 = m.i.length, X = x + 0.3 + az(x, z, 13) * 0.4, Z = z + 0.18; m.cartel(X, alto(X, Z) - 0.05, Z, 0.6, 1.0, '#e8f0c8', TX.junco, { viento: 0.6 }); objeto(i0, X, alto(X, Z) + 0.4, Z, 0.7, { chico: true }); } }));
  /* Casas de afuera, solo de vista, y naves en la bahía */
  const ocupa = []; if (pueblo) for (let k = 0; k < 90 && ocupa.length < 15; k++) { const x = -13 + hash(k, 1, 401) * (w + 26), z = -13 + hash(k, 2, 401) * (h + 26), d = Math.hypot(Math.max(-x - 3, x - w, 0), Math.max(-z - 2, z - h, 0)); if (d < 4.2 || d > 11 || alMar(x, z) > -1 && mar || alto(x + 1.5, z + 1) < 0 || ocupa.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.4)) continue; ocupa.push([x + 1.5, z + 1]); casa(x, z, true); }
  if (lugar.barcos) { barco(w * 0.28, NM + 0.05, -11, 0.5, 1.2, false); barco(w * 0.72, NM + 0.05, -15, -0.4, 1.3, false); }
  /* Bosque de afuera: carteles, siempre a más de 6 unidades del borde para que la cámara nunca los toque */
  for (let k = 0, n = 0; k < 900 && n < afuera; k++) { const x = -15 + hash(k, 1, semilla + 60) * (w + 30), z = -15 + hash(k, 2, semilla + 60) * (h + 30), d = Math.hypot(Math.max(-x, x - w, 0), Math.max(-z, z - h, 0)), y = alto(x, z); if (d < 6.2 || y < 0.15 || ocupa.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.2)) continue; n++; const i0 = m.i.length, p = hash(k, 3, 61) > 0.72, e = 0.72 + hash(k, 4, 61) * 0.4; m.cartel(x, y - 0.1, z, (p ? 2.5 : 2.5) * e, (p ? 4.6 : 3.4) * e, p ? '#d0e4c0' : ['#c8dcac', '#e0ecb4', '#b8d0a8'][k % 3], p ? PINO : LEJOS, { espejo: k & 1 }); objeto(i0, x, y + 1.6, z, 2.6); }
  m.hornear(luz);
  const o = gfx.deMalla(m); o.indices = new Uint16Array(m.i);
  const esc = { w, h, mapa, amb, nombre: ambiente, alto, malla: o, objs, col3, fuegos, humos, chorros, agua: ag.v.length ? gfx.deMalla(ag) : null, cielo: construirCielo(amb, sitio, mar), luz, puntos: null, mancha };
  esc.soltar = () => { gfx.soltar(o); gfx.soltar(esc.agua); gfx.soltar(esc.cielo.malla); };
  return esc;
}

/* Bóveda, cordillera nevada y volcanes. Se dibujan alrededor de la cámara, por sectores */
function construirCielo(amb, sitio = SITIOS.sur, mar = '') {
  const m = new Malla(), domo = [], monte = [], S = 24, modo = M.SINNIEBLA, nb = [...amb.niebla], an = [[-0.12, nb], [0.03, nb], [0.2, col(amb.medio)], [0.62, col(amb.alto)], [1.5, col(amb.alto, 0.85)]], R = 60;
  const P = (t, e) => [Math.sin(t) * Math.cos(e) * R, Math.sin(e) * R, -Math.cos(t) * Math.cos(e) * R];
  for (let k = 0; k < S; k++) { const i0 = m.i.length, a = k / S * 6.283, b = (k + 1) / S * 6.283; for (let j = 0; j + 1 < an.length; j++) { const [e0, c0] = an[j], [e1, c1] = an[j + 1]; m.plano(P(a, e0), P(b, e0), P(b, e1), P(a, e1), [c0, c0, c1, c1], TX.blanco, modo, { n: [0, 0, 0] }); } domo.push([i0, m.i.length - i0, (a + b) / 2]); }
  const N = 48, cima = t => { const v = (c, an, al) => Math.max(0, 1 - Math.abs(vuelta(t - c)) / an) ** 1.25 * al; const ru = Math.abs(Math.sin(t * 7.3 + 1)) * 1.4 + Math.abs(Math.sin(t * 13.1)) * 1.1; const abierto = mar ? suave((Math.cos(t - { n: 0, e: 1.571, s: 3.1416, o: -1.571 }[mar]) - 0.1) / 0.35) : 0; return Math.max((3.4 + ru + 2.2 * Math.max(0, Math.sin(t))) * sitio.cerros, ...sitio.cumbres.map(([c, an, al]) => v(c, an, al))) * (1 - abierto) - 13 * abierto; };
  const Q = (k, y, r = 50) => { const t = (k % N) / N * 6.283; return [Math.sin(t) * r, y, -Math.cos(t) * r]; }, [cb, cm, cn] = amb.monte.map(c => col(c)), ne = k => { const y = cima((k % N) / N * 6.283); return y > 6.2 ? y - 2.6 - (y - 6) * 0.22 - (k % 3) * 0.7 : y - 0.35 - (k % 2) * 0.3; };
  for (let k = 0; k < N; k++) {
    const i0 = m.i.length, y0 = cima(k / N * 6.283), y1 = cima(((k + 1) % N) / N * 6.283), n0 = ne(k), n1 = ne(k + 1), l0 = 0.84 + 0.3 * Math.sin(k * 2.1), l1 = 0.84 + 0.3 * Math.sin((k + 1) * 2.1), U = { u: [k, k + 1], v: [1, 0], n: [0, 0, 0] };
    /* Hacia el mar la cordillera baja hasta perderse bajo el agua */ const b0 = Math.min(1.2, y0), b1 = Math.min(1.2, y1);
    m.plano(Q(k, Math.min(-3, y0)), Q(k + 1, Math.min(-3, y1)), Q(k + 1, b1), Q(k, b0), [nb, nb, cb, cb].map((c, i) => i < 2 ? c : c.map((x, j) => mezcla(x, nb[j], 0.55))), TX.monte, modo, U);
    m.plano(Q(k, b0), Q(k + 1, b1), Q(k + 1, Math.min(y1, n1)), Q(k, Math.min(y0, n0)), [cb, cb, cm, cm].map((c, i) => i < 2 ? c.map((x, j) => mezcla(x, nb[j], 0.55)) : c.map(x => x * (i === 2 ? l1 : l0))), TX.monte, modo, U);
    m.plano(Q(k, Math.min(y0, n0)), Q(k + 1, Math.min(y1, n1)), Q(k + 1, y1), Q(k, y0), [l0, l1, l1, l0].map(l => cn.map(x => x * (0.72 + l * 0.28))), TX.nieve, modo, U);
    if (Math.max(y0, y1) < -10) { m.i.length = i0; continue; } monte.push([i0, m.i.length - i0, (k + 0.5) / N * 6.283]);
  }
  const o = gfx.deMalla(m); o.indices = new Uint16Array(m.i);
  return { malla: o, domo, monte };
}

/* ¿Está el punto dentro de un sólido, contando el margen? */
function dentroDe(c, x, y, z, mg) {
  if (c.t === 'caja') return y < c.y1 + mg && x > c.x0 - mg && x < c.x1 + mg && z > c.z0 - mg && z < c.z1 + mg;
  if (c.t === 'tronco') return y < c.y1 && Math.hypot(x - c.x, z - c.z) < c.r + mg;
  const q = (y - c.y) / (c.al + mg); if (q > 1) return false;
  const e = Math.sqrt(1 - Math.max(0, q) ** 2.4), a = Math.abs(x - c.x) / (c.rx * e + mg), b = Math.abs(z - c.z) / (c.rz * e + mg);
  return a ** c.k + b ** c.k < 1;
}

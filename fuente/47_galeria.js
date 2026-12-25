/* ==================== Galería: cada personaje, animal y objeto, con todas sus animaciones ==================== */
const GOLPE_DE = { lanza: 'asta', vara: 'asta', espada: 'tajo', maza: 'mazazo', arcabuz: 'apunta', arco: 'tensa', dardo: 'dardoAtras' };
const ficha = (nombre, look, nota, mas = {}) => ({ nombre, look, nota, ...mas });
const GALERIA = [
  ficha('Lautaro', 'hero', 'Toqui de guerra', { arma: 'lanza', extra: [['Vara', 'asta', 'vara'], ['Maza', 'mazazo', 'maza'], ['Lazo', 'lazada', 'lazo'], ['Cuerno', 'cuerno', 'cuerno'], ['Leña al hombro', 'lena']], monta: 1 }), ficha('Lautaro, paje', 'paje', 'Años en casa de Valdivia', { arma: 'vara', extra: [['Calmar', 'caricia', null]], monta: 1 }),
  ficha('Guacolda', 'guacolda', 'Cura y pelea a su lado', { arma: 'lanza' }), ficha('Ñancu', 'nancu', 'Flechero, amigo de la infancia', { arma: 'arco' }), ficha('Ñancu niño', 'nino', 'Aldea de Andalién'), ficha('Curiñancu', 'curinancu', 'Padre de Lautaro'),
  ficha('Machi', 'machi', 'Lee el humo y las aves'), ficha('Mujer de la aldea', 'mujer', 'Andalién'), ficha('Pescador', 'aldeano', 'Andalién'),
  ficha('Caupolicán', 'caupolican', 'Toqui, el del tronco', { arma: 'maza', extra: [['Tronco', 'tronco', null, 'tronco']] }), ficha('Colocolo', 'colocolo', 'El más sabio del consejo', { arma: 'baston' }), ficha('Tucapel', 'tucapel', 'Lento, pero demoledor', { arma: 'maza', monta: 1 }), ficha('Chillicán', 'chillican', 'Veterano de muchas guerras', { arma: 'lanza' }),
  ficha('Rengo', 'rengo', 'Luchador a mano limpia', { golpe: 'puno' }), ficha('Orompello', 'orompello', 'Joven y veloz', { arma: 'espada' }), ficha('Leucotón', 'leucoton', 'Lanzador de dardos', { arma: 'dardo' }), ficha('Millaray', 'millaray', 'Flor de oro', { arma: 'lanza' }), ficha('Cayumanque', 'cayumanque', 'Lonco', { arma: 'lanza' }),
  ficha('Puchecalco', 'puchecalco', 'Adivina', { arma: 'baston' }), ficha('Guerrero', 'guerrero', 'Hueste de Arauco', { arma: 'lanza' }), ficha('Promauca', 'promauca', 'Gente del norte'),
  ficha('Trewa', 'trewa', 'Muerde primero'), ficha('Pedro de Valdivia', 'valdivia', 'Gobernador', { arma: 'espada', jefe: 1, monta: 1 }), ficha('Francisco de Villagra', 'villagra', 'Espada y pistola', { arma: 'espada', jefe: 1, monta: 1, extra: [['Pistola', 'pistola', 'espada']] }), ficha('Capitán', 'capitan', 'También Gómez de Almagro', { arma: 'espada', jefe: 1, monta: 1 }), ficha('Pedro de Villagra', 'pedro', 'Capitán', { arma: 'espada', monta: 1 }),
  ficha('Soldado', 'soldado', 'Infante y jinete', { arma: 'espada', monta: 1 }), ficha('Arcabucero', 'arcabucero', 'Lento para cargar', { arma: 'arcabuz' }), ficha('Marcos Veas', 'marcos', 'Amigo español'), ficha('Mozo de cuadra', 'mozo', 'Penco'), ficha('Fraile', 'fraile', 'Santiago'), ficha('Dama', 'dama', 'Santiago'),
  ficha('Puma', 'puma', 'Se agazapa y salta'), ficha('Perro de guerra', 'perro', 'Casi no avisa'), ficha('Caballo overo', 'caballo:overo:pelero', 'La montura de Lautaro'), ficha('Caballo café', 'caballo:cafe:silla', 'Caballería española'), ficha('Caballo negro', 'caballo:negro:gala', 'La montura de Villagra'), ficha('Caballo suelto', 'caballo:bayo:libre', 'Todavía sin dueño'),
  ficha('Cañón', 'cannon', 'Siempre apunta al mismo lugar'), ficha('Estandarte', 'flag', 'Se defiende o se pierde')
];
/* Animaciones de una ficha: [nombre, clip, arma, objeto] */
function accionesDe(f) {
  if (f.acc) return f.acc; const l = f.look, a = f.arma || null;
  if (l.startsWith('caballo:')) return f.acc = [['Reposo', 'quieto'], ['Paso', 'paso'], ['Trote', 'trote'], ['Galope', 'galope'], ['Alzado', 'alzado'], ['Frenada', 'frena'], ['Cansado', 'cansado']];
  if (BESTIAS[l]) return f.acc = [['Reposo', 'quieto'], ['Andar', 'andar'], ['Trote', 'trote'], ['Carrera', 'galopa'], ...(l === 'puma' ? [] : [['Sentado', 'sentado'], ['Ladrido', 'ladrido']]), ['Acecho', 'acecho'], ['Salto', 'salto']];
  if (!GENTE[l]) return f.acc = [['Vista', '']];
  const pelea = !!(a && GOLPE_DE[a]) || !!f.golpe;
  return f.acc = [['Reposo', 'reposo', a], ['Caminar', 'caminar', a], ['Correr', 'correr', a], ['Hablar', 'hablar', null], ...(pelea ? [['Guardia', 'defensa', a], ['Ataque', f.golpe || GOLPE_DE[a], a], ['Daño', 'dano', a], ['Malherido', 'herido', a], ['Caída', 'caida', null]] : []), ...(f.jefe ? [['Embestida', 'embiste', a], ['Desafío', 'desafio', a]] : []), ...(f.extra || []), ...(f.monta ? [['Al paso', 'monta1', a === 'espada' ? null : a], ['Al galope', 'monta3', a === 'espada' ? null : a]] : [])];
}
const galeria = { i: 0, a: 0, t: 0, giro: 0, est: null };
function abrirGaleria() { game.state = 'GALERIA'; galeria.a = 0; galeria.t = 0; galeria.est = null; sfx.ok(); }
function updateGaleria() {
  const g = galeria, n = GALERIA.length, cambia = d => { g.i = (g.i + d + n) % n; g.a = 0; g.t = 0; g.est = null; sfx.talk(); };
  g.t++; if (hit('dir3')) cambia(1); if (hit('dir2')) cambia(-1); const m = accionesDe(GALERIA[g.i]).length; if (hit('dir0')) { g.a = (g.a + 1) % m; g.t = 0; sfx.talk(); } if (hit('dir1')) { g.a = (g.a + m - 1) % m; g.t = 0; sfx.talk(); }
  if (hit('menu') || hit('ok') || hit('attack')) { game.state = 'TITLE'; sfx.ok(); }
}
const SITIO_GALERIA = [11.6, 9.2];
function camaraGaleria(esc) {
  const f = GALERIA[galeria.i], l = f.look, ac = accionesDe(f)[galeria.a][1], grande = l.startsWith('caballo:') || (ac || '').startsWith('monta'), alto = grande ? 1.15 : BESTIAS[l] ? 0.42 : l === 'flag' ? 1.1 : l === 'cannon' ? 0.5 : 0.76 * escalaDe({ look: l }), d = grande ? 4.3 : BESTIAS[l] ? 2.2 : l === 'flag' ? 3.8 : 2.85, a = 0.55 + galeria.giro, [x, z] = SITIO_GALERIA, y = esc.alto(x, z);
  const der = [Math.cos(a), 0, -Math.sin(a)], k = -d * 0.19; camara.ojo = [x + Math.sin(a) * d - der[0] * k, y + alto + 0.35, z + Math.cos(a) * d - der[2] * k]; camara.mira = [x - der[0] * k, y + alto, z - der[2] * k]; camara.fov = 0.72;
}
/* Dibuja la ficha elegida. El modelo gira despacio; la cámara queda quieta */
function dibujarGaleria(dt) {
  const g = galeria, f = GALERIA[g.i], l = f.look, [, ac, arma, objeto] = accionesDe(f)[g.a], [x, z] = SITIO_GALERIA, y = escena.alto(x, z), giro = g.t * 0.012, e = g.est || (g.est = { look: l, sal: new Float32Array(216), cab: null }), cl = (g.t / 60) * CLAVES; luzDeFuego(x, z);
  gfx.abrirLote(); const r = l.startsWith('caballo:') || (ac || '').startsWith('monta') ? 0.8 : BESTIAS[l] ? 0.42 : 0.42; calco(x, z, r, 0, 0, r, TX.sombra, [0, 0, 0], 0.5); gfx.cerrarLote({ calco: true });
  if (l.startsWith('caballo:')) { muestrear(CLIPS_CABALLO[ac], CLIPS_CABALLO[ac].bucle ? cl : cl % 26, PO); armarEsqueleto(CABALLO, PO, enMundo(x, y, z, giro), e.sal); gfx.modelo(modelo(l), e.sal); return; }
  if (BESTIAS[l]) { const b = BESTIAS[l]; muestrear(CLIPS_PERRO[ac], CLIPS_PERRO[ac].bucle ? cl : cl % 16, PO); armarEsqueleto(b.esq, PO, enMundo(x, y, z, giro, b.esc), e.sal); gfx.modelo(modelo(l), e.sal); return; }
  if (!GENTE[l]) { gfx.modelo(modelo(l), new Float32Array(enMundo(x, y, z, giro))); return; }
  let mundo = enMundo(x, y, z, giro, GENTE[l].esc || 1), a = arma, estira = 0, atras = objeto; const p = PO;
  if (ac === 'monta1' || ac === 'monta3') {
    const v = ac === 'monta1' ? 'paso' : 'galope', vel = ac === 'monta1' ? 1.2 : 6; e.cab = e.cab || new Float32Array(216); muestrear(CLIPS_CABALLO[v], cl, PO2); const sc = e.cab; armarEsqueleto(CABALLO, PO2, enMundo(x, y, z, giro), sc); gfx.modelo(modelo(caballoDe(l)), sc);
    muestrear(CLIPS.reposo, cl, p); if (a) porte(p, a, 'quieto'); else riendas(p); sentar(p, vel, cl / CLIPS_CABALLO[v].n); mundo = enSilla(sc, GENTE[l].esc || 1);
  } else if (ac === 'pistola') { muestrear(CLIPS.defensa, cl, p); porte(p, 'espada', 'guardia'); apuntarPistola(p); }
  else if (ac === 'lena') { muestrear(CLIPS.caminar, cl, p); cargarLena(p); atras = 'wood'; a = null; }
  else {
    const c = CLIPS[ac]; muestrear(c, c.bucle ? cl : ac === 'desafio' ? (cl * 0.6) % 40 : ac === 'caida' ? cl % 34 : cl % 14, p); if (a && !(p[63] > 0)) porte(p, a, ac === 'correr' || ac === 'caminar' ? 'corre' : ac === 'defensa' ? 'guardia' : 'quieto');
    if (ac === 'tensa') a = cl % 14 < 9 ? 'arcoTenso' : 'arcoSuelto'; if (ac === 'dardoAtras' && cl % 14 > 7) { muestrear(CLIPS.dardoSale, cl % 14 - 7, p); a = null; } if (ac === 'lazada' && cl % 14 > 0.6) { a = 'lazoVuelo'; estira = 1.9; }
  }
  const d = GENTE[l]; if (d.joroba) { suma3(p, B.PEC, d.joroba, 0, 0); suma3(p, B.CAB, -d.joroba * 0.7, 0, 0); }
  const m = armarEsqueleto(PERSONA, p, mundo, e.sal, SEGUNDA[a] || 0.34), o = modelo(l), habla = ac === 'hablar' && (g.t >> 3) % 3, ojo = g.t % 170 < 6 || ac === 'caida' && cl % 34 > 12 ? 2 : 0; gfx.modelo(o, e.sal, { cara: [o.caras.ojos[ojo], o.caras.boca[habla ? 1 : ['dano', 'caida', 'desafio', 'mazazo'].includes(ac) ? 2 : 0]] });
  if (m && a) gfx.modelo(modelo(a), estirar(m, estira)); if (atras) objetoAtras(e.sal, atras); if (ac === 'pistola') gfx.modelo(modelo('pistola'), enPuno(e.sal));
}

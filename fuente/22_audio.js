/* ==================== Música, efectos y ambiente originales ====================
   Como en las consolas de cartucho: instrumentos cortos a 22 kHz (aquí calculados por código al empezar), un secuenciador
   que los toca a distintas alturas y una reverberación común. No hay ningún archivo de audio.
   Reemplaza las funciones de sonido de la simulación, que solo las llama por su nombre y nunca lee nada de ellas */
const HZ = 22050;
/* Azar propio: el sonido no altera el azar de la simulación */
const azarSon = (() => { let s = 90210; return () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; }; })();
const DO4 = 261.6256;
/* ---------- Instrumentos: raiz = nota MIDI con que se calculan ---------- */
const INSTRUMENTOS = {
  flauta: { raiz: 76, dur: 2.6, a: 0.05, r: 0.14, onda(d, f) { let r = 0; for (let i = 0; i < d.length; i++) { const t = i / HZ, vib = 0.012 * Math.min(1, t * 2) * Math.sin(t * 33), w = 6.2832 * f * t + vib * 22; r += ((azarSon() * 2 - 1) - r) * 0.35; d[i] = Math.sin(w) * 0.7 + Math.sin(w * 2) * 0.13 + Math.sin(w * 3) * 0.05 + r * (0.1 + 0.5 * Math.exp(-t * 26)); } } },
  cuerno: { raiz: 60, dur: 2.8, a: 0.07, r: 0.18, onda(d, f) { for (let i = 0; i < d.length; i++) { const t = i / HZ, brillo = 0.5 + 0.35 * Math.min(1, t * 5) - 0.12 * Math.min(1, t), w = 6.2832 * f * t + 0.1 * Math.sin(t * 29) * Math.min(1, t); let s = 0, a = 0.5; for (let k = 1; k < 10; k++) { s += Math.sin(w * k) * a; a *= brillo; } d[i] = s * 0.75; } } },
  cuerdas: { raiz: 60, dur: 4.2, a: 0.28, r: 0.5, onda(d, f) { for (let i = 0; i < d.length; i++) { const t = i / HZ; let s = 0; for (const [q, m] of [[0.996, 0], [1.0045, 2]]) { const w = 6.2832 * f * q * t + m + 0.06 * Math.sin(t * 31 + m); for (let k = 1; k < 8; k++) s += Math.sin(w * k + k * m) / k ** 1.5; } d[i] = s * 0.32; } } },
  vihuela: { raiz: 60, dur: 1.9, afina: 0.9907, a: 0.002, r: 0.12, onda(d, f) { const n = Math.round(HZ / f), l = new Float32Array(n); let r = 0; for (let i = 0; i < n; i++) { r += ((azarSon() * 2 - 1) - r) * 0.55; l[i] = r; } for (let i = 0, p = 0; i < d.length; i++) { const q = (p + 1) % n, v = l[p]; d[i] = v * 1.5; l[p] = (v * 0.5 + l[q] * 0.5) * 0.9965; p = q; } } },
  bajo: { raiz: 36, dur: 1.7, a: 0.004, r: 0.1, onda(d, f) { for (let i = 0; i < d.length; i++) { const t = i / HZ, w = 6.2832 * f * t; d[i] = (Math.sin(w) + 0.45 * Math.sin(w * 2) * Math.exp(-t * 3) + 0.25 * Math.sin(w * 3) * Math.exp(-t * 6)) * 0.75 * Math.exp(-t * 1.5); } } },
  campana: { raiz: 72, dur: 1.8, a: 0.002, r: 0.2, onda(d, f) { for (let i = 0; i < d.length; i++) { const t = i / HZ; d[i] = [[1, 0.5, 2.4], [2.01, 0.3, 3.5], [2.76, 0.22, 5], [5.4, 0.12, 9]].reduce((s, [q, a, k]) => s + Math.sin(6.2832 * f * q * t) * a * Math.exp(-t * k), 0) * 0.9; } } },
  tambor: { raiz: 60, dur: 0.55, a: 0.001, r: 0.05, onda(d) { let r = 0; for (let i = 0; i < d.length; i++) { const t = i / HZ; r += ((azarSon() * 2 - 1) - r) * 0.2; d[i] = Math.sin(6.2832 * (74 * t + 3.4 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9) + r * Math.exp(-t * 60) * 1.4; } } },
  semillas: { raiz: 60, dur: 0.14, a: 0.004, r: 0.02, onda(d) { let r = 0; for (let i = 0; i < d.length; i++) { const t = i / HZ, x = azarSon() * 2 - 1; d[i] = (x - r) * 0.55 * Math.min(1, t * 90) * Math.exp(-t * 34); r = x; } } },
  aro: { raiz: 60, dur: 0.12, a: 0.001, r: 0.02, onda(d) { for (let i = 0; i < d.length; i++) { const t = i / HZ; d[i] = (Math.sin(6.2832 * 820 * t) + 0.6 * Math.sin(6.2832 * 1330 * t)) * 0.5 * Math.exp(-t * 55); } } }
};
const banco = {};
function muestraDe(n) {
  if (banco[n]) return banco[n]; const q = INSTRUMENTOS[n], b = new AudioBuffer({ length: Math.round(q.dur * HZ), numberOfChannels: 1, sampleRate: HZ }), d = b.getChannelData(0); q.onda(d, DO4 * 2 ** ((q.raiz - 60) / 12));
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const e = 0.9 / (m || 1), k = Math.min(400, d.length); for (let i = 0; i < d.length; i++) d[i] *= e; for (let i = 0; i < k; i++) d[d.length - 1 - i] *= i / k; return banco[n] = b;
}
/* ---------- Mezcla: música y efectos con volumen propio, reverberación y limitador ---------- */
const VOL = [0, 0.18, 0.38, 0.62, 0.85, 1.1];
function montarAudio(ac) {
  audio.ac = ac; const g = v => { const n = ac.createGain(); n.gain.value = v; return n; };
  audio.out = g(audio.muted ? 0 : 0.35); audio.tope = ac.createDynamicsCompressor(); audio.tope.threshold.value = -10; audio.tope.knee.value = 8; audio.tope.ratio.value = 8; audio.tope.attack.value = 0.004; audio.tope.release.value = 0.18; const sube = g(2.1); audio.out.connect(audio.tope); audio.tope.connect(sube); sube.connect(ac.destination);
  audio.music = g(1); audio.fx = g(1); audio.music.connect(audio.out); audio.fx.connect(audio.out);
  const eco = ac.createConvolver(), largo = Math.round(ac.sampleRate * 1.15), ir = ac.createBuffer(2, largo, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let r = 0; for (let i = 0; i < largo; i++) { const t = i / largo; r += ((azarSon() * 2 - 1) - r) * (0.75 - 0.6 * t); d[i] = i < ac.sampleRate * 0.012 ? 0 : r * (1 - t) ** 3; } } eco.buffer = ir;
  audio.eco = eco; const em = g(0.3), ef = g(0.16), vuelve = g(0.8); audio.music.connect(em); audio.fx.connect(ef); em.connect(eco); ef.connect(eco); eco.connect(vuelve); vuelve.connect(audio.out);
  audio.noise = new AudioBuffer({ length: HZ * 2, numberOfChannels: 1, sampleRate: HZ }); const d = audio.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = azarSon() * 2 - 1;
  aplicarVolumen(); cancion = null; audio.zone = ''; ambiente.nodos = null;
}
function aplicarVolumen() { if (!audio.ac) return; audio.music.gain.value = 0.62 * VOL[opciones.musica]; audio.fx.gain.value = 0.95 * VOL[opciones.efectos]; }
initAudio = function () {
  if (audio.ac) { if (audio.ac.state === 'suspended' && !document.hidden) audio.ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (AC) montarAudio(new AC());
};
/* Los instrumentos se calculan de a uno por paso, para no trabar el juego al primer toque */
function prepararBanco() { for (const n in INSTRUMENTOS) if (!banco[n]) { muestraDe(n); return; } }
envelope = function (at, dur, vol, bus) { const g = audio.ac.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur); g.connect(bus || audio.fx); return g; };
/* Toca un instrumento: nota MIDI, segundo de inicio, duración y volumen */
function toca(ins, nota, at, dur, vol, bus = audio.fx) {
  if (!audio.ac) return; const q = INSTRUMENTOS[ins], ac = audio.ac, s = ac.createBufferSource(), g = ac.createGain(), v = Math.max(0.0005, vol), fin = at + Math.max(q.a + 0.01, dur);
  s.buffer = muestraDe(ins); s.playbackRate.value = 2 ** ((nota - q.raiz) / 12) * (q.afina || 1); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + q.a); g.gain.setValueAtTime(v, fin); g.gain.linearRampToValueAtTime(0.0001, fin + q.r); s.connect(g); g.connect(bus); s.start(at); s.stop(fin + q.r + 0.02);
}
/* Ruido filtrado que se desplaza de una frecuencia a otra */
function soplo(f0, f1, dur, vol, { demora = 0, q = 1, tipo = 'bandpass', ataque = 0.004 } = {}) {
  if (!audio.ac) return; const ac = audio.ac, at = ac.currentTime + demora, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = audio.noise; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol * 1.9, at + ataque); g.gain.exponentialRampToValueAtTime(0.0008, at + dur); s.connect(f); f.connect(g); g.connect(audio.fx); s.start(at, azarSon() * 1.2); s.stop(at + dur + 0.02);
}
hiss = (freq, dur, vol) => soplo(freq, freq, dur, vol);
const frase = (ins, notas, paso, vol, largo = 1.5) => { if (audio.ac) notas.forEach((n, i) => { if (n) toca(ins, n, audio.ac.currentTime + 0.01 + i * paso, paso * largo, vol); }); };
const golpe = (ins, nota, vol, demora = 0, dur = 0.5) => { if (audio.ac) toca(ins, nota, audio.ac.currentTime + demora, dur, vol); };
const varia = k => 1 + (azarSon() - 0.5) * k;
/* ---------- Efectos ---------- */
Object.assign(sfx, {
  step() { const g = game.player ? cur('ground') : '', v = varia(0.3); if (g === 'stone') { soplo(1900 * v, 900, 0.045, 0.16); golpe('aro', 44, 0.05); } else if (g === 'winter') soplo(2600 * v, 1400, 0.09, 0.13, { ataque: 0.02 }); else if (g === 'dirt' || g === 'ash') soplo(520 * v, 300, 0.07, 0.26); else soplo(1100 * v, 500, 0.075, 0.15, { ataque: 0.012 }); },
  gallop() { for (const [d, n] of [[0, 72], [0.075, 67]]) { golpe('tambor', n * varia(0.04), 0.3, d, 0.12); soplo(700, 300, 0.05, 0.16, { demora: d }); } },
  alarm() { for (let i = 0; i < 4; i++) golpe('campana', i % 2 ? 79 : 86, 0.4, i * 0.13, 0.12); golpe('cuerno', 55, 0.35, 0, 0.5); },
  thrust() { soplo(900, 3400 * varia(0.2), 0.11, 0.3, { q: 1.6, ataque: 0.03 }); },
  club() { soplo(260, 900, 0.17, 0.5, { q: 1.4, ataque: 0.06 }); golpe('tambor', 55, 0.42, 0.13, 0.35); },
  hit() { const v = varia(0.2); soplo(1500 * v, 260, 0.12, 0.62); golpe('tambor', 70 * v, 0.8, 0, 0.2); },
  shot() { soplo(3200, 240, 0.24, 1.1, { q: 0.6 }); golpe('tambor', 62, 0.8, 0, 0.25); },
  cannon() { soplo(900, 70, 0.75, 0.9, { q: 0.5 }); golpe('tambor', 46, 0.85, 0, 0.7); golpe('tambor', 41, 0.5, 0.05, 0.8); },
  thunder() { soplo(4200, 500, 0.16, 0.5, { q: 0.5 }); soplo(420, 50, 1.9, 0.65, { q: 0.4, demora: 0.05 }); golpe('tambor', 38, 0.7, 0.08, 1); golpe('tambor', 34, 0.45, 0.38, 1); },
  splash() { soplo(500, 2100, 0.34, 0.5, { q: 0.8, ataque: 0.05 }); soplo(2400, 900, 0.22, 0.22, { demora: 0.12 }); },
  talk() { golpe('vihuela', 79 + Math.floor(azarSon() * 3), 0.42, 0, 0.05); },
  ok() { frase('vihuela', [76, 83], 0.06, 0.32); },
  bad() { frase('vihuela', [52, 47], 0.1, 0.42); },
  item() { frase('campana', [74, 79, 83, 86], 0.08, 0.3, 3); },
  horn() { frase('cuerno', [55, 0, 55, 62, 0, 67, 67], 0.15, 0.6, 1.15); },
  lose() { frase('cuerno', [64, 60, 57, 52], 0.32, 0.42, 1.2); golpe('tambor', 48, 0.7, 1, 0.7); },
  clear() { frase('cuerno', [60, 60, 64, 67, 0, 64, 67, 72], 0.13, 0.42, 1.3); frase('campana', [0, 0, 0, 0, 0, 0, 0, 84], 0.13, 0.25, 6); },
  join() { frase('flauta', [67, 71, 74, 79, 0, 76, 79, 83], 0.13, 0.36, 1.4); },
  level() { frase('campana', [72, 76, 79, 84, 88], 0.08, 0.34, 3); golpe('cuerno', 60, 0.3, 0, 0.6); },
  bow() { golpe('vihuela', 43, 0.42, 0, 0.12); soplo(2200, 4600, 0.16, 0.2, { ataque: 0.02 }); },
  bark() { for (const d of [0, 0.17]) { tone(330 * varia(0.1), 170, 0.1, 0.42, d, 'sawtooth'); soplo(1100, 600, 0.09, 0.32, { demora: d }); } },
  victory() { frase('cuerno', [60, 64, 67, 72, 0, 67, 72, 76, 0, 77, 76, 74, 79, 0, 0, 0], 0.16, 0.4, 1.3); }
});

/* ---------- Partituras ----------
   Cada tema: compás de n corcheas, un acorde por compás y una melodía escrita nota a nota ("-" alarga, "." calla).
   La melodía cambia de instrumento en cada vuelta. En percusión y bajo: x suena fuerte, o suave, 5 es la quinta */
const TEMAS = {
  title: { bpm: 88, n: 8, voz: ['cuerno', 'flauta'], v: 0.34, ac: 'Am Em F C Dm Am Em Em Am Em F C Dm E Am Am', pad: 0.13, arp: ['vihuela', 0.15, '02324232'], bajo: ['x...5.x.', 0.34], per: { tambor: ['x.....o.', 0.3] },
    mel: 'A4 - - E5 - - D5 C5 | B4 - - G4 - - - - | A4 - - C5 - - E5 D5 | E5 - - - - - . . | F5 - - E5 D5 - C5 - | E5 - - C5 A4 - - - | B4 - C5 - D5 - B4 - | E4 - - - . . . . | A4 - - E5 - - G5 E5 | D5 - - B4 - - - - | C5 - - A4 - - C5 D5 | E5 - G5 - E5 - - - | F5 - - A5 - - G5 F5 | E5 - D5 - B4 - G#4 - | A4 - - - - - - - | . . . . E4 - G4 -' },
  night: { bpm: 62, n: 8, voz: ['flauta', 'vihuela'], v: 0.24, ac: 'Em C Am Bm Em G Am Bm', pad: 0.12, arp: ['vihuela', 0.1, '0.2.3.2.'], bajo: ['x.......', 0.26], per: {},
    mel: 'B4 - - - E5 - - - | G5 - - F#5 E5 - - - | C5 - - - A4 - - - | B4 - - - - - - - | . . E5 - D5 - B4 - | D5 - - - G4 - - - | A4 - C5 - B4 - A4 - | F#4 - - - . . . .' },
  town: { bpm: 116, n: 6, voz: ['vihuela', 'flauta'], v: 0.36, ac: 'C G Am Em F C Dm G C G Am Em F G C C', pad: 0.06, arp: ['vihuela', 0.12, '.2.3.2'], bajo: ['x...5.', 0.3], per: { semillas: ['..o.o.', 0.12] },
    mel: 'E5 - G5 - E5 - | D5 - B4 - D5 - | C5 - D5 E5 C5 - | B4 - - - - - | A4 - C5 - F5 - | E5 - D5 - C5 - | D5 - F5 E5 D5 C5 | B4 - D5 - G5 - | E5 - - G5 E5 C5 | D5 - - B4 G4 - | A4 - C5 - E5 - | G5 - - E5 - - | F5 - E5 - D5 - | B4 - C5 - D5 - | C5 - - - - - | . . . . . .' },
  field: { bpm: 144, n: 6, voz: ['flauta', 'cuerno', 'vihuela'], v: 0.3, ac: 'G D Em C G D C D Em Bm C G Am D G G', pad: 0.09, arp: ['vihuela', 0.15, '023423'], bajo: ['x..5..', 0.34], per: { tambor: ['x..o..', 0.26], semillas: ['o.xo.x', 0.12] },
    mel: 'G4 - B4 D5 - B4 | A4 - F#4 A4 - - | G4 - B4 E5 - D5 | C5 - - E5 - - | D5 - B4 G4 - B4 | A4 - D5 F#5 - E5 | E5 - D5 C5 - B4 | A4 - - - . . | E5 - - B4 - E5 | D5 - F#5 D5 - B4 | C5 - E5 G5 - E5 | D5 - - B4 - - | C5 - B4 A4 - C5 | B4 - A4 F#4 - A4 | G4 - - - - - | . . . D4 - F#4' },
  camp: { bpm: 92, n: 8, voz: ['flauta', 'cuerno'], v: 0.28, ac: 'Am Am G Am F G Am Am C G Am Em F G Am Am', pad: 0.09, arp: ['vihuela', 0.09, '0..2..3.'], bajo: ['x..x..5.', 0.32], per: { tambor: ['x..x..o.', 0.36], semillas: ['..o...o.', 0.13] },
    mel: 'A4 - C5 - E5 - D5 C5 | A4 - - - G4 - - - | B4 - D5 - G5 - D5 - | E5 - - - - - . . | F5 - E5 - C5 - A4 - | G4 - B4 - D5 - B4 - | A4 - - - - - - - | . . . . E4 - G4 - | E5 - - G5 - - E5 - | D5 - - B4 - - G4 - | A4 - C5 - E5 - C5 - | B4 - - - G4 - E4 - | F4 - A4 - C5 - D5 - | B4 - G4 - B4 - D5 - | A4 - - - - - - - | . . . . . . . .' },
  battle: { bpm: 152, n: 8, voz: ['cuerno', 'flauta'], v: 0.34, ac: 'Dm Dm Bb C Dm F C A Bb F Gm A Dm Bb A A', pad: 0.11, arp: ['vihuela', 0.13, '00200020'], bajo: ['x.xx5.x.', 0.4], per: { tambor: ['x..xx.x.', 0.46], semillas: ['o.o.o.oo', 0.16], aro: ['..x...x.', 0.16] },
    mel: 'D5 - A4 D5 - E5 F5 - | E5 - D5 - A4 - - - | D5 - F5 D5 - F5 G5 - | G5 - E5 - C5 - - - | F5 - E5 D5 - F5 A5 - | A5 - G5 F5 - C5 - - | E5 - G5 E5 - C5 D5 E5 | C#5 - - - A4 - - - | Bb4 - D5 - F5 - D5 - | C5 - F5 - A5 - F5 - | G5 - A5 G5 F5 - D5 - | E5 - C#5 - A4 - C#5 - | D5 - - A4 D5 - F5 - | D5 - F5 - Bb5 - A5 - | A5 - G5 - E5 - C#5 - | A4 - - - . . . .' },
  fiesta: { bpm: 168, n: 6, voz: ['flauta', 'vihuela', 'cuerno'], v: 0.3, ac: 'C F C G C F G C Am F C G F G C C', pad: 0.06, arp: ['vihuela', 0.17, '0.32.3'], bajo: ['x..5..', 0.36], per: { tambor: ['x.ox.o', 0.34], semillas: ['oooooo', 0.12], aro: ['...x..', 0.14] },
    mel: 'G5 - E5 C5 - E5 | F5 - A5 F5 - C5 | E5 - G5 E5 - C5 | D5 - - G4 - B4 | C5 - E5 G5 - E5 | A5 - G5 F5 - A5 | G5 - F5 D5 - B4 | C5 - - - . . | A4 - C5 E5 - C5 | F5 - E5 C5 - A4 | G4 - C5 E5 - G5 | D5 - - B4 - - | A5 - F5 C5 - F5 | G5 - D5 B4 - D5 | C5 - - - - - | . . . . . .' },
  sad: { bpm: 66, n: 8, voz: ['flauta', 'cuerdas'], v: 0.28, ac: 'Am F C G Dm Am E Am F G C Am Dm E Am Am', pad: 0.13, arp: ['vihuela', 0.11, '0.2.3.2.'], bajo: ['x.......', 0.26], per: {},
    mel: 'E5 - - - C5 - A4 - | C5 - - - - - A4 - | G4 - - C5 - - E5 - | D5 - - - - - - - | F5 - - E5 - - D5 - | C5 - - - A4 - - - | B4 - - C5 - - G#4 - | A4 - - - - - - - | A4 - C5 - F5 - - - | E5 - D5 - B4 - - - | C5 - - E5 - - G5 - | E5 - - - - - - - | D5 - - F5 - - A4 - | B4 - - - G#4 - - - | A4 - - - - - - - | . . . . . . . .' },
  boss: { bpm: 160, n: 8, voz: ['cuerno', 'cuerdas'], v: 0.36, ac: 'Em F Em Dm Em F G F Am F B B Em F Em Em', pad: 0.13, arp: ['vihuela', 0.13, '02020302'], bajo: ['xx.xx.x5', 0.42], per: { tambor: ['x.xx..xo', 0.5], aro: ['....x..x', 0.18] },
    mel: 'E5 - F5 E5 - B4 - - | C5 - - A4 F4 - - - | E5 - F5 E5 - G5 - - | F5 - D5 - A4 - - - | E5 - G5 - B5 - G5 - | A5 - F5 - C5 - - - | B5 - A5 G5 - D5 - - | A5 - G5 F5 - C5 - - | A5 - E5 - C5 - E5 - | F5 - C5 - A4 - C5 - | D#5 - F#5 - B5 - A5 - | F#5 - D#5 - B4 - - - | E5 - F5 E5 - B4 C5 B4 | A4 - C5 - F5 - - - | E5 - - - - - - - | . . . . . . . .' },
  /* El final lleva el tema de la portada a modo mayor */
  final: { bpm: 80, n: 8, voz: ['flauta', 'cuerno'], v: 0.32, ac: 'C G Am F C Em F G Am Em F C F G C C', pad: 0.15, arp: ['vihuela', 0.15, '02324232'], bajo: ['x...5...', 0.32], per: { tambor: ['x.......', 0.24] },
    mel: 'C5 - - G5 - - F5 E5 | D5 - - B4 - - - - | C5 - - E5 - - G5 E5 | F5 - - - - - . . | G5 - - E5 D5 - C5 - | B4 - - E5 - - - - | A4 - C5 - F5 - E5 - | D5 - - - - - - - | C5 - - E5 - - A5 G5 | G5 - - E5 B4 - - - | A4 - - C5 - - F5 E5 | E5 - D5 - C5 - - - | A5 - - G5 F5 - E5 - | D5 - E5 - F5 - D5 - | C5 - - - - - - - | . . . . . . . .' }
};
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiDe = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
function leerTema(k) {
  const t = TEMAS[k]; if (t.notas) return t; const f = t.mel.split('|').flatMap(c => c.trim().split(/\s+/)), a = t.ac.split(' ');
  t.acordes = a.map(s => { const m = /^([A-G])([#b]?)(m?)$/.exec(s), r = 48 + (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, q = m[3] ? 3 : 4; return [r, r + q, r + 7, r + 12, r + 12 + q]; });
  t.notas = f.map((s, i) => { if (s === '-' || s === '.') return null; let l = 1; while (f[i + l] === '-') l++; return [midiDe(s), l]; }); t.pasos = a.length * t.n; return t;
}
let cancion = null;
/* Programa un paso del tema en el instante at */
function pasoTema(t, i, at, bus) {
  const seg = 30 / t.bpm, k = i % t.pasos, vuelta0 = Math.floor(i / t.pasos), b = k % t.n, ac = t.acordes[Math.floor(k / t.n)], nota = t.notas[k], fuerza = c => c === 'x' ? 1 : c === 'o' ? 0.55 : 0;
  if (nota) { const ins = t.voz[vuelta0 % t.voz.length]; toca(ins, nota[0] - (ins === 'cuerno' && nota[0] > 76 ? 12 : 0), at, nota[1] * seg * 0.94, t.v * (b ? 0.92 : 1), bus); }
  if (t.pad && b === 0) for (const n of ac.slice(0, 3)) toca('cuerdas', n + (n < 53 ? 12 : 0), at, t.n * seg * 0.9, t.pad, bus);
  const p = t.arp[2][b]; if (p !== '.') toca(t.arp[0], ac[+p] + 12 * (t.arp[2].includes('4') ? 0 : 1), at, seg * 2.2, t.arp[1] * varia(0.16), bus);
  const g = t.bajo[0][b]; if (g !== '.') toca('bajo', ac[0] - 12 + (g === '5' ? (ac[0] > 53 ? -5 : 7) : 0), at, seg * 1.7, t.bajo[1], bus);
  for (const n in t.per) { const f = fuerza(t.per[n][0][b]); if (f) toca(n, 60, at, 0.4, t.per[n][1] * f, bus); }
}
updateMusic = function (zona) {
  if (!audio.ac) return; prepararBanco(); pasoAmbiente(); const ac = audio.ac, ya = ac.currentTime;
  if (game.state === 'VICTORY') zona = 'final'; if (game.state === 'CARD' && game.card === 2) { frase('cuerno', [57, 64], 0.36, 0.3, 1.7); golpe('tambor', 52, 0.5, 0, 0.5); }
  /* En la prueba del tronco no hay tema: el tambor marca cada flecha justo en su compás */
  if (game.state === 'PLAYING' && enRitmo()) { const s = game.ts, k = s.notes ? s.notes.findIndex(n => n.at === s.t) : -1; if (k >= 0) { golpe('tambor', k % 4 ? 60 : 53, k % 4 ? 0.5 : 0.75); golpe('semillas', 60, 0.2); if (k % 4 === 0) for (const n of [57, 64, 69]) golpe('cuerdas', n - (k % 8 ? 2 : 0), 0.12, 0, 2.2); } zona = ''; }
  if (zona !== audio.zone) {
    audio.zone = zona; if (cancion) { const g = cancion.g; g.gain.cancelScheduledValues(ya); g.gain.setValueAtTime(g.gain.value, ya); g.gain.linearRampToValueAtTime(0, ya + 0.7); setTimeout(() => g.disconnect(), 2500); cancion = null; }
    if (TEMAS[zona]) { const g = ac.createGain(); g.connect(audio.music); cancion = { tema: leerTema(zona), i: 0, at: ya + 0.35, g }; }
  }
  if (!cancion || Object.keys(banco).length < Object.keys(INSTRUMENTOS).length) return;
  /* Se programa un poco por adelantado: un cuadro lento no atrasa el compás */
  if (cancion.at < ya) cancion.at = ya + 0.03; while (cancion.at < ya + 0.22) { pasoTema(cancion.tema, cancion.i++, cancion.at, cancion.g); cancion.at += 30 / cancion.tema.bpm; }
};

/* ---------- Ambiente: viento, agua y lluvia continuos; pájaros y grillos sueltos ---------- */
const ambiente = { nodos: null, t: 0, canto: 200 };
function pasoAmbiente() {
  const ac = audio.ac; if (!ambiente.nodos) { ambiente.nodos = {}; for (const [n, tipo, f, q] of [['viento', 'bandpass', 320, 0.7], ['agua', 'bandpass', 780, 0.6], ['lluvia', 'highpass', 2400, 0.4]]) { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = audio.noise; s.loop = true; k.type = tipo; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k); k.connect(g); g.connect(audio.fx); s.start(0, azarSon()); ambiente.nodos[n] = { g, k }; } }
  const enJuego = escena && game.player && ['PLAYING', 'DIALOG', 'MENU'].includes(game.state) && claveEscena !== 'portada', a = enJuego ? escena.amb : null, noche = a && a.estrellas, lugar = lugarActual || {};
  if (++ambiente.t % 20 === 0) {
    let agua = 0; if (enJuego) { if (escena.rio) agua = 0.5; else { const p = game.player, x = Math.floor(p.x / T), y = Math.floor(p.y / T); for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const c = (game.map[y + j] || [])[x + i]; if (c === '~' || c === 'u' || c === 'V') agua = Math.max(agua, 0.26 * (1 - Math.hypot(i, j) / 7)); } if (lugar.mar) agua = Math.max(agua, 0.07); } }
    const pon = (n, v) => ambiente.nodos[n].g.gain.setTargetAtTime(v, ac.currentTime, 0.5); pon('agua', agua * (lugar.mar ? 0.75 + 0.25 * Math.sin(ambiente.t * 0.013) : 1)); pon('lluvia', a && a.lluvia ? 0.13 : 0); pon('viento', enJuego ? (a.lluvia ? 0.3 : lugar.nieve ? 0.24 : 0.09) * (0.75 + 0.25 * Math.sin(ambiente.t * 0.009)) : 0);
  }
  if (a && !a.lluvia && --ambiente.canto <= 0) {
    if (noche) { ambiente.canto = 45 + azarSon() * 90; const f = 4100 + azarSon() * 500; for (let i = 0; i < 3; i++) tone(f, f * 0.98, 0.035, 0.022, i * 0.06, 'sine'); }
    else if (!lugar.nieve && a.nieblaA > 30) { ambiente.canto = 150 + azarSon() * 320; const f = 2100 + azarSon() * 1300, n = 2 + Math.floor(azarSon() * 4); for (let i = 0; i < n; i++) tone(f * varia(0.2), f * (1.1 + azarSon() * 0.4), 0.07, 0.03, i * 0.11, 'sine'); } else ambiente.canto = 200;
  }
}

/* Ícono: Lautaro dibujado por el propio motor sobre negro y sobre blanco; de la diferencia sale la transparencia */
async function icono() {
  pausarBucle(); empezarArena(); saltarDialogo(); const o = modelo('hero'), p = new Float32Array(POSE), sal = new Float32Array(216), tomas = [], lado = 240;
  for (const f of [0, 1]) {
    camara.ojo = [1.0, 1.72, 2.05]; camara.mira = [0.02, 1.24, 0]; camara.fov = 0.5; camara.matriz();
    gfx.hora = [1, 1, 1]; gfx.empezar({ vp: camara.vp, ojo: camara.real, der: camara.der, arr: camara.arr, ade: camara.ade }, { ...AMBIENTES.tarde, niebla: [f, f, f], nieblaDe: 90, nieblaA: 99, sol: v3.uni([0.7, 0.6, 0.5]) }, 1);
    muestrear(CLIPS.reposo, 0, p); porte(p, 'lanza', 'quieto'); const m = armarEsqueleto(PERSONA, p, enMundo(0, 0, 0, 0, 1), sal, 0.34); gfx.modelo(o, sal, { cara: [o.caras.ojos[0], o.caras.boca[0]] }); if (m) gfx.modelo(modelo('lanza'), m); gfx.plano2d(); gfx.terminar(false); tomas.push(gfx.leer());
  }
  const c = document.createElement('canvas'); c.width = c.height = lado; const g = c.getContext('2d'), im = g.createImageData(lado, lado);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) { const i = ((239 - y) * 320 + x + 40) * 4, j = (y * lado + x) * 4, n = tomas[0], b = tomas[1], a = Math.max(0, Math.min(1, 1 - (b[i] - n[i] + b[i + 1] - n[i + 1] + b[i + 2] - n[i + 2]) / 765)); for (let k = 0; k < 3; k++) im.data[j + k] = a > 0.05 ? Math.min(255, n[i + k] / a) : 0; im.data[j + 3] = a > 0.05 ? a * 255 : 0; }
  g.putImageData(im, 0, 0); await guardar('icono_crudo.png', await new Promise(r => c.toBlob(r, 'image/png')));
}

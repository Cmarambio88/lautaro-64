/* ==================== Bucle principal: 60 pasos lógicos por segundo; el dibujo va aparte ==================== */
const STEP = 1000 / 60;
let ultimo = 0, pendiente = 0;
const medidor = { cuadros: 0, ms: 0, peor: 0, tris: 0 };
function avanzarPaso() {
  adelantarModelos(); const antes = game.player, ctl = control.paso(); if (pasoPresentar()) { game.frame++; pasoVista(); camara.paso(escena, null); return; } update(); if (game.state !== 'PLAYING') { input.vec = null; input.mira = null; }
  const nueva = sincronizarEscena(); if (nueva || antes !== game.player) { if (antes !== game.player) { soltarObjetivo(); vidaVista = -1; limpiarVista(); presenta = null; if (game.arena && arenaActual !== ARENA && game.player) game.player.dir = game.player.face = RIGHT; } if (antes !== game.player && claveEscena !== 'portada' && game.player) { camara.plano = ''; } }
  pasoVista(); camara.paso(escena, ctl); sonarAvisos();
}
function dibujar(dt) {
  const t0 = performance.now(); gfx.trisAntes = gfx.tris; dibujarMundo(dt); dibujarInterfaz(); gfx.terminar(opciones.imagen === 'Televisor'); actualizarTactil();
  const ms = performance.now() - t0; medidor.cuadros++; medidor.ms += ms; medidor.peor = Math.max(medidor.peor, ms); medidor.tris = Math.max(medidor.tris, gfx.tris);
}
function bucle(ahora) {
  if (!control.activo) { requestAnimationFrame(bucle); ultimo = ahora; return; }
  medirFluidez(ahora - ultimo); const dt = Math.min(ahora - ultimo, 100); pendiente = Math.min(pendiente + dt, 100); ultimo = ahora; let n = 0;
  while (pendiente >= STEP - 0.5) { avanzarPaso(); pendiente -= STEP; n++; }
  if (n) dibujar(n * STEP / 1000); requestAnimationFrame(bucle);
}
/* Si el equipo no llega a 45 cuadros por segundo durante dos segundos, amplía la imagen a menos puntos. El dibujo interno sigue en 320x240 */
const fluidez = { nivel: 0, n: 0, t: 0 };
function medirFluidez(dt) {
  if (document.hidden || dt >= 100) { fluidez.n = fluidez.t = 0; return; } fluidez.t += dt; if (++fluidez.n < 90) return; const media = fluidez.t / fluidez.n; fluidez.n = fluidez.t = 0; medidor.media = media;
  if (media > 22 && fluidez.nivel < 2 && game.state === 'PLAYING') { fluidez.nivel++; ajustarLienzo(gfx.lienzo); }
}
function ajustarLienzo(c) { const e = Math.min(devicePixelRatio || 1, 2) * [1, 0.7, 0.5][fluidez.nivel], w = Math.round(innerWidth * e), h = Math.round(innerHeight * e); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
function sinSoporte(detalle) { document.getElementById('aviso').hidden = false; document.getElementById('detalle').textContent = detalle; document.getElementById('tactil').hidden = true; }
(function iniciar() {
  const lienzo = document.getElementById('juego'), t0 = performance.now(); let listo = false;
  try { listo = gfx.iniciar(lienzo); } catch (e) { sinSoporte(String(e.message || e)); return; }
  if (!listo) { sinSoporte('El navegador no entregó WebGL2.'); return; }
  crearTexturas(); ajustarLienzo(lienzo); addEventListener('resize', () => ajustarLienzo(lienzo)); conectarControles(lienzo);
  /* Si el sistema retira el contexto gráfico, se rearma todo sin perder la partida */
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); control.activo = false; });
  lienzo.addEventListener('webglcontextrestored', () => { gfx.iniciar(lienzo); for (const k of Object.keys(modelos)) delete modelos[k]; escena = null; claveEscena = ''; mapaDe = ''; control.activo = true; });
  sincronizarEscena(); camara.paso(escena, null); medidor.carga = performance.now() - t0; document.getElementById('carga').remove(); requestAnimationFrame(t => { ultimo = t; bucle(t); });
})();

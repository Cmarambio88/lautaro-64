/* Juega las 20 etapas en 5 dificultades con el robot original y el mismo azar, y anota una huella de cada paso.
   Se carga igual en el juego original (/original?js=robot,comparar) y en este (/prueba?js=robot,comparar) */
(() => {
  if (typeof muestra !== 'undefined') { muestra.etapas = 21; /* 21: que la última etapa termine como en el original, sin la pantalla de fin de muestra */ control.activo = false; }
  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let h = 0, pasos = 0; const mezclaN = n => { h = Math.imul(h ^ (n | 0), 16777619) >>> 0; }, original = update;
  update = function () { original(); pasos++; const p = game.player; mezclaN(game.state.length * 7 + game.task); if (p) { mezclaN(p.x * 1000); mezclaN(p.y * 1000); mezclaN(p.hp); } for (const a of game.actors) { mezclaN(a.x * 1000); mezclaN(a.y * 1000); mezclaN(a.hp * 31 + a.dir); } for (const s of game.shots) { mezclaN(s.x * 1000); mezclaN(s.y * 1000); } mezclaN(game.items.length); };
  const real = Math.random, res = [], cual = typeof muestra !== 'undefined' ? '64' : 'original'; const [parte, partes] = (location.hash.slice(1) || '0/1').split('/').map(Number); let n = parte; /* #0/2 y #1/2 reparten las partidas entre dos pestañas */
  const canal = new MessageChannel(); canal.port1.onmessage = () => sigue();
  const sigue = () => {
    if (n >= 100) { Math.random = real; fetch('/guardar/comparar_' + cual + '_' + parte + '.json', { method: 'POST', body: JSON.stringify(res) }); document.title = 'LISTO ' + cual; return; }
    const ch = Math.floor(n / 5), d = n % 5, semilla = 1001 + n; n += partes; h = 2166136261; pasos = 0; game.frame = 0; game.dialog = null; Object.assign(save, { rival: 'orompello', started: true }); delete save.done; Math.random = azar(semilla); let r; try { r = Robot.jugar(ch, d); } catch (e) { r = { error: String(e.stack || e) }; } Math.random = real; res.push({ ch: ch + 1, d, huella: h, pasos, r }); document.title = cual + ' ' + n; canal.port2.postMessage(0); /* un temporizador se frena cuando la pestaña está oculta */
  };
  setTimeout(sigue, 300);
})();

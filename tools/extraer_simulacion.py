"""Saca la lógica del juego original y la deja en fuente/20_simulacion.js.

No se copia a mano: se toman secciones completas del index.html original y se
aplican SOLO los reemplazos de PARCHES. Cada texto buscado debe aparecer una
única vez; si el original cambia, el programa se detiene. Todo parche está
explicado en CAMBIOS.md. El original se abre solo para lectura.
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ORIGINAL = RAIZ.parent / 'lautaro-joven-libertador' / 'index.html'
DESTINO = RAIZ / 'fuente' / '20_simulacion.js'


def seccion(txt, desde, hasta):
    a = txt.index(desde)
    return txt[a:txt.index(hasta, a)]


# (nombre, texto original, texto nuevo)
PARCHES = [
    ('guardado propio', "const SAVE_KEY = 'lautaro-joven-libertador';", "const SAVE_KEY = 'lautaro-64';"),
    ('la arena no guarda', "function store() { try", "function store() { if (game.arena) return; try"),
    ('etapa o arena', "const chapter = () => STORY[game.chapter];",
     "const etapa = ch => game.arena ? arenaActual : STORY[ch];\nconst chapter = () => etapa(game.chapter);"),
    ('etapa o arena al cargar', "  const c = STORY[ch];\n  if (ch !== game.chapter || task === 0) game.joined = [];",
     "  const c = etapa(ch);\n  if (ch !== game.chapter || task === 0) game.joined = game.arena ? [...arenaActual.equipo] : [];"),
    ('caja orientada', "function frontBox(e, length, width) {\n",
     "function frontBox(e, length, width) {\n  if (e.ang !== undefined && e.ang !== null) return cajaOrientada(e, length, width);\n"),
    ('golpe con caja orientada', "o.hp > 0 && overlap(area, box(o))) o.hurt(aided(this, o, this.power)",
     "o.hp > 0 && alcanza(area, box(o))) o.hurt(aided(this, o, this.power)"),
    ('hablar con caja orientada', "const reachable = t => overlap(frontBox(game.player, 10, 14), box(t));",
     "const reachable = t => alcanza(frontBox(game.player, 10, 14), box(t));"),
    ('mirar al objetivo fijado', "    if (!this.body()) return;\n    if (hit('ok') && interact()) return;",
     "    if (!this.body()) return;\n    if (input.mira !== null) orientar(this, input.mira);\n    if (hit('ok') && interact()) return;"),
    ('movimiento en cualquier ángulo',
     "    if (!input.held.length) return;\n    this.dir = MOVE[input.held[input.held.length - 1]];\n    if (DX[this.dir] && !game.scroll) this.face = this.dir;\n    this.moving = slide(this, this.dir, this.mount ? 1.8 : cur('camo') ? 0.75 : tileAt(this.x + 8, this.y + 8) === 'm' ? 0.9 : 1.2);",
     "    if (!input.held.length && !input.vec) return;\n    const libre = !input.held.length && !game.scroll, tope = this.mount ? 1.8 : cur('camo') ? 0.75 : tileAt(this.x + 8, this.y + 8) === 'm' ? 0.9 : 1.2;\n    if (libre) { if (input.mira === null) orientar(this, Math.atan2(input.vec.y, input.vec.x)); }\n    else { this.ang = null; this.dir = input.held.length ? MOVE[input.held[input.held.length - 1]] : dirDe(input.vec.x, input.vec.y); }\n    if (DX[this.dir] && !game.scroll) this.face = this.dir;\n    this.moving = libre ? deslizar(this, input.vec, tope) : slide(this, this.dir, tope);"),
    ('sin dibujo 2D del mapa', seccion.__name__, None),  # se resuelve abajo: cuerpo de repaint()
    ('fin de la muestra', "      if (game.chapter < STORY.length - 1) openChapter(game.chapter + 1);",
     "      if (game.arena || game.chapter + 1 >= muestra.etapas) { game.state = 'MUESTRA'; game.frame = 0; }\n      else if (game.chapter < STORY.length - 1) openChapter(game.chapter + 1);"),
    ('entrada libre', "const input = { held: [], pressed: new Set() };",
     "/* held: cruceta de 4 direcciones del original (la usa el robot). vec y mira: movimiento libre y ángulo del objetivo fijado */\nconst input = { held: [], pressed: new Set(), vec: null, mira: null };"),
    ('menú de portada', "const MENU = () => save.started ? ['Continuar', 'Nueva partida', 'Etapas'] : ['Nueva partida', 'Etapas'];",
     "const MENU = () => [...(save.started ? ['Continuar'] : []), 'Nueva partida', 'Etapas', 'Arenas de prueba', 'Personajes', 'Opciones'];"),
    ('entradas nuevas de portada', "    if (pick === 'Etapas' && save.started) openSelect();",
     "    if (pick === 'Opciones') abrirOpciones();\n    else if (pick === 'Arenas de prueba') { game.state = 'ARENAS'; sfx.ok(); }\n    else if (pick === 'Personajes') abrirGaleria();\n    else if (pick === 'Etapas' && save.started) openSelect();"),
    ('etapas de la muestra', "  else if (hit('ok') || hit('attack')) { sfx.item(); transition(() => openChapter(game.cursor)); }",
     "  else if (hit('ok') || hit('attack')) { if (game.cursor >= muestra.etapas) { sfx.bad(); return; } sfx.item(); transition(() => { cerrarArena(); openChapter(game.cursor); }); }"),
    ('opciones en la pausa', "const PAUSE = ['Diario', 'Grupo', 'Bolsa', 'Nivel', 'Sonido', 'Etapas', 'Portada'];",
     "const PAUSE = ['Diario', 'Grupo', 'Bolsa', 'Nivel', 'Opciones', 'Sonido', 'Etapas', 'Portada'];"),
    ('abrir opciones en la pausa', "  else if (pick === 'Sonido') toggleSound();", "  else if (pick === 'Opciones') abrirOpciones();\n  else if (pick === 'Sonido') toggleSound();"),
    ('salir de la arena', "  else transition(() => { game.state = 'TITLE'; game.menu = 0; game.pause = null; });",
     "  else transition(() => { cerrarArena(); game.state = 'TITLE'; game.menu = 0; game.pause = null; });"),
    ('pantallas nuevas', "  else if (game.state === 'MENU') updatePause();",
     "  else if (game.state === 'MENU') updatePause();\n  else if (game.state === 'OPCIONES') updateOpciones();\n  else if (game.state === 'MUESTRA') updateMuestra();\n  else if (game.state === 'ARENAS') updateArenas();\n  else if (game.state === 'GALERIA') updateGaleria();"),
    ('música en pantallas nuevas', "CARD: '', VICTORY: 'sad', GAMEOVER: '' }", "CARD: '', VICTORY: 'sad', GAMEOVER: '', OPCIONES: audio.zone, MUESTRA: 'title', ARENAS: 'title', GALERIA: 'title' }"),
]


def construir():
    t = ORIGINAL.read_text(encoding='utf-8').replace('\r\n', '\n')
    partes = [
        "/* GENERADO por tools/extraer_simulacion.py desde el juego original 1.2.0. No editar a mano: ver CAMBIOS.md */\n",
        "const W = 240, H = 160, HUD = 18, T = 16, COLS = 15, ROWS = 9, PLAY_H = H - HUD;\n",
        seccion(t, "const DOWN = 0, UP = 1", "const INK"),
        seccion(t, "function seeded(seed)", "\n/* ==================== Sprites"),
        seccion(t, "const hash = (x, y, s = 0)", "/* Copa o piedra"),
        seccion(t, "/* ==================== Audio", "/* ==================== Dibujo del mundo") ,
        seccion(t, "const WHO = {", "function drawDialog()"),
    ]
    s = '\n'.join(partes)
    # Fuera de la entrada: lo que toca el DOM (teclado, cruceta) lo reemplaza 60_control.js
    corte = seccion(s, "function press(code) {", "const hit = name")
    s = s.replace(corte, '')
    corte = seccion(s, "addEventListener('keydown'", "/* ==================== Lógica de pantallas")
    s = s.replace(corte, '')
    hechos = []
    for nombre, viejo, nuevo in PARCHES:
        if nuevo is None:
            viejo = seccion(s, "  const wet = game.map.some", "  game.bushes = []; game.map.forEach")
            nuevo = "  game.mapaVersion = (game.mapaVersion || 0) + 1;\n"
        if s.count(viejo) != 1:
            raise SystemExit(f'Parche "{nombre}": aparece {s.count(viejo)} veces')
        s = s.replace(viejo, nuevo)
        hechos.append(nombre)
    return s, hechos


if __name__ == '__main__':
    s, hechos = construir()
    DESTINO.write_text(s, encoding='utf-8', newline='\n')
    print(f'{DESTINO.name}: {len(s)} letras, {len(hechos)} parches')

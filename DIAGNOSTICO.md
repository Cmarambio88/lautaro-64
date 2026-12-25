# Diagnóstico de la fase 1

Fuente revisada completa: `index.html` 1.2.0 (2.919 líneas) y `tests/robot.js` (174 líneas).

## Qué se reutiliza

| Parte del original | Líneas aprox. | Destino en la versión 64 |
|---|---|---|
| Reglas: armas, 5 dificultades, compañeros, enemigos | 940-983 | Igual |
| Física, rutas, combate, proyectiles | 1048-1401 | Igual, más movimiento y golpe en cualquier ángulo |
| Mapas, carga de etapas, 9 tipos de tarea | 1403-1654 | Igual |
| Diálogos e interacción | 1656-1743 | Igual |
| Historia: 20 capítulos | 1801-2382 | Igual, sin tocar una letra |
| Pantallas y menús (lógica) | 2421-2501 | Igual, más Opciones, Arena y fin de muestra |
| Audio sintetizado | 859-938 | Igual por ahora; la música nueva es de la fase 4 |
| Sprites, tiles y todo el dibujo 2D | 69-856 y 2503-2903 | Se descarta. Lo reemplaza el motor 3D |

La lógica no se copió a mano: `tools/extraer_simulacion.py` la saca del original y aplica solo parches exactos. Si un parche no calza una única vez, se detiene. Los cambios están en `CAMBIOS.md`.

## Riesgos

1. **Los enemigos siguen moviéndose en 4 direcciones.** Es la regla original y sostiene la dificultad. En 3D se disimula girando el cuerpo con suavidad, pero sus golpes y guardias siguen siendo en cruz. Por eso el área del golpe se marca en el suelo.
2. **Jugar en cualquier ángulo puede facilitar o dificultar el combate**, aunque la velocidad, el alcance y el daño sean los mismos. Hay que medirlo con el robot y jugando.
3. **Los mapas son chicos** (una casilla equivale a unos 1,2 m) y están rodeados de árboles pegados. La cámara necesita salir del borde: los árboles que tapan se vuelven translúcidos y afuera queda una franja libre.
4. **6.000 triángulos por cuadro es poco** para etapas con 80 árboles y varios personajes. Hay niveles de detalle por distancia y un tope que el motor controla.
5. **La etapa 19 (cruce del Maule) avanza de costado con cámara fija.** Necesitará una cámara propia en la fase 3.
6. **La etapa 6 (ritmo del tronco) no usa el mapa.** Necesitará una escena propia en la fase 3.
7. **El rendimiento en un teléfono no se puede medir en este equipo.** Hace falta probarlo en uno real.
8. **Trewa no aparece en la etapa 1 de la historia**: se une en la etapa 13. Ver `CAMBIOS.md` para la solución adoptada.

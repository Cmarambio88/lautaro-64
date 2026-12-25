# Cambios respecto del juego original

La lógica sale de `lautaro-joven-libertador/index.html` (1.2.0) mediante `tools/extraer_simulacion.py`, que toma secciones completas y aplica 20 reemplazos con nombre. El original no se modifica.

## Cambios de lógica de juego

1. **Movimiento en cualquier ángulo.** Antes eran cuatro direcciones. La velocidad máxima es la misma (1,2 px por paso; 0,75 en sigilo; 0,9 en maleza; 1,8 a caballo) y se desliza contra los muros. Con la cruceta de cuatro direcciones se usa el camino original intacto.
2. **Ataque y conversación según el ángulo.** La caja del golpe gira con Lautaro. Mide lo mismo y, en los cuatro ángulos rectos, da el mismo resultado que la original.
3. **Fijación de objetivo.** Mientras hay un enemigo fijado, Lautaro lo mira aunque camine en otra dirección. No cambia daño, vida ni velocidad.

## Cambios que no tocan el combate

- El guardado se llama `lautaro-64`: no lee ni pisa las partidas del original.
- Entradas nuevas en los menús: Arenas de prueba, Personajes y Opciones. Las arenas no guardan.
- Las 12 arenas usan enemigos, armas y tareas que ya existen en el original; solo sus mapas y oleadas son nuevos.
- La presentación de cada jefe detiene la simulación unos dos segundos, solo la primera vez, y se puede saltar.
- Desde la fase 3 están las 20 etapas y se desbloquean igual que en el original.
- En la prueba del tronco también se puede marcar el compás con la palanca o el control táctil, no solo con las flechas del teclado.
- Se quitó el dibujo 2D del mapa.

## Decisiones solo visuales

- **Trewa** se une en la etapa 13, igual que antes. Hasta la fase 3 se ve en la portada, como compañero en las arenas y como un perro de la aldea, sin nombre, choque ni efecto en el juego.
- **Valdivia** aparece como figura en la escena nocturna de la etapa 1, donde el original solo lo nombraba en el texto. No participa en la simulación.
- La vista usa su propio azar, para no alterar el de la simulación.
- La gente lejana se dibuja con un modelo más simple, y el follaje que tapa la cámara se vuelve translúcido.
- **Caballos sueltos y fieras vencidas.** Cuando un jinete cae, su caballo huye al galope; los vencidos caen y se desvanecen. Son solo dibujo: no chocan ni reciben golpes.
- **Montar y bajar** se ve como un movimiento de cerca de medio segundo. La simulación cambia de estado al instante, como antes.
- **Pistola de Villagra y arco de Ñancu**: el gesto de apuntar se dibuja antes del disparo que la simulación ya hacía.
- **Presupuesto de triángulos**: Lautaro 609-625, jefes 881-894, personajes 392-450, caballos 450-600, perros y puma 298-299.

## Fase 3: las 20 etapas (solo visual)

- **Mapas.** Cada casilla que bloquea en el original tiene su objeto: casas, muros, empalizadas, portones, barcos, cerros, mar, río, pantano, heno, barriles y pileta. Fuera del mapa hay relieve, bosque, casas lejanas, cordillera o mar que no se pueden recorrer.
- **Hora y lugar.** Once ambientes con cielo, luz y niebla propios. Donde el original fija noche, atardecer, amanecer o tormenta, se respeta. En las demás escenas elegí yo la hora: mañana, día, tarde, nublado o invierno. El duelo con Valdivia es un atardecer con ceniza.
- **Muros bajos.** Un muro o empalizada que queda entre la cámara y Lautaro se vuelve translúcido, como ya pasaba con los árboles.
- **Sigilo y camuflaje.** La cámara sube y se aleja cuando hay guardias o Lautaro va cubierto de ramas.
- **Cruce del Maule y prueba del tronco.** Tienen cámara propia y fija.
- **Rayos.** El anillo del suelo marca el mismo radio que daña en la simulación.
- **Final.** Los personajes frente al volcán y la sombra de Lautaro a caballo, con el texto "Basado en la obra de Fernando Alegría".
- **Detalle variable.** En las batallas más llenas, personajes, caballos, cañones y suelo lejanos usan versiones más simples para no pasar de 6.000 triángulos. Quedan a la vista a lo sumo tres caballos huyendo a la vez.
- **Arena Cañones (más fácil).** En la versión de la fase 2 el robot moría unas 10 veces por partida en dificultad 2. Ahora los tres cañones vienen primero y los dos arcabuceros después. Es una arena de prueba nueva: la historia no cambia.

## Fase 4: sonido, menús, rendimiento y APK (sin cambios en la lógica)

- **Música.** Diez temas nuevos, uno por zona más el final, que retoma el de la portada en modo mayor. Se tocan con instrumentos calculados por código: flauta, cuerno, cuerda pulsada, cuerdas, bajo, campana y percusión. No hay archivos de audio. Los timbres se inspiran en flautas, cuernos y vihuelas; no reproducen música ceremonial ni melodías tradicionales mapuche.
- **Efectos.** Todos se rehicieron. El paso suena distinto en pasto, tierra, piedra y nieve. Hay viento, agua, lluvia, pájaros y grillos según el lugar.
- **Prueba del tronco.** Un tambor marca cada flecha en su compás.
- **Azar.** El sonido usa su propio azar y no altera el de la simulación.
- **Menús.** Volumen de música y de efectos, pantalla completa, lista de controles, y opciones que se eligen tocando o con el mouse.
- **Rendimiento.** Los modelos se preparan durante la tarjeta de etapa y los textos. Si el equipo baja de 45 cuadros por segundo, la imagen se amplía a menos puntos; el dibujo interno sigue en 320x240.
- **APK.** Paquete `cl.lautaro.libertador64`, siempre apaisado, sin permisos.

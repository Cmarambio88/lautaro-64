# Lautaro 64

**Computador:** abre `index.html` con doble clic (Edge, Chrome o Firefox). No necesita instalación ni conexión.

**Android 7 o posterior:** instala `descargas/Lautaro-64.apk`. No pide permisos ni usa internet, y puede convivir con el juego original.

| Acción | Teclado y mouse | Mando |
|---|---|---|
| Moverse | WASD o flechas | Palanca izquierda |
| Girar la cámara | Mouse | Palanca derecha |
| Fijar enemigo o centrar la cámara | Shift o botón derecho | LB o LT |
| Atacar | Z o botón izquierdo | X |
| Hablar, actuar, avanzar el texto | X o Enter | A |
| Cuerno | C | Y |
| Menú | M o Esc | Start |

En pantalla táctil aparecen los controles sobre el juego, y los menús se manejan tocando cada opción. En Opciones están el volumen de música y efectos, la imagen, la cámara y la lista de controles.

El juego trae las 20 etapas y el final. En el menú de la portada también están:

- **Arenas de prueba**: 12 combates y pruebas con todos los enemigos, armas, compañeros, caballos y jefes.
- **Personajes**: los 40 modelos con sus animaciones. Izquierda y derecha cambian de personaje; arriba y abajo, de animación.

Para montar o bajar del caballo, acércate y usa el botón de hablar.

## Para desarrollar

- `python tools/construir.py` une `fuente/` en `index.html`.
- `python tools/servidor.py 8964` y abrir `http://127.0.0.1:8964/prueba?js=ayuda,robot,pruebas`; en la consola, `Pruebas.todo()`. Para ir más rápido, `/prueba?js=ayuda,robot,pruebas,correr#0/7` a `#6/7` en siete pestañas; `#0/4/11,19/1,4` corre solo las etapas 12 y 20 en las dificultades 1 y 4 (ambas se cuentan desde 0).
- Comparación con el original: abrir `/original?js=robot,comparar` y `/prueba?js=robot,comparar` (con `#0/2` y `#1/2` se reparte entre dos pestañas). Los resultados quedan en `salidas/`.
- `python tools/construir_apk.py` arma y firma `descargas/Lautaro-64.apk` sin SDK ni Java; `python tools/verificar_apk.py` lo revisa. La clave se lee en la carpeta del juego original y nunca se copia aquí.
- Sonido: `/prueba?js=ayuda,robot,sonido`; en la consola, `Sonido.partituras()`, `Sonido.afinacion()`, `await Sonido.temas(true)` (deja los temas en WAV en `salidas/son/`) y `await Sonido.efectos()`.

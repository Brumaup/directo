# ඕ Directo — Lista de cambios

Cada cambio, en palabras simples: **qué pasaba, qué se hizo y qué no hay que volver a tocar.**
El número entre corchetes, por ejemplo **[012]**, es la copia de seguridad: con `Versiones.bat` se puede volver a ella.

Estado:
- ✅ **publicado**: tu crew ya lo tiene.
- 🟡 **solo en tu PC**: falta publicarlo.

---

## Pendiente de publicar (irá en la beta 2) 🟡

### 10-12 · Ventana «Enlaces OBS» más clara  [023]
- **Pedido:** había 6 enlaces mezclados y era fácil poner el del panel como fuente (pasó: el panel salió encima de la cámara).
- **Se hizo:** tres apartados: **📺 Fuentes que ve el público** (Chat, Destacado, Alertas, Encuesta, cada una con su tamaño), **🎵 Solo sonido** (Música) y, abajo y en gris, **🎛 Solo para ti · NO es una fuente** (el panel, con dónde ponerlo en OBS). Etiqueta 🔊 en las que necesitan «Controlar audio mediante OBS».
- **No tocar:** los id u-chat, u-feat, u-ale, u-enc, u-mus, u-pan (los rellena el código).

### 10-12 · Alertas automáticas con voz  [022]
- **Pedido:** que los Super Chats, miembros y regalos salgan solos en grande en OBS y una voz los lea, sin tener que pulsar nada.
- **Se hizo:**
  - Casilla **⚡ Automático** en «Super Chats y eventos» del panel. Al marcarla pide confirmación y muestra un **aviso naranja**: sale y se lee TODO, sin revisar ni filtrar.
  - **Cola:** salen de uno en uno, sin pisarse. **⏭ Saltar** corta el que suena; **Vaciar cola** quita los que esperan.
  - **Fuente nueva de OBS:** `http://localhost:3000/alertas.html` (1920 × 1080). Es la página del destacado en modo alertas: arriba y centrada, con «ding» y voz, y usa el diseño de 🎨 Opciones.
  - **Voz:** las de Windows (Pablo, Laura, Helena), gratis y sin internet. La genera `tools/voz.ps1` en unos 0,2 s.
  - **⚙ Ajustes:** qué tipos salen, voz sí/no y cuál, «ding», volumen, segundos en pantalla, importe mínimo para leer un Super Chat y máximo de letras que se leen.
  - **Stream Deck:** `/boton/saltar-alerta` y `/boton/alertas` (activa/desactiva; también `/on` y `/off`).
  - De paso: la comprobación ahora revisa que el código de cada página no tenga errores de escritura (27 comprobaciones).
- **Probado (copia aparte):** con «Automático» apagado no sale nada; Super Chat, miembro y regalo salieron en orden con su voz; el audio se reproduce; Saltar, Vaciar y los botones del Stream Deck funcionan.
- **Pendiente de ver en OBS real:** que la voz se oiga marcando «Controlar audio mediante OBS» en la fuente.
- **No tocar:** `alertas.js` (cola y voz), `tools/voz.ps1`, el modo `ALERTAS` de `destacado.html` y la carpeta `voz-tmp` (temporal, no se publica ni se copia).

### 10-12 · Cada diseño con su propia encuesta  [021]
- **Se hizo:** la encuesta de OBS cambia con el diseño elegido en 🎨 Opciones:
  - **Clásico:** sobria; el ganador en dorado.
  - **Neón:** barras en bloque con borde negro; el ganador con ★, sombra dura y porcentaje en lima.
  - **Tropical:** barras redondas de colores; el ganador brilla y lleva 🌴.
  - **Bauhaus:** barras planas roja, azul y amarilla; el ganador con un cuadrado rojo.
  - **Cómic:** barras con borde grueso y trama de puntos; el ganador se lleva un «¡GANA!».
  - Para revisarlo sin directo: `encuesta.html?demo=1` (en curso) y `?demo=2` (resultado).
- **Probado:** los 5 diseños, en curso y con resultado.
- **No tocar:** el bloque `/* ---------- encuesta ---------- */` de cada `public/disenos/*.css`, y `.d-clasico .final` en `encuesta.html`.

### 10-12 · Encuestas de YouTube en el panel y en OBS  [020]
- **Se hizo:**
  - Cuando hay una **encuesta en el chat de YouTube**, la app la lee: pregunta, opciones, **porcentaje en vivo** y número de votos.
  - **Panel:** recuadro «📊 Encuesta» con barras y un botón **Ocultar de OBS / Mostrar en OBS**.
  - **OBS:** nueva fuente `encuesta.html` (está en 🔗 Enlaces OBS). Sale **sola** arriba a la derecha y usa el **mismo diseño** que el destacado. Al terminar la encuesta enseña **«📊 RESULTADO»** con 🏆 en la opción ganadora durante 30 s y se va.
  - **Probar → 📊 Encuesta (20 s)**: encuesta de prueba para ver cómo queda sin estar en directo.
- **Probado:**
  - Con una encuesta real (Q+ Network, 486 votos, 40 % / 60 %, con los votos subiendo en vivo).
  - Con la de prueba: inicio, votos y resultado final, en los diseños Clásico, Neón, Cómic y Bauhaus.
  - Botón ocultar: probado.
- **Ojo:** el aviso de YouTube «encuesta quitada» aún no se ha visto en un directo real. Por si no llega, si YouTube deja de mandar votos durante 90 s, la encuesta se da por terminada.
- **No tocar:** `encuestaNueva`, `encuestaVotos`, `encuestaQuitada` y `leerEncuesta` en `youtube.js`, y `onPoll` / `onPollEnd` en `server.js`.

### 10-12 · Nombres larguísimos y monto que se partía  [019]
- **Pasaba:** con un nombre muy largo y la letra al máximo, el monto del Super Chat se estrujaba en una columna de una letra por línea, y un nombre de 100 letras ocupaba 4 líneas en el destacado y 6 en el chat.
- **Se hizo:**
  - En el destacado, el nombre ocupa **como mucho 2 líneas** y termina en «…».
  - En el chat, el nombre se corta a **30 caracteres** con «…».
  - El **monto nunca se parte** ni se encoge.
- **Probado:** 5 diseños × letra normal y máxima × nombres de 3, 50 y 100 letras, con y sin espacios y con emojis. En ningún caso se sale nada de la tarjeta ni de la pantalla.
- **No tocar:** `.who .n` (line-clamp) y `.chip{flex:none;white-space:nowrap}` en `destacado.html`, y `corto()` en `chat.html`.

### 10-12 · Botón «🎨 Opciones» y 5 diseños para OBS  [018]
- **Se hizo:**
  - En la barra de arriba del panel, **🎨 Opciones**, con vista previa en vivo:
    - **Mensaje destacado:** diseño, tamaño de **nombre y monto** (de serie **120 %**, como pediste) y tamaño del texto.
    - **Chat flotante:** diseño y tamaño.
  - Los cambios se ven **al momento en OBS**, sin tocar enlaces ni recargar. Se guardan en `config.json`.
  - **Diseños:** 1 Clásico (el de siempre), 2 Neón, 3 Tropical, 4 Bauhaus y 5 Cómic. Del 2 al 5 son tus ejemplos simplificados, solo CSS para no cargar el PC.
  - **Cada diseño es un archivo** en `public/disenos/`. Para añadir uno basta con dejar ahí su `.css` (instrucciones en `public/disenos/LEEME.md`). Es la base para que en el futuro la gente mande el suyo.
- **No tocar:**
  - las clases `.nm`, `.tag`, `.c0`…`.c4` y las variables `--dn`, `--dt` de `chat.html` y `destacado.html`: los diseños dependen de ellas;
  - `estilo()` y `disenos()` en `server.js`.

### 10-12 · Una escena de OBS no mostraba el destacado y otra sí  [016]
- **Pasaba:** el mensaje destacado salía en una escena (reacciones) y en otra (cámara) no.
- **Causa:** cada escena tiene su propia fuente de navegador. Si OBS carga una de ellas mientras la app está cerrada (hoy estuvo cerrada unos minutos), esa fuente se queda en blanco hasta que se recarga. Las que ya estaban abiertas se reconectan solas: probado con la app cerrada 8 s y 40 s.
- **Se hizo:**
  - **Arriba en el panel sale «OBS: Chat N · Destacado N · Música N»**: cuántas fuentes están conectadas. En rojo si de un tipo no hay ninguna.
  - Al reconectarse, el destacado se pone al día solo: muestra lo destacado o quita lo que ya no lo está.
- **Para que cuente las fuentes** hay que recargarlas en OBS una vez.
- **No tocar:** el `?que=` de `/events` en chat, destacado y música.

### 10-12 · Documentación ordenada y registro con límite  [014]
- **Se hizo:**
  - `CAMBIOS.md`: esta lista.
  - `REPARAR.md`: qué hacer si algo falla, sin programar.
  - Notas técnicas reorganizadas: pasos de cada cambio, qué es seguro tocar y qué es delicado.
- **Registro limitado:** `registro-eventos.jsonl` crecía en cada directo (ya iba por 1,7 MB). Ahora, al pasar de ~5 MB, se guarda como `.old` y empieza de nuevo.
- **Se aplica** la próxima vez que abras la app.

### 10-12 · Destacar Super Chats antiguos  [012]
- **Pasaba:** al pulsar *Destacar* en un Super Chat de hace rato salía «Mensaje no encontrado».
- **Se hizo:** al destacar, la app busca también en la lista guardada de Super Chats, no solo en el chat reciente.
- **No tocar:** `buscarMensaje()` en `server.js`.

### 10-12 · La app se cerró sola en pleno directo  [011]
- **Pasaba:** el chat se detuvo sin ningún error.
- **Causa:** Claude había reiniciado la app desde su propia consola y Windows la cerró junto con esa consola. No fue un fallo de la app.
- **Se hizo:** Claude ya solo la arranca como lo haría el icono. Además, la app tiene una **caja negra**: si algo falla por dentro, lo apunta en `registro-errores.txt` y sigue funcionando.
- **No tocar:** el bloque «caja negra» al principio de `server.js`.

### 10-12 · Panel más ligero con chat muy rápido  [010]
- **Pasaba:** con mucho chat (15 mensajes por segundo), el panel estaba ocupado el 39 % del tiempo.
- **Se hizo:** el panel pinta los mensajes en tandas, cada décima de segundo. Ahora está ocupado el **0 %**.
- **No tocar:** `pintarTanda()` en `panel.html`.

### 10-12 · Los Super Chats desaparecían a los ~10 minutos  [008]
- **Pasaba:** los Super Chats, miembros y regalos se borraban de la columna pasado un rato.
- **Causa:** la app guardaba solo los últimos 400 mensajes, todos mezclados. Con un chat rápido son unos 10 minutos.
- **Se hizo:** los Super Chats, miembros y regalos van en una **lista aparte** (`importantes.json`). Aguantan reconectar y reiniciar, y se vacían al conectarte a otro directo.
- **No tocar:** no volver a meterlos en listas que se recortan.

---

## Beta 1 — 0.1.0-beta.1 (09-12) ✅ publicado

- **Publicada en GitHub:** https://github.com/Brumaup/directo
- **Instalador para tu crew:** zip con Node dentro + `Instalar.bat`, que crea el icono ඕ.
- **Aviso de actualización:** sale una franja «⬆ Nueva versión» con un botón. Antes de actualizar guarda una copia, y la música y los perfiles no se tocan.
- **Chat más rápido:** el retraso bajó de 3,6 s a 2,2 s.
- **Chat de OBS sin perder mensajes:** antes tiraba los que sobraban cuando llegaban más de 6 juntos.
- **Regalos con Jewels** (⭐) reconocidos.
- **Destacar:** un clic lo saca en pantalla y otro clic lo quita.
- **Música:**
  - 20 espacios o más, con volumen por espacio;
  - perfiles;
  - carpeta detectada sola;
  - zona fija al lado del chat.
- **Panel:**
  - letra más grande (A−/A+);
  - Enlaces, Probar y Diagnóstico en ventanitas.
- **Botones para Stream Deck** (`/boton/...`).
- **Herramientas de reparación:**
  - aviso de salud;
  - Diagnóstico;
  - pruebas;
  - copias con `Versiones.bat`.

---

## Cómo se añade una entrada (para Claude)
Cada vez que se cambie algo, en este orden:
1. Guardar una versión antes.
2. Hacer el cambio.
3. Probar.
4. Guardar una versión después.
5. **Añadir aquí arriba** una entrada con el número de versión: qué pasaba, qué se hizo y qué no tocar.
6. Al publicar, mover las entradas de «Pendiente» a una sección nueva con el número de la beta y la marca ✅.

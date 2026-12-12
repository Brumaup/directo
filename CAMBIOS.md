# ඕ Directo — Lista de cambios

Cada cambio, en palabras simples: **qué pasaba, qué se hizo y qué no hay que volver a tocar.**
El número entre corchetes, por ejemplo **[012]**, es la copia de seguridad: con `Versiones.bat` se puede volver a ella.

Estado:
- ✅ **publicado**: tu crew ya lo tiene.
- 🟡 **solo en tu PC**: falta publicarlo.

---

## Pendiente de publicar (irá en la 0.1.3) 🟡
- (nada todavía)

## 0.1.2 (12-12) ✅ publicado

### 12-12 · 3 diseños nuevos: Cartel, Psicodelia y Vintage  [042]
- **Pedido:** más diseños a partir de 3 ejemplos del usuario, simplificados para que no pesen.
- **Se hizo** (`public/disenos/6-cartel.css`, `7-psicodelia.css`, `8-vintage.css`; solo CSS, sin imágenes):
  - **6 · Cartel:** cartel retro de cine. Papel crema, rojo y azul marino, rayos de fondo, cinta roja inclinada y un sello rojo con **ඕ** (en lugar del logo de productora del ejemplo, que es una marca real). Chat en azul noche con nombres de colores.
  - **7 · Psicodelia:** marco de rayas rosa, morado y lima alrededor de un centro oscuro, etiqueta lima, ★ antes del nombre, estallido ✸ y destellos ✦.
  - **8 · Vintage:** tarjeta grabada. Papel crema, doble marco azul marino, adornos ❦, cinta roja con muesca y letra con serifa (Georgia).
  - Cada uno con su encuesta, su tarjeta de donación (foto y estrellitas propias) y su chat.
- **Probado (copia aparte):** 18 casos (3 diseños × Super Chat, miembro, mensaje, aniversario, y nombre de 100 letras con letra y foto al máximo). Siempre dentro de la pantalla, nombre en 2 líneas como mucho, monto sin partir. Revisados a ojo el destacado, el chat y la encuesta. 27/27 y 12/12.

### 12-12 · Columna derecha más despejada  [041]
- **Pedido:** que la encuesta no estorbe todo el rato y que el cuadro amarillo de Automático ocupe menos, para que la bandeja de Super Chats tenga sitio.
- **Se hizo:**
  - **Encuesta en el panel:** una sola línea («📊 pregunta · va ganando X 46 %») con ▾ para ver las barras y 🙈 para ocultarla de OBS. Solo aparece mientras hay una encuesta y **se quita sola 30 s después de terminar** (como en OBS). Se quitó el título aparte «📊 Encuesta».
  - **Automático:** el aviso largo amarillo sale **8 segundos** al activarlo y luego queda una barra fina: estado · ⏭ · ⚙. El aviso completo sigue al pasar el ratón por la barra.
- **Probado (copia aparte):** barra de 99 px → 29 px a los 8 s; encuesta 34 px plegada (157 px desplegada) y se quita sola a los 30 s de terminar. 31/31.
- **No tocar:** `pollT` y el plazo de 30 s en `showPoll()`; `.avisa` y `__avisoT` en `#aBox`.

### 12-12 · Limpieza: arrastrar para colocar, «En pantalla ahora» en vivo, y una dirección por fuente  [039]
- **Pedido:** quitar el rayo de Automático y ponerlo a la izquierda; que «En pantalla ahora» se note como algo en vivo; en Opciones, colocar arrastrando con guías en vez de tantos botones; poner la Encuesta en OBS.
- **Se hizo:**
  - **Automático:** sin ⚡, pegado al título, con su atajo ⚙.
  - **En pantalla ahora:** cuando hay algo destacado, la caja se ve como un monitor en directo (marco rojo con brillo) y el título lleva «● EN VIVO» latiendo.
  - **🎨 Opciones → Destacado, Alertas y Encuesta:** la posición se elige **arrastrando el punto ✥ en la vista previa** (o con un clic). Al pasar el ratón salen la rejilla de tercios y la X como guía, y se ajusta solo a uno de los 9 sitios (arriba/centro/abajo × izquierda/centro/derecha). Ya no están los botones «Posición» ni «Desde dónde crece». «Animación de entrada» y «Super Chats, miembros y regalos» pasan a desplegables.
  - **Encuesta en OBS** (escena «camara»), arriba en el centro para no tapar el chat.
  - **Una dirección por fuente** (`chat.localhost`, `destacado.localhost`, `alertas.localhost`, `encuesta.localhost`, `musica.localhost`): ver el fallo de abajo. «🔗 Enlaces OBS» ya las da así, y las 5 fuentes de la escena «camara» están cambiadas.
- **Fallo encontrado al poner la Encuesta:** salía siempre con el diseño Clásico. Causa: OBS abre todas las fuentes en **un solo navegador**, que solo permite **6 conexiones a la vez a la misma dirección**, y cada fuente deja una abierta para recibir mensajes. Con 6 fuentes en `localhost:3000`, lo siguiente que se pide (el archivo del diseño, la voz de una alerta, una canción) **se queda esperando para siempre**. Con una dirección por fuente no se llena nunca.
- **Además:** los diseños se piden con `?v=` para que OBS nunca use una copia vieja.
- **Probado:** arrastrar a arriba-izquierda → top/left; clic en el centro → center/center; la encuesta en OBS ya sale con Cómic; las 5 fuentes se reconectan. Copia aparte: 31/31 y 12/12.
- **Pendiente para ti:** la fuente «Navegador» de la escena «reacciones» sigue en `localhost`. Funciona, pero conviene cambiarla a `http://destacado.localhost:3000/destacado.html`.
- **No tocar:** el mapa (`crearMapa`, `ponerMapa`, `.pmap`) en `panel.html`; `enlace()` en «Enlaces OBS» (una dirección por fuente); el `?v=` de los diseños en chat/destacado/encuesta.

### 12-12 · Automático con voz o sin voz, y qué lee la voz  [036]
- **Pedido:** elegir «automático con voz / sin voz», elegir si la voz lee el nombre, el monto y/o el mensaje, y que los ajustes queden guardados para cuando se active Automático.
- **Se hizo:**
  - Junto a **⚡ Automático**: un atajo **⚙** que abre su configuración, y al pasar el ratón un aviso «configúralo antes». (El interruptor con voz / sin voz que hubo un rato se quitó a petición: la voz se elige en Opciones.) El aviso naranja y la confirmación dicen si va con o sin voz.
  - **🎨 Opciones → 🔔 Super Chats y eventos** (pestaña nueva; **⚙ Ajustes** la abre): qué sale, **qué lee la voz (el nombre / el monto / el mensaje)** con un ejemplo de la frase, voz, «ding», volumen, segundos en pantalla, importe mínimo, máximo de letras y «Probar».
  - Todo se guarda en `config.json` (`alertas`): al activar Automático se usa lo guardado.
  - Frases: con solo el nombre → «Super Chat de Paula Vega»; solo el monto → «Donación de 20 €»; solo el mensaje → el mensaje; nada marcado → no habla (sale igual en pantalla).
- **Probado (copia aparte):** las 8 combinaciones de nombre/monto/mensaje en Super Chat, aniversario, miembro y regalo; alerta real con voz, solo mensaje, nada marcado (sin audio) y sin voz ni «ding»; al apagar Automático los ajustes siguen guardados y la voz se cierra. 31/31 y 12/12.
- **No tocar:** `leer` en `BASE` y `frase()` en `alertas.js`; `.aDer`/`#aCfg2` (atajo ⚙), `#aAviso`, `ejemploLectura()` y la sección `data-oz="eventos"` en `panel.html`.

### 12-12 · Las fuentes de OBS se actualizan solas  [034]
- **Pasaba:** tras actualizar y reiniciar la app, las fuentes de OBS se **reconectaban** (el contador las veía) pero seguían con la **página vieja**: la tarjeta de donación no salía hasta pulsar «Actualizar» en cada fuente.
- **Se hizo:** chat, destacado/alertas y encuesta, al reconectar, comparan su página con la del servidor y **se recargan solas si cambió**; el diseño (.css) se vuelve a pedir en cada reconexión. Música no (recargarla cortaría la canción; casi nunca cambia).
- **Probado (copia aparte):** reinicio sin cambios → no recarga; con la página cambiada → se recarga sola.
- **Ojo:** las fuentes que aún tienen la versión anterior necesitan **una** última vez «Actualizar» a mano (OBS: seleccionar la fuente → botón «Actualizar» bajo la vista previa).
- **No tocar:** `alReconectar()` / `pedirHuella()` en `chat.html`, `destacado.html` y `encuesta.html`.

### 12-12 · Tarjeta de donación con foto grande y estrellitas  [033]
- **Pedido:** que los Super Chats, miembros y regalos no se vean como un mensaje normal: foto de perfil grande, monto grande, estilo distinto, igual en alertas y destacado, y una pequeña animación (estrellitas) que vaya con cada diseño, sin cargar.
- **Se hizo:**
  - **Destacado y alertas:** Super Chat, Super Sticker, miembro nuevo, aniversario, regalo de membresías y regalos de YouTube salen con **foto grande** (150 px de serie, 80–260 en Opciones; se pide a YouTube la foto en 256 px para que no se vea borrosa), **nombre y monto más grandes**, color del nivel (miembros en verde, regalos de YouTube en morado) y un **destello de 12 estrellitas** que sale de la foto una sola vez (~1,5 s) y se borra. Si no hay foto o no carga: círculo con la inicial.
  - Etiqueta de monto también en regalos (🎁 ×10) y aniversarios (★ 12 meses).
  - **Un mensaje normal que destacas tú sigue como antes**, para que se note la diferencia.
  - **Chat flotante:** versión pequeña (foto de 48 px con borde del color del nivel y 6 estrellitas).
  - **Cada diseño con su toque:** Clásico (estrellas doradas, franja y fondo del color), Neón (foto cuadrada con sombra dura, estrellas negras y lima), Tropical (doble aro naranja/verde, flores), Bauhaus (foto sobre bloque rojo, cuadrados/círculos/triángulos), Cómic (foto torcida con borde grueso, monto inclinado, estallidos ✸ y !).
  - **🎨 Opciones:** «Tarjeta de donación: ✨ con estrellitas / sin animación / No» y «Tamaño de la foto» (destacado y alertas); «Donaciones con foto grande» en el chat.
  - De paso: los botones de abajo de Opciones quedan siempre a la vista, y la ventana ya no se sale de la pantalla con la letra grande.
- **Probado (copia aparte):** los 5 diseños con Super Chat, miembro, regalo y aniversario; foto real de 256 px y sin foto (inicial); nombre larguísimo con todo al máximo (nombre 250 %, texto 200 %, foto 260 px) en los 5 diseños: siempre dentro de la pantalla, nombre en 2 líneas como mucho, monto sin partir, foto sin deformar; chat con donaciones mezcladas; valores raros ignorados o limitados. 31/31 y 12/12.
- **No tocar:** `TIPOS_DON`, `COLOR_EV`, `grande()`, `chispas()` en `destacado.html` y `chat.html`; las clases `.don`, `.dav`, `.avw`, `.fx`; `donacion` y `foto` en `ESTILO_BASE`.

### 11-12 · «Super Chat Update»: 🎨 Opciones para todo lo que sale en OBS  [031]
- **Pedido:** que Opciones incluya también las alertas automáticas y la encuesta, y poder elegir posición, por dónde entra, la dirección del chat y que los mensajes largos se lean de izquierda a derecha en vez de en un cuadradito centrado.
- **Se hizo:** Opciones tiene 4 pestañas: **⭐ Destacado, ⚡ Alertas automáticas, 📊 Encuesta, 💬 Chat flotante**, cada una con su vista previa y sus botones:
  - Destacado y alertas: diseño, nombre y monto, texto, **posición** (arriba/centro/abajo), **desde dónde crece** (izquierda → / centro ↔ / ← derecha), **por dónde entra** (arriba, abajo, izquierda, derecha, aparecer) y **ancho máximo** (25–95 % de los 1920 px: al 90 % un mensaje largo va de lado a lado en 2 líneas).
  - Alertas y encuesta pueden usar «Igual que el destacado» o su propio diseño.
  - Encuesta: diseño, tamaño, posición, lado y entrada.
  - Chat: diseño, tamaño, **dirección** (los nuevos salen abajo y suben, o salen arriba y bajan), lado y entrada.
  - «Restablecer esta pestaña» o «Restablecer todo».
- **Probado (copia aparte):** los ajustes se guardan y los valores raros se ignoran o se limitan; las 3 alineaciones con un mensaje largo (izquierda 70→1798 px, centro, derecha →1850 px); chat a la derecha con los nuevos arriba; encuesta abajo a la izquierda en Cómic; alertas con el diseño del destacado, centradas a la derecha. Un enlace con `?pos=`/`?align=` sigue mandando sobre Opciones (tus fuentes de OBS no llevan, así que mandan los botones). 31/31 y 12/12.
- **No tocar:** `ESTILO_BASE`, `OPCIONES` y `LIMITES` en `server.js`; `colocar()` en `chat.html`, `destacado.html` y `encuesta.html`; las variables `--ex/--ey/--es` (entrada) y `--anc` (ancho).

### 11-12 · Orden y protección  [029]
- **Se hizo:** la comprobación automática vigila más cosas (que estén todos los botones del panel, que la voz esté cerrada sin Automático) y, si Automático está activado, **no manda Super Chats de prueba** para que no suenen en un directo. El paquete lleva el aviso de licencia de Node.js (`node/LICENSE.txt`). Notas técnicas, guía de reparación y LEEME al día.
- **No tocar:** las comprobaciones nuevas de `tools/comprobar.js` y `tools/licencias/`.

### 11-12 · La voz de las alertas solo se abre cuando hace falta  [028]
- **Pedido:** que la app sea ligera para PCs básicos. Medido: el servidor ocupa ~56 MB y casi 0 % de CPU (incluso a 50 mensajes/s), pero la voz de Windows ocupaba **~95 MB siempre**, aunque «⚡ Automático» estuviera apagado.
- **Se hizo:** la voz ya **no se abre al arrancar**. Se abre al activar Automático (o al abrir ⚙ Ajustes, para listar las voces) y **se cierra** al desactivarlo, tras 10 min sin alertas, o al minuto si solo se abrió Ajustes. La siguiente alerta la vuelve a abrir sola. La lista de voces se guarda en `config.json` (`vocesWindows`).
- **Probado (copia aparte):** al arrancar sin Automático, voz cerrada (54 MB en total); al activar, se abre; al desactivar, se cierra; Super Chat con la voz cerrada → se reabre y genera el audio; Ajustes → se cierra sola al minuto. Comprobación 27/27, lector 12/12.
- **No tocar:** `programarCierre`, `cerrarVoz`, `CERRAR_TRAS` y `cargarVoces(forzar)` en `alertas.js`; `/api/alertas-voces` en `server.js`.

### 11-12 · Barra de arriba con pestañas y botones de conexión claros  [026]
- **Pedido:** un panel más amigable para otras personas: que Conectar/Desconectar muestren el estado, y una barra arriba con las opciones ordenadas.
- **Se hizo:**
  - **Conectar / Desconectar:** sin conectar → solo «Conectar» encendido. Conectando → «Conectando…». Conectado → «✓ Conectado» (apagado) y «Desconectar» encendido. Si pegas otro enlace estando conectado, el botón pasa a **«Cambiar»**.
  - **Barra de arriba:** junto a «ඕ Directo v0.1.1» van las pestañas **🎨 Opciones**, **🔗 Enlaces OBS** y **🧩 Paneles**. Los contadores de OBS, la letra y Apagar pasan a la derecha. «Enlaces OBS» ya no está en la cabecera del chat.
  - **🧩 Paneles:** casilla para **mostrar u ocultar la Música** (el chat ocupa todo). Se recuerda en cada navegador. Hueco «Más paneles» para lo que venga.
  - La etiqueta de versión muestra «v0.1.1» (o «beta …» si es una beta).
- **Probado (copia aparte):** los 5 estados de los botones con un directo real; ocultar y volver a mostrar la música; comprobación 27/27.
- **Ojo:** ocultar el panel de Música solo lo quita de la vista; si había una canción sonando en OBS, sigue sonando.
- **No tocar:** `botonesConexion()` y las variables `ESTADO` / `CONECTADO_A`; la clase `body.sinmusica`; los `id` `optsBtn`, `popLinks`, `popPan`, `panMus`.

## Ideas para las próximas versiones (aún NO hechas) 💡
Ordenadas por lo que hablamos. Cuando se haga una, se mueve arriba como cambio.
1. **🎲 Interacciones** (pestaña nueva arriba):
   - **Encuesta del chat:** la gente vota escribiendo 1, 2 o 3; empiezas y terminas tú (o con tiempo). Un voto por persona (cuenta el último). Usa la pantalla de encuesta que ya existe y sus 5 diseños. Medido: cuesta prácticamente nada.
   - **Sorteo:** palabra clave (p. ej. «participo», sin importar mayúsculas ni tildes), cada persona entra una vez, botón 🎲 Sortear con ruleta de nombres y ganador en grande; opción solo miembros.
   - Pendiente que decidas: ¿solo el número exacto o también «2 jajaja»? ¿Sorteo abierto o solo miembros?
2. **Evento especial en una esquina:** cuenta atrás, contador u objetivo con barra, creado desde el panel.
3. **Yape:** primero un botón manual «💜 Yape» (nombre + monto → alerta con voz). Automático solo es posible con un **Android** (leyendo su notificación con MacroDroid y enviándola a la app). Con iPhone, probar si **Enlace Móvil** de Windows muestra el texto de la notificación. Antes: mirar qué texto trae la notificación de Yape (¿nombre, monto, mensaje?).
4. **Voz más ligera:** un ayudante propio sin PowerShell (mismas voces, ~20–30 MB en vez de ~95). Más adelante, **Piper** como voz natural opcional (motor GPL-3.0 y licencia distinta por cada voz: elegir solo voces que permitan uso comercial).
5. **Chat de Twitch** (vía oficial, estable) si hacéis multistream. Kick más adelante. TikTok no recomendado (sin vía oficial, frágil).
6. **Si algún día se vende:** versión nueva con licencia propia, API oficial de YouTube y consulta con un abogado.

## 0.1.1 (10-12) ✅ publicado
https://github.com/Brumaup/directo/releases/tag/v0.1.1 · primera versión estable (ya no es «pre-release»).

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

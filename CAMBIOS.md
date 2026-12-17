# ඕ Directo — Lista de cambios

Cada cambio, en palabras simples: **qué pasaba, qué se hizo y qué no hay que volver a tocar.**
El número entre corchetes, por ejemplo **[012]**, es la copia de seguridad: con `Versiones.bat` se puede volver a ella.

Estado:
- ✅ **publicado**: tu crew ya lo tiene.
- 🟡 **solo en tu PC**: falta publicarlo.

---

## 0.1.5 (17-12) · Instalador que baja Node solo, mensajes largos a lo ancho, donaciones grandes y diseños Anime y No me caso con nadie ✅ publicado

### 17-12 · Instalador que baja Node solo, mensajes largos a lo ancho y donaciones grandes  [082]
- **Instalador:** alguien bajó de GitHub el «Source code (zip)» (no trae Node) y la app no arrancaba. Ahora:
  - `Instalar.bat`: si se abre desde dentro del zip, avisa de que hay que «Extraer todo»; si falta `node\node.exe` (y Node no está instalado), lo descarga con `tools/instalar-node.ps1`.
  - `tools/instalar-node.ps1`: baja el Node LTS **solo de nodejs.org**, comprueba su huella SHA-256 con `SHASUMS256.txt` antes de dejarlo; si falla, dice que baje el «completo». Probado de verdad (v26.15.1, ~96 MB).
  - `Abrir.vbs` (Windows-1252): si falta Node, pregunta «¿Lo descargo ahora?» y usa el mismo script.
- **Mensaje largo** (85 letras o más): la tarjeta del destacado va casi de lado a lado (`.card.largo`, de 70 a 1850 px en 1920). Se salta «Letras por línea» en esos mensajes. Las alertas con imagen no cambian.
- **Donación grande** (nivel 5-6 de YouTube, unos 50 $ o más, `.card.grande`): sello «★ GRAN DONACIÓN ★» (`.gr`), monto más grande y un brillo que late 3 veces. Cada diseño lo viste a su manera (bloque «donación grande [082]» al final de cada .css): Anime cambia el rótulo a «GRAN DONACIÓN»; No me caso con nadie pone la cinta roja y el VIP más grande.
- **Miembros con color propio:** Clásico pasa de verde (se confundía con los Super Chats de 5 $) a violeta; Neón de fucsia (parecido al nivel de 50 $) a violeta eléctrico; No me caso con nadie, cinta verde.
- **Probado** en copia con los 10 diseños. Comprobación 31/31.
### 17-12 · Diseño especial «No me caso con nadie»  [081]
- `public/disenos/9b-no-me-caso-con-nadie.css` (destacado y chat). **Diseño especial del usuario: cambiar lo mínimo respecto a su ejemplo.** Cartón roto, cinta amarilla con la etiqueta («★ DONACIÓN ESPECIAL ★», «★ MIEMBRO // 27 MESES ★»), spray negro en las esquinas, chorreones, trama de puntos y sello «VIP» en los Super Chats. Chat: filas oscuras con franja amarilla a la izquierda.
- Al ser especial, la tarjeta **no** se pinta del color de la donación: el color va en el monto. Letra de la cinta: Bahnschrift Condensed (viene con Windows).
- El nombre del archivo empieza por «9b» para que salga justo después de Anime (la lista se ordena por nombre de archivo).
- **No tocar:** el cartón está en `.card::before` (clip-path), la trama en `.card::after`, el VIP en `.card.pago .t::after`. Los colores oscuros del nombre van solo en `.card` (si no, en el chat no se leen los mods y miembros).
- **Probado** en copia: Super Chat, miembro y chat (se arregló un fallo: nombres de mods/miembros invisibles en el chat). Comprobación bien.
### 14-12 · Diseño 9 «Anime»  [079]
- `public/disenos/9-anime.css` (destacado y chat). Azul noche y rosa-rojo, inspirado en el ejemplo del usuario, más minimalista y **en español** (nada en japonés).
- Destacado: rótulo grande encima de la tarjeta según el tipo (DONACIÓN, STICKER, NUEVO MIEMBRO, MIEMBRO FIEL, REGALO; sin «épico», a petición del usuario [080]) con degradado amarillo→rojo, borde blanco y sombra dura; cae **como un sello** (~0,6 s). **Líneas de velocidad** de manga detrás de la tarjeta (~0,7 s, una vez). En este diseño no hay personitas. Con «Efectos al aparecer» en No, nada se anima.
- Chat: sin caja ni pestaña ni marca de agua [080]; un degradado azul noche suave que nace donde salen los mensajes nuevos (abajo, o arriba con «los nuevos salen arriba») y se desvanece.
- **Letra:** de momento Impact (viene con Windows). Preparado para **Dela Gothic One** (OFL, gratis) en `public/fuentes/dela-gothic-one.woff2`: falta descargarla.
- **No tocar:** el rótulo va en `.card.don::before` y las líneas en `.card.don::after` (z-index -1).
- **Probado** en copia (1920 × 1080 y chat a 450 × 900): Super Chat, miembro, líneas a mitad, chat. Comprobación bien.

## 0.1.4 (14-12) · Alertas personalizadas, colores de donación, filtro de palabras y aviso de puerto ✅ publicado

### 12-12 · Alertas con GIF o vídeo: sin caja · vista previa solo de alertas  [064]
- **Qué pasaba:** (1) en *Opciones → Alertas automáticas* la vista previa iba alternando con un **mensaje de chat**, que nunca sale como alerta. (2) Con GIF o vídeo, debajo seguía saliendo la **tarjeta del diseño** (caja, cartel, marco…), y quedaba recargado.
- **Qué se hizo:** (1) la vista previa de alertas solo enseña alertas (Super Chats, miembro, regalo, aniversario), y siempre con tu archivo. (2) Cuando la alerta lleva GIF/imagen/vídeo, debajo va **solo el nombre, el monto y el mensaje, sin caja**, en blanco con sombra sobre el directo, y **las estrellitas salen del nombre**. Sin archivo, la alerta sigue igual que antes, con su diseño.
- **Dónde:** `destacado.html`: clase `limpia` en la tarjeta (en `show`, rama con `media.url`) y un `<style>` justo **después** del `<link id="diseno">`, con `!important`, para ganar a los 8 diseños. Muestras `S` distintas si `ALERTAS`.
- **No tocar:** ese `<style>` tiene que ir después del diseño; si se mueve arriba, los diseños vuelven a pintar la caja.
- **Probado (copia aparte):** Clásico, Neón, Cómic, Cartel y Psicodelia sin fondo, sin borde, sin etiqueta y con 14 estrellitas. Comprobación bien.

### 12-12 · Chat flotante del diseño Cómic, en puntillismo  [065]
- **Qué pasaba:** el chat de Cómic eran globos de colores chillones con borde negro grueso; se confundía con Neón y cansaba la vista.
- **Qué se hizo:** papel crema con una **trama de puntos del color de cada persona** que se desvanece hacia la izquierda (como una viñeta impresa), nombre en ese color apagado (verde azulado, terracota u ocre), tinta fina y sombra suave. Fotos redondas.
- **Dónde:** solo la parte «chat» de `public/disenos/5-comic.css` (`.m`, `--pc`, `--pd`). El destacado, la encuesta y la tarjeta de donación de Cómic no cambian.
- **Carga:** dos degradados por mensaje, sin imágenes: igual o menos que antes.

### 12-12 · Alertas automáticas: siempre en Clásico y sin «Tamaño de la foto»  [066]
- **Qué se hizo:** como las alertas ya tienen su estilo propio (GIF/vídeo + texto sin caja), en *Opciones → Alertas automáticas* se quitaron **Diseño** y **Tamaño de la foto**. «Super Chats, miembros y regalos» pasa a llamarse **Estrellitas** (con o sin). Las alertas sin archivo salen en Clásico con la foto a su tamaño de serie.
- **Dónde:** `panel.html` (`CTL.alertas`) y `destacado.html` (`aplicarEstilo`: con `ALERTAS` fuerza `clasico` y no aplica `foto`). El destacado normal conserva sus 8 diseños y su tamaño de foto.
- **No tocar:** el ajuste guardado `alertas.diseno` sigue en `config.json` pero ya no se usa.

### 13-12 · Destacado: la tarjeta del color de la donación, color propio para miembros y personitas saltando  [068]
- **Qué pasaba:** al destacar un Super Chat, la tarjeta tenía el mismo fondo que un mensaje normal; solo el monto llevaba el color del nivel. Miembros y regalos tampoco se distinguían.
- **Qué se hizo:**
  - **Donaciones** (Super Chat, sticker, regalo de YouTube): **toda la tarjeta del color de su nivel** (azul, cian, verde, amarillo, naranja, rosa, rojo) en los 8 diseños, cada uno a su manera: Neón con la franja negra, Cartel con rayos más oscuros y más claros, Psicodelia con las rayas del marco, Vintage con papel teñido, etc. El monto va al revés (fondo claro) para que se lea.
  - **Miembros, aniversarios y regalos de membresías:** un color propio por diseño que no usa ni el chat ni ningún nivel: Clásico verde, Neón fucsia, Tropical violeta, Bauhaus negro, Cómic morado, Cartel verde botella, Psicodelia lima, Vintage ciruela.
  - **Personitas saltando** (🙋 🙌 🕺 💃 👏…) encima de la tarjeta cuando alguien se hace miembro o regala membresías, en vez de las estrellitas. También en las alertas automáticas. Se quitan con «Sin estrellitas».
  - **Tropical:** las manchas de detrás ahora son **flores** de cinco pétalos.
  - El **mensaje normal** destacado no cambia.
- **Dónde:** `destacado.html` (clases `pago` / `miem` en `show`, `personitas()`, CSS de Clásico y `.px`; el monto invertido en el `<style>` tras el diseño) y el bloque final «color según lo que es [068]» de cada `public/disenos/*.css` (`--mc`/`--mk` = color de miembro).
- **No tocar:** `COLOR_EV` ya solo tiene `regaloyt`: si se vuelven a poner ahí los miembros, taparían el color de miembro de cada diseño.
- **Probado (copia aparte):** los 8 diseños con Super Chat de dos niveles, miembro y regalo, y un mensaje normal sin cambios. Comprobación bien.

### 13-12 · «Efectos al aparecer»: un interruptor en vez de la lista confusa  [069]
- **Qué pasaba:** «Super Chats, miembros y regalos: Sí, con estrellitas / Sí, sin animación / No (como un mensaje)» mezclaba dos preguntas, y ya no solo salen estrellitas (también personitas).
- **Qué se hizo:** en *Opciones → Destacado* y *Alertas automáticas*, un cuadro **«Efectos al aparecer»** con interruptor **Sí/No** (Sí de serie). Al ponerlo en No sale un aviso: *«Quitaste los efectos: las estrellitas y las personitas ya no saldrán al aparecer. La tarjeta especial con el color de la donación se queda.»*
  - La **tarjeta especial** (color de la donación, color de miembro) ya **no se puede quitar** en el destacado ni en las alertas: es lo que diferencia el destacado. Un «No (como un mensaje)» guardado de antes cuenta como Sí.
  - El chat flotante conserva su lista («Donaciones con foto grande»).
- **Dónde:** `panel.html` (tipo de control `efx`, `ponerEfx`, estilos `.efx`/`.sw`/`.efxAviso`), `destacado.html` (`aplicarEstilo`: `donacion` solo 'si' o 'quieto'). El valor guardado sigue siendo `donacion`.
- **Probado (copia aparte):** al pulsar, el interruptor pasa a No, sale el aviso, se guarda `quieto` y la vista previa deja de mostrar efectos. Comprobación bien.

### 13-12 · Aviso de efectos más corto · chat flotante con el mismo interruptor  [070]
- El aviso al quitar los efectos queda solo en: *«Quitaste los efectos: las estrellitas y las personitas ya no saldrán al aparecer.»* (en el chat: *«…las estrellitas ya no saldrán al aparecer.»*, porque ahí no hay personitas).
- **Chat flotante:** la lista «Donaciones con foto grande: Sí, con estrellitas / Sí, sin animación / No» pasa a ser el interruptor **«Efectos al aparecer»**. Las donaciones y los miembros salen **siempre con foto grande**; un «No» guardado de antes cuenta como Sí (`chat.html`).
- **Probado (copia aparte):** el interruptor del chat guarda `quieto`, enseña el aviso y la vista previa deja de mostrar estrellitas; ya no queda la lista vieja. Comprobación bien.

### 13-12 · Alertas automáticas en una sola pestaña, con interruptores Sí/No  [072]  (copia de antes: [071])
- **Qué pasaba:** lo de Automático estaba partido en dos pestañas («Alertas automáticas» = cómo se ve, «Super Chats y eventos» = cómo funciona), los tipos salían dos veces (casillas de «qué sale» + filas de imagen) y todo eran casillas.
- **Qué se hizo:** una sola pestaña **Alertas automáticas** (Opciones ya tiene 4 pestañas), ordenada como StreamElements/Streamlabs:
  1. **En pantalla** (junto a la vista previa): tamaños, posición, entrada, ancho, Efectos al aparecer y *Segundos en pantalla*. Arriba, **▶ Probar**.
  2. **Qué alertas salen:** una fila por grupo con interruptor — *Super Chats y stickers*, *Miembros y aniversarios*, *Regalos* (membresías + regalos de YouTube) — y su imagen o vídeo; **›** despliega *Elegir/Quitar* (y en Super Chats, *Salen desde*). Arriba, *Imagen de serie* (antes «Todas las alertas»). Debajo: tamaño de la imagen, duración y sonido del vídeo.
  3. **Leer en voz alta** (interruptor): si está en No se pliega todo; si está en Sí, *Qué lee* con botones Nombre · Monto · Mensaje, voz, volumen y «ding».
  4. **Avanzado** (plegado): modo ráfaga, leer desde cierto importe, máximo de letras, vaciar cola.
- **Interruptores:** `<label class="tsw"><input type="checkbox">…<i></i></label>`: el checkbox de siempre (mismos `id`/`data-*`), solo se ve como pastilla Sí/No. Un interruptor de grupo usa `data-atg="superchat,sticker"` y guarda los dos tipos. El de Efectos (`.sw`) tiene ahora la bolita a la derecha en Sí, como los demás.
- El ⚙ junto a «Automático» abre esta pestaña. «Restablecer esta pestaña» solo devuelve el aspecto; tipos, voz e imágenes se quedan.
- **No tocar:** `#aSet`, `#aMed .mr[data-mt]` (con `.mn`, `.mE`, `.mQ`), `#aDurRow` (se mueve por JS a la columna «En pantalla»), `#aVozB.off`.
- **Probado (copia aparte):** los grupos guardan los dos tipos (encender/apagar), voz se pliega/abre, Nombre/Monto/Mensaje cambian el ejemplo, ráfaga se guarda, › despliega. Comprobación bien (31).

### 13-12 · El GIF ya no se traba en la vista previa · ancho en letras  [073]
- **GIF trabado:** la vista previa de *Alertas automáticas* volvía a pintar la alerta con cada aviso del panel (cualquier cambio de ajustes), y el GIF empezaba de cero sin parar. Ahora el panel solo avisa a la vista previa si cambia la imagen o los segundos (`medDemo`, `medUlt`), y la vista previa hace el ciclo como en OBS: entra, se queda los **segundos en pantalla** y sale (`destacado.html`, `ciclo()`/`DDUR`).
  - En OBS ya era así: el GIF va en bucle mientras dura la alerta; un vídeo más largo se corta a esos segundos (salvo «lo que dure el vídeo»).
- **Ancho → «Letras por línea (mensajes largos)»**, de 20 a 100 letras, en *Destacado* y *Alertas automáticas*. Se guarda en la misma clave `ancho` (los valores viejos, 25–95, valen como letras). En pantalla: `--anc = calc(N × .73ch × texto + 58px)` (medido: 30/60/90 → 28/57/91 letras en la 1.ª línea). Límite en `server.js`: `ancho: [20, 100]`.
- **Al mover ese control**, la vista previa enseña un **mensaje largo** y lo deja mientras se toca (vuelve al ciclo 4 s después). Nombre y monto / texto siguen sin cambiar el ejemplo.
- **Probado (copia aparte):** con un aviso del panel cada segundo durante 15 s, el GIF no se reinició y cada alerta duró los 6 s elegidos; letras medidas como arriba. Comprobación bien.

### 13-12 · Alertas: vista previa fija, «Personalizar» y sonido propio (grito…)  [075]  (copia de antes: [074])
- **Vista previa fija:** en *Alertas automáticas* la ventana se ensancha (`.box.ancha`) y la vista previa queda **pegada a la izquierda** (`.aRow .prev{position:sticky}`) mientras las opciones bajan a la derecha (`.acol`).
- **La vista previa sigue lo que tocas:** solo enseña los tipos encendidos; al encender un tipo o subir su imagen/sonido, **sale ese tipo ya** (panel `enfocar()` → mensaje `mediaDemo` con `medias` por tipo, `tipos` y `foco`; en `destacado.html`, `ciclo()` salta los apagados).
- **«Qué alertas salen»** queda solo con los interruptores (y «desde ___» en Super Chats).
- **«Personalizar imagen y sonido»** (interruptor `aPers`, clave `personalizar`): en No se pliega y las alertas salen sin imagen ni sonido propio (los archivos se quedan guardados). Si nunca se tocó, va en Sí cuando ya había archivos.
- **Sonido propio por tipo** (De serie, Super Chats y stickers, Miembros y aniversarios, Regalos): MP3, WAV, OGG o M4A hasta 20 MB. Suena al aparecer **en lugar del «ding»**; la voz espera a que acabe (`vozTras`, máx. 20 s). Si el vídeo ya trae su sonido («Sonido del vídeo» en Sí), se usa ese y no el propio. ▶ lo escucha en el panel.
  - Servidor: `subirMedia` con `clase=sonido` (mira los primeros bytes: ID3/MP3, RIFF-WAVE, OggS, ftyp), guarda `son-<tipo>-….ext` en `alertas-media` (nunca se publica), `alertas.ponerSonido`, `sonidoQuitar`. OBS: `a.sonidoUrl` en `sonar()`, y `callar()` lo para al acabar o saltar.
- **Probado (copia aparte):** subir un WAV (bien), un texto llamado .mp3 y un WAV llamado .gif (rechazados); un Super Chat de prueba sale con su vídeo y su grito y la voz espera 2 s; un miembro con su GIF; con Personalizar en No, sin imagen ni sonido. Vista previa: fija al bajar; con Super Chats apagados solo salen miembros y regalos; al encender un tipo sale ese. Comprobación y pruebas del lector bien.

### 14-12 · Aviso claro si el puerto 3000 está ocupado o reservado por Windows  [077]  (copia de antes: [076])
- **Por qué:** a un compañero, tras una actualización de Windows, el destacado dejó de salir en OBS. Windows (Hyper-V, WSL, Docker) reserva bloques de puertos al arrancar y a veces el 3000 cae dentro; o lo usa otro programa. Antes la app se quedaba abierta **sin servidor** y sin decir nada.
- **Ahora:** `server.js` escucha el error (`EACCES` = reservado por Windows, `EADDRINUSE` = otro programa), escribe `PUERTO_OCUPADO …` en `registro-servidor.txt` y se cierra. `Abrir.vbs` lo lee y explica qué hacer:
  - reservado → ofrece arreglarlo (`net stop winnat` + `net start winnat`, pide permiso de administrador);
  - otro programa → dice cuál es (nombre del proceso) para cerrarlo.
- **No tocar:** la marca `PUERTO_OCUPADO` (la lee Abrir.vbs). `Abrir.vbs` está en Windows-1252: editarlo con un comando que mantenga esa codificación.
- **Probado:** con otro programa en el puerto, el aviso nombra al programa y no queda ningún node.exe colgado.

### 14-12 · Chat flotante: «Ocultar palabras prohibidas»  [077]
- En *Opciones → Chat flotante*, interruptor **Sí/No** (de serie **No**). En Sí tapa con ••• insultos y palabras de odio, **solo en OBS** (el panel lo enseña todo), y aparece la caja **«Tus palabras»** (separadas por comas).
- Lista base en `public/palabras-prohibidas.js`: español (con Perú y Latinoamérica), inglés, portugués, francés, italiano y alemán. Se compara palabra a palabra, sin tildes ni mayúsculas, con trucos (puuuta, put@, puta!) y plurales; la ñ se respeta (coño ≠ cono) y no toca palabras normales (cazo, computadora, retrasado). Quitadas a propósito por tener otro sentido normal: retrasado, concha, polla, porra, carajo, cachar, cock, dick, coon.
- Servidor: `estilo.chat.filtro` ('si'|'no') y `estilo.chat.palabras` (texto, 2000 letras como mucho).
- **Probado:** 19 mensajes de ejemplo (bien tapados / sin tocar); en la copia, con el interruptor en Sí se tapan el insulto y «troll» (también en Super Chats); en No sale todo. Comprobación 31/31.

## 0.1.3 (12-12) · «All Update» + alertas con imagen o vídeo ✅ publicado
### 12-12 · Alertas automáticas con GIF, imagen o vídeo  [063]
- **Qué se hizo:** en **Opciones → Alertas automáticas**, apartado «Imagen o vídeo de la alerta». Se elige un archivo para **Todas las alertas** y, si se quiere, uno propio para **Super Chats y stickers**, **Miembros y aniversarios** y **Regalos** (si un tipo no tiene, usa el de «Todas»; sin ninguno, la alerta sale como antes).
  - Sale **el archivo arriba, entero y con su forma** (lo transparente no se ve: un PNG/WebP/WebM/GIF redondo sale redondo) y **debajo la tarjeta** con nombre, monto y mensaje, con el diseño elegido y las estrellitas.
  - Formatos: GIF, PNG, WebP, JPG, MP4, WebM. **Máximo 20 MB.** Aviso si un GIF pasa de 5 MB (un vídeo pesa mucho menos).
  - **Tamaño** (120–800 px), **duración** («los segundos de En pantalla» o «lo que dure el vídeo», máx. 30 s) y **sonido del vídeo** (si está marcado, la voz espera a que acabe el vídeo; si no, el vídeo va en silencio y en bucle).
  - La vista previa de Opciones enseña el archivo (el de Super Chats, o el de Todas).
- **Dónde:** `alertas.js` (`media`, `mediaDe`, `ponerMedia`, duración y `vozTras`), `server.js` (`subirMedia`: `/api/alerta-media`; `/alerta-media/…` con rangos), `destacado.html` (modo alertas: `.malerta`, `.mwrap`, `.med`), `panel.html` (`#aMed`, `pintarMedia`, `medDemo`).
- **Seguridad:** el servidor mira los primeros bytes (no solo el nombre) y rechaza lo que no sea imagen o vídeo; solo sirve archivos de su carpeta. Los archivos se guardan en **`alertas-media/`**, que es **privada**: el empaquetador se niega a incluirla y está en `.gitignore`.
- **No tocar:** el orden en `server.js` (la subida va **antes** de `readBody`, porque no es JSON) y `PROHIBIDO` en `tools/empaquetar.js`.
- **Probado (copia aparte):** PNG redondo, GIF redondo, WebM transparente y MP4 con sonido. Cada tipo usa el suyo y, si no, el de Todas; «lo que dure el vídeo» → 4 s; con sonido del vídeo, la voz entra a los 4 s y la alerta dura 9 s. Rechazados: un texto con nombre `.gif`, un `.exe`, uno de 21 MB y un intento de leer `config.json`. Subida desde el panel con medida del vídeo. Comprobación 31/31, pruebas 12/12.
- Además: `.gitignore` tenía dos líneas pegadas (`dist/importantes.json`); corregido.

### 12-12 · All Update, parte 1: chat de Twitch junto al de YouTube  [048]
- **Qué se hizo:** lector nuevo `twitch.js` (chat oficial y público de Twitch, anónimo, sin cuenta ni claves). Todo sale **mezclado** en un solo chat y una sola columna de Super Chats y eventos, con un **icono de plataforma** (solo aparece cuando usas más de una).
  - Bits → Super Chat («500 bits», color según la cantidad) · sub → miembro · resub → aniversario · subs regaladas → regalo · raid → evento 🚀.
  - En la barra de arriba: pegas un enlace de **twitch.tv** y sale como etiqueta «Twitch · canal ●  ✕» junto al estado de YouTube (la barra no crece). Clic en la etiqueta = ver solo ese chat; ✕ = desconectar.
  - Pestaña nueva **Plataformas** (arriba): YouTube, Twitch y Kick con su canal guardado, estado y Conectar/Desconectar, y «Conectar todas».
  - OBS: destacado y alertas dicen «★ BITS · TWITCH», «★ NUEVA SUB · TWITCH», «🚀 RAID · TWITCH»; el chat flotante muestra el icono. La voz: «Paula donó 500 bits en Twitch».
  - Automático y modo ráfaga: los bits cuentan como dólares aproximados (100 bits ≈ 1 US$) solo para ordenar y para el mínimo.
  - Arreglo de paso: al recargar el panel ya conectado, el botón decía «Cambiar» en vez de «✓ Conectado».
- **No tocar:** cada plataforma tiene su lector en su archivo; si una falla, las demás siguen. Conectar un enlace de Twitch/Kick **no** borra el chat de YouTube (`connect()` en server.js lo separa). `m.plat` = yt / twitch / kick (si falta, es yt).
- **Probado (copia aparte):** Kai Cenat (Twitch) + La Mansión VIP (YouTube) a la vez: 313 + 122 mensajes en 30 s, sin mezclar ni perder; retraso de Twitch ~0,02 s. Filtro por plataforma, pestaña Plataformas, bits destacados con tarjeta de donación. Comprobación 27/27, lector 12/12.

### 12-12 · Botones de Twitch y Kick como los de YouTube · arrastrar sin seleccionar texto  [060]
- **Botones:** Twitch y Kick tienen ya **Conectar** y **Desconectar** por separado, como YouTube. El primero pasa por «Conectando…» y «✓ Conectado» (apagado); si escribes otro canal se enciende como «Cambiar». Reconoce el mismo canal aunque pegues el enlace del chat emergente.
- **Arrastre en Opciones:** al pulsar el punto, el navegador empezaba a **seleccionar el texto y las imágenes** de la vista previa. Brave abría su menú («Buscar, Copiar…») y en el siguiente intento arrastraba la selección en vez del punto. Ahora `pointerdown` hace `preventDefault`, la vista previa no se puede seleccionar y, mientras arrastras, nada se selecciona (`body.arrastrando`). Lo mismo en el separador entre chat y música.
- **Seguía pasando [061]:** el panel se abre en **Edge**, y la vista previa es otra página incrustada (iframe) cuyo texto aún se podía seleccionar (salía el menú de Edge). Ahora el iframe tiene `pointer-events:none` (solo se mira; el ratón va al punto), se le inyecta `user-select:none` al cargar (`sinSeleccion`), y el mapa también bloquea `mousedown`, `dblclick` y el menú contextual. Probado: triple clic sobre el texto y arrastre en diagonal → nada seleccionado ni en el panel ni dentro de la vista previa.
- **No tocar:** el `e.preventDefault()` de `m.onpointerdown` (mapa de posición) y de `split` (separador), y el `pointer-events:none` de `#opts .prev iframe`.
- **Probado (copia aparte):** Kick conectado → «✓ Conectado» apagado y Desconectar activo; otro canal → «Cambiar»; enlace del chat emergente del mismo canal → «✓ Conectado»; Desconectar funciona. Dos arrastres reales seguidos con el ratón en Destacado (se guardó abajo-derecha) y en Alertas: sin texto seleccionado. Comprobación 27/27; ahora vigila también los botones nuevos.

### 12-12 · Emotes de Twitch y Kick enormes  [059]
- **Qué pasaba:** `twitch.js` y `kick.js` marcaban sus emotes con la clase `emoji`, pero el panel y OBS solo encogen `emote` (la de YouTube). Salían a su tamaño real: los de Kick, enormes.
- **Qué se hizo:** los dos lectores usan ya `emote`, y las páginas encogen también `emoji` (los mensajes que ya habían llegado). **Panel y chat flotante:** al alto de la letra. **Destacado y alertas:** 1,6 veces la letra, para que se vean bien en pantalla. Twitch pide el emote al doble de resolución para que no se vea borroso.
- **No tocar:** todo emote de cualquier lector lleva `class="emote"`.
- **Probado (copia aparte):** Kick + Twitch: en el panel todos a 21 px (eran de 28 a 70 px); un mensaje de Kick destacado, emote de 54 px con letra de 34 px.

### 12-12 · La columna de Super Chats y eventos también sigue la plataforma elegida  [057]
- **Qué se hizo:** al pulsar una plataforma, la columna muestra solo sus Super Chats, miembros y regalos. Arriba sale un aviso «Solo YouTube · 18 de otras plataformas ocultos · ver todas»; al pulsarlo se vuelve a «Todas».
- **No tocar:** es **solo lo que se ve en el panel** (CSS con `#paid[data-solo]` y `data-plat` en cada tarjeta). No se borra nada, y **Automático y OBS siguen sacando las donaciones de todas las plataformas**.
- Al escribirlo se perdió por error la línea `<div id="paid">` y la comprobación no lo vio. Arreglado, y **`comprobar.js` vigila ahora también** `paid`, `list`, `ocultos`, `popPlat`, `platChips`, `vista`, los campos de Twitch/Kick y los botones de Kick.
- **Probado (copia aparte):** YouTube + Twitch + Kick: con YouTube o Kick se ocultan los 18 eventos de Twitch y sale el aviso; con Twitch se ven los suyos; el aviso vuelve a Todas. Comprobación 27/27.

### 12-12 · Ver el chat de una sola plataforma o el combinado  [054]
- **Qué se hizo:** debajo de «Chat», una etiqueta por plataforma conectada (YouTube incluida, con el **nombre del canal**) y, si hay más de una, **«Todas»**.
  - **Clic en una** = solo el chat de esa: queda marcada en azul, las demás se apagan, y la línea de debajo dice «**Viendo solo Kick** · canal · En directo · título del directo» con un botón **Ver todas**.
  - **Otro clic en la misma, «Todas» o «Ver todas»** = chat combinado (línea morada «**Chat combinado** · canal + canal + canal»).
  - **Super Chats y eventos siempre combinados**, mires lo que mires.
  - Título del directo en las tres: YouTube; Kick y Twitch lo vuelven a mirar cada 3 min. En Twitch se pregunta como su web (consulta pública `gql.twitch.tv`, sin cuenta) [055]; si falla, solo no sale el título.
  - Si se desconecta la plataforma que estabas mirando, vuelve sola al combinado.
- **No tocar:** `#st`/`#stt` siguen existiendo (ocultos) porque guardan el estado de YouTube; `soloPlat` solo filtra la lista del chat, nunca la columna de eventos.
- **Probado (copia aparte):** YouTube + Twitch + Kick: cada clic deja solo esa plataforma en el chat y la columna de eventos sigue con todas; «Todas» y el segundo clic vuelven al combinado. Comprobación 27/27.

### 12-12 · Conectar todo desde «Plataformas»  [052]
- **Qué se hizo:** el enlace de YouTube (`#src`, Conectar, Desconectar) pasó de la cabecera del chat a la pestaña **Plataformas**, junto a Twitch y Kick. **Plataformas** es ahora la primera pestaña de arriba. La cabecera del chat queda en una línea: estado de cada plataforma + botón «Plataformas».
  - Cada plataforma conectada muestra debajo **«Canal: …»** (YouTube, el nombre del canal; Twitch/Kick, el canal).
  - Quitado «(centrifugo)» del estado de Kick: es el nombre técnico del sistema de Kick y no le sirve al usuario (sigue en «Copiar informe»).
  - Los enlaces de chat emergente valen tal cual (kick.com/popout/canal/chat, twitch.tv/popout/canal/chat, y el del panel de creador de Twitch, arreglado en [050]).
  - Arreglada una regla de estilo rota de la ventana Plataformas (botón «Conectar todas»).
- **No tocar:** los `id` `src`, `go`, `stop`, `st`, `stt` siguen existiendo (ahora dentro de `#popPlat`); `comprobar.js` los revisa.
- **Probado (copia aparte):** YouTube + Kick (con enlace emergente); comprobación 27/27.

### 12-12 · All Update, parte 2: chat de Kick, con receta y «Reparar Kick»  [049]
- **Qué se hizo:** lector nuevo `kick.js`. Lee como **invitado**, igual que kick.com: pregunta a Kick qué sistema usar (hoy **Centrifugo**; la vía antigua, Pusher, ya no funciona), pide la credencial de invitado (caduca ~45 min y **se renueva sola**) y escucha la sala de chat.
  - Kicks → Super Chat («100 Kicks», 100 Kicks ≈ 1 US$) · sub → miembro/aniversario · subs regaladas → regalo · host → raid 🚀. Emotes de Kick con imagen.
  - **Receta** `kick-receta.json`: todas las direcciones y nombres de eventos, **solo datos**. Si Kick no contesta qué sistema usar, se prueba la **reserva** de la receta.
  - Pestaña Plataformas: **Reparar Kick** (descarga la receta de GitHub y reconecta) y **Copiar informe** (pasos ✔/✘ para mandar si algo falla).
- **No tocar:** las direcciones de Kick se cambian en `kick-receta.json`, no en el código. La receta de GitHub está en `main/kick-receta.json` (se sube al publicar).
- **Probado (copia aparte):** YouTube + Twitch + Kick a la vez: 121 + 410 + 122 mensajes en 30 s. Kick: retraso ~0,5 s, emotes bien; con la dirección de «qué sistema usar» rota, conecta igual por la reserva; canal inexistente → «no existe el canal». Reparar e informe funcionan. Comprobación 27/27, lector 12/12.
- **Falta ver en directo real:** el formato exacto de subs, regalos y Kicks de Kick (aún no llegó ninguno en las pruebas). El primero que llegue queda apuntado en `registro-eventos.jsonl` para ajustarlo.

### 12-12 · Modo ráfaga y mínimo para que salga un Super Chat  [046]
- **Pedido:** con chats rápidos el Automático se atasca; poner las mejoras como una **opción** en Opciones → Super Chats y eventos.
- **Antes se midió** (21 min de «LA MANSIÓN VIP», ~160 msg/min): **0 mensajes perdidos** frente al chat oficial, retraso mediano 2,3 s. Los mensajes llegan en tandas de ~1 s (a veces 16 juntos): por eso el chat «va a saltos». Hubo 21 eventos (1/min), así que ahí la cola no se atascó; el atasco es con avalanchas (cada alerta ≥ 8 s, en orden de llegada).
- **Se hizo:**
  - `alertas.js`: opción `rafaga` (por defecto apagada). Con ella: prioridad a Super Chats/Stickers (más importe antes); si hay ≥ 3 esperando (`RAFAGA_DESDE`), cada alerta dura 4 s (`RAFAGA_SEG`) y miembros/regalos salen sin voz; miembros nuevos seguidos se juntan en una alerta (`m.grupo`, nombre «Ana, Luis… y N más»); miembros/regalos con más de 2 min esperando (`CADUCA`) se descartan. Los Super Chats nunca se descartan.
  - `alertas.js`: opción `minMostrar`: Super Chats/Stickers por debajo de ese importe no salen como alerta (siguen en la columna del panel).
  - `panel.html`: en Opciones → Super Chats y eventos, casilla **Modo ráfaga** con su explicación (`#aRaf`) y «Super Chats: que salgan solo desde» (`#aMinV`).
  - `destacado.html` (alertas): «★ 5 NUEVOS MIEMBROS» cuando es un grupo.
- **No tocar:** los Super Chats no deben caducar ni perder la voz en ráfaga.
- **Probado (copia aparte):** 19 eventos de golpe → 9 alertas (antes 19), el SC de 50 € primero, 11 miembros juntos; en OBS sale «5 nuevos miembros»; la opción se guarda; 27/27 y 12/12.
- **Idea pendiente (no hecha):** soltar cada tanda de mensajes poco a poco (~1 s) para que el chat no vaya a saltos.

### 12-12 · Panel más limpio  [044]
- **Pedido:** filtros del chat y buscador en una sola línea, sin emojis; el número de cada filtro solo al elegirlo; quitar la barra de música de abajo; quitar emojis de los botones (menos Diagnóstico, y los títulos 💬 Chat y 🎵 Música).
- **Se hizo** (`public/panel.html`):
  - Filtros «Todo · Super Chats · Miembros · Mods · Preguntas» más pequeños y sin emojis; el número (`.n`) solo se ve en el filtro activo (`.tab.on .n`).
  - Buscador en la misma línea (`#q` flexible, 90–260 px). Si la columna del chat es muy estrecha, el buscador baja a otra línea en vez de cortarse.
  - **Barra de música de abajo (`#mbar`) oculta siempre.** El HTML sigue ahí (el código la usa), solo con `display:none`. En ventanas estrechas (panel acoplado en OBS) la música se abre con el botón **🎵 Música** (`#zMus`) de la cabecera del chat.
  - Sin emojis: Opciones, Enlaces OBS, Paneles, Apagar, Probar, pestañas de Opciones, aviso de versión, ventana de enlaces, botones de prueba, textos de Automático.
- **No tocar:** no volver a mostrar `#mbar`; si una ventana estrecha necesita la música, es `#zMus`.
- **Probado (copia aparte):** a 1920 px los filtros y el buscador quedan en 1 línea; el número sale solo en el filtro elegido; en ventana estrecha (700 px) el botón Música abre la música; sin errores; comprobación bien.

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

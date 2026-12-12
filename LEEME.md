# Chat app para directos de YouTube

Lee el chat de YouTube sin API ni cuota y lo muestra con diseño propio en OBS.

> **¿Algo falla?** Mira `REPARAR.md`. **¿Qué ha cambiado en cada versión?** Mira `CAMBIOS.md`.

## Arrancar
Doble clic en el icono **Chat del directo** del escritorio.
- Arranca la app sin ventanas negras y abre el panel, con dos zonas: 💬 **CHAT** a la izquierda y 🎵 **MÚSICA** a la derecha.
- Botones **A− / A+** arriba: tamaño de la letra. Se guarda.
- Si la app ya estaba en marcha, solo abre el panel. No se duplica.
- Para apagarla, usa el botón **⏻ Apagar** del panel.

Si el icono se borra, vuelve a crearlo con `tools\crear-acceso-directo.ps1`: clic derecho → Ejecutar con PowerShell.
Hace falta Node.js instalado (https://nodejs.org). Si algo falla al arrancar, mira `registro-servidor.txt`.
`Iniciar.bat` sigue existiendo: hace lo mismo, pero con la ventana negra visible, útil para ver errores.

## Usar
1. En el panel, pega el enlace de tu directo o el `@` de tu canal y pulsa **Conectar**.
2. En OBS, añade dos **fuentes de navegador**. Ponlas a **30 FPS** para que gasten menos.
   - Chat: `http://localhost:3000/chat.html`, a 450 x 900.
   - Destacado: `http://localhost:3000/destacado.html`, a 1920 x 1080.
   - Encuesta (opcional): `http://localhost:3000/encuesta.html`, a 1920 x 1080. Sale sola cuando hay una encuesta en el chat de YouTube.
   - Alertas automáticas (opcional): `http://localhost:3000/alertas.html`, a 1920 x 1080. Marca **«Controlar audio mediante OBS»** para oír la voz. Se activan con **⚡ Automático** en el panel. Puedes ponerles tu propio **GIF, imagen o vídeo corto** en *Opciones → Alertas automáticas → Imagen o vídeo de la alerta* (uno para todas, o uno distinto para Super Chats, miembros y regalos; 20 MB como mucho).
3. Panel dentro de OBS: ve a *Docks → Paneles de navegador personalizados*, ponle de nombre "Chat" y de URL `http://localhost:3000/`. Incluye también la barra de música.
4. Arriba tienes las pestañas **🎨 Opciones** (aspecto en OBS), **🔗 Enlaces OBS** (los enlaces para copiar) y **🧩 Paneles** (mostrar u ocultar la música).
5. En el panel, haz clic en cualquier mensaje para sacarlo en grande. Para quitarlo, usa **Quitar de pantalla** o pulsa `Esc`.

## Música de fondo
1. Pulsa **Abrir carpeta** en la zona MÚSICA y mete ahí tus canciones (mp3, ogg, wav, m4a, aac, flac, opus). La app las detecta sola, también dentro de subcarpetas. Si las tienes en otro sitio, pulsa **Cambiar** y pega la ruta de esa carpeta. Usa música libre de derechos, por ejemplo StreamBeats.
2. En OBS, añade una **fuente de navegador** con `http://localhost:3000/musica.html` (no se ve nada) y marca **"Controlar audio mediante OBS"**. Así la música sale en el mezclador de OBS. Ponla en todas las escenas, o en una escena común que añadas dentro de las demás.
3. **Espacios:** hay 20 y puedes añadir más (hasta 60).
   - En un espacio vacío, elige la canción en su desplegable.
   - Clic en un espacio para que suene. Otro clic, o **■ Parar**, para pararla. Cambia de canción con un fundido suave, y cada canción sigue por donde iba.
   - Cada espacio tiene **su propio volumen** (0–150 %), que puedes cambiar también mientras suena. Arriba está el volumen **General**.
   - **✎ Editar:** poner nombre a cada espacio, cambiar su canción o vaciarlo.
   - Atajos: teclas `1-9` para los 9 primeros espacios y `0` para parar.
   - **Todas ▾** muestra todas las canciones de la carpeta, por si quieres poner una suelta.
4. **Perfiles:** todo se guarda solo en el perfil activo. Con **＋** creas otro (por ejemplo "Torneo"), con el desplegable cambias de perfil, y con ✎ y 🗑 lo renombras o lo borras.
5. Si la ventana es estrecha, como el panel acoplado en OBS, la música queda en una **barra abajo** con los espacios asignados. El botón **🎵 Música** abre la zona completa.
   Para tener solo la música en un panel aparte: `http://localhost:3000/?solo=musica`.
Para que la música baje sola cuando hablas, añade en OBS un filtro **Compresor** a la fuente de música, con "Fuente de reducción de canal lateral" = tu micrófono.

## Ajustes por URL (opcionales)
- `chat.html`:
  - `?pos=right`
  - `solo=miembros|superchats`
  - `fade=20`
  - `max=10`
  - `scale=1.2`
  - `accent=ff5c8a`
  - `avatar=1`
- `destacado.html`:
  - `?pos=bottom|top|center`
  - `align=center|left|right`
  - `time=15`
  - `scale=1`
  - `avatar=0`

Puedes poner dos chats a la vez, por ejemplo uno normal y otro con `?solo=miembros` en otra parte de la pantalla.

## Archivos
- `server.js`: el servidor. Reparte los mensajes al panel y a los overlays.
- `youtube.js`: el lector del chat de YouTube.
- `public/`: el panel y los dos overlays.
- `config.json`: recuerda el último directo o canal usado.

## Contraseña (para usarlo en la nube o con mods)
Arranca el servidor con la variable de entorno `PANEL_PASSWORD=loquesea`. Así el panel pide la contraseña.

## Si YouTube cambia algo y el chat deja de funcionar
La app lee el chat igual que el chat emergente de YouTube. Si YouTube cambia su funcionamiento interno, puede fallar (les pasa también a Social Stream Ninja y similares). Está preparada para que el arreglo sea rápido:

1. **Te avisa sola.** En el panel aparece una franja amarilla (aviso) o roja (no funciona) con la causa.
2. **Diagnóstico de un clic.** Botón **🩺 Diagnóstico del chat** en el panel, o doble clic en **Diagnostico.bat**. Comprueba cada paso por separado (internet → enlace → abrir chat → pedir mensajes → entender mensajes) y dice cuál falla. Si no estás en directo, prueba con un directo 24/7.
   - El resultado se guarda en `diagnostico.txt`. Ese texto es lo que hay que pasar a quien lo arregle (o a Claude).
   - Los mensajes que no se entienden se guardan como ejemplo en la carpeta `muestras-nuevas`.
3. **Dónde se arregla.** Casi siempre en `youtube.js`, **sección 1 "AJUSTES DE YOUTUBE"**: direcciones, nombres de tipos de mensaje y nombres de campos. Normalmente basta con añadir el nombre nuevo a una lista, por ejemplo `autor: ['authorName', 'nombreNuevo']`.
4. **Comprobar el arreglo.**
   - `node tools/probar.js`: prueba todos los tipos de mensaje (chat, Super Chat, sticker, miembros, regalos) con ejemplos guardados en `tests/muestras`, sin internet ni directo.
   - Después, el Diagnóstico otra vez.
   - Para un tipo nuevo, copia su ejemplo de `muestras-nuevas` a `tests/muestras` y escribe en `"espera"` lo que debe salir.

Mientras el chat falla, el directo **no se ve afectado**: solo se queda quieto el chat en pantalla. La música sigue funcionando.

## Botones físicos (Stream Deck, Touch Portal...)
Cada acción tiene su propia dirección. Asigna a cada botón una petición web (GET) a una de estas direcciones:

| Botón | Dirección |
|---|---|
| Poner (o parar) el espacio 3 | `http://localhost:3000/boton/musica/3` |
| Parar la música | `http://localhost:3000/boton/parar` |
| Subir / bajar volumen (5 %) | `http://localhost:3000/boton/volumen/subir` · `/boton/volumen/bajar` |
| Cambiar de perfil | `http://localhost:3000/boton/perfil/Torneo` |
| Destacar el último Super Chat o evento | `http://localhost:3000/boton/destacar-ultimo` |
| Quitar el destacado | `http://localhost:3000/boton/quitar-destacado` |
| Cortar la alerta que está sonando | `http://localhost:3000/boton/saltar-alerta` |
| Activar / desactivar las alertas automáticas | `http://localhost:3000/boton/alertas` (o `/boton/alertas/on` · `/off`) |

- En **Stream Deck**, usa un plugin que haga peticiones web sin abrir el navegador, por ejemplo "API Ninja" o "Web Requests" (tienda de Elgato). La acción "Sitio web" que viene de serie abre el navegador cada vez, así que no sirve.
- En **Touch Portal**, usa la acción "HTTP Get".
- Si pusiste contraseña al panel, añade `?key=TUCONTRASEÑA` al final de cada dirección.

## Versiones y comprobación (para no romper nada al cambiar algo)
- **Versiones.bat**:
  - opción 1 guarda una copia del programa ahora;
  - opción 2 vuelve a una versión anterior. Antes de volver, guarda automáticamente cómo estaba.
  - No toca tu música ni tus perfiles.
- **`node tools/comprobar.js`** (con la app abierta) comprueba en segundos que todo funciona: formato de mensajes, páginas, música, botones y destacar.
- **NOTAS-TECNICAS.md** explica cómo encaja todo, qué se rompe si tocas una pieza sin la otra y el historial de cambios. Hay que leerlo antes de tocar el código.

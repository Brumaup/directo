# Notas técnicas (para quien toque el código)

**Léelo antes de cambiar nada.** Aquí está cómo encaja todo, por qué se hizo así y qué se rompe si tocas una pieza sin la otra.

## Documentos del proyecto (qué es cada uno)
| Documento | Para quién | Qué tiene |
|---|---|---|
| `CAMBIOS.md` | el usuario y Claude | Lista simple de cada cambio: qué pasaba, qué se hizo, qué no tocar. Lo pendiente de publicar va arriba. |
| `REPARAR.md` | el usuario | Si pasa X, haz Y. Sin programar. |
| `NOTAS-TECNICAS.md` | Claude / quien programe | Este archivo: cómo encaja todo y las trampas. |
| `PUBLICAR.md` | ambos | Cómo sacar una versión para la crew. |
| `LEEME.md` / `README.md` | usuarios | Cómo se usa (el README es la portada de GitHub). |

## Lista de pasos en CADA cambio (no saltarse ninguno)
1. **Leer** este archivo y `CAMBIOS.md`, para no deshacer un arreglo anterior. Mirar la columna «No tocar».
2. **Antes:** `node tools/versiones.js guardar "antes de X"`.
3. Hacer el cambio. **Si el usuario puede estar en directo, no reiniciar su app:** probar en una copia (otra carpeta, con `PORT=3100`).
4. **Probar:**
   - `node tools/comprobar.js` (21 comprobaciones);
   - `node tools/probar.js` (lector);
   - una prueba específica del arreglo.
5. **Aplicar** en la app del usuario solo cuando diga que puede. Hay que arrancarla con `explorer.exe "<carpeta>\Abrir.vbs"`, **nunca** con `Start-Process` ni `cmd` desde la consola de Claude: Windows la mata al limpiar esa consola.
6. **Después:** `node tools/versiones.js guardar "X"`.
7. **Apuntar:**
   - entrada en `CAMBIOS.md`, sección «Pendiente», con el número de versión;
   - trampa nueva, si la hay, en «Cosas que se rompen fácil» (aquí abajo).
8. **Publicar** cuando el usuario lo pida: `node tools/publicar.js <versión> "nota"`. Luego, en `CAMBIOS.md`, pasar lo pendiente a la sección de esa beta con ✅.
9. **Avisar al usuario:**
   - recargar en OBS las fuentes y el panel acoplado;
   - pulsar Conectar si la app se reinició.

## Qué se puede tocar y qué es delicado
- 🟢 **Seguro, cambia poco:**
  - textos y colores de los `.html`;
  - sección 1 «AJUSTES DE YOUTUBE» de `youtube.js` (está hecha para eso);
  - `tests/muestras`.
- 🟡 **Con cuidado (revisar la tabla de archivos):**
  - `analyze()` en `youtube.js`: el formato de mensaje lo usan 4 páginas;
  - `server.js`: las acciones de `/api/...` las usa el panel.
- 🔴 **Delicado (ya dio problemas):**
  - las listas de mensajes (`history`, `importantes`, `all`);
  - la cola de `chat.html`;
  - los tiempos de espera del lector;
  - `tools/actualizar.js` (si se rompe, la crew deja de recibir actualizaciones);
  - la caja negra de `server.js`.
## Cómo encaja todo
```
YouTube ──(youtube.js)──> server.js ──(SSE /events)──> panel.html      (tú)
                              │                    ├─> chat.html       (OBS, chat flotante)
                              │                    ├─> destacado.html  (OBS, mensaje en grande)
                              │                    └─> musica.html     (OBS, reproductor invisible)
                              └── config.json (perfiles de música, carpeta, último enlace)
Botones físicos ──(GET /boton/...)──> server.js
Panel ──(POST /api/...)──> server.js
```

| Archivo | Qué hace | Si lo tocas, revisa también |
|---|---|---|
| `youtube.js` | Lee el chat. **Sección 1 "AJUSTES DE YOUTUBE"**: lo único que suele cambiar YouTube. `analyze()` convierte cada mensaje al formato de la app. | Los 3 overlays y el panel si cambias el **formato de salida**. `tests/muestras`. |
| `server.js` | Estado, eventos en vivo, API del panel, música (espacios, perfiles, carpeta), botones físicos, mensajes de prueba. | `panel.html` (usa las mismas acciones `/api/music`), `musica.html` (usa `out`). |
| `public/panel.html` | Panel: zona CHAT (azul) y zona MÚSICA (ámbar), ventanitas Enlaces/Probar/Diagnóstico, letra A−/A+. | — |
| `public/chat.html` | Chat flotante para OBS. Parámetros por URL en el LEEME. | — |
| `public/destacado.html` | Mensaje destacado para OBS. Servida también como `/alertas.html` (modo ALERTAS: escucha `alerta`/`alertaFin`, «ding» con WebAudio y voz). | `public/disenos/*.css` (usan sus clases). |
| `public/encuesta.html` | Encuesta de YouTube para OBS (opcional). Usa el diseño y `--dn`/`--dt` del destacado. | `state.encuesta` del servidor; clases `.card`/`.tag`/`.t`/`.c0-4` de los diseños. |
| `alertas.js` | Alertas automáticas: cola, texto que se lee y voz (lanza `tools/voz.ps1` y lo deja abierto). Ajustes en `config.alertas`. Audio temporal en `voz-tmp/`. | `server.js` (`addMessage` → `alertas.nuevoMensaje`), modo ALERTAS de `destacado.html`, caja `#aBox` del panel. |
| `tools/voz.ps1` | Voz de Windows (WinRT OneCore: Pablo/Laura/Helena). Protocolo por líneas: `voces` y `decir<TAB>voz<TAB>base64<TAB>ruta`. | `alertas.js` |
| `public/disenos/` | Un `.css` por diseño, con la cabecera `nombre:` y `para:`. Guía en su `LEEME.md`. | Las clases `.nm`/`.tag`/`.c0-4` de chat y destacado. |
| `public/musica.html` | Reproductor invisible para OBS: 2 reproductores con fundido cruzado. Volumen = `out` (general × volumen del espacio), con curva v². | `server.js` → `musicState()` |
| `public/musica-control.html` | Solo redirige a `/?solo=musica` (compatibilidad con el panel antiguo de OBS). | — |
| `tools/diagnostico.js`, `probar.js`, `comprobar.js` | Diagnóstico de conexión, pruebas del lector con muestras y comprobación completa de la app en marcha. | — |
| `tools/versiones.js` | Copias de seguridad en `versiones/` (`guardar`, `lista`, `restaurar`). Restaurar no toca `config.json`. | Lista `INCLUIR` si añades archivos nuevos. |
| `tools/actualizar.js` | Busca versiones en GitHub (API y, de reserva, `releases.atom`), descarga, guarda copia, instala y reinicia. `NO_TOCAR` = datos del usuario. | 🔴 Si falla, la crew se queda sin actualizaciones. |
| `tools/empaquetar.js` | Crea los dos zip en `dist/`. `PROHIBIDO` impide meter datos privados. | Lista `ARCHIVOS` si añades archivos nuevos. |
| `tools/publicar.js` | Sube la versión, empaqueta, crea el Release y sube el código (con GitHub CLI en `D:\Programas\GitHub CLI`). | `app.json` |
| `tools/crear-acceso-directo.ps1` | Dibuja el icono (tecla con ඕ) y crea el acceso directo. | — |
| `app.json` | Nombre, versión y repositorio de GitHub. | `publicar.js` sube la versión solo. |
| **Datos del usuario (nunca se suben ni se sobrescriben)** | `config.json`, `importantes.json`, `musica/`, `versiones/` y los `registro-*`. | `.gitignore`, `PROHIBIDO`, `NO_TOCAR` |
| `tests/muestras/` | Ejemplos de cada tipo de mensaje y lo que debe salir. | — |

## Formato de un mensaje (lo que comparten todos los archivos)
`{ id, ts, name, avatar, roles[owner|mod|member|verified], memberMonths, type, html, text, label, tier(0-6), color, sticker, count, title }`

`type` puede ser: `chat`, `superchat`, `sticker`, `member`, `milestone`, `gift` (membresías regaladas), `giftreceived`, `regaloyt` (regalos con Jewels).

**Para añadir un tipo nuevo hay que tocar 5 sitios:**
1. `youtube.js`: añadir en `YT.tipos` y crear su `case` en `analyze()`.
2. `public/chat.html`: `render()`.
3. `public/destacado.html`: `show()`.
4. `public/panel.html`: `isEvent`, `rowFor()` y `addPaid()`.
5. `tests/muestras`: un ejemplo con su `espera`. Opcionalmente, un mensaje de prueba en `server.js` → `testMessage()` y un botón en la ventanita Probar.

## Decisiones y por qué
- **Sin la API oficial de YouTube:** no tiene cuota (10 000 unidades al día no dan para un chat de ~1000 personas). Se usa lo mismo que el chat emergente, eligiendo "Chat en vivo" (todos los mensajes) y no el "Chat destacado".
- **Sin dependencias** (solo Node): nada que instalar ni actualizar.
- **Un tipo de mensaje desconocido es solo un aviso amarillo**, nunca rojo. El rojo es solo para fallos de conexión o de formato.
- **Al conectar no se reenvían los mensajes anteriores**: se marcan como vistos.
- **La música no se guarda en las versiones** (pesa y no es código).
- **El tamaño de letra y el ancho de las zonas** se guardan en el navegador (localStorage), no en `config.json`.

## Cosas que se rompen fácil (ya pasaron)
- **Reiniciar la app desconecta el chat.** Hay que volver a pulsar Conectar.
- **OBS guarda las páginas en caché:** tras cambiar un `.html`, recarga en OBS las fuentes y los paneles (clic derecho → Recargar).
- **Si abres OBS con la app cerrada,** las fuentes cargan una página de error. Hay que recargarlas.
- **`config.json` antiguo:** `server.js` convierte los 3 ambientes antiguos (`music.slots`) al perfil "Principal". No borres esa conversión.
- **Editar archivos con PowerShell:** `Set-Content` sin `-Encoding utf8` estropea las tildes. `Abrir.vbs` debe ir en ANSI (Windows-1252) para que se vean bien las tildes de sus mensajes.
- **No meter los Super Chats en listas que se recortan con el chat normal** (`history`, `all`): van en `importantes`.
- **Nunca arrancar la app desde la consola de Claude** (`Start-Process`/`cmd`): se muere al limpiarse la consola. Usar `explorer.exe Abrir.vbs`.
- **No volver a subir el retraso** entre peticiones ni bajar `queue` en `chat.html`: ese era el origen del "chat lento" y de los "comentarios que desaparecen".
- **Una fuente de OBS cargada con la app cerrada no revive sola:** hay que recargarla, o marcar en OBS «Actualizar navegador cuando la escena se active». El contador `OBS:` del panel lo delata.
- **El zoom de la letra** usa CSS `zoom` en el body. Los cálculos de posición (ventanitas, separador) dividen entre `Z`.

## Historial técnico
(La versión en palabras simples está en `CAMBIOS.md`.)

- **2026-12-09**:
  - Primera versión: lector sin API, panel, chat flotante, destacado y música con 3 ambientes.
  - Acceso directo con icono (tecla con ඕ); arranca sin ventanas y no se duplica; botón ⏻ Apagar.
  - Sistema de reparación: sección "AJUSTES DE YOUTUBE", aviso de salud, Diagnóstico y pruebas de formato.
  - Música: 20 espacios ampliables, volumen por espacio, carpeta detectada sola, perfiles; zona fija al lado del chat con separador arrastrable; barra compacta abajo.
  - Letra al 115 % con A−/A+; Enlaces, Probar y Diagnóstico en ventanitas.
  - Botones físicos (`/boton/...`) para Stream Deck o Touch Portal.
  - Regalos con Jewels (`giftMessageViewModel` → `regaloyt`). Corregida la falsa alarma roja con tipos desconocidos.
  - Un segundo clic quita el mensaje destacado.
  - Versiones (`Versiones.bat`) y comprobación completa (`tools/comprobar.js`).
  - **Velocidad y mensajes perdidos:**
    - El lector perdía 0 mensajes (comparado nombre a nombre con la ventana de YouTube). El retraso venía de esperar hasta 3 s entre peticiones: ahora espera 0,6–1 s (`YT.cliente.esperaMin` y `esperaMax`). La mediana bajó de 3,6 s a 2,2 s desde que el espectador envía.
    - `chat.html` tiraba los mensajes normales cuando había más de 6 en cola (salía 1 cada 300 ms). Ahora salen todos, repartidos en tics de 120 ms; solo se saltan si hay más de 40 en cola. Probado: 25 de golpe → 25 mostrados en 1,5 s.
  - **Beta pública 0.1.0-beta.1 (ඕ Directo):**
    - `app.json` guarda el nombre, la versión y el repositorio de GitHub (`usuario/repo`).
    - `tools/actualizar.js` busca versiones en GitHub Releases cada 30 min y al arrancar; el panel muestra la franja «Nueva versión». El botón descarga `*-actualizacion.zip`, guarda antes una versión de seguridad, copia los archivos (nunca `config.json`, `musica`, `versiones` ni `node`) y reinicia.
    - `tools/empaquetar.js` crea `dist/Directo-<v>-completo.zip` (con `node/node.exe`) y `-actualizacion.zip`. Falla si se cuela algo privado.
    - Los lanzadores (`Abrir.vbs` y los `.bat`) usan `node\node.exe` si existe. `Instalar.bat` desbloquea los archivos y crea el icono.
    - **Trampas encontradas:** Windows no guarda accesos directos con ඕ en el nombre (se crea con nombre simple y se renombra). Al reiniciar desde Node hay que usar `windowsVerbatimArguments` o cmd no encuentra node.exe.
    - **Para publicar:** sube el número en `app.json`, ejecuta `node tools/empaquetar.js` y crea el Release `v<versión>` con los dos zip (ver PUBLICAR.md).
  - **Publicada en GitHub** el 09-12 (https://github.com/Brumaup/directo). GitHub CLI portable está en `D:\Programas\GitHub CLI` con la sesión de Brumaup. **Para publicar un arreglo:** `node tools/publicar.js 0.1.0-beta.2 "nota"` (paquetes, Release y código de una vez). `actualizar.js` usa la API y, si se agota el límite de 60 consultas por hora, `releases.atom`.
  - **Super Chats que desaparecían a los ~10 min (10-12):** el servidor guardaba solo los últimos 400 mensajes mezclados, y el panel se rehace desde ahí cada vez que se reconecta. Con chat rápido, 400 mensajes son unos 10 min. Ahora `state.importantes` (todo lo que no es `chat`, hasta 1000) va aparte en `importantes.json` por `videoId`: sobrevive a reconectar y a reiniciar, y se vacía al conectar a otro directo. El panel usa `cargar(history, importantes)` y `recortar()` nunca quita importantes. Probado: 5 importantes + 600 chats → 5 tras recargar y 5 tras reiniciar.
  - **Pruebas completas (10-12):**
    - Arranque en frío desde el icono: ~6 s; abrirlo dos veces no duplica el servidor.
    - Directo real a 15,6 mensajes/s durante 3 min: 2815 mensajes, 15/15 importantes conservados al reconectar. Servidor: 0,8 % de CPU y 75 MB.
    - El panel pintaba mensaje a mensaje y estaba bloqueado el 39 % del tiempo. Ahora pinta en tandas cada 100 ms (`porPintar` y `pintarTanda`): 0 % bloqueado, sin filas repetidas. Chat de OBS: 0 %.
    - Instalación limpia + actualización simulada: los Super Chats se conservan.
  - **La app se cerró sola en pleno directo (10-12):** no fue un fallo de la app. Claude la había reiniciado desde su consola, que está dentro de un *job* de Windows: al limpiarse la consola, Windows mató la app sin dejar ningún error. **Regla:** arrancarla siempre con `explorer.exe Abrir.vbs` (o desde el icono), nunca con `Start-Process` ni `cmd` desde la consola de Claude. Además ahora hay `registro-errores.txt`: los errores inesperados se apuntan y la app sigue funcionando. Los mensajes `test-*` ya no se guardan entre los importantes.
  - **Destacar Super Chats antiguos (10-12):** `/api/feature` y `/boton/destacar-ultimo` buscaban solo en `history`. Ahora usan `buscarMensaje()`, que busca en `history` y en `importantes`.
  - **Documentación (10-12):** `CAMBIOS.md` y `REPARAR.md`; pasos de cada cambio y zonas 🟢🟡🔴 en este archivo. `registro-eventos.jsonl` se rota a `.old` al pasar de 5 MB (`rotarRegistro()`, cada 10 min y al arrancar).
  - **Destacado visible en una escena y no en otra (10-12):** una fuente cargada con la app cerrada se queda con una página de error, sin JS, hasta recargarla; las ya cargadas se reconectan solas (probado 8 s y 40 s). Las páginas de OBS se conectan con `/events?que=chat|destacado|musica`; el servidor las cuenta (`contarObs()`) y el panel lo muestra en `#obsInfo`. `destacado.html` se sincroniza con `hello` (muestra lo destacado o lo quita).
  - **Opciones y diseños (10-12):** `config.estilo` = {destacado:{diseno, nombre, texto}, chat:{diseno, tam}}; `POST /api/estilo` (con límites; `restablecer`) emite `{t:'estilo'}`; `hello` lleva `estilo` y `disenos`. `disenos()` lee `public/disenos/*.css` (cabecera `nombre:`/`para:`). Las páginas cargan el diseño en `<link id=diseno>` y ponen `body.d-<id>`. Ganchos para los diseños: `.nm`, `.tag` (`etiqueta()`), `.c0`–`.c4` (`colorDe()`), `.t-<tipo>` y `--dn`/`--dt`/`--s`. La vista previa (`?demo=1`) escucha `/events` sin `que` para no contar como fuente de OBS. El CSS se sirve con `charset=utf-8`.
  - **Nombres largos (10-12):** destacado: `.who .n` con `-webkit-line-clamp:2` y `.nm{min-width:0}`; `.chip` y `.av` con `flex:none` (el monto se partía letra a letra en flex). Chat: `corto(name, 30)` con `Array.from` (emojis) y `.chip{white-space:nowrap}`. Un diseño nuevo no debe quitar estas reglas.
  - **Encuestas (10-12):** YouTube manda `addBannerToLiveChatCommand` (`pollRenderer`) al aparecer, `updateLiveChatPollAction` con `voteRatio` cada ~1 s, y para quitarla se espera `removeBannerForLiveChatCommand.targetActionId` (= `liveChatPollId`; aún no visto en real). `leerEncuesta()` -> `{id, pregunta, autor, votos, votosTexto, opciones:[{texto,pct}]}`; los votos vienen como texto («415 votos», «1,2 mil»). Servidor: `state.encuesta` (+ `activa`, `oculta`, `fin`), `avisarEncuesta()` solo emite si cambia; 90 s sin votos = terminada; `/api/encuesta {mostrar}`, `/api/encuesta-prueba`. La encuesta de prueba no la pisa una real mientras dura y durante 30 s de resultado. `que=encuesta` en `contarObs` (el panel solo la enseña si hay fuente, nunca en rojo). Un fallo leyendo la encuesta va en `try` y no para el chat.

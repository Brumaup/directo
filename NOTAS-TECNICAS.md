# Notas técnicas (para quien toque el código)

**Léelo antes de cambiar nada.** Aquí está cómo encaja todo, por qué se hizo así y qué se rompe si tocas una pieza sin la otra.

## Regla de oro al cambiar algo
1. **Antes:** guarda una versión con `Versiones.bat` (opción 1) o con `node tools/versiones.js guardar "antes de X"`.
2. Haz el cambio.
3. **Después:**
   - reinicia la app: ⏻ Apagar y abrir el icono;
   - ejecuta `node tools/comprobar.js` (debe decir "Todo bien");
   - si tocaste el lector del chat, ejecuta además el Diagnóstico.
4. Si algo falla y no se arregla rápido, vuelve atrás con `Versiones.bat` (opción 2). Tus perfiles de música no se tocan.
5. Apunta el cambio en el **Historial** de abajo.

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
| `public/destacado.html` | Mensaje destacado para OBS. | — |
| `public/musica.html` | Reproductor invisible para OBS: 2 reproductores con fundido cruzado. Volumen = `out` (general × volumen del espacio), con curva v². | `server.js` → `musicState()` |
| `public/musica-control.html` | Solo redirige a `/?solo=musica` (compatibilidad con el panel antiguo de OBS). | — |
| `tools/` | `diagnostico.js`, `probar.js`, `comprobar.js`, `versiones.js`, `crear-acceso-directo.ps1`. | — |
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
- **No volver a subir el retraso** entre peticiones ni bajar `queue` en `chat.html`: ese era el origen del "chat lento" y de los "comentarios que desaparecen".
- **El zoom de la letra** usa CSS `zoom` en el body. Los cálculos de posición (ventanitas, separador) dividen entre `Z`.

## Historial de cambios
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
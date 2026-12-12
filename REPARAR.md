# ඕ Directo — Qué hacer si algo falla

Guía para el día a día. **No hace falta saber programar.**
Prueba los pasos en orden y para en cuanto se arregle.

---

## 🔴 El chat se detuvo / no llegan mensajes
1. Mira la franja de arriba del panel:
   - **«Chat pausado — X nuevos»** no es un fallo. Solo se detuvo el desplazamiento porque tenías el ratón encima. Haz clic en la franja.
   - Si sale un aviso **rojo o amarillo**, lee lo que dice.
2. Pulsa **Desconectar** y luego **Conectar** (el botón pone «✓ Conectado» cuando ya lo estás). No pierdes los Super Chats.
3. Si el panel no responde: pulsa **⏻ Apagar**, abre el icono **ඕ Directo** y pulsa **Conectar**.
4. Si sigue igual, haz doble clic en **`Diagnostico.bat`**. Crea `diagnostico.txt`: **pásaselo a Claude**, que con eso sabe exactamente qué falla.

## 🟡 En OBS no se ve el chat, el destacado o la música (o se ve en una escena y en otra no)
0. Mira arriba en el panel **«OBS: Chat N · Destacado N · Música N»**. Cada fuente que tengas en OBS suma 1. Si tienes el destacado en 2 escenas y pone 1, una de las dos está «muerta».
1. En OBS, clic derecho sobre la fuente → **Recargar** (o *Actualizar*).
2. Si abriste OBS antes que la app, las fuentes se quedan en blanco: abre la app y recárgalas.
3. **Para que no vuelva a pasar:** en las propiedades de cada fuente de navegador, marca **«Actualizar navegador cuando la escena se active»**. Así se recarga sola al cambiar de escena.
4. Panel acoplado en OBS en blanco: menú *Paneles* → ciérralo y vuelve a abrirlo.

## 🟡 Falta algún Super Chat o regalo en la columna
- Se guardan solos durante todo el directo, también si reconectas o reinicias la app.
- Se vacían **solo** al conectarte a **otro** directo.
- Si aun así falta alguno, díselo a Claude con la hora aproximada.

## 🟡 Sale «Hay un tipo de mensaje nuevo» (aviso amarillo)
- No es grave: YouTube estrenó algún tipo de mensaje y la app aún no sabe mostrarlo. Todo lo demás sigue funcionando.
- La app ya guardó un ejemplo en la carpeta `muestras-nuevas`. Díselo a Claude.

## 🔴 Después de un cambio algo va peor
Vuelve a la versión anterior, que funcionaba:
1. Pulsa **⏻ Apagar** en el panel.
2. Doble clic en **`Versiones.bat`**.
3. Mira la lista y elige **2** (volver a una versión anterior).
4. Escribe el número de la última versión que iba bien. La lista de cambios (`CAMBIOS.md`) dice qué trae cada número.
5. Abre el icono **ඕ Directo**.

Tu música, tus perfiles y tus ajustes **no se tocan** al volver atrás.

## 🟡 Las alertas automáticas no salen o no se oyen
1. En el panel, **⚡ Automático** tiene que estar marcado (sale el aviso naranja).
2. En OBS tiene que haber una fuente con el enlace de **Alertas** (🔗 Enlaces OBS → «Alertas», termina en `alertas.html`). **No** pongas el enlace del panel: se vería el panel entero en el directo.
3. Si sale pero **no se oye**: en esa fuente marca **«Controlar audio mediante OBS»** y mira en el mezclador que «Alertas» no esté silenciada.
4. Prueba con **⚙ Ajustes → ▶ Probar con un Super Chat**.
5. La primera alerta después de un rato sin ninguna puede tardar 1–2 segundos más: la voz se vuelve a abrir (se cierra sola para no gastar memoria).

## 🟡 Mi GIF o vídeo no sale en la alerta (o sale con fondo)
1. En *Opciones → Alertas automáticas → Imagen o vídeo de la alerta* mira que el tipo tenga archivo (o que lo tenga «Todas las alertas»).
2. **Sale con fondo negro o blanco:** el archivo no tiene transparencia. Los **MP4 y JPG siempre llevan fondo**; para que se vea con su forma usa PNG, WebP, GIF o **WebM con transparencia**.
3. **No se oye el vídeo:** marca «Sonido del vídeo» y, en OBS, «Controlar audio mediante OBS» en la fuente de Alertas.
4. **Va a tirones u OBS se pone lento:** casi siempre es un **GIF muy pesado**. Conviértelo a MP4 o WebM (pesa mucho menos) o bájale el tamaño.
5. Si sale la tarjeta sin el archivo, el archivo no se pudo abrir: vuelve a elegirlo.

## 🟡 Me sale el panel entero encima de la cámara
Pusiste en una fuente el enlace del **panel** (`localhost:3000/`, sin `.html`). Cámbialo en las propiedades de la fuente por el que toca (🔗 Enlaces OBS, apartado «Fuentes que ve el público»). El panel solo va en *Paneles → Paneles de navegador personalizados*.

## 🟡 Cambio la posición en 🎨 Opciones y en OBS no se mueve
Mira el enlace de esa fuente en OBS: si lleva `?pos=` o `&align=` detrás, **el enlace manda**. Déjalo solo como `http://localhost:3000/destacado.html` (o el que sea) y vuelve a probar. Si sigue igual, clic derecho en la fuente → **Actualizar**.
## 🟡 Tras una actualización, OBS sigue viéndose como antes
Selecciona la fuente en OBS y pulsa **Actualizar** (botón bajo la vista previa). Desde la versión 034 las fuentes se actualizan solas al reiniciar la app; solo las que tengan una versión más vieja necesitan este clic una vez.

## 🟡 No veo la zona de Música
Arriba, **🧩 Paneles** → marca **🎵 Música**.
## 🟡 La música no suena en el directo
1. En la fuente de música de OBS debe estar marcado **«Controlar audio mediante OBS»**.
2. En el mezclador de OBS, comprueba que esa fuente no esté silenciada.
3. Pulsa **Parar** y vuelve a pulsar el espacio.

---

## Qué NO tocar nunca a mano
| Archivo / carpeta | Por qué |
|---|---|
| `config.json` | Tus perfiles de música, la carpeta y el último enlace. Si se rompe, pierdes los espacios asignados. |
| `importantes.json` | Los Super Chats del directo actual. |
| `versiones/` | Tus copias de seguridad. |
| `node/` (solo en la crew) | El motor del programa. |
| Todo lo que termina en `.js` | Es el programa. Los cambios, mejor que los haga Claude. |

## Lo que sí puedes tocar sin miedo
- La carpeta **`musica/`**: añade o quita canciones cuando quieras.
- Los archivos **`registro-...`** y **`diagnostico.txt`**: se pueden borrar. La app los vuelve a crear.

## El chat de Kick (o de Twitch) dejó de llegar
1. Arriba, **Plataformas**. Mira el estado de Kick o Twitch.
2. **Kick:** pulsa **Reparar Kick**. Descarga la «receta» más reciente desde GitHub y vuelve a conectar. Si sigue sin ir, pulsa **Copiar informe** y mándalo: dice en qué paso falla.
3. **Twitch:** pulsa Desconectar y Conectar. Si dice «no existe», revisa el nombre del canal.
4. YouTube no se ve afectado: cada plataforma va por separado.

## Para pedirle un arreglo a Claude
Dile tres cosas:
1. **Qué pasó.**
2. **Cuándo**, con la hora aproximada.
3. **Qué estabas haciendo.**

Si puedes, añade una captura y el archivo `registro-errores.txt`. Con eso basta.

## Una fuente de OBS no coge el diseño, la voz no suena o la música no carga (y en el navegador sí va bien)
Casi siempre es que varias fuentes usan la misma dirección (`localhost:3000`) y OBS se queda sin conexiones.
1. En el panel, abre **🔗 Enlaces OBS** y copia el enlace de esa fuente: ya trae su propia dirección (`chat.localhost`, `destacado.localhost`, `alertas.localhost`, `encuesta.localhost`, `musica.localhost`).
2. En OBS, doble clic en la fuente → pega la dirección en **URL** → **Aceptar**.
3. Si la misma fuente está en dos escenas (por ejemplo el destacado), las dos pueden usar la misma dirección.
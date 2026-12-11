# ඕ Directo — Qué hacer si algo falla

Guía para el día a día. **No hace falta saber programar.**
Prueba los pasos en orden y para en cuanto se arregle.

---

## 🔴 El chat se detuvo / no llegan mensajes
1. Mira la franja de arriba del panel:
   - **«Chat pausado — X nuevos»** no es un fallo. Solo se detuvo el desplazamiento porque tenías el ratón encima. Haz clic en la franja.
   - Si sale un aviso **rojo o amarillo**, lee lo que dice.
2. Pulsa **Desconectar** y luego **Conectar**. No pierdes los Super Chats.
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

## Para pedirle un arreglo a Claude
Dile tres cosas:
1. **Qué pasó.**
2. **Cuándo**, con la hora aproximada.
3. **Qué estabas haciendo.**

Si puedes, añade una captura y el archivo `registro-errores.txt`. Con eso basta.

<p align="center"><img src="public/icono.png" width="120" alt="ඕ"></p>

<h1 align="center">ඕ Directo <sup>beta</sup></h1>

<p align="center">Chat y música para directos de <b>YouTube</b>, ligero y hecho para OBS.<br>
Gratis · Sin cuentas · Sin claves de API · Todo funciona en tu PC.</p>

---

> ⚠️ **Versión beta.** Funciona, pero aún se está probando. Si algo falla, avisa (pestaña *Issues*) y se arregla.

## Qué hace
- **Lee el chat de tu directo de YouTube**: pegas el enlace o tu `@canal` y listo, sin API ni cuotas.
- **Chat flotante para OBS**: minimalista y transparente, con colores para Super Chats, miembros, mods y regalos.
- **Destacar mensajes**: un clic en el panel lo saca en grande en tu directo; otro clic lo quita.
- **Filtros**: Super Chats, miembros, mods, preguntas y buscador.
- **Música de fondo**: 20 espacios o más, cada uno con su volumen, fundidos suaves, perfiles guardados y atajos de teclado.
- **Botones físicos**: Stream Deck, Touch Portal... (una dirección web por acción).
- **Se repara fácil**: aviso cuando YouTube cambia algo, diagnóstico de un clic y copias de seguridad.
- **Se actualiza sola**: cuando sale una versión nueva, el panel la ofrece con un botón.

## Instalar (Windows)
1. Ve a **[Releases](../../releases)** y descarga **`Directo-…-completo.zip`**.
2. Descomprímelo donde quieras, por ejemplo en `Documentos\Directo`.
3. Doble clic en **`Instalar.bat`**: crea el icono **ඕ Directo** en el escritorio.
4. Abre ese icono. Se abre el panel.

No hace falta instalar nada más: Node.js ya viene dentro.

## Usar con OBS
En el panel, pulsa **🔗 Enlaces OBS** y añade cada enlace en OBS como **fuente de navegador**:

| Fuente | Tamaño | Nota |
|---|---|---|
| Chat flotante | 450 × 900 | |
| Mensaje destacado | 1920 × 1080 | |
| Música | cualquiera | Marca **«Controlar audio mediante OBS»** |

El panel se puede acoplar dentro de OBS: *Paneles → Paneles de navegador personalizados* → `http://localhost:3000/`.

Más detalles en [LEEME.md](LEEME.md).

## Música
Pulsa **Abrir carpeta** en la zona MÚSICA y mete tus canciones. Usa **música libre de derechos**, como StreamBeats o la Biblioteca de audio de YouTube: la música con copyright puede silenciar tu directo o darte un aviso.

## Aviso
Proyecto personal y gratuito. **No está afiliado, respaldado ni patrocinado por YouTube ni Google.** Lee el chat público del directo igual que la ventana emergente del chat de YouTube. Úsalo bajo tu responsabilidad y respetando las normas de YouTube.

## Licencia
[MIT](LICENSE): úsalo, modifícalo y compártelo libremente.
**ඕ** es la marca del autor.

# Diseños para OBS (chat flotante y mensaje destacado)

Cada archivo `.css` de esta carpeta es un diseño. **Para añadir uno nuevo, deja aquí su `.css`**: aparece solo en el panel, en **🎨 Opciones**, sin reiniciar nada.
El número del principio del nombre (`2-neon.css`) marca el orden en la lista. El diseño 1 (Clásico) es el de serie y no tiene archivo.

## Primera línea obligatoria
```css
/* nombre: Mi diseño | para: ambos */
```
`para` puede ser:
- `chat`: solo el chat flotante;
- `destacado`: solo el mensaje destacado;
- `ambos`.

## Qué se puede pintar
**Chat flotante**, cada mensaje es un `.m`:
- `.nm`: bloque del nombre, con la ★ de miembro;
- `.n`: el nombre;
- `.t`: el texto;
- `.chip`: el importe de un Super Chat;
- `.paid`: el mensaje es un Super Chat;
- `.ev`: el mensaje es un miembro nuevo o un regalo;
- `.member`, `.mod`, `.owner`: rol de quien escribe.

**Destacado**, la tarjeta es un `.card`:
- `.tag`: etiqueta del tipo («★ SUPER CHAT», «★ MIEMBRO // 27 MESES»…). Está oculta salvo que el diseño la muestre;
- `.who`: fila del nombre;
- `.nm` / `.n`: el nombre;
- `.chip`: el importe;
- `.t`: el texto;
- `.t-superchat`, `.t-member`, `.t-milestone`, `.t-gift`, `.t-regaloyt`, `.t-chat`: el tipo de mensaje.

**Encuesta** (`encuesta.html`): usa el diseño del destacado. La tarjeta es `.card.t-encuesta` (`.final` cuando ha terminado) y contiene:
- `.tag`: «📊 ENCUESTA» o «📊 RESULTADO»;
- `.q`: la pregunta;
- `.op.c0`…`.c4`: cada opción, con `.tx` (texto), `.pc` (porcentaje) y `.bar i` (la barra);
- `.gana`: la opción ganadora al terminar;
- `.pie`: los votos.

Para la encuesta, pon tus reglas en un bloque `/* ---------- encuesta ---------- */` empezando por `.t-encuesta`. Puedes revisarlo con `/encuesta.html?demo=1` (encuesta en curso) y `?demo=2` (resultado).

**Colores por persona:** `.c0` … `.c4`. Cada persona cae siempre en la misma clase; el diseño elige la paleta.

**Variables que hay que respetar** para que funcionen los tamaños del panel:
- `--s`: escala general;
- `--dn`: nombre y monto del destacado;
- `--dt`: texto del destacado;
- `--c` y `--k`: color del nivel del Super Chat y su texto.
- `.card.pago` (Super Chat, sticker, regalo de YouTube) y `.card.miem` (miembro, aniversario, regalos de membresías): pinta **toda la tarjeta** con `var(--c)` y la letra con `var(--k)`. Define el color de miembro de tu diseño con `.card.miem{--mc:#…;--mk:#…}` (uno que no uses ni en el chat ni en los niveles). Mira el bloque «color según lo que es» al final de cualquier diseño.

## Reglas para que no cargue el PC
- Solo CSS: sin imágenes pesadas ni tipografías descargadas, porque la app funciona sin internet.
- Para las decoraciones, mejor `box-shadow`, degradados y `::before` / `::after`.
- Nada de animaciones continuas: solo la entrada y la salida de los mensajes.

## Comprobar nombres largos
Antes de dar por bueno un diseño, pruébalo con un nombre de 100 letras sin espacios y con la letra al máximo. El nombre no debe pasar de 2 líneas y el monto no debe partirse. No quites `flex:none` ni `white-space:nowrap` del `.chip`.
## Tarjeta de donación (opcional)
Super Chats, miembros y regalos llevan la clase `.don` (en el destacado y las alertas: `.card.don`; en el chat: `.m.don`). Puedes cambiar:
- la foto grande: `.don .dav .avg, .don .dav .ini` (y en el chat `.m.don .avw .avd, .m.don .avw .ini`);
- las estrellitas: `.fx i::before, .fx i:nth-child(n)::before { content: '★' }` y su color con `--fc`.
Prueba siempre con un nombre de 100 letras y la letra y la foto al máximo.
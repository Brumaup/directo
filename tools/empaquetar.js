// Crea los paquetes para publicar en GitHub (Releases):
//   dist/Directo-<versión>-completo.zip       → para instalar por primera vez (incluye Node, no hay que instalar nada)
//   dist/Directo-<versión>-actualizacion.zip  → solo el programa; lo usa el botón "Actualizar ahora"
// Uso: node tools/empaquetar.js
// Nunca incluye datos personales: ni config.json, ni música, ni registros, ni copias, ni las imágenes/vídeos de las alertas.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const APP = path.join(__dirname, '..');
const DIST = path.join(APP, 'dist');
const ARCHIVOS = ['server.js', 'youtube.js', 'twitch.js', 'kick.js', 'kick-receta.json', 'alertas.js', 'app.json', 'public', 'tools', 'tests', 'Abrir.vbs', 'Iniciar.bat', 'Instalar.bat',
  'Diagnostico.bat', 'Versiones.bat', 'LEEME.md', 'NOTAS-TECNICAS.md', 'README.md', 'LICENSE', 'CAMBIOS.md', 'REPARAR.md', 'icono.ico', 'musica/LEEME.txt'];
const PROHIBIDO = /config\.json$|importantes\.json$|registro-|diagnostico\.txt$|muestras-nuevas|versiones[\\/]|alertas-media[\\/]|voz-tmp[\\/]|\.(mp3|ogg|wav|m4a|aac|flac|opus)$/i;

const info = JSON.parse(fs.readFileSync(path.join(APP, 'app.json'), 'utf8'));
const v = info.version;
function copiar(src, dst) {
  if (fs.statSync(src).isDirectory()) { for (const f of fs.readdirSync(src)) copiar(path.join(src, f), path.join(dst, f)); return; }
  if (PROHIBIDO.test(src)) throw new Error('Se iba a incluir un archivo privado: ' + src);
  fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst);
}
function zip(carpeta, destino) {
  if (fs.existsSync(destino)) fs.rmSync(destino);
  execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${carpeta}' -DestinationPath '${destino}' -CompressionLevel Optimal`], { stdio: 'inherit' });
}

fs.rmSync(DIST, { recursive: true, force: true });
const stage = path.join(DIST, 'tmp', 'Directo');
for (const f of ARCHIVOS) copiar(path.join(APP, f), path.join(stage, f));
// app.json publicado: sin el repo personal no pasa nada (se conserva el del usuario al actualizar)
const zAct = path.join(DIST, `Directo-${v}-actualizacion.zip`);
zip(stage, zAct);
// Node portátil (el mismo que se usa aquí)
fs.mkdirSync(path.join(stage, 'node'), { recursive: true });
fs.copyFileSync(process.execPath, path.join(stage, 'node', 'node.exe'));
fs.copyFileSync(path.join(__dirname, 'licencias', 'node-LICENSE.txt'), path.join(stage, 'node', 'LICENSE.txt'));   // aviso de licencia de Node.js (obligatorio al repartirlo)
const zCom = path.join(DIST, `Directo-${v}-completo.zip`);
zip(stage, zCom);
fs.rmSync(path.join(DIST, 'tmp'), { recursive: true, force: true });

const mb = f => (fs.statSync(f).size / 1048576).toFixed(1) + ' MB';
console.log(`\n✔ Paquetes de ${info.nombre} ${v}:\n  ${path.basename(zCom)}  (${mb(zCom)})\n  ${path.basename(zAct)}  (${mb(zAct)})\n  en ${DIST}`);

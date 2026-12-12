// Copias de seguridad del programa ("versiones"), sin instalar nada.
//   node tools/versiones.js guardar "qué cambió"   -> guarda una copia del código ahora
//   node tools/versiones.js lista                  -> muestra las versiones guardadas
//   node tools/versiones.js restaurar 3            -> vuelve a la versión 3
// Al restaurar, primero se guarda automáticamente el estado actual (por si acaso).
// Se guarda solo el programa: NO la música, los registros ni tus perfiles de música (config.json
// se copia en la versión, pero restaurar no lo toca para no perder tus canciones asignadas).
'use strict';
const fs = require('fs');
const path = require('path');

const APP = path.join(__dirname, '..');
const DIR = path.join(APP, 'versiones');
const INCLUIR = ['server.js', 'youtube.js', 'twitch.js', 'kick.js', 'kick-receta.json', 'alertas.js', 'app.json', 'Instalar.bat', 'Versiones.bat', 'README.md', 'LICENSE', 'CAMBIOS.md', 'REPARAR.md', 'PUBLICAR.md', '.gitignore', 'public', 'tools', 'tests', 'Abrir.vbs', 'Iniciar.bat', 'Diagnostico.bat', 'LEEME.md', 'NOTAS-TECNICAS.md', 'icono.ico', 'config.json'];
const NO_RESTAURAR = ['config.json'];

function copiar(src, dst) {
  if (!fs.existsSync(src)) return;
  if (fs.statSync(src).isDirectory()) { fs.mkdirSync(dst, { recursive: true }); for (const f of fs.readdirSync(src)) copiar(path.join(src, f), path.join(dst, f)); }
  else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}
function lista() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR).filter(d => /^\d{3} /.test(d)).sort();
}
function guardar(nota) {
  const n = String(lista().length + 1).padStart(3, '0');
  const fecha = new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', 'h');
  const limpia = String(nota || 'sin nota').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  const dst = path.join(DIR, `${n} ${fecha} - ${limpia}`);
  for (const f of INCLUIR) copiar(path.join(APP, f), path.join(dst, f));
  return path.basename(dst);
}
function restaurar(num) {
  const v = lista().find(d => d.startsWith(String(num).padStart(3, '0') + ' '));
  if (!v) throw new Error('No existe la versión ' + num);
  const seguridad = guardar('copia automática antes de volver a la ' + num);
  for (const f of INCLUIR) {
    if (NO_RESTAURAR.includes(f)) continue;
    const src = path.join(DIR, v, f);
    if (!fs.existsSync(src)) continue;
    if (fs.statSync(src).isDirectory()) fs.rmSync(path.join(APP, f), { recursive: true, force: true });
    copiar(src, path.join(APP, f));
  }
  return { v, seguridad };
}

module.exports = { guardar, lista, restaurar };

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  try {
    if (cmd === 'guardar') console.log('✔ Guardada: ' + guardar(arg));
    else if (cmd === 'restaurar') { const r = restaurar(arg); console.log('✔ Vuelto a: ' + r.v + '\n  (el estado anterior quedó guardado como: ' + r.seguridad + ')\n  Cierra la app con ⏻ Apagar y ábrela otra vez para usar esta versión.'); }
    else { const l = lista(); console.log(l.length ? 'Versiones guardadas:\n  ' + l.join('\n  ') : 'Aún no hay versiones guardadas.'); }
  } catch (e) { console.log('✘ ' + e.message); process.exitCode = 1; }
}

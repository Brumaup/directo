// Actualizaciones desde GitHub (Releases).
// - comprobar(): mira si hay una versión más nueva publicada (incluye betas).
// - aplicar():   descarga el paquete "-actualizacion.zip", guarda una versión de seguridad,
//                copia los archivos nuevos (sin tocar música, perfiles ni copias) y reinicia la app.
// El repositorio se indica en app.json → "repo": "usuario/nombre-del-repo".
// Para probar sin GitHub: variable ACTUALIZAR_URL = dirección de un JSON con el mismo formato que la API.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const APPDIR = path.join(__dirname, '..');
const NO_TOCAR = new Set(['config.json', 'musica', 'versiones', 'node', 'muestras-nuevas', 'registro-eventos.jsonl', 'registro-servidor.txt', 'diagnostico.txt']);
const leerApp = () => JSON.parse(fs.readFileSync(path.join(APPDIR, 'app.json'), 'utf8'));

// "0.1.0-beta.2" -> comparable
function parse(v) {
  const m = String(v || '').replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([\w.]+))?/);
  if (!m) return null;
  return { n: [+m[1], +m[2], +m[3]], pre: m[4] ? m[4].split('.').map(x => (/^\d+$/.test(x) ? +x : x)) : [] };
}
function mayor(a, b) { // ¿a es más nueva que b?
  const A = parse(a), B = parse(b); if (!A || !B) return false;
  for (let i = 0; i < 3; i++) if (A.n[i] !== B.n[i]) return A.n[i] > B.n[i];
  if (!A.pre.length || !B.pre.length) return !A.pre.length && B.pre.length > 0; // la final gana a la beta
  for (let i = 0; i < Math.max(A.pre.length, B.pre.length); i++) {
    const x = A.pre[i], y = B.pre[i];
    if (x === undefined) return false; if (y === undefined) return true;
    if (x !== y) return typeof x === typeof y ? x > y : typeof x === 'number' ? false : true;
  }
  return false;
}

async function comprobar() {
  const app = leerApp();
  const url = process.env.ACTUALIZAR_URL || (app.repo ? `https://api.github.com/repos/${app.repo}/releases?per_page=10` : '');
  if (!url) return { estado: 'sinRepo', actual: app.version };
  const r = await fetch(url, { headers: { 'user-agent': 'directo-app', accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error('GitHub respondió ' + r.status);
  const rel = (await r.json()).filter(x => !x.draft).sort((a, b) => (mayor(a.tag_name, b.tag_name) ? -1 : 1))[0];
  if (!rel) return { estado: 'alDia', actual: app.version };
  const zip = (rel.assets || []).find(a => /-actualizacion\.zip$/i.test(a.name)) || (rel.assets || []).find(a => /\.zip$/i.test(a.name));
  const version = rel.tag_name.replace(/^v/i, '');
  if (!mayor(version, app.version)) return { estado: 'alDia', actual: app.version };
  return { estado: 'nueva', actual: app.version, version, notas: (rel.body || '').slice(0, 1500), pagina: rel.html_url, zip: zip && zip.browser_download_url };
}

function copiar(src, dst) {
  if (fs.statSync(src).isDirectory()) { fs.mkdirSync(dst, { recursive: true }); for (const f of fs.readdirSync(src)) copiar(path.join(src, f), path.join(dst, f)); }
  else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}

async function aplicar(info) {
  if (!info || !info.zip) throw new Error('Esa versión no tiene paquete de actualización.');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'directo-act-'));
  const zipFile = path.join(tmp, 'act.zip');
  const r = await fetch(info.zip, { headers: { 'user-agent': 'directo-app' } });
  if (!r.ok) throw new Error('No se pudo descargar la actualización (' + r.status + ')');
  fs.writeFileSync(zipFile, Buffer.from(await r.arrayBuffer()));
  const out = path.join(tmp, 'x');
  execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zipFile}' -DestinationPath '${out}' -Force`], { windowsHide: true });
  // la raíz es la carpeta que contiene server.js
  let root = out;
  if (!fs.existsSync(path.join(root, 'server.js'))) { const sub = fs.readdirSync(out).map(d => path.join(out, d)).find(d => fs.existsSync(path.join(d, 'server.js'))); if (!sub) throw new Error('El paquete no parece de esta app.'); root = sub; }
  const nueva = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  // copia de seguridad antes de tocar nada
  const { guardar } = require('./versiones');
  const seguridad = guardar('antes de actualizar a ' + nueva.version);
  // conservar el repo configurado por el usuario si el paquete no trae uno
  const repoActual = leerApp().repo;
  for (const f of fs.readdirSync(root)) if (!NO_TOCAR.has(f)) copiar(path.join(root, f), path.join(APPDIR, f));
  if (!nueva.repo && repoActual) { nueva.repo = repoActual; fs.writeFileSync(path.join(APPDIR, 'app.json'), JSON.stringify(nueva, null, 2)); }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  return { version: nueva.version, seguridad };
}

// Arranca una app nueva un par de segundos después de que esta se cierre
function reiniciar() {
  const cmd = `ping -n 3 127.0.0.1 >nul & "${process.execPath}" server.js > registro-servidor.txt 2>&1`;
  // windowsVerbatimArguments: sin esto Node escapa las comillas como \" y cmd no encuentra node.exe
  spawn('cmd', ['/d', '/s', '/c', `"${cmd}"`], { cwd: APPDIR, detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true }).unref();
  setTimeout(() => process.exit(0), 300);
}

module.exports = { comprobar, aplicar, reiniciar, mayor };

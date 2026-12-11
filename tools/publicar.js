// Publica una versión nueva en GitHub de una vez: paquetes + Release + código.
// Uso:  node tools/publicar.js 0.1.0-beta.2 "Qué se arregló (primera línea = la que ve la crew en el aviso)"
// Necesita GitHub CLI con sesión iniciada (D:\Programas\GitHub CLI\bin\gh.exe o "gh" en el PATH).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const APP = path.join(__dirname, '..');
const GH = fs.existsSync('D:/Programas/GitHub CLI/bin/gh.exe') ? 'D:/Programas/GitHub CLI/bin/gh.exe' : 'gh';
const [version, ...nota] = process.argv.slice(2);
if (!version || !nota.length) { console.log('Uso: node tools/publicar.js <versión> "nota"'); process.exit(1); }

const appFile = path.join(APP, 'app.json');
const info = JSON.parse(fs.readFileSync(appFile, 'utf8'));
const { mayor } = require('./actualizar');
if (!mayor(version, info.version)) { console.log(`La versión ${version} no es mayor que la actual (${info.version}).`); process.exit(1); }
if (!info.repo) { console.log('Falta "repo" en app.json'); process.exit(1); }

// 1. subir el número y empaquetar
info.version = version;
fs.writeFileSync(appFile, JSON.stringify(info, null, 2) + '\n');
execFileSync(process.execPath, [path.join(__dirname, 'empaquetar.js')], { stdio: 'inherit' });
const dist = path.join(APP, 'dist');
const zips = [`Directo-${version}-completo.zip`, `Directo-${version}-actualizacion.zip`].map(f => path.join(dist, f));

// 2. Release
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'publicar-'));
const notas = path.join(tmp, 'notas.md');
fs.writeFileSync(notas, `${nota.join(' ')}\n\n**¿Ya tienes la app?** Te saldrá el aviso «Nueva versión» en el panel: pulsa **Actualizar ahora**.\n\n**¿Instalación nueva?** Descarga *Directo-${version}-completo.zip*, descomprímelo y haz doble clic en **Instalar.bat**.\n`);
const pre = /-/.test(version) ? ['--prerelease'] : ['--latest'];
execFileSync(GH, ['release', 'create', 'v' + version, '--repo', info.repo, '--title', `${info.nombre} ${version}`, '--notes-file', notas, ...pre, ...zips], { stdio: 'inherit' });

// 3. código (un commit, sin git)
const src = path.join(tmp, 'src');
execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zips[1]}' -DestinationPath '${src}'`]);
const root = path.join(src, 'Directo');
fs.copyFileSync(path.join(APP, '.gitignore'), path.join(root, '.gitignore'));
const token = execFileSync(GH, ['auth', 'token']).toString().trim();
const api = async (method, url, body) => {
  const r = await fetch(`https://api.github.com/repos/${info.repo}${url}`, { method, headers: { authorization: 'Bearer ' + token, 'user-agent': 'directo', accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${url} → ${r.status} ${j.message || ''}`);
  return j;
};
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(p); } })(root);
(async () => {
  const parent = (await api('GET', '/git/ref/heads/main')).object.sha;
  const tree = [];
  for (const f of files) {
    const b = await api('POST', '/git/blobs', { content: fs.readFileSync(f).toString('base64'), encoding: 'base64' });
    tree.push({ path: path.relative(root, f).split(path.sep).join('/'), mode: '100644', type: 'blob', sha: b.sha });
  }
  const t = await api('POST', '/git/trees', { tree });   // árbol completo: lo borrado aquí también se borra allí
  const c = await api('POST', '/git/commits', { message: `${info.nombre} ${version} — ${nota.join(' ')}`, tree: t.sha, parents: [parent] });
  await api('PATCH', '/git/refs/heads/main', { sha: c.sha });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\n✔ Publicada ${version}: https://github.com/${info.repo}/releases/tag/v${version}\n  A la crew le saldrá el aviso en menos de 30 min (o al abrir la app).`);
})().catch(e => { console.error('ERROR al subir el código:', e.message, '\n(El Release ya está publicado; el aviso funcionará igual.)'); process.exit(1); });

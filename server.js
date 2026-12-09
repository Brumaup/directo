// ඕ Directo — servidor: lee el chat de YouTube y lo reparte al panel y a OBS; música y botones.
// Sin dependencias: solo Node.js.   Uso:  node server.js   (puerto 3000)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { YouTubeChat, PASOS } = require('./youtube');
const { diagnosticar } = require('./tools/diagnostico');
const actualizador = require('./tools/actualizar');

const PORT = Number(process.env.PORT || 3000);
const PASSWORD = process.env.PANEL_PASSWORD || '';          // opcional (obligatorio en la nube)
const PUBLIC = path.join(__dirname, 'public');
const CONFIG = path.join(__dirname, 'config.json');
const HISTORY = 400;
const APP = JSON.parse(fs.readFileSync(path.join(__dirname, 'app.json'), 'utf8'));   // nombre, versión, repo de GitHub

// ------------------------------------------------------------------ estado
let config = {};
try { config = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch {}
const saveConfig = () => fs.writeFile(CONFIG, JSON.stringify(config, null, 2), () => {});

const state = { status: { state: 'idle' }, featured: null, history: [] };

// ------------------------------------------------------------------ música
// Las canciones van en una carpeta (por defecto "musica", se puede cambiar desde el panel).
// Se detectan solas, también en subcarpetas. Formatos: mp3, ogg, wav, m4a, aac, flac, opus.
// Perfiles: cada perfil guarda sus espacios (nombre + canción + volumen propio).
const AUDIO_EXT = /\.(mp3|ogg|wav|m4a|aac|flac|opus)$/i;
const SLOT_COLORS = ['#2ecc71', '#7c9cff', '#ff5f56', '#f5b041', '#c39bd3', '#48c9b0', '#f1948a', '#5dade2', '#f7dc6f', '#a3e4d7'];
const NUM_SLOTS = 20, MAX_SLOTS = 60;
const emptySlot = () => ({ name: '', track: '', vol: 1 });
const nombreDe = track => path.basename(track).replace(/\.[^.]+$/, '');

config.music = Object.assign({ volume: 0.35, fade: 2 }, config.music || {});
if (!config.musicDir) config.musicDir = path.join(__dirname, 'musica');
fs.mkdirSync(config.musicDir, { recursive: true });
if (!config.perfiles) {   // primera vez: pasar los 3 ambientes antiguos al perfil "Principal"
  const slots = Array.from({ length: NUM_SLOTS }, emptySlot);
  Object.entries(config.music.slots || { normal: '', serio: '', enfrentamiento: '' }).forEach(([k, v], i) => {
    if (i < NUM_SLOTS) slots[i] = { name: k[0].toUpperCase() + k.slice(1), track: v || '', vol: 1 };
  });
  config.perfiles = { Principal: slots }; config.perfil = 'Principal';
  delete config.music.slots;
}
if (!config.perfiles[config.perfil]) config.perfil = Object.keys(config.perfiles)[0];
const slots = () => config.perfiles[config.perfil];

let trackCache = null;
function listTracks() {
  if (trackCache) return trackCache;
  const out = [], root = config.musicDir;
  (function walk(dir, depth) {
    let items = []; try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const it of items) {
      const full = path.join(dir, it.name);
      if (it.isDirectory() && depth < 3) walk(full, depth + 1);
      else if (AUDIO_EXT.test(it.name)) out.push(path.relative(root, full).split(path.sep).join('/'));
    }
  })(root, 0);
  return trackCache = out.sort((a, b) => a.localeCompare(b, 'es'));
}
// Vigilar la carpeta: si añades o quitas canciones, el panel se actualiza solo
let watcher, watchT;
function watchMusic() {
  try { watcher && watcher.close(); } catch {}
  try { watcher = fs.watch(config.musicDir, { recursive: true }, () => { clearTimeout(watchT); watchT = setTimeout(() => { trackCache = null; broadcast({ t: 'music', s: musicState() }); }, 600); }); } catch {}
}
watchMusic();

state.music = { track: '', playing: false, volume: config.music.volume, fade: config.music.fade, slot: -1, n: 0 };
function musicState() {
  const m = state.music, s = slots();
  const slotVol = m.slot >= 0 && s[m.slot] && s[m.slot].track === m.track ? s[m.slot].vol : 1;
  return { ...m, out: m.volume * slotVol, perfil: config.perfil, perfiles: Object.keys(config.perfiles),
    slots: s.map((x, i) => ({ ...x, color: SLOT_COLORS[i % SLOT_COLORS.length], label: x.name || (x.track ? nombreDe(x.track) : '') })),
    tracks: listTracks(), dir: config.musicDir };
}
function setMusic(patch) {
  Object.assign(state.music, patch, { n: state.music.n + 1 });
  config.music.volume = state.music.volume; config.music.fade = state.music.fade;
  saveConfig();
  broadcast({ t: 'music', s: musicState() });
}
function musicAction(body) {
  const tracks = listTracks(), s = slots(), i = Number(body.slot);
  const needSlot = () => { if (!(i >= 0 && i < s.length)) throw new Error('Ese espacio no existe'); };
  const perfilName = v => { const n = String(v || '').trim().slice(0, 40); if (!n) throw new Error('Falta el nombre del perfil'); return n; };
  switch (body.action) {
    case 'play': {   // body.slot (número de espacio) o body.track (archivo suelto)
      if (body.track != null) {
        if (!tracks.includes(body.track)) throw new Error('No existe esa canción');
        return setMusic({ track: body.track, slot: -1, playing: true });
      }
      needSlot();
      if (!s[i].track) throw new Error('Ese espacio no tiene canción');
      if (!tracks.includes(s[i].track)) throw new Error('La canción de ese espacio ya no está en la carpeta');
      return setMusic({ track: s[i].track, slot: i, playing: true });
    }
    case 'stop': return setMusic({ playing: false });
    case 'volume': return setMusic({ volume: Math.max(0, Math.min(1, Number(body.volume) || 0)) });
    case 'fade': return setMusic({ fade: Math.max(0, Math.min(10, Number(body.fade) || 0)) });
    case 'slotvol': needSlot(); s[i].vol = Math.max(0, Math.min(1.5, Number(body.vol) || 0)); return setMusic({});
    case 'assign':
      needSlot();
      if (body.track && !tracks.includes(body.track)) throw new Error('No existe esa canción');
      s[i].track = body.track || '';
      if (state.music.slot === i && state.music.playing) state.music.playing = false;
      return setMusic({});
    case 'rename': needSlot(); s[i].name = String(body.name || '').trim().slice(0, 30); return setMusic({});
    case 'clear': needSlot(); s[i] = emptySlot(); if (state.music.slot === i) state.music.playing = false; return setMusic({});
    case 'addslots': { const n = Math.min(MAX_SLOTS - s.length, 4); for (let k = 0; k < n; k++) s.push(emptySlot()); return setMusic({}); }
    case 'refresh': trackCache = null; return setMusic({});
    // perfiles
    case 'perfil': if (!config.perfiles[body.name]) throw new Error('No existe ese perfil'); config.perfil = body.name; return setMusic({ playing: false, slot: -1 });
    case 'perfilNuevo': {
      const n = perfilName(body.name); if (config.perfiles[n]) throw new Error('Ya hay un perfil con ese nombre');
      config.perfiles[n] = body.copiar ? s.map(x => ({ ...x })) : Array.from({ length: NUM_SLOTS }, emptySlot);
      config.perfil = n; return setMusic({ playing: false, slot: -1 });
    }
    case 'perfilRenombrar': {
      const n = perfilName(body.name); if (config.perfiles[n]) throw new Error('Ya hay un perfil con ese nombre');
      const o = {}; for (const [k, v] of Object.entries(config.perfiles)) o[k === config.perfil ? n : k] = v;
      config.perfiles = o; config.perfil = n; return setMusic({});
    }
    case 'perfilBorrar': {
      if (Object.keys(config.perfiles).length < 2) throw new Error('No puedes borrar el único perfil');
      delete config.perfiles[config.perfil]; config.perfil = Object.keys(config.perfiles)[0];
      return setMusic({ playing: false, slot: -1 });
    }
    // carpeta
    case 'carpeta': {
      const dir = path.resolve(String(body.dir || '').trim().replace(/^"|"$/g, ''));
      if (!body.dir || !fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error('Esa carpeta no existe');
      config.musicDir = dir; trackCache = null; watchMusic(); return setMusic({ playing: false });
    }
    case 'abrirCarpeta': require('child_process').spawn('explorer.exe', [config.musicDir], { detached: true, stdio: 'ignore' }).unref(); return;
    default: throw new Error('Acción desconocida');
  }
}const clients = new Set();   // { res, role }

function send(res, obj) { res.write(`data: ${JSON.stringify(obj)}\n\n`); }
function broadcast(obj, role) { for (const c of clients) if (!role || c.role === role) send(c.res, obj); }

function addMessage(m) {
  state.history.push(m);
  if (state.history.length > HISTORY) state.history.shift();
  broadcast({ t: 'msg', m });
}

const yt = new YouTubeChat({
  onMessage: addMessage,
  onDelete: id => {
    state.history = state.history.filter(m => m.id !== id);
    if (state.featured?.id === id) { state.featured = null; broadcast({ t: 'unfeature' }); }
    broadcast({ t: 'del', id });
  },
  // Copia de los eventos especiales (Super Chats, miembros, regalos...) tal como llegan,
  // para revisar el formato real. Archivo: registro-eventos.jsonl
  onRaw: (kind, item) => fs.appendFile(path.join(__dirname, 'registro-eventos.jsonl'),
    JSON.stringify({ at: new Date().toISOString(), kind, item }) + '\n', () => {}),
  onStatus: s => { state.status = s; broadcast({ t: 'status', s }); console.log('[estado]', s.state, s.title || s.error || ''); },
  onHealth: h => updateHealth(h),
});

// ------------------------------------------------------------- salud del lector
// Resume si el chat se está leyendo bien, para el aviso del panel.
state.salud = { nivel: 'ok', texto: '' };
function verdict(h) {
  if (h.pasoError && h.fallosSeguidos === 0 && state.status.state === 'error')
    return { nivel: 'roto', texto: 'No se pudo conectar: falló el paso "' + (PASOS[h.pasoError] || h.pasoError) + '".' };
  if (h.fallosSeguidos >= 3)
    return { nivel: 'roto', texto: 'No llegan mensajes de YouTube (' + h.fallosSeguidos + ' fallos seguidos: ' + h.ultimoError + ').' };
  if (h.problemas >= 5 && h.problemas > h.mensajes * 0.2)
    return { nivel: 'roto', texto: 'Llegan mensajes pero no se entienden bien: ' + h.ultimoProblema + '. Puede que YouTube haya cambiado algo.' };
  const desc = Object.keys(h.desconocidos);
  if (desc.length) return { nivel: 'aviso', texto: 'Llegó un tipo de mensaje nuevo que la app aún no muestra (' + desc.join(', ') + '). Se guardó un ejemplo para añadirlo.' };
  if (h.problemas) return { nivel: 'aviso', texto: 'Algún mensaje no se entendió del todo: ' + h.ultimoProblema };
  if (h.avisos.length) return { nivel: 'aviso', texto: h.avisos[0] };
  return { nivel: 'ok', texto: '' };
}
function updateHealth(h) {
  const v = verdict(h);
  if (v.nivel !== state.salud.nivel || v.texto !== state.salud.texto) {
    state.salud = v; broadcast({ t: 'salud', s: v }, 'panel');
    if (v.nivel !== 'ok') console.log('[salud]', v.nivel, v.texto);
  }
}

async function connect(input) {
  state.history = [];
  broadcast({ t: 'clear' });
  try { await yt.start(input); config.lastInput = input; saveConfig(); }
  catch (e) {
    state.status = { state: 'error', error: e.message, pista: e.pista || '' }; broadcast({ t: 'status', s: state.status });
    if (e.paso && !['enlace', 'canal', 'sinChat'].includes(e.paso)) updateHealth(yt.health);
    throw e;
  }
}

// ------------------------------------------------------------- mensajes de prueba
let testN = 0;
function testMessage(type) {
  const names = ['Lucía_G', 'DarkNico', 'Marta Ríos', 'KevinTV', 'Paula Vega', 'RafaGG'];
  const name = names[testN++ % names.length];
  const id = 'test-' + Date.now() + '-' + testN;
  const base = { id, ts: Date.now(), name, avatar: '', roles: [], test: true };
  switch (type) {
    case 'superchat': { const t = Math.floor(Math.random() * 7); return { ...base, type, tier: t, label: ['1,00 €', '2,00 €', '5,00 €', '10,00 €', '20,00 €', '50,00 €', '100,00 €'][t], html: '¡Mensaje de prueba con Super Chat! 🎉', text: '' }; }
    case 'sticker': return { ...base, type, tier: 1, label: '2,00 €', sticker: '', html: '' };
    case 'member': return { ...base, type, title: '¡Bienvenido/a al canal!' };
    case 'gift': return { ...base, type, count: 5, roles: ['member'] };
    case 'regaloyt': return { ...base, type, title: 'ha enviado Estrella', sticker: 'https://www.gstatic.com/youtube/img/pdg/gift/assets/silver_star_v2_320x320.png=w480-h480', html: 'ha enviado Estrella', text: 'ha enviado Estrella' };
    case 'mod': return { ...base, type: 'chat', roles: ['mod'], html: 'Mensaje de prueba de un moderador' };
    default: return { ...base, type: 'chat', roles: Math.random() < .3 ? ['member'] : [], memberMonths: 6, html: '¿Esto es un mensaje de prueba? 😄' };
  }
}

// ------------------------------------------------------------------ HTTP
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

function readBody(req) {
  return new Promise(ok => { let b = ''; req.on('data', d => { b += d; if (b.length > 1e5) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ok({}); } }); });
}
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  // ---- eventos en vivo (overlays y panel)
  if (p === '/events') {
    const role = url.searchParams.get('role') === 'panel' ? 'panel' : 'overlay';
    if (role === 'panel' && PASSWORD && url.searchParams.get('key') !== PASSWORD) return json(res, 401, { error: 'Contraseña incorrecta' });
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', 'access-control-allow-origin': '*' });
    res.write('retry: 2000\n\n');
    const c = { res, role }; clients.add(c);
    send(res, { t: 'hello', app: { nombre: APP.nombre, marca: APP.marca, version: APP.version }, status: state.status, featured: state.featured, history: role === 'panel' ? state.history : [], salud: state.salud, update: state.update, lastInput: role === 'panel' ? config.lastInput : undefined, music: musicState() });
    req.on('close', () => clients.delete(c));
    return;
  }

  // ---- botones externos (Stream Deck, Touch Portal, atajos...): una dirección por acción
  //   /boton/musica/3   pone (o para, si ya suena) el espacio 3
  //   /boton/parar   /boton/volumen/subir   /boton/volumen/bajar   /boton/perfil/Torneo
  //   /boton/destacar-ultimo   (último Super Chat o evento sin destacar)   /boton/quitar-destacado
  if (p.startsWith('/boton/')) {
    if (PASSWORD && url.searchParams.get('key') !== PASSWORD) return json(res, 401, { error: 'Contraseña incorrecta' });
    const [accion, arg] = p.slice(7).split('/').map(decodeURIComponent);
    const ok = txt => { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' }); res.end(txt); };
    try {
      switch (accion) {
        case 'musica': {
          const i = Number(arg) - 1;
          if (state.music.playing && state.music.slot === i) { musicAction({ action: 'stop' }); return ok('Parado'); }
          musicAction({ action: 'play', slot: i }); return ok('Suena: ' + (slots()[i].name || nombreDe(slots()[i].track)));
        }
        case 'parar': musicAction({ action: 'stop' }); return ok('Parado');
        case 'volumen': {
          const v = Math.round((state.music.volume + (arg === 'bajar' ? -0.05 : 0.05)) * 100) / 100;
          musicAction({ action: 'volume', volume: v }); return ok('Volumen ' + Math.round(state.music.volume * 100) + '%');
        }
        case 'perfil': musicAction({ action: 'perfil', name: arg }); return ok('Perfil: ' + arg);
        case 'quitar-destacado': state.featured = null; broadcast({ t: 'unfeature' }); return ok('Quitado');
        case 'destacar-ultimo': {
          const m = [...state.history].reverse().find(x => x.type !== 'chat' && x.id !== state.featured?.id && !x.yaDestacado);
          if (!m) return ok('No hay Super Chats ni eventos nuevos');
          m.yaDestacado = true; state.featured = m; broadcast({ t: 'feature', m }); return ok('Destacado: ' + m.name);
        }
        default: return json(res, 404, { error: 'Botón desconocido' });
      }
    } catch (e) { return json(res, 400, { error: e.message }); }
  }

  // ---- acciones del panel
  if (p.startsWith('/api/')) {
    if (req.method !== 'POST') return json(res, 405, { error: 'POST' });
    if (PASSWORD && req.headers['x-key'] !== PASSWORD) return json(res, 401, { error: 'Contraseña incorrecta' });
    const body = await readBody(req);
    try {
      switch (p) {
        case '/api/connect': await connect(body.input); return json(res, 200, { ok: true, status: state.status });
        case '/api/disconnect': yt.stop(); state.status = { state: 'idle' }; state.salud = { nivel: 'ok', texto: '' }; broadcast({ t: 'salud', s: state.salud }, 'panel'); broadcast({ t: 'status', s: state.status }); return json(res, 200, { ok: true });
        case '/api/feature': {
          const m = state.history.find(x => x.id === body.id) || body.m;
          if (!m) return json(res, 404, { error: 'Mensaje no encontrado' });
          state.featured = m; broadcast({ t: 'feature', m }); return json(res, 200, { ok: true });
        }
        case '/api/shutdown':
          json(res, 200, { ok: true });
          console.log('Apagado desde el panel.');
          setTimeout(() => process.exit(0), 300);
          return;
        case '/api/unfeature': state.featured = null; broadcast({ t: 'unfeature' }); return json(res, 200, { ok: true });
        case '/api/actualizacion':   // volver a mirar si hay versión nueva
          await buscarActualizacion(); return json(res, 200, state.update || {});
        case '/api/actualizar': {
          if (!state.update || state.update.estado !== 'nueva') return json(res, 400, { error: 'No hay ninguna actualización pendiente' });
          broadcast({ t: 'actualizando', version: state.update.version }, 'panel');
          const r = await actualizador.aplicar(state.update);
          console.log('[actualización] instalada', r.version, '· copia de seguridad:', r.seguridad);
          json(res, 200, { ok: true, ...r });
          return actualizador.reiniciar();
        }
        case '/api/diagnostico':
          return json(res, 200, await diagnosticar(body.input || config.lastInput));
        case '/api/test': addMessage(testMessage(body.type)); return json(res, 200, { ok: true });
        case '/api/music': musicAction(body); return json(res, 200, { ok: true, music: musicState() });
        default: return json(res, 404, { error: 'No existe' });
      }
    } catch (e) { return json(res, 400, { error: e.message }); }
  }

  // ---- archivos de música (con soporte de rangos para el reproductor)
  if (p.startsWith('/musica/')) {
    const name = decodeURIComponent(p.slice(8));
    const file = path.normalize(path.join(config.musicDir, name));
    if (!file.startsWith(path.normalize(config.musicDir)) || !AUDIO_EXT.test(file)) { res.writeHead(404); return res.end(); }
    return fs.stat(file, (err, st) => {
      if (err) { res.writeHead(404); return res.end(); }
      const type = { mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', opus: 'audio/ogg' }[path.extname(file).slice(1).toLowerCase()];
      const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (m) {
        const start = m[1] ? Number(m[1]) : 0, end = m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
        res.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${st.size}`, 'content-length': end - start + 1 });
        fs.createReadStream(file, { start, end }).pipe(res);
      } else {
        res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': st.size });
        fs.createReadStream(file).pipe(res);
      }
    });
  }

  // ---- archivos (overlays y panel)
  let file = p === '/' ? '/panel.html' : p;
  file = path.normalize(path.join(PUBLIC, file));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
});

setInterval(() => { for (const c of clients) c.res.write(': ping\n\n'); }, 20000);

// ------------------------------------------------------------- actualizaciones
state.update = null;
async function buscarActualizacion() {
  try { state.update = await actualizador.comprobar(); }
  catch (e) { state.update = { estado: 'error', error: e.message }; }
  broadcast({ t: 'update', u: state.update }, 'panel');
  if (state.update.estado === 'nueva') console.log('[actualización] disponible', state.update.version);
}
setTimeout(buscarActualizacion, 3000);
setInterval(buscarActualizacion, 30 * 60 * 1000);

server.listen(PORT, () => {
  console.log(`\n  ${APP.nombre} ${APP.version} en marcha`);
  console.log(`  Panel:      http://localhost:${PORT}/`);
  console.log(`  Chat OBS:   http://localhost:${PORT}/chat.html`);
  console.log(`  Destacado:  http://localhost:${PORT}/destacado.html`);
  console.log(`  Música:     http://localhost:${PORT}/musica.html  (se controla desde el panel)\n`);
});

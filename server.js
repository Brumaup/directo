// ඕ Directo — servidor: lee el chat de YouTube y lo reparte al panel y a OBS; música y botones.
// Sin dependencias: solo Node.js.   Uso:  node server.js   (puerto 3000)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { YouTubeChat, PASOS } = require('./youtube');
const { TwitchChat } = require('./twitch');
const { KickChat } = require('./kick');
const { diagnosticar } = require('./tools/diagnostico');
const actualizador = require('./tools/actualizar');

// ---- caja negra: si algo falla por dentro, se apunta en registro-errores.txt y la app SIGUE en marcha
//      (un fallo puntual no debe tumbar el chat en mitad del directo)
function apuntarError(tipo, e) {
  const linea = `[${new Date().toLocaleString('es-ES')}] ${tipo}: ${e && e.stack || e}\n`;
  console.error(linea.trim());
  try { fs.appendFileSync(path.join(__dirname, 'registro-errores.txt'), linea); } catch {}
}
process.on('uncaughtException', e => apuntarError('Error inesperado', e));
process.on('unhandledRejection', e => apuntarError('Promesa fallida', e));
// y si la app se cierra, queda apuntado cuándo y por qué
process.on('exit', code => { try { fs.appendFileSync(path.join(__dirname, 'registro-errores.txt'), `[${new Date().toLocaleString('es-ES')}] La app se cerró (código ${code})\n`); } catch {} });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(sig, () => { apuntarError('Cerrada desde fuera', sig); process.exit(0); });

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

// ------------------------------------------------------------- opciones de aspecto (OBS)
// Se guardan en config.json → "estilo". Las páginas de OBS las aplican al momento.
// Diseños: cada uno es un archivo public/disenos/<id>.css que empieza por
//   /* nombre: Minimal | para: destacado|chat|ambos */
// "clasico" es el diseño de serie (no necesita archivo). Para añadir uno nuevo basta con
// dejar su .css en esa carpeta: aparece solo en Opciones.
// Cada fuente de OBS tiene lo suyo. Pantalla de referencia: 1920 × 1080.
//   pos = arriba/centro/abajo · align = desde dónde crece la tarjeta (left = pegada a la izquierda y crece
//   hacia la derecha; center = crece hacia los dos lados; right = crece hacia la izquierda)
//   entrada = por dónde entra · ancho = letras por línea de los mensajes largos (aprox.) [073]
//   alertas y encuesta pueden usar diseno 'igual' (= el del destacado)
//   chat: flujo 'sube' (los nuevos salen abajo y empujan hacia arriba) o 'baja' (salen arriba); lado izquierda/derecha
const ESTILO_BASE = {
  destacado: { diseno: 'clasico', nombre: 1.2, texto: 1, pos: 'bottom', align: 'center', entrada: 'abajo', ancho: 58, donacion: 'si', foto: 150 },
  alertas: { diseno: 'igual', nombre: 1.2, texto: 1, pos: 'top', align: 'center', entrada: 'aparecer', ancho: 58, donacion: 'si', foto: 150 },
  encuesta: { diseno: 'igual', tam: 1, pos: 'top', align: 'right', entrada: 'arriba' },
  chat: { diseno: 'clasico', tam: 1, flujo: 'sube', lado: 'left', entrada: 'abajo', donacion: 'si', filtro: 'no', palabras: '' },   // filtro/palabras: palabras prohibidas [077]
};
const ZONAS = Object.keys(ESTILO_BASE);
function estilo() {
  const e = config.estilo || {}, r = {};
  for (const z of ZONAS) r[z] = { ...ESTILO_BASE[z], ...(e[z] || {}) };
  return r;
}
const LIMITES = { nombre: [0.6, 2.5], texto: [0.6, 2], tam: [0.6, 2], ancho: [20, 100], foto: [80, 260] };
const OPCIONES = {
  pos: ['top', 'center', 'bottom'], align: ['left', 'center', 'right'],
  entrada: ['arriba', 'abajo', 'izquierda', 'derecha', 'aparecer', 'lado'], flujo: ['sube', 'baja'], lado: ['left', 'right'],
  donacion: ['si', 'quieto', 'no'], filtro: ['si', 'no'],   // tarjeta de donación: con estrellitas / sin animación / como un mensaje normal
};
function cambiarEstilo(body) {
  if (body.restablecer) {
    if (typeof body.restablecer === 'string' && ZONAS.includes(body.restablecer)) { const e = estilo(); e[body.restablecer] = { ...ESTILO_BASE[body.restablecer] }; config.estilo = e; }
    else delete config.estilo;
    saveConfig(); return estilo();
  }
  const e = estilo(), lista = disenos();
  for (const zona of ZONAS) {
    const c = body[zona]; if (!c || typeof c !== 'object') continue;
    const para = zona === 'chat' ? 'chat' : 'destacado';
    if (typeof c.diseno === 'string' && ((c.diseno === 'igual' && zona !== 'destacado' && zona !== 'chat') || lista.some(d => d.id === c.diseno && (d.para === 'ambos' || d.para === para)))) e[zona].diseno = c.diseno;
    for (const k of Object.keys(LIMITES)) if (k in e[zona] && Number.isFinite(+c[k])) e[zona][k] = Math.min(LIMITES[k][1], Math.max(LIMITES[k][0], +c[k]));
    for (const k of Object.keys(OPCIONES)) if (k in e[zona] && OPCIONES[k].includes(c[k])) e[zona][k] = c[k];
    if ('palabras' in e[zona] && typeof c.palabras === 'string') e[zona].palabras = c.palabras.replace(/[<>]/g, '').slice(0, 2000);
  }
  config.estilo = e; saveConfig();
  return e;
}function disenos() {
  const lista = [{ id: 'clasico', nombre: 'Clásico', para: 'ambos' }];
  try {
    for (const f of fs.readdirSync(path.join(PUBLIC, 'disenos')).filter(f => /^[\w-]+\.css$/.test(f)).sort()) {
      const cab = fs.readFileSync(path.join(PUBLIC, 'disenos', f), 'utf8').slice(0, 300);
      const nombre = (cab.match(/nombre:\s*([^|*\n]+)/) || [])[1], para = ((cab.match(/para:\s*(\w+)/) || [])[1] || 'ambos').toLowerCase();
      lista.push({ id: f.replace(/\.css$/, ''), nombre: (nombre || f).trim(), para: ['destacado', 'chat'].includes(para) ? para : 'ambos' });
    }
  } catch {}
  return lista;
}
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
// cuántas páginas de OBS (fuentes de navegador) están conectadas ahora mismo, por tipo
function contarObs() { const n = { chat: 0, destacado: 0, musica: 0, encuesta: 0, alertas: 0 }; for (const c of clients) if (c.que) n[c.que]++; return n; }
function avisarObs() { broadcast({ t: 'obs', n: contarObs() }, 'panel'); }
function broadcast(obj, role) { for (const c of clients) if (!role || c.role === role) send(c.res, obj); }

// ---- Super Chats, miembros y regalos: lista aparte que NO se recorta con el chat normal
// (antes solo se guardaban los últimos 400 mensajes mezclados: con chat rápido, ~10 min).
// Se guarda en disco por directo: sobrevive a reconectar y a reiniciar la app.
const IMPORTANTES_FILE = path.join(__dirname, 'importantes.json');
const IMPORTANTES_MAX = 1000;
const esImportante = m => m.type !== 'chat' && !String(m.id).startsWith('test-');   // los de prueba no se guardan
state.importantes = { videoId: null, items: [] };
try { state.importantes = JSON.parse(fs.readFileSync(IMPORTANTES_FILE, 'utf8')); state.importantes.items = state.importantes.items.filter(esImportante); } catch {}
let guardarImpT = null;
function guardarImportantes() {
  clearTimeout(guardarImpT);
  guardarImpT = setTimeout(() => fs.writeFile(IMPORTANTES_FILE, JSON.stringify(state.importantes), () => {}), 1000);
}
function nuevoDirecto(videoId) {   // otro directo de YouTube: su lista empieza de cero (lo de Twitch/Kick se queda)
  if (state.importantes.videoId === videoId) return;
  state.importantes = { videoId, items: state.importantes.items.filter(m => m.plat && m.plat !== 'yt') }; guardarImportantes();
  broadcast({ t: 'importantes', items: state.importantes.items }, 'panel');
}

// Busca un mensaje en el chat reciente y, si es viejo, entre los Super Chats/miembros/regalos guardados
function buscarMensaje(id) { return state.history.find(x => x.id === id) || state.importantes.items.find(x => x.id === id); }

function addMessage(m) {
  if (!m.plat) m.plat = 'yt';   // de qué plataforma viene: yt, twitch, kick
  state.history.push(m);
  if (state.history.length > HISTORY) state.history.shift();
  if (esImportante(m) && !state.importantes.items.some(x => x.id === m.id)) {
    state.importantes.items.push(m);
    if (state.importantes.items.length > IMPORTANTES_MAX) state.importantes.items.shift();
    guardarImportantes();
  }
  broadcast({ t: 'msg', m });
  try { alertas.nuevoMensaje(m); } catch (e) { apuntarError('alertas', e); }
}

// registro-eventos.jsonl: copia de cada evento especial para revisar formatos. Se limita a ~5 MB:
// al pasarse, se guarda como .old (se pierde el .old anterior) y empieza de nuevo.
const REG_EVENTOS = path.join(__dirname, 'registro-eventos.jsonl');
function rotarRegistro() { try { if (fs.statSync(REG_EVENTOS).size > 5 * 1048576) fs.renameSync(REG_EVENTOS, REG_EVENTOS + '.old'); } catch {} }
rotarRegistro(); setInterval(rotarRegistro, 10 * 60 * 1000);

// ------------------------------------------------------------- encuestas de YouTube
// YouTube manda la encuesta al aparecer, los votos cada ~1 s y un aviso al quitarla.
// Si deja de mandar votos 90 s, se da por terminada. Se ve en el panel y en /encuesta.html (OBS).
state.encuesta = null;
let encuestaClave = '';
function avisarEncuesta() {
  const e = state.encuesta, clave = e ? JSON.stringify([e.id, e.votos, e.opciones.map(o => o.pct), e.activa, e.oculta]) : '';
  if (clave === encuestaClave) return;
  encuestaClave = clave; broadcast({ t: 'encuesta', e });
}
function onPoll(p) {
  if (!p || !p.id) return;
  // mientras dura la de prueba (y 30 s de resultado), no la pisa una real
  if (!p.prueba && state.encuesta?.prueba && (state.encuesta.activa || Date.now() - state.encuesta.fin < 30000)) return;
  const prev = state.encuesta && state.encuesta.id === p.id ? state.encuesta : null;
  if (prev && !prev.activa) return;   // ya terminada: no revivirla con un aviso atrasado
  // si una actualización llega sin porcentajes, se conservan los anteriores
  const opciones = p.opciones.map((o, i) => ({ texto: o.texto, pct: o.pct ?? prev?.opciones[i]?.pct ?? null }));
  state.encuesta = { ...p, opciones, activa: true, oculta: prev ? prev.oculta : false, prueba: !!p.prueba, desde: prev?.desde || Date.now(), visto: Date.now(), fin: 0 };
  avisarEncuesta();
}
function onPollEnd(id) {
  const e = state.encuesta;
  if (!e || !e.activa || (id && e.id !== id)) return;
  e.activa = false; e.fin = Date.now(); avisarEncuesta();
  console.log('[encuesta] terminada:', e.pregunta);
}
setInterval(() => { const e = state.encuesta; if (e && e.activa && !e.prueba && Date.now() - e.visto > 90000) onPollEnd(e.id); }, 15000);

// ------------------------------------------------------------- alertas automáticas (alertas.js)
const alertas = require('./alertas')({ dir: __dirname, config, saveConfig, broadcast, log: apuntarError });
setTimeout(() => alertas.cargarVoces().catch(() => {}), 3000);

// Encuesta de prueba: 3 opciones, los votos suben 20 s y termina sola (para probar OBS sin directo)
let pruebaEnc = null;
function encuestaPrueba() {
  clearInterval(pruebaEnc);
  const id = 'test-encuesta-' + Date.now(), v = [3, 2, 1];
  const opciones = ['Opción A', 'Opción B', 'Opción C'];
  let n = 0;
  const paso = () => {
    const tot = v.reduce((a, b) => a + b, 0);
    onPoll({ id, prueba: true, pregunta: '¿Encuesta de prueba: qué opción gana?', autor: 'Prueba', votos: tot, votosTexto: tot + ' votos', opciones: opciones.map((texto, i) => ({ texto, pct: Math.round(v[i] / tot * 1000) / 10 })) });
  };
  paso();
  pruebaEnc = setInterval(() => {
    if (++n > 20) { clearInterval(pruebaEnc); return onPollEnd(id); }
    v[Math.floor(Math.random() * 3)] += 1 + Math.floor(Math.random() * 6); paso();
  }, 1000);
}

function borrarMensaje(id) {   // YouTube/Twitch/Kick o un mod lo han borrado
  state.history = state.history.filter(m => m.id !== id);
  const n = state.importantes.items.length; state.importantes.items = state.importantes.items.filter(m => m.id !== id); if (state.importantes.items.length !== n) guardarImportantes();
  if (state.featured?.id === id) { state.featured = null; broadcast({ t: 'unfeature' }); }
  broadcast({ t: 'del', id });
}
const yt = new YouTubeChat({
  onPoll, onPollEnd,  onMessage: addMessage,
  onDelete: borrarMensaje,
  // Copia de los eventos especiales (Super Chats, miembros, regalos...) tal como llegan,
  // para revisar el formato real. Archivo: registro-eventos.jsonl
  onRaw: (kind, item) => fs.appendFile(path.join(__dirname, 'registro-eventos.jsonl'),
    JSON.stringify({ at: new Date().toISOString(), kind, item }) + '\n', () => {}),
  onStatus: s => { if (s.state === 'live' && s.videoId) nuevoDirecto(s.videoId); state.status = s; broadcast({ t: 'status', s }); console.log('[estado]', s.state, s.title || s.error || ''); },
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

// ------------------------------------------------------------- otras plataformas (All Update)
// Cada una con su lector en su archivo. Si una falla, las demás siguen. Estado en state.plat.
state.plat = { twitch: { plat: 'twitch', state: 'idle' }, kick: { plat: 'kick', state: 'idle' } };
config.plataformas = config.plataformas || {};
function avisarPlat() { broadcast({ t: 'plat', p: state.plat, guardadas: config.plataformas }, 'panel'); }
const tw = new TwitchChat({
  onMessage: addMessage, onDelete: borrarMensaje, log: apuntarError,
  onStatus: s => { state.plat.twitch = s; avisarPlat(); console.log('[twitch]', s.state, s.error || s.title || ''); },
});
const kk = new KickChat({
  dir: __dirname, onMessage: addMessage, onDelete: borrarMensaje, log: apuntarError,
  onRaw: (kind, item) => fs.appendFile(path.join(__dirname, 'registro-eventos.jsonl'), JSON.stringify({ at: new Date().toISOString(), kind, item }) + '\n', () => {}),
  onStatus: s => { state.plat.kick = s; avisarPlat(); console.log('[kick]', s.state, s.error || s.metodo || ''); },
});
const LECTORES = { twitch: tw, kick: kk };
// ¿de qué plataforma es lo que han pegado?
function plataformaDe(input) {
  const s = String(input || '').trim();
  if (/twitch\.tv\//i.test(s)) return 'twitch';
  if (/kick\.com\//i.test(s)) return 'kick';
  return 'yt';
}
function conectarPlat(plat, input) {
  const L = LECTORES[plat]; if (!L) throw new Error('Esa plataforma aún no está disponible');
  L.start(input);
  config.plataformas[plat] = { canal: L.canal, activo: true }; saveConfig(); avisarPlat();
}
function desconectarPlat(plat) {
  const L = LECTORES[plat]; if (!L) return;
  L.stop(); if (config.plataformas[plat]) { config.plataformas[plat].activo = false; saveConfig(); }
  avisarPlat();
}

async function connect(input) {
  const plat = plataformaDe(input);
  if (plat !== 'yt') return conectarPlat(plat, input);   // Twitch/Kick no tocan el chat de YouTube
  state.history = state.history.filter(m => m.plat && m.plat !== 'yt');   // se va solo lo de YouTube
  if (state.encuesta) { state.encuesta = null; avisarEncuesta(); }
  broadcast({ t: 'clear', history: state.history, importantes: state.importantes.items });   // los Super Chats del directo se conservan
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

// ---- imagen o vídeo de las alertas (🎨 Opciones → Alertas automáticas)
const SONIDO_MIME = { '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4' };   // sonido propio de las alertas [075]
const MEDIA_MIME = { '.gif': 'image/gif', '.png': 'image/png', '.apng': 'image/apng', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const MEDIA_MAX = 20 * 1024 * 1024;   // 20 MB: una alerta no necesita más (y un GIF enorme carga mucho a OBS)
function subirMedia(req, res, url) {
  const tipo = url.searchParams.get('tipo') || 'todos', nombre = String(url.searchParams.get('nombre') || '');
  const ext = path.extname(nombre).toLowerCase(), sonido = url.searchParams.get('clase') === 'sonido';
  if (sonido ? !SONIDO_MIME[ext] : !MEDIA_MIME[ext]) { req.resume(); return json(res, 400, { error: sonido ? 'Formato no admitido. Usa MP3, WAV, OGG o M4A.' : 'Formato no admitido. Usa GIF, PNG, WebP, JPG, MP4 o WebM.' }); }
  if (Number(req.headers['content-length']) > MEDIA_MAX) { req.resume(); return json(res, 413, { error: 'El archivo pasa de 20 MB. Usa uno más ligero (un vídeo MP4/WebM pesa mucho menos que un GIF).' }); }
  const archivo = `${sonido ? 'son-' : ''}${tipo.replace(/[^a-z]/g, '')}-${Date.now()}${ext}`, destino = path.join(alertas.carpetaMedia, archivo), tmp = destino + '.parte';
  const out = fs.createWriteStream(tmp); let total = 0, roto = false;
  req.on('data', d => { total += d.length; if (total > MEDIA_MAX && !roto) { roto = true; req.unpipe(out); out.destroy(); fs.rm(tmp, () => {}); json(res, 413, { error: 'El archivo pasa de 20 MB.' }); req.destroy(); } });
  req.pipe(out);
  out.on('finish', () => {
    if (roto) return;
    try {
      // que sea de verdad una imagen o un vídeo (mira los primeros bytes, no solo el nombre)
      const b = Buffer.alloc(16), fd = fs.openSync(tmp, 'r'); fs.readSync(fd, b, 0, 16, 0); fs.closeSync(fd);
      const h = b.toString('latin1'), hex = b.toString('hex');
      const okSon = h.startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || (h.startsWith('RIFF') && h.slice(8, 12) === 'WAVE') || h.startsWith('OggS') || h.slice(4, 8) === 'ftyp';
      const ok = sonido ? okSon : h.startsWith('GIF8') || hex.startsWith('89504e47') || hex.startsWith('ffd8ff') || (h.startsWith('RIFF') && h.slice(8, 12) === 'WEBP') || h.slice(4, 8) === 'ftyp' || hex.startsWith('1a45dfa3');
      if (!ok || !total) { fs.rm(tmp, () => {}); return json(res, 400, { error: sonido ? 'Ese archivo no parece un sonido.' : 'Ese archivo no parece una imagen ni un vídeo.' }); }
      fs.renameSync(tmp, destino);
      const video = ext === '.mp4' || ext === '.webm';
      json(res, 200, { ok: true, alertas: sonido ? alertas.ponerSonido(tipo, archivo, nombre, url.searchParams.get('seg')) : alertas.ponerMedia(tipo, archivo, nombre, video, url.searchParams.get('seg')) });
    } catch (e) { fs.rm(tmp, () => {}); fs.rm(destino, () => {}); json(res, 400, { error: e.message }); }
  });
  out.on('error', e => { if (!roto) json(res, 500, { error: e.message }); });
}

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
    // "que": qué página de OBS es (chat, destacado, musica), para contar las conectadas
    const que = ['chat', 'destacado', 'musica', 'encuesta', 'alertas'].includes(url.searchParams.get('que')) ? url.searchParams.get('que') : '';
    const c = { res, role, que }; clients.add(c);
    send(res, { t: 'hello', app: { nombre: APP.nombre, marca: APP.marca, version: APP.version }, status: state.status, featured: state.featured, encuesta: state.encuesta, alerta: alertas.actual(), alertas: role === 'panel' ? alertas.estado() : undefined, history: role === 'panel' ? state.history : [], importantes: role === 'panel' ? state.importantes.items : [], salud: state.salud, update: state.update, obs: contarObs(), estilo: estilo(), disenos: disenos(), lastInput: role === 'panel' ? config.lastInput : undefined, plat: state.plat, guardadas: role === 'panel' ? config.plataformas : undefined, music: musicState() });
    if (que) avisarObs();
    req.on('close', () => { clients.delete(c); if (que) avisarObs(); });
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
        case 'saltar-alerta': alertas.saltar(); return ok('Alerta saltada');
        case 'alertas': { const on = arg === 'on' ? true : arg === 'off' ? false : !alertas.estado().cfg.auto; alertas.cambiar({ auto: on }); return ok(on ? 'Alertas automáticas ACTIVADAS' : 'Alertas automáticas desactivadas'); }
        case 'destacar-ultimo': {
          const m = [...state.importantes.items, ...state.history.filter(x => x.id.startsWith('test-'))].sort((a, b) => (a.ts || 0) - (b.ts || 0)).reverse().find(x => x.type !== 'chat' && x.id !== state.featured?.id && !x.yaDestacado);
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
    // imagen o vídeo de las alertas: llega el archivo tal cual (no JSON). ?tipo=todos|superchat|member|gift&nombre=…&seg=…
    if (p === '/api/alerta-media') return subirMedia(req, res, url);
    const body = await readBody(req);
    try {
      switch (p) {
        case '/api/connect': await connect(body.input); return json(res, 200, { ok: true, status: state.status });
        case '/api/plat': {   // { plat: 'twitch'|'kick', accion: 'conectar'|'desconectar', canal }
          if (body.accion === 'desconectar') desconectarPlat(body.plat);
          else conectarPlat(body.plat, body.canal || (config.plataformas[body.plat] || {}).canal);
          return json(res, 200, { ok: true, plat: state.plat, guardadas: config.plataformas });
        }
        case '/api/kick-reparar': return json(res, 200, { ok: true, detalle: await kk.reparar() });
        case '/api/kick-informe': return json(res, 200, { ok: true, texto: kk.informe() });
        case '/api/disconnect':
          if (body.plat && body.plat !== 'yt') { desconectarPlat(body.plat); return json(res, 200, { ok: true }); }
          yt.stop(); state.status = { state: 'idle' }; state.salud = { nivel: 'ok', texto: '' }; broadcast({ t: 'salud', s: state.salud }, 'panel'); broadcast({ t: 'status', s: state.status }); return json(res, 200, { ok: true });
        case '/api/feature': {
          const m = buscarMensaje(body.id) || body.m;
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
        case '/api/encuesta': if (state.encuesta) { state.encuesta.oculta = !body.mostrar; avisarEncuesta(); } return json(res, 200, { ok: true, encuesta: state.encuesta });
        case '/api/alertas': return json(res, 200, { ok: true, alertas: alertas.cambiar(body) });
        case '/api/alertas-voces': await alertas.cargarVoces(true); return json(res, 200, { ok: true, alertas: alertas.estado() });
        case '/api/alertas-saltar': return json(res, 200, { ok: true, alertas: alertas.saltar() });
        case '/api/alertas-vaciar': return json(res, 200, { ok: true, alertas: alertas.vaciar() });
        case '/api/encuesta-prueba': encuestaPrueba(); return json(res, 200, { ok: true });
        case '/api/estilo': { const e = cambiarEstilo(body); broadcast({ t: 'estilo', e }); return json(res, 200, { ok: true, estilo: e, disenos: disenos() }); }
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

  // ---- imagen o vídeo de las alertas (carpeta alertas-media; con rangos para que el vídeo vaya fluido)
  if (p.startsWith('/alerta-media/')) {
    const f = path.join(alertas.carpetaMedia, path.basename(decodeURIComponent(p)));
    const tipo = MEDIA_MIME[path.extname(f).toLowerCase()] || SONIDO_MIME[path.extname(f).toLowerCase()];
    if (!tipo) { res.writeHead(404); return res.end(); }
    return fs.stat(f, (err, st) => {
      if (err) { res.writeHead(404); return res.end(); }
      const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      const start = m && m[1] ? Number(m[1]) : 0, end = m && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
      res.writeHead(m ? 206 : 200, { 'content-type': tipo, 'accept-ranges': 'bytes', 'content-length': end - start + 1, 'cache-control': 'no-cache', ...(m ? { 'content-range': `bytes ${start}-${end}/${st.size}` } : {}) });
      fs.createReadStream(f, { start, end }).pipe(res);
    });
  }

  // ---- archivos (overlays y panel)
  // audio de la voz de las alertas (archivos temporales)
  if (p.startsWith('/voz-tmp/')) {
    const f = path.join(alertas.carpetaVoz, path.basename(decodeURIComponent(p)));
    return fs.readFile(f, (err, data) => { if (err || !f.endsWith('.wav')) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'no-store' }); res.end(data); });
  }
  // la fuente de alertas es la misma página que el destacado, en modo alertas
  let file = p === '/' ? '/panel.html' : p === '/alertas.html' ? '/destacado.html' : p;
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

// ---- puerto ocupado o reservado [077]
//  Antes el error iba a la «caja negra» y la app se quedaba abierta SIN servidor (OBS no recibía nada y
//  cada intento dejaba otro node.exe colgado). Ahora se apunta claro y se cierra; Abrir.vbs lee la marca
//  PUERTO_OCUPADO de registro-servidor.txt y explica qué hacer.
//  EACCES  = Windows tiene el puerto reservado (Hyper-V/WSL/Docker; a veces cambia tras una actualización)
//  EADDRINUSE = otro programa lo está usando
server.on('error', e => {
  if (e && (e.code === 'EADDRINUSE' || e.code === 'EACCES')) {
    console.error(`PUERTO_OCUPADO ${e.code} ${PORT}`);
    apuntarError(e.code === 'EACCES' ? `El puerto ${PORT} está reservado por Windows` : `El puerto ${PORT} lo usa otro programa`, e.code);
    process.exit(3);
  }
  apuntarError('Servidor', e);
});
server.listen(PORT, () => {
  console.log(`\n  ${APP.nombre} ${APP.version} en marcha`);
  console.log(`  Panel:      http://localhost:${PORT}/`);
  console.log(`  Chat OBS:   http://localhost:${PORT}/chat.html`);
  console.log(`  Destacado:  http://localhost:${PORT}/destacado.html`);
  console.log(`  Música:     http://localhost:${PORT}/musica.html  (se controla desde el panel)\n`);
});

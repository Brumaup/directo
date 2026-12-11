// Lector del chat en directo de YouTube SIN API oficial (sin cuota).
// Hace las mismas peticiones internas que el chat emergente (popout).
//
//  ┌─────────────────────────────────────────────────────────────────────┐
//  │ SI YOUTUBE CAMBIA ALGO, casi siempre basta con tocar la sección 1   │
//  │ ("AJUSTES DE YOUTUBE"). Ejecuta Diagnostico.bat: te dice qué paso   │
//  │ falló y guarda ejemplos reales en "muestras-nuevas".                │
//  └─────────────────────────────────────────────────────────────────────┘
'use strict';
const fs = require('fs');
const path = require('path');

// =============================================================================
// 1. AJUSTES DE YOUTUBE — lo único que normalmente hay que tocar
// =============================================================================
const YT = {
  urls: {
    canalEnDirecto: canal => `${canal}/live`,
    chatEmergente: id => `https://www.youtube.com/live_chat?is_popout=1&v=${id}`,
    pedirMensajes: 'https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?prettyPrint=false',
    infoVideo: id => `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`,
  },
  cliente: { nombre: 'WEB', versionDeReserva: '2.20241201.00.00', idioma: 'es', pais: 'ES',
    esperaMin: 600, esperaMax: 1000 },   // ms entre peticiones de mensajes (más bajo = menos retraso, más peticiones)
  navegador: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',

  // Qué buscar dentro de la página del chat emergente
  pagina: {
    videoEnDirecto: /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/,
    claveApi: 'INNERTUBE_API_KEY',
    versionCliente: 'INNERTUBE_CLIENT_VERSION',
    visitante: 'VISITOR_DATA',
    datosIniciales: 'ytInitialData',
  },

  // Tipos de mensaje de YouTube -> tipo de la app.
  // Si YouTube renombra un tipo, añade el nombre nuevo a su lista.
  tipos: {
    chat:         ['liveChatTextMessageRenderer'],
    superchat:    ['liveChatPaidMessageRenderer'],
    sticker:      ['liveChatPaidStickerRenderer'],
    miembro:      ['liveChatMembershipItemRenderer'],
    regalo:       ['liveChatSponsorshipsGiftPurchaseAnnouncementRenderer'],
    regaloRecibido: ['liveChatSponsorshipsGiftRedemptionAnnouncementRenderer'],
    regaloYT:     ['giftMessageViewModel'],   // regalos animados que se compran con Jewels (Estrella, etc.)
  },
  // Tipos que existen pero no se muestran (avisos del sistema, encuestas...)
  ignorados: [
    'liveChatViewerEngagementMessageRenderer', 'liveChatPlaceholderItemRenderer',
    'liveChatModeChangeMessageRenderer', 'liveChatAutoModMessageRenderer',
    'liveChatPurchasedProductMessageRenderer', 'liveChatDonationAnnouncementRenderer',
    'liveChatModerationMessageRenderer', 'liveChatBannerHeaderRenderer',
  ],

  // Nombres de los campos dentro de cada mensaje (lista de alternativas, se usa
  // la primera que exista). Si YouTube renombra un campo, añade el nombre nuevo.
  campos: {
    id:            ['id'],
    hora:          ['timestampUsec'],
    autor:         ['authorName'],
    foto:          ['authorPhoto'],
    canalAutor:    ['authorExternalChannelId'],
    insignias:     ['authorBadges'],
    mensaje:       ['message'],
    importe:       ['purchaseAmountText'],
    colorSuperChat: ['headerBackgroundColor'],
    colorSticker:  ['moneyChipBackgroundColor', 'backgroundColor'],
    imagenSticker: ['sticker'],
    tituloMiembro: ['headerPrimaryText', 'headerSubtext'],
    subtituloMiembro: ['headerSubtext'],
    cabeceraRegalo: ['header'],
    tituloRegalo:  ['primaryText'],
    // regalos con Jewels (formato nuevo 'ViewModel')
    textoRegaloYT: ['text'],
    autorRegaloYT: ['authorName'],
    fotoRegaloYT:  ['authorAvatar'],
    imagenRegaloYT: ['giftImage'],
  },
  insignias: {
    contenedor: ['liveChatAuthorBadgeRenderer'],
    dueno: ['OWNER'], mod: ['MODERATOR'], verificado: ['VERIFIED', 'CHECK_CIRCLE_THICK'],
  },
  // Rutas dentro de las respuestas
  rutas: {
    chatEnPagina: d => d?.contents?.liveChatRenderer,
    selectorDeChat: lc => lc?.header?.liveChatHeaderRenderer?.viewSelector?.sortFilterSubMenuRenderer?.subMenuItems,
    respuestaChat: j => j?.continuationContents?.liveChatContinuation,
    nuevoMensaje: a => a?.addChatItemAction?.item,
    mensajeBorrado: a => a?.markChatItemAsDeletedAction?.targetItemId,
    regaloCabecera: h => h?.liveChatSponsorshipsHeaderRenderer,
    // encuestas: aparece (banner), se actualizan los votos cada ~1 s, y se quitan
    encuestaNueva: a => a?.addBannerToLiveChatCommand?.bannerRenderer?.liveChatBannerRenderer?.contents?.pollRenderer,
    encuestaVotos: a => a?.updateLiveChatPollAction?.pollToUpdate?.pollRenderer,
    encuestaQuitada: a => a?.removeBannerForLiveChatCommand?.targetActionId || a?.closeLiveChatActionPanelAction?.targetPanelId,
  },
  // Niveles de color de los Super Chats (0 = azul ... 6 = rojo)
  coloresNivel: ['#1565c0', '#00b8d4', '#00bfa5', '#ffb300', '#e65100', '#c2185b', '#d00000'],
};

// =============================================================================
// 2. Errores con el paso exacto que falló (para el diagnóstico)
// =============================================================================
class YTError extends Error {
  constructor(paso, mensaje, pista) { super(mensaje); this.paso = paso; this.pista = pista || ''; }
}
const PASOS = {
  enlace: 'Entender el enlace o @canal',
  canal: 'Encontrar el directo del canal',
  pagina: 'Abrir el chat emergente',
  configuracion: 'Leer la configuración del chat',
  datos: 'Leer los datos iniciales del chat',
  sinChat: 'Comprobar que el vídeo tiene chat en directo',
  peticion: 'Pedir mensajes nuevos a YouTube',
  respuesta: 'Entender la respuesta de YouTube',
  formato: 'Entender cada mensaje',
};

// Solo para pruebas: simula que YouTube renombra campos. Ej: YT_SIMULAR=authorName>authorNameV2
function simular(texto) {
  const s = process.env.YT_SIMULAR;
  if (!s) return texto;
  for (const par of s.split(',')) { const [a, b] = par.split('>'); if (a && b) texto = texto.split(`"${a}"`).join(`"${b}"`); }
  return texto;
}

const HEADERS = () => ({ 'user-agent': YT.navegador, 'accept-language': 'es-ES,es;q=0.9,en;q=0.8' });
async function getText(url, paso, opts = {}) {
  let res;
  try { res = await fetch(url, { headers: HEADERS(), ...opts }); }
  catch (e) { throw new YTError(paso, 'Sin conexión con YouTube: ' + e.message, 'Revisa tu internet.'); }
  if (!res.ok) throw new YTError(paso, `YouTube respondió con error ${res.status}`, res.status === 429 ? 'Demasiadas peticiones: YouTube está limitando. Espera unos minutos.' : 'Puede que la dirección haya cambiado (sección 1 → urls).');
  return simular(await res.text());
}

// =============================================================================
// 3. Pasos de la conexión
// =============================================================================
async function resolveVideoId(input) {
  input = String(input || '').trim();
  if (/^[\w-]{11}$/.test(input)) return input;
  let m = input.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/);
  if (m) return m[1];

  let channelUrl = null;
  if (/^@[\w.\-]+$/.test(input)) channelUrl = `https://www.youtube.com/${input}`;
  else if (/youtube\.com\/(@[\w.\-]+|channel\/[\w-]+|c\/[\w.\-]+|user\/[\w.\-]+)/.test(input))
    channelUrl = input.replace(/\/(live|streams|videos|featured)\/?$/, '').replace(/\/$/, '');
  if (!channelUrl) throw new YTError('enlace', 'No reconozco ese enlace. Pega el enlace del directo o el @ del canal.');

  const html = await getText(YT.urls.canalEnDirecto(channelUrl), 'canal');
  m = html.match(YT.pagina.videoEnDirecto);
  if (!m) throw new YTError('canal', 'Ese canal no tiene ningún directo en emisión ahora mismo.', 'Si sí está en directo, YouTube cambió la página del canal (sección 1 → pagina.videoEnDirecto).');
  return m[1];
}

// Abre el chat emergente y prepara la sesión de lectura
async function openChat(videoId) {
  const html = await getText(YT.urls.chatEmergente(videoId), 'pagina');
  const cfg = k => (html.match(new RegExp(`"${k}":"([^"]+)"`)) || [])[1];
  const s = {
    videoId,
    apiKey: cfg(YT.pagina.claveApi),
    clientVersion: cfg(YT.pagina.versionCliente),
    visitor: cfg(YT.pagina.visitante),
    avisos: [],
  };
  if (!s.clientVersion) { s.clientVersion = YT.cliente.versionDeReserva; s.avisos.push('No se encontró la versión del cliente; se usa la de reserva (sección 1 → pagina.versionCliente).'); }

  const data = extractJSON(html, YT.pagina.datosIniciales);
  if (!data) throw new YTError('datos', 'No se encuentran los datos del chat en la página.', 'YouTube cambió cómo guarda los datos (sección 1 → pagina.datosIniciales).');
  const lc = YT.rutas.chatEnPagina(data);
  if (!lc) throw new YTError('sinChat', 'Ese vídeo no tiene chat en directo (¿terminó o el chat está desactivado?).', 'Si el chat sí está activo, YouTube cambió la ruta (sección 1 → rutas.chatEnPagina).');

  // Elegir "Chat en vivo" (todos los mensajes) y no "Chat destacado"
  const items = YT.rutas.selectorDeChat(lc) || [];
  const all = items[1]?.continuation?.reloadContinuationData?.continuation;
  if (!all) s.avisos.push('No se encontró el selector "Chat en vivo"; se lee el "Chat destacado" (puede faltar algún mensaje).');
  s.continuation = all || contOf(lc.continuations);
  if (!s.continuation) throw new YTError('configuracion', 'No se encuentra el punto de inicio del chat.', 'Sección 1 → rutas.selectorDeChat / continuations.');
  s.iniciales = (lc.actions || []).map(YT.rutas.nuevoMensaje).filter(Boolean);
  s.encuestaInicial = (lc.actions || []).map(a => YT.rutas.encuestaNueva(a) || YT.rutas.encuestaVotos(a)).filter(Boolean).pop() || null;
  return s;
}

// Pide a YouTube los mensajes nuevos de una sesión
async function fetchChat(s) {
  const body = JSON.stringify({ context: { client: { clientName: YT.cliente.nombre, clientVersion: s.clientVersion, visitorData: s.visitor, hl: YT.cliente.idioma, gl: YT.cliente.pais } }, continuation: s.continuation });
  const text = await getText(YT.urls.pedirMensajes + (s.apiKey ? '&key=' + s.apiKey : ''), 'peticion',
    { method: 'POST', headers: { ...HEADERS(), 'content-type': 'application/json', origin: 'https://www.youtube.com' }, body });
  let json;
  try { json = JSON.parse(text); } catch { throw new YTError('respuesta', 'La respuesta de YouTube no es válida.'); }
  const lcc = YT.rutas.respuestaChat(json);
  if (!lcc) return { ended: true };
  const c = lcc.continuations?.[0] || {};
  const d = c.invalidationContinuationData || c.timedContinuationData || c.reloadContinuationData || {};
  if (d.continuation) s.continuation = d.continuation;
  return { actions: lcc.actions || [], timeoutMs: d.timeoutMs };
}

// Encuesta de YouTube -> { id, pregunta, autor, votos, opciones: [{ texto, pct }] }
// pct es null hasta que YouTube manda los primeros porcentajes
function leerEncuesta(p) {
  const h = p.header?.pollHeaderRenderer || {};
  const meta = (h.metadataText?.runs || []).map(r => r.text || '');
  const votosTxt = meta.find(x => /\d/.test(x) && !/hace|ago/i.test(x)) || '';
  // «415 votos», «1.234 votos», «1,2 mil votos», «3.4K votes»: se guarda el texto tal cual y un número aproximado
  const mv = votosTxt.match(/([\d][\d.,\s]*)\s*(mil|k|m)?/i) || [];
  const votos = !mv[1] ? 0 : mv[2] ? Math.round(parseFloat(mv[1].replace(/\s/g, '').replace(',', '.')) * (/m$/i.test(mv[2]) && !/mil/i.test(mv[2]) ? 1e6 : 1e3)) : Number(mv[1].replace(/\D/g, '')) || 0;
  return {
    id: p.liveChatPollId || '',
    pregunta: plain(h.pollQuestion),
    autor: meta[0] || '',
    votos, votosTexto: votosTxt.trim(),
    opciones: (p.choices || []).map(c => ({ texto: plain(c.text), pct: typeof c.voteRatio === 'number' ? Math.round(c.voteRatio * 1000) / 10 : null })),
  };
}

// =============================================================================
// 4. Traducir cada mensaje de YouTube al formato de la app
// =============================================================================
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = (o, keys) => { if (!o) return undefined; for (const k of keys) if (o[k] !== undefined) return o[k]; return undefined; };
const F = (o, campo) => get(o, YT.campos[campo]);
const plain = t => !t ? '' : t.simpleText != null ? t.simpleText : (t.runs || []).map(r => r.text ?? (r.emoji ? (r.emoji.shortcuts?.[0] || '') : '')).join('');

function runsToHTML(t) {
  if (!t) return '';
  if (t.simpleText != null) return esc(t.simpleText);
  return (t.runs || []).map(r => {
    if (r.text != null) return esc(r.text);
    if (r.emoji) {
      const e = r.emoji;
      if (!e.isCustomEmoji && e.emojiId && !/^UC/.test(e.emojiId)) return esc(e.emojiId);   // emoji normal
      const url = (e.image?.thumbnails || []).slice(-1)[0]?.url || '';                       // emoji del canal
      const alt = e.shortcuts?.[0] || e.searchTerms?.[0] || '';
      return url ? `<img class="emote" src="${esc(url)}" alt="${esc(alt)}">` : esc(alt);
    }
    return '';
  }).join('');
}
const thumb = obj => { let u = ((obj?.thumbnails || []).slice(-1)[0] || {}).url || ''; if (u.startsWith('//')) u = 'https:' + u; return u; };
const argb = n => n == null ? null : '#' + (Number(n) >>> 0 & 0xFFFFFF).toString(16).padStart(6, '0');
function tierFromColor(hex) {
  if (!hex) return 0;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = rgb(hex); let best = 0, bd = Infinity;
  YT.coloresNivel.forEach((t, i) => { const [R, G, B] = rgb(t); const d = (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
}
function parseBadges(badges) {
  const roles = []; let memberMonths;
  for (const b of badges || []) {
    const r = get(b, YT.insignias.contenedor); if (!r) continue;
    const icon = r.icon?.iconType;
    if (YT.insignias.dueno.includes(icon)) roles.push('owner');
    else if (YT.insignias.mod.includes(icon)) roles.push('mod');
    else if (YT.insignias.verificado.includes(icon)) roles.push('verified');
    else if (r.customThumbnail) {
      roles.push('member');
      const tip = r.tooltip || r.accessibility?.accessibilityData?.label || '';
      const n = tip.match(/(\d+)\s*(month|mes|year|año)/i);
      if (n) memberMonths = /year|año/i.test(n[2]) ? Number(n[1]) * 12 : Number(n[1]);
      else if (/new|nuev/i.test(tip)) memberMonths = 0;
    }
  }
  return { roles, memberMonths };
}
const tipoDe = kind => Object.keys(YT.tipos).find(t => YT.tipos[t].includes(kind));

// Devuelve { msg, problema }: problema != null si el mensaje no se entendió bien
function analyze(item) {
  const kind = Object.keys(item || {})[0];
  const r = item?.[kind];
  if (!r) return { msg: null, problema: 'Mensaje vacío' };
  const tipo = tipoDe(kind);
  if (!tipo) return { msg: null, kind, problema: YT.ignorados.includes(kind) ? null : `Tipo de mensaje desconocido: ${kind}` };

  const base = (src = r) => {
    const b = parseBadges(F(src, 'insignias'));
    return { id: F(r, 'id'), ts: Number(F(r, 'hora') || Date.now() * 1000) / 1000,
      name: plain(F(src, 'autor')).replace(/^@/, ''), channelId: F(r, 'canalAutor') || '',
      avatar: thumb(F(src, 'foto')), roles: b.roles, memberMonths: b.memberMonths };
  };
  let msg, problema = null;
  switch (tipo) {
    case 'chat':
      msg = { ...base(), type: 'chat', html: runsToHTML(F(r, 'mensaje')), text: plain(F(r, 'mensaje')) };
      if (F(r, 'mensaje') === undefined) problema = 'Mensaje de chat sin texto (¿cambió el campo "mensaje"?)';
      break;
    case 'superchat': {
      const color = argb(F(r, 'colorSuperChat'));
      msg = { ...base(), type: 'superchat', label: plain(F(r, 'importe')), tier: tierFromColor(color), color, html: runsToHTML(F(r, 'mensaje')), text: plain(F(r, 'mensaje')) };
      if (!msg.label) problema = 'Super Chat sin importe (¿cambió el campo "importe"?)';
      break;
    }
    case 'sticker': {
      const color = argb(F(r, 'colorSticker'));
      msg = { ...base(), type: 'sticker', label: plain(F(r, 'importe')), tier: tierFromColor(color), color, sticker: thumb(F(r, 'imagenSticker')), html: '', text: '' };
      if (!msg.label) problema = 'Super Sticker sin importe (¿cambió el campo "importe"?)';
      break;
    }
    case 'miembro': {
      const m = F(r, 'mensaje');
      msg = m
        ? { ...base(), type: 'milestone', title: plain(F(r, 'tituloMiembro')), html: runsToHTML(m), text: plain(m) }
        : { ...base(), type: 'member', title: plain(F(r, 'subtituloMiembro')), html: '', text: '' };
      break;
    }
    case 'regalo': {
      const h = YT.rutas.regaloCabecera(F(r, 'cabeceraRegalo')) || {};
      const title = plain(F(h, 'tituloRegalo'));
      msg = { ...base(h), type: 'gift', count: Number((title.match(/(\d+)/) || [])[1] || 1), title, html: '', text: '' };
      if (!title) problema = 'Regalo de membresías sin título (¿cambió la cabecera del regalo?)';
      break;
    }
    case 'regaloYT': {
      const vm = x => (x && x.content != null) ? String(x.content) : plain(x);
      const img = o => { const s = o?.sources || o?.image?.sources || o?.avatarViewModel?.image?.sources || []; let u = (s[0] || {}).url || ''; if (u.startsWith('//')) u = 'https:' + u; return u; };
      const fotos = F(r, 'fotoRegaloYT')?.avatarViewModel?.image?.sources || [];
      const texto = vm(F(r, 'textoRegaloYT')).trim();
      msg = { id: F(r, 'id'), ts: Date.now(), name: vm(F(r, 'autorRegaloYT')).trim().replace(/^@/, ''), channelId: '',
        avatar: ((fotos[fotos.length - 1] || {}).url || ''), roles: [], type: 'regaloyt',
        title: texto, sticker: img(F(r, 'imagenRegaloYT')), html: esc(texto), text: texto };
      if (!texto) problema = 'Regalo de YouTube sin texto (¿cambió el campo "textoRegaloYT"?)';
      break;
    }
    case 'regaloRecibido':
      msg = { ...base(), type: 'giftreceived', html: runsToHTML(F(r, 'mensaje')), text: plain(F(r, 'mensaje')) };
      break;
  }
  if (!msg.name) { problema = problema || 'Mensaje sin nombre de autor (¿cambió el campo "autor"?)'; msg.name = 'Anónimo'; }
  if (!msg.id) problema = problema || 'Mensaje sin identificador (¿cambió el campo "id"?)';
  return { msg, kind, problema };
}
const normalize = item => analyze(item).msg;

// =============================================================================
// 5. Lector continuo + salud (para el aviso del panel)
// =============================================================================
const MUESTRAS = path.join(__dirname, 'muestras-nuevas');
function guardarMuestra(nombre, item) {
  try {
    fs.mkdirSync(MUESTRAS, { recursive: true });
    const f = path.join(MUESTRAS, nombre.replace(/[^\w.-]/g, '_') + '.json');
    if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(item, null, 2));
  } catch {}
}

class YouTubeChat {
  constructor({ onMessage, onStatus, onDelete, onRaw, onHealth, onPoll, onPollEnd }) {
    this.onPoll = onPoll || (() => {}); this.onPollEnd = onPollEnd || (() => {});
    this.onMessage = onMessage; this.onStatus = onStatus || (() => {}); this.onDelete = onDelete || (() => {});
    this.onRaw = onRaw; this.onHealth = onHealth || (() => {});
    this.running = false; this.seen = new Set();
    this.resetHealth();
  }
  resetHealth() {
    this.health = { peticiones: 0, fallosSeguidos: 0, mensajes: 0, problemas: 0, ultimoProblema: '', ultimoError: '', pasoError: '', desconocidos: {}, avisos: [], desde: Date.now(), ultimoMensaje: 0 };
  }

  async start(input) {
    this.stop();
    const run = this.runId = Symbol();
    this.running = true;
    this.resetHealth();
    this.onStatus({ state: 'connecting', input });
    try {
      const videoId = await resolveVideoId(input);
      if (this.runId !== run) return;
      const s = await openChat(videoId);
      if (this.runId !== run) return;
      this.s = s; this.videoId = videoId;
      this.health.avisos = s.avisos;
      for (const it of s.iniciales) { const id = Object.values(it)[0]?.id; if (id) this.seen.add(id); }
    } catch (e) {
      this.health.ultimoError = e.message; this.health.pasoError = e.paso || ''; this.onHealth(this.health);
      throw e;
    }
    let title = '', channel = '';
    try { const o = JSON.parse(await getText(YT.urls.infoVideo(this.videoId), 'pagina')); title = o.title; channel = o.author_name; } catch {}
    this.title = title; this.channel = channel;
    this.onStatus({ state: 'live', videoId: this.videoId, title, channel });
    this.onHealth(this.health);
    if (this.s.encuestaInicial) { try { this.onPoll(leerEncuesta(this.s.encuestaInicial)); } catch {} }
    this.loop(run);
  }

  async loop(run) {
    const h = this.health;
    while (this.running && this.runId === run) {
      let wait = 1500;
      try {
        const r = await fetchChat(this.s);
        h.peticiones++;
        if (r.ended) { this.onStatus({ state: 'ended', videoId: this.videoId }); this.running = false; break; }
        for (const a of r.actions) {
          const item = YT.rutas.nuevoMensaje(a);
          if (item) {
            const kind = Object.keys(item)[0];
            if (this.onRaw && !YT.tipos.chat.includes(kind)) this.onRaw(kind, item);
            let res;
            try { res = analyze(item); } catch (e) { res = { msg: null, kind, problema: 'Error leyendo el mensaje: ' + e.message }; }
            if (res.problema) {
              // un tipo nuevo desconocido solo es un aviso; los problemas de formato sí cuentan como avería
              if (res.problema.startsWith('Tipo de mensaje desconocido')) h.desconocidos[kind] = (h.desconocidos[kind] || 0) + 1;
              else { h.problemas++; h.ultimoProblema = res.problema; }
              guardarMuestra(kind + (res.msg ? '-problema' : ''), item);
            }
            const msg = res.msg;
            if (msg && msg.id && !this.seen.has(msg.id)) {
              this.seen.add(msg.id);
              if (this.seen.size > 20000) this.seen = new Set([...this.seen].slice(-5000));
              h.mensajes++; h.ultimoMensaje = Date.now();
              this.onMessage(msg);
            }
          }
          const del = YT.rutas.mensajeBorrado(a);
          if (del) this.onDelete(del);
          // encuestas (un fallo aquí nunca debe parar el chat)
          try {
            const enc = YT.rutas.encuestaNueva(a) || YT.rutas.encuestaVotos(a);
            if (enc) this.onPoll(leerEncuesta(enc));
            const fin = YT.rutas.encuestaQuitada(a);
            if (fin) this.onPollEnd(fin);
          } catch {}
        }
        // YouTube sugiere hasta 10 s (su web recibe avisos al instante por otro canal);
        // aquí preguntamos cada ~1 s para que el chat llegue casi al momento.
        wait = Math.min(Math.max(r.timeoutMs || YT.cliente.esperaMax, YT.cliente.esperaMin), YT.cliente.esperaMax);
        if (h.fallosSeguidos) this.onStatus({ state: 'live', videoId: this.videoId, title: this.title, channel: this.channel });
        h.fallosSeguidos = 0; h.ultimoError = ''; h.pasoError = '';
      } catch (e) {
        h.fallosSeguidos++; h.ultimoError = e.message; h.pasoError = e.paso || '';
        wait = Math.min(1000 * 2 ** h.fallosSeguidos, 20000);
        this.onStatus({ state: 'retrying', error: e.message, videoId: this.videoId });
        if (h.fallosSeguidos >= 8) { // tras varios fallos, volver a abrir el chat desde cero
          try { if (this.runId === run) { await this.start(this.videoId); return; } } catch {}
        }
      }
      this.onHealth(h);
      await new Promise(r => setTimeout(r, wait));
    }
  }

  stop() { this.running = false; this.runId = null; }
}

function contOf(conts) {
  const c = conts?.[0] || {};
  return (c.invalidationContinuationData || c.timedContinuationData || c.reloadContinuationData || {}).continuation;
}
function extractJSON(html, marca) {
  const key = html.indexOf(marca);
  if (key < 0) return null;
  const start = html.indexOf('{', key);
  let depth = 0, inStr = false, escp = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inStr) { if (escp) escp = false; else if (ch === '\\') escp = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) { try { return JSON.parse(html.slice(start, i + 1)); } catch { return null; } }
  }
  return null;
}

module.exports = { YT, YTError, PASOS, YouTubeChat, resolveVideoId, openChat, fetchChat, analyze, normalize, leerEncuesta };

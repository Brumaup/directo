// =============================================================================
// LECTOR DE TWITCH: lee el chat de un canal con el chat OFICIAL y público de Twitch (IRC por WebSocket),
// como espectador anónimo: sin cuenta, sin claves, sin servidor.
// Traduce todo al mismo formato que youtube.js, así el panel, OBS y Automático funcionan igual:
//   mensaje → 'chat' · bits → 'superchat' (label «500 bits», usd ≈ bits/100)
//   sub → 'member' · resub → 'milestone' · subs regaladas → 'gift' · raid → 'regaloyt' (raid: true)
// Si Twitch corta la conexión, se vuelve a conectar sola.
// =============================================================================
'use strict';
const URL_IRC = 'wss://irc-ws.chat.twitch.tv:443';
// título del directo: la misma consulta pública que hace la web de Twitch (sin cuenta). Si falla, solo no sale el título.
const GQL = 'https://gql.twitch.tv/gql', GQL_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// valores de las etiquetas IRCv3: \s = espacio, \: = ;, \\ = \
const desc = v => String(v || '').replace(/\\(.)/g, (_, c) => ({ s: ' ', ':': ';', '\\': '\\', r: '\r', n: '\n' }[c] ?? c));

// «@a=1;b=2 :nick!x@y COMANDO #canal :texto»
function parsear(linea) {
  let tags = {}, resto = linea;
  if (resto[0] === '@') {
    const i = resto.indexOf(' ');
    for (const par of resto.slice(1, i).split(';')) { const j = par.indexOf('='); tags[par.slice(0, j)] = desc(par.slice(j + 1)); }
    resto = resto.slice(i + 1);
  }
  let prefijo = '';
  if (resto[0] === ':') { const i = resto.indexOf(' '); prefijo = resto.slice(1, i); resto = resto.slice(i + 1); }
  const k = resto.indexOf(' :');
  const texto = k >= 0 ? resto.slice(k + 2) : '';
  const [cmd, ...params] = (k >= 0 ? resto.slice(0, k) : resto).split(' ');
  return { tags, prefijo, cmd, params, texto };
}

// texto + emotes de Twitch («25:0-4,12-16/1902:6-10») → HTML con imágenes
function aHTML(texto, emotes) {
  const ch = Array.from(texto || ''), marcas = [];
  for (const grupo of String(emotes || '').split('/').filter(Boolean)) {
    const [id, pos] = grupo.split(':');
    for (const r of (pos || '').split(',')) { const [a, b] = r.split('-').map(Number); if (!isNaN(a)) marcas.push({ a, b, id }); }
  }
  marcas.sort((x, y) => x.a - y.a);
  let html = '', i = 0;
  for (const m of marcas) {
    if (m.a < i) continue;
    html += esc(ch.slice(i, m.a).join(''));
    const nombre = ch.slice(m.a, m.b + 1).join('');
    html += `<img class="emote" src="https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(m.id)}/default/dark/2.0" alt="${esc(nombre)}" title="${esc(nombre)}">`;
    i = m.b + 1;
  }
  return html + esc(ch.slice(i).join(''));
}

// los «cheers» van escritos en el texto (Cheer100, Kappa50…): se quitan, el importe ya sale aparte
const CHEER = /(^|\s)(cheer|cheerwhal|biblethump|corgo|uni|showlove|party|seemsgood|pride|kappa|frankerz|heyguys|dansgame|elegiggle|trihard|kreygasm|4head|swiftrage|notlikethis|failfish|vohiyo|pjsalt|mrdestructoid|bday|ripcheer|shamrock|streamlabs|muxy|holidaycheer|goal|anon|charity)\d+(?=\s|$)/gi;
// nivel de color como en YouTube (0..6) según el valor aproximado en dólares
const nivel = usd => usd >= 100 ? 6 : usd >= 50 ? 5 : usd >= 20 ? 4 : usd >= 10 ? 3 : usd >= 5 ? 2 : usd >= 2 ? 1 : 0;

function roles(tags) {
  const b = tags.badges || '', r = [];
  if (/(^|,)broadcaster\//.test(b)) r.push('owner');
  else if (/(^|,)moderator\//.test(b) || tags.mod === '1') r.push('mod');
  if (/(^|,)(subscriber|founder)\//.test(b)) r.push('member');
  const meses = Number(((tags['badge-info'] || '').match(/subscriber\/(\d+)/) || [])[1]) || undefined;
  return { roles: r, memberMonths: meses };
}

class TwitchChat {
  constructor({ onMessage, onDelete, onStatus, onRaw, log = () => {} }) {
    Object.assign(this, { onMessage, onDelete, onStatus, onRaw: onRaw || (() => {}), log });
    this.ws = null; this.canal = ''; this.parar = true; this.intentos = 0; this.timer = null;
    this.estado = { plat: 'twitch', state: 'idle' };
  }
  status(s) { this.estado = { plat: 'twitch', canal: this.canal, ...s }; this.onStatus(this.estado); }

  // acepta «twitch.tv/canal», «https://www.twitch.tv/canal/...» o «canal»
  static canalDe(input) {
    const s = String(input || '').trim();
    // también el chat emergente (twitch.tv/popout/canal/chat) y el del panel de creador (dashboard.twitch.tv/.../u/canal/...)
    const m = s.match(/twitch\.tv\/(?:.*?\/)?u\/([a-z0-9_]{3,25})/i) || s.match(/twitch\.tv\/(?:popout\/|embed\/)?([a-z0-9_]{3,25})/i) || s.match(/^@?([a-z0-9_]{3,25})$/i);
    return m ? m[1].toLowerCase() : '';
  }

  start(input) {
    const canal = TwitchChat.canalDe(input);
    if (!canal) { const e = new Error('No entiendo ese canal de Twitch. Pega algo como twitch.tv/tucanal'); this.status({ state: 'error', error: e.message }); throw e; }
    this.stop(true);
    this.canal = canal; this.parar = false; this.intentos = 0; this.titulo = ''; this.nombre = canal; this.enVivo = undefined;
    this.conectar(); this.mirarTitulo();
    clearInterval(this.tTitulo); this.tTitulo = setInterval(() => this.mirarTitulo(), 3 * 60 * 1000);
  }
  stop(silencio) {
    this.parar = true; clearTimeout(this.timer); clearInterval(this.tTitulo);
    if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    if (!silencio) this.status({ state: 'idle' });
  }

  async mirarTitulo() {
    if (this.parar) return;
    try {
      const r = await fetch(GQL, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'client-id': GQL_ID, 'content-type': 'application/json' },
        body: JSON.stringify({ query: 'query($l:String!){user(login:$l){displayName stream{title} broadcastSettings{title}}}', variables: { l: this.canal } }) });
      const u = (await r.json()).data?.user; if (!u) return;
      const titulo = u.stream?.title || u.broadcastSettings?.title || '', vivo = !!u.stream;
      this.nombre = u.displayName || this.canal;
      if (titulo !== this.titulo || vivo !== this.enVivo) { this.titulo = titulo; this.enVivo = vivo; if (this.estado.state === 'live') this.status({ ...this.estado, title: titulo, nombre: this.nombre, enVivo: vivo }); }
    } catch {}
  }

  conectar() {
    this.status({ state: 'connecting' });
    let ws;
    try { ws = new WebSocket(URL_IRC); } catch (e) { return this.reintentar(e.message); }
    this.ws = ws;
    ws.onopen = () => {
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send('PASS SCHMOOPIIE');                                     // anónimo: solo lectura
      ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000)));
      ws.send('JOIN #' + this.canal);
    };
    ws.onmessage = ev => { for (const l of String(ev.data).split('\r\n')) if (l) { try { this.linea(l); } catch (e) { this.log('twitch', e); } } };
    ws.onclose = () => { if (this.ws === ws) { this.ws = null; this.reintentar('Twitch cerró la conexión'); } };
    ws.onerror = () => {};
  }
  reintentar(motivo) {
    if (this.parar) return;
    const espera = Math.min(30, 2 ** Math.min(this.intentos++, 5));   // 1, 2, 4… hasta 30 s
    this.status({ state: 'connecting', error: motivo + ' · reintentando en ' + espera + ' s' });
    clearTimeout(this.timer); this.timer = setTimeout(() => this.conectar(), espera * 1000);
  }

  linea(l) {
    const p = parsear(l);
    switch (p.cmd) {
      case 'PING': this.ws && this.ws.send('PONG :' + p.texto); return;
      case 'RECONNECT': try { this.ws.close(); } catch {} return;
      case 'ROOMSTATE': if (this.estado.state !== 'live') { this.intentos = 0; this.status({ state: 'live', title: this.titulo, nombre: this.nombre, enVivo: this.enVivo }); } return;
      case 'NOTICE': if (/does not exist|suspended|banned/i.test(p.texto)) { this.parar = true; this.status({ state: 'error', error: 'Twitch: ' + p.texto }); } return;
      case 'CLEARMSG': if (p.tags['target-msg-id']) this.onDelete('tw-' + p.tags['target-msg-id']); return;
      case 'PRIVMSG': return this.privmsg(p);
      case 'USERNOTICE': return this.usernotice(p);
    }
  }

  base(p) {
    const t = p.tags, r = roles(t);
    return {
      id: 'tw-' + (t.id || Date.now() + Math.random()), plat: 'twitch', ts: Number(t['tmi-sent-ts']) || Date.now(),
      name: t['display-name'] || (p.prefijo.split('!')[0]), channelId: t['user-id'] || '', avatar: '', color: t.color || '',
      roles: r.roles, memberMonths: r.memberMonths,
    };
  }

  privmsg(p) {
    let texto = p.texto;
    if (texto.startsWith('\u0001ACTION ')) texto = texto.slice(8).replace(/\u0001$/, '');   // /me
    const bits = Number(p.tags.bits) || 0;
    if (bits > 0) {
      const usd = bits / 100, limpio = texto.replace(CHEER, ' ').replace(/\s+/g, ' ').trim();
      this.onRaw('twitch-bits', p.tags);
      // si se quitan los cheers, los emotes ya no cuadran: el texto va sin imágenes
      return this.onMessage({ ...this.base(p), type: 'superchat', label: bits + ' bits', usd, tier: nivel(usd), html: esc(limpio), text: limpio });
    }
    this.onMessage({ ...this.base(p), type: 'chat', html: aHTML(texto, p.tags.emotes), text: texto });
  }

  usernotice(p) {
    const t = p.tags, id = t['msg-id'], b = this.base(p), msg = p.texto ? aHTML(p.texto, t.emotes) : '';
    const plan = { Prime: 'Prime', 1000: 'Nivel 1', 2000: 'Nivel 2', 3000: 'Nivel 3' }[t['msg-param-sub-plan']] || '';
    this.onRaw('twitch-' + id, t);
    switch (id) {
      case 'sub':
        return this.onMessage({ ...b, type: 'member', title: 'Nueva suscripción' + (plan ? ' · ' + plan : ''), html: msg, text: p.texto });
      case 'resub': {
        const meses = Number(t['msg-param-cumulative-months']) || b.memberMonths || 1;
        return this.onMessage({ ...b, type: 'milestone', memberMonths: meses, title: `Suscrito desde hace ${meses} ${meses === 1 ? 'mes' : 'meses'}`, html: msg, text: p.texto });
      }
      case 'submysterygift': {
        const n = Number(t['msg-param-mass-gift-count']) || 1;
        return this.onMessage({ ...b, type: 'gift', count: n, title: `regaló ${n} ${n > 1 ? 'suscripciones' : 'suscripción'}`, html: '', text: '' });
      }
      case 'subgift': {
        const para = t['msg-param-recipient-display-name'] || '';
        // si es parte de una tanda (submysterygift), ya salió la tanda: este solo se apunta
        if (t['msg-param-community-gift-id']) return this.onMessage({ ...b, type: 'giftreceived', html: esc('regaló una suscripción a ' + para), text: '' });
        return this.onMessage({ ...b, type: 'gift', count: 1, title: 'regaló una suscripción a ' + para, html: '', text: '' });
      }
      case 'raid': {
        const n = Number(t['msg-param-viewerCount']) || 0;
        return this.onMessage({ ...b, name: t['msg-param-displayName'] || b.name, type: 'regaloyt', raid: true, title: `llega con una raid de ${n} ${n === 1 ? 'persona' : 'personas'}`, html: '', text: '' });
      }
      default:
        if (p.texto) this.onMessage({ ...b, type: 'chat', html: msg, text: p.texto });   // anuncios, etc.: como mensaje normal
    }
  }
}

module.exports = { TwitchChat, parsear, aHTML };

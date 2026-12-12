// =============================================================================
// LECTOR DE KICK: lee el chat de un canal como visitante anónimo (sin cuenta ni claves), igual que kick.com.
// Cómo se conecta (como la web de Kick, comprobado el 12-12):
//   1. datos del canal         GET  kick.com/api/v2/channels/<canal>          → id del canal y de la sala de chat
//   2. qué sistema usar        POST web.kick.com/api/v1/realtime/channels/<id>/chat/connection  → Centrifugo (o Pusher)
//   3. credencial de invitado  POST web.kick.com/api/v1/realtime/auth/connection (caduca ~45 min: se renueva sola)
//   4. escuchar                chatrooms.<sala>.v2 y channel.<id>
// Las direcciones y nombres van en una «RECETA» (solo datos, nunca código). Si Kick cambia una dirección o un
// nombre, se cambia kick-receta.json en GitHub y el botón «Reparar» la descarga, sin actualizar la app.
// Traduce todo al formato de youtube.js: mensaje → 'chat' · Kicks → 'superchat' · sub → 'member'/'milestone'
//   · subs regaladas → 'gift' · host/raid → 'regaloyt' (raid: true).
// =============================================================================
'use strict';
const fs = require('fs'), path = require('path');

const RECETA_BASE = {
  version: 1,
  canal: 'https://kick.com/api/v2/channels/{canal}',
  conexion: 'https://web.kick.com/api/v1/realtime/channels/{idCanal}/chat/connection',
  credencial: 'https://web.kick.com/api/v1/realtime/auth/connection',
  salas: ['chatrooms.{idSala}.v2', 'channel.{idCanal}'],
  // si Kick no dice qué usar, se prueba esto, en orden
  reserva: [
    { provider: 'centrifugo', url: 'wss://realtime.us-east-1.platform.kick.com/connection/websocket' },
    { provider: 'pusher', appKey: '32cbd69e4b950bf97679', cluster: 'us2' },
  ],
  eventos: {
    mensaje: ['ChatMessageEvent'], borrado: ['MessageDeletedEvent'],
    sub: ['SubscriptionEvent', 'ChannelSubscriptionEvent'], regalo: ['GiftedSubscriptionsEvent', 'LuckyUsersWhoGotGiftSubscriptionsEvent'],
    kicks: ['KicksGifted', 'GiftedKicksEvent'], host: ['StreamHostEvent', 'StreamHostedEvent'],
  },
  kicksPorDolar: 100,
  urlEmote: 'https://files.kick.com/emotes/{id}/fullsize',
  // dónde se descarga la receta nueva al pulsar «Reparar»
  remota: 'https://raw.githubusercontent.com/Brumaup/directo/main/kick-receta.json',
};
const UA = { accept: 'application/json', 'content-type': 'application/json', origin: 'https://kick.com', referer: 'https://kick.com/',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nivel = usd => usd >= 100 ? 6 : usd >= 50 ? 5 : usd >= 20 ? 4 : usd >= 10 ? 3 : usd >= 5 ? 2 : usd >= 2 ? 1 : 0;
const rell = (t, v) => String(t).replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(v[k] ?? ''));
const nombreEv = e => String(e || '').split(/[\\.]/).pop();   // «App\Events\ChatMessageEvent» → «ChatMessageEvent»
const json = d => { if (typeof d !== 'string') return d || {}; try { return JSON.parse(d); } catch { return {}; } };

class KickChat {
  constructor({ dir, onMessage, onDelete, onStatus, onRaw, log = () => {} }) {
    Object.assign(this, { dir, onMessage, onDelete, onStatus, onRaw: onRaw || (() => {}), log });
    this.archivoReceta = path.join(dir || __dirname, 'kick-receta.json');
    this.receta = this.cargarReceta();
    this.ws = null; this.canal = ''; this.parar = true; this.intentos = 0; this.timers = [];
    this.pasos = []; this.metodo = ''; this.vistos = new Set();
    this.estado = { plat: 'kick', state: 'idle' };
  }
  cargarReceta() {
    try { const r = JSON.parse(fs.readFileSync(this.archivoReceta, 'utf8').replace(/^﻿/, '')); return { ...RECETA_BASE, ...r, eventos: { ...RECETA_BASE.eventos, ...(r.eventos || {}) } }; }
    catch { return { ...RECETA_BASE }; }
  }
  status(s) { this.estado = { plat: 'kick', canal: this.canal, metodo: this.metodo, ...s }; this.onStatus(this.estado); }
  paso(nombre, ok, detalle = '') { this.pasos.push({ nombre, ok, detalle: String(detalle).slice(0, 200), hora: new Date().toISOString().slice(11, 19) }); if (this.pasos.length > 30) this.pasos.shift(); }
  // el título del directo puede cambiar: se mira cada 3 min (solo mientras está conectado)
  vigilarTitulo() {
    clearInterval(this.tTitulo);
    this.tTitulo = setInterval(async () => {
      if (this.parar) return clearInterval(this.tTitulo);
      try { const ch = await this.pedir(rell(this.receta.canal, { canal: this.canal })); const t = ch.livestream?.session_title || '', v = !!ch.livestream;
        if (t !== this.titulo || v !== this.enVivo) { this.titulo = t; this.enVivo = v; if (this.estado.state === 'live') this.status({ ...this.estado, title: t, enVivo: v }); } } catch {}
    }, 3 * 60 * 1000);
  }
  limpiarTimers() { this.timers.forEach(clearTimeout); this.timers = []; }

  static canalDe(input) {
    const s = String(input || '').trim();
    const m = s.match(/kick\.com\/(?:popout\/)?([a-z0-9_\-]{2,30})/i) || s.match(/^@?([a-z0-9_\-]{2,30})$/i);
    return m ? m[1].toLowerCase() : '';
  }

  start(input) {
    const canal = KickChat.canalDe(input);
    if (!canal) { const e = new Error('No entiendo ese canal de Kick. Pega algo como kick.com/tucanal'); this.status({ state: 'error', error: e.message }); throw e; }
    this.stop(true);
    this.canal = canal; this.parar = false; this.intentos = 0; this.pasos = [];
    this.conectar();
  }
  stop(silencio) {
    this.parar = true; this.limpiarTimers(); clearInterval(this.tTitulo);
    if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    if (!silencio) this.status({ state: 'idle' });
  }
  reintentar(motivo) {
    if (this.parar) return;
    const espera = Math.min(60, 2 ** Math.min(this.intentos++, 6));
    this.status({ state: 'connecting', error: motivo + ' · reintentando en ' + espera + ' s' });
    this.limpiarTimers(); this.timers.push(setTimeout(() => this.conectar(), espera * 1000));
  }

  async pedir(url, opciones = {}) {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000), ...opciones });
    const t = await r.text();
    if (!r.ok) { const e = new Error('HTTP ' + r.status + (r.status === 403 ? ' (Kick bloqueó la petición)' : '')); e.status = r.status; throw e; }
    try { return JSON.parse(t); } catch { throw new Error('respuesta que no es JSON'); }
  }

  async conectar() {
    const R = this.receta;
    this.status({ state: 'connecting' });
    try {
      // 1. canal
      let ch;
      try { ch = await this.pedir(rell(R.canal, { canal: this.canal })); this.paso('Canal encontrado', true, 'id ' + ch.id + ' · sala ' + ch.chatroom?.id); }
      catch (e) { this.paso('Canal', false, e.message); if (e.status === 404) { this.parar = true; return this.status({ state: 'error', error: 'Kick: no existe el canal «' + this.canal + '»' }); } throw e; }
      this.ids = { canal: this.canal, idCanal: ch.id, idSala: ch.chatroom?.id };
      this.nombre = ch.user?.username || this.canal; this.titulo = ch.livestream?.session_title || ''; this.enVivo = !!ch.livestream;
      this.vigilarTitulo();
      if (!this.ids.idSala) throw new Error('Kick no dio la sala de chat del canal');
      // 2. qué sistema usar (si falla, la reserva de la receta)
      const cid = this.clienteId = this.clienteId || crypto.randomUUID();
      let opciones = [];
      try {
        const c = await this.pedir(rell(R.conexion, this.ids), { method: 'POST', body: JSON.stringify({ client: { id: cid, type: 'web' }, capabilities: { accepted_providers: [{ provider: 'centrifugo' }, { provider: 'pusher' }] } }) });
        opciones = (c.data?.connections || []).map(x => ({ provider: x.provider, url: x.credentials?.url, appKey: x.credentials?.app_key, cluster: x.credentials?.cluster }));
        this.paso('Kick dice que use', true, opciones.map(o => o.provider).join(', ') || 'nada');
      } catch (e) { this.paso('Pedir sistema de chat', false, e.message + ' · uso la reserva de la receta'); }
      for (const o of R.reserva) if (!opciones.some(x => x.provider === o.provider)) opciones.push(o);
      // 3-4. probar cada sistema en orden
      for (const o of opciones) {
        if (this.parar) return;
        const ok = o.provider === 'centrifugo' ? await this.centrifugo(o) : o.provider === 'pusher' ? await this.pusher(o) : false;
        if (ok) return;
      }
      throw new Error('ningún sistema de chat de Kick funcionó');
    } catch (e) {
      this.paso('Conexión', false, e.message); this.log('kick', e);
      this.reintentar('Kick: ' + e.message);
    }
  }

  // abre el WebSocket y espera a que se suscriba (true) o falle (false)
  abrir(url, alAbrir, alMensaje, nombre) {
    return new Promise(listo => {
      let hecho = false; const fin = ok => { if (!hecho) { hecho = true; listo(ok); } };
      let ws; try { ws = new WebSocket(url); } catch (e) { this.paso(nombre, false, e.message); return fin(false); }
      const plazo = setTimeout(() => { this.paso(nombre, false, 'no respondió en 15 s'); try { ws.close(); } catch {} fin(false); }, 15000);
      ws.onopen = () => alAbrir(ws);
      ws.onmessage = ev => { try { alMensaje(ws, String(ev.data), ok => { clearTimeout(plazo); if (ok) { this.ws = ws; this.metodo = nombre; this.intentos = 0; this.status({ state: 'live', title: this.titulo, nombre: this.nombre, enVivo: this.enVivo }); } fin(ok); }); } catch (e) { this.log('kick', e); } };
      ws.onclose = e => {
        clearTimeout(plazo);
        if (!hecho) { this.paso(nombre, false, 'cerrado ' + e.code + ' ' + (e.reason || '')); return fin(false); }
        if (this.ws === ws) { this.ws = null; this.paso(nombre, false, 'se cortó (' + e.code + ')'); this.reintentar('Kick cortó la conexión'); }
      };
      ws.onerror = () => {};
    });
  }

  async centrifugo(o) {
    const R = this.receta;
    let token = '';
    try { const a = await this.pedir(R.credencial, { method: 'POST', body: JSON.stringify({ client_id: this.clienteId }) }); token = a.data?.token || ''; this.paso('Credencial de invitado', !!token, token ? 'ok' : 'vacía'); }
    catch (e) { this.paso('Credencial de invitado', false, e.message); }
    const salas = R.salas.map(s => rell(s, this.ids).replace(/%2E/g, '.'));
    let n = 1, suscritas = 0;
    return this.abrir(o.url, ws => ws.send(JSON.stringify({ id: n++, connect: token ? { token, name: 'js' } : { name: 'js' } })), (ws, datos, listo) => {
      for (const linea of datos.split('\n')) {
        if (!linea) continue;
        const m = JSON.parse(linea);
        if (!Object.keys(m).length) { ws.send('{}'); continue; }                    // ping → pong
        if (m.connect) {
          this.paso('Conectado a Centrifugo', true);
          for (const s of salas) ws.send(JSON.stringify({ id: n++, subscribe: { channel: s } }));
          // renovar la credencial antes de que caduque
          if (m.connect.expires && m.connect.ttl) this.timers.push(setTimeout(() => this.renovar(ws, () => n++), Math.max(30, m.connect.ttl - 120) * 1000));
          continue;
        }
        if (m.subscribe) { if (++suscritas === 1) { this.paso('Escuchando la sala de chat', true, salas[0]); listo(true); } continue; }
        if (m.error) { this.paso('Centrifugo', false, m.error.message || JSON.stringify(m.error)); if (!suscritas) listo(false); continue; }
        if (m.refresh) { this.timers.push(setTimeout(() => this.renovar(ws, () => n++), Math.max(30, (m.refresh.ttl || 2700) - 120) * 1000)); continue; }
        const p = m.push; if (p && p.pub) this.evento(p.pub.data?.event, p.pub.data?.data, p.channel);
      }
    }, 'centrifugo');
  }
  async renovar(ws, siguienteId) {
    if (this.parar || this.ws !== ws) return;
    try {
      const a = await this.pedir(this.receta.credencial, { method: 'POST', body: JSON.stringify({ client_id: this.clienteId }) });
      ws.send(JSON.stringify({ id: siguienteId(), refresh: { token: a.data?.token || '' } }));
      this.paso('Credencial renovada', true);
    } catch (e) { this.paso('Renovar credencial', false, e.message); try { ws.close(); } catch {} }
  }

  async pusher(o) {
    const salas = this.receta.salas.map(s => rell(s, this.ids).replace(/%2E/g, '.'));
    const url = `wss://ws-${o.cluster || 'us2'}.pusher.com/app/${o.appKey}?protocol=7&client=js&version=8.4.0&flash=false`;
    return this.abrir(url, () => {}, (ws, datos, listo) => {
      const m = JSON.parse(datos);
      if (m.event === 'pusher:connection_established') { for (const s of salas) ws.send(JSON.stringify({ event: 'pusher:subscribe', data: { auth: '', channel: s } })); return; }
      if (m.event === 'pusher:ping') return ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
      if (m.event === 'pusher:error') { this.paso('Pusher', false, json(m.data).message || 'error'); return listo(false); }
      if (m.event === 'pusher_internal:subscription_succeeded') { this.paso('Escuchando la sala (Pusher)', true); return listo(true); }
      if (!String(m.event).startsWith('pusher')) this.evento(m.event, m.data, m.channel);
    }, 'pusher');
  }

  // ---------------------------------------------------------------- eventos → formato común
  evento(nombre, datos, sala) {
    const ev = nombreEv(nombre), d = json(datos), E = this.receta.eventos;
    const es = k => (E[k] || []).includes(ev);
    if (es('mensaje')) return this.mensaje(d);
    if (es('borrado')) return d.message?.id && this.onDelete('kk-' + d.message.id);
    // lo que no es un mensaje normal se apunta (registro-eventos.jsonl) para ajustar el formato
    this.onRaw('kick-' + ev, d);
    if (this.vistos.size < 200) this.vistos.add(ev);
    const base = (nombre, idx) => ({ id: 'kk-' + (d.id || ev + '-' + Date.now() + '-' + (idx || 0)), plat: 'kick', ts: Date.now(), name: nombre || '?', channelId: '', avatar: '', roles: [] });
    if (es('sub')) {
      const meses = Number(d.months) || 1;
      return this.onMessage(meses > 1
        ? { ...base(d.username), type: 'milestone', memberMonths: meses, title: `Suscrito desde hace ${meses} meses`, html: '', text: '' }
        : { ...base(d.username), type: 'member', title: 'Nueva suscripción', html: '', text: '' });
    }
    if (es('regalo')) {
      const n = (d.gifted_usernames || d.usernames || []).length || Number(d.gifter_total) || 1;
      return this.onMessage({ ...base(d.gifter_username || d.gifter?.username), type: 'gift', count: n, title: `regaló ${n} ${n > 1 ? 'suscripciones' : 'suscripción'}`, html: '', text: '' });
    }
    if (es('kicks')) {
      const cant = Number(d.gift?.amount ?? d.amount ?? d.kicks) || 0, usd = cant / (this.receta.kicksPorDolar || 100);
      const txt = String(d.message || d.gift?.message || '');
      return this.onMessage({ ...base(d.sender?.username || d.username), type: 'superchat', label: cant + ' Kicks', usd, tier: nivel(usd), html: esc(txt), text: txt });
    }
    if (es('host')) {
      const n = Number(d.number_viewers) || 0;
      return this.onMessage({ ...base(d.host_username), type: 'regaloyt', raid: true, title: `llega con una raid de ${n} ${n === 1 ? 'persona' : 'personas'}`, html: '', text: '' });
    }
  }

  mensaje(d) {
    const s = d.sender || {}, ins = (s.identity?.badges || []).map(b => b.type), r = [];
    if (ins.includes('broadcaster')) r.push('owner'); else if (ins.includes('moderator')) r.push('mod');
    if (ins.includes('subscriber') || ins.includes('founder')) r.push('member');
    const meses = (s.identity?.badges || []).find(b => b.type === 'subscriber')?.count;
    const texto = String(d.content || '');
    // emotes: «[emote:123:Nombre]»
    const html = esc(texto).replace(/\[emote:(\d+):([^\]]*)\]/g, (_, id, n) => `<img class="emote" src="${esc(rell(this.receta.urlEmote, { id }))}" alt="${n}" title="${n}">`);
    this.onMessage({
      id: 'kk-' + d.id, plat: 'kick', ts: Date.parse(d.created_at) || Date.now(), name: s.username || '?', channelId: String(s.id || ''), avatar: '', color: s.identity?.color || '',
      roles: r, memberMonths: meses, type: 'chat', html, text: texto.replace(/\[emote:\d+:([^\]]*)\]/g, '$1'),
    });
  }

  // ---------------------------------------------------------------- Reparar e informe
  async reparar() {
    let detalle = 'sin cambios';
    try {
      const r = await fetch(this.receta.remota || RECETA_BASE.remota, { signal: AbortSignal.timeout(15000) });
      if (r.ok) {
        const nueva = await r.json();
        // solo datos: se aceptan textos, listas y objetos simples, nada que se ejecute
        if (typeof nueva !== 'object' || Array.isArray(nueva)) throw new Error('receta no válida');
        if ((nueva.version || 0) > (this.receta.version || 0) || JSON.stringify(nueva) !== JSON.stringify(this.leerArchivo())) {
          fs.writeFileSync(this.archivoReceta, JSON.stringify(nueva, null, 2)); this.receta = this.cargarReceta(); detalle = 'receta nueva v' + (nueva.version || '?');
        } else detalle = 'la receta ya estaba al día';
      } else detalle = 'no hay receta en GitHub (' + r.status + ')';
    } catch (e) { detalle = 'no se pudo descargar la receta: ' + e.message; }
    this.paso('Reparar', true, detalle);
    if (this.canal) { this.parar = false; this.intentos = 0; this.limpiarTimers(); if (this.ws) { const w = this.ws; this.ws = null; try { w.close(); } catch {} } this.conectar(); }
    return detalle;
  }
  leerArchivo() { try { return JSON.parse(fs.readFileSync(this.archivoReceta, 'utf8').replace(/^﻿/, '')); } catch { return null; } }
  informe() {
    return ['Informe de Kick · ' + new Date().toISOString(), 'Canal: ' + (this.canal || '-') + ' · estado: ' + this.estado.state + (this.estado.error ? ' (' + this.estado.error + ')' : ''),
      'Sistema: ' + (this.metodo || '-') + ' · receta v' + (this.receta.version || '?'), 'Eventos especiales vistos: ' + ([...this.vistos].join(', ') || 'ninguno'), '',
      ...this.pasos.map(p => `${p.hora} ${p.ok ? '✔' : '✘'} ${p.nombre}${p.detalle ? ' · ' + p.detalle : ''}`)].join('\n');
  }
}

module.exports = { KickChat, RECETA_BASE };

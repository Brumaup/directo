// =============================================================================
// ALERTAS AUTOMÁTICAS: Super Chats, miembros y regalos salen solos en OBS y se leen en voz alta.
// - Se activan con la casilla «⚡ Automático» del panel (por defecto, apagadas).
// - Cola: salen de uno en uno, sin pisarse. «⏭ Saltar» corta la que está sonando.
// - Voz: las voces de Windows (tools/voz.ps1), sin internet y gratis.
// - NO filtra el texto: se lee lo que escriba el espectador (como mucho «maxLetras» letras).
// =============================================================================
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');

const BASE = {
  auto: false,
  tipos: { superchat: true, sticker: true, member: true, milestone: true, gift: true, regaloyt: true },
  voz: true, vozNombre: '', volumen: 0.9, sonido: true,
  duracion: 8,        // segundos mínimos en pantalla (si la voz dura más, espera a que termine)
  minLeer: 0,         // importe mínimo para LEER un Super Chat (se muestra igual aunque no llegue)
  maxLetras: 200,     // lo que se lee del mensaje, como mucho
  leer: { nombre: true, monto: true, mensaje: true },   // qué dice la voz (🎨 Opciones → Super Chats y eventos)
  minMostrar: 0,      // importe mínimo para que un Super Chat / Sticker SALGA como alerta (0 = todos)
  // MODO RÁFAGA (casilla en Opciones): para chats muy rápidos, que la cola no se atasque.
  //  - prioridad: primero los Super Chats/Stickers (el de más importe antes), luego lo demás;
  //  - si hay 3 o más esperando: cada alerta dura RAFAGA_SEG y miembros/regalos salen sin voz (solo «ding»);
  //  - miembros nuevos seguidos se juntan en una sola alerta («5 nuevos miembros: Ana, Luis…»);
  //  - miembros y regalos que llevan más de CADUCA esperando se descartan. Los Super Chats NUNCA.
  rafaga: false,
  // IMAGEN O VÍDEO DE LA ALERTA (🎨 Opciones → Alertas automáticas). Archivos en la carpeta «alertas-media».
  //  media: { todos | superchat | member | gift : { archivo, nombre, video, seg } }  (el del tipo manda; si no hay, «todos»)
  //  mediaHasta: 'duracion' (los segundos de «En pantalla») | 'video' (lo que dure el vídeo, máx. 30 s)
  //  mediaSonido: sonido del vídeo (y la voz después) o vídeo en silencio con la voz encima
  media: {}, mediaHasta: 'duracion', mediaSonido: false, mediaTam: 360,
  // SONIDO PROPIO (un grito, un aplauso…) por tipo, igual que la imagen: sonidos: { todos | superchat | member | gift : { archivo, nombre, seg } }
  //  suena al aparecer en lugar del «ding»; la voz espera a que acabe. [075]
  sonidos: {},
  // personalizar: usar o no las imágenes y sonidos propios (los archivos se quedan guardados aunque esté en No) [075]
};
const MEDIA_TIPOS = ['todos', 'superchat', 'member', 'gift'];
const MEDIA_DE = { superchat: 'superchat', sticker: 'superchat', member: 'member', milestone: 'member', gift: 'gift', regaloyt: 'gift' };
const VIDEO_MAX = 30, SONIDO_MAX = 20;
const COLA_MAX = 200;
const RAFAGA_SEG = 4, RAFAGA_DESDE = 3, CADUCA = 2 * 60 * 1000;

module.exports = function crearAlertas({ dir, config, saveConfig, broadcast, log = () => {} }) {
  const carpetaVoz = path.join(dir, 'voz-tmp');
  fs.mkdirSync(carpetaVoz, { recursive: true });
  for (const f of fs.readdirSync(carpetaVoz)) fs.rm(path.join(carpetaVoz, f), () => {});

  const cfg = () => {
    const c = config.alertas || {};
    const media = { ...(c.media || {}) }, sonidos = { ...(c.sonidos || {}) };
    // si nunca se ha tocado «Personalizar», va encendido si ya había algún archivo (como antes)
    const personalizar = typeof c.personalizar === 'boolean' ? c.personalizar : Object.keys(media).length + Object.keys(sonidos).length > 0;
    return { ...BASE, ...c, tipos: { ...BASE.tipos, ...(c.tipos || {}) }, leer: { ...BASE.leer, ...(c.leer || {}) }, media, sonidos, personalizar };
  };
  const carpetaMedia = path.join(dir, 'alertas-media');
  fs.mkdirSync(carpetaMedia, { recursive: true });
  // qué imagen o vídeo le toca a este mensaje (el de su tipo; si no hay, el de «todos»)
  function mediaDe(m, c) {
    if (!c.personalizar) return null;
    const x = c.media[MEDIA_DE[m.type]] || c.media.todos;
    if (!x || !x.archivo || !fs.existsSync(path.join(carpetaMedia, x.archivo))) return null;
    return { url: '/alerta-media/' + encodeURIComponent(x.archivo), video: !!x.video, seg: Math.min(VIDEO_MAX, Number(x.seg) || 0), tam: c.mediaTam };
  }
  // su sonido propio (el de su tipo; si no hay, el de «todos»)
  function sonidoDe(m, c) {
    if (!c.personalizar) return null;
    const x = c.sonidos[MEDIA_DE[m.type]] || c.sonidos.todos;
    if (!x || !x.archivo || !fs.existsSync(path.join(carpetaMedia, x.archivo))) return null;
    return { url: '/alerta-media/' + encodeURIComponent(x.archivo), seg: Math.min(SONIDO_MAX, Number(x.seg) || 0) };
  }
  let cola = [], actual = null, timer = null, siguienteT = null, voces = Array.isArray(config.vocesWindows) ? config.vocesWindows : [];

  // ---------------------------------------------------------------- voz de Windows
  // Ocupa ~95 MB, así que SOLO está abierta cuando hace falta:
  //  - se abre al activar «⚡ Automático» (o al pedir la lista de voces en Ajustes),
  //  - se cierra al desactivarlo, o sola tras CERRAR_TRAS sin hablar (la siguiente alerta la vuelve a abrir en ~1-2 s).
  const CERRAR_TRAS = 10 * 60 * 1000;
  let ps = null, buffer = '', esperando = [], cierreT = null;
  function programarCierre() { clearTimeout(cierreT); cierreT = setTimeout(cerrarVoz, cfg().auto ? CERRAR_TRAS : 60 * 1000); }
  function cerrarVoz() { clearTimeout(cierreT); if (!ps || esperando.length) return; const p = ps; ps = null; try { p.stdin.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 2000); }
  function arrancarVoz() {
    if (ps) return ps;
    ps = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'tools', 'voz.ps1')], { windowsHide: true });
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', d => {
      buffer += d; let i;
      while ((i = buffer.indexOf('\n')) >= 0) {
        const linea = buffer.slice(0, i).replace(/\r$/, ''); buffer = buffer.slice(i + 1);
        const w = esperando.shift(); if (w) { clearTimeout(w.t); w.ok(linea.split('\t')); }
      }
    });
    ps.on('exit', () => { ps = null; for (const w of esperando.splice(0)) { clearTimeout(w.t); w.ok(['error', 'la voz se cerró']); } });
    ps.on('error', e => log('voz', e));
    return ps;
  }
  function ordenVoz(linea, ms = 10000) {
    return new Promise(ok => {
      try { arrancarVoz().stdin.write(linea + '\n'); } catch (e) { return ok(['error', e.message]); }
      programarCierre();
      const w = { ok, t: setTimeout(() => { const i = esperando.indexOf(w); if (i >= 0) esperando.splice(i, 1); ok(['error', 'la voz tardó demasiado']); }, ms) };
      esperando.push(w);
    });
  }
  // lista de voces: se guarda en config.json para no tener que abrir la voz solo para saber cuáles hay
  async function cargarVoces(forzar) {
    const c = cfg();
    if (!forzar && !(c.auto && c.voz)) return;          // sin Automático no se abre nada
    const r = await ordenVoz('voces', 20000);            // la primera vez Windows tarda un poco en cargar
    if (r[0] === 'voces') { voces = r[1].split('|').filter(Boolean); config.vocesWindows = voces; saveConfig(); }
    avisar();
  }
  let nArchivo = 0;
  async function generarVoz(texto) {
    const c = cfg(), archivo = `alerta-${Date.now()}-${++nArchivo}.wav`, ruta = path.join(carpetaVoz, archivo);
    const r = await ordenVoz(['decir', c.vozNombre || '', Buffer.from(texto, 'utf8').toString('base64'), ruta].join('\t'));
    if (r[0] !== 'ok') { log('voz', new Error(r[1] || 'sin respuesta')); return null; }
    // borrar las antiguas (se quedan las 10 últimas)
    fs.readdir(carpetaVoz, (e, fl) => { if (!e) fl.sort().slice(0, -10).forEach(f => fs.rm(path.join(carpetaVoz, f), () => {})); });
    return { url: '/voz-tmp/' + archivo, segundos: duracionWav(ruta) };
  }
  function duracionWav(ruta) {
    try {
      const b = fs.readFileSync(ruta), byteRate = b.readUInt32LE(28);
      for (let i = 12; i < b.length - 8;) { const id = b.toString('ascii', i, i + 4), n = b.readUInt32LE(i + 4); if (id === 'data') return n / byteRate; i += 8 + n; }
    } catch {}
    return 5;
  }

  // ---------------------------------------------------------------- qué se lee
  const nombre = n => String(n || '').replace(/^@/, '').replace(/[_\-.]+/g, ' ').trim();
  const importe = l => String(l || '').replace(/([.,])00(?!\d)/, '').trim();          // «20,00 €» -> «20 €»
  function numero(l) {
    let s = String(l || '').replace(/[^\d.,]/g, '');
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
    return parseFloat(s) || 0;
  }
  // importe comparable: bits/Kicks traen «usd» aproximado; YouTube, el número de la etiqueta
  const valor = m => (m && m.usd != null) ? m.usd : numero(m && m.label);
  function corta(t, n) { const a = Array.from(String(t || '').trim()); return a.length > n ? a.slice(0, n).join('') + '…' : a.join(''); }
  // lo que dice la voz, según «leer»: nombre, monto y/o mensaje (si no queda nada, no habla)
  function frase(m, c) {
    const L = c.leer || BASE.leer;
    const n = L.nombre ? nombre(m.name) : '', imp = L.monto ? importe(m.label) : '';
    const txt = L.mensaje ? corta(m.text || String(m.html || '').replace(/<[^>]*>/g, ''), c.maxLetras) : '';
    const junta = (...p) => p.filter(Boolean).join('. ');
    const meses = m.memberMonths ? `${m.memberMonths} ${m.memberMonths === 1 ? 'mes' : 'meses'}` : '';
    const regalo = `${m.count || 1} ${(m.count || 1) > 1 ? 'membresías' : 'membresía'}`;
    switch (m.type) {
      case 'superchat': return junta((n && imp ? `${n} donó ${imp}` : n ? `Super Chat de ${n}` : imp ? `Donación de ${imp}` : '') + (EN[m.plat] && (n || imp) ? ' ' + EN[m.plat] : ''), txt);
      case 'sticker': return n && imp ? `${n} envió un Super Sticker de ${imp}` : n ? `${n} envió un Super Sticker` : imp ? `Super Sticker de ${imp}` : '';
      case 'member': if (m.grupo) return `${m.grupo} nuevos miembros del canal`;
        return n ? `${n} se ha hecho miembro del canal` : (L.monto || L.mensaje ? 'Nuevo miembro del canal' : '');
      case 'milestone': return junta(n ? `${n} lleva ${meses} como miembro` : (L.monto ? `${meses} como miembro` : ''), txt);
      case 'gift': return n ? `${n} ha regalado ${regalo}` : (L.monto || L.mensaje ? `Han regalado ${regalo}` : '');
      case 'regaloyt': return n ? `${n} ${m.title || 'ha enviado un regalo'}` : (L.monto || L.mensaje ? (m.title || 'Nuevo regalo') : '');
      default: return '';
    }
  }
  const EN = { twitch: 'en Twitch', kick: 'en Kick' };
  const pagado = m => m.type === 'superchat' || m.type === 'sticker';

  // ---------------------------------------------------------------- cola
  function estado() {
    return { cfg: cfg(), cola: cola.length, actual: actual ? { id: actual.m.id, name: actual.m.name, type: actual.m.type, label: actual.m.label || '' } : null, voces, vozAbierta: !!ps };
  }
  function avisar() { broadcast({ t: 'alertas', s: estado() }, 'panel'); }

  // modo ráfaga: elige cuál sale ahora (y junta los miembros nuevos)
  function elegir(c) {
    if (!c.rafaga) return cola.shift();
    const ahora = Date.now();
    cola = cola.filter(m => pagado(m) || ahora - (m._lleg || ahora) <= CADUCA);   // caducan miembros/regalos viejos
    if (!cola.length) return null;
    let i = -1, mejor = -1;
    cola.forEach((m, k) => { if (pagado(m)) { const v = valor(m); if (v > mejor) { mejor = v; i = k; } } });
    if (i < 0) i = 0;
    const m = cola.splice(i, 1)[0];
    if (m.type !== 'member') return m;
    const otros = cola.filter(x => x.type === 'member');
    if (!otros.length) return m;
    cola = cola.filter(x => x.type !== 'member');
    const todos = [m, ...otros], nombres = todos.map(x => String(x.name || '').replace(/^@/, ''));
    const lista = nombres.length > 4 ? nombres.slice(0, 4).join(', ') + ` y ${nombres.length - 4} más` : nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1];
    return { ...m, id: m.id + '-g' + todos.length, name: lista, grupo: todos.length };
  }

  async function siguiente() {
    if (actual || !cola.length) return;
    const c = cfg(), rapido = c.rafaga && cola.length >= RAFAGA_DESDE;
    const m = elegir(c); if (!m) return;
    const yo = actual = { m };
    let audio = null;
    if (c.voz && !(rapido && !pagado(m)) && (!pagado(m) || valor(m) >= c.minLeer)) {
      const t = frase(m, c);
      if (t) audio = await generarVoz(t);
      if (actual !== yo) return;   // la saltaron mientras se generaba la voz
    }
    // imagen o vídeo: con «lo que dure el vídeo» manda su duración; con sonido del vídeo, la voz espera a que acabe
    // (en modo ráfaga con cola, el vídeo va en silencio y dura lo de la ráfaga)
    const med = mediaDe(m, c);
    if (med) { med.sonido = med.video && c.mediaSonido && !rapido; med.hasta = c.mediaHasta; }
    // sonido propio: suena al aparecer (si el vídeo no trae ya el suyo) en lugar del «ding»; la voz espera a que acabe [075]
    const snd = med && med.sonido ? null : (rapido && !pagado(m) ? null : sonidoDe(m, c));
    const vozTras = Math.max(med && med.sonido && med.seg ? med.seg : 0, snd && snd.seg ? snd.seg : 0);
    yo.a = { id: m.id, m, audio: audio && audio.url, volumen: c.volumen, sonido: c.sonido && !(med && med.sonido) && !snd, media: med, vozTras, sonidoUrl: snd && snd.url };
    broadcast({ t: 'alerta', a: yo.a });
    avisar();
    let base = rapido ? Math.min(c.duracion, RAFAGA_SEG) : c.duracion;
    if (med && med.video && med.seg && !rapido && (c.mediaHasta === 'video' || med.sonido)) base = c.mediaHasta === 'video' ? med.seg : Math.max(base, med.seg);
    const seg = Math.max(base, vozTras + (audio ? audio.segundos + 2 : 0.5));   // +2 s: el «ding» y un respiro (sin voz, que el sonido propio acabe)
    timer = setTimeout(fin, seg * 1000);
  }
  function fin() {
    clearTimeout(timer);
    if (!actual) return;
    broadcast({ t: 'alertaFin', id: actual.m.id });
    actual = null; avisar();
    clearTimeout(siguienteT); siguienteT = setTimeout(siguiente, 900);   // deja salir la anterior
  }

  return {
    // cada mensaje nuevo pasa por aquí
    nuevoMensaje(m) {
      const c = cfg();
      if (!c.auto || !c.tipos[m.type]) return;
      if (pagado(m) && c.minMostrar > 0 && valor(m) < c.minMostrar) return;   // por debajo del mínimo: no sale
      if (cola.length >= COLA_MAX) cola.shift();
      cola.push({ ...m, _lleg: Date.now() }); avisar(); siguiente();
    },
    cambiar(body) {
      const c = cfg(), n = { ...c };
      if (typeof body.auto === 'boolean') n.auto = body.auto;
      if (body.leer) for (const k of Object.keys(BASE.leer)) if (typeof body.leer[k] === 'boolean') n.leer = { ...n.leer, [k]: body.leer[k] };
      if (body.tipos) for (const k of Object.keys(BASE.tipos)) if (typeof body.tipos[k] === 'boolean') n.tipos = { ...n.tipos, [k]: body.tipos[k] };
      for (const k of ['voz', 'sonido', 'rafaga']) if (typeof body[k] === 'boolean') n[k] = body[k];
      if (body.minMostrar != null && !isNaN(body.minMostrar)) n.minMostrar = Math.min(100000, Math.max(0, Number(body.minMostrar)));
      if (typeof body.vozNombre === 'string') n.vozNombre = body.vozNombre.slice(0, 100);
      const lim = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
      if (body.volumen != null && !isNaN(body.volumen)) n.volumen = lim(body.volumen, 0, 1);
      if (body.duracion != null && !isNaN(body.duracion)) n.duracion = lim(body.duracion, 3, 30);
      if (body.minLeer != null && !isNaN(body.minLeer)) n.minLeer = lim(body.minLeer, 0, 100000);
      if (body.maxLetras != null && !isNaN(body.maxLetras)) n.maxLetras = lim(body.maxLetras, 20, 500);
      if (['duracion', 'video'].includes(body.mediaHasta)) n.mediaHasta = body.mediaHasta;
      if (typeof body.mediaSonido === 'boolean') n.mediaSonido = body.mediaSonido;
      if (typeof body.personalizar === 'boolean') n.personalizar = body.personalizar;
      if (MEDIA_TIPOS.includes(body.sonidoQuitar) && n.sonidos[body.sonidoQuitar]) {   // quitar el sonido de un tipo
        const viejo = n.sonidos[body.sonidoQuitar].archivo; n.sonidos = { ...n.sonidos }; delete n.sonidos[body.sonidoQuitar];
        if (viejo) fs.rm(path.join(carpetaMedia, path.basename(viejo)), () => {});
      }
      if (body.mediaTam != null && !isNaN(body.mediaTam)) n.mediaTam = lim(body.mediaTam, 120, 800);
      if (MEDIA_TIPOS.includes(body.mediaQuitar) && n.media[body.mediaQuitar]) {   // quitar el archivo de un tipo
        const viejo = n.media[body.mediaQuitar].archivo; n.media = { ...n.media }; delete n.media[body.mediaQuitar];
        if (viejo) fs.rm(path.join(carpetaMedia, path.basename(viejo)), () => {});
      }
      config.alertas = n; saveConfig();
      if (!n.auto) { cola = []; fin(); }       // al apagar: se vacía la cola y se quita la que haya
      if (n.auto && n.voz && !c.auto) cargarVoces(true).catch(() => {});   // al activar: se abre la voz ya, para que la 1.ª alerta no espere
      if (!n.auto || !n.voz) cerrarVoz();
      avisar();
      return estado();
    },
    saltar() { fin(); return estado(); },
    vaciar() { cola = []; fin(); return estado(); },
    estado, actual: () => actual && actual.a,
    frase: (m, c) => frase(m, c || cfg()),   // para las pruebas: lo que diría la voz
    cargarVoces, vozAbierta: () => !!ps, cerrarVoz,
    carpetaVoz, carpetaMedia,
    // guarda el sonido subido para un tipo (y borra el anterior) [075]
    ponerSonido(tipo, archivo, nombre, seg) {
      if (!MEDIA_TIPOS.includes(tipo)) throw new Error('Tipo no válido');
      const c = cfg(), viejo = c.sonidos[tipo] && c.sonidos[tipo].archivo;
      config.alertas = { ...(config.alertas || {}), personalizar: true, sonidos: { ...c.sonidos, [tipo]: { archivo, nombre: String(nombre || archivo).slice(0, 120), seg: Math.min(SONIDO_MAX, Math.max(0, Number(seg) || 0)) } } };
      saveConfig();
      if (viejo && viejo !== archivo) fs.rm(path.join(carpetaMedia, path.basename(viejo)), () => {});
      avisar(); return estado();
    },
    // guarda el archivo subido desde Opciones (ya copiado a la carpeta) para un tipo, y borra el anterior
    ponerMedia(tipo, archivo, nombre, video, seg) {
      if (!MEDIA_TIPOS.includes(tipo)) throw new Error('Tipo no válido');
      const c = cfg(), viejo = c.media[tipo] && c.media[tipo].archivo;
      config.alertas = { ...(config.alertas || {}), personalizar: true, media: { ...c.media, [tipo]: { archivo, nombre: String(nombre || archivo).slice(0, 120), video: !!video, seg: Math.min(VIDEO_MAX, Math.max(0, Number(seg) || 0)) } } };
      saveConfig();
      if (viejo && viejo !== archivo) fs.rm(path.join(carpetaMedia, path.basename(viejo)), () => {});
      avisar(); return estado();
    },
  };
};

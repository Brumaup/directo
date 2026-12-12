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
};
const COLA_MAX = 200;

module.exports = function crearAlertas({ dir, config, saveConfig, broadcast, log = () => {} }) {
  const carpetaVoz = path.join(dir, 'voz-tmp');
  fs.mkdirSync(carpetaVoz, { recursive: true });
  for (const f of fs.readdirSync(carpetaVoz)) fs.rm(path.join(carpetaVoz, f), () => {});

  const cfg = () => {
    const c = config.alertas || {};
    return { ...BASE, ...c, tipos: { ...BASE.tipos, ...(c.tipos || {}) }, leer: { ...BASE.leer, ...(c.leer || {}) } };
  };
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
      case 'superchat': return junta(n && imp ? `${n} donó ${imp}` : n ? `Super Chat de ${n}` : imp ? `Donación de ${imp}` : '', txt);
      case 'sticker': return n && imp ? `${n} envió un Super Sticker de ${imp}` : n ? `${n} envió un Super Sticker` : imp ? `Super Sticker de ${imp}` : '';
      case 'member': return n ? `${n} se ha hecho miembro del canal` : (L.monto || L.mensaje ? 'Nuevo miembro del canal' : '');
      case 'milestone': return junta(n ? `${n} lleva ${meses} como miembro` : (L.monto ? `${meses} como miembro` : ''), txt);
      case 'gift': return n ? `${n} ha regalado ${regalo}` : (L.monto || L.mensaje ? `Han regalado ${regalo}` : '');
      case 'regaloyt': return n ? `${n} ${m.title || 'ha enviado un regalo'}` : (L.monto || L.mensaje ? (m.title || 'Nuevo regalo') : '');
      default: return '';
    }
  }
  const pagado = m => m.type === 'superchat' || m.type === 'sticker';

  // ---------------------------------------------------------------- cola
  function estado() {
    return { cfg: cfg(), cola: cola.length, actual: actual ? { id: actual.m.id, name: actual.m.name, type: actual.m.type, label: actual.m.label || '' } : null, voces, vozAbierta: !!ps };
  }
  function avisar() { broadcast({ t: 'alertas', s: estado() }, 'panel'); }

  async function siguiente() {
    if (actual || !cola.length) return;
    const m = cola.shift(), c = cfg(), yo = actual = { m };
    let audio = null;
    if (c.voz && (!pagado(m) || numero(m.label) >= c.minLeer)) {
      const t = frase(m, c);
      if (t) audio = await generarVoz(t);
      if (actual !== yo) return;   // la saltaron mientras se generaba la voz
    }
    yo.a = { id: m.id, m, audio: audio && audio.url, volumen: c.volumen, sonido: c.sonido };
    broadcast({ t: 'alerta', a: yo.a });
    avisar();
    const seg = Math.max(c.duracion, audio ? audio.segundos + 2 : 0);   // +2 s: el «ding» y un respiro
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
      if (cola.length >= COLA_MAX) cola.shift();
      cola.push(m); avisar(); siguiente();
    },
    cambiar(body) {
      const c = cfg(), n = { ...c };
      if (typeof body.auto === 'boolean') n.auto = body.auto;
      if (body.leer) for (const k of Object.keys(BASE.leer)) if (typeof body.leer[k] === 'boolean') n.leer = { ...n.leer, [k]: body.leer[k] };
      if (body.tipos) for (const k of Object.keys(BASE.tipos)) if (typeof body.tipos[k] === 'boolean') n.tipos = { ...n.tipos, [k]: body.tipos[k] };
      for (const k of ['voz', 'sonido']) if (typeof body[k] === 'boolean') n[k] = body[k];
      if (typeof body.vozNombre === 'string') n.vozNombre = body.vozNombre.slice(0, 100);
      const lim = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
      if (body.volumen != null && !isNaN(body.volumen)) n.volumen = lim(body.volumen, 0, 1);
      if (body.duracion != null && !isNaN(body.duracion)) n.duracion = lim(body.duracion, 3, 30);
      if (body.minLeer != null && !isNaN(body.minLeer)) n.minLeer = lim(body.minLeer, 0, 100000);
      if (body.maxLetras != null && !isNaN(body.maxLetras)) n.maxLetras = lim(body.maxLetras, 20, 500);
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
    carpetaVoz,
  };
};

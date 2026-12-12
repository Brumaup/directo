// Comprobación completa después de cualquier cambio (con la app abierta).
//   node tools/comprobar.js
// 1) Pruebas del formato de mensajes (sin internet).
// 2) Que cada página y cada función responda: panel, overlays, música, botones, mensajes de prueba, destacar.
// No cambia nada tuyo: lo que toca (destacado, mensajes de prueba) lo deja como estaba.
'use strict';
const { probar } = require('./probar');
const BASE = process.env.APP_URL || 'http://localhost:3000';
const fallos = [], oks = [];
const check = (nombre, ok, det) => (ok ? oks : fallos).push(nombre + (!ok && det ? ' — ' + det : ''));
const post = (p, b) => fetch(BASE + '/api/' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b || {}) }).then(async r => ({ status: r.status, j: await r.json().catch(() => ({})) }));

(async () => {
  const t = probar();
  check(`Formato de mensajes (${t.total} ejemplos)`, !t.fallos.length, t.fallos.join('; '));

  try { await fetch(BASE + '/panel.html'); } catch { console.log('✘ La app no está abierta. Ábrela con el icono y vuelve a probar.'); process.exitCode = 1; return; }

  for (const [p, txt] of [['/', 'musicZone'], ['/chat.html', 'EventSource'], ['/destacado.html', 'EventSource'], ['/encuesta.html', 'EventSource'], ['/alertas.html', 'ALERTAS'], ['/musica.html', 'Audio'], ['/?solo=musica', 'solomusica']]) {
    const r = await fetch(BASE + p); const h = await r.text();
    check('Página ' + p, r.ok && h.includes(txt), r.ok ? '' : 'error ' + r.status);
  }
  // el código de cada página debe estar bien escrito (un error aquí deja la página en blanco o sin botones)
  for (const p of ['/panel.html', '/chat.html', '/destacado.html', '/encuesta.html', '/musica.html']) {
    const h = await (await fetch(BASE + p)).text();
    const errores = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(s => { try { new Function(s[1]); return null; } catch (e) { return e.message; } }).filter(Boolean);
    check('Código de ' + p, !errores.length, errores.join('; '));
  }

  // piezas del panel que usa el código (si falta alguna, un botón deja de funcionar)
  const ph = await (await fetch(BASE + '/panel.html')).text();
  const faltanIds = ['aCfg2', 'aAviso', 'aEj', 'aSet', 'go', 'stop', 'src', 'optsBtn', 'popLinks', 'popPan', 'panMus', 'aAuto', 'aSkip', 'u-chat', 'u-feat', 'u-ale', 'u-enc', 'u-mus', 'u-pan', 'obsInfo', 'paid', 'list', 'ocultos', 'popPlat', 'platChips', 'vista', 'plc-twitch', 'plc-kick', 'plb-twitch', 'plb-kick', 'pls-twitch', 'pls-kick', 'kRep', 'kInf'].filter(id => !ph.includes(`id="${id}"`));
  check('Panel: están todos sus botones y ventanitas', !faltanIds.length, 'faltan: ' + faltanIds.join(', '));

  // estado de la música
  const m = await post('music', { action: 'refresh' });
  check('Música: estado', m.status === 200 && Array.isArray(m.j.music?.slots) && m.j.music.slots.length >= 20, m.j.error);
  const mu = m.j.music || {};
  check('Música: perfil activo', !!mu.perfil && mu.perfiles?.includes(mu.perfil));
  const faltan = (mu.slots || []).filter(s => s.track && !mu.tracks.includes(s.track)).map(s => s.label);
  check('Música: canciones de los espacios existen en la carpeta', !faltan.length, 'faltan: ' + faltan.join(', '));
  const r404 = await fetch(BASE + '/musica/' + encodeURIComponent('../server.js'));
  check('Música: no deja leer archivos fuera de la carpeta', r404.status === 404);
  if (mu.tracks?.length) { const a = await fetch(BASE + '/musica/' + encodeURIComponent(mu.tracks[0]), { headers: { range: 'bytes=0-99' } }); check('Música: sirve el audio', a.status === 206); }

  // botones externos (solo respuestas de error, para no poner música)
  const b = await fetch(BASE + '/boton/musica/999'); check('Botones externos responden', b.status === 400);
  const b2 = await fetch(BASE + '/boton/inventado'); check('Botón desconocido da error', b2.status === 404);

  // destacar y quitar con un mensaje de prueba
  const antes = await new Promise(ok => { // leer el destacado actual por el canal de eventos
    const ctrl = new AbortController();
    fetch(BASE + '/events?role=panel', { signal: ctrl.signal }).then(async r => {
      const rd = r.body.getReader(); let s = '';
      while (true) { const { value, done } = await rd.read(); if (done) break; s += Buffer.from(value).toString(); const i = s.indexOf('\n\n', s.indexOf('data:')); if (i > 0) { ctrl.abort(); ok(JSON.parse(s.slice(s.indexOf('data:') + 5, i))); return; } }
    }).catch(() => ok(null));
  });
  check('Canal de eventos (panel y OBS)', !!antes && antes.t === 'hello');
  // 🎨 Opciones: las 4 fuentes (destacado, alertas, encuesta, chat) con su posición/entrada (Super Chat Update, 11-12)
  const es = antes && antes.estilo || {};
  check('Opciones: destacado, alertas, encuesta y chat con posición y entrada', ['destacado', 'alertas', 'encuesta'].every(z => es[z] && es[z].pos && es[z].align && es[z].entrada) && !!(es.chat && es.chat.flujo && es.chat.lado && es.chat.entrada), 'falta alguna zona o ajuste');
  // alertas automáticas: si están activadas, NO se mandan Super Chats de prueba (sonarían en el directo)
  const al = await post('alertas', {});
  const ac = al.j.alertas || {};
  check('Alertas: estado', al.status === 200 && !!ac.cfg);
  check('Alertas: la voz está cerrada si «Automático» está apagado (ahorra ~95 MB)', ac.cfg?.auto || !ac.vozAbierta, 'la voz sigue abierta con Automático apagado');
  const tiposPrueba = ac.cfg?.auto ? ['chat', 'mod'] : ['chat', 'superchat', 'member', 'gift', 'regaloyt', 'mod'];
  if (ac.cfg?.auto) console.log('  (Automático activado: no mando Super Chats de prueba para que no suenen en el directo)');
  for (const ty of tiposPrueba) { const r = await post('test', { type: ty }); check('Mensaje de prueba ' + ty, r.status === 200); }
  const f = await post('feature', { m: { id: 'comprobar', type: 'chat', name: 'Comprobación', html: 'ok', roles: [] } });
  check('Destacar', f.status === 200);
  if (antes?.featured) await post('feature', { m: antes.featured }); else await post('unfeature');

  console.log('\n' + oks.map(o => '  ✔ ' + o).join('\n'));
  if (fallos.length) { console.log('\n' + fallos.map(o => '  ✘ ' + o).join('\n') + `\n\n✘ ${fallos.length} cosas fallan.`); process.exitCode = 1; }
  else console.log(`\n✔ Todo bien (${oks.length} comprobaciones).`);
})();

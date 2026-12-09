// Diagnóstico del lector del chat de YouTube.
// Comprueba cada paso por separado y dice exactamente cuál falla y qué tocar.
//   Desde el panel: botón "🩺 Diagnóstico del chat"
//   Desde Windows: doble clic en Diagnostico.bat   (o: node tools/diagnostico.js [enlace o @canal])
'use strict';
const fs = require('fs');
const path = require('path');
const { YT, PASOS, resolveVideoId, openChat, fetchChat, analyze } = require('../youtube');
const { probar } = require('./probar');

// Directo 24/7 que casi siempre está activo, para probar cuando tú no estás en directo
const DIRECTO_DE_PRUEBA = '@LofiGirl';
const MUESTRAS = path.join(__dirname, '..', 'muestras-nuevas');

async function diagnosticar(input) {
  const pasos = [];
  const paso = (nombre, ok, detalle) => { pasos.push({ nombre, ok, detalle: detalle || '' }); return ok; };
  let conclusion = '';
  const usado = input && String(input).trim() ? String(input).trim() : DIRECTO_DE_PRUEBA;

  // 0. Pruebas sin internet (formato de mensajes con ejemplos guardados)
  const t = probar();
  paso('Pruebas del formato de mensajes (' + t.total + ' ejemplos guardados)', t.fallos.length === 0,
    t.fallos.length ? 'Fallan: ' + t.fallos.join('; ') : 'Todos los tipos se entienden: chat, Super Chat, sticker, miembros, regalos.');

  // 1. Internet
  try { const r = await fetch('https://www.youtube.com/', { method: 'HEAD' }); paso('Conexión con YouTube', r.ok || r.status < 500, 'Respuesta ' + r.status); }
  catch (e) { paso('Conexión con YouTube', false, 'Sin internet: ' + e.message); return fin('No hay conexión con YouTube. Revisa tu internet.'); }

  // 2. Enlace -> vídeo
  let videoId;
  try {
    videoId = await resolveVideoId(usado);
    paso(PASOS.enlace + ' (' + usado + ')', true, 'Vídeo ' + videoId);
  } catch (e) {
    paso(PASOS[e.paso] || PASOS.enlace, false, e.message + (e.pista ? ' ' + e.pista : ''));
    if (e.paso === 'canal' && usado !== DIRECTO_DE_PRUEBA) {
      paso('Se prueba con un directo 24/7 (' + DIRECTO_DE_PRUEBA + ')', null);
      try { videoId = await resolveVideoId(DIRECTO_DE_PRUEBA); } catch (e2) { return fin('No se encuentra ningún directo. ' + (e2.pista || '')); }
    } else return fin(e.paso === 'enlace' ? 'El enlace no es válido.' : 'No se puede encontrar el directo. ' + (e.pista || ''));
  }

  // 3. Abrir el chat
  let s;
  try {
    s = await openChat(videoId);
    paso(PASOS.pagina + ' y ' + PASOS.configuracion.toLowerCase(), true, 'Versión del cliente ' + s.clientVersion);
    for (const a of s.avisos) paso('Aviso', null, a);
  } catch (e) {
    paso(PASOS[e.paso] || 'Abrir el chat', false, e.message + (e.pista ? ' → ' + e.pista : ''));
    if (e.paso === 'sinChat' && videoId) {
      paso('Se prueba con un directo 24/7 (' + DIRECTO_DE_PRUEBA + ')', null);
      try { s = await openChat(await resolveVideoId(DIRECTO_DE_PRUEBA)); paso(PASOS.pagina, true); }
      catch (e2) { return fin('Falla al abrir el chat también en otro directo: YouTube cambió la página del chat. ' + (e2.pista || '')); }
    } else return fin('Falla al abrir el chat. ' + (e.pista || ''));
  }

  // 4. Pedir mensajes varias veces y entenderlos
  const tipos = {}, problemas = {};
  let mensajes = 0, ok = 0;
  const items = [...s.iniciales];
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetchChat(s);
      if (r.ended) { paso(PASOS.respuesta, null, 'El directo terminó durante la prueba.'); break; }
      ok++;
      for (const a of r.actions) { const it = YT.rutas.nuevoMensaje(a); if (it) items.push(it); }
    } catch (e) { paso(PASOS[e.paso] || PASOS.peticion, false, e.message + (e.pista ? ' → ' + e.pista : '')); return fin('YouTube no responde a la petición de mensajes. Probablemente cambió la dirección o el formato de la petición (sección 1 → urls / cliente).'); }
    await new Promise(r => setTimeout(r, 1500));
  }
  paso(PASOS.peticion, ok > 0, ok + ' peticiones correctas');

  for (const it of items) {
    let res; try { res = analyze(it); } catch (e) { res = { kind: Object.keys(it)[0], problema: 'Error: ' + e.message }; }
    tipos[res.kind] = (tipos[res.kind] || 0) + 1;
    if (res.msg) mensajes++;
    if (res.problema) {
      problemas[res.problema] = (problemas[res.problema] || 0) + 1;
      try { fs.mkdirSync(MUESTRAS, { recursive: true }); fs.writeFileSync(path.join(MUESTRAS, String(res.kind).replace(/[^\w.-]/g, '_') + '.json'), JSON.stringify(it, null, 2)); } catch {}
    }
  }
  const nP = Object.values(problemas).reduce((a, b) => a + b, 0);
  paso(PASOS.formato, items.length === 0 ? null : nP === 0,
    items.length === 0 ? 'No llegó ningún mensaje durante la prueba (chat tranquilo). No se puede comprobar.'
      : mensajes + ' mensajes entendidos de ' + items.length + '. Tipos: ' + Object.entries(tipos).map(([k, v]) => k.replace(/^liveChat|Renderer$/g, '') + '×' + v).join(', ')
        + (nP ? ' | Problemas: ' + Object.entries(problemas).map(([k, v]) => k + ' ×' + v).join('; ') + ' (ejemplos guardados en muestras-nuevas)' : ''));

  if (nP) return fin('El chat se lee, pero hay mensajes que no se entienden: YouTube cambió el formato de algún mensaje. Mira los ejemplos de la carpeta muestras-nuevas y añade el nombre nuevo en youtube.js, sección 1 (tipos o campos).');
  if (t.fallos.length) return fin('YouTube funciona, pero las pruebas del formato fallan: el último cambio en youtube.js rompió algo. Revisa tools/probar.js.');
  return fin('Todo funciona. El lector del chat está bien.');

  function fin(texto) {
    conclusion = texto;
    const informe = ['DIAGNÓSTICO DEL CHAT — ' + new Date().toLocaleString('es-ES'), 'Probado con: ' + usado, '',
      ...pasos.map(p => (p.ok === true ? '[OK] ' : p.ok === false ? '[FALLA] ' : '[AVISO] ') + p.nombre + (p.detalle ? ' — ' + p.detalle : '')),
      '', 'CONCLUSIÓN: ' + conclusion].join('\n');
    try { fs.writeFileSync(path.join(__dirname, '..', 'diagnostico.txt'), informe); } catch {}
    return { pasos, conclusion, informe, ok: !pasos.some(p => p.ok === false) };
  }
}

module.exports = { diagnosticar };

if (require.main === module) {
  diagnosticar(process.argv[2]).then(r => {
    console.log('\n' + r.informe + '\n');
    console.log('(Guardado también en diagnostico.txt)');
    process.exitCode = r.ok ? 0 : 1;
  });
}

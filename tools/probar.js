// Pruebas del formato de mensajes, SIN internet.
// Pasa cada ejemplo de tests/muestras por el lector y comprueba que sale lo esperado.
//   node tools/probar.js
// Para añadir un caso nuevo: copia un .json de "muestras-nuevas" a tests/muestras
// y escribe en "espera" lo que debería salir (type, name, label, tier...).
'use strict';
const fs = require('fs');
const path = require('path');
const { analyze } = require('../youtube');
const DIR = path.join(__dirname, '..', 'tests', 'muestras');

function probar() {
  const fallos = []; let total = 0;
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json'))) {
    total++;
    const nombre = f.replace(/\.json$/, '');
    let t; try { t = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch { fallos.push(nombre + ': archivo no válido'); continue; }
    let res; try { res = analyze(t.item); } catch (e) { fallos.push(nombre + ': error ' + e.message); continue; }
    const m = res.msg, e = t.espera;
    if (e === null) { if (m) fallos.push(nombre + ': debería ignorarse y se muestra'); continue; }
    if (!m) { fallos.push(nombre + ': no se entiende (' + (res.problema || 'sin mensaje') + ')'); continue; }
    if (res.problema) fallos.push(nombre + ': ' + res.problema);
    for (const [k, v] of Object.entries(e)) {
      if (k === 'contiene') { if (!String(m.text || '').includes(v)) fallos.push(`${nombre}: el texto no contiene "${v}"`); }
      else if (k === 'roles') { for (const r of v) if (!m.roles.includes(r)) fallos.push(`${nombre}: falta el rol ${r}`); }
      else if (m[k] !== v) fallos.push(`${nombre}: ${k} = ${JSON.stringify(m[k])}, se esperaba ${JSON.stringify(v)}`);
    }
  }
  return { total, fallos };
}
module.exports = { probar };

if (require.main === module) {
  const r = probar();
  if (!r.fallos.length) console.log(`✔ ${r.total} pruebas correctas.`);
  else { console.log(`✘ ${r.fallos.length} fallos en ${r.total} pruebas:`); r.fallos.forEach(f => console.log('  - ' + f)); process.exitCode = 1; }
}

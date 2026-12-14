// =============================================================================
// PALABRAS PROHIBIDAS del chat flotante (Opciones → Chat flotante → «Ocultar palabras prohibidas») [077]
//  - Se tapan con ••• solo en el chat de OBS; el panel sigue enseñándolo todo.
//  - Se compara PALABRA A PALABRA (no dentro de otras: «computadora» no se toca por llevar «puta»),
//    sin tildes ni mayúsculas, con trucos típicos deshechos (p0ta, put@, puuuta) y quitando plurales en -s/-es.
//  - Lista base: insultos fuertes, términos de odio y sexuales en español (con Perú y Latinoamérica),
//    inglés, portugués, francés, italiano y alemán. Cada streamer añade las suyas en Opciones.
//  - Para añadir una a la lista base: escríbela aquí tal cual (sin tildes hace falta igual).
// =============================================================================
window.PALABRAS_PROHIBIDAS = [
  // español
  'puta', 'puto', 'putita', 'puton', 'hijueputa', 'hijoputa', 'hijodeputa', 'hdp', 'ptm', 'ctm', 'csm',
  'conchatumadre', 'conchatumare', 'conchasumadre', 'conchasumare', 'chucha', 'chuchatumare',
  'malparido', 'malparida', 'gonorrea', 'culiao', 'culiado', 'culero', 'verga', 'vergon', 'pendejo', 'pendeja',
  'cabron', 'cabrona', 'chinga', 'chingada', 'chingado', 'chingatumadre', 'mierda', 'cojudo', 'cojuda',
  'maricon', 'marica', 'maricona', 'mariposon', 'joto', 'sudaca', 'negrata',
  'mongolico', 'mongolica', 'subnormal', 'zorra', 'coño', 'follar', 'pajero', 'pajera', 'mamada',
  'mamaguevo', 'mamahuevo', 'mamaverga', 'pinga', 'pingon',
  // inglés
  'fuck', 'fucking', 'fucker', 'motherfucker', 'fck', 'shit', 'bitch', 'bastard', 'cunt',
  'pussy', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'retarded', 'tranny', 'kike',
  'chink', 'spic', 'wetback', 'beaner', 'gook', 'dyke', 'twat', 'wanker', 'asshole', 'porn',
  // portugués
  'caralho', 'buceta', 'viado', 'filhodaputa', 'fdp', 'merda', 'cuzao', 'arrombado', 'vadia', 'puta',
  // francés
  'putain', 'merde', 'connard', 'connasse', 'salope', 'encule', 'bougnoule', 'nique', 'ntm',
  // italiano
  'cazzo', 'vaffanculo', 'stronzo', 'stronza', 'troia', 'frocio', 'puttana', 'minchia', 'coglione',
  // alemán
  'scheisse', 'arschloch', 'hurensohn', 'fotze', 'schwuchtel', 'wichser', 'neger',
];

// ---- cómo se compara (lo usan chat.html y las pruebas)
(function () {
  const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' };
  // sin tildes (la ñ se queda: «coño» no es «cono»), minúsculas, trucos deshechos y solo letras
  const TILDE_N = new RegExp('n\\u0303', 'g'), MARCAS = new RegExp('[\\u0300-\\u036f]', 'g');
  function normal(p) {
    return String(p).toLowerCase().normalize('NFD').replace(TILDE_N, 'ñ').replace(MARCAS, '')
      .replace(/[013457@$!]/g, c => LEET[c]).replace(/[^a-zñ]/g, '');
  }
  // letras repetidas: «puuuta» → puta, «cazzzo» → cazzo (pero «cazo» no es «cazzo»)
  const variantes = w => [w, w.replace(/(.)\1{2,}/g, '$1$1'), w.replace(/(.)\1+/g, '$1')];
  let lista = new Set(), extraUlt = null;
  function preparar(extra) {
    if (extra === extraUlt && lista.size) return;
    extraUlt = extra;
    const propias = String(extra || '').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    lista = new Set(window.PALABRAS_PROHIBIDAS.concat(propias).map(normal).filter(w => w.length >= 2));
  }
  function prohibida(token) {
    for (const t of [token, String(token).replace(/^[@$!]+|[@$!]+$/g, '')]) {   // con y sin el ! o @ de los bordes
      for (const w of variantes(normal(t))) {
        if (w.length < 2) continue;
        if (lista.has(w) || (w.endsWith('s') && lista.has(w.slice(0, -1))) || (w.endsWith('es') && lista.has(w.slice(0, -2)))) return true;
      }
    }
    return false;
  }
  const tapar = t => '•'.repeat(Math.min(6, Math.max(3, Array.from(t).length)));
  // tapa palabras en un trozo de HTML: solo el texto, nunca dentro de las etiquetas (emotes, enlaces…)
  // un «token» = letras, números y los signos de los trucos (@ $ !); las entidades HTML (&amp;) no se tocan
  function filtrarHtml(html, extra) {
    preparar(extra);
    return String(html).split(/(<[^>]*>|&[#\w]+;)/).map((parte, i) => i % 2 ? parte
      : parte.replace(/[\p{L}\p{N}@$!]+/gu, t => prohibida(t) ? tapar(t) : t)).join('');
  }
  window.FiltroPalabras = { filtrarHtml, normal, prohibida: (t, extra) => { preparar(extra); return prohibida(t); } };
})();

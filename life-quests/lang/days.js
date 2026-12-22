/* Date helpers shared by every language. */
window.Days = (() => {
  const pad = n => String(n).padStart(2, '0'), K = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), D = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); }, add = (k, n) => { const d = D(k); d.setDate(d.getDate() + n); return K(d); };

  const real = (y, m, d) => { const x = new Date(y, m, d, 12); return x.getMonth() === m && x.getDate() === +d ? K(x) : null; };
  /* \b that also understands é, ï and other accents */
  const B = '(?:(?<![\\p{L}\\p{N}])(?=[\\p{L}\\p{N}])|(?<=[\\p{L}\\p{N}])(?![\\p{L}\\p{N}]))', R = (src, f = 'iu') => new RegExp(src.replace(/\\b/g, B), f);
  /* counting words up to sixty, in one pattern per language, and what they mean */
  const COUNT = {}; {
    const put = (l, list) => { const m = COUNT[l] = { val: {} }; for (const [w, n] of list) m.val[w] = n; m.re = Object.keys(m.val).sort((a, b) => b.length - a.length).join('|') + '|\\d{1,3}'; m.num = x => m.val[x.toLowerCase().replace(/[\s-]+/g, ' ')] || +x; };
    const e1 = 'one two three four five six seven eight nine'.split(' '), e2 = 'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), e3 = ['twenty', 'thirty', 'forty', 'fifty', 'sixty'];
    put('en', [['a', 1], ['an', 1], ['a couple of', 2], ['couple of', 2], ['a couple', 2], ['a few', 3], ['few', 3], ...e1.map((w, i) => [w, i + 1]), ...e2.map((w, i) => [w, i + 10]), ...e3.flatMap((w, i) => [[w, 20 + 10 * i], ...e1.map((u, j) => [w + ' ' + u, 21 + 10 * i + j])])]);
    const n1 = 'een twee drie vier vijf zes zeven acht negen'.split(' '), n2 = 'tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien'.split(' '), n3 = ['twintig', 'dertig', 'veertig', 'vijftig', 'zestig'];
    put('nl', [['één', 1], ['een paar', 3], ['paar', 3], ['enkele', 3], ...n1.map((w, i) => [w, i + 1]), ...n2.map((w, i) => [w, i + 10]), ...n3.flatMap((w, i) => [[w, 20 + 10 * i], ...n1.map((u, j) => [u + (/e$/.test(u) ? 'ën' : 'en') + w, 21 + 10 * i + j])])]);
    const f1 = 'un deux trois quatre cinq six sept huit neuf'.split(' '), f2 = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix sept', 'dix huit', 'dix neuf'], f3 = ['vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
    put('fr', [['une', 1], ['quelques', 3], ['une dizaine de', 10], ['une quinzaine de', 15], ['une vingtaine de', 20], ['une trentaine de', 30], ...f1.map((w, i) => [w, i + 1]), ...f2.map((w, i) => [w, i + 10]), ...f3.flatMap((w, i) => [[w, 20 + 10 * i], [w + ' et un', 21 + 10 * i], ...f1.slice(1).map((u, j) => [w + ' ' + u, 22 + 10 * i + j])])]);
    const s1 = 'uno dos tres cuatro cinco seis siete ocho nueve'.split(' '), s2 = 'diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve'.split(' '), s3 = 'veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' '), s4 = ['treinta', 'cuarenta', 'cincuenta', 'sesenta'];
    put('es', [['un', 1], ['una', 1], ['un par de', 2], ['unos pocos', 3], ['unas pocas', 3], ['veintiún', 21], ['veintidos', 22], ['dieciseis', 16], ['una decena de', 10], ['una quincena de', 15], ['una veintena de', 20], ...s1.map((w, i) => [w, i + 1]), ...s2.map((w, i) => [w, i + 10]), ...s3.map((w, i) => [w, i + 20]), ...s4.flatMap((w, i) => [[w, 30 + 10 * i], [w + ' y un', 31 + 10 * i], ...s1.map((u, j) => [w + ' y ' + u, 31 + 10 * i + j])])]);
    for (const l in COUNT) COUNT[l].re = COUNT[l].re.replace(/ /g, '[ -]');
  }
  /* n days, weeks, months or years after a day */
  const later = (k, n, u) => { const d = D(k); u === 'd' ? d.setDate(d.getDate() + n) : u === 'w' ? d.setDate(d.getDate() + 7 * n) : u === 'm' ? d.setMonth(d.getMonth() + n) : d.setFullYear(d.getFullYear() + n); return K(d); };
  /* Builds a date reader from a language's month names and its list of [pattern, meaning]. */
  function reader({ months, pre, first = '', of = '', rel, only }) {
    const all = months.join('|'), at = w => months.findIndex(m => R('^(?:' + m + ')$').test(w)), full = R('\\b' + pre + '(\\d{1,2})' + first + '\\s+' + of + '(' + all + ')\\.?(?:,?\\s+(\\d{4}))?\\b'), num = R('\\b(' + pre + ')(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{2,4}))?\\b'), mon = R('\\b' + only + '\\s+(' + all + ')\\b');
    return (text, today, past) => {
      let date = null, month = null, s = ' ' + text + ' '; const y = +today.slice(0, 4), dw = D(today).getDay();
      const fit = (m, d, yr) => { let k = real(yr || y, m, d); if (k && !yr) { if (!past && k < today) k = real(y + 1, m, d); if (past && k > today) k = real(y - 1, m, d); } return k; };
      const h = { today, past, y, add: n => add(today, n), shift(u, n) { const d = D(today); u === 'd' ? d.setDate(d.getDate() + n) : u === 'w' ? d.setDate(d.getDate() + 7 * n) : u === 'm' ? d.setMonth(d.getMonth() + n) : d.setFullYear(d.getFullYear() + n); return K(d); },
        week(t, way) { if (past || way === 'last') return add(today, -((dw - t + 7) % 7 || (way === 'last' ? 7 : 0))); let n = (t - dw + 7) % 7; if (way === 'next') { if (!n) n = 7; else if ((dw + 6) % 7 + n <= 6) n += 7; } return add(today, n); }, sunday: () => add(today, (7 - dw) % 7), monthEnd: () => { const d = D(today); return K(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); } };
      const eat = (re, f) => { if (date) return; const m = s.match(re); if (!m) return; const k = f(m, h); if (k) { date = k; s = s.replace(m[0], ' '); } };
      eat(/(\d{4})-(\d\d)-(\d\d)/, m => real(+m[1], m[2] - 1, +m[3])); eat(full, m => fit(at(m[2]), +m[1], +m[3])); eat(num, m => !m[1] && !m[4] && m[2] < 5 && m[3] < 6 ? null : fit(m[3] - 1, +m[2], m[4] ? +(m[4].length === 2 ? '20' + m[4] : m[4]) : 0));
      for (const [re, f] of rel) eat(re, f);
      if (!date) { const m = s.match(mon); if (m) { month = at(m[1]); s = s.replace(m[0], ' '); } }
      return { date, month, rest: s.replace(/\s+/g, ' ').replace(/\s+([,.!])/g, '$1').trim() };
    };
  }
  return { pad, K, D, add, real, B, R, reader, COUNT, later };
})();

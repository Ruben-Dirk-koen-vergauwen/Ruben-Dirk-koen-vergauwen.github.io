/* Date helpers shared by every language. */
window.Days = (() => {
  const pad = n => String(n).padStart(2, '0'), K = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), D = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); }, add = (k, n) => { const d = D(k); d.setDate(d.getDate() + n); return K(d); };

  const real = (y, m, d) => { const x = new Date(y, m, d, 12); return x.getMonth() === m && x.getDate() === +d ? K(x) : null; };
  /* \b that also understands é, ï and other accents */
  const B = '(?:(?<![\\p{L}\\p{N}])(?=[\\p{L}\\p{N}])|(?<=[\\p{L}\\p{N}])(?![\\p{L}\\p{N}]))', R = (src, f = 'iu') => new RegExp(src.replace(/\\b/g, B), f);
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
  return { pad, K, D, add, real, B, R, reader };
})();

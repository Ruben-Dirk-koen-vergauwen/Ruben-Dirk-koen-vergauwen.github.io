/* Every quest gets a made-up name that is easy to say, so you can point at it: "move Zalto to Friday". A name is never given twice, not even after the quest is gone. */
window.Names = (() => {
  const A = 'Zal Fim Dor Mil Ran Tam Vel Kor Bel Lun Pon Sil Gar Nim Jun Ros Tul Nor Kel Yar Wim Hal Fen Mor Tir Lam Bor Gil Pel Var Nol Dan Ral Zen Lor Mun'.split(' '), B = 'bo da go ka lo mo pi ra ta vo zu fi'.split(' ');
  /* real words, brands and names in English, Dutch or French (checked against the word lists of both AI models) */
  const NO = new Set('zallo fimmo fimfi dorra dorka dorfi millo milda milka randa rango ranta tammo tampi vello velda korda korra korta korka bello belga belda belka lungo lunta ponta pongo ponda pondi sillo silvo silka garda garra garbo gargo garfi nimmo nimbo nimda junta junda junka roska rosta rosra tullo norra norma norda kello kelda yarra yarda wimbo wimmo wimpi halda hallo halta halka halfi fenda fenta fenka morda morra morta mormo morka tirra tirta lammo lambo lamda borra borda borka borta borgo gilda gillo pello pelta varra varda varka varta vargo nollo nolda danda danka danta dango danfi rallo ralfi zenda zenta zenbo lorra lorka lorda munda munta mungo tamra tamta dorta kelta belta dorlo ranka gilta gilfi tulda norfi norka ponka fengo fenfi lunda'.split(' '));
  const flat = l => l.filter(n => !NO.has(n.toLowerCase()) && !/(.)\1/i.test(n)), one = []; for (let i = 0; i < A.length * B.length; i++) one.push(A[(i * 7) % A.length] + B[(Math.floor(i / A.length) + i * 5) % B.length]);
  function* all() { yield* new Set(flat(one)); for (const v of 'ioau') for (let i = 0; i < A.length * B.length; i++) { const n = A[(i * 11) % A.length] + v + B[(Math.floor(i / A.length) + i * 7) % B.length]; if (!NO.has(n.toLowerCase())) yield n; } for (let k = 2; ; k++) for (const a of one) yield a + ' ' + one[(k * 37) % one.length]; }
  /* how it sounds, roughly the same for an English, Dutch or French ear */
  const sound = s => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').replace(/ph/g, 'f').replace(/ough|ow|ou|oe|oo|au|oh/g, 'o').replace(/ck|[cqg]/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/[wf]/g, 'v').replace(/b/g, 'p').replace(/d/g, 't').replace(/ey|ie|ee|y|e/g, 'i').replace(/u/g, 'o').replace(/h/g, '').replace(/j/g, 'i').replace(/(.)\1+/g, '$1');
  const far = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = r; } return p[b.length]; };
  return {
    /* the next free name that does not sound like one that is in use now */
    next(used, active) { const now = active.map(sound); let spare = null, n = 0; for (const c of all()) { if (used.has(c)) continue; spare ??= c; const s = sound(c); if (now.every(x => far(x, s) > 1)) return c; if (++n > 400) return spare; } },
    /* which of these names was meant: the speech service has never heard of them and writes something close */
    hear(said, list) { const w = said.trim().split(/\s+/).slice(-3), tries = [w.join(''), w.slice(-2).join(''), w.slice(-1)[0]].map(sound).filter(x => x.length > 2), r = list.map(n => { const s = sound(n); return { n, d: Math.min(...tries.map(t => far(t, s) / Math.max(s.length, t.length))) }; }).sort((a, b) => a.d - b.d); return r[0] && r[0].d <= .34 && (!r[1] || r[1].d - r[0].d > .12) ? r[0].n : null; },
    sound, far, all
  };
})();

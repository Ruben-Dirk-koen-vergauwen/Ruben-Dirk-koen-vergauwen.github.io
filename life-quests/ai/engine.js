/* Runs the sentence models on the device. Works in a worker and on the page.
   base:  all-MiniLM-L6-v2 (English)
   multi: paraphrase-multilingual-MiniLM-L12-v2, cut down to English, Dutch, French and Spanish word pieces */
(function (g) {
  const sets = {}; let root = '';
  const read = (url, type) => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = type; x.onload = () => x.response && x.status < 400 ? ok(x.response) : no(Error('cannot read ' + url)); x.onerror = () => no(Error('cannot read ' + url)); x.send(); });
  async function start(base) { root = base; const e = g.ort.env; e.wasm.wasmBinary = await read(base + 'ort-wasm-simd.wasm', 'arraybuffer'); e.wasm.numThreads = 1; e.wasm.simd = true; e.logLevel = 'error'; }

  /* English: WordPiece */
  function wordPiece(text) {
    const vocab = new Map(text.split('\n').map((w, i) => [w.replace(/\r$/, ''), i]));
    return t => {
      const out = [101];
      for (const w of t.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '').match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || []) {
        const part = []; let b = 0;
        while (b < w.length) { let e = w.length; while (e > b && !vocab.has((b ? '##' : '') + w.slice(b, e))) e--; if (e === b) { part.length = 0; part.push(100); break; } part.push(vocab.get((b ? '##' : '') + w.slice(b, e))); b = e; }
        out.push(...part);
      }
      return [...out.slice(0, 63), 102];
    };
  }
  /* The other languages: the most likely split into SentencePiece units */
  function unigram(text) {
    const list = JSON.parse(text), V = new Map(list.map(([p, s], i) => [p, [i, s]])); let long = 1, low = 0; for (const [p, s] of list) { long = Math.max(long, p.length); low = Math.min(low, s); } low -= 10;
    return t => {
      t = '▁' + t.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, '▁'); const n = t.length, B = Array.from({ length: n + 1 }, () => [-1e9, 0, 3]); B[0] = [0, 0, 3];
      for (let i = 0; i < n; i++) { const b = B[i][0]; for (let j = i + 1; j <= Math.min(n, i + long); j++) { const e = V.get(t.slice(i, j)); if (e && b + e[1] > B[j][0]) B[j] = [b + e[1], i, e[0]]; } if (b + low > B[i + 1][0]) B[i + 1] = [b + low, i, 3]; }
      const o = []; for (let k = n; k; k = B[k][1]) o.push(B[k][2]); o.reverse();
      return [0, ...o.filter((x, i) => !(x === 3 && o[i - 1] === 3)).slice(0, 62), 2];
    };
  }
  async function load(name) {
    if (sets[name]) return; const multi = name === 'multi';
    const [model, words] = await Promise.all([read(root + (multi ? 'model-multi.onnx' : 'model.onnx'), 'arraybuffer'), read(root + (multi ? 'pieces.json' : 'vocab.txt'), 'text')]);
    sets[name] = { ids: (multi ? unigram : wordPiece)(words), session: await g.ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }) };
  }
  async function embed(text, name) {
    const { ids, session } = sets[name], t = ids(text), n = t.length, T = a => new g.ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, n]);
    const feed = { input_ids: T(t), attention_mask: T(t.map(() => 1)), token_type_ids: T(t.map(() => 0)) }; for (const k in feed) if (!session.inputNames.includes(k)) delete feed[k];
    const r = await session.run(feed), h = r[Object.keys(r)[0]].data, d = h.length / n, v = new Float32Array(d);
    for (let i = 0; i < h.length; i++) v[i % d] += h[i];
    let l = 0; for (const x of v) l += x * x; l = Math.sqrt(l); for (let i = 0; i < d; i++) v[i] /= l;
    return v;
  }
  g.Engine = { start, load, embed, read, unigram, wordPiece };
  if (typeof importScripts === 'function') {
    let q = Promise.resolve();
    g.onmessage = ({ data: { id, base, load: name, text, model } }) => { q = q.then(async () => { try { let v; if (base) { importScripts(base + 'ort.wasm.min.js'); await start(base); } else if (name) await load(name); else v = await embed(text, model); g.postMessage({ id, v }); } catch (e) { g.postMessage({ id, err: String(e && e.message || e) }); } }); };
  }
})(self);

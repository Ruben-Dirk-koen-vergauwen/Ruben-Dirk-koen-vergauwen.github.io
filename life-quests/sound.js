/* Music and sounds, one set per theme, made by tools/make_sound.py. Nothing plays before the first tap (browsers ask for that), nor while the app is out of sight. */
window.Sound = (() => {
  const { loops, fx } = SOUNDS, want = { music: false, fx: true }, sets = {}, tunes = {}, VOL = { music: .5, fx: .8 };
  let ctx, bus, theme = 'board', song = null, away = false, talking = false, phone = 0, last = {}, turn = 0, touched = false;
  /* decoded at a lower rate than the phone plays, so a tune takes a quarter of the memory */
  const decode = async (file, rate) => {
    const r = await fetch('sound/' + file); if (!r.ok) throw Error(file + ' ' + r.status); const b = await r.arrayBuffer(); let c = ctx;
    try { c = new OfflineAudioContext(1, 1, rate); } catch { /* old Safari: use the phone's own rate */ }
    return new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); p?.catch?.(no); });
  };
  const set = id => sets[id] ??= decode(id + '-fx.mp3', 32000).then(b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .35) i++; return { b, at: i < d.length ? i / b.sampleRate : .1 }; }).catch(e => { delete sets[id]; console.warn(e); });
  const tune = id => { for (const k in tunes) if (k !== id) delete tunes[k]; return tunes[id] ??= decode(id + '.mp3', 24000).catch(e => { delete tunes[id]; console.warn(e); }); };
  /* 0: free to play, 1: something else is playing (no music), 2: the phone is on silent */
  let slept = -1e9; /* just after a pause the phone still counts our own music as "something is playing" */
  const ask = () => { try { const q = window.Native?.quiet?.() ?? 0; return q === 1 && performance.now() - slept < 5000 ? (phone === 1 ? 1 : 0) : q; } catch { return 0; } };
  const still = () => away || talking || document.hidden;
  function stop(sec = .6) { const s = song; song = null; if (!s) return; const t = ctx.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(s.g.gain.value, t); s.g.gain.linearRampToValueAtTime(0, t + sec); s.n.stop(t + sec + .05); }
  async function sing() {
    const id = theme, my = ++turn; if (!ctx || !touched) return;
    if (!want.music || phone || still()) { stop(); return; }
    if (song?.id === id) return; stop(); const b = await tune(id); if (my !== turn || !b || !want.music || phone || still()) return;
    const n = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + .05; n.buffer = b; n.loop = true; n.loopStart = .15; n.loopEnd = .15 + loops[id];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(VOL.music, t + 1.5); n.connect(g).connect(bus); n.start(t, .25); song = { id, n, g };
  }
  /* wakes the sound after a tap, or when the app is back in sight */
  async function wake() {
    if (!touched || still() || !(want.music || want.fx)) return;
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; phone = ask(); ctx = new A(); bus = ctx.createDynamicsCompressor(); bus.threshold.value = -10; bus.connect(ctx.destination); }
    else if (ctx.state !== 'running') phone = ask();
    if (ctx.state !== 'running') { try { await ctx.resume(); } catch { return; } }
    if (still()) { ctx.suspend(); return; }
    if (want.fx) set(theme); sing();
  }
  const rest = () => { if (ctx && still()) { if (ctx.state === 'running') slept = performance.now(); ctx.suspend().catch(() => { }); } };
  async function play(name) {
    if (!want.fx || !touched || still()) return; const now = performance.now(); if (now - (last[name] || -1e9) < 90) return; last[name] = now;
    if (!ctx || ctx.state !== 'running') await wake(); if (!ctx || phone === 2) return; const id = theme, s = await set(id); if (!s || !want.fx || still() || performance.now() - now > 700) return;
    const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = s.b; g.gain.value = VOL.fx; n.connect(g).connect(bus); n.start(0, s.at + fx[name][0], fx[name][1]); api.played.push(id + ' ' + name); if (api.played.length > 40) api.played.shift();
  }
  const touch = () => { touched = true; if (!ctx || ctx.state !== 'running') wake(); };
  for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, touch, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); else wake(); });
  const api = {
    play, played: [],
    theme(id) { if (!loops[id] || id === theme && song?.id === id) return; theme = id; if (!ctx) return; if (ctx.state === 'running') { if (want.fx) set(id); sing(); } },
    set(p) { Object.assign(want, p); if (!want.music && ctx) { turn++; stop(.3); } if (!want.music) for (const k in tunes) delete tunes[k]; if (want.fx) set(theme); wake(); },
    /* the Android app says when it goes out of sight; the speak button wants silence */
    away(v) { away = v; v ? rest() : wake(); }, talking(v) { talking = v; v ? rest() : wake(); },
    get state() { return { ctx: ctx?.state, song: song?.id, phone, theme, ...want }; }, get want() { return want; }, get out() { return { ctx, bus }; }
  };
  return api;
})();

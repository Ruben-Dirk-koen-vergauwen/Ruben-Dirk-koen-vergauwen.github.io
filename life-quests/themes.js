/* The looks of the app. Add one by copying a block: "level" unlocks it by playing, "price" makes it a paid theme.
   Colours are [light, dark]; a theme with one value looks the same day and night. shape: corner sizes of the board tiles (of 50). */
window.Themes = (() => {
  const LIST = [
    { id: 'board', name: 'Board game', swatch: ['#ffb8cb', '#ffffff', '#1f45e0', '#3a0826'], shape: [10, 10, 10, 10] },
    { id: 'ink', name: 'Ink', shape: [3, 3, 3, 3], c: { field: ['#e4e4e1', '#2c2c2c'], bg: ['#ffffff', '#121212'], soft: ['#f3f3f1', '#1f1f1f'], line: ['#d2d2ce', '#3d3d3d'], ink: ['#111111', '#f4f4f2'], dim: ['#595955', '#b1b1ad'], accent: ['#111111', '#f4f4f2'], on: ['#ffffff', '#111111'], deep: ['#111111', '#333333'], pop: ['#ffffff', '#f4f4f2'], popink: ['#111111', '#111111'], pawn: ['#111111', '#f4f4f2'], pawn2: ['#444444', '#c4c4c0'] } },
    { id: 'forest', name: 'Forest', level: 3, shape: [22, 6, 22, 6], c: { field: ['#b7da9c', '#1f4a1b'], bg: ['#fbfdf7', '#0f2210'], soft: ['#ecf5e2', '#18351b'], line: ['#cadfb8', '#2f562b'], ink: ['#16300f', '#e6f5da'], dim: ['#466239', '#a9c89c'], accent: ['#b0400f', '#ffa06b'], on: ['#ffffff', '#2a0f00'], deep: ['#1d4417', '#26591f'], pop: ['#ffd166', '#ffd166'], popink: ['#2b2200', '#2b2200'], pawn: ['#c2410c', '#ff9d66'], pawn2: ['#8f2f08', '#d9753d'] } },
    { id: 'reef', name: 'Reef', level: 5, shape: [20, 20, 20, 20], c: { field: ['#8edfdb', '#0b5560'], bg: ['#fafffe', '#052a31'], soft: ['#e3f7f6', '#0b3d47'], line: ['#b8e2df', '#17596a'], ink: ['#05343a', '#dcfbfa'], dim: ['#386469', '#97cacc'], accent: ['#c92a55', '#ff93a9'], on: ['#ffffff', '#3a0010'], deep: ['#06464e', '#0e6070'], pop: ['#ffcf5c', '#ffcf5c'], popink: ['#2c2000', '#2c2000'], pawn: ['#d6335c', '#ff8fa6'], pawn2: ['#a01f42', '#d9607c'] } },
    { id: 'lantern', name: 'Lantern night', level: 8, dark: true, shape: [14, 14, 24, 24], c: { field: '#2b3284', bg: '#12163a', soft: '#1e2456', line: '#3b4490', ink: '#eff0ff', dim: '#b6bbe8', accent: '#ffb765', on: '#2b1700', deep: '#353e9c', pop: '#ffb765', popink: '#2b1700', pawn: '#ffb765', pawn2: '#dd8a35' } },
    { id: 'arcade', name: 'Arcade', price: 0.99, dark: true, font: '"Jersey 20"', size: 1.26, nav: .96, shape: [0, 0, 0, 0], c: { field: '#2222d8', bg: '#06060f', soft: '#17173a', line: '#33339c', ink: '#ffffff', dim: '#b9b9ee', accent: '#ffe81a', on: '#1a1700', deep: '#1a1a66', pop: '#ff5fae', popink: '#2a0015', pawn: '#ffe81a', pawn2: '#d1b800' } },
    { id: 'grimoire', name: 'Grimoire', price: 0.99, font: 'Almendra', size: 1.1, shape: [3, 12, 3, 12], c: { field: ['#dcbd8f', '#4a2f1a'], bg: ['#f8eed9', '#1f140b'], soft: ['#efe0c2', '#302013'], line: ['#d5bd92', '#5a3e24'], ink: ['#33200f', '#f3e2c4'], dim: ['#694c2d', '#c8ad85'], accent: ['#8c1c13', '#e8b04b'], on: ['#fff3df', '#2b1606'], deep: ['#3b1d12', '#5a1a12'], pop: ['#e0ad50', '#e0ad50'], popink: ['#2b1606', '#2b1606'], pawn: ['#8c1c13', '#c5382c'], pawn2: ['#63110a', '#93231a'] } },
    { id: 'mars', name: 'Mars', price: 0.99, dark: true, font: 'Unbounded', size: .84, nav: .84, shape: [25, 25, 25, 25], c: { field: '#7d3016', bg: '#140c0a', soft: '#271815', line: '#50301f', ink: '#fff1ea', dim: '#d8ae9e', accent: '#74e4ff', on: '#00242c', deep: '#4a2013', pop: '#74e4ff', popink: '#00242c', pawn: '#74e4ff', pawn2: '#35a9c7' } }
  ];
  const root = document.documentElement, mq = matchMedia('(prefers-color-scheme:dark)'), by = id => LIST.find(t => t.id === id) || LIST[0];
  const night = () => root.dataset.theme ? root.dataset.theme === 'dark' : mq.matches, col = (t, k, d = night()) => { const v = t.c?.[k]; return Array.isArray(v) ? v[d ? 1 : 0] : v; };
  const KEYS = ['field', 'bg', 'soft', 'line', 'ink', 'dim', 'accent', 'on', 'deep', 'pop', 'popink', 'pawn', 'pawn2'], EXTRA = ['faint', 'late', 'num', 'tint', 'deepink', 'deepdim', 'shade', 'head', 'hs', 'nav', 'r-day', 'r-tok', 'r-lvl', 'r-bit'];
  let now = 'board', after = null;
  const radius = (s, f = 1) => s.map(x => x * 2 * f + '%').join(' ');
  function vars(t) {
    if (!t.c) return {}; const v = {}, d = t.dark || night(); for (const k of KEYS) v[k] = col(t, k);
    return { ...v, faint: d ? '#00000055' : '#ffffffaa', late: d ? '#ffa3b1' : '#a8122a', num: v.dim, tint: d ? '#00000018' : '#ffffff26', deepink: '#fffaf2', deepdim: '#e2dccf', shade: d ? '#000000' : v.ink, head: (t.font || 'Gabarito') + ',Gabarito,system-ui,sans-serif', hs: t.size || 1, nav: t.nav || 1, 'r-day': radius(t.shape), 'r-tok': radius(t.shape.map(x => Math.max(x, t.id === 'arcade' ? 0 : 10)), t.id === 'ink' ? .6 : 1), 'r-lvl': radius(t.shape), 'r-bit': radius(t.shape) };
  }
  function apply(id) {
    const t = by(id); now = t.id; for (const k of [...KEYS, ...EXTRA]) root.style.removeProperty('--' + k); root.style.colorScheme = t.dark ? 'dark' : '';
    const v = vars(t); for (const k in v) root.style.setProperty('--' + k, v[k]); root.dataset.look = t.id;
    const s = getComputedStyle(root), field = s.getPropertyValue('--field').trim(), bg = s.getPropertyValue('--bg').trim(), pick = x => { const m = x.match(/^light-dark\((.+?),\s*(.+)\)$/); return m ? m[night() ? 2 : 1] : x; }, f = pick(field), b = pick(bg);
    for (const m of document.querySelectorAll('meta[name=theme-color]')) { m.removeAttribute('media'); m.content = f; }
    try { window.Native?.paint?.(long(f), long(b), !(t.dark || night())); } catch (e) { console.warn(e); } after?.(t);
  }
  const long = x => /^#[\da-f]{3}$/i.test(x) ? '#' + [...x.slice(1)].map(c => c + c).join('') : x;
  mq.addEventListener?.('change', () => apply(now)); new MutationObserver(() => apply(now)).observe(root, { attributeFilter: ['data-theme'] });
  /* a rounded square with four different corners, for the drawn board */
  const tile = ([a, b, c, d], s = 50, y = 0) => { const h = s / 2; return `M${-h + a} ${-h + y}H${h - b}Q${h} ${-h + y} ${h} ${-h + b + y}V${h - c + y}Q${h} ${h + y} ${h - c} ${h + y}H${-h + d}Q${-h} ${h + y} ${-h} ${h - d + y}V${-h + a + y}Q${-h} ${-h + y} ${-h + a} ${-h + y}Z`; };
  return { LIST, by, apply, tile, vars, get now() { return now; }, onchange(f) { after = f; } };
})();

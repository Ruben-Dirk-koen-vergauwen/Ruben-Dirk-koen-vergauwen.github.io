/* Keeps the lists on this device: private app files in the Android app, IndexedDB in a browser. */
(function (g) {
  const N = g.Native, dirty = new Map; let timer, chain = Promise.resolve(), dbp;
  const db = () => dbp ??= new Promise((ok, no) => { const r = indexedDB.open('life-quests', 1); r.onupgradeneeded = () => r.result.createObjectStore('lists'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('lists', mode), r = f(t.objectStore('lists')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const parse = s => { try { const d = JSON.parse(s); return d && typeof d === 'object' ? d : null; } catch { return null; } };
  function flush() {
    clearTimeout(timer); timer = null;
    for (const [c, get] of dirty) { dirty.delete(c); const text = JSON.stringify(get()); if (N) { if (!N.save(c, text)) Store.onfail?.(); } else chain = chain.then(() => tx('readwrite', s => s.put(text, c))).catch(() => Store.onfail?.()); }
  }
  const Store = g.Store = {
    onfail: null,
    save(c, get) { dirty.set(c, get); timer ||= setTimeout(flush, 120); },
    async load(c) {
      try {
        const main = N ? N.load(c) : await tx('readonly', s => s.get(c)); if (!main) return { data: null };
        const d = parse(main); if (d) return { data: d }; const old = N && parse(N.loadOld(c)); return { data: old, bad: true };
      } catch (e) { console.error(e); return { data: null, bad: true }; }
    },
    exportFile(name, text) { if (N) { N.exportFile(name, text); return; }
      if (/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && navigator.canShare) { const f = new File([text], name, { type: 'application/json' }); if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).then(() => g.lifeSaved?.(true), e => { if (e.name !== 'AbortError') g.lifeSaved?.(false); }); return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    importFile() { if (!N) return false; N.importFile(); return true; }
  };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  if (!N) navigator.storage?.persist?.().catch(() => {});
})(window);

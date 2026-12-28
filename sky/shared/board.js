// High scores. Every game has its own board, kept on this device and shared with everyone through a small server (see server/).
(function () {
  const ONLINE = 'https://tempest-board.tempestmadison.workers.dev', test = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), url = test ? new URLSearchParams(location.search).get('board') : ONLINE, G = window.GAME + '-', KEEP = 10;
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(G + k)); localStorage.setItem(G + k, JSON.stringify(v)); } catch (e) { return null; } }, wait = ms => new Promise(r => setTimeout(r, ms));
  const ask = async (path, body) => { if (!url) return null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000); try { const r = await fetch(url + path, body ? { method: 'POST', body: JSON.stringify(body), signal: stop.signal } : { signal: stop.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(t); } };
  let track = '', mine = [], all = [], sending = false, queue = store('unsent') || []; const room = () => window.GAME + track, load = () => mine = (store('board' + track) || []).filter(e => e && e.s > 0).slice(0, KEEP);
  async function fetchAll() { const r = room(), a = await ask('/' + r + '/top'); if (a && Array.isArray(a.top) && r === room()) all = a.top; return !!a; }
  // scores wait here until the shared board has them, so bad bar wifi never loses one
  async function send() { if (!url || sending) return; sending = true; store('unsent', queue); while (queue.length) { const q = queue[0], body = { n: q.n, s: q.s }; let r = await ask('/' + q.r + '/score', body); if (!r) { await wait(4500); r = await ask('/' + q.r + '/score', body); } if (!r) break; if (Array.isArray(r.top) && q.r === room()) all = r.top; queue.shift(); store('unsent', queue); if (queue.length) await wait(4500); } sending = false; }
  load(); window.Board = { store, online: !!url, get mine() { return mine; }, get all() { return all; }, who: () => store('who') || 'AAA', load: fetchAll,
    use(t) { track = t; all = []; load(); fetchAll(); }, fits: s => s > 0 && (mine.length < KEEP || s > mine[mine.length - 1].s),
    next(s) { let t = null; for (const e of mine.concat(all)) if (e.s > s && (!t || e.s < t.s)) t = e; return t; },
    async sign(n, s) { const e = { n, s }; store('who', n); mine = mine.concat(e).sort((a, b) => b.s - a.s).slice(0, KEEP); store('board' + track, mine); if (url) { queue.push({ n, s, r: room() }); await send(); } return e; },
    played(done) { return ask('/' + room() + '/run', { done: !!done }); } }; // just a count: no names, no scores
  if (url) { fetchAll(); send(); }
})();

// Runs before every version of the game, old ones too. It keeps a world of its own for every kind of save, tells the player when another
// version has come out, and puts "Check for a new version" on the first screen. BORN_RUN comes from sw.js: the version that is starting.
(() => {
  const R = window.BORN_RUN; if (!R || !R.v) return; const KEY = 'born.save.v1', KEYS = ['', '.a', '.b'].map(x => KEY + x), ls = localStorage;
  const get = k => { try { return JSON.parse(ls.getItem(k)); } catch { return null; } }, put = (k, v) => { try { ls.setItem(k, JSON.stringify(v)); } catch { /* the store is full: nothing here is worth a stop */ } };
  const db = () => new Promise((ok, no) => { const q = indexedDB.open('born.worlds', 1); q.onupgradeneeded = () => q.result.createObjectStore('w'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const slot = async (m, ...a) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('w', m === 'get' ? 'readonly' : 'readwrite'), q = t.objectStore('w')[m](...a); t.oncomplete = () => { ok(q.result); d.close(); }; t.onabort = t.onerror = () => no(t.error); }); };
  const pick = v => new Promise(ok => { const q = indexedDB.open('born.web', 1); q.onsuccess = () => { const d = q.result, t = d.transaction('k', 'readwrite'), s = t.objectStore('k'); if (v) s.put(v, 'pick'); else s.delete('pick'); t.oncomplete = t.onabort = () => { d.close(); ok(); }; }; q.onerror = () => ok(); });

  // --- the world. An older version cannot read a newer world, so each kind of save has its own place. A newer version that has no world of
  // its own yet takes the older one along; an older version gets back the world it had, or begins a new one.
  const now = KEYS.map(k => ls.getItem(k)), any = now.some(Boolean), old = get('born.ran') || { v: '', w: now.some(s => s && s.includes('"pace":1')) ? 2 : 1 };
  if (any && old.w !== R.w) {
    window.stop(); document.documentElement.innerHTML = '<body style="margin:0;height:100vh;display:grid;place-content:center;background:#07090a;color:#e9e4d6;font:20px/1.5 system-ui;text-align:center"><p id="m">Bringing the world of this version</p></body>';
    (async () => { try {
      await slot('put', { v: old.v, at: Date.now(), s: now }, old.w); const own = await slot('get', R.w);
      if (own || R.w < old.w) { for (const k of KEYS) ls.removeItem(k); try { (own?.s || []).forEach((s, i) => { if (s) ls.setItem(KEYS[i], s); }); if (!own && !R.w) { const b = ls.getItem('born.before.7'); if (b) ls.setItem(KEY, b); } } catch (e) { for (const k of KEYS) ls.removeItem(k); now.forEach((s, i) => { if (s) ls.setItem(KEYS[i], s); }); throw e; } }
      put('born.ran', { v: old.v, w: R.w, fresh: !own && R.w < old.w ? 1 : 0 }); location.reload();
    } catch { if (R.w > old.w) { put('born.ran', { v: old.v, w: R.w }); return location.reload(); } await pick(''); document.getElementById('m').innerHTML = 'Your world is newer than this version, and this browser would not put it aside safely.<br>Nothing was changed. <a style="color:#f0b34a" href="./">Play the newest version</a>'; } })(); return;
  }
  put('born.ran', { v: R.v, w: R.w });

  // --- the news
  const num = v => v.split('.').map(Number), older = (a, b) => { a = num(a); b = num(b); for (let i = 0; i < 4; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0); return false; };
  let bar = null, desk = null, told = '', latest = R.latest || R.v; const el = (t, c, h) => { const e = document.createElement(t); e.className = c; e.innerHTML = h; e.dataset.raw = ''; return e; };
  const css = `#bup{position:fixed;left:50%;top:14px;translate:-50% 0;z-index:90;display:flex;gap:14px;align-items:center;max-width:94vw;padding:11px 12px 11px 18px;background:#0c1213f5;border:1px solid #f0b34a;border-radius:4px;color:#f3efe6;font:17px/1.35 system-ui,sans-serif;text-align:left}#bup small{display:block;color:#b9b4a6;font-size:14px}#bup button,#bck button{font:600 15px/1 system-ui,sans-serif;border:0;border-radius:3px;padding:11px 14px;cursor:pointer;background:#f0b34a;color:#1a1204;white-space:nowrap}#bup .x{background:none;color:#b9b4a6;padding:11px 8px}
#bck{position:fixed;right:16px;bottom:38px;z-index:40;display:grid;gap:6px;justify-items:end;font:14px/1.35 system-ui,sans-serif;color:#cfcabd;text-align:right}#bck button{background:#0c1213cc;color:#e9e4d6;border:1px solid #ffffff2e;font-weight:500;font-size:14px;padding:8px 12px}#bck button:hover{border-color:#f0b34a}#bck a{color:#cfcabd}body.playing #bck{display:none}#bup :focus-visible,#bck :focus-visible{outline:2px solid #f0b34a;outline-offset:2px}`;
  const reload = async () => { await pick(''); location.reload(); }, close = () => { bar?.remove(); bar = null; };
  function show(h, small, go) { close(); bar = el('div', '', `<span>${h}<small>${small}</small></span>${go ? '<button class="go">Reload now</button>' : ''}<button class="x" aria-label="Close">Close</button>`); bar.id = 'bup'; bar.setAttribute('role', 'status'); document.body.append(bar); if (go) bar.querySelector('.go').onclick = go === 2 ? () => location.reload() : reload; bar.go = go; bar.querySelector('.x').onclick = close; for (const t of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click']) bar.addEventListener(t, e => e.stopPropagation()); }
  // the mouse belongs to the game while one plays, so the message can also be answered with a key
  addEventListener('keydown', e => { if (!bar) return; if (e.code === 'F9' && bar.querySelector('.go')) { e.preventDefault(); e.stopImmediatePropagation(); if (bar.go === 2) location.reload(); else reload(); } }, true);
  const tell = b => { const back = older(b.latest, R.v), e = b.versions.find(v => v.v === b.latest); show(back ? `BORN went back to version ${b.latest}. Click to reload.` : `BORN ${b.latest} is out. Click to reload.`, `Or press F9. You are playing ${R.v}. ` + (back && e && e.w < R.w ? 'Your world of this version is kept for when you come back to it.' : 'Your world is saved first.'), 1); };
  async function look(asked) { let b; try { b = await (await fetch('../version.json', { cache: 'no-store' })).json(); } catch { if (asked) say('The page could not be reached. Try again.'); return; } latest = b.latest; const mark = `${R.v}>${b.latest}`; if (latest === R.v) { if (asked) say(`You have the newest version, ${R.v}.`); if (told) { told = ''; close(); } return; } if (!asked && !told && latest === R.latest) return; /* an older version of the player's own choice */ if (asked) say(`Version ${latest} is ready.`); if (asked || told !== mark) { told = mark; tell(b); } }
  // the maker can change the numbers of the game for everybody (params.json). A page that is open goes on as it is until its player reloads
  let ruled = (window.BORN_SET || {}).at || 0; const text = s => String(s || '').slice(0, 140).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  async function rules() { if (told) return; let p; try { p = await (await fetch('../params.json', { cache: 'no-store' })).json(); } catch { return; } if (!(p.at > ruled)) return; ruled = p.at; show('The rules of the game have changed. Click to reload, if you want.', `${p.note ? text(p.note) + ' ' : ''}Or press F9. You can also play on as before. Your world is saved first.`, 2); }
  const say = t => { if (desk) desk.querySelector('span').textContent = t; };
  function start() { const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    desk = el('div', '', '<span role="status"></span><button>Check for a new version</button><a href="../#news" target="_blank" rel="noopener">What is new, and other versions</a>'); desk.id = 'bck'; for (const t of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click', 'wheel']) desk.addEventListener(t, e => e.stopPropagation()); desk.querySelector('button').onclick = () => { say('Looking'); look(1); }; document.body.append(desk);
    if (old.fresh) show(`This is BORN ${R.v}, with a world of its own.`, 'The world of the newer version is kept. Choose that version again and it is back.'); else if (old.v && old.v !== R.v) { show(`You are now playing BORN ${R.v}.`, 'What is new stands on the web page of the game.'); setTimeout(() => { if (!told) close(); }, 14000); }
    const both = async () => { await look(); await rules(); }; setTimeout(both, 9000); setInterval(both, 150000); document.addEventListener('visibilitychange', () => { if (!document.hidden) both(); }); }
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();

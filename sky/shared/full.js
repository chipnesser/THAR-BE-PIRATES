// Full screen, for people who arrive in a browser tab.
// Android: goes full screen when you press play, and offers a real install button. iPhone: Apple gives web pages no way to do either,
// so a paper note on the first screen shows the taps. Nothing appears once the game is opened from the Home Screen.
(function () {
  const me = document.currentScript, D = document, ua = navigator.userAgent, home = navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches; if (home) return;
  const ios = /iPhone|iPad|iPod/.test(ua) || /Mac/.test(ua) && navigator.maxTouchPoints > 1, android = /Android/.test(ua), kept = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  if (android) { const big = e => { const play = me.dataset.play; if (play && !(e.target.closest && e.target.closest(play))) return; const r = D.documentElement; if (!D.fullscreenElement && r.requestFullscreen) r.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); if (D.fullscreenElement || play) return; D.removeEventListener('click', big, true); }; D.addEventListener('click', big, true); }
  const NO = 'tempest-note-off'; if (kept(NO)) return; let ask = null, note = null;
  function close(forever) { if (note) { note.remove(); note = null; } D.removeEventListener('pointerdown', away, true); if (forever) keep(NO, '1'); }
  function away(e) { if (note && !note.contains(e.target)) close(false); } // start playing and it's gone
  const share = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M8 9.5H5.5v11h13v-11H16M12 14.5V3M8.3 6.4 12 2.8l3.7 3.6" fill="none" stroke="#1f6f6b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function show() {
    if (note) return; note = D.createElement('aside'); note.id = 'fullnote'; note.setAttribute('aria-label', 'Full screen');
    note.innerHTML = `<style>#fullnote{position:fixed;z-index:40;left:12px;right:12px;margin:auto;max-width:430px;${me.dataset.at === 'bottom' ? 'bottom:calc(12px + env(safe-area-inset-bottom))' : 'top:calc(12px + env(safe-area-inset-top))'};box-sizing:border-box;background:#faf2df;color:#1d1a16;border:2.5px solid #1d1a16;border-radius:3px 9px 4px 11px/10px 4px 9px 3px;padding:12px 44px 13px 15px;font:16px/1.35 Georgia,"Times New Roman",serif;text-align:left;box-shadow:0 3px 0 #1d1a1633;user-select:none;-webkit-user-select:none}#fullnote p{margin:0}#fullnote b{font-style:italic}#fullnote ol{margin:9px 0 0;padding-left:21px}#fullnote li{margin:5px 0}#fullnote svg{vertical-align:-4px;margin:0 1px}#fullnote button{all:unset;cursor:pointer;touch-action:manipulation;font-weight:700}#fullnote .do{margin-top:9px;background:#f6d98c;border:2px solid #1d1a16;padding:8px 14px}#fullnote .x{position:absolute;right:0;top:0;width:44px;height:44px;text-align:center;line-height:42px;font-size:23px}#fullnote button:focus-visible{outline:3px solid #1f6f6b}</style><p><b>Add to Home Screen now for the full screen experience.</b></p><button class="do" type="button">${ask ? 'Add it' : 'Show me how'}</button><button class="x" type="button" aria-label="Close">×</button>`;
    note.querySelector('.x').onclick = () => close(true);
    note.querySelector('.do').onclick = async e => { if (ask) { const a = ask; ask = null; a.prompt(); try { await a.userChoice; } catch (x) {} close(true); return; } e.target.outerHTML = `<ol><li>Tap Share ${share}. If you can't see it, tap <b>•••</b> first.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Open it from there.</li></ol>`; };
    D.body.append(note); D.addEventListener('pointerdown', away, true);
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!D.body.dataset.mode || D.body.dataset.mode === 'title') show(); });
  if (ios) { if (D.body) show(); else addEventListener('DOMContentLoaded', show); }
})();

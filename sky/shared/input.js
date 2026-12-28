// Flying by tilt, by dragging a thumb, or with the arrow keys. x: -1 left to 1 right. y: -1 nose down to 1 nose up.
(function () {
  const keys = {}, map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' }; let taps = 0, hot = false, flipY = false, firing = 0; const fires = new Set();
  addEventListener('keydown', e => { const k = map[e.code]; if (k) { keys[k] = 1; e.preventDefault(); } else if (e.code === 'Space' && hot) { e.preventDefault(); keys.fire = 1; if (!e.repeat) taps++; } });
  addEventListener('keyup', e => { const k = e.code === 'Space' ? 'fire' : map[e.code]; if (k) keys[k] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; drag = null; });
  // gravity as [x, y, z] in the device's own frame. turn: which way up the picture is, worked out from gravity because tablets disagree about it
  const tilt = { on: false, lean: 0, pitch: 0, level: null, seen: 0, main: 0 }; let turn = null, odd = 0, drag = null;
  const reported = () => screen.orientation && screen.orientation.angle != null ? screen.orientation.angle : (window.orientation || 0), wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
  const guess = (ux, uy) => Math.hypot(ux, uy) < .22 ? ((reported() % 360) + 360) % 360 : ((Math.round(Math.atan2(ux, uy) * 180 / Math.PI / 90) * 90) % 360 + 360) % 360;
  function onTilt(e) { if (e.beta == null || e.gamma == null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180; feel(-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)); }
  function onMotion(e) { const a = e.accelerationIncludingGravity; if (!a || a.x == null || Date.now() - tilt.main < 400) return; const n = Math.hypot(a.x, a.y, a.z) || 1; feel(-a.x / n, -a.y / n, -a.z / n, true); }
  function feel(ux, uy, uz, backup) {
    if (!backup) tilt.main = Date.now(); if (turn == null) turn = guess(ux, uy); const parts = () => { const r = turn * Math.PI / 180; return [ux * Math.cos(r) - uy * Math.sin(r), ux * Math.sin(r) + uy * Math.cos(r)]; }; let [sr, su] = parts();
    if (Math.hypot(ux, uy) > .3 && Math.abs(Math.atan2(sr, su)) > 1.15) { odd = odd || Date.now(); if (Date.now() - odd > 700) { turn = guess(ux, uy); odd = 0; [sr, su] = parts(); tilt.level = null; } } else odd = 0;
    tilt.lean = Math.asin(Math.max(-1, Math.min(1, -sr))) * 180 / Math.PI; tilt.pitch = Math.atan2(uz, su) * 180 / Math.PI; tilt.seen = Date.now(); if (tilt.level == null) tilt.level = tilt.pitch;
  }
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), asks = () => [window.DeviceOrientationEvent, window.DeviceMotionEvent].some(D => D && D.requestPermission);
  async function enable() { try { const D = window.DeviceOrientationEvent, M = window.DeviceMotionEvent, ask = D && D.requestPermission ? D : M && M.requestPermission ? M : null; if (!D && !M) return 'none'; if (ask && (await ask.requestPermission()) !== 'granted') return 'denied'; } catch (e) { return 'denied'; }
    turn = null; tilt.level = null; tilt.seen = tilt.main = 0; addEventListener('deviceorientation', onTilt); if (apple) addEventListener('devicemotion', onMotion); for (let i = 0; i < 25 && !tilt.seen; i++) await new Promise(r => setTimeout(r, 100)); tilt.on = !!tilt.seen; if (!tilt.on) disable(); return tilt.on ? '' : 'silent'; }
  function disable() { tilt.on = false; removeEventListener('deviceorientation', onTilt); removeEventListener('devicemotion', onMotion); }
  // a thumb anywhere on the picture works like a little joystick. A quick tap is a tap
  function pad(el) {
    el.addEventListener('pointerdown', e => { if (!hot) return; e.preventDefault(); if (tilt.on || drag) { taps++; fires.add(e.pointerId); firing = fires.size; if (drag) return; } drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, t: performance.now(), far: 0, tapped: tilt.on }; });
    addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); const R = 56, c = v => { const k = Math.max(-1, Math.min(1, v / R)); return Math.sign(k) * Math.pow(Math.abs(k), 1.2); }; drag.x = c(dx); drag.y = c(-dy); if (Math.abs(dx) > R) drag.x0 = e.clientX - Math.sign(dx) * R; if (Math.abs(dy) > R) drag.y0 = e.clientY - Math.sign(dy) * R; }); // the stick's middle follows your thumb, so turning back is instant
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { fires.delete(e.pointerId); firing = fires.size; if (!drag || e.pointerId !== drag.id) return; if (hot && !drag.tapped && drag.far < 14 && performance.now() - drag.t < 320) taps++; drag = null; });
  }
  const curve = (v, dead, full) => { const m = Math.max(0, Math.abs(v) - dead) / (full - dead); return Math.sign(v) * Math.min(1, Math.pow(m, 1.12)); };
  window.Input = {
    tilt, asks, enable, disable, pad, handheld: apple || /Android/.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches,
    set hot(v) { hot = v; taps = 0; if (!v) { drag = null; fires.clear(); firing = 0; keys.fire = 0; } }, set flipY(v) { flipY = v; }, get touching() { return hot && (firing > 0 || !!drag || !!keys.fire); }, get held() { return hot && (firing > 0 || !!keys.fire); }, get dragging() { return !!drag && drag.far > 10; },
    level() { if (tilt.on) tilt.level = tilt.pitch; }, tap() { const t = taps > 0; taps = 0; return t; },
    read() { const kx = (keys.right || 0) - (keys.left || 0), ky = (keys.up || 0) - (keys.down || 0); let x = kx, y = ky; if (!kx && !ky) { if (drag && drag.far > 10) { x = drag.x; y = drag.y; } else if (tilt.on) { x = curve(tilt.lean, 1.5, 19); y = -curve(wrap(tilt.pitch - tilt.level), 2, 15); if (flipY) y = -y; } } return { x, y }; }
  };
})();

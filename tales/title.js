/* The landing scene: a ship at sea that is already moving when the page opens.
   Tap it and it fires. Draws only while the title screen is showing. */
(function () {
  "use strict";
  const cv = document.getElementById("hero");
  if (!cv) return;
  const g = cv.getContext("2d");
  const INK = "#1d1a16", PAPER = "#f1e6cc", RED = "#b8402a", TEAL = "#1f6f6b", GOLD = "#c8962e";
  const still = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  let W = 0, H = 0, t = 0, last = null, boil = 0, shot = 2.6;

  // scratchy double pen line that redraws itself a few times a second
  const wob = (i, s) => Math.sin(i * 1.7 + s) * 0.7 + Math.sin(i * 4.3 + s * 2.1) * 0.5;
  function trace(pts, seed, close) {
    g.beginPath();
    pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0] + wob(i, seed), p[1] + wob(i, seed + 7)));
    if (close) g.closePath();
  }
  function shape(pts, fill, lw = 2.6, close = true) {
    const s = boil * 9.7 + pts[0][0] * 0.01;
    if (fill) { trace(pts, s, true); g.fillStyle = fill; g.fill(); }
    if (!lw) return;
    g.strokeStyle = INK; g.lineJoin = g.lineCap = "round";
    g.lineWidth = lw; trace(pts, s, close); g.stroke();
    g.lineWidth = lw * 0.35; trace(pts, s + 3, false); g.stroke();
  }
  const oval = (x, y, rx, ry, n = 18) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * rx, y + Math.sin((i / n) * 6.283) * ry]);

  function wave(y, amp, speed, fill, phase) {
    const pts = [];
    for (let x = -20; x <= W + 20; x += 14) pts.push([x, y + Math.sin(x * 0.045 + t * speed + phase) * amp + Math.sin(x * 0.11 - t * speed * 1.6) * amp * 0.35]);
    trace(pts.concat([[W + 20, H + 20], [-20, H + 20]]), 0, true); g.fillStyle = fill; g.fill();
    shape(pts, null, 2.2, false);
  }

  function ship(x, y, s) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.5) * 0.06);
    const P = (a, b) => [a * s, b * s];
    const puff = 12 + Math.sin(t * 2.2) * 4;
    [[-34, -112, 30], [22, -132, 36]].forEach(([mx, top, hw], n) => {
      shape([P(mx, -14), P(mx, top - 8)], null, 3.4, false);
      for (const [a, b] of [[top, top + 44], [top + 50, top + 88]]) {
        const w = a === top ? hw * 0.72 : hw;
        shape([P(mx - w, a), P(mx + w, a), P(mx + w + puff, (a + b) / 2), P(mx + w - 2, b), P(mx, b - puff * 0.5), P(mx - w + 2, b), P(mx - w + puff, (a + b) / 2)], n ? "#fbf3df" : "#f4e9cf", 2);
      }
    });
    // Jolly Roger snapping in the wind
    const f = (i) => Math.sin(t * 9 - i) * 3 * (i / 3);
    shape([P(22, -156), P(36, -155 + f(1)), P(56, -152 + f(3)), P(54, -138 + f(3)), P(36, -140 + f(1)), P(22, -138)], INK, 1.6);
    g.fillStyle = PAPER; g.beginPath(); g.arc(37 * s, (-148 + f(1)) * s, 4 * s, 0, 6.3); g.fill();
    shape([P(-78, -26), P(-60, -12), P(44, -12), P(88, -30), P(70, 8), P(46, 18), P(-58, 18), P(-74, 2)], "#7a5634", 3);
    shape([P(-70, -2), P(72, -2)], null, 1.6, false);
    for (let i = -2; i <= 2; i++) shape(oval(i * 24 * s, 7 * s, 4.5 * s, 4.5 * s, 10), INK, 1);
    g.restore();
  }

  function draw() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = "rgba(156,195,201,.45)"; trace(oval(W / 2, H * 0.36, W * 0.47, H * 0.42, 30), 3, true); g.fill();
    const sx = W * 0.82, sy = H * 0.24;
    for (let i = 0; i < 10; i++) { const a = i * 0.628 + t * 0.25; shape([[sx + Math.cos(a) * 26, sy + Math.sin(a) * 26], [sx + Math.cos(a) * 36, sy + Math.sin(a) * 36]], null, 2, false); }
    shape(oval(sx, sy, 20, 20), "#eab54a", 2.4);
    [[0.0, 0.14, 1], [0.55, 0.3, 0.75]].forEach(([at, y, k]) => {
      const x = ((at * W + t * 10 * k) % (W + 120)) - 60, c = y * H;
      shape([[x - 34 * k, c + 8], [x - 26 * k, c - 4], [x - 10 * k, c - 2], [x, c - 13 * k], [x + 16 * k, c - 4], [x + 30 * k, c - 3], [x + 36 * k, c + 8]], PAPER, 1.8);
    });
    // gulls
    [0, 1].forEach((i) => {
      const x = W + 30 - ((t * (34 + i * 12) + i * 170) % (W + 80)), y = H * (0.2 + i * 0.13) + Math.sin(t * 2 + i) * 7, flap = Math.sin(t * 7 + i * 2) * 6;
      shape([[x - 12, y + flap], [x - 5, y - 2], [x, y + 2], [x + 5, y - 2], [x + 12, y + flap]], null, 2.2, false);
    });
    wave(H * 0.7, 4, 1.4, "#a9c4c2", 1);
    const bx = W * 0.47 + Math.sin(t * 0.5) * W * 0.05, by = H * 0.74 + Math.sin(t * 2) * 5, s = Math.min(1.15, H / 210);
    ship(bx, by, s);
    // a broadside now and then
    const age = t - shot;
    if (age >= 0 && age < 1.3) {
      const x = bx + 70 * s + age * W * 0.24, y = by - 10 * s - Math.sin(age * 2.4) * 30 + age * 8;
      shape(oval(x, y, 6, 6, 10), INK, 1.4);
      if (age < 0.6) shape(oval(bx + 82 * s, by - 8 * s, 8 + age * 30, 7 + age * 22, 12), "rgba(255,250,236," + (1 - age * 1.5) + ")", 1.8);
      if (age < 0.7) { g.font = "italic 700 20px Georgia, serif"; g.textAlign = "center"; g.fillStyle = RED; g.fillText("BOOM!", bx + 40 * s, by - 118 * s - age * 14); }
    } else if (age > 5.5) shot = t;
    wave(H * 0.8, 6, 2.1, "#7fabb0", 3);
    // a fin circling, and a fish that leaps
    const fx = ((t * 30) % (W + 90)) - 45, fy = H * 0.86 + Math.sin(fx * 0.05 + t) * 3;
    shape([[fx - 14, fy], [fx + 2, fy - 20], [fx + 6, fy - 8], [fx + 14, fy]], "#5f6b70", 2.2);
    const j = (t % 3.8) / 0.9;
    if (j < 1) {
      const x = W * 0.08 + j * 56, y = H * 0.88 - Math.sin(j * Math.PI) * 54;
      g.save(); g.translate(x, y); g.rotate((j - 0.5) * 1.9);
      shape([[-13, 0], [-4, -7], [9, -4], [13, 0], [9, 4], [-4, 6]], GOLD, 2);
      shape([[-12, 0], [-21, -7], [-19, 0], [-21, 7]], GOLD, 1.8);
      g.restore();
    }
    wave(H * 0.91, 6, 2.9, TEAL, 0);
  }

  function frame(now) {
    const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
    if (cv.offsetParent !== null) {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (r.width !== W || r.height !== H) { W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
      if (!still) t += dt;
      boil = still ? 0 : Math.floor(t * 7);
      draw();
    }
    requestAnimationFrame(frame);
  }
  cv.addEventListener("pointerdown", () => { if (t - shot > 0.5) shot = t; });
  requestAnimationFrame(frame);
})();

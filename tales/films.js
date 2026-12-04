/* Silent-film vignettes between chapters. Grayscale pen and ink (the engine applies the
   film look). Each film: a scene, an intertitle, a scene, an intertitle — about 12 seconds.
   Shots draw with the same kit as the chapters; time t is in seconds within the shot. */
(function () {
  "use strict";
  let G, K, W, H;
  const set = (g, api) => { G = g; K = api.kit; W = api.w; H = api.h; };
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const lerp = (a, b, t) => a + (b - a) * t;
  const PI = Math.PI;

  // ---------- Actors and sets ----------
  function hat(x, y, s, type) {
    if (type === "tricorn") K.shape((c) => { c.moveTo(x - 19 * s, y - 7 * s); c.quadraticCurveTo(x, y - 32 * s, x + 19 * s, y - 7 * s); c.quadraticCurveTo(x, y - 14 * s, x - 19 * s, y - 7 * s); }, K.INK, 1.4);
    if (type === "captain") {
      K.shape((c) => { c.moveTo(x - 27 * s, y - 6 * s); c.quadraticCurveTo(x, y - 44 * s, x + 27 * s, y - 6 * s); c.quadraticCurveTo(x, y - 16 * s, x - 27 * s, y - 6 * s); }, K.INK, 1.6);
      K.shape((c) => c.ellipse(x + 10 * s, y - 32 * s, 6 * s, 20 * s, 0.9, 0, PI * 2), "#e6d6b2", 1.4);
    }
    if (type === "bandana") K.shape((c) => { c.moveTo(x - 13 * s, y - 5 * s); c.quadraticCurveTo(x, y - 24 * s, x + 13 * s, y - 5 * s); c.closePath(); }, "#b8402a", 1.4);
    if (type === "hood") K.shape((c) => { c.moveTo(x - 18 * s, y + 14 * s); c.quadraticCurveTo(x - 22 * s, y - 26 * s, x, y - 26 * s); c.quadraticCurveTo(x + 22 * s, y - 26 * s, x + 18 * s, y + 14 * s); c.quadraticCurveTo(x, y + 2 * s, x - 18 * s, y + 14 * s); }, "#2b2620", 2);
  }
  // A standing figure; y is the feet line. Arm angles are from straight down (+ = toward screen right).
  function person(x, y, s, o = {}) {
    s *= 1.3; // read clearly on a phone
    const b = o.bob || 0;
    const sw = o.walk == null ? 0 : Math.sin(o.walk) * 9 * s;
    const hip = y - 30 * s + b;
    G.save();
    G.translate(x, y); G.rotate(o.tilt || 0); G.translate(-x, -y);
    K.line([[x - 6 * s, hip], [x - 6 * s + sw, y]], 4.6 * s);
    K.line([[x + 6 * s, hip], [x + 6 * s - sw, y]], 4.6 * s);
    const top = y - 66 * s + b;
    K.shape((c) => { c.moveTo(x - 17 * s, hip + 4 * s); c.quadraticCurveTo(x - 20 * s, top + 4 * s, x, top); c.quadraticCurveTo(x + 20 * s, top + 4 * s, x + 17 * s, hip + 4 * s); c.closePath(); }, o.coat || "#4a3d31", 2.3);
    const sh = top + 8 * s;
    const arm = (side, a) => {
      const sx = x + side * 13 * s, hx = sx + Math.sin(a) * 26 * s, hy = sh + Math.cos(a) * 26 * s;
      K.line([[sx, sh], [hx, hy]], 4.4 * s);
      return [hx, hy];
    };
    const hl = arm(-1, o.armL ?? -0.25), hr = arm(1, o.armR ?? 0.25);
    if (o.mug) K.shape((c) => c.rect(hr[0] - 6 * s, hr[1] - 14 * s, 12 * s, 15 * s), "#c8962e", 1.5);
    if (o.lantern) {
      K.splash(hr[0], hr[1] + 8 * s, 40 * s, 36 * s, "#e0b04a", 0.55, 4);
      K.shape((c) => c.rect(hr[0] - 6 * s, hr[1], 12 * s, 16 * s), "#e0b04a", 1.5);
    }
    if (o.spyglass) K.line([[hr[0] - 4 * s, hr[1] + 2 * s], [hr[0] + 22 * s, hr[1] - 12 * s]], 5 * s);
    const hx = x, hy = top - 14 * s;
    if (o.hat !== "hood") {
      K.shape((c) => c.arc(hx, hy, 13 * s, 0, PI * 2), K.PAPER, 1.8);
      K.face(hx, hy + 1 * s, 0.7 * s, o.mood || "calm", o.blink || 0, o.look || 0);
    } else {
      hat(hx, hy, s, "hood");
      K.shape((c) => c.arc(hx, hy + 2 * s, 10 * s, 0, PI * 2), "#1d1a16", 1);
      G.fillStyle = "#efe6d0"; G.beginPath(); G.arc(hx - 4 * s, hy + 1 * s, 1.6 * s, 0, PI * 2); G.arc(hx + 4 * s, hy + 1 * s, 1.6 * s, 0, PI * 2); G.fill();
    }
    if (o.hat !== "hood") hat(hx, hy, s, o.hat);
    if (o.dazed) for (let i = 0; i < 3; i += 1) {
      const a = o.dazed * 3 + i * 2.1;
      K.text("✦", hx + Math.cos(a) * 18 * s, hy - 20 * s + Math.sin(a) * 5 * s, 12 * s, { outline: false });
    }
    G.restore();
    return { hands: [hl, hr], head: [hx, hy] };
  }
  // A ship seen from the side; y is the waterline.
  function ship(x, y, s, o = {}) {
    G.save(); G.translate(x, y); G.rotate(o.tilt || 0);
    const dark = o.dark ? "#1d1a16" : "#7a5634";
    if (o.half !== "back") {
      for (const mx of o.half === "front" ? [25] : [-35, 25]) {
        K.line([[mx * s, -16 * s], [mx * s, -122 * s]], 3);
        const full = o.sails ?? 1;
        if (full > 0) {
          const top = -114 * s, bot = top + 66 * s * full, bil = 12 * s * full * (o.wind ?? 1);
          K.shape((c) => { c.moveTo(mx * s - 30 * s, top); c.lineTo(mx * s + 30 * s, top); c.quadraticCurveTo(mx * s + 30 * s + bil, (top + bot) / 2, mx * s + 28 * s, bot); c.lineTo(mx * s - 28 * s, bot); c.quadraticCurveTo(mx * s - 30 * s + bil, (top + bot) / 2, mx * s - 30 * s, top); }, o.dark ? "#2b2620" : "#f7efdc", 2);
        }
      }
      K.shape((c) => { c.moveTo(25 * s, -122 * s); c.lineTo(25 * s + 22 * s, -116 * s + Math.sin((o.t || 0) * 9) * 3 * s); c.lineTo(25 * s, -110 * s); c.closePath(); }, K.INK, 1);
    }
    if (o.half === "back") K.line([[-35 * s, -16 * s], [-35 * s, -122 * s]], 3);
    const hull = (c) => {
      if (o.half === "front") { c.moveTo(0, -18 * s); c.lineTo(90 * s, -18 * s); c.quadraticCurveTo(80 * s, 14 * s, 50 * s, 18 * s); c.lineTo(4 * s, 18 * s); c.lineTo(-6 * s, 2 * s); c.closePath(); return; }
      if (o.half === "back") { c.moveTo(-90 * s, -18 * s); c.lineTo(0, -18 * s); c.lineTo(-8 * s, 4 * s); c.lineTo(2 * s, 18 * s); c.lineTo(-60 * s, 18 * s); c.quadraticCurveTo(-88 * s, 10 * s, -90 * s, -18 * s); c.closePath(); return; }
      c.moveTo(-90 * s, -18 * s); c.lineTo(90 * s, -18 * s); c.quadraticCurveTo(80 * s, 14 * s, 50 * s, 18 * s); c.lineTo(-60 * s, 18 * s); c.quadraticCurveTo(-88 * s, 10 * s, -90 * s, -18 * s); c.closePath();
    };
    K.shape(hull, dark, 2.5);
    if (!o.dark) for (let i = -2; i <= 2; i += 1) if (!(o.half === "front" && i < 0) && !(o.half === "back" && i > 0)) K.shape((c) => c.arc(i * 28 * s, -4 * s, 4 * s, 0, PI * 2), K.INK, 1);
    G.restore();
  }
  function sea(y, t, rows = 5, gap = 22) {
    for (let r = 0; r < rows; r += 1) {
      const yy = y + r * gap, pts = [];
      for (let x = -20; x <= W + 20; x += 22) pts.push([x, yy + Math.sin(x * 0.04 + t * 2.4 + r) * 4]);
      K.line(pts, r === 0 ? 2.6 : 1.3, r === 0 ? K.INK : "rgba(29,26,22,.6)");
    }
  }
  function rain(t, n = 50, alpha = 0.35) {
    G.strokeStyle = `rgba(29,26,22,${alpha})`; G.lineWidth = 1.3; G.beginPath();
    for (let i = 0; i < n; i += 1) {
      const x = ((i * 73.3 + t * 90) % (W + 60)) - 30, y = ((i * 131.7 + t * 520) % (H + 40)) - 20;
      G.moveTo(x, y); G.lineTo(x - 5, y + 14);
    }
    G.stroke();
  }
  function tavernInside(t) {
    K.paper("#e7d9b9");
    K.splash(W * 0.2, H * 0.22, 80, 70, "#e0b04a", 0.4, 3);
    for (let y = H * 0.1; y < H * 0.5; y += 34) K.line([[0, y], [W, y + 2]], 1, "rgba(29,26,22,.45)");
    K.shape((c) => c.rect(-6, H * 0.5, W + 12, H * 0.07), "#7a5634", 2.5);
    K.shape((c) => c.rect(-6, H * 0.57, W + 12, H * 0.5), "#d6bd93", 2, K.INK, { flat: true });
    for (let i = -3; i <= 3; i += 1) K.line([[W / 2 + i * W * 0.1, H * 0.57], [W / 2 + i * W * 0.4, H + 4]], 1, "rgba(29,26,22,.5)");
  }
  function bang(text, x, y, size = 34) { K.text(text, x, y, size, { italic: true }); }

  // ---------- Prologue: before Chapter 1 ----------
  Tales.film("before-1", [
    { dur: 3.8, draw(g, t, api) {
      set(g, api);
      K.paper("#d8cbb0");
      K.splash(W * 0.5, H * 0.18, W * 0.75, H * 0.22, "#3c4448", 0.85, 31);
      K.shape((c) => c.arc(W * 0.78, H * 0.12, 20, 0, PI * 2), K.PAPER, 2);
      ship(W * 0.78, H * 0.6, 0.55, { dark: true, sails: 0.25, t });
      K.shape((c) => c.rect(-6, H * 0.6, W + 12, H * 0.08), "#3a4a4c", 2);
      sea(H * 0.62, t, 3, 14);
      // The tavern.
      K.shape((c) => c.rect(W * 0.02, H * 0.34, W * 0.5, H * 0.33), "#9a8a70", 2.6);
      K.shape((c) => { c.moveTo(-10, H * 0.35); c.lineTo(W * 0.27, H * 0.24); c.lineTo(W * 0.56, H * 0.35); c.closePath(); }, "#2b2620", 2.6);
      K.splash(W * 0.15, H * 0.46, 40, 34, "#e0b04a", 0.7, 9);
      K.shape((c) => c.rect(W * 0.09, H * 0.42, W * 0.12, H * 0.08), null, 2.4);
      K.shape((c) => c.rect(W * 0.32, H * 0.5, W * 0.12, H * 0.17), "#2b2620", 2.4);
      G.save(); G.translate(W * 0.42, H * 0.38); G.rotate(Math.sin(t * 2) * 0.08);
      K.line([[0, 0], [0, 14]], 1.5);
      K.shape((c) => c.rect(-34, 14, 68, 20), "#e6d6b2", 2, K.INK, { flat: true });
      K.text("RUSTY ANCHOR", 0, 24, 9, { outline: false });
      G.restore();
      K.shape((c) => c.rect(-6, H * 0.67, W + 12, H * 0.4), "#b9a888", 2);
      const k = ease(t / 3.2);
      person(lerp(W + 30, W * 0.62, k), H * 0.8, 1.05, { coat: "#2f6f8f", hat: "tricorn", walk: k < 1 ? t * 9 : null, look: -1, mood: "calm" });
      rain(t, 40, 0.3);
    } },
    { dur: 2.8, card: "Port Royal, 1718.\nYou only wanted one quiet pint." },
    { dur: 4.2, draw(g, t, api) {
      set(g, api);
      tavernInside(t);
      const up = t > 2.5 ? ease((t - 2.5) / 0.5) * 14 : 0;
      person(W * 0.16, H * 0.56 - up, 0.9, { hat: "bandana", mood: t > 2.5 ? "angry" : "grin", armR: t > 2.6 ? -2.2 : 0.4 });
      person(W * 0.88, H * 0.56 - up, 0.9, { hat: "bandana", mood: t > 2.5 ? "angry" : "calm", armL: t > 2.6 ? 2.2 : -0.4 });
      const bump = t > 1.3 && t < 1.6;
      const capMood = t < 1.35 ? "grin" : t < 2.3 ? "shock" : "angry";
      const cap = person(W * 0.64, H * 0.8 + (bump ? 3 : 0), 1.3, { coat: "#b8402a", hat: "captain", mood: capMood, armR: t < 1.35 ? -2.4 : -0.3, mug: t < 1.35, look: -1 });
      const hk = ease(t / 1.3);
      person(lerp(-40, W * 0.38, hk) + (bump ? -4 : 0), H * 0.82, 1.05, { coat: "#2f6f8f", hat: "tricorn", walk: hk < 1 ? t * 9 : null, look: t > 1.3 ? 1 : 0, mood: t > 1.5 ? "shock" : "calm" });
      // The rum goes up, the rum comes down.
      if (t >= 1.35) {
        const ft = Math.min(1, (t - 1.35) / 0.8);
        const mx = lerp(cap.hands[1][0], cap.head[0] - 6, ft), my = lerp(cap.hands[1][1], cap.head[1] - 60, Math.sin(ft * PI * 0.5)) + (ft > 0.6 ? (ft - 0.6) * 140 : 0);
        if (ft < 1) { G.save(); G.translate(mx, my); G.rotate(ft * 9); K.shape((c) => c.rect(-8, -10, 16, 20), "#c8962e", 1.5); G.restore(); }
        if (t > 1.9) {
          const sp = Math.min(1, (t - 1.9) / 0.4);
          K.splash(cap.head[0], cap.head[1] - 2, 26 * sp, 22 * sp, "#9c7a3a", 0.75, 6);
          for (let i = 0; i < 5; i += 1) K.line([[cap.head[0] - 16 + i * 8, cap.head[1] + 4], [cap.head[0] - 16 + i * 8, cap.head[1] + 4 + sp * (14 + i * 5)]], 2, "#5e4a28");
        }
      }
      if (t > 2.3) bang("!", W * 0.64, H * 0.22, 54);
    } },
    { dur: 3.0, card: "You spilled Captain Blackwater's rum.\nHer crew took it personally." },
  ]);

  // ---------- Before Chapter 2: hired by the wrong captain ----------
  Tales.film("before-2", [
    { dur: 3.8, draw(g, t, api) {
      set(g, api);
      tavernInside(t);
      for (let i = 0; i < 9; i += 1) K.shape((c) => { const x = W * (0.1 + i * 0.1), y = H * (0.66 + (i % 3) * 0.06); c.moveTo(x, y); c.lineTo(x + 10, y - 6); c.lineTo(x + 14, y + 4); c.closePath(); }, "#c8962e", 1.2);
      person(W * 0.14, H * 0.6, 0.85, { hat: "bandana", mood: "shock", dazed: t, tilt: -0.15 });
      person(W * 0.9, H * 0.6, 0.85, { hat: "bandana", mood: "shock", dazed: t + 1, tilt: 0.2 });
      const reach = ease((t - 0.6) / 0.8);
      person(W * 0.62, H * 0.82, 1.3, { coat: "#b8402a", hat: "captain", mood: "grin", armL: lerp(-0.2, -1.55, reach), look: -1, bob: Math.sin(t * 10) * (t > 1.6 ? 2 : 0) });
      person(W * 0.36, H * 0.83, 1.05, { coat: "#2f6f8f", hat: "tricorn", mood: t > 1.6 ? "grin" : "shock", look: 1, bob: t > 1.4 && t < 1.6 ? 3 : 0 });
      if (t > 1.6) bang("HAR HAR!", W * 0.66, H * 0.3, 26);
    } },
    { dur: 2.8, card: "Blackwater liked your footwork.\nShe liked it enough to keep you." },
    { dur: 3.8, draw(g, t, api) {
      set(g, api);
      K.paper("#ddd0b4");
      K.splash(W * 0.3, H * 0.47, 46, 32, "#e0b04a", 0.85, 12);
      K.shape((c) => c.rect(-6, H * 0.48, W + 12, H * 0.1), "#4f6466", 2);
      sea(H * 0.5, t, 3, 14);
      ship(W * 0.7, H * 0.55, 0.95, { sails: 0.15, t });
      K.shape((c) => c.rect(-6, H * 0.6, W * 0.42, H * 0.06), "#7a5634", 2.4);
      for (let x = 10; x < W * 0.4; x += 36) K.line([[x, H * 0.66], [x, H * 0.76]], 4);
      K.line([[W * 0.34, H * 0.6], [W * 0.56, H * 0.52]], 6);
      const k = ease(t / 3.4);
      const px = lerp(W * 0.18, W * 0.5, k), py = lerp(H * 0.6, H * 0.53, Math.max(0, (k - 0.5) * 2));
      person(px + 26, py, 0.8, { hat: "bandana", mood: "grin", walk: t * 8, armL: -1.4 });
      person(px - 12, py + 2, 0.8, { coat: "#2f6f8f", hat: "tricorn", mood: "shock", tilt: -0.35, armR: 1.4, look: 1 });
      const pf = Math.min(1, t / 3.6);
      G.save(); G.translate(lerp(W * 0.2, W * 0.12, pf), lerp(H * 0.5, H * 0.74, pf)); G.rotate(t * 3);
      K.shape((c) => c.rect(-12, -15, 24, 30), K.PAPER, 1.4);
      K.line([[-7, -8], [7, -8]], 1); K.line([[-7, -2], [7, -2]], 1); K.line([[-7, 4], [3, 4]], 1);
      G.restore();
    } },
    { dur: 2.8, card: "By sunrise you were crew.\nThe sails wouldn't raise themselves." },
  ]);

  // ---------- Before Chapter 3: something is following them ----------
  Tales.film("before-3", [
    { dur: 3.8, draw(g, t, api) {
      set(g, api);
      K.paper("#dfd3b7");
      const storm = ease(t / 3.6);
      K.splash(W * 0.85, H * 0.15, W * (0.3 + storm * 0.5), H * (0.1 + storm * 0.15), "#2b3034", 0.9, 17);
      K.shape((c) => c.rect(-6, H * 0.52, W + 12, H * 0.5), "#5a6e70", 2);
      sea(H * 0.54, t, 6, 30);
      ship(W * 0.86, H * 0.5, 0.28, { dark: true, sails: 1, t });
      const bob = Math.sin(t * 2.2) * 6;
      ship(W * 0.36, H * 0.62 + bob, 0.95, { sails: 1, wind: 1.4, t, tilt: Math.sin(t * 2.2) * 0.04 });
      person(W * 0.62, H * 0.6 + bob, 0.55, { coat: "#b8402a", hat: "captain", spyglass: true, armR: -1.9, mood: "angry", look: 1 });
      if (t > 2.2) bang("?", W * 0.86, H * 0.36, 30);
    } },
    { dur: 2.8, card: "They were running from something.\nNobody said what." },
    { dur: 4.2, draw(g, t, api) {
      set(g, api);
      K.paper("#c9bda2");
      K.splash(W * 0.5, H * 0.2, W * 0.8, H * 0.25, "#2b3034", 0.9, 23);
      K.shape((c) => c.rect(-6, H * 0.66, W + 12, H * 0.4), "#7a5634", 2.4);
      for (let y = H * 0.7; y < H; y += 26) K.line([[0, y], [W, y + 2]], 1.2, "rgba(29,26,22,.6)");
      // The wheel.
      const wx = W * 0.2, wy = H * 0.56;
      K.shape((c) => c.rect(wx - 6, wy, 12, H * 0.66 - wy), "#7a5634", 2);
      G.save(); G.translate(wx, wy); G.rotate(Math.sin(t * 3) * 0.4);
      K.shape((c) => c.arc(0, 0, 34, 0, PI * 2), null, 3.2);
      for (let i = 0; i < 8; i += 1) { const a = i * PI / 4; K.line([[Math.cos(a) * 8, Math.sin(a) * 8], [Math.cos(a) * 46, Math.sin(a) * 46]], 2.4); }
      G.restore();
      const hit = t > 1.4;
      person(W * 0.24, H * 0.84, 1, { hat: "bandana", mood: hit ? "shock" : "angry", tilt: hit ? Math.min(1.3, (t - 1.4) * 2.5) : 0, dazed: hit ? t : 0, armL: -1.6 });
      // The boom swings across and catches him.
      const ba = lerp(0.9, -0.15, ease((t - 0.6) / 0.8));
      G.save(); G.translate(W * 0.95, H * 0.36); G.rotate(ba);
      K.shape((c) => c.rect(-W * 0.8, -6, W * 0.8, 12), "#7a5634", 2.4);
      G.restore();
      if (t > 1.4 && t < 1.9) bang("BONK!", W * 0.28, H * 0.33, 34);
      const pointing = t > 2.2;
      person(W * 0.78, H * 0.86, 1.25, { coat: "#b8402a", hat: "captain", mood: "angry", armL: pointing ? -1.7 : -0.2, look: -1 });
      person(W * 0.52, H * 0.88, 1.05, { coat: "#2f6f8f", hat: "tricorn", mood: pointing ? "shock" : "calm", armR: pointing ? -1.2 : 0.2, look: 1 });
      if (t > 2.7) bang("Me?", W * 0.48, H * 0.52, 26);
      if (t > 3.2 && t < 3.45) { G.fillStyle = "rgba(255,252,235,.7)"; G.fillRect(-20, -20, W + 40, H + 40); }
      rain(t, 60, 0.38);
    } },
    { dur: 3.0, card: "The helmsman went down.\nThe captain pointed at the new hand.\n“You. Steer.”" },
  ]);

  // ---------- Before Chapter 4: the wreck ----------
  Tales.film("before-4", [
    { dur: 4.0, draw(g, t, api) {
      set(g, api);
      K.paper("#c2b69b");
      K.splash(W * 0.5, H * 0.16, W * 0.9, H * 0.22, "#22272a", 0.92, 29);
      if (t > 1.3 && t < 1.5) { G.fillStyle = "rgba(255,252,235,.75)"; G.fillRect(-20, -20, W + 40, H + 40); }
      K.shape((c) => c.rect(-6, H * 0.6, W + 12, H * 0.5), "#4f6466", 2);
      const rx = W * 0.66;
      K.shape((c) => { c.moveTo(rx - 50, H * 0.62); c.lineTo(rx - 18, H * 0.5); c.lineTo(rx + 12, H * 0.53); c.lineTo(rx + 46, H * 0.62); c.closePath(); }, "#3c332b", 2.6);
      const hitT = 1.4;
      if (t < hitT) {
        ship(lerp(-W * 0.2, rx - 70, ease(t / hitT)), H * 0.62, 0.95, { sails: 1, t, tilt: Math.sin(t * 4) * 0.05 });
      } else {
        const k = ease((t - hitT) / 1.6);
        ship(rx - 70 - k * 30, H * 0.62 + k * 30, 0.95, { half: "back", tilt: k * 0.5, t });
        ship(rx - 70 + k * 40, H * 0.62 + k * 24, 0.95, { half: "front", tilt: -k * 0.6, t });
        if (t < hitT + 0.4) bang("CRACK!", W * 0.5, H * 0.3, 40);
        // Crew go over the side.
        for (let i = 0; i < 5; i += 1) {
          const jt = t - hitT - 0.2 - i * 0.22;
          if (jt < 0) continue;
          const sx = rx - 100 + i * 26, x = sx + jt * (i % 2 ? 40 : -40), y = H * 0.5 - 90 * jt + 260 * jt * jt;
          if (y < H * 0.62) K.shape((c) => c.arc(x, y, 7, 0, PI * 2), K.PAPER, 1.6);
          else K.splash(x, H * 0.62, 18, 7, "#efe6d0", 0.8, i + 1);
        }
      }
      sea(H * 0.62, t, 5, 26);
      rain(t, 70, 0.4);
    } },
    { dur: 2.6, card: "Everyone went into the sea together." },
    { dur: 3.8, draw(g, t, api) {
      set(g, api);
      K.paper("#9e9584");
      K.splash(W * 0.5, H * 0.18, W * 0.9, H * 0.3, "#1f2426", 0.95, 37);
      K.shape((c) => { c.moveTo(W * 0.7, H * 0.44); c.quadraticCurveTo(W * 0.85, H * 0.4, W + 20, H * 0.42); c.lineTo(W + 20, H * 0.46); c.lineTo(W * 0.7, H * 0.46); c.closePath(); }, "#2b2620", 2);
      const glow = 0.6 + Math.sin(t * 6) * 0.08;
      K.splash(W * 0.86, H * 0.42, 16, 14, "#e0b04a", glow, 5);
      K.shape((c) => c.rect(-6, H * 0.46, W + 12, H * 0.6), "#3c4f51", 2);
      sea(H * 0.47, t, 8, 34);
      // Heads bobbing, each swimming its own way. Yours turns toward the light.
      const heads = [[0.15, 0.58, -1], [0.3, 0.7, -1], [0.62, 0.6, 1], [0.78, 0.74, 0], [0.48, 0.82, -1]];
      heads.forEach(([hx, hy, dir], i) => {
        const x = W * hx + dir * t * 10, y = H * hy + Math.sin(t * 3 + i) * 4;
        K.shape((c) => c.arc(x, y, 15, 0, PI * 2), K.PAPER, 1.6);
        K.face(x, y + 1, 0.55, i % 2 ? "shock" : "puff", 0, dir);
        K.line([[x - 20, y + 11], [x - 6, y + 13], [x + 6, y + 11], [x + 20, y + 13]], 1.4);
      });
      const yx = W * 0.42, yy = H * 0.66 + Math.sin(t * 3) * 4;
      K.shape((c) => c.arc(yx, yy, 19, 0, PI * 2), K.PAPER, 2);
      hat(yx, yy, 1.45, "bandana");
      K.face(yx, yy + 2, 0.85, t > 1.8 ? "shock" : "calm", 0, t > 1.6 ? 1 : -1);
      if (t > 2.1) bang("!", yx + 18, yy - 34, 28);
    } },
    { dur: 2.6, card: "Only one of them saw the light." },
  ]);

  // ---------- End of Act I ----------
  Tales.film("act-1-end", [
    { dur: 4.6, draw(g, t, api) {
      set(g, api);
      K.paper("#a79e8b");
      K.splash(W * 0.5, H * 0.14, W * 0.9, H * 0.22, "#22272a", 0.9, 41);
      K.shape((c) => c.arc(W * 0.2, H * 0.1, 16, 0, PI * 2), K.PAPER, 1.6);
      K.shape((c) => c.rect(-6, H * 0.5, W + 12, H * 0.14), "#3c4f51", 2);
      sea(H * 0.52, t, 3, 16);
      K.shape((c) => { c.moveTo(-10, H * 0.66); c.quadraticCurveTo(W * 0.5, H * 0.6, W + 10, H * 0.63); c.lineTo(W + 10, H + 10); c.lineTo(-10, H + 10); c.closePath(); }, "#c9b48c", 2.2);
      const wash = (Math.sin(t * 1.8) + 1) / 2;
      K.line([[-10, H * (0.64 + wash * 0.02)], [W * 0.5, H * (0.62 + wash * 0.02)], [W + 10, H * (0.63 + wash * 0.02)]], 2, K.INK);
      // You crawl out of the surf and collapse.
      const ck = ease(t / 2.2);
      const cx = lerp(W * 0.02, W * 0.36, ck), cy = H * 0.76;
      G.save(); G.translate(cx, cy); G.scale(1.35, 1.35); G.translate(-cx, -cy);
      K.shape((c) => c.ellipse(cx, cy, 34, 12, 0.05, 0, PI * 2), "#2f6f8f", 2.2);
      const reachA = Math.sin(t * 6) * 10 * (ck < 1 ? 1 : 0);
      K.line([[cx + 24, cy - 4], [cx + 46 + reachA, cy + 6]], 4.4);
      K.line([[cx - 30, cy + 2], [cx - 54, cy + 8 - reachA * 0.4]], 4.4);
      K.shape((c) => c.arc(cx + 38, cy - 12, 12, 0, PI * 2), K.PAPER, 1.8);
      hat(cx + 38, cy - 12, 0.95, "bandana");
      K.face(cx + 39, cy - 11, 0.55, t > 3.4 ? "shock" : "puff", 0, 1);
      G.restore();
      // Someone comes with a lantern.
      const lk = ease((t - 1.6) / 1.8);
      if (t > 1.2) person(lerp(W + 50, W * 0.78, lk), H * 0.78, 1.35, { coat: "#2b2620", hat: "hood", lantern: true, armR: -0.9, walk: lk < 1 ? t * 6 : null });
    } },
    { dur: 3.0, card: "The lantern belonged to someone who had been waiting a very long time." },
    { dur: 2.8, card: "End of Act I\n\nAct II: The Island" },
  ]);
})();

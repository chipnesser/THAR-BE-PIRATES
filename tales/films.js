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
    if (type === "wild") {
      // Twenty years of hair and beard.
      K.shape((c) => { c.moveTo(x - 15 * s, y - 2 * s); for (let i = 0; i <= 8; i += 1) { const a = PI + (i / 8) * PI; c.lineTo(x + Math.cos(a) * (15 + (i % 2) * 7) * s, y - 4 * s + Math.sin(a) * (14 + (i % 2) * 7) * s); } c.closePath(); }, "#6b6356", 1.4);
      K.shape((c) => { c.moveTo(x - 12 * s, y + 4 * s); c.quadraticCurveTo(x - 14 * s, y + 26 * s, x, y + 32 * s); c.quadraticCurveTo(x + 14 * s, y + 26 * s, x + 12 * s, y + 4 * s); c.quadraticCurveTo(x, y + 14 * s, x - 12 * s, y + 4 * s); }, "#8a8274", 1.4);
    }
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
    if (o.patch) { K.line([[hx - 12 * s, hy - 9 * s], [hx + 12 * s, hy - 1 * s]], 1.6 * s); K.shape((c) => c.ellipse(hx + 4 * s, hy - 3 * s, 4.5 * s, 3.5 * s, 0.3, 0, PI * 2), K.INK, 0.6); }
    if (o.sword) { const [sx, sy] = o.sword === "left" ? hl : hr; K.line([[sx, sy], [sx + (o.sword === "left" ? -1 : 1) * 8 * s, sy - 46 * s]], 3 * s, "#c9c3b4", true); }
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
  function parrot(x, y, s, flap = 0) {
    K.shape((c) => { c.moveTo(x - 2 * s, y + 14 * s); c.lineTo(x + 2 * s, y + 30 * s); c.lineTo(x + 6 * s, y + 14 * s); c.closePath(); }, "#2f6f8f", 1.2);
    K.shape((c) => c.ellipse(x, y + 4 * s, 9 * s, 13 * s, 0.15, 0, PI * 2), "#b8402a", 1.6);
    G.save(); G.translate(x + 6 * s, y); G.rotate(-flap);
    K.shape((c) => c.ellipse(3 * s, 6 * s, 5 * s, 11 * s, 0.3, 0, PI * 2), "#1f6f6b", 1.2);
    G.restore();
    K.shape((c) => c.arc(x - 1 * s, y - 9 * s, 7 * s, 0, PI * 2), "#b8402a", 1.6);
    K.shape((c) => { c.moveTo(x - 8 * s, y - 10 * s); c.quadraticCurveTo(x - 15 * s, y - 7 * s, x - 11 * s, y - 2 * s); c.closePath(); }, "#e0b04a", 1.2);
    G.fillStyle = K.INK; G.beginPath(); G.arc(x - 3 * s, y - 11 * s, 1.4 * s, 0, PI * 2); G.fill();
  }
  function pearl(x, y, r, glow = 1) {
    K.splash(x, y, r * 3, r * 3, "#e0b04a", 0.4 * glow, 3);
    K.shape((c) => c.arc(x, y, r, 0, PI * 2), "#1d1a16", 1.6, K.PAPER);
    G.fillStyle = "rgba(241,230,204,.85)"; G.beginPath(); G.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, PI * 2); G.fill();
  }
  function beach(t, sky = "#3c4448", sand = "#c9b48c") {
    K.paper("#b8ad96");
    K.splash(W * 0.5, H * 0.14, W * 0.9, H * 0.2, sky, 0.85, 43);
    K.shape((c) => c.rect(-6, H * 0.44, W + 12, H * 0.12), "#3c4f51", 2);
    sea(H * 0.46, t, 3, 16);
    K.shape((c) => { c.moveTo(-10, H * 0.56); c.quadraticCurveTo(W * 0.5, H * 0.52, W + 10, H * 0.55); c.lineTo(W + 10, H + 10); c.lineTo(-10, H + 10); c.closePath(); }, sand, 2.2);
  }
  function jungle(t) {
    K.paper("#cfc6ae");
    K.splash(W * 0.2, H * 0.2, W * 0.45, H * 0.22, "#7aa35a", 0.6, 7);
    K.splash(W * 0.85, H * 0.28, W * 0.4, H * 0.25, "#7aa35a", 0.55, 11);
    for (const [vx, len] of [[0.12, 0.34], [0.4, 0.2], [0.7, 0.3], [0.93, 0.42]]) {
      const pts = []; for (let k = 0; k <= 8; k += 1) pts.push([vx * W + Math.sin(k + t + vx * 9) * 5, k * len * H / 8]);
      K.line(pts, 2, "#3d5a2f");
    }
    K.shape((c) => c.rect(-6, H * 0.7, W + 12, H * 0.4), "#8a7a5c", 2.2);
  }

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

  // ================= ACT II: THE ISLAND =================
  // Before Chapter 5: the stranger is a castaway.
  Tales.film("before-5", [
    { dur: 4.4, draw(g, t, api) {
      set(g, api);
      beach(t, "#6b7275", "#cdb994");
      K.splash(W * 0.8, H * 0.4, 40, 26, "#e0b04a", 0.7, 2);
      person(W * 0.34, H * 0.84, 1.05, { coat: "#2f6f8f", hat: "bandana", mood: t > 1.3 ? "shock" : "puff", tilt: -0.08, look: 1 });
      const off = t > 1.2;
      const fen = person(W * 0.7, H * 0.84, 1.25, { coat: "#8a7a5c", hat: off ? "wild" : "hood", lantern: true, armR: -0.6, mood: t > 1.6 ? "grin" : "calm", look: -1 });
      if (t > 1.6 && t < 3.2) bang("HA HA!", W * 0.72, H * 0.3, 28);
      const pk = Math.min(1, Math.max(0, (t - 2.2) / 1.2));
      const px = lerp(W + 40, fen.head[0] + 24, ease(pk)), py = lerp(H * 0.2, fen.head[1] + 24, ease(pk)) - Math.sin(pk * PI) * 40;
      parrot(px, py, 1.4, pk < 1 ? Math.sin(t * 20) : 0);
    } },
    { dur: 3.0, card: "His name was Fenwick. Twenty years on this rock.\nHe was very glad to have company." },
    { dur: 3.6, draw(g, t, api) {
      set(g, api);
      beach(t, "#8f969a", "#d6c39d");
      K.shape((c) => c.ellipse(W * 0.78, H * 0.78, W * 0.22, H * 0.06, 0, 0, PI * 2), "#1f6f6b", 2.4);
      for (let i = 0; i < 4; i += 1) K.shape((c) => c.ellipse(W * (0.68 + i * 0.06), H * (0.76 + (i % 2) * 0.03), 12, 7, 0.2, 0, PI * 2), "#9a917e", 1.6);
      const fen = person(W * 0.3, H * 0.86, 1.25, { coat: "#8a7a5c", hat: "wild", mood: "grin", armR: lerp(0.2, -1.4, ease(t / 1.2)), look: 1 });
      parrot(fen.head[0] - 26, fen.head[1] + 24, 1.4);
      const kh = fen.hands[1];
      K.line([[kh[0], kh[1]], [kh[0] + 22, kh[1] - 10]], 4, "#c9c3b4", true);
      if (t > 1.4) bang("“Hungry?”", W * 0.36, H * 0.34, 26);
      if (t > 2.4) bang("grrrowl", W * 0.68, H * 0.5, 20);
    } },
    { dur: 2.4, card: "Mostly, he was hungry." },
  ]);

  // Before Chapter 6: Fenwick knows that pearl.
  Tales.film("before-6", [
    { dur: 4.0, draw(g, t, api) {
      set(g, api);
      beach(t, "#8f969a", "#d6c39d");
      const scared = t > 1.6;
      const fen = person(W * 0.42, H * 0.88, 1.5, { coat: "#8a7a5c", hat: "wild", mood: scared ? "shock" : "grin", armR: 2.3, look: 1 });
      const ph = fen.hands[1];
      pearl(ph[0] + 12, ph[1] - 10, 14, 1.3 + Math.sin(t * 8) * 0.3);
      parrot(fen.head[0] - 38, fen.head[1] + 34, 1.6, scared ? Math.sin(t * 25) : 0);
      if (scared) bang("SQUAWK!", W * 0.22, H * 0.34, 24);
    } },
    { dur: 2.8, card: "Fenwick knew that pearl.\nHe went very quiet." },
    { dur: 3.6, draw(g, t, api) {
      set(g, api);
      jungle(t);
      K.shape((c) => { c.moveTo(W * 0.5, H * 0.7); c.quadraticCurveTo(W * 0.7, H * 0.3, W * 0.95, H * 0.2); c.lineTo(W + 10, H * 0.2); c.lineTo(W + 10, H * 0.7); c.closePath(); }, "#7a7266", 2.4);
      K.shape((c) => c.ellipse(W * 0.82, H * 0.42, 22, 30, 0, 0, PI * 2), "#1d1a16", 2);
      person(W * 0.28, H * 0.9, 1.3, { coat: "#8a7a5c", hat: "wild", mood: "angry", armR: -1.9, look: 1 });
      const hop = Math.abs(Math.sin(t * 4)) * 14;
      parrot(W * 0.52, H * 0.66 - hop, 1.6, Math.sin(t * 18));
      if (t > 1.2) bang("“Follow the Admiral.”", W * 0.5, H * 0.16, 22);
    } },
    { dur: 2.6, card: "“And whatever you do,\ndon't lose that pearl.”" },
  ]);

  // Before Chapter 7: the cave.
  Tales.film("before-7", [
    { dur: 4.4, draw(g, t, api) {
      set(g, api);
      jungle(t);
      K.shape((c) => { c.moveTo(W * 0.56, H * 0.72); c.quadraticCurveTo(W * 0.6, H * 0.2, W * 0.86, H * 0.24); c.quadraticCurveTo(W + 20, H * 0.3, W + 20, H * 0.72); c.closePath(); }, "#7a7266", 2.6);
      K.shape((c) => { c.moveTo(W * 0.64, H * 0.72); c.quadraticCurveTo(W * 0.68, H * 0.36, W * 0.84, H * 0.36); c.quadraticCurveTo(W * 0.98, H * 0.38, W * 0.98, H * 0.72); c.closePath(); }, "#0d0c0a", 2);
      for (let i = 0; i < 5; i += 1) K.shape((c) => { const x = W * (0.68 + i * 0.06); c.moveTo(x - 8, H * 0.38); c.lineTo(x, H * 0.45 + (i % 2) * 14); c.lineTo(x + 8, H * 0.38); c.closePath(); }, "#7a7266", 1.4);
      const k = ease(t / 2.2);
      person(lerp(-30, W * 0.5, k), H * 0.9, 1.05, { coat: "#2f6f8f", hat: "bandana", walk: k < 1 ? t * 9 : null, mood: t > 2.6 ? "shock" : "calm", look: 1, lantern: t > 3, armR: t > 3 ? -0.5 : 0.25 });
      const stop = t > 1.8;
      person(lerp(-90, W * 0.22, ease(t / 1.8)), H * 0.9, 1.2, { coat: "#8a7a5c", hat: "wild", walk: !stop ? t * 9 : null, mood: stop ? "shock" : "calm", armR: t > 2.4 && t < 3 ? -1.2 : 0.2, look: 1 });
      parrot(W * 0.3, H * 0.34 + Math.sin(t * 5) * 6, 1.5, Math.sin(t * 20));
      if (stop && t < 3.6) bang("“Not one step further.”", W * 0.36, H * 0.22, 20);
    } },
    { dur: 2.8, card: "The Admiral's way ended at a cave.\nFenwick would not go in." },
    { dur: 2.4, card: "He had marked the path in chalk.\nYears ago." },
  ]);

  // Before Chapter 8: an ambush at the cave mouth.
  Tales.film("before-8", [
    { dur: 4.4, draw(g, t, api) {
      set(g, api);
      K.paper("#a79e8b");
      K.splash(W * 0.5, H * 0.14, W * 0.9, H * 0.22, "#22272a", 0.9, 47);
      K.shape((c) => c.arc(W * 0.78, H * 0.1, 15, 0, PI * 2), K.PAPER, 1.6);
      K.shape((c) => { c.moveTo(-20, H * 0.75); c.quadraticCurveTo(-10, H * 0.25, W * 0.28, H * 0.28); c.quadraticCurveTo(W * 0.5, H * 0.32, W * 0.52, H * 0.75); c.closePath(); }, "#6b6356", 2.6);
      K.shape((c) => { c.moveTo(W * 0.02, H * 0.75); c.quadraticCurveTo(W * 0.04, H * 0.42, W * 0.24, H * 0.42); c.quadraticCurveTo(W * 0.42, H * 0.44, W * 0.42, H * 0.75); c.closePath(); }, "#0d0c0a", 2);
      K.shape((c) => c.rect(-6, H * 0.75, W + 12, H * 0.3), "#9a8d72", 2);
      const k = ease(t / 1.4);
      person(lerp(W * 0.12, W * 0.32, k), H * 0.9, 1.0, { coat: "#2f6f8f", hat: "bandana", lantern: true, armR: -0.4, mood: t > 1.6 ? "shock" : "calm", look: 1, walk: k < 1 ? t * 8 : null });
      const step = ease((t - 1.8) / 0.8);
      person(W * 0.64, H * 0.88, 0.95, { hat: "bandana", mood: "angry", sword: "right", armR: -2.4, look: -1 });
      person(W * 0.92, H * 0.88, 0.95, { hat: "bandana", mood: "angry", sword: "right", armR: -2.4, look: -1 });
      person(lerp(W * 0.82, W * 0.74, step), H * 0.93, 1.3, { coat: "#4a3d31", hat: "tricorn", patch: true, mood: t > 2.2 ? "grin" : "angry", sword: "left", armL: lerp(-0.3, 1.8, step), look: -1 });
      if (t > 2.6) bang("“The pearl.”", W * 0.72, H * 0.4, 26);
    } },
    { dur: 2.8, card: "Blackwater's crew had washed up too.\nThey'd heard about the pearl." },
    { dur: 2.6, card: "First mate Silas Crane wanted it.\nBadly." },
  ]);

  // End of Act II: a voice from the water.
  Tales.film("act-2-end", [
    { dur: 4.2, draw(g, t, api) {
      set(g, api);
      beach(t, "#22272a", "#bfae8a");
      const boil = Math.max(0, (t - 2.2) / 1.6);
      if (boil > 0) {
        K.splash(W * 0.5, H * 0.5, W * 0.5 * boil, H * 0.05 * boil, "#efe6d0", 0.5 * boil, 13);
        for (let i = 0; i < 8; i += 1) K.shape((c) => c.arc(W * (0.3 + i * 0.06) + Math.sin(t * 7 + i) * 6, H * 0.49 - ((t * 60 + i * 13) % 20), 3 + (i % 3), 0, PI * 2), null, 1.4, K.PAPER);
      }
      const fk = Math.min(1, t / 1.2);
      const sx = lerp(W * 0.7, W * 0.9, fk), sy = lerp(H * 0.62, H * 0.8, fk) - Math.sin(fk * PI) * H * 0.3;
      G.save(); G.translate(sx, sy); G.rotate(fk < 1 ? t * 14 : 2.6);
      K.line([[0, -40], [0, 30]], 4, "#c9c3b4", true); K.line([[-10, 22], [10, 22]], 4);
      G.restore();
      person(W * 0.66, H * 0.92, 1.25, { coat: "#4a3d31", hat: "tricorn", patch: true, mood: "shock", tilt: Math.min(0.5, t * 0.6), armL: -2, armR: 2, look: 1 });
      person(W * 0.32, H * 0.92, 1.1, { coat: "#2f6f8f", hat: "bandana", mood: t > 2.4 ? "shock" : "grin", sword: "right", armR: -1.7, look: t > 2.4 ? 0 : 1 });
      if (t < 1) bang("CLANG!", W * 0.6, H * 0.36, 34);
    } },
    { dur: 3.0, card: "From the water, a voice:\n“Give back what you took.”" },
    { dur: 3.4, draw(g, t, api) {
      set(g, api);
      beach(t, "#1a1d1f", "#a89878");
      const rise = ease(t / 2.4);
      const wx = W * 0.5, wy = H * 0.5 - rise * H * 0.22;
      K.splash(wx, wy, 90, 140, "#efe6d0", 0.25, 31);
      for (let i = 0; i < 7; i += 1) { const a = -0.9 + i * 0.3; const pts = []; for (let k = 0; k <= 6; k += 1) pts.push([wx + Math.sin(a) * k * 14 + Math.sin(t * 3 + k + i) * 6, wy - 30 + k * 18]); K.line(pts, 3, "#2b2620"); }
      K.shape((c) => { c.moveTo(wx - 34, H * 0.5); c.quadraticCurveTo(wx - 40, wy + 20, wx, wy - 8); c.quadraticCurveTo(wx + 40, wy + 20, wx + 34, H * 0.5); c.closePath(); }, "#2b2620", 2.4);
      K.shape((c) => c.ellipse(wx, wy - 30, 20, 24, 0, 0, PI * 2), "#3a3a36", 2.2);
      for (const s2 of [-1, 1]) K.splash(wx + s2 * 8, wy - 32, 6, 4, "#f4f0e2", 0.95, s2 + 3);
      for (let i = 0; i < 6; i += 1) K.line([[wx - 30 + i * 12, H * 0.5], [wx - 32 + i * 12, H * 0.5 + 18 + (i % 2) * 8]], 1.6, K.PAPER);
      sea(H * 0.5, t, 2, 14);
    } },
    { dur: 2.8, card: "End of Act II\n\nAct III: The Pearl" },
  ]);

  // ================= ACT III: THE PEARL =================
  function witch(x, y, s, t) {
    for (let i = 0; i < 7; i += 1) { const a = -0.9 + i * 0.3; const pts = []; for (let k = 0; k <= 6; k += 1) pts.push([x + Math.sin(a) * k * 12 * s + Math.sin(t * 3 + k + i) * 5, y - 26 * s + k * 15 * s]); K.line(pts, 2.6, "#2b2620"); }
    K.shape((c) => { c.moveTo(x - 30 * s, y + 90 * s); c.quadraticCurveTo(x - 34 * s, y + 10 * s, x, y - 4 * s); c.quadraticCurveTo(x + 34 * s, y + 10 * s, x + 30 * s, y + 90 * s); c.closePath(); }, "#2b2620", 2.2);
    K.shape((c) => c.ellipse(x, y - 22 * s, 17 * s, 20 * s, 0, 0, PI * 2), "#9a9a92", 2);
    for (const s2 of [-1, 1]) K.splash(x + s2 * 7 * s, y - 24 * s, 5 * s, 3.5 * s, "#f4f0e2", 0.95, s2 + 3);
  }
  function blackwaterShip(x, y, s, t) { ship(x, y, s, { sails: 1, t, tilt: Math.sin(t * 1.8) * 0.03 }); }
  function dock(t, glow = 1) {
    K.paper("#a79e8b");
    K.splash(W * 0.5, H * 0.13, W * 0.95, H * 0.22, "#22272a", 0.9, 53);
    K.shape((c) => c.arc(W * 0.2, H * 0.08, 14, 0, PI * 2), K.PAPER, 1.6);
    K.shape((c) => c.rect(-6, H * 0.5, W + 12, H * 0.6), "#3c4f51", 2);
    sea(H * 0.52, t, 5, 26);
    // The dock and a little oyster bar with a lit lantern.
    K.shape((c) => c.rect(W * 0.38, H * 0.48, W * 0.7, H * 0.04), "#7a5634", 2.4);
    for (let x = W * 0.42; x < W; x += 34) K.line([[x, H * 0.52], [x, H * 0.62]], 4);
    const bx = W * 0.7, by = H * 0.48;
    K.shape((c) => c.rect(bx - 48, by - 70, 96, 70), "#8a7a5c", 2.4);
    K.shape((c) => { c.moveTo(bx - 58, by - 70); c.lineTo(bx, by - 104); c.lineTo(bx + 58, by - 70); c.closePath(); }, "#2b2620", 2.4);
    K.splash(bx - 20, by - 38, 22 * glow, 18 * glow, "#e0b04a", 0.75, 6);
    K.shape((c) => c.rect(bx - 30, by - 48, 22, 20), null, 2);
    K.shape((c) => c.rect(bx + 8, by - 44, 20, 44), "#2b2620", 2);
    G.save(); G.translate(bx, by - 84); G.rotate(Math.sin(t * 1.5) * 0.05);
    K.shape((c) => c.rect(-42, -10, 84, 20), "#e6d6b2", 1.8, K.INK, { flat: true });
    K.text("TEMPEST", 0, 0, 13, { outline: false });
    G.restore();
    K.splash(bx + 44, by - 60, 16 * glow, 18 * glow, "#e0b04a", 0.8, 9);
  }

  // Before Chapter 9: the pearl's keeper.
  Tales.film("before-9", [
    { dur: 4.0, draw(g, t, api) {
      set(g, api);
      beach(t, "#1a1d1f", "#a89878");
      witch(W * 0.5, H * 0.38 + Math.sin(t * 1.3) * 4, 1.4, t);
      person(W * 0.22, H * 0.9, 1.0, { coat: "#2f6f8f", hat: "bandana", mood: "shock", armR: -1.6, look: 1 });
      pearl(W * 0.36, H * 0.6, 9, 1.2);
      person(W * 0.86, H * 0.9, 1.1, { coat: "#8a7a5c", hat: "wild", mood: "shock", tilt: 0.1, look: -1 });
      if (t > 1.6) bang("“A bargain, then.”", W * 0.5, H * 0.14, 24);
    } },
    { dur: 2.8, card: "She was the pearl's keeper.\nAnd she loved a riddle." },
  ]);

  // Before Chapter 10: rescue, and the black sails.
  Tales.film("before-10", [
    { dur: 4.2, draw(g, t, api) {
      set(g, api);
      K.paper("#d6cbb2");
      K.splash(W * 0.5, H * 0.12, W * 0.9, H * 0.16, "#9ba3a5", 0.7, 29);
      K.shape((c) => c.rect(-6, H * 0.5, W + 12, H * 0.6), "#4f6466", 2);
      sea(H * 0.52, t, 5, 26);
      const k = ease(t / 2.4);
      blackwaterShip(lerp(-W * 0.3, W * 0.42, k), H * 0.56, 0.95, t);
      person(lerp(-W * 0.3, W * 0.42, k) + 30, H * 0.5, 0.5, { coat: "#b8402a", hat: "captain", mood: "grin", armR: -2.6 });
      if (t > 1.2 && t < 3) bang("“Miss me?”", W * 0.5, H * 0.2, 26);
      const fog = ease((t - 2.4) / 1.6);
      if (fog > 0) {
        K.splash(W * 0.88, H * 0.46, W * 0.3 * fog, H * 0.08, "#efe6d0", 0.5 * fog, 7);
        ship(W * 0.9, H * 0.5, 0.45 * fog + 0.01, { dark: true, sails: 1, t });
      }
    } },
    { dur: 3.0, card: (save) => ({ keep: "You kept the pearl.\nThe witch sent her ghost ship to take it back.", trade: "The witch kept her bargain.\nThe ghost ship's captain did not.", "return": "The witch let you go.\nThe ghost ship had other ideas." })[save.choice] || "The ghost ship had other ideas." },
  ]);

  // Before Chapter 11: something bigger.
  Tales.film("before-11", [
    { dur: 4.4, draw(g, t, api) {
      set(g, api);
      K.paper("#c2b69b");
      K.splash(W * 0.5, H * 0.14, W * 0.9, H * 0.2, "#5d6466", 0.8, 31);
      K.shape((c) => c.rect(-6, H * 0.5, W + 12, H * 0.6), "#3c4f51", 2);
      const sink = Math.min(1, t / 1.6);
      if (sink < 1) ship(W * 0.8, H * 0.52 + sink * 60, 0.5, { dark: true, sails: 1, tilt: sink * 0.6, t });
      sea(H * 0.52, t, 5, 26);
      blackwaterShip(W * 0.38, H * 0.56, 0.85, t);
      const eye = ease((t - 1.6) / 1.2);
      if (eye > 0) {
        K.splash(W * 0.5, H * 0.82, 90 * eye, 40 * eye, "#e0b04a", 0.7, 21);
        K.shape((c) => c.ellipse(W * 0.5, H * 0.82, 10, 34 * eye, 0, 0, PI * 2), K.INK, 1);
      }
      const rise = ease((t - 2.6) / 1.4);
      if (rise > 0) for (const [x0, s] of [[0.08, 1], [0.92, -1], [0.66, -1]]) {
        const pts = []; for (let k = 0; k <= 8; k += 1) { const u = k / 8; pts.push([W * x0 + s * u * 40 + Math.sin(u * 5 + t * 3) * 10, H * 0.6 - u * H * 0.32 * rise]); }
        K.line(pts, 20, "#5e3f52", true); K.line(pts, 13, "#9a6a8a", true);
      }
      if (t > 3.2) bang("!!", W * 0.38, H * 0.3, 40);
    } },
    { dur: 2.8, card: "The ghost ship went down.\nSomething much bigger had been waiting under it." },
  ]);

  // Before Chapter 12: take us home.
  Tales.film("before-12", [
    { dur: 4.2, draw(g, t, api) {
      set(g, api);
      K.paper("#dcd0b5");
      K.splash(W * 0.78, H * 0.12, 40, 36, "#e0b04a", 0.85, 5);
      K.shape((c) => c.rect(-6, H * 0.66, W + 12, H * 0.4), "#7a5634", 2.4);
      for (let y = H * 0.7; y < H; y += 26) K.line([[0, y], [W, y + 2]], 1.2, "rgba(29,26,22,.6)");
      const wx = W * 0.5, wy = H * 0.5;
      K.shape((c) => c.rect(wx - 6, wy, 12, H * 0.16), "#7a5634", 2);
      G.save(); G.translate(wx, wy); G.rotate(t * 0.4);
      K.shape((c) => c.arc(0, 0, 32, 0, PI * 2), null, 3);
      for (let i = 0; i < 8; i += 1) { const a = i * PI / 4; K.line([[Math.cos(a) * 8, Math.sin(a) * 8], [Math.cos(a) * 44, Math.sin(a) * 44]], 2.4); }
      G.restore();
      const hand = ease(t / 1.6);
      person(W * 0.78, H * 0.92, 1.25, { coat: "#b8402a", hat: "captain", mood: "grin", armL: lerp(-0.2, -1.5, hand), look: -1 });
      person(W * 0.24, H * 0.93, 1.05, { coat: "#2f6f8f", hat: "bandana", mood: t > 1.8 ? "grin" : "shock", armR: t > 1.8 ? -1.4 : 0.2, look: 1 });
      person(W * 0.06, H * 0.9, 0.85, { coat: "#8a7a5c", hat: "wild", mood: "grin" });
      parrot(W * 0.12, H * 0.66 + Math.sin(t * 4) * 4, 1.2);
      if (t > 1.8) {
        G.save(); G.translate(W * 0.4, H * 0.62); G.rotate(-0.2);
        K.shape((c) => c.rect(-26, -14, 52, 28), "#efe2c4", 1.8, K.INK, { flat: true });
        K.line([[-18, 4], [-4, -4], [10, 2], [18, -6]], 1.4, "#b8402a");
        G.restore();
      }
    } },
    { dur: 2.8, card: "Blackwater handed you the wheel.\n“Take us home, sailor.”" },
  ]);

  // The finale: three endings, one dock.
  Tales.film("act-3-end", [
    { dur: 4.2, draw(g, t, api) {
      set(g, api);
      dock(t);
      const k = ease(t / 2.6);
      ship(lerp(-W * 0.3, W * 0.2, k), H * 0.56, 0.75, { sails: lerp(1, 0.3, k), t });
      if (t > 2.6) {
        const w = ease((t - 2.6) / 1.4);
        person(lerp(W * 0.42, W * 0.56, w), H * 0.48, 0.55, { coat: "#2f6f8f", hat: "bandana", walk: w < 1 ? t * 8 : null, mood: "grin", look: 1 });
        person(lerp(W * 0.38, W * 0.5, w), H * 0.48, 0.55, { coat: "#8a7a5c", hat: "wild", walk: w < 1 ? t * 8 : null, mood: "grin", look: 1 });
      }
    } },
    { dur: 3.8, draw(g, t, api) {
      set(g, api);
      const choice = api.choice || "trade";
      dock(t, 1.3);
      if (choice === "keep") {
        person(W * 0.58, H * 0.48, 0.7, { coat: "#2f6f8f", hat: "bandana", mood: "grin", armR: -2.2 });
        pearl(W * 0.58 + 26, H * 0.48 - 92, 7, 1.4);
        // Wet footprints from the water to the door.
        for (let i = 0; i < 6; i += 1) K.shape((c) => c.ellipse(W * (0.42 + i * 0.06), H * 0.5 - (i % 2) * 4, 4, 2.5, 0, 0, PI * 2), "#1f6f6b", 0.8);
        if (t > 1.6) witch(W * 0.22, H * 0.5 + (1 - ease((t - 1.6) / 1.4)) * 60, 0.6, t);
      } else if (choice === "trade") {
        person(W * 0.56, H * 0.48, 0.7, { coat: "#8a7a5c", hat: "wild", mood: "grin", armR: -1.6, mug: true });
        parrot(W * 0.62, H * 0.32, 0.9);
        for (let i = 0; i < 5; i += 1) K.shape((c) => c.ellipse(W * (0.44 + i * 0.04), H * 0.47, 8, 4, 0.2, 0, PI * 2), "#9a917e", 1.2);
        if (t > 1.2) bang("“Oysters! Every day!”", W * 0.5, H * 0.2, 22);
      } else {
        ship(W * 0.3, H * 0.58, 0.6, { sails: 1, wind: 1.8, t });
        witch(W * 0.75, H * 0.66 - Math.sin(t) * 4, 0.6, t);
        for (let i = 0; i < 4; i += 1) K.line([[W * (0.02 + i * 0.03), H * (0.3 + i * 0.04)], [W * (0.14 + i * 0.03), H * (0.29 + i * 0.04)]], 1.6, K.PAPER);
      }
    } },
    { dur: 3.4, card: (save) => ({ keep: "You kept the pearl.\nSome nights, the tide still knocks at the door.", trade: "You traded the pearl for passage home.\nFenwick ate oysters every day for the rest of his life.", "return": "You gave the pearl back.\nThe sea never forgot it. Every ship you sailed had a following wind." })[save.choice] || "And so you came home." },
    { dur: 3.2, card: "And that's how a little oyster bar on the dock got its name.\n\nThe Tempest." },
    { dur: 2.2, card: "The End" },
  ]);
})();

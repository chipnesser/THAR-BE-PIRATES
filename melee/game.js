/* Mollusk Melee, a Tempest game.
   Slice shellfish around the island, defend the Fort with a slingshot cannon.
   Everything is drawn on one canvas in a 390-wide logical space. */
(function () {
  "use strict";

  // ---------- Save ----------
  // shuck/index.html runs this same code as a single quick round for guests at the bar.
  const SHUCK = window.MELEE_MODE === "shuck";
  const KEY = SHUCK ? "happyHourShuck.v1" : "molluskMelee.v1";
  const count = window.tempestCount || { start() {}, event() {} };
  const fresh = () => ({ hero: null, stars: {}, best: {}, loot: [], hat: null, trail: null, music: true });
  let save = fresh();
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* private mode */ }
  if (SHUCK) save.hero = "toro";
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* play on */ } };

  // ---------- Canvas ----------
  const canvas = document.getElementById("game");
  const g = canvas.getContext("2d");
  const W = 390;
  const view = { w: W, h: 700 };
  let scale = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    scale = Math.max(0.1, r.width / W);
    view.h = r.height / scale;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  const M = window.MeleeKit(g, view, save);
  const { kit, SFX, Music, tone } = M;
  const { INK, PAPER, RED, TEAL, GOLD, BLUE, GREEN, AMBER } = kit;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (l) => l[(Math.random() * l.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const H = () => view.h;

  // ---------- Heroes, levels, loot ----------
  const HEROES = [
    { id: "captain", name: "Captain Blackwater", perk: "2 extra cannonballs" },
    { id: "toro", name: "Chef Toro", perk: "Wider blade" },
    { id: "fenwick", name: "Fenwick", perk: "More golden pearls" },
    { id: "pups", name: "Dollie & Dixie", perk: "The dogs come more often" },
  ];
  const heroIs = (id) => save.hero === id;

  // Map positions are fractions of the screen; marks are the score needed for 2 and 3 stars.
  const LEVELS = [
    { n: 1, name: "Oyster Cove", kind: "slice", food: ["oyster"], crab: 0.12, gap: 1.0, time: 45, marks: [300, 600], x: 0.24, y: 0.84, tip: "Swipe the oysters. Not the crabs!", sea: "#9cc3c9" },
    { n: 2, name: "Pearl Shallows", kind: "slice", food: ["oyster"], crab: 0.16, gap: 0.82, time: 50, marks: [650, 1200], pearls: 1, x: 0.52, y: 0.87, tip: "Golden pearls start a FRENZY!", sea: "#9cc3c9" },
    { n: 3, name: "Fort Wall", kind: "fort", waves: ["row"], balls: 7, marks: [900, 1300], x: 0.76, y: 0.77, tip: "Pull back, aim, let go. Sink the pirates!" },
    { n: 4, name: "Clam Flats", kind: "slice", food: ["clam"], crab: 0.14, gap: 0.95, time: 55, marks: [500, 900], big: 0.25, x: 0.64, y: 0.65, tip: "Big clams need TWO swipes", sea: "#c9b48c" },
    { n: 5, name: "Gull Point", kind: "slice", food: ["clam"], crab: 0.12, gap: 0.9, time: 55, marks: [600, 1100], big: 0.2, gulls: 1, x: 0.30, y: 0.68, tip: "Swipe the gulls before they steal lunch!", sea: "#9cc3c9" },
    { n: 6, name: "Fort Wall II", kind: "fort", waves: ["sloop"], balls: 8, marks: [1600, 2300], x: 0.20, y: 0.52, tip: "Hit the powder kegs. KABOOM!" },
    { n: 7, name: "Mussel Rocks", kind: "slice", food: ["mussel"], crab: 0.14, gap: 1.05, time: 55, marks: [900, 1600], cluster: 1, x: 0.48, y: 0.48, tip: "One long swipe = BIG combo", sea: "#8fb0b8" },
    { n: 8, name: "Sushi Lagoon", kind: "slice", food: ["maki", "fish", "nigiri"], puffer: 0.14, gap: 0.75, time: 55, marks: [650, 1100], x: 0.76, y: 0.42, tip: "Chef's orders: never slice the pufferfish", sea: "#7fc0b4" },
    { n: 9, name: "Moonlight Cove", kind: "slice", food: ["oyster", "clam", "mussel", "maki"], crab: 0.12, gap: 0.8, time: 55, marks: [750, 1400], night: 1, pearls: 1, x: 0.56, y: 0.30, tip: "Your lantern follows your finger", sea: "#2c4557" },
    { n: 10, name: "Siege of the Fort", kind: "fort", waves: ["sloop", "sushi", "ghost", "sushi", "kraken"], balls: 10, marks: [5500, 8500], x: 0.32, y: 0.22, tip: "The ghost fleet is here. So is something bigger." },
    { n: 11, name: "Golden Cove", kind: "slice", food: ["oyster", "clam", "mussel", "maki", "nigiri"], gap: 0.45, time: 40, marks: [1500, 2600], pearls: 1, gold: 1, secret: true, x: 0.78, y: 0.19, tip: "Pure treasure. Go wild!", sea: "#e8c877" },
  ];
  const LOOT = [
    { id: "trail-red", type: "trail", name: "Ruby blade", color: "#b8402a" },
    { id: "hat-tricorn", type: "hat", name: "Tricorn hat" },
    { id: "trail-teal", type: "trail", name: "Sea-glass blade", color: "#1f6f6b" },
    { id: "hat-crown", type: "hat", name: "Pirate crown" },
    { id: "trail-gold", type: "trail", name: "Doubloon blade", color: "#c8962e" },
    { id: "hat-chef", type: "hat", name: "Tall chef hat" },
    { id: "trail-blue", type: "trail", name: "Tidal blade", color: "#2f6f8f" },
    { id: "hat-crab", type: "hat", name: "Crab hat" },
    { id: "trail-rainbow", type: "trail", name: "Rainbow blade", color: "rainbow" },
    { id: "hat-kraken", type: "hat", name: "Kraken hat" },
  ];
  const RAINBOW = ["#b8402a", "#d8a23a", "#7aa35a", "#2f6f8f", "#1f6f6b"];
  const starsTotal = () => LEVELS.filter((l) => !l.secret).reduce((s, l) => s + (save.stars[l.n] || 0), 0);
  const unlocked = (l) => (l.secret ? starsTotal() >= 30 : l.n === 1 || !!save.stars[l.n - 1]);

  // ---------- Input ----------
  const input = { x: 0, y: 0, down: false, justDown: false, justUp: false, path: [] };
  function at(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    Object.assign(input, at(e), { down: true, justDown: true });
    input.path.push({ x: input.x, y: input.y, start: true });
    M.ctx();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!input.down) return;
    e.preventDefault();
    Object.assign(input, at(e));
    input.path.push({ x: input.x, y: input.y });
  });
  const up = () => { if (input.down) { input.down = false; input.justUp = true; } };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  // Buttons are re-declared by whatever screen draws them, then hit-tested on the next tap.
  let buttons = [];
  function button(x, y, w, h, label, fn, opts = {}) {
    kit.shape((c) => c.rect(x, y, w, h), opts.fill || PAPER, 2.6, INK, { flat: true });
    if (label) kit.text(label, x + w / 2, y + h / 2 + 1, opts.size || 20, { color: opts.color || INK, outline: false });
    buttons.push({ x, y, w, h, fn });
  }
  function tapButtons() {
    if (!input.justDown) return false;
    for (let i = buttons.length - 1; i >= 0; i -= 1) {
      const b = buttons[i];
      if (input.x >= b.x && input.x <= b.x + b.w && input.y >= b.y && input.y <= b.y + b.h) { SFX.good(); b.fn(); return true; }
    }
    return false;
  }

  // ---------- Characters ----------
  function drawHat(id, x, y) {
    if (id === "hat-tricorn") kit.shape((c) => { c.moveTo(x - 26, y); c.quadraticCurveTo(x, y - 34, x + 26, y); c.quadraticCurveTo(x, y - 9, x - 26, y); }, INK, 2);
    if (id === "hat-crown") kit.shape((c) => { c.moveTo(x - 17, y); c.lineTo(x - 19, y - 22); c.lineTo(x - 8, y - 11); c.lineTo(x, y - 27); c.lineTo(x + 8, y - 11); c.lineTo(x + 19, y - 22); c.lineTo(x + 17, y); c.closePath(); }, GOLD, 2);
    if (id === "hat-chef") { kit.shape((c) => c.ellipse(x, y - 24, 19, 13, 0, 0, Math.PI * 2), "#fbf5e6", 2); kit.shape((c) => c.rect(x - 13, y - 17, 26, 17), "#fbf5e6", 2); }
    if (id === "hat-crab") drawCrab(x, y - 9, 0.6);
    if (id === "hat-kraken") { kit.shape((c) => c.ellipse(x, y - 14, 15, 15, 0, 0, Math.PI * 2), TEAL, 2); for (const s of [-1, -0.4, 0.4, 1]) kit.line([[x + s * 12, y - 4], [x + s * 22, y + 4], [x + s * 27, y - 4]], 3, TEAL); kit.face(x, y - 15, 0.5, "grin"); }
  }
  function drawDog(x, y, s, flip = 1) {
    g.save(); g.translate(x, y); g.scale(s * flip, s);
    kit.shape((c) => c.ellipse(0, 0, 22, 20, 0, 0, Math.PI * 2), "#fbf5e6", 2.4);
    for (const d of [-1, 1]) kit.shape((c) => c.ellipse(d * 20, -6, 8, 13, d * 0.5, 0, Math.PI * 2), "#f5ebd3", 2, INK, { flat: true });
    g.fillStyle = INK; g.beginPath(); g.arc(-8, -4, 2.6, 0, 7); g.arc(8, -4, 2.6, 0, 7); g.fill();
    kit.shape((c) => c.ellipse(0, 5, 5, 4, 0, 0, Math.PI * 2), INK, 1);
    kit.shape((c) => c.ellipse(0, 14, 4, 5, 0, 0, Math.PI * 2), RED, 1.4);
    g.restore();
  }
  function drawHero(id, x, y, s, mood = "grin", hat = save.hat) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (id === "pups") { drawDog(-18, 4, 0.9); drawDog(19, 9, 0.85, -1); if (hat) drawHat(hat, -18, -13); g.restore(); return; }
    const coat = id === "captain" ? RED : id === "toro" ? "#fbf5e6" : "#8a7a5c";
    kit.shape((c) => { c.moveTo(-30, 38); c.quadraticCurveTo(-26, 4, 0, 6); c.quadraticCurveTo(26, 4, 30, 38); c.closePath(); }, coat, 2.4);
    if (id === "toro") { kit.line([[-5, 10], [10, 38]], 2); for (const yy of [18, 28]) kit.line([[-10, yy], [-9, yy + 1]], 4); }
    if (id === "captain") kit.shape((c) => c.ellipse(0, -8, 22, 22, 0, 0, Math.PI * 2), "#2b2620", 2);
    kit.shape((c) => c.ellipse(0, -9, 17, 18, 0, 0, Math.PI * 2), PAPER, 2.4);
    if (id === "fenwick") kit.shape((c) => { c.moveTo(-15, -3); c.quadraticCurveTo(0, 30, 15, -3); c.quadraticCurveTo(0, 8, -15, -3); }, "#f1e5c8", 1.8);
    kit.face(0, -10, 0.75, mood);
    if (id === "toro") kit.line([[-8, -2], [0, -5], [8, -2]], 3);
    if (hat) drawHat(hat, 0, -23);
    else if (id === "captain") drawHat("hat-tricorn", 0, -23);
    else if (id === "toro") kit.shape((c) => { c.moveTo(-18, -20); c.quadraticCurveTo(0, -31, 18, -20); c.lineTo(17, -26); c.quadraticCurveTo(0, -37, -17, -26); c.closePath(); }, BLUE, 1.8);
    g.restore();
  }

  // ---------- Creatures ----------
  function drawCrab(x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    kit.shape((c) => c.ellipse(0, 0, 22, 15, 0, 0, Math.PI * 2), RED, 2.4);
    for (const d of [-1, 1]) {
      kit.line([[d * 16, -6], [d * 28, -18]], 3); kit.shape((c) => c.ellipse(d * 30, -22, 7, 5, d * 0.6, 0, Math.PI * 2), RED, 1.8);
      for (let k = 0; k < 3; k += 1) kit.line([[d * 12, 4 + k * 4], [d * 26, 10 + k * 6]], 2);
    }
    g.fillStyle = INK; g.beginPath(); g.arc(-6, -9, 2.4, 0, 7); g.arc(6, -9, 2.4, 0, 7); g.fill();
    g.restore();
  }
  const FOOD = {
    oyster() {
      kit.shape((c) => { c.moveTo(-28, 4); c.quadraticCurveTo(-26, -20, 0, -18); c.quadraticCurveTo(26, -20, 28, 4); c.quadraticCurveTo(0, 20, -28, 4); }, "#9a917e", 2.4);
      kit.line([[-19, -5], [-4, -11], [13, -7]], 1.2); kit.line([[-17, 4], [2, 0], [17, 2]], 1.2);
    },
    clam() {
      kit.shape((c) => { c.moveTo(0, 18); c.quadraticCurveTo(-34, 8, -24, -10); c.quadraticCurveTo(0, -30, 24, -10); c.quadraticCurveTo(34, 8, 0, 18); }, "#f1e5c8", 2.4, INK, { flat: true });
      for (const x of [-16, -8, 0, 8, 16]) kit.line([[0, 15], [x, -14]], 1.4);
    },
    mussel() {
      kit.shape((c) => { c.moveTo(-24, 14); c.quadraticCurveTo(-8, -24, 20, -18); c.quadraticCurveTo(30, 2, -24, 14); }, "#2c3a4a", 2.4);
      kit.line([[-14, 6], [0, -10], [18, -14]], 1.6, PAPER);
    },
    maki() {
      kit.shape((c) => c.arc(0, 0, 24, 0, Math.PI * 2), INK, 2.4);
      kit.shape((c) => c.arc(0, 0, 17, 0, Math.PI * 2), "#fbf5e6", 1.4);
      kit.shape((c) => c.rect(-7, -7, 8, 12), RED, 1.2); kit.shape((c) => c.rect(2, -4, 7, 10), GREEN, 1.2);
    },
    nigiri() {
      kit.shape((c) => c.ellipse(0, 7, 28, 12, 0, 0, Math.PI * 2), "#fbf5e6", 2.2);
      kit.shape((c) => { c.moveTo(-30, 2); c.quadraticCurveTo(0, -24, 30, 2); c.quadraticCurveTo(0, -6, -30, 2); }, "#c4452e", 2.2);
      for (const x of [-12, 0, 12]) kit.line([[x - 3, -3], [x + 4, -10]], 2, PAPER);
    },
    fish() {
      kit.shape((c) => { c.moveTo(-24, 0); c.quadraticCurveTo(0, -22, 22, 0); c.quadraticCurveTo(0, 22, -24, 0); }, BLUE, 2.4);
      kit.shape((c) => { c.moveTo(19, 0); c.lineTo(34, -12); c.lineTo(34, 12); c.closePath(); }, BLUE, 2);
      kit.shape((c) => c.arc(-12, -4, 4, 0, 7), PAPER, 1.4); g.fillStyle = INK; g.beginPath(); g.arc(-12, -4, 1.8, 0, 7); g.fill();
    },
  };
  function drawPuffer() {
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; kit.line([[Math.cos(a) * 20, Math.sin(a) * 20], [Math.cos(a) * 32, Math.sin(a) * 32]], 2.4); }
    kit.shape((c) => c.arc(0, 0, 23, 0, Math.PI * 2), AMBER, 2.4);
    kit.face(0, -1, 1, "puff");
  }
  const POWERS = {
    dogs: { label: "DOGS!", color: "#fbf5e6" },
    freeze: { label: "FROZEN TIDE!", color: "#9cc3c9" },
    cutlass: { label: "CUTLASS OF LEGEND!", color: GOLD },
  };
  function drawPowerIcon(p) {
    kit.shape((c) => c.arc(0, 0, 27, 0, Math.PI * 2), POWERS[p].color, 3, INK, { flat: true });
    if (p === "dogs") drawDog(0, 0, 0.75);
    if (p === "freeze") for (let i = 0; i < 3; i += 1) { const a = (i / 3) * Math.PI; kit.line([[-Math.cos(a) * 17, -Math.sin(a) * 17], [Math.cos(a) * 17, Math.sin(a) * 17]], 3, BLUE); }
    if (p === "cutlass") { kit.line([[-13, 13], [-2, 0], [15, -16]], 5); kit.line([[-15, 3], [-3, 15]], 4); }
  }

  // ---------- Scene plumbing ----------
  let scene = null;
  let clock = 0;
  function go(next) {
    scene = next; buttons = []; kit.pops.length = 0; kit.bits.length = 0;
    input.path.length = 0; input.justDown = false; input.justUp = false;
    Music.stop();
    if (save.music && next.music) Music.start(next.music, 0.1);
  }

  function muteButton() {
    button(W - 46, 10, 36, 36, "♪", () => {
      save.music = !save.music; persist();
      if (!save.music) Music.stop(); else if (scene.music) Music.start(scene.music, 0.05);
    }, { size: 22, color: save.music ? INK : "rgba(29,26,22,.3)" });
  }

  // ---------- Title / hero pick ----------
  function heroScene() {
    return {
      update() { tapButtons(); },
      draw() {
        const h = H();
        kit.paper("#f5ebd3");
        kit.splash(W / 2, 80, 190, 64, "#9cc3c9", 0.6, 4);
        kit.text("MOLLUSK", W / 2, 58, 46);
        kit.text("MELEE", W / 2, 104, 52, { color: RED });
        kit.text("A Tempest Game", W / 2, 140, 16, { italic: true });
        kit.text("Who are you?", W / 2, 178, 24);
        const ch = Math.min(180, (h - 220) / 2 - 8);
        HEROES.forEach((hero, i) => {
          const x = 14 + (i % 2) * 186, y = 200 + Math.floor(i / 2) * (ch + 10);
          button(x, y, 176, ch, "", () => { save.hero = hero.id; persist(); go(mapScene()); }, { fill: save.hero === hero.id ? "#f6d98c" : PAPER });
          drawHero(hero.id, x + 88, y + ch * 0.37, Math.min(1.3, ch / 148), "grin", null);
          kit.text(hero.name, x + 88, y + ch - 36, 17, { outline: false });
          kit.text(hero.perk, x + 88, y + ch - 15, 12, { italic: true, outline: false });
        });
      },
      music: 104,
    };
  }

  // ---------- Island map ----------
  function mapScene(sailFrom = null, sailTo = null) {
    let t0 = 0;
    const frontier = () => LEVELS.filter((l) => unlocked(l) && !save.stars[l.n])[0] || LEVELS[(save.lastPlayed || 1) - 1];
    const pos = (l) => ({ x: l.x * W, y: 60 + l.y * (H() - 130) });
    return {
      music: 100,
      update(dt) { t0 += dt; tapButtons(); },
      draw() {
        const h = H();
        kit.paper("#a9c8c6");
        for (let r = 0; r < 12; r += 1) { const y = 40 + r * (h / 12), x = ((r * 137 + clock * 8) % 460) - 40; kit.line([[x, y], [x + 12, y - 5], [x + 24, y]], 1.5, "rgba(29,26,22,.35)"); }
        // The island and its Fort.
        kit.shape((c) => { c.moveTo(60, h * 0.22); c.quadraticCurveTo(200, h * 0.12, 320, h * 0.28); c.quadraticCurveTo(390, h * 0.46, 310, h * 0.56); c.quadraticCurveTo(380, h * 0.72, 260, h * 0.8); c.quadraticCurveTo(150, h * 0.9, 90, h * 0.74); c.quadraticCurveTo(10, h * 0.68, 70, h * 0.54); c.quadraticCurveTo(0, h * 0.36, 60, h * 0.22); }, "#e8d6a6", 3, INK, { flat: true });
        kit.splash(190, h * 0.42, 80, h * 0.1, GREEN, 0.7, 5);
        kit.splash(220, h * 0.63, 55, h * 0.06, GREEN, 0.6, 8);
        const fx = 190, fy = h * 0.38;
        kit.shape((c) => c.rect(fx - 40, fy - 12, 80, 34), "#9a917e", 2.4);
        for (const dx of [-46, 28]) { kit.shape((c) => c.rect(fx + dx, fy - 30, 18, 52), "#9a917e", 2.4); kit.line([[fx + dx + 9, fy - 30], [fx + dx + 9, fy - 46]], 2); kit.shape((c) => { c.moveTo(fx + dx + 9, fy - 46); c.lineTo(fx + dx + 24, fy - 41); c.lineTo(fx + dx + 9, fy - 36); }, RED, 1.2); }
        // Dotted route.
        const route = LEVELS.filter((l) => !l.secret);
        for (let i = 1; i < route.length; i += 1) {
          const a = pos(route[i - 1]), b = pos(route[i]);
          for (let k = 0.18; k < 0.85; k += 0.13) { g.fillStyle = unlocked(route[i]) ? INK : "rgba(29,26,22,.25)"; g.beginPath(); g.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 2.4, 0, 7); g.fill(); }
        }
        const next = frontier();
        for (const l of LEVELS) {
          if (l.secret && !unlocked(l)) continue;
          const p = pos(l), open = unlocked(l), done = save.stars[l.n] || 0;
          const r = l === next ? 25 + Math.sin(clock * 5) * 3 : 22;
          buttons.push({ x: p.x - 30, y: p.y - 30, w: 60, h: 60, fn: () => { if (open) go(introScene(l)); } });
          kit.shape((c) => c.arc(p.x, p.y, r, 0, 7), open ? (l.kind === "fort" ? "#c4452e" : l.secret ? GOLD : "#fbf5e6") : "#c9c4b8", 2.8, INK, { flat: true });
          kit.text(l.secret ? "★" : String(l.n), p.x, p.y + 1, 20, { color: l.kind === "fort" && open ? PAPER : INK, outline: false });
          if (done) {
            kit.line([[p.x + 17, p.y - 14], [p.x + 17, p.y - 36]], 2);
            kit.shape((c) => { c.moveTo(p.x + 17, p.y - 36); c.lineTo(p.x + 33, p.y - 31); c.lineTo(p.x + 17, p.y - 26); }, RED, 1.2);
            kit.text("★".repeat(done) + "☆".repeat(3 - done), p.x, p.y + 32, 15);
          } else if (!open) kit.splash(p.x, p.y, 34, 22, "#f4efe2", 0.75, l.n);
          if (l === next) kit.text(l.name, clamp(p.x, 80, W - 80), p.y + 36, 16);
        }
        // Your little ship sails to the next cove.
        const to = pos(sailTo ? LEVELS[sailTo - 1] : next), from = pos(sailFrom ? LEVELS[sailFrom - 1] : next);
        const k = clamp(t0 / 1.6, 0, 1), sx = from.x + (to.x - from.x) * k - 34, sy = from.y + (to.y - from.y) * k + Math.sin(clock * 3) * 3;
        kit.shape((c) => { c.moveTo(sx - 17, sy); c.lineTo(sx + 17, sy); c.lineTo(sx + 10, sy + 10); c.lineTo(sx - 10, sy + 10); c.closePath(); }, "#7a5634", 2);
        kit.line([[sx, sy], [sx, sy - 26]], 2);
        kit.shape((c) => { c.moveTo(sx, sy - 26); c.quadraticCurveTo(sx + 20, sy - 14, sx, sy - 5); }, "#fbf5e6", 1.8);
        // Header and footer.
        kit.text("The Island", W / 2, 28, 26);
        muteButton();
        button(10, h - 52, 122, 42, "Change who", () => go(heroScene()), { size: 16 });
        button(W - 132, h - 52, 122, 42, "Treasure", () => go(treasureScene()), { size: 16 });
        kit.text(`★ ${starsTotal()} / 30`, W / 2, h - 31, 19);
      },
    };
  }

  function treasureScene() {
    return {
      update() { tapButtons(); },
      draw() {
        const h = H();
        kit.paper("#f5ebd3");
        kit.text("Your Treasure", W / 2, 42, 30);
        drawHero(save.hero, W / 2, 112, 1.25);
        kit.text("Tap to wear it or swing it", W / 2, 170, 14, { italic: true });
        const rowH = Math.min(52, (h - 270) / 5);
        LOOT.forEach((it, i) => {
          const x = 14 + (i % 2) * 186, y = 186 + Math.floor(i / 2) * (rowH + 6);
          const have = save.loot.includes(it.id);
          const on = save.hat === it.id || save.trail === it.id;
          button(x, y, 176, rowH, have ? it.name : "? ? ?", () => {
            if (!have) return;
            save[it.type] = on ? null : it.id; persist();
          }, { size: 16, fill: on ? "#f6d98c" : PAPER });
        });
        button(W / 2 - 80, h - 60, 160, 46, "Back to map", () => go(mapScene()), { size: 18 });
      },
    };
  }

  function introScene(l) {
    return {
      update() { tapButtons(); },
      draw() {
        const h = H();
        kit.paper("#f5ebd3");
        kit.splash(W / 2, h * 0.3, 170, 110, l.sea || "#9cc3c9", 0.7, l.n);
        kit.text(l.secret ? "Secret cove" : `Level ${l.n}`, W / 2, h * 0.13, 22, { italic: true });
        kit.text(l.name, W / 2, h * 0.2, 36);
        drawHero(save.hero, W / 2, h * 0.36, Math.min(1.7, h / 480));
        if (l.kind === "slice") {
          const items = l.food.slice(0, 3);
          items.forEach((f, i) => { g.save(); g.translate(W / 2 + (i - (items.length - 1) / 2) * 80, h * 0.52); FOOD[f](); g.restore(); });
        }
        kit.text(l.tip, W / 2, h * 0.62, l.tip.length > 36 ? 16 : 19);
        if (save.best[l.n]) kit.text(`Your best: ${save.best[l.n]}`, W / 2, h * 0.68, 17, { italic: true });
        button(W / 2 - 100, h * 0.73, 200, 62, "PLAY!", () => go(l.kind === "slice" ? sliceScene(l) : fortScene(l)), { size: 30, fill: "#f6d98c" });
        button(W / 2 - 70, h * 0.73 + 78, 140, 44, "Map", () => go(mapScene()), { size: 18 });
      },
    };
  }

  // ---------- Level end ----------
  function finish(l, score) {
    // Finishing always earns a star, so nobody gets stuck.
    const stars = score >= l.marks[1] ? 3 : score >= l.marks[0] ? 2 : 1;
    const first = !save.stars[l.n];
    const secretWasOpen = starsTotal() >= 30;
    const record = score > (save.best[l.n] || 0) && !first;
    save.stars[l.n] = Math.max(stars, save.stars[l.n] || 0);
    save.best[l.n] = Math.max(score, save.best[l.n] || 0);
    save.lastPlayed = l.n;
    count.event(`melee-level-${l.n}-finished`);
    const loot = first && !l.secret ? LOOT.find((it) => !save.loot.includes(it.id)) : null;
    if (loot) { save.loot.push(loot.id); save[loot.type] = loot.id; }
    persist();
    const secretNow = !secretWasOpen && starsTotal() >= 30;
    go(endScene(l, score, stars, { loot, record, secretNow }));
  }
  function endScene(l, score, stars, extra) {
    let t0 = 0, sung = 0;
    const next = LEVELS[l.n];
    return {
      update(dt) {
        t0 += dt;
        while (sung < stars && t0 > 0.4 + sung * 0.45) { sung += 1; tone(520 + sung * 180, 0.25, "triangle", 0.08, 800 + sung * 220); kit.burst(W / 2 + (sung - 2) * 90, H() * 0.24, GOLD, 14, 240, 500); }
        if (t0 > 0.8) tapButtons();
      },
      draw() {
        const h = H();
        kit.paper("#f5ebd3");
        kit.text(["Nice!", "Shell yeah!", "LEGENDARY!"][stars - 1], W / 2, h * 0.11, 40, { color: RED });
        for (let i = 0; i < 3; i += 1) kit.text(i < sung ? "★" : "☆", W / 2 + (i - 1) * 90, h * 0.24, i < sung ? 80 : 64, { color: i < sung ? GOLD : INK });
        kit.text(`${score} points`, W / 2, h * 0.35, 30);
        if (extra.record) kit.text("NEW BEST!", W / 2, h * 0.4, 20, { color: TEAL });
        else if (stars < 3) kit.text(`${l.marks[stars - 1]} points for ${stars + 1} stars`, W / 2, h * 0.4, 16, { italic: true });
        if (extra.loot) {
          const y = h * 0.52;
          kit.shape((c) => c.rect(W / 2 - 46, y, 92, 46), "#7a5634", 2.6);
          kit.shape((c) => { c.moveTo(W / 2 - 46, y); c.quadraticCurveTo(W / 2, y - 46, W / 2 + 46, y); }, GOLD, 2.6);
          kit.text(`Treasure: ${extra.loot.name}!`, W / 2, y + 68, 20);
        } else drawHero(save.hero, W / 2, h * 0.54, 1.5);
        if (extra.secretNow) kit.text("A secret cove appeared on the map!", W / 2, h * 0.67, 18, { color: TEAL });
        if (next && unlocked(next)) button(W / 2 - 100, h * 0.71, 200, 58, "Sail on!", () => go(mapScene(l.n, next.n)), { size: 28, fill: "#f6d98c" });
        else button(W / 2 - 100, h * 0.71, 200, 58, "To the map", () => go(mapScene()), { size: 24, fill: "#f6d98c" });
        button(W / 2 - 145, h * 0.71 + 72, 140, 44, "Play again", () => go(introScene(l)), { size: 17 });
        button(W / 2 + 5, h * 0.71 + 72, 140, 44, "Map", () => go(mapScene()), { size: 17 });
        if (l.n === 10) kit.text("The Fort stands. The feast is saved!", W / 2, h * 0.96, 16, { italic: true });
      },
    };
  }

  // ---------- Pause ----------
  function pauseable(l, play) {
    let paused = false;
    const wrapper = {
      music: play.music, play, level: l,
      update(dt) {
        if (paused) { tapButtons(); return; }
        if (input.justDown && input.x > W - 54 && input.y < 56) { paused = true; Music.stop(); return; }
        play.update(dt);
      },
      draw() {
        buttons = [];
        play.draw();
        const h = H();
        if (!paused) { button(W - 46, 10, 36, 36, "II", () => {}, { size: 18 }); return; }
        buttons = [];
        g.fillStyle = "rgba(29,26,22,.6)"; g.fillRect(-20, -20, W + 40, h + 40);
        kit.text("Paused", W / 2, h * 0.32, 38);
        button(W / 2 - 100, h * 0.4, 200, 56, "Keep going", () => { paused = false; if (save.music) Music.start(play.music, 0.05); }, { size: 24, fill: "#f6d98c" });
        button(W / 2 - 100, h * 0.4 + 70, 200, 48, "Start over", () => go(SHUCK ? sliceScene(l) : introScene(l)), { size: 19 });
        button(W / 2 - 100, h * 0.4 + 130, 200, 48, SHUCK ? "Quit" : "Map", () => go(SHUCK ? shuckTitle() : mapScene()), { size: 19 });
        button(W / 2 - 100, h * 0.4 + 190, 200, 48, save.music ? "Sound: on" : "Sound: off", () => { save.music = !save.music; persist(); }, { size: 19 });
      },
      pause() { paused = true; Music.stop(); },
    };
    return wrapper;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (scene && scene.pause) scene.pause(); Music.stop(); }
    else if (scene && !scene.pause && scene.music && save.music) Music.start(scene.music, 0.1);
  });

  // ---------- Slicing ----------
  function hitSeg(ax, ay, bx, by, cx, cy, r) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const k = clamp(((cx - ax) * dx + (cy - ay) * dy) / l2, 0, 1);
    return Math.hypot(ax + k * dx - cx, ay + k * dy - cy) < r;
  }
  // A reusable slicing field: used by the coves and by the sushi break in the siege.
  function slicer(cfg) {
    const items = [];
    const S = { score: 0, sliced: 0, streak: 0, best: 0 };
    let t = 0, nextToss = 1.2, trail = [], last = null, swipe = { n: 0, x: 0, y: 0, idle: 0 };
    let frenzy = 0, freeze = 0, cutlass = 0, dogs = 0, ink = [], gull = null, nextGull = 6;
    let nextPower = heroIs("pups") ? 7 : 11, nextPearl = heroIs("fenwick") ? 8 : 14, stroke = 0;
    const gravity = () => H() * 1.05;

    function launch(kind, x, extra = {}) {
      const h = H();
      const rise = rand(0.62, 0.82) * h;
      items.push(Object.assign({
        kind, x, y: h + 34, vx: (W / 2 - x) * rand(0.15, 0.45), vy: -Math.sqrt(2 * gravity() * rise),
        r: 30, a: rand(0, 6), spin: rand(-2.5, 2.5), hp: 1, cut: 0, size: 1, stroke: -1,
      }, extra));
    }
    function toss() {
      const x = rand(50, W - 50);
      if (frenzy > 0) { launch(pick(cfg.food), x); return; }
      const bad = cfg.puffer && t > 6 && Math.random() < cfg.puffer ? "puffer" : cfg.crab && t > 6 && Math.random() < cfg.crab ? "crab" : null;
      if (bad) { launch(bad, x, { r: 25 }); if (Math.random() < 0.6) launch(pick(cfg.food), rand(50, W - 50)); return; }
      if (cfg.cluster) {
        const n = 3 + ((Math.random() * 3) | 0), cx = rand(100, W - 100);
        const vy = -Math.sqrt(2 * gravity() * rand(0.62, 0.76) * H());
        for (let i = 0; i < n; i += 1) launch("mussel", cx + (i - (n - 1) / 2) * 46, { vx: (i - (n - 1) / 2) * 8, vy: vy + rand(-25, 25) });
        return;
      }
      const n = t > 14 && Math.random() < 0.45 ? 3 : Math.random() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i += 1) {
        const f = pick(cfg.food);
        const big = f === "clam" && Math.random() < (cfg.big || 0);
        launch(f, rand(50, W - 50), big ? { hp: 2, r: 42, size: 1.45 } : {});
      }
    }
    function gain(pts, x, y) { S.score += pts; if (pts >= 40) kit.pop(`+${pts}`, x, y - 30, TEAL, 22); }
    function activate(p, x, y) {
      kit.pop(POWERS[p].label, W / 2, H() * 0.3, RED, p === "cutlass" ? 24 : 32);
      kit.burst(x, y, GOLD, 18, 280, 300); SFX.star(); tone(523, 0.4, "square", 0.05, 1568);
      if (p === "freeze") freeze = 6;
      if (p === "cutlass") cutlass = 8;
      if (p === "dogs") dogs = 2.4;
    }
    function open(it, angle, now) {
      it.cut = now; it.angle = angle;
      S.sliced += 1; S.streak += 1; S.best = Math.max(S.best, S.streak);
      swipe.n += 1; swipe.x = it.x; swipe.y = it.y; swipe.idle = 0;
      gain(cfg.gold ? 20 : 10, it.x, it.y);
      kit.burst(it.x, it.y, cfg.gold ? GOLD : "#f4ead2", 7, 200, 600);
      kit.jolt(2); SFX.shatter(); tone(440 + Math.min(S.streak, 20) * 35, 0.07, "triangle", 0.04);
      if (S.streak % 10 === 0) { S.score += 50; kit.pop(`${S.streak} IN A ROW! +50`, W / 2, H() * 0.2, GOLD, 26); SFX.star(); }
    }
    function slice(it, angle) {
      if (it.kind === "crab" || it.kind === "puffer") {
        it.cut = t; it.angle = angle;
        S.streak = 0; S.score = Math.max(0, S.score - 20);
        kit.pop(it.kind === "crab" ? "PINCH!" : "POOF!", it.x, it.y - 30, RED, 32);
        kit.jolt(12); SFX.bad();
        return;
      }
      if (it.kind === "power") { it.cut = t; it.gone = true; activate(it.power, it.x, it.y); return; }
      if (it.kind === "pearl") {
        it.cut = t; it.gone = true; frenzy = 6; gain(100, it.x, it.y);
        kit.pop("PEARL FRENZY!", W / 2, H() * 0.3, GOLD, 34); kit.burst(it.x, it.y, GOLD, 24, 300, 300); SFX.star();
        return;
      }
      it.hp -= 1; it.stroke = stroke;
      if (it.hp > 0) {
        it.vy = Math.min(it.vy, -H() * 0.28); kit.pop("CRACK!", it.x, it.y - 30, INK, 24); SFX.thud();
        if (Math.random() < 0.7) { ink.push({ x: it.x, y: it.y, t: 0 }); kit.pop("SQUIRT!", it.x, it.y + 20, BLUE, 22); SFX.splash(); }
        return;
      }
      open(it, angle, t);
    }
    function endSwipe() {
      if (swipe.n >= 3) {
        const bonus = swipe.n * 15;
        S.score += bonus;
        const word = swipe.n === 3 ? "TRIPLE SHUCK!" : swipe.n === 4 ? "QUAD CRACK!" : swipe.n < 7 ? "MEGA MELEE!" : "KRAKEN COMBO!!";
        kit.pop(`${word} +${bonus}`, clamp(swipe.x, 110, W - 110), swipe.y - 55, RED, 26);
        kit.jolt(8); SFX.star();
      }
      swipe.n = 0;
    }

    S.items = items;
    S.update = function (dt) {
      t += dt;
      frenzy = Math.max(0, frenzy - dt); freeze = Math.max(0, freeze - dt); cutlass = Math.max(0, cutlass - dt);
      const slow = freeze > 0 ? 0.42 : 1;
      const mdt = dt * slow;
      nextToss -= mdt;
      if (nextToss <= 0 && !cfg.winding) {
        toss();
        nextToss = frenzy > 0 ? 0.16 : cfg.gap * (cfg.cluster ? 1.15 : 1) * Math.max(0.7, 1.1 - t * 0.006);
      }
      nextPower -= dt;
      if (nextPower <= 0 && !cfg.winding) { launch("power", rand(70, W - 70), { power: pick(Object.keys(POWERS)), r: 32, spin: 0.6, a: 0 }); nextPower = heroIs("pups") ? 11 : 15; }
      if (cfg.pearls) {
        nextPearl -= dt;
        if (nextPearl <= 0 && !cfg.winding) { launch("pearl", rand(70, W - 70), { r: 26 }); nextPearl = heroIs("fenwick") ? 13 : 22; }
      }
      // Gulls swoop across to snatch whatever's in the air.
      if (cfg.gulls) {
        nextGull -= mdt;
        if (!gull && nextGull <= 0) { const d = Math.random() < 0.5 ? 1 : -1; gull = { x: d > 0 ? -40 : W + 40, y: H() * rand(0.28, 0.45), d, t: 0, loot: null, hit: 0 }; tone(1400, 0.18, "sawtooth", 0.04, 900); }
        if (gull) {
          gull.t += mdt;
          if (gull.hit) { gull.y += H() * mdt * 0.9; gull.x += gull.d * 60 * mdt; }
          else {
            gull.x += gull.d * 120 * mdt; gull.y += Math.cos(gull.t * 4) * 90 * mdt;
            if (!gull.loot) {
              const prey = items.find((i) => !i.cut && !i.gone && cfg.food.includes(i.kind) && Math.hypot(i.x - gull.x, i.y - gull.y) < 60);
              if (prey) { gull.loot = prey.kind; prey.gone = true; S.streak = 0; kit.pop("MINE!", gull.x, gull.y - 30, INK, 22); }
            }
          }
          if (gull.x < -60 || gull.x > W + 60 || gull.y > H() + 60) { gull = null; nextGull = rand(4, 7); }
        }
      }
      // The blade follows every point the finger visited since the last frame.
      const reach = (cutlass > 0 ? 34 : 0) + (heroIs("toro") ? 12 : 3);
      for (const p of input.path) {
        if (p.start) { endSwipe(); stroke += 1; last = p; continue; }
        if (last && Math.hypot(p.x - last.x, p.y - last.y) > 3) {
          trail.push({ x: p.x, y: p.y, t });
          const angle = Math.atan2(p.y - last.y, p.x - last.x);
          for (const it of items) {
            if (it.cut || it.gone || it.stroke === stroke) continue;
            const safe = it.kind === "crab" || it.kind === "puffer";
            if (safe && cutlass > 0) continue;
            if (hitSeg(last.x, last.y, p.x, p.y, it.x, it.y, it.r + (safe ? -4 : reach))) slice(it, angle);
          }
          if (gull && !gull.hit && hitSeg(last.x, last.y, p.x, p.y, gull.x, gull.y, 30 + reach)) {
            gull.hit = 1; gain(50, gull.x, gull.y); kit.burst(gull.x, gull.y, "#fbf5e6", 14, 200, 200); tone(1600, 0.25, "sawtooth", 0.05, 500);
          }
          swipe.idle = 0;
        }
        last = p;
      }
      swipe.idle += dt;
      if (input.justUp || swipe.idle > 0.22) endSwipe();
      trail = trail.filter((p) => t - p.t < 0.16);

      for (const it of items) {
        it.vy += gravity() * mdt; it.x += it.vx * mdt; it.y += it.vy * mdt; it.a += it.spin * mdt;
        if (it.x < it.r && it.vx < 0) it.vx *= -1;
        if (it.x > W - it.r && it.vx > 0) it.vx *= -1;
        if (!it.gone && it.y > H() + 60 && it.vy > 0) {
          it.gone = true;
          if (!it.cut && cfg.food.includes(it.kind)) S.streak = 0;
        }
        if (it.cut && t - it.cut > 1.1) it.gone = true;
      }
      if (dogs > 0) {
        dogs -= dt;
        const dx = ((2.4 - dogs) / 2.4) * (W + 200) - 60;
        for (const it of items) {
          if (it.cut || it.gone || it.x > dx) continue;
          if (it.kind === "crab" || it.kind === "puffer") { it.gone = true; kit.burst(it.x, it.y, RED, 8, 260, 300); S.score += 20; }
          else if (cfg.food.includes(it.kind)) { it.hp = 0; open(it, 0, t); swipe.n = 0; }
        }
        if (gull && !gull.hit && gull.x < dx) gull.hit = 1;
        if (Math.random() < dt * 5) { tone(300, 0.1, "square", 0.07, 180); kit.pop("WOOF!", clamp(dx, 40, W - 40), H() * 0.7, INK, 24); }
      }
      for (let i = items.length - 1; i >= 0; i -= 1) if (items[i].gone) items.splice(i, 1);
      for (const s of ink) s.t += dt;
      ink = ink.filter((s) => s.t < 1.8);
    };

    S.draw = function () {
      const h = H();
      for (const it of items) {
        g.save(); g.translate(it.x, it.y);
        if (it.kind === "power") { g.rotate(Math.sin(t * 5) * 0.15); drawPowerIcon(it.power); }
        else if (it.kind === "pearl") {
          kit.splash(0, 0, 36 + Math.sin(t * 12) * 4, 34, AMBER, 0.55, 3);
          kit.shape((c) => c.arc(0, 0, 21, 0, 7), GOLD, 2.6);
          g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(-7, -7, 5, 0, 7); g.fill();
        } else {
          g.rotate(it.a);
          g.scale(it.size, it.size);
          if (it.kind === "crab") { if (it.cut) g.rotate(Math.PI); drawCrab(0, 0, 1); }
          else if (it.kind === "puffer") { if (it.cut) g.scale(1.4, 1.4); drawPuffer(); }
          else if (!it.cut) {
            if (cfg.night) kit.splash(0, 0, 34, 26, "#7fe0d0", 0.4, 6);
            if (cfg.gold) kit.splash(0, 0, 34, 26, AMBER, 0.6, 2);
            FOOD[it.kind]();
            if (it.hp > 1) kit.text("2", 0, -2, 18);
            if (it.kind === "clam" && it.size > 1 && it.hp === 1) kit.line([[-14, -8], [0, 2], [8, -10], [14, 6]], 2.6);
          } else {
            // Two halves drift apart along the cut.
            const k = Math.min(1, (t - it.cut) * 3);
            g.rotate(it.angle - it.a);
            for (const d of [-1, 1]) {
              g.save(); g.translate(0, d * 18 * k); g.rotate(d * 0.5 * k);
              g.beginPath(); g.rect(-50, d < 0 ? -50 : 0, 100, 50); g.clip();
              FOOD[it.kind]();
              g.restore();
            }
          }
        }
        g.restore();
      }
      if (gull) {
        const { x, y, d } = gull, flap = Math.sin(gull.t * 14) * 12;
        g.save(); g.translate(x, y); g.scale(d, 1); if (gull.hit) g.rotate(gull.t * 9);
        kit.shape((c) => c.ellipse(0, 0, 22, 11, 0, 0, 7), "#fbf5e6", 2.4);
        kit.shape((c) => { c.moveTo(-8, -4); c.quadraticCurveTo(-14, -26 - flap, 12, -8); }, "#c9c4b8", 2.2, INK, { flat: true });
        kit.shape((c) => c.arc(21, -6, 8, 0, 7), "#fbf5e6", 2);
        kit.shape((c) => { c.moveTo(28, -8); c.lineTo(40, -4); c.lineTo(28, -2); c.closePath(); }, AMBER, 1.4);
        g.fillStyle = INK; g.beginPath(); g.arc(23, -8, 1.8, 0, 7); g.fill();
        if (gull.loot) { g.translate(34, 8); g.scale(0.55, 0.55); FOOD[gull.loot](); }
        g.restore();
      }
      if (dogs > 0) {
        const dx = ((2.4 - dogs) / 2.4) * (W + 200) - 60;
        drawDog(dx, h * 0.5 + Math.abs(Math.sin(t * 11)) * -50, 2.2);
        drawDog(dx - 80, h * 0.7 + Math.abs(Math.cos(t * 11)) * -50, 2);
      }
      for (const s of ink) kit.splash(s.x, s.y + s.t * 18, 70, 56, "#35586b", 0.8 * Math.min(1, (1.8 - s.t)), 12);
      if (trail.length > 1) {
        const loot = LOOT.find((i) => i.id === save.trail);
        const w = cutlass > 0 ? 22 : heroIs("toro") ? 8 : 5;
        for (let i = 1; i < trail.length; i += 1) {
          const color = cutlass > 0 || (loot && loot.color === "rainbow") ? RAINBOW[i % RAINBOW.length] : loot ? loot.color : INK;
          g.strokeStyle = color; g.lineCap = "round"; g.lineWidth = w * (i / trail.length) + 1.5;
          g.beginPath(); g.moveTo(trail[i - 1].x, trail[i - 1].y); g.lineTo(trail[i].x, trail[i].y); g.stroke();
        }
      }
      if (freeze > 0) { g.fillStyle = "rgba(120,180,220,.18)"; g.fillRect(-20, -20, W + 40, h + 40); }
    };
    return S;
  }

  function sliceScene(l) {
    const cfg = Object.assign({}, l);
    const field = slicer(cfg);
    let t = 0, lantern = { x: W / 2, y: H() * 0.5 }, ended = 0;
    return pauseable(l, {
      music: l.night ? 96 : 118,
      field,
      get time() { return t; },
      update(dt) {
        t += dt;
        cfg.winding = t >= l.time;
        field.update(dt);
        if (input.down) lantern = { x: input.x, y: input.y };
        if (t >= l.time) {
          ended += dt;
          if (ended > 0.4 && (field.items.length === 0 || ended > 3)) (SHUCK ? shuckEnd : (s) => finish(l, s))(field.score);
        }
      },
      draw() {
        const h = H();
        kit.paper(l.night ? "#5d6b78" : "#f5ebd3");
        kit.splash(W / 2, h * 0.08, W * 0.75, h * 0.1, l.night ? "#1f2f42" : "#9cc3c9", 0.65, 14);
        kit.shape((c) => c.rect(-6, h * 0.2, W + 12, h * 0.13), l.night ? "#1f2f42" : "#2f6f8f", 2);
        for (let i = 0; i < 5; i += 1) { const x = (((i * 0.23 + clock * 0.02) % 1.2) - 0.1) * W; kit.line([[x, h * 0.25], [x + 12, h * 0.245], [x + 24, h * 0.25]], 1.5, PAPER); }
        kit.shape((c) => { c.moveTo(-10, h * 0.33); c.quadraticCurveTo(W * 0.3, h * 0.29, W * 0.6, h * 0.34); c.quadraticCurveTo(W * 0.85, h * 0.37, W + 10, h * 0.32); c.lineTo(W + 10, h + 10); c.lineTo(-10, h + 10); c.closePath(); }, l.sea, 2.4, INK, { flat: true });
        if (l.night) { kit.shape((c) => c.arc(60, h * 0.1, 22, 0, 7), "#fbf5e6", 2); }
        else kit.splash(W * 0.2, h * 0.09, 28, 26, "#e0b04a", 0.85, 3);
        drawHero(save.hero, 44, h - 56, 1.15, field.streak > 4 ? "grin" : "calm");
        if (l.night) {
          const r = g.createRadialGradient(lantern.x, lantern.y, 60, lantern.x, lantern.y, 230);
          r.addColorStop(0, "rgba(10,16,30,0)"); r.addColorStop(1, "rgba(10,16,30,.88)");
          g.fillStyle = r; g.fillRect(-20, -20, W + 40, h + 40);
        }
        field.draw();
        kit.text(String(field.score), 14, 30, 32, { align: "left" });
        if (field.streak > 2) kit.text(`${field.streak} in a row`, 14, 56, 15, { align: "left", italic: true });
        const left = Math.max(0, 1 - t / l.time);
        kit.shape((c) => c.rect(W / 2 - 62, 20, 124, 14), PAPER, 2);
        g.fillStyle = left < 0.2 ? RED : TEAL; g.fillRect(W / 2 - 59, 23, 118 * left, 8);
        if (t < 3.5) kit.text(l.tip, W / 2, h * 0.42, l.tip.length > 36 ? 17 : 20);
      },
    });
  }

  // ---------- The Fort: slingshot cannon vs. ships ----------
  // Ships are little grids of blocks. Knock out a block and whatever sat on it falls.
  const BW = 30, BH = 28;
  const TYPES = { wood: { hp: 2, pts: 50 }, crate: { hp: 1, pts: 50 }, keg: { hp: 1, pts: 100 }, pirate: { hp: 1, pts: 250 }, sail: { hp: 1, pts: 75 }, ghost: { hp: 1, pts: 300 } };
  // Columns listed bottom to top.
  const FLEETS = {
    row: [
      { x: 188, cols: [["wood", "pirate"], ["wood", "crate", "pirate"]] },
      { x: 306, cols: [["wood", "crate"], ["wood", "pirate"]] },
    ],
    sloop: [
      { x: 166, cols: [["wood", "crate", "pirate"], ["wood", "keg", "sail", "sail"], ["wood", "pirate"]] },
      { x: 290, cols: [["wood", "pirate"], ["wood", "wood", "crate", "pirate"], ["wood", "keg"]] },
    ],
    ghost: [
      { x: 158, ghost: true, cols: [["wood", "ghost"], ["wood", "keg", "crate", "ghost"]] },
      { x: 258, ghost: true, cols: [["wood", "crate", "ghost"], ["wood", "wood", "sail", "sail"], ["wood", "keg", "ghost"]] },
    ],
  };
  function fortScene(l) {
    const waves = l.waves.slice();
    let wave = null, field = null, cfg = null, waveT = 0, t = 0;
    let score = 0, ammo = 0, anchor = null, pull = null, reload = 0, triple = false, bubble = null;
    let ships = [], balls = [], kraken = null, settle = 0, banner = "", bannerT = 0, nextBubble = 5;
    const water = () => H() * 0.8;
    const muzzle = () => ({ x: 62, y: water() - 128 });
    const G = () => 620;
    const launchVel = (p) => {
      let vx = p.x * 6, vy = p.y * 6;
      const m = Math.hypot(vx, vy), max = 760;
      if (m > max) { vx *= max / m; vy *= max / m; }
      return { vx, vy };
    };
    function startWave() {
      wave = waves.shift(); waveT = 0; settle = 0; balls = []; ships = []; kraken = null; field = null; bubble = null;
      anchor = null; pull = null; nextBubble = 4;
      if (wave === "sushi") {
        cfg = { food: ["maki", "fish", "nigiri"], puffer: 0.1, gap: 0.6 };
        field = slicer(cfg);
        banner = "SUSHI BREAK! Slice!";
      } else if (wave === "kraken") {
        kraken = { x: 268, hp: 12, hit: 0, sink: 0 };
        ammo = 20 + (heroIs("captain") ? 2 : 0);
        banner = "THE KRAKEN!";
        tone(70, 1.4, "sawtooth", 0.09, 40);
      } else {
        ships = FLEETS[wave].map((f, i) => ({
          x: f.x, ghost: f.ghost, offset: W, delay: i * 0.25,
          blocks: f.cols.flatMap((col, c) => col.map((type, row) => ({ c, row, y: row * BH, vy: 0, type, hp: TYPES[type].hp, dead: false }))),
          cols: f.cols.length,
        }));
        ammo = l.balls + (heroIs("captain") ? 2 : 0);
        banner = wave === "ghost" ? "THE GHOST FLEET!" : "PIRATES AHOY!";
      }
      bannerT = 2;
    }
    const blockXY = (s, b) => ({ x: s.x + s.offset + b.c * BW, y: water() - 18 - b.y - BH });
    const targets = () => ships.reduce((n, s) => n + s.blocks.filter((b) => !b.dead && (b.type === "pirate" || b.type === "ghost")).length, 0);
    function destroy(s, b) {
      if (b.dead) return;
      b.dead = true;
      const p = blockXY(s, b), cx = p.x + BW / 2, cy = p.y + BH / 2;
      score += TYPES[b.type].pts;
      if (b.type === "pirate" || b.type === "ghost") { kit.pop(pick(["ARRR!", "OVERBOARD!", "YIKES!", "MY HAT!"]), cx, cy - 24, RED, 22); tone(700, 0.35, "square", 0.05, 120); }
      kit.burst(cx, cy, b.type === "keg" ? AMBER : "#8a6a3a", 9, 230, 600);
      kit.jolt(4); SFX.shatter();
      if (b.type === "keg") {
        kit.pop("KABOOM!", cx, cy - 30, RED, 36); kit.jolt(16); SFX.thud(); SFX.splash();
        kit.burst(cx, cy, RED, 18, 360, 300);
        for (const o of s.blocks) {
          const q = blockXY(s, o);
          if (!o.dead && Math.hypot(q.x - p.x, q.y - p.y) < 48) destroy(s, o);
        }
      }
    }
    function fire() {
      const m = muzzle(), v = launchVel(pull);
      const spread = triple ? [-0.09, 0, 0.09] : [0];
      for (const a of spread) {
        balls.push({ x: m.x, y: m.y, vx: v.vx * Math.cos(a) - v.vy * Math.sin(a), vy: v.vx * Math.sin(a) + v.vy * Math.cos(a), power: 3, hit: new Set() });
      }
      triple = false; ammo -= 1; reload = 0.55;
      kit.jolt(7); SFX.thud(); kit.burst(m.x + 10, m.y, "#efe6d0", 8, 140, -150);
    }
    function nextOrEnd() {
      score += Math.max(0, ammo) * 150;
      if (waves.length) startWave(); else finish(l, score);
    }

    startWave();
    return pauseable(l, {
      music: 124,
      get state() { return { wave, ships, kraken, ammo, score, field, targets: targets(), muzzle: muzzle(), water: water() }; },
      update(dt) {
        t += dt; waveT += dt; reload = Math.max(0, reload - dt); bannerT = Math.max(0, bannerT - dt);
        if (field) {
          cfg.winding = waveT > 14;
          field.update(dt);
          if (waveT > 14 && (field.items.length === 0 || waveT > 17)) { score += field.score; nextOrEnd(); }
          return;
        }
        for (const s of ships) {
          if (s.delay > 0) s.delay -= dt; else s.offset = Math.max(0, s.offset - dt * (60 + s.offset * 2.2));
          // Settle stacked blocks.
          for (let c = 0; c < s.cols; c += 1) {
            let floor = 0;
            for (const b of s.blocks.filter((q) => q.c === c && !q.dead).sort((a, z) => a.row - z.row)) {
              if (b.y > floor) {
                b.vy += 700 * dt; b.y -= b.vy * dt;
                if (b.y <= floor) {
                  const fell = b.vy; b.y = floor; b.vy = 0;
                  // A hard landing knocks out pirates and smashes crates.
                  if (fell > 150 && b.type !== "wood") destroy(s, b); else SFX.thud();
                }
              }
              if (!b.dead) floor = b.y + BH;
            }
          }
        }
        // A floating bottle: hit it for three cannonballs at once.
        nextBubble -= dt;
        if (!bubble && !triple && nextBubble <= 0) bubble = { x: W + 30, y: H() * rand(0.2, 0.34) };
        if (bubble) { bubble.x -= 34 * dt; if (bubble.x < -40) { bubble = null; nextBubble = 7; } }

        if (input.justDown) anchor = { x: input.x, y: input.y };
        if (input.down && anchor) pull = { x: anchor.x - input.x, y: anchor.y - input.y };
        if (input.justUp) {
          // A quick flick can arrive in one frame, so measure from the release point.
          if (anchor) pull = { x: anchor.x - input.x, y: anchor.y - input.y };
          if (anchor && pull && Math.hypot(pull.x, pull.y) > 24 && reload <= 0 && ammo > 0) fire();
          anchor = null; pull = null;
        }
        if (kraken) {
          kraken.x = 262 + Math.sin(waveT * 0.9) * 62;
          kraken.hit = Math.max(0, kraken.hit - dt);
          if (kraken.hp <= 0) kraken.sink += dt;
        }
        for (const b of balls) {
          const steps = 4;
          for (let i = 0; i < steps && !b.gone; i += 1) {
            const sdt = dt / steps;
            b.vy += G() * sdt; b.x += b.vx * sdt; b.y += b.vy * sdt;
            if (bubble && Math.hypot(b.x - bubble.x, b.y - bubble.y) < 34) {
              bubble = null; nextBubble = 9; triple = true; ammo += 1;
              kit.pop("TRIPLE SHOT!", W / 2, H() * 0.28, GOLD, 32); SFX.star();
            }
            for (const s of ships) {
              for (const o of s.blocks) {
                if (o.dead || b.hit.has(o) || b.gone) continue;
                const p = blockXY(s, o);
                if (b.x > p.x - 9 && b.x < p.x + BW + 9 && b.y > p.y - 9 && b.y < p.y + BH + 9) {
                  b.hit.add(o); o.hp -= 1; b.power -= 1; b.vx *= 0.72; b.vy *= 0.72;
                  if (o.hp <= 0) destroy(s, o);
                  else { b.power = 0; kit.pop("CRACK!", p.x, p.y - 8, INK, 18); kit.burst(b.x, b.y, "#8a6a3a", 5, 160, 600); SFX.thud(); }
                  if (b.power <= 0) b.gone = true;
                }
              }
            }
            if (kraken && kraken.hp > 0 && !b.gone && Math.hypot(b.x - kraken.x, (b.y - (water() - 78)) * 0.85) < 62) {
              b.gone = true; kraken.hp -= 1; kraken.hit = 0.35; score += 200;
              kit.pop(kraken.hp <= 0 ? "BEGONE, BEAST!" : pick(["BONK!", "SPLAT!", "BOOP!"]), kraken.x, water() - 160, RED, 30);
              kit.burst(b.x, b.y, TEAL, 14, 260, 500); kit.jolt(10); SFX.good(); SFX.thud();
              if (kraken.hp <= 0) { score += 1000; SFX.star(); }
            }
            if (b.y > water() - 4 && !b.gone) { b.gone = true; kit.burst(b.x, water(), "#efe6d0", 8, 150, 700); SFX.splash(); }
            if (b.x > W + 40) b.gone = true;
          }
        }
        balls = balls.filter((b) => !b.gone);
        // Wave over? Either everyone is overboard or the powder is gone.
        const cleared = kraken ? kraken.hp <= 0 && kraken.sink > 1.4 : targets() === 0 && ships.every((s) => s.offset === 0);
        const spent = ammo <= 0 && balls.length === 0 && (!kraken || kraken.hp > 0);
        if (cleared || spent) {
          settle += dt;
          if (settle > 0.2 && settle - dt <= 0.2) {
            banner = cleared ? (kraken ? "THE FORT STANDS!" : "ALL OVERBOARD!") : "Out of powder! They flee anyway.";
            bannerT = 2;
          }
          if (settle > 1.8) nextOrEnd();
        } else settle = 0;
      },
      draw() {
        const h = H(), wy = water();
        const dark = wave === "ghost" || wave === "kraken";
        kit.paper(dark ? "#b9b6ad" : "#f5ebd3");
        kit.splash(W * 0.5, h * 0.12, W * 0.8, h * 0.14, dark ? "#6d7478" : "#9cc3c9", 0.7, 29);
        kit.shape((c) => c.rect(-6, wy, W + 12, h - wy + 10), dark ? "#35586b" : "#2f6f8f", 2.4);
        if (field) { field.draw(); }
        for (const s of ships) {
          const x = s.x + s.offset, width = s.cols * BW;
          g.save(); if (s.ghost) g.globalAlpha = 0.9;
          kit.shape((c) => { c.moveTo(x - 16, wy - 18); c.lineTo(x + width + 16, wy - 18); c.quadraticCurveTo(x + width + 4, wy + 10, x + width - 10, wy + 10); c.lineTo(x + 10, wy + 10); c.closePath(); }, s.ghost ? "#2b2620" : "#7a5634", 2.6);
          for (const b of s.blocks) {
            if (b.dead) continue;
            const p = blockXY(s, b), cx = p.x + BW / 2, cy = p.y + BH / 2;
            if (b.type === "keg") { kit.shape((c) => c.ellipse(cx, cy, 13, 14, 0, 0, 7), RED, 2.2); kit.line([[cx - 12, cy - 5], [cx + 12, cy - 5]], 2); kit.line([[cx - 12, cy + 6], [cx + 12, cy + 6]], 2); kit.text("!", cx, cy + 1, 16); }
            else if (b.type === "pirate" || b.type === "ghost") {
              const gh = b.type === "ghost";
              kit.shape((c) => c.arc(cx, cy + 2, 13, 0, 7), gh ? "#dff2ee" : "#fbf5e6", 2.4);
              kit.face(cx, cy + 3, 0.62, gh ? "shock" : "angry");
              kit.shape((c) => { c.moveTo(cx - 18, cy - 7); c.quadraticCurveTo(cx, cy - 28, cx + 18, cy - 7); c.quadraticCurveTo(cx, cy - 13, cx - 18, cy - 7); }, gh ? TEAL : INK, 1.8);
            } else if (b.type === "sail") { kit.shape((c) => c.rect(p.x + 1, p.y + 1, BW - 2, BH - 2), s.ghost ? "#2b2620" : "#fbf5e6", 2.2); kit.line([[cx, p.y], [cx, p.y + BH]], 2.4, s.ghost ? PAPER : INK); }
            else {
              kit.shape((c) => c.rect(p.x + 1, p.y + 1, BW - 2, BH - 2), b.type === "wood" ? "#8a6a3a" : "#c9b48c", 2.4);
              if (b.type === "crate") kit.line([[p.x + 3, p.y + 3], [p.x + BW - 3, p.y + BH - 3]], 2);
              else { kit.line([[p.x + 3, cy], [p.x + BW - 3, cy]], 1.6); if (b.hp < 2) kit.line([[p.x + 6, p.y + 4], [cx, cy], [p.x + 12, p.y + BH - 4]], 2.4); }
            }
          }
          g.restore();
        }
        if (kraken) {
          const kx = kraken.x, ky = wy - 66 + kraken.sink * 90 + Math.sin(t * 2) * 6;
          for (const d of [-1, 1]) for (const k of [0, 1]) {
            const bx = kx + d * (50 + k * 26), pts = [];
            for (let i = 0; i <= 6; i += 1) pts.push([bx + Math.sin(i * 0.9 + t * 3 + k + d) * 11 + d * i * 2, wy + 6 - i * (15 - k * 3) + kraken.sink * 90]);
            kit.line(pts, 12 - k * 3, TEAL);
          }
          kit.shape((c) => { c.moveTo(kx - 58, ky + 60); c.quadraticCurveTo(kx - 72, ky - 74, kx, ky - 78); c.quadraticCurveTo(kx + 72, ky - 74, kx + 58, ky + 60); c.closePath(); }, kraken.hit > 0 ? "#c4452e" : "#1f6f6b", 3);
          kit.face(kx, ky - 14, 2.4, kraken.hit > 0 ? "shock" : "angry");
          kit.shape((c) => c.rect(W / 2 - 80, 62, 160, 14), PAPER, 2);
          g.fillStyle = RED; g.fillRect(W / 2 - 77, 65, 154 * Math.max(0, kraken.hp / 12), 8);
        }
        // The Fort wall, your cannon, and you.
        if (!field) {
          kit.shape((c) => c.rect(-8, wy - 96, 82, h - wy + 106), "#9a917e", 3);
          for (let y = wy - 74; y < h; y += 22) kit.line([[0, y], [72, y]], 1.4);
          for (const x of [-4, 30, 58]) kit.shape((c) => c.rect(x, wy - 112, 17, 18), "#9a917e", 2.4);
          drawHero(save.hero, 24, wy - 132, 0.9, "grin");
          const m = muzzle(), ang = pull ? Math.atan2(pull.y, Math.max(1, pull.x)) : -0.5;
          g.save(); g.translate(m.x, m.y + 4); g.rotate(ang);
          kit.shape((c) => { c.moveTo(-20, -12); c.lineTo(22, -9); c.lineTo(22, 9); c.lineTo(-20, 12); c.closePath(); }, INK, 2.4, PAPER);
          g.restore();
          kit.shape((c) => c.arc(m.x - 6, m.y + 20, 12, 0, 7), "#7a5634", 2.6);
          if (pull && Math.hypot(pull.x, pull.y) > 12) {
            const v = launchVel(pull);
            let x = m.x, y = m.y, vx = v.vx, vy = v.vy;
            g.fillStyle = triple ? GOLD : INK;
            for (let i = 0; i < 16; i += 1) { for (let k = 0; k < 3; k += 1) { vy += G() * 0.017; x += vx * 0.017; y += vy * 0.017; } if (y > wy) break; g.beginPath(); g.arc(x, y, 3.6 - i * 0.12, 0, 7); g.fill(); }
          } else if (waveT < 6 && l.n === 3) {
            const k = (waveT * 0.8) % 1;
            kit.line([[200, h * 0.45], [200 - 70 * k, h * 0.45 + 40 * k]], 4, "rgba(29,26,22,.5)");
            kit.shape((c) => c.arc(200 - 70 * k, h * 0.45 + 40 * k, 13, 0, 7), "rgba(251,245,230,.8)", 2.4);
            kit.text("pull back & let go", 195, h * 0.52, 18, { italic: true });
          }
        }
        if (bubble) {
          kit.shape((c) => c.arc(bubble.x, bubble.y, 24, 0, 7), GOLD, 2.6);
          kit.text("×3", bubble.x, bubble.y + 1, 22);
        }
        for (const b of balls) kit.shape((c) => c.arc(b.x, b.y, 9, 0, 7), INK, 1.8, PAPER);
        kit.text(String(score + (field ? field.score : 0)), 14, 30, 32, { align: "left" });
        if (!field) {
          for (let i = 0; i < ammo; i += 1) { g.fillStyle = INK; g.beginPath(); g.arc(20 + (i % 11) * 17, h - 24 - Math.floor(i / 11) * 17, 7, 0, 7); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 1.5; g.stroke(); }
          if (triple) kit.text("TRIPLE SHOT READY", W / 2, h * 0.14, 20, { color: RED });
        }
        if (bannerT > 0) kit.text(banner, W / 2, h * 0.4, banner.length > 22 ? 20 : 32, { color: RED });
        else if (waveT < 7 && !field && l.waves.length === 1) kit.text(l.tip, W / 2, h * 0.24, l.tip.length > 36 ? 16 : 18);
      },
    });
  }

  // ---------- Happy Hour Shuck ----------
  const SHUCK_ROUND = { n: 0, name: "Mollusk Melee", kind: "slice", food: ["oyster"], crab: 0.15, gap: 0.78, time: 45, pearls: 1, tip: "Swipe the oysters. Not the crabs!", sea: "#9cc3c9" };
  const RANKS = [[1600, "Oyster legend"], [1000, "Shucks like a regular"], [500, "Respectable shucker"], [0, "Fresh off the boat"]];
  const story = () => { count.event("shuck-to-story"); location.href = "../tales/"; };
  function shuckStart() { count.event("shuck-start"); go(sliceScene(SHUCK_ROUND)); }
  function shuckTitle() {
    return {
      music: 112,
      update() { tapButtons(); },
      draw() {
        const h = H(), t = performance.now() / 1000;
        const hop = Math.abs(Math.sin(t * 3.2)) * 14;
        kit.paper("#f5ebd3");
        kit.splash(W / 2, h * 0.16, 185 + Math.sin(t * 2) * 8, h * 0.11, "#9cc3c9", 0.65, 4);
        kit.text("MOLLUSK", W / 2, h * 0.11 + Math.sin(t * 2.4) * 4, 46);
        kit.text("MELEE", W / 2, h * 0.19 + Math.sin(t * 2.4 - 0.9) * 4, 56 + Math.max(0, Math.sin(t * 4)) * 4, { color: RED });
        kit.text("A Tempest Game", W / 2, h * 0.255, 16, { italic: true });
        drawHero("toro", W / 2 + Math.sin(t * 1.6) * 6, h * 0.38 - Math.abs(Math.sin(t * 3.2)) * 6, Math.min(1.6, h / 460));
        g.save(); g.translate(W / 2 - 90, h * 0.53 - hop); g.rotate(Math.sin(t * 6.4) * 0.18); FOOD.oyster(); g.restore();
        drawCrab(W / 2 + 90 + Math.sin(t * 5) * 14, h * 0.53 - Math.abs(Math.cos(t * 5)) * 5, 1);
        // oysters drifting up the sides
        for (let i = 0; i < 4; i += 1) {
          const u = (t * 0.11 + i * 0.27) % 1;
          g.save(); g.globalAlpha = 0.55; g.translate((i % 2 ? W - 26 : 26) + Math.sin(t + i) * 8, h * (1.05 - u * 1.1)); g.rotate(t * (i % 2 ? 1 : -1)); g.scale(0.55, 0.55); FOOD.oyster(); g.restore();
        }
        kit.text("yes!", W / 2 - 90, h * 0.58, 17, { color: TEAL });
        kit.text("NO!", W / 2 + 90, h * 0.58, 17, { color: RED });
        kit.text("45 seconds. Swipe to shuck.", W / 2, h * 0.64, 19);
        if (save.best[0]) kit.text(`Your best: ${save.best[0]}`, W / 2, h * 0.69, 16, { italic: true });
        button(W / 2 - 100, h * 0.73, 200, 62, "SHUCK!", shuckStart, { size: 30, fill: "#f6d98c" });
        button(W / 2 - 100, h * 0.73 + 78, 200, 44, "The pirate story", story, { size: 17 });
        muteButton();
      },
    };
  }
  function shuckEnd(score) {
    const record = !!save.best[0] && score > save.best[0];
    save.best[0] = Math.max(score, save.best[0] || 0);
    persist();
    count.event("shuck-finished");
    const rank = RANKS.find(([min]) => score >= min)[1];
    let t0 = 0;
    go({
      update(dt) { t0 += dt; if (t0 > 0.8) tapButtons(); },
      draw() {
        const h = H();
        kit.paper("#f5ebd3");
        kit.text("Last call!", W / 2, h * 0.12, 38, { color: RED });
        kit.text(String(score), W / 2, h * 0.26, 76);
        kit.text("points", W / 2, h * 0.33, 18, { italic: true });
        kit.text(rank, W / 2, h * 0.42, 28);
        drawHero("toro", W / 2, h * 0.54, 1.4);
        kit.text(record ? "NEW BEST!" : `Your best: ${save.best[0]}`, W / 2, h * 0.65, 18, { color: record ? TEAL : INK });
        button(W / 2 - 100, h * 0.72, 200, 60, "Again!", shuckStart, { size: 28, fill: "#f6d98c" });
        button(W / 2 - 100, h * 0.72 + 76, 200, 44, "The pirate story", story, { size: 17 });
      },
    });
  }

  // ---------- Loop ----------
  function frame(dt) {
    clock += dt;
    M.tick(clock);
    M.decay(dt);
    scene.update(dt);
    input.justDown = false; input.justUp = false; input.path.length = 0;
    buttons = [];
    g.save();
    const j = M.jolt();
    if (j.mag > 0) g.translate(rand(-j.mag, j.mag) * 0.5, rand(-j.mag, j.mag) * 0.5);
    scene.draw();
    M.drawBits(dt);
    for (const p of kit.pops) {
      p.t += dt;
      g.globalAlpha = clamp((1.1 - p.t) * 3, 0, 1);
      kit.text(p.str, p.x, p.y - p.t * 30, p.size * Math.min(1, 0.6 + p.t * 4), { color: p.color });
    }
    g.globalAlpha = 1;
    kit.pops = kit.pops.filter((p) => p.t < 1.1);
    g.restore();
  }
  let prev = null, manual = false;
  function loop(now) {
    if (manual) return;
    const dt = prev === null ? 0.016 : Math.min(0.05, (now - prev) / 1000);
    prev = now;
    frame(dt);
    requestAnimationFrame(loop);
  }
  count.start();
  if (SHUCK && /[?&]hh\b/.test(location.search)) count.event("scan-happy-hour-card");
  go(SHUCK ? shuckTitle() : save.hero ? mapScene() : heroScene());
  requestAnimationFrame(loop);

  // Test hook, only on a developer's own machine: step the game clock by hand.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.__melee = {
      LEVELS, save, input,
      shuck: shuckStart,
      manual() { manual = true; },
      step(sec) { for (let i = 0; i < Math.round(sec * 60); i += 1) frame(1 / 60); },
      play(n) { const l = LEVELS[n - 1]; go(l.kind === "slice" ? sliceScene(l) : fortScene(l)); },
      get scene() { return scene; },
    };
  }
})();

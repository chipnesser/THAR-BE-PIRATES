/* Tempest Tales chapter engine.
   Owns everything chapters share: screens, input, the ghost-finger hint, timer,
   stars, end cards, saving and sound. A chapter only defines its one verb and art.

   Chapter shape (registered with Tales.register):
   {
     id, act, actName, title, verb, hint: "swipe" | "tap" | "drag" | "hold",
     hintText, log, cliffhanger, duration (seconds),
     quips: [[0-star lines], [1-star], [2-star], [3-star]],
     create(api) -> { update(dt, input), draw(g, t), result() -> { score: 0..1, stat }, done? }
   }
*/
(function () {
  "use strict";

  const SAVE_KEY = "tempestTales.v1";
  const CONFIG = {
    // Optional line on the act-complete card, e.g. "Show your server for a Tempest sticker".
    perkText: "",
    starThresholds: [0.3, 0.6, 0.85],
    hintSeconds: 3.2,
  };

  const chapters = [];
  const $ = (id) => document.getElementById(id);

  // ---------- Save ----------
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
      return { name: data.name || "", stars: data.stars || {}, last: data.last || 0, sound: !!data.sound };
    } catch (e) {
      return { name: "", stars: {}, last: 0, sound: false };
    }
  }
  let save = load();
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode: play on */ }
  }

  // ---------- Pirate names ----------
  const TITLES = ["Barnacle", "Two-Pint", "Salty", "Long-Shuck", "Bilge-Water", "Mad", "One-Eyed", "Gentleman",
    "Briny", "Scurvy", "Half-Shell", "Dread", "Lucky", "Foghorn", "Peg-Leg", "Calamity", "Gin-Soaked", "Silver-Tongued",
    "Squall", "Cutlass", "Tidewater", "Rum-Runner", "Kraken-Bait", "Hardtack"];
  const NAMES = ["Steve", "Reyes", "Kevin", "Morgan", "Dana", "Chad", "Pat", "Riley", "Marco", "Jules", "Tony", "Sam",
    "Brock", "Nikki", "Ike", "Jo", "Duncan", "Bea", "Gus", "Lars", "Rosa", "Murphy", "Theo", "Dex"];
  const pick = (list) => list[(Math.random() * list.length) | 0];
  function rollName() { return `${pick(TITLES)} ${pick(NAMES)}`; }

  // ---------- Sound (off by default; the bar is loud) ----------
  let audio = null;
  function tone(freq, dur = 0.12, type = "triangle", vol = 0.06, slide = null) {
    if (!save.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const t = audio.currentTime;
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* no audio */ }
  }
  const SFX = {
    good: () => tone(660, 0.1, "triangle", 0.05, 880),
    bad: () => tone(160, 0.25, "sawtooth", 0.06, 70),
    thud: () => tone(110, 0.2, "square", 0.07, 55),
    beat: () => tone(220, 0.06, "sine", 0.04),
    splash: () => tone(900, 0.25, "sawtooth", 0.025, 200),
    star: () => tone(784, 0.18, "triangle", 0.06, 1175),
  };
  function haptic(ms = 18) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* none */ } }

  // ---------- Canvas ----------
  const canvas = $("game");
  const g = canvas.getContext("2d");
  const view = { w: 360, h: 640, dpr: 1 };
  function resize() {
    const rect = canvas.getBoundingClientRect();
    view.w = Math.max(1, rect.width);
    view.h = Math.max(1, rect.height);
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  }

  // Paper grain, generated once per size.
  let grain = null;
  function makeGrain() {
    grain = document.createElement("canvas");
    grain.width = 160; grain.height = 160;
    const c = grain.getContext("2d");
    const img = c.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 120 + Math.random() * 60;
      img.data[i] = v; img.data[i + 1] = v * 0.9; img.data[i + 2] = v * 0.7;
      img.data[i + 3] = Math.random() < 0.5 ? 10 : 0;
    }
    c.putImageData(img, 0, 0);
  }

  // ---------- Drawing kit (woodcut look: cream paper, heavy ink lines) ----------
  const INK = "#1d1a16", PAPER = "#f1e6cc";
  const kit = {
    INK, PAPER, PAPER2: "#e6d6b2", RED: "#b8402a", TEAL: "#1f6f6b", GOLD: "#c8962e",
    paper(color = PAPER) {
      g.fillStyle = color;
      g.fillRect(0, 0, view.w, view.h);
      if (!grain) makeGrain();
      g.fillStyle = g.createPattern(grain, "repeat");
      g.fillRect(0, 0, view.w, view.h);
    },
    // Fill + ink outline for any path builder.
    shape(build, fill = PAPER, line = 3, stroke = INK) {
      g.beginPath(); build(g);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (line) { g.lineWidth = line; g.strokeStyle = stroke; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); }
    },
    // Engraving-style hatching inside a rectangle.
    hatch(x, y, w, h, gap = 6, alpha = 0.35, angle = 1) {
      g.save();
      g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.strokeStyle = `rgba(29,26,22,${alpha})`; g.lineWidth = 1.2;
      g.beginPath();
      for (let i = -h; i < w + h; i += gap) { g.moveTo(x + i, y); g.lineTo(x + i - h * angle, y + h); }
      g.stroke(); g.restore();
    },
    text(str, x, y, size = 20, opts = {}) {
      g.save();
      g.font = `${opts.italic ? "italic " : ""}${opts.weight || 700} ${size}px Georgia, "Times New Roman", serif`;
      g.textAlign = opts.align || "center";
      g.textBaseline = opts.baseline || "middle";
      if (opts.outline !== false) { g.lineWidth = Math.max(3, size / 6); g.strokeStyle = opts.outlineColor || PAPER; g.strokeText(str, x, y); }
      g.fillStyle = opts.color || INK;
      g.fillText(str, x, y);
      g.restore();
    },
    vignette(strength = 0.35) {
      const r = g.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * 0.3, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.75);
      r.addColorStop(0, "rgba(29,26,22,0)");
      r.addColorStop(1, `rgba(29,26,22,${strength})`);
      g.fillStyle = r; g.fillRect(0, 0, view.w, view.h);
    },
    // Floating feedback words ("SPLASH!", "HEAVE!").
    pops: [],
    pop(str, x, y, color = INK, size = 26) { kit.pops.push({ str, x, y, color, size, t: 0 }); },
  };

  // ---------- Input ----------
  // Per frame: taps, swipes, holding state and finger position, in canvas coordinates.
  const input = { down: false, x: 0, y: 0, justDown: false, justUp: false, taps: [], swipes: [] };
  let touchStart = null;
  function local(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function onDown(e) {
    if (state !== "play") return;
    e.preventDefault();
    const p = local(e);
    input.down = true; input.justDown = true; input.x = p.x; input.y = p.y;
    touchStart = { x: p.x, y: p.y, t: performance.now(), id: e.pointerId, swiped: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
  }
  function onMove(e) {
    if (state !== "play" || !input.down) return;
    const p = local(e);
    input.x = p.x; input.y = p.y;
    // Swipes fire mid-gesture so a quick flick feels instant.
    if (touchStart && !touchStart.swiped) {
      const dx = p.x - touchStart.x, dy = p.y - touchStart.y;
      if (Math.hypot(dx, dy) > 28 && performance.now() - touchStart.t < 400) {
        touchStart.swiped = true;
        input.swipes.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
      }
    }
  }
  function onUp(e) {
    if (state !== "play") return;
    const p = local(e);
    if (touchStart && !touchStart.swiped && performance.now() - touchStart.t < 350 && Math.hypot(p.x - touchStart.x, p.y - touchStart.y) < 24) {
      input.taps.push({ x: p.x, y: p.y });
    }
    input.down = false; input.justUp = true; touchStart = null;
  }
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  // Keyboard for desktop testing: arrows swipe, space taps/holds.
  window.addEventListener("keydown", (e) => {
    if (state !== "play" || e.repeat) return;
    const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
    if (map[e.key]) { input.swipes.push(map[e.key]); input.keyDir = map[e.key]; }
    if (e.key === " ") { input.taps.push({ x: view.w / 2, y: view.h / 2 }); input.down = true; input.justDown = true; }
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === " ") { input.down = false; input.justUp = true; }
    if (e.key.startsWith("Arrow")) input.keyDir = null;
  });
  function clearFrameInput() { input.justDown = input.justUp = false; input.taps.length = 0; input.swipes.length = 0; }

  // ---------- Ghost finger hint ----------
  function drawHint(ch, t) {
    if (t > CONFIG.hintSeconds) return;
    const fade = t < 0.3 ? t / 0.3 : t > CONFIG.hintSeconds - 0.5 ? (CONFIG.hintSeconds - t) / 0.5 : 1;
    const cx = view.w / 2, cy = view.h * 0.72;
    const loop = (t % 1.2) / 1.2;
    let fx = cx, fy = cy, press = false;
    if (ch.hint === "swipe") { fx = cx + Math.sin(t * 3) * view.w * 0.22; press = true; }
    else if (ch.hint === "drag") { fx = cx + Math.sin(t * 1.6) * view.w * 0.3; press = true; }
    else if (ch.hint === "tap") { press = loop < 0.25; fy = cy + (press ? 4 : 0); }
    else if (ch.hint === "hold") { press = loop < 0.7; }
    g.save();
    g.globalAlpha = Math.max(0, fade) * 0.85;
    if (press) {
      g.fillStyle = "rgba(29,26,22,.18)";
      g.beginPath(); g.arc(fx, fy - 6, 26 + (ch.hint === "hold" ? loop * 30 : 0), 0, Math.PI * 2); g.fill();
    }
    // Simple pointing finger.
    kit.shape((c) => { c.ellipse(fx, fy + 30, 17, 32, 0, 0, Math.PI * 2); }, PAPER, 3);
    kit.shape((c) => { c.ellipse(fx, fy - 4, 9, 20, 0, 0, Math.PI * 2); }, PAPER, 3);
    kit.text(ch.hintText, cx, view.h * 0.6, 22, { italic: true });
    g.restore();
  }

  // ---------- Game loop ----------
  let state = "title";
  let current = null;   // { ch, game, t }
  let last = 0;
  let resetClock = true;
  function frame(now) {
    if (resetClock) { last = now; resetClock = false; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state === "play" && current) {
      current.t += dt;
      const game = current.game;
      game.update(dt, input, current.t);
      kit.pops.forEach((p) => { p.t += dt; });
      kit.pops = kit.pops.filter((p) => p.t < 0.9);
      g.save();
      game.draw(g, current.t);
      for (const p of kit.pops) {
        g.globalAlpha = 1 - p.t / 0.9;
        kit.text(p.str, p.x, p.y - p.t * 40, p.size, { color: p.color });
      }
      g.globalAlpha = 1;
      g.restore();
      drawHint(current.ch, current.t);
      const left = Math.max(0, current.ch.duration - current.t);
      $("timerFill").style.transform = `scaleX(${left / current.ch.duration})`;
      if (game.hud) $("hudText").textContent = game.hud();
      clearFrameInput();
      if (left <= 0 || game.done) finishChapter();
    } else {
      clearFrameInput();
    }
    requestAnimationFrame(frame);
  }

  // ---------- Screens ----------
  const screens = ["title", "log", "end", "pause", "share"];
  function show(name) {
    for (const s of screens) $(s).hidden = s !== name;
    $("hud").hidden = !(name === "play" || name === "pause");
  }

  function starString(n) {
    return "★".repeat(n) + `<span class="off">${"★".repeat(3 - n)}</span>`;
  }
  function totalStars() { return Object.values(save.stars).reduce((a, b) => a + b, 0); }
  function rankFor(stars, max) {
    const r = stars / Math.max(1, max);
    if (r >= 1) return "Dread Captain";
    if (r >= 0.7) return "Quartermaster";
    if (r >= 0.4) return "Deckhand";
    return "Bilge Rat";
  }
  function nextIndex() {
    // First chapter without stars, else the last one played.
    const i = chapters.findIndex((c) => save.stars[c.id] === undefined);
    return i === -1 ? chapters.length - 1 : i;
  }

  function renderTitle() {
    $("pirateName").textContent = save.name;
    const played = Object.keys(save.stars).length;
    const lastCh = chapters.find((c) => c.id === save.last);
    $("previously").hidden = !(played && lastCh);
    if (lastCh) $("previouslyText").textContent = lastCh.cliffhanger;
    const allDone = played >= chapters.length;
    $("startBtn").textContent = played === 0 ? "Set sail" : allDone ? "Replay Act I" : `Continue: Chapter ${nextIndex() + 1}`;
    $("soundBtn").textContent = `Sound: ${save.sound ? "on" : "off"}`;
    const list = $("chapterList");
    list.innerHTML = "";
    let lastAct = null;
    chapters.forEach((c, i) => {
      if (c.act !== lastAct) {
        const head = document.createElement("li");
        head.className = "act";
        head.textContent = `Act ${c.act} · ${c.actName}`;
        list.appendChild(head);
        lastAct = c.act;
      }
      const li = document.createElement("li");
      const unlocked = i === 0 || save.stars[chapters[i - 1].id] !== undefined;
      li.className = unlocked ? "" : "locked";
      const stars = save.stars[c.id];
      li.innerHTML = `<span class="num">${i + 1}</span><button ${unlocked ? "" : "disabled"}>${c.title}</button><span class="mini">${stars === undefined ? "" : starString(stars)}</span>`;
      if (unlocked) li.querySelector("button").addEventListener("click", () => openLog(i));
      list.appendChild(li);
    });
    // Teaser for the acts not built yet.
    const next = document.createElement("li");
    next.className = "act";
    next.textContent = "Act II · The Island — next time you're in";
    list.appendChild(next);
  }

  function openLog(index) {
    const ch = chapters[index];
    current = { ch, index, game: null, t: 0 };
    $("logAct").textContent = `Act ${ch.act} · Chapter ${index + 1}`;
    $("logTitle").textContent = ch.title;
    $("logText").textContent = ch.log;
    show("log");
    state = "log";
  }

  function startChapter() {
    const ch = current.ch;
    resize();
    kit.pops = [];
    current.game = ch.create(api);
    current.t = 0;
    $("hudText").textContent = "";
    show("play");
    state = "play";
    resetClock = true;
  }

  function finishChapter() {
    state = "end";
    const { ch, index, game } = current;
    const result = game.result();
    const score = Math.max(0, Math.min(1, result.score));
    const stars = CONFIG.starThresholds.filter((x) => score >= x).length;
    const prev = save.stars[ch.id];
    save.stars[ch.id] = Math.max(prev || 0, stars);
    save.last = ch.id;
    persist();
    const isLast = index === chapters.length - 1;
    $("endEyebrow").textContent = `Chapter ${index + 1} · ${ch.title}`;
    $("endTitle").textContent = isLast ? "Act I complete" : ["Survived. Barely.", "Not bad, sailor.", "Well sailed.", "Legendary."][stars];
    $("stars").innerHTML = starString(stars);
    $("endStat").textContent = result.stat || "";
    $("endQuip").textContent = pick(ch.quips[stars]);
    $("endCliff").textContent = ch.cliffhanger;
    $("nextBtn").textContent = isLast ? "Show my captain's card" : `Next: Chapter ${index + 2}`;
    current.stars = stars;
    show("end");
    if (stars) setTimeout(SFX.star, 150);
    haptic(30);
  }

  function openShare(actCard) {
    const ch = current?.ch;
    const total = totalStars();
    const max = chapters.length * 3;
    $("shareName").textContent = save.name;
    $("shareRank").textContent = rankFor(total, max);
    $("shareStars").innerHTML = actCard ? `<span class="count">${total} of ${max} ★</span>` : starString(current?.stars || 0);
    $("shareLine").textContent = actCard ? "Survived the Wreck. Act II awaits." : (ch ? `${ch.title}: ${$("endQuip").textContent}` : "");
    // A live stamp + word of the day makes an old screenshot easy to spot.
    const now = new Date();
    const words = ["KRAKEN", "BARNACLE", "SQUALL", "DOUBLOON", "MAELSTROM", "SHANTY", "BOWSPRIT", "GALLEON", "CUTLASS", "LANTERN", "TORTUGA", "MERMAID"];
    const day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const stamp = `${now.toLocaleDateString([], { month: "short", day: "numeric" })} · ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · ${words[(day * 7 + now.getFullYear()) % words.length]}`;
    $("shareStamp").textContent = actCard && CONFIG.perkText ? `${CONFIG.perkText} · ${stamp}` : stamp;
    show("share");
    state = "share";
  }

  function pause() {
    if (state !== "play") return;
    state = "pause";
    input.down = false;
    show("pause");
  }

  // ---------- Wiring ----------
  function boot() {
    if (!save.name) { save.name = rollName(); persist(); }
    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    document.addEventListener("touchmove", (e) => { if (!e.target.closest(".screen")) e.preventDefault(); }, { passive: false });

    $("rerollBtn").addEventListener("click", () => { save.name = rollName(); persist(); $("pirateName").textContent = save.name; SFX.good(); });
    $("startBtn").addEventListener("click", () => openLog(Object.keys(save.stars).length >= chapters.length ? 0 : nextIndex()));
    $("soundBtn").addEventListener("click", () => { save.sound = !save.sound; persist(); renderTitle(); SFX.good(); });
    $("log").addEventListener("click", startChapter);
    $("pauseBtn").addEventListener("click", pause);
    $("resumeBtn").addEventListener("click", () => { show("play"); state = "play"; resetClock = true; });
    $("quitBtn").addEventListener("click", () => { state = "title"; renderTitle(); show("title"); });
    $("nextBtn").addEventListener("click", () => {
      if (current.index === chapters.length - 1) openShare(true);
      else openLog(current.index + 1);
    });
    $("replayBtn").addEventListener("click", () => openLog(current.index));
    $("showBtn").addEventListener("click", () => openShare(false));
    $("mapBtn").addEventListener("click", () => { state = "title"; renderTitle(); show("title"); });
    $("shareClose").addEventListener("click", () => {
      if (current && current.game) { show("end"); state = "end"; } else { renderTitle(); show("title"); state = "title"; }
    });

    renderTitle();
    show("title");
    requestAnimationFrame(frame);
  }

  const api = {
    get w() { return view.w; },
    get h() { return view.h; },
    kit, sfx: SFX, haptic,
    rand: (a, b) => a + Math.random() * (b - a),
    pick,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  };

  window.Tales = {
    register(ch) { chapters.push(ch); },
    boot,
    // For tests and tuning.
    _debug: { get state() { return state; }, get current() { return current; }, get save() { return save; }, chapters, input, CONFIG },
  };
})();

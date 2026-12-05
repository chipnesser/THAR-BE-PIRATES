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
    // Optional visit counting. Blank = no counting at all.
    // (Cloudflare Web Analytics is a snippet at the bottom of index.html and card/index.html.)
    // GoatCounter site code (the "CODE" in CODE.goatcounter.com); also records custom events.
    goatcounter: "",
    hintSeconds: 3.2,
  };

  const chapters = [];
  const $ = (id) => document.getElementById(id);

  // ---------- Save ----------
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
      return { name: data.name || "", stars: data.stars || {}, last: data.last || 0, music: data.music !== false, doubloon: data.doubloon || null, choice: data.choice || null, bonus: data.bonus || {} };
    } catch (e) {
      return { name: "", stars: {}, last: 0, music: true };
    }
  }
  let save = load();
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode: play on */ }
  }

  // ---------- Counting (optional, privacy-friendly: no cookies, no personal data) ----------
  // Counts visits, scans from the happy hour card (?hh), chapters finished, and doubloons won.
  const fromCard = /[?&]hh\b/.test(location.search) || /\/card\/?$/.test(location.pathname);
  const pending = [];
  function track(name) {
    if (!CONFIG.goatcounter) return;
    const gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: name, title: name, event: true });
    else pending.push(name);
  }
  function startCounting() {
    if (!CONFIG.goatcounter) return;
    window.goatcounter = { no_onload: true };
    const sc = document.createElement("script");
    sc.async = true;
    sc.src = "https://gc.zgo.at/count.js";
    sc.dataset.goatcounter = `https://${CONFIG.goatcounter}.goatcounter.com/count`;
    sc.onload = () => {
      window.goatcounter.count({ path: location.pathname + (fromCard ? "?hh" : "") });
      while (pending.length) track(pending.shift());
    };
    document.head.appendChild(sc);
    if (fromCard) track("scan-happy-hour-card");
  }

  // ---------- Pirate names ----------
  const TITLES = ["Barnacle", "Two-Pint", "Salty", "Long-Shuck", "Bilge-Water", "Mad", "One-Eyed", "Gentleman",
    "Briny", "Scurvy", "Half-Shell", "Dread", "Lucky", "Foghorn", "Peg-Leg", "Calamity", "Gin-Soaked", "Silver-Tongued",
    "Squall", "Cutlass", "Tidewater", "Rum-Runner", "Kraken-Bait", "Hardtack"];
  const NAMES = ["Steve", "Reyes", "Kevin", "Morgan", "Dana", "Chad", "Pat", "Riley", "Marco", "Jules", "Tony", "Sam",
    "Brock", "Nikki", "Ike", "Jo", "Duncan", "Bea", "Gus", "Lars", "Rosa", "Murphy", "Theo", "Dex"];
  const pick = (list) => list[(Math.random() * list.length) | 0];
  function rollName() { return `${pick(TITLES)} ${pick(NAMES)}`; }

  // ---------- Sound: a dinky shanty loop plus effects. On by default, one tap to mute. ----------
  let audio = null;
  let noise = null;
  function ctx() {
    if (!save.music) return null;
    try {
      // iOS: let Web Audio play even with the ringer switch on silent (Safari 17+).
      if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback";
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      if (!noise) {
        noise = audio.createBuffer(1, audio.sampleRate * 0.2, audio.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
      }
      return audio;
    } catch (e) { return null; }
  }
  function tone(freq, dur = 0.12, type = "triangle", vol = 0.06, slide = null, at = null) {
    const a = ctx(); if (!a) return;
    const t = at ?? a.currentTime;
    const o = a.createOscillator(), gn = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function hiss(dur = 0.05, vol = 0.03, at = null, hp = 5000) {
    const a = ctx(); if (!a) return;
    const t = at ?? a.currentTime;
    const src = a.createBufferSource(), f = a.createBiquadFilter(), gn = a.createGain();
    src.buffer = noise; f.type = "highpass"; f.frequency.value = hp;
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(gn); gn.connect(a.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const SFX = {
    good: () => tone(660, 0.1, "triangle", 0.05, 880),
    bad: () => tone(160, 0.25, "sawtooth", 0.06, 70),
    thud: () => tone(110, 0.2, "square", 0.07, 55),
    beat: () => {},
    pull: () => { tone(150, 0.14, "sine", 0.22, 50); hiss(0.04, 0.05, null, 2500); },
    splash: () => hiss(0.35, 0.08, null, 1200),
    shatter: () => { hiss(0.12, 0.07, null, 3500); tone(1800, 0.08, "square", 0.02, 900); },
    star: () => tone(784, 0.18, "triangle", 0.06, 1175),
  };

  // "Drunken Sailor" (traditional, public domain) in D dorian, as [midi, eighth-notes].
  const SONG = [
    [69, 2], [69, 1], [69, 1], [69, 2], [69, 1], [69, 1], [69, 2], [62, 2], [65, 2], [69, 2],
    [67, 2], [67, 1], [67, 1], [67, 2], [67, 1], [67, 1], [67, 2], [60, 2], [64, 2], [67, 2],
    [69, 2], [69, 1], [69, 1], [69, 2], [69, 1], [69, 1], [69, 2], [71, 2], [72, 2], [74, 2],
    [72, 2], [69, 2], [67, 2], [64, 2], [62, 4], [62, 4],
  ];
  const BASS = [50, 50, 48, 48, 50, 50, 48, 50]; // one root per bar
  const MELODY = [];
  SONG.forEach(([n, len]) => { MELODY.push(n); for (let i = 1; i < len; i += 1) MELODY.push(null); });
  const Music = {
    timer: null, next: 0, step: 0, eighth: 0.3, voice: "band",
    start(bpm, delay = 0, step = 0, voice = "band") {
      Music.stop();
      Music.voice = voice;
      const a = ctx(); if (!a) return;
      Music.eighth = 60 / bpm / 2;
      Music.next = a.currentTime + Math.max(0.03, delay);
      Music.step = step % MELODY.length;
      Music.timer = setInterval(Music.tick, 25);
    },
    stop() { if (Music.timer) clearInterval(Music.timer); Music.timer = null; },
    tick() {
      const a = audio; if (!a || !save.music) return Music.stop();
      while (Music.next < a.currentTime + 0.12) {
        const s = Music.step, t = Music.next, e = Music.eighth;
        const n = MELODY[s];
        const inBar = s % 8;
        if (Music.voice === "piano") {
          // Silent-film piano: softer, no drums, a little oom-pah in the left hand.
          if (n) tone(midi(n + 12), e * 2.4, "triangle", 0.05, null, t);
          if (inBar === 0 || inBar === 4) tone(midi(BASS[Math.floor(s / 8) % 8] - 12), e * 1.6, "triangle", 0.05, null, t);
          if (inBar === 2 || inBar === 6) { const r = BASS[Math.floor(s / 8) % 8]; tone(midi(r + 3), e, "triangle", 0.025, null, t); tone(midi(r + 7), e, "triangle", 0.025, null, t); }
          Music.step = (s + 1) % MELODY.length;
          Music.next += e;
          continue;
        }
        if (n) tone(midi(n + 12), e * 1.6, "square", 0.018, null, t);
        if (inBar === 0 || inBar === 4) { tone(midi(BASS[Math.floor(s / 8) % 8] - 12), e * 1.8, "triangle", 0.07, null, t); tone(120, 0.1, "sine", 0.09, 45, t); }
        if (inBar === 2 || inBar === 6) { tone(midi(BASS[Math.floor(s / 8) % 8]), e * 0.9, "triangle", 0.04, null, t); hiss(0.05, 0.025, t); }
        if (inBar % 2) hiss(0.02, 0.01, t, 8000);
        Music.step = (s + 1) % MELODY.length;
        Music.next += e;
      }
    },
  };
  // ---------- Film organ: a campy Hammond B3 vampire-movie cue for the silent films ----------
  // Original theme in D minor: a mordent sting, a chromatic lament bass, a diminished trill, a swell.
  // Each entry is one bar: [bass, chord tones, melody as [midi, beats]].
  const ORGAN_SCORE = [
    [38, [62, 65, 69], [[81, 0.25], [79, 0.25], [81, 3.5]]],
    [37, [61, 64, 69], [[76, 2], [73, 2]]],
    [36, [60, 65, 69], [[74, 2], [72, 1], [69, 1]]],
    [35, [59, 62, 67], [[71, 4]]],
    [34, [58, 62, 65, 67], [[70, 2], [69, 1], [67, 1]]],
    [33, [61, 64, 67, 69], [[69, 2], [73, 2]]],
    [33, [61, 64, 67, 70], [[82, 0.25], [81, 0.25], [82, 0.25], [81, 0.25], [79, 1], [76, 2]]],
    [38, [62, 65, 69], [[74, 4]]],
  ];
  // Drawbar-style partials (ratio, level): 16', 8', 5 1/3', 4', 2 2/3', 2'.
  const Q = 2 ** (7 / 12); // tempered fifth, like real tonewheels: no slow beating between notes
  const DRAWBARS = [[0.5, 0.9], [1, 1], [Q, 0.55], [2, 0.5], [2 * Q, 0.25], [4, 0.2]];
  const Organ = {
    timer: null, bus: null, lfos: [], bar: 0, next: 0, beat: 60 / 70,
    start() {
      Organ.stop();
      const a = ctx(); if (!a) return;
      // Bus: gentle lowpass, slow "Leslie" tremolo, and a shared vibrato for every pipe.
      const bus = a.createGain(), lp = a.createBiquadFilter(), out = a.createGain();
      lp.type = "lowpass"; lp.frequency.value = 2800; lp.Q.value = 0.4;
      bus.gain.value = 0.85;
      out.gain.setValueAtTime(0.0001, a.currentTime);
      out.gain.exponentialRampToValueAtTime(1, a.currentTime + 0.4);
      bus.connect(lp); lp.connect(out); out.connect(a.destination);
      const trem = a.createOscillator(), tremAmt = a.createGain();
      trem.frequency.value = 0.8; tremAmt.gain.value = 0.07;
      trem.connect(tremAmt); tremAmt.connect(bus.gain);
      const vib = a.createOscillator(), vibAmt = a.createGain();
      vib.frequency.value = 6.4; vibAmt.gain.value = 4; // cents
      vib.connect(vibAmt);
      trem.start(); vib.start();
      Organ.bus = bus; Organ.out = out; Organ.vibAmt = vibAmt; Organ.lfos = [trem, vib];
      Organ.bar = 0;
      Organ.next = a.currentTime + 0.08;
      Organ.timer = setInterval(Organ.tick, 50);
      Organ.tick();
    },
    stop() {
      if (Organ.timer) clearInterval(Organ.timer);
      Organ.timer = null;
      const a = audio, out = Organ.out;
      if (a && out) {
        // Quick fade, then pull the plug so held chords don't ring on past the film.
        const t = a.currentTime;
        try { out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value || 0.5, t); out.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); } catch (e) { /* ignore */ }
        const lfos = Organ.lfos;
        setTimeout(() => { try { out.disconnect(); lfos.forEach((o) => o.stop()); } catch (e) { /* ignore */ } }, 320);
      }
      Organ.bus = null; Organ.out = null; Organ.lfos = [];
    },
    pipe(n, t, dur, vol, bars = DRAWBARS) {
      const a = audio; if (!a || !Organ.bus) return;
      const gn = a.createGain();
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      gn.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.06));
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
      gn.connect(Organ.bus);
      const f = midi(n);
      bars.forEach(([ratio, lvl]) => {
        const o = a.createOscillator(), og = a.createGain();
        o.type = "sine"; o.frequency.value = f * ratio; og.gain.value = lvl;
        Organ.vibAmt.connect(o.detune);
        o.connect(og); og.connect(gn);
        o.start(t); o.stop(t + dur + 0.1);
      });
      // Key click.
      hiss(0.012, vol * 0.25, t, 3000);
    },
    tick() {
      const a = audio; if (!a || !save.music) return Organ.stop();
      while (Organ.timer && Organ.next < a.currentTime + 0.25) {
        const [bass, chord, mel] = ORGAN_SCORE[Organ.bar % ORGAN_SCORE.length];
        const t = Organ.next, b = Organ.beat, barLen = b * 4;
        Organ.pipe(bass, t, barLen + 0.07, 0.05, [[0.5, 1], [1, 0.8], [Q, 0.3]]);
        chord.forEach((n) => Organ.pipe(n, t, barLen + 0.07, 0.016)); // overlap into the next bar: legato, no dip
        let at = t;
        mel.forEach(([n, beats]) => { Organ.pipe(n, at, beats * b * 0.95, 0.03); at += beats * b; });
        Organ.bar += 1;
        Organ.next += barLen;
      }
    },
  };

  function startMusicFor(ch, t) {
    const m = ch.music || { bpm: 108, start: 0 };
    const beat = 60 / m.bpm;
    // Line the music's beats up with the chapter clock so rhythm chapters stay in sync.
    const beatsAhead = Math.ceil((t - m.start) / beat - 1e-6);
    const nextBeatAt = m.start + beatsAhead * beat;
    Music.start(m.bpm, nextBeatAt - t, ((beatsAhead % 32) + 32) % 32 * 2);
  }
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

  // ---------- Drawing kit: scratchy pen and ink, with the occasional coarse brush of acrylic ----------
  // Chapters describe shapes with ordinary canvas path calls. The kit records them,
  // then redraws them as wobbly double pen strokes that "boil" a few times a second,
  // shades mid-tones with hatching, and paints only a few accent colors with a dry brush.
  const INK = "#1d1a16", PAPER = "#f1e6cc";
  const LINE_SCALE = 1.45;
  const BOIL_FPS = 7;
  let shapeCounter = 0;
  let boil = 0;

  function hexRgb(c) {
    if (typeof c !== "string" || c[0] !== "#") return null;
    const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1, 7);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  function lum(rgb) { return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255; }
  function sat(rgb) { const mx = Math.max(...rgb), mn = Math.min(...rgb); return mx ? (mx - mn) / mx : 0; }

  // Records path calls as point lists (curves sampled, straight edges subdivided so they can wobble).
  function record(build) {
    const subs = [];
    let cur = null;
    const lastPt = () => (cur && cur.length ? cur[cur.length - 1] : [0, 0]);
    const add = (x, y) => { if (!cur) { cur = []; subs.push(cur); } cur.push([x, y]); };
    const seg = (x, y) => {
      const [x0, y0] = lastPt();
      const n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / 14));
      for (let i = 1; i <= n; i += 1) add(x0 + ((x - x0) * i) / n, y0 + ((y - y0) * i) / n);
    };
    const curveSteps = (len) => Math.max(6, Math.min(40, Math.ceil(len / 10)));
    const rec = {
      moveTo(x, y) { cur = [[x, y]]; subs.push(cur); },
      lineTo(x, y) { if (!cur) rec.moveTo(x, y); else seg(x, y); },
      quadraticCurveTo(cx, cy, x, y) {
        const [x0, y0] = lastPt();
        const n = curveSteps(Math.hypot(cx - x0, cy - y0) + Math.hypot(x - cx, y - cy));
        for (let i = 1; i <= n; i += 1) {
          const t = i / n, u = 1 - t;
          add(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y);
        }
      },
      bezierCurveTo(c1x, c1y, c2x, c2y, x, y) {
        const [x0, y0] = lastPt();
        const n = curveSteps(Math.hypot(c1x - x0, c1y - y0) + Math.hypot(c2x - c1x, c2y - c1y) + Math.hypot(x - c2x, y - c2y));
        for (let i = 1; i <= n; i += 1) {
          const t = i / n, u = 1 - t;
          add(u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x,
              u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y);
        }
      },
      closePath() { if (cur) { cur.closed = true; cur = null; } },
      rect(x, y, w, h) { rec.moveTo(x, y); seg(x + w, y); seg(x + w, y + h); seg(x, y + h); seg(x, y); rec.closePath(); },
      ellipse(cx, cy, rx, ry, rot = 0, a0 = 0, a1 = Math.PI * 2, ccw = false) {
        let span = a1 - a0;
        if (ccw) span = -((Math.PI * 2 - span) % (Math.PI * 2) || Math.PI * 2);
        const full = Math.abs(span) >= Math.PI * 2 - 1e-6;
        const n = Math.max(10, Math.min(48, Math.ceil(((rx + ry) * Math.abs(span)) / 12)));
        const cos = Math.cos(rot), sin = Math.sin(rot);
        for (let i = 0; i <= n; i += 1) {
          const a = a0 + (span * i) / n;
          const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
          const px = cx + ex * cos - ey * sin, py = cy + ex * sin + ey * cos;
          if (i === 0 && (!cur || full)) rec.moveTo(px, py); else add(px, py);
        }
        if (full) rec.closePath();
      },
      arc(cx, cy, r, a0, a1, ccw) { rec.ellipse(cx, cy, r, r, 0, a0, a1, ccw); },
    };
    build(rec);
    return subs;
  }

  // Smooth wobble along a path; seed changes at BOIL_FPS so lines shimmer like hand-redrawn frames.
  function wobble(i, seed, amp) {
    return [
      (Math.sin(i * 0.61 + seed) * 0.6 + Math.sin(i * 1.73 + seed * 2.3) * 0.4) * amp,
      (Math.sin(i * 0.53 + seed * 1.7) * 0.6 + Math.sin(i * 1.91 + seed * 0.7) * 0.4) * amp,
    ];
  }
  function tracePath(subs, seed, amp, dx = 0, dy = 0, overshoot = true) {
    g.beginPath();
    for (const pts of subs) {
      pts.forEach(([x, y], i) => {
        const [wx, wy] = wobble(i, seed, amp);
        i ? g.lineTo(x + wx + dx, y + wy + dy) : g.moveTo(x + wx + dx, y + wy + dy);
      });
      if (pts.closed && pts.length > 2) {
        // Pens rarely close perfectly: run a little past the start.
        const [x1, y1] = pts[1];
        const [wx, wy] = wobble(pts.length, seed, amp);
        g.lineTo(pts[0][0] + wx + dx, pts[0][1] + wy + dy);
        if (overshoot) g.lineTo(x1 + dx + 2, y1 + dy + 1);
      }
    }
  }
  function fillPath(subs, seed, amp, dx = 0, dy = 0) {
    g.beginPath();
    for (const pts of subs) {
      pts.forEach(([x, y], i) => {
        const [wx, wy] = wobble(i, seed + 5, amp);
        i ? g.lineTo(x + wx + dx, y + wy + dy) : g.moveTo(x + wx + dx, y + wy + dy);
      });
      g.closePath();
    }
  }

  // Dry-brush texture: streaks of paper showing through the paint.
  let brush = null;
  function makeBrush() {
    brush = document.createElement("canvas");
    brush.width = 220; brush.height = 220;
    const c = brush.getContext("2d");
    for (let i = 0; i < 90; i += 1) {
      const y = Math.random() * 220, len = 40 + Math.random() * 180, x = Math.random() * 220 - 40;
      c.strokeStyle = Math.random() < 0.65 ? `rgba(241,230,204,${0.12 + Math.random() * 0.3})` : `rgba(29,26,22,${0.05 + Math.random() * 0.1})`;
      c.lineWidth = 1 + Math.random() * 4;
      const end = (Math.random() - 0.5) * 8;
      // Draw each streak wrapped around the tile edges so the pattern repeats without seams.
      for (const ox of [-220, 0, 220]) for (const oy of [-220, 0, 220]) {
        c.beginPath(); c.moveTo(x + ox, y + oy);
        c.bezierCurveTo(x + ox + len * 0.3, y + oy - 3, x + ox + len * 0.7, y + oy + 3, x + ox + len, y + oy + end);
        c.stroke();
      }
    }
  }
  // Hatching as seamless 48px tiles (45° lines, spacing dividing 48), cached by tone.
  // Filling a path with a tile is far cheaper than clipping and stroking dozens of lines.
  const hatchCache = new Map();
  function hatchPattern(darkness, angle = 1, alphaOverride = null, gapOverride = null) {
    const gaps = [4, 6, 8, 12, 16, 24];
    const want = gapOverride ?? Math.max(3.2, 11 - darkness * 9);
    const gap = gaps.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
    const dir = angle >= 0 ? 1 : -1;
    const cross = gapOverride === null && darkness > 0.55;
    const alpha = Math.round((alphaOverride ?? (0.35 + darkness * 0.4)) * 20) / 20;
    const key = `${gap}|${dir}|${cross}|${alpha}`;
    if (!hatchCache.has(key)) {
      const T = 48, cv = document.createElement("canvas");
      cv.width = T; cv.height = T;
      const c = cv.getContext("2d");
      c.strokeStyle = `rgba(29,26,22,${alpha})`; c.lineWidth = 1.3; c.lineCap = "round";
      const lines = (d) => {
        c.beginPath();
        for (let i = -T; i <= T * 2; i += gap) {
          const j = Math.sin(((i % T) + T) * 0.7) * 1.2; // hand wobble, repeats every tile
          c.moveTo(i, 0); c.lineTo(i - (T / 2) * d + j, T / 2); c.lineTo(i - T * d, T);
        }
        c.stroke();
      };
      lines(dir);
      if (cross) lines(-dir);
      hatchCache.set(key, g.createPattern(cv, "repeat"));
    }
    return hatchCache.get(key);
  }
  let brushPat = null;
  function brushPattern() { if (!brush) makeBrush(); return brushPat || (brushPat = g.createPattern(brush, "repeat")); }
  function bounds(subs) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const pts of subs) for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  }


  const layers = new Map();
  function layer(key, paint) {
    const w = Math.round(view.w + 40), h = Math.round(view.h + 40);
    const id = `${key}|${w}x${h}`;
    if (!layers.has(id)) {
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      paint(cv.getContext("2d"), w, h);
      layers.set(id, cv);
    }
    return layers.get(id);
  }

  const PAINT = new Set(["#b8402a", "#1f6f6b", "#c8962e", "#d8a23a", "#c4452e", "#2f6f8f", "#7aa35a", "#e0b04a"]);
  const kit = {
    INK, PAPER, PAPER2: "#e6d6b2", RED: "#b8402a", TEAL: "#1f6f6b", GOLD: "#c8962e",
    BLUE: "#2f6f8f", GREEN: "#7aa35a", AMBER: "#e0b04a",
    // Full-screen layers are rendered once per size and reused, so frames stay cheap.
    paper(color = PAPER) {
      g.drawImage(layer(`paper${color}`, (c, w, h) => {
        c.fillStyle = color; c.fillRect(0, 0, w, h);
        if (!grain) makeGrain();
        c.fillStyle = c.createPattern(grain, "repeat"); c.fillRect(0, 0, w, h);
      }), -20, -20, view.w + 40, view.h + 40);
    },
    // fill: a color, null for outline only. Accent colors get acrylic; mid tones get hatching;
    // very dark fills become solid ink; light fills stay paper.
    shape(build, fill = PAPER, line = 3, stroke = INK, opts = {}) {
      const subs = record(build);
      if (!subs.length) return;
      const seed = (shapeCounter += 1) * 12.7 + boil * 101.3;
      const amp = opts.steady ? 0.6 : 1.5;
      if (fill) {
        const rgb = hexRgb(fill);
        g.save();
        if (rgb && (PAINT.has(fill.toLowerCase()) || opts.paint)) {
          // Acrylic: slightly off-register, coarse, with dry streaks.
          if (!brush) makeBrush();
          fillPath(subs, seed, 3, 2.5, -2);
          g.globalAlpha = 0.93;
          g.fillStyle = fill; g.fill();
          g.clip();
          g.globalAlpha = 1;
          g.fillStyle = brushPattern();
          const [x0, y0, x1, y1] = bounds(subs);
          g.fillRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12);
        } else if (rgb && lum(rgb) < 0.22) {
          fillPath(subs, seed, 1);
          g.fillStyle = fill; g.fill();
        } else if (rgb && lum(rgb) < 0.8 && !opts.flat) {
          fillPath(subs, seed, 1);
          g.fillStyle = PAPER; g.fill();
          g.globalAlpha = 0.35; g.fillStyle = fill; g.fill(); g.globalAlpha = 1;
          g.fillStyle = hatchPattern(1 - lum(rgb), opts.angle ?? 1);
          g.fill();
        } else {
          fillPath(subs, seed, 1);
          g.fillStyle = fill; g.fill();
        }
        g.restore();
      }
      if (line) {
        const w = line * LINE_SCALE;
        g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = stroke;
        g.lineWidth = w; tracePath(subs, seed, amp); g.stroke();
        // A second, thinner pass a hair off the first: the scratchy double line.
        g.lineWidth = Math.max(0.8, w * 0.38);
        tracePath(subs, seed + 3.1, amp * 1.6, 0.9, 0.7, false); g.stroke();
      }
    },
    // Rough open stroke through points [[x,y],...].
    line(points, width = 3, color = INK, steady = false) {
      kit.shape((c) => { points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }, null, width, color, { steady });
    },
    // A coarse acrylic blob: background washes, glows, splashes.
    splash(x, y, rx, ry, color, alpha = 0.85, seedBase = 0) {
      if (!brush) makeBrush();
      const s = seedBase || x * 0.13 + y * 0.07;
      g.save();
      g.globalAlpha = alpha;
      g.beginPath();
      for (let i = 0; i <= 28; i += 1) {
        const a = (i / 28) * Math.PI * 2;
        const r = 1 + Math.sin(a * 3 + s) * 0.12 + Math.sin(a * 7 + s * 2) * 0.07;
        const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r;
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath();
      g.fillStyle = color; g.fill();
      g.clip();
      g.globalAlpha = 1;
      g.fillStyle = brushPattern();
      g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6);
      g.restore();
    },
    // Engraving-style hatching inside a rectangle.
    hatch(x, y, w, h, gap = 6, alpha = 0.35, angle = 1) {
      g.fillStyle = hatchPattern(0, angle, Math.min(0.85, alpha * 1.4), gap);
      g.fillRect(x, y, w, h);
    },
    // A cartoon face in ink. mood: "angry" | "grin" | "shock" | "puff" | "calm". blink: 0..1.
    face(x, y, s, mood = "calm", blink = 0, look = 0) {
      const ex = 7 * s, ey = -2 * s;
      const shut = blink > 0.5;
      for (const side of [-1, 1]) {
        const cx = x + side * ex + look * 2 * s;
        if (shut) kit.line([[cx - 3 * s, y + ey], [cx + 3 * s, y + ey]], 1.6 * s);
        else {
          const r = mood === "shock" ? 3.4 * s : 2.4 * s;
          g.fillStyle = INK; g.beginPath(); g.arc(cx, y + ey, r, 0, Math.PI * 2); g.fill();
          if (mood === "shock") { g.fillStyle = PAPER; g.beginPath(); g.arc(cx - r * 0.3, y + ey - r * 0.3, r * 0.35, 0, Math.PI * 2); g.fill(); }
        }
        // Brows carry most of the mood.
        const tilt = mood === "angry" ? 3 : mood === "shock" ? -3 : mood === "grin" ? -1 : 0;
        kit.line([[x + side * (ex + 5 * s), y + ey - 6 * s - tilt * s * 0.6], [x + side * (ex - 4 * s), y + ey - 6 * s + tilt * s * 0.6]], 1.8 * s);
      }
      const my = y + 9 * s;
      if (mood === "grin") kit.shape((c) => { c.moveTo(x - 8 * s, my - 2 * s); c.quadraticCurveTo(x, my + 9 * s, x + 8 * s, my - 2 * s); c.closePath(); }, INK, 1.2 * s);
      else if (mood === "shock") kit.shape((c) => c.ellipse(x, my + 1 * s, 4 * s, 5.5 * s, 0, 0, Math.PI * 2), INK, 1 * s);
      else if (mood === "puff") { kit.line([[x - 3 * s, my], [x + 3 * s, my]], 1.6 * s); kit.shape((c) => c.arc(x - 11 * s, my - 2 * s, 4 * s, 0, Math.PI * 2), null, 1 * s); kit.shape((c) => c.arc(x + 11 * s, my - 2 * s, 4 * s, 0, Math.PI * 2), null, 1 * s); }
      else if (mood === "angry") kit.line([[x - 7 * s, my + 2 * s], [x - 2 * s, my - 1 * s], [x + 3 * s, my + 1 * s], [x + 7 * s, my - 1 * s]], 1.8 * s);
      else kit.line([[x - 5 * s, my], [x, my + 1.5 * s], [x + 5 * s, my]], 1.6 * s);
    },
    text(str, x, y, size = 20, opts = {}) {
      g.save();
      g.font = `${opts.italic ? "italic " : ""}${opts.weight || 700} ${size}px Georgia, "Times New Roman", serif`;
      g.textAlign = opts.align || "center";
      g.textBaseline = opts.baseline || "middle";
      if (opts.outline !== false) { g.lineWidth = Math.max(3, size / 5); g.lineJoin = "round"; g.strokeStyle = opts.outlineColor || PAPER; g.strokeText(str, x, y); }
      g.fillStyle = opts.color || INK;
      g.fillText(str, x, y);
      g.restore();
    },
    vignette(strength = 0.35) {
      g.drawImage(layer(`vig${strength}`, (c, w, h) => {
        const r = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
        r.addColorStop(0, "rgba(29,26,22,0)");
        r.addColorStop(1, `rgba(29,26,22,${strength})`);
        c.fillStyle = r; c.fillRect(0, 0, w, h);
      }), -20, -20, view.w + 40, view.h + 40);
    },
    // Floating feedback words ("SPLASH!", "PULL!").
    pops: [],
    pop(str, x, y, color = INK, size = 26) { kit.pops.push({ str, x, y, color, size, t: 0 }); },
    // Ink-scrap particles: shattered mugs, spray, splinters.
    bits: [],
    burst(x, y, color = INK, count = 10, power = 220, gravity = 700) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const v = power * (0.4 + Math.random() * 0.8);
        kit.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.4, g: gravity, r: 3 + Math.random() * 6, spin: Math.random() * 6, color, t: 0, life: 0.6 + Math.random() * 0.5 });
      }
    },
    // Screen jolt in pixels; decays quickly.
    jolt(px) { joltMag = Math.max(joltMag, px); joltT = 0; },
  };
  let joltMag = 0, joltT = 0;
  function drawBits(dt) {
    for (const b of kit.bits) {
      b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const a = b.t * b.spin, r = b.r;
      g.globalAlpha = Math.max(0, 1 - b.t / b.life);
      g.fillStyle = b.color; g.strokeStyle = INK; g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
      g.lineTo(b.x + Math.cos(a + 2.3) * r * 0.8, b.y + Math.sin(a + 2.3) * r * 0.8);
      g.lineTo(b.x + Math.cos(a + 4.1) * r * 0.6, b.y + Math.sin(a + 4.1) * r * 0.6);
      g.closePath(); g.fill(); g.stroke();
    }
    g.globalAlpha = 1;
    kit.bits = kit.bits.filter((b) => b.t < b.life);
  }

  // ---------- Input ----------
  // Per frame: taps, swipes, holding state and finger position, in canvas coordinates.
  const input = { down: false, x: 0, y: 0, justDown: false, justUp: false, taps: [], swipes: [] };
  let touchStart = null;
  function local(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function onDown(e) {
    if (state === "film") { e.preventDefault(); endFilm(); return; }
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

  // ---------- Silent-film vignettes ----------
  // A film is a list of shots: { dur, draw(g, t, api) } scenes and { dur, card: "text" } intertitles.
  // Shown in grayscale with an iris wipe, flicker, scratches and dust. Tap to skip.
  const films = {};
  let film = null; // { shots, i, t, done }
  function filmFor(id) { return films[id] || null; }
  function playFilm(id, done) {
    const f = filmFor(id);
    if (!f) { done(); return; }
    film = { shots: f.shots, i: 0, t: 0, total: 0, done };
    resize();
    kit.pops = []; kit.bits = [];
    canvas.style.filter = "grayscale(1) sepia(.22) contrast(1.12)";
    show("film");
    state = "film";
    resetClock = true;
    Music.stop();
    Organ.start();
    track(`film-${id}`);
  }
  function endFilm() {
    if (!film) return;
    const done = film.done;
    film = null;
    canvas.style.filter = "";
    Organ.stop();
    done();
  }
  function wrapText(str, maxW, size) {
    g.font = `italic 700 ${size}px Georgia, "Times New Roman", serif`;
    const words = str.split(" "); const lines = []; let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function drawCard(text, t, dur) {
    const W = view.w, H = view.h;
    g.fillStyle = "#0d0c0a"; g.fillRect(-20, -20, W + 40, H + 40);
    const a = Math.min(1, t / 0.35, (dur - t) / 0.3);
    g.save();
    g.globalAlpha = Math.max(0, a);
    // Ornamental double border with corner flourishes.
    const m = Math.min(W, H) * 0.08, bw = W - 2 * m, bh = Math.min(H * 0.5, W * 1.05);
    const by = (H - bh) / 2;
    g.strokeStyle = "#efe6d0"; g.lineWidth = 3; g.strokeRect(m, by, bw, bh);
    g.lineWidth = 1.2; g.strokeRect(m + 9, by + 9, bw - 18, bh - 18);
    for (const [cx, cy, sx, sy] of [[m, by, 1, 1], [m + bw, by, -1, 1], [m, by + bh, 1, -1], [m + bw, by + bh, -1, -1]]) {
      g.beginPath(); g.arc(cx + sx * 22, cy + sy * 22, 9, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(cx + sx * 31, cy + sy * 22); g.lineTo(cx + sx * 60, cy + sy * 22); g.moveTo(cx + sx * 22, cy + sy * 31); g.lineTo(cx + sx * 22, cy + sy * 60); g.stroke();
    }
    const size = Math.min(30, W * 0.072);
    const lines = String(typeof text === "function" ? text(save) : text).split("\n").flatMap((p) => wrapText(p, bw - 70, size));
    g.fillStyle = "#efe6d0"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `italic 700 ${size}px Georgia, "Times New Roman", serif`;
    const lh = size * 1.32, y0 = H / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, i) => g.fillText(ln, W / 2, y0 + i * lh));
    g.restore();
  }
  function filmEffects(t, shotT, dur, isCard) {
    const W = view.w, H = view.h;
    // Iris in/out on scenes.
    if (!isCard) {
      const open = Math.min(1, shotT / 0.5, (dur - shotT) / 0.45);
      if (open < 1) {
        const r = Math.max(0, open) * Math.hypot(W, H) * 0.6;
        g.fillStyle = "#0d0c0a";
        g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.arc(W / 2, H * 0.45, r, 0, Math.PI * 2, true); g.fill("evenodd");
      }
      kit.vignette(0.6);
    }
    // Flicker.
    const fl = (Math.sin(t * 61) + Math.sin(t * 37.3)) * 0.5;
    g.fillStyle = fl > 0 ? `rgba(255,250,235,${fl * 0.05})` : `rgba(0,0,0,${-fl * 0.07})`;
    g.fillRect(-20, -20, W + 40, H + 40);
    // Scratches and dust, re-rolled about 12 times a second.
    const f = Math.floor(t * 12);
    const rnd = (n) => { const x = Math.sin(f * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    g.strokeStyle = "rgba(240,235,220,.28)"; g.lineWidth = 1;
    for (let i = 0; i < 2; i += 1) if (rnd(i) > 0.45) { const x = rnd(i + 5) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd(i + 9) - 0.5) * 6, H); g.stroke(); }
    g.fillStyle = "rgba(20,18,15,.55)";
    for (let i = 0; i < 5; i += 1) if (rnd(i + 20) > 0.55) { g.beginPath(); g.arc(rnd(i + 30) * W, rnd(i + 40) * H, 0.8 + rnd(i + 50) * 2.2, 0, Math.PI * 2); g.fill(); }
    // Rounded black gate around the frame.
    g.fillStyle = "#0d0c0a";
    g.beginPath(); g.rect(-20, -20, W + 40, H + 40);
    const inset = 7, rr = 22;
    g.roundRect ? g.roundRect(inset, inset, W - 2 * inset, H - 2 * inset, rr) : g.rect(inset, inset, W - 2 * inset, H - 2 * inset);
    g.fill("evenodd");
    if (t > 0.6) {
      g.fillStyle = "rgba(239,230,208,.55)"; g.font = "italic 14px Georgia, serif"; g.textAlign = "right"; g.textBaseline = "alphabetic";
      g.fillText("tap to skip ›", W - 20, H - 20 - (window.visualViewport ? 0 : 0));
    }
  }
  function drawFilm(dt) {
    film.t += dt; film.total += dt;
    let shot = film.shots[film.i];
    while (shot && film.t >= shot.dur) { film.t -= shot.dur; film.i += 1; shot = film.shots[film.i]; }
    if (!shot) { endFilm(); return; }
    // Hand-cranked feel: scene time advances in 16 fps steps, frame jitters slightly.
    const tq = Math.floor(film.t * 16) / 16;
    shapeCounter = 0;
    boil = Math.floor(film.total * BOIL_FPS);
    g.save();
    g.translate(0, (Math.floor(film.total * 12) % 3 - 1) * 0.8);
    if (shot.card) drawCard(shot.card, film.t, shot.dur);
    else shot.draw(g, tq, api);
    g.restore();
    filmEffects(film.total, film.t, shot.dur, !!shot.card);
  }

  // ---------- Game loop ----------
  const reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let state = "title";
  let current = null;   // { ch, game, t }
  let last = 0;
  let resetClock = true;
  function frame(now) {
    if (resetClock) { last = now; resetClock = false; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state === "film" && film) {
      drawFilm(dt);
      clearFrameInput();
    } else if (state === "play" && current) {
      current.t += dt;
      const game = current.game;
      game.update(dt, input, current.t);
      kit.pops.forEach((p) => { p.t += dt; });
      kit.pops = kit.pops.filter((p) => p.t < 0.9);
      shapeCounter = 0;
      boil = Math.floor(current.t * BOIL_FPS);
      joltT += dt;
      const shake = joltT < 0.16 && !reducedMotion ? joltMag * (1 - joltT / 0.16) : 0;
      if (joltT >= 0.16) joltMag = 0;
      g.save();
      if (shake) g.translate((Math.random() - 0.5) * 2 * shake, (Math.random() - 0.5) * 2 * shake);
      game.draw(g, current.t);
      drawBits(dt);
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
  const screens = ["title", "log", "end", "pause", "share", "doubloon"]; // "film" and "play" use the canvas only
  function show(name) {
    for (const s of screens) $(s).hidden = s !== name;
    $("hud").hidden = !(name === "play" || name === "pause");
  }

  function starString(n) {
    return "★".repeat(n) + `<span class="off">${"★".repeat(3 - n)}</span>`;
  }
  // The treasure unlocks when every chapter currently in the game has been finished
  // (the end of the last act built so far; it moves to Chapter 12 as acts are added).
  const bonus = [];   // tavern games: always open, outside the story and the treasure count
  function everyChapterDone() { return chapters.length > 0 && chapters.every((c) => save.stars[c.id] !== undefined); }
  function openDoubloon() {
    show("doubloon");
    state = "doubloon";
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
    $("doubloonBtn").hidden = !everyChapterDone();
    $("startBtn").textContent = played === 0 ? "Set sail" : allDone ? "Replay from the start" : `Continue: Chapter ${nextIndex() + 1}`;
    $("soundBtn").textContent = `Sound: ${save.music ? "on" : "off"}`;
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
    // Tavern games sit outside the story: always open, no stars toward the treasure.
    if (bonus.length) {
      const head = document.createElement("li");
      head.className = "act";
      head.textContent = "Tavern games · while you wait";
      list.appendChild(head);
      bonus.forEach((c, i) => {
        const li = document.createElement("li");
        const best = (save.bonus || {})[c.id];
        li.innerHTML = `<span class="num">⚀</span><button>${c.title}</button><span class="mini">${best === undefined ? "" : starString(best)}</span>`;
        li.querySelector("button").addEventListener("click", () => openBonus(i));
        list.appendChild(li);
      });
    }
    // Teaser for the acts not built yet.
    const next = document.createElement("li");
    next.className = "act";
    const upcoming = NEXT_ACTS[chapters[chapters.length - 1].act];
    next.textContent = upcoming ? `Act ${upcoming} — next time you're in` : "";
    if (!upcoming) next.hidden = true;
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

  function openBonus(i) {
    const ch = bonus[i];
    current = { ch, index: -1, bonusIndex: i, game: null, t: 0 };
    $("logAct").textContent = "Tavern game";
    $("logTitle").textContent = ch.title;
    $("logText").textContent = ch.log;
    show("log");
    state = "log";
  }

  // Moving forward through the story plays the film that leads into a chapter.
  // Crossing into a new act plays the previous act's closing film first.
  const NEXT_ACTS = { 1: "II · The Island", 2: "III · The Pearl" };
  const ROMAN = { 1: "I", 2: "II", 3: "III" };
  function openStory(index) {
    const prev = chapters[index - 1], ch = chapters[index];
    const intoChapter = () => playFilm(`before-${ch.id}`, () => openLog(index));
    if (prev && prev.act !== ch.act) playFilm(`act-${prev.act}-end`, intoChapter);
    else intoChapter();
  }
  function endsAct(index) { return index === chapters.length - 1 || chapters[index + 1].act !== chapters[index].act; }
  function finishAct() {
    const act = chapters[chapters.length - 1].act;
    playFilm(`act-${act}-end`, () => { if (everyChapterDone()) openDoubloon(); else openShare(true); });
  }

  function startChapter() {
    const ch = current.ch;
    resize();
    kit.pops = [];
    kit.bits = [];
    joltMag = 0;
    current.game = ch.create(api);
    current.t = 0;
    startMusicFor(ch, 0);
    $("hudText").textContent = "";
    show("play");
    state = "play";
    resetClock = true;
  }

  function finishChapter() {
    state = "end";
    Music.stop();
    const { ch, index, game } = current;
    const result = game.result();
    const score = Math.max(0, Math.min(1, result.score));
    const stars = CONFIG.starThresholds.filter((x) => score >= x).length;
    const isBonus = current.bonusIndex !== undefined;
    if (isBonus) {
      save.bonus = save.bonus || {};
      save.bonus[ch.id] = Math.max(save.bonus[ch.id] || 0, stars);
      persist();
      track(`bonus-${ch.id}-finished`);
      $("endEyebrow").textContent = `Tavern game · ${ch.title}`;
      $("endTitle").textContent = result.title || ["Fleeced.", "Close one.", "Sharp play.", "Card shark."][stars];
      $("stars").innerHTML = starString(stars);
      $("endStat").textContent = result.stat || "";
      $("endQuip").textContent = pick(ch.quips[stars]);
      $("endCliff").textContent = ch.cliffhanger;
      $("nextBtn").textContent = "Back to the map";
      current.stars = stars;
      show("end");
      if (stars) setTimeout(SFX.star, 150);
      haptic(30);
      return;
    }
    const prev = save.stars[ch.id];
    save.stars[ch.id] = Math.max(prev || 0, stars);
    save.last = ch.id;
    const firstTreasure = everyChapterDone() && !save.doubloon;
    if (firstTreasure) save.doubloon = new Date().toISOString();
    persist();
    track(`chapter-${ch.id}-finished`);
    if (firstTreasure) track("doubloon-won");
    const isLast = index === chapters.length - 1;
    $("endEyebrow").textContent = `Chapter ${index + 1} · ${ch.title}`;
    $("endTitle").textContent = endsAct(index) ? `Act ${ROMAN[ch.act]} complete` : ["Survived. Barely.", "Not bad, sailor.", "Well sailed.", "Legendary."][stars];
    $("stars").innerHTML = starString(stars);
    $("endStat").textContent = result.stat || "";
    $("endQuip").textContent = pick(ch.quips[stars]);
    $("endCliff").textContent = ch.cliffhanger;
    $("nextBtn").textContent = isLast ? (everyChapterDone() ? "Claim your treasure" : "Show my captain's card") : `Next: Chapter ${index + 2}`;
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
    const actDone = chapters[chapters.length - 1].act;
    $("shareLine").textContent = actCard ? (NEXT_ACTS[actDone] ? `${ROMAN[actDone] === "I" ? "Survived the Wreck" : "Survived the Island"}. Act ${NEXT_ACTS[actDone].split(" ")[0]} awaits.` : "The voyage is complete.") : (ch ? `${ch.title}: ${$("endQuip").textContent}` : "");
    // A live stamp + word of the day makes an old screenshot easy to spot.
    const now = new Date();
    const words = ["KRAKEN", "BARNACLE", "SQUALL", "DOUBLOON", "MAELSTROM", "SHANTY", "BOWSPRIT", "GALLEON", "CUTLASS", "LANTERN", "TORTUGA", "MERMAID"];
    const day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const stamp = `${now.toLocaleDateString([], { month: "short", day: "numeric" })} · ${now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · ${words[(day * 7 + now.getFullYear()) % words.length]}`;
    $("shareStamp").textContent = actCard && CONFIG.perkText ? `${CONFIG.perkText} · ${stamp}` : stamp;
    show("share");
    state = "share";
  }

  let shareFrom = null;
  function pause() {
    if (state !== "play") return;
    state = "pause";
    input.down = false;
    Music.stop();
    $("pauseSound").textContent = `Sound: ${save.music ? "on" : "off"}`;
    show("pause");
  }

  // ---------- Wiring ----------
  function boot() {
    if (!save.name) { save.name = rollName(); persist(); }
    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { if (state === "film") Organ.stop(); pause(); } else if (state === "film" && !Organ.timer) Organ.start(); });
    document.addEventListener("touchmove", (e) => { if (!e.target.closest(".screen")) e.preventDefault(); }, { passive: false });

    $("rerollBtn").addEventListener("click", () => { save.name = rollName(); persist(); $("pirateName").textContent = save.name; SFX.good(); });
    $("startBtn").addEventListener("click", () => openStory(Object.keys(save.stars).length >= chapters.length ? 0 : nextIndex()));
    $("soundBtn").addEventListener("click", () => { save.music = !save.music; persist(); renderTitle(); SFX.good(); if (!save.music) Music.stop(); });
    $("log").addEventListener("click", startChapter);
    $("pauseBtn").addEventListener("click", pause);
    $("resumeBtn").addEventListener("click", () => { show("play"); state = "play"; resetClock = true; startMusicFor(current.ch, current.t); });
    $("pauseSound").addEventListener("click", () => { save.music = !save.music; persist(); $("pauseSound").textContent = `Sound: ${save.music ? "on" : "off"}`; });
    $("quitBtn").addEventListener("click", () => { state = "title"; renderTitle(); show("title"); });
    $("nextBtn").addEventListener("click", () => {
      if (current.bonusIndex !== undefined) { state = "title"; renderTitle(); show("title"); return; }
      if (current.index === chapters.length - 1) finishAct();
      else openStory(current.index + 1);
    });
    $("replayBtn").addEventListener("click", () => (current.bonusIndex !== undefined ? openBonus(current.bonusIndex) : openLog(current.index)));
    $("showBtn").addEventListener("click", () => openShare(false));
    $("mapBtn").addEventListener("click", () => { state = "title"; renderTitle(); show("title"); });
    $("doubloonBtn").addEventListener("click", openDoubloon);
    $("doubloonBack").addEventListener("click", () => { renderTitle(); show("title"); state = "title"; });
    $("doubloonCard").addEventListener("click", () => { shareFrom = "doubloon"; openShare(true); });
    $("shareClose").addEventListener("click", () => {
      if (shareFrom === "doubloon") { shareFrom = null; openDoubloon(); return; }
      if (current && current.game) { show("end"); state = "end"; } else { renderTitle(); show("title"); state = "title"; }
    });

    renderTitle();
    show("title");
    startCounting();
    requestAnimationFrame(frame);
  }

  const api = {
    get w() { return view.w; },
    get h() { return view.h; },
    kit, sfx: SFX, haptic,
    tone: (freq, dur = 0.2, type = "triangle", vol = 0.05, slide = null) => tone(freq, dur, type, vol, slide),
    get boil() { return boil; },
    // The pearl decision from the Sea-Witch: "keep" | "trade" | "return". Shapes the ending.
    get choice() { return save.choice; },
    setChoice(c) { save.choice = c; persist(); track(`choice-${c}`); },
    rand: (a, b) => a + Math.random() * (b - a),
    pick,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  };

  window.Tales = {
    register(ch) { (ch.bonus ? bonus : chapters).push(ch); },
    film(id, shots) { films[id] = { shots }; },
    boot,
    // For tests and tuning.
    _debug: { get film() { return film; }, playFilm, get state() { return state; }, get current() { return current; }, get save() { return save; }, chapters, bonus, openBonus, input, CONFIG },
  };
})();

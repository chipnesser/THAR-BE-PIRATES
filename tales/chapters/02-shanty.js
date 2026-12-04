/* Chapter 2: Haul Away. Verb: tap on the drum as each knot reaches your hand. */
Tales.register({
  id: 2, act: 1, actName: "The Wreck",
  title: "Haul Away",
  verb: "tap", hint: "tap", hintText: "Tap PULL when a knot hits your hand",
  log: "Ship's log, morning. Pressed into the crew. The bosun says haul on the drum, or swim.",
  cliffhanger: "The sky to the west has gone the color of a bruise.",
  duration: 44,
  music: { bpm: 96, start: 3.4 },
  quips: [
    ["The bosun has asked you to never haul again.", "The sail is still on the deck. So is your dignity."],
    ["Off the beat, but enthusiastic.", "The crew pulled harder to cover for you."],
    ["Solid haul. The bosun almost smiled.", "You've got a sailor's rhythm. Mostly."],
    ["Perfect time. The whole crew joined in.", "Sail's up, crowd's going wild, bosun's crying."],
  ],
  create(api) {
    const { kit } = api;
    const BEAT = 60 / 96;
    const TRAVEL = 1.9;   // seconds a knot takes to cross to your hand
    const START = 3.4;    // first knot arrives after the hint
    const bars = [
      [1, 0, 1, 0], [1, 0, 1, 0], [1, 0, 1, 0], [1, 1, 1, 0],
      [1, 0, 1, 0], [1, 1, 1, 0], [1, 0, 1, 1], [1, 0, 1, 0],
      [1, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0],
      [1, 0, 1, 1], [1, 1, 1, 1], [1, 1, 0, 1], [1, 1, 1, 1],
    ];
    const notes = [];
    bars.forEach((bar, b) => bar.forEach((on, i) => {
      const at = START + (b * 4 + i) * BEAT;
      if (on && at < 42.5) notes.push({ at, judged: false, grade: null, sounded: false });
    }));
    let perfect = 0, good = 0, miss = 0, stray = 0, sail = 0, combo = 0, bestCombo = 0;
    let lastBeat = -1, heave = 0, sour = 0, gull = -1;
    const WINDOW_GOOD = 0.17, WINDOW_PERFECT = 0.075;

    function judge(t) {
      let best = null, bestDiff = Infinity;
      for (const n of notes) {
        if (n.judged) continue;
        const d = Math.abs(n.at - t);
        if (d < bestDiff) { bestDiff = d; best = n; }
      }
      if (!best || bestDiff > WINDOW_GOOD) {
        if (t > START - 0.5) { stray += 1; combo = 0; sour = 0.5; kit.pop("slack!", api.w * 0.26, api.h * 0.58, kit.RED, 20); }
        return;
      }
      best.judged = true;
      if (bestDiff <= WINDOW_PERFECT) {
        best.grade = "perfect"; perfect += 1; sail += 1;
        kit.pop("HEAVE!", api.w * 0.26, api.h * 0.53, kit.RED, 32);
        kit.jolt(8);
      } else {
        best.grade = "good"; good += 1; sail += 0.7;
        kit.pop("ho!", api.w * 0.26, api.h * 0.55, kit.INK, 24);
        kit.jolt(4);
      }
      kit.burst(api.w * 0.26, api.h * 0.66, "#b8402a", 5, 160, 500);
      combo += 1; bestCombo = Math.max(bestCombo, combo);
      heave = 0.3;
      api.sfx.good(); api.haptic(14);
    }

    return {
      update(dt, input, t) {
        for (const tap of input.taps) judge(t);
        for (const n of notes) {
          // The drum thumps exactly when each knot reaches your hand: pull on the drum.
          if (!n.sounded && t >= n.at) { n.sounded = true; api.sfx.pull(); }
          if (!n.judged && t - n.at > WINDOW_GOOD) { n.judged = true; n.grade = "miss"; miss += 1; combo = 0; sour = 0.5; }
        }
        const beat = Math.floor((t - START) / BEAT);
        if (beat !== lastBeat && t > START - BEAT) { lastBeat = beat; kit.jolt(2); }
        heave = Math.max(0, heave - dt);
        sour = Math.max(0, sour - dt);
        if (gull < 0 && Math.random() < dt * 0.08) gull = 0;
        if (gull >= 0) { gull += dt; if (gull > 7) gull = -1; }
      },
      hud() { return combo > 2 ? `${combo} in a row` : ""; },
      draw(g, t) {
        const W = api.w, H = api.h;
        const beatPhase = t > START - BEAT ? (((t - START) / BEAT) % 1 + 1) % 1 : 0.5;
        const onBeat = 1 - Math.min(1, beatPhase * 4);
        kit.paper();
        // Sky wash and sea.
        kit.splash(W * 0.3, H * 0.12, W * 0.55, H * 0.14, "#9cc3c9", 0.55, 11);
        kit.splash(W * 0.85, H * 0.08, 34, 30, "#e0b04a", 0.85, 5);
        kit.shape((c) => c.rect(-6, H * 0.43, W + 12, H * 0.08), "#2f6f8f", 2);
        for (let i = 0; i < 6; i += 1) {
          const x = ((i * 0.21 + t * 0.03) % 1.2 - 0.1) * W;
          kit.line([[x, H * 0.46], [x + 10, H * 0.455], [x + 20, H * 0.46]], 1.5, kit.PAPER);
        }
        if (gull >= 0) {
          const gx = W * (1.1 - gull / 6), gy = H * 0.18 + Math.sin(gull * 2) * 12, f = Math.sin(t * 12) * 6;
          kit.line([[gx - 14, gy - f], [gx, gy], [gx + 14, gy - f]], 2.5);
        }
        // Mast and the sail that climbs with every good haul.
        const total = notes.length * 0.85;
        const k = Math.min(1, sail / total);
        const mastX = W * 0.62;
        kit.shape((c) => c.rect(mastX - 7, H * 0.03, 14, H * 0.5), "#7a5634", 3);
        kit.shape((c) => c.rect(mastX - W * 0.28, H * 0.075, W * 0.56, 10), "#7a5634", 3);
        const sailTop = H * 0.09, sailH = H * 0.33 * (0.12 + k * 0.88);
        const billow = Math.sin(t * 2) * 7 * k;
        kit.shape((c) => {
          c.moveTo(mastX - W * 0.26, sailTop);
          c.lineTo(mastX + W * 0.26, sailTop);
          c.quadraticCurveTo(mastX + W * 0.29 + billow, sailTop + sailH / 2, mastX + W * 0.25, sailTop + sailH);
          c.lineTo(mastX - W * 0.25, sailTop + sailH);
          c.quadraticCurveTo(mastX - W * 0.29 + billow, sailTop + sailH / 2, mastX - W * 0.26, sailTop);
        }, "#f7efdc", 3);
        if (k > 0.45) kit.splash(mastX + billow * 0.4, sailTop + sailH * 0.55, sailH * 0.22, sailH * 0.2, "#b8402a", 0.9, 9);
        // Deck.
        kit.shape((c) => c.rect(-6, H * 0.5, W + 12, H * 0.52), "#d6bd93", 2.5, kit.INK, { flat: true });
        for (let y = H * 0.56; y < H; y += 30) kit.line([[0, y], [W, y + 2]], 1.2, "rgba(29,26,22,.6)");
        // Two crewmates hauling behind you, bobbing to the beat.
        for (const [cx, sz] of [[0.48, 0.75], [0.66, 0.68]]) {
          const x = cx * W, y = H * 0.66 - (heave > 0 ? 8 : 0) - onBeat * 3;
          kit.shape((c) => { c.moveTo(x - 26 * sz, H * 0.7); c.quadraticCurveTo(x - 24 * sz, y - 20 * sz, x, y - 20 * sz); c.quadraticCurveTo(x + 24 * sz, y - 20 * sz, x + 26 * sz, H * 0.7); c.closePath(); }, "#4a3d31", 2.5);
          kit.shape((c) => c.ellipse(x, y - 34 * sz, 13 * sz, 14 * sz, 0, 0, Math.PI * 2), kit.PAPER, 2.5);
          kit.face(x, y - 33 * sz, 0.55 * sz, heave > 0 ? "grin" : "calm", 0);
        }

        // The rope: knots slide in from the right to your hand.
        const ropeY = H * 0.66, handX = W * 0.26;
        kit.line([[-10, ropeY + 2], [W * 0.5, ropeY - 2 + (heave > 0 ? 3 : 0)], [W + 10, ropeY + 1]], 7, "#8a6a3a", true);
        kit.line([[-10, ropeY + 2], [W + 10, ropeY + 1]], 1.5);
        const incoming = notes.some((n) => !n.judged && Math.abs(n.at - t) < 0.28);
        // Target ring: pulses on every beat; goes red and says PULL as a knot arrives.
        const ringR = 38 + onBeat * 8 + (incoming ? 6 : 0);
        g.save();
        g.fillStyle = incoming ? "rgba(184,64,42,.22)" : "rgba(29,26,22,.06)";
        g.beginPath(); g.arc(handX, ropeY, ringR, 0, Math.PI * 2); g.fill();
        g.restore();
        kit.shape((c) => c.arc(handX, ropeY, ringR, 0, Math.PI * 2), null, incoming ? 4 : 2.5, incoming ? kit.RED : kit.INK);
        // Your fist on the rope.
        const fy = ropeY + (heave > 0 ? 6 : 0);
        kit.shape((c) => c.ellipse(handX, fy + 2, 22, 17, 0, 0, Math.PI * 2), kit.PAPER, 3);
        for (let i = -1; i <= 1; i += 1) kit.line([[handX + i * 8, fy - 10], [handX + i * 8, fy + 4]], 1.6);
        kit.text(incoming ? "PULL!" : "PULL", handX, ropeY - ringR - 18, incoming ? 30 : 18, { color: incoming ? kit.RED : kit.INK });
        // Knots.
        for (const n of notes) {
          const dx = (n.at - t) / TRAVEL;
          if (dx < -0.15 || dx > 1.1) continue;
          if (n.judged && n.grade !== "miss") continue;
          const x = handX + dx * (W - handX + 24);
          const missed = n.grade === "miss";
          kit.shape((c) => c.arc(x, ropeY, 15, 0, Math.PI * 2), missed ? "#d8c9a8" : "#b8402a", 3);
          kit.line([[x - 8, ropeY - 6], [x + 8, ropeY + 6]], 1.6);
        }
        // The bosun shouts on the beat.
        const bx = W * 0.84, by = H * 0.9 - onBeat * 4;
        kit.shape((c) => { c.moveTo(bx - 50, H + 8); c.quadraticCurveTo(bx - 48, by - 52, bx, by - 52); c.quadraticCurveTo(bx + 48, by - 52, bx + 50, H + 8); c.closePath(); }, "#4a3d31", 3);
        kit.shape((c) => c.ellipse(bx, by - 76, 24, 26, 0, 0, Math.PI * 2), kit.PAPER, 3);
        kit.face(bx, by - 76, 1.05, sour > 0 ? "angry" : onBeat > 0.4 ? "shock" : "grin", ((t % 3.7) < 0.12) ? 1 : 0, -1);
        kit.shape((c) => { c.moveTo(bx - 24, by - 88); c.quadraticCurveTo(bx, by - 120, bx + 24, by - 88); c.quadraticCurveTo(bx, by - 96, bx - 24, by - 88); }, kit.INK, 2);
        const lines = ["Way, haul away!", "On the drum, ye dogs!", "Put your back in it!", "Haul away, Joe!"];
        kit.text(lines[Math.floor(t / 5) % lines.length], W * 0.46, H * 0.77, 21, { italic: true });
        kit.vignette(0.22);
      },
      result() {
        const score = (perfect + good * 0.7 - stray * 0.5) / notes.length;
        return { score, stat: `${perfect} perfect, ${good} good, ${miss + stray} missed · best run ${bestCombo}` };
      },
    };
  },
});

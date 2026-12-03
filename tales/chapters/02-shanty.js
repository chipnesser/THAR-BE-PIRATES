/* Chapter 2: Haul Away. Verb: tap on the beat to haul the sail up. */
Tales.register({
  id: 2, act: 1, actName: "The Wreck",
  title: "Haul Away",
  verb: "tap", hint: "tap", hintText: "Tap when the knot hits the hand",
  log: "Ship's log, morning. Pressed into the crew. The bosun says sing or swim.",
  cliffhanger: "The sky to the west has gone the color of a bruise.",
  duration: 44,
  quips: [
    ["The bosun has asked you to never sing again.", "The sail is still on the deck. So is your dignity."],
    ["Off-beat, but enthusiastic.", "The crew sang louder to cover for you."],
    ["Solid haul. The bosun almost smiled.", "You've got a sailor's rhythm. Mostly."],
    ["Perfect time. The whole crew joined in.", "Sail's up, crowd's going wild, bosun's crying."],
  ],
  create(api) {
    const { kit } = api;
    const BEAT = 60 / 96;           // seconds per beat
    const TRAVEL = 1.9;             // seconds a knot takes to reach the hand
    const START = 3.4;              // first knot arrives after the hint
    // Bars of four beats; 1 = haul. Builds from steady to syncopated.
    const bars = [
      [1, 0, 1, 0], [1, 0, 1, 0], [1, 0, 1, 0], [1, 1, 1, 0],
      [1, 0, 1, 0], [1, 1, 1, 0], [1, 0, 1, 1], [1, 0, 1, 0],
      [1, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0],
      [1, 0, 1, 1], [1, 1, 1, 1], [1, 1, 0, 1], [1, 1, 1, 1],
    ];
    const notes = [];
    bars.forEach((bar, b) => bar.forEach((on, i) => {
      const at = START + (b * 4 + i) * BEAT;
      if (on && at < 42.5) notes.push({ at, judged: false, grade: null });
    }));
    // Half-time "rests" on bars 4 and 12 make room to breathe; skip-beats added via the pattern itself.
    let perfect = 0, good = 0, miss = 0, stray = 0, sail = 0, combo = 0, bestCombo = 0;
    let lastBeat = -1, shout = 0;
    const WINDOW_GOOD = 0.17, WINDOW_PERFECT = 0.075;

    function judge(t) {
      let best = null, bestDiff = Infinity;
      for (const n of notes) {
        if (n.judged) continue;
        const d = Math.abs(n.at - t);
        if (d < bestDiff) { bestDiff = d; best = n; }
      }
      if (!best || bestDiff > WINDOW_GOOD) {
        // A tap with no knot near it: the rope goes slack.
        if (t > START - 0.5) { stray += 1; combo = 0; kit.pop("slack!", api.w * 0.25, api.h * 0.58, kit.RED, 18); }
        return;
      }
      best.judged = true;
      if (bestDiff <= WINDOW_PERFECT) { best.grade = "perfect"; perfect += 1; sail += 1; kit.pop("HEAVE!", api.w * 0.25, api.h * 0.52, kit.RED, 28); }
      else { best.grade = "good"; good += 1; sail += 0.7; kit.pop("ho!", api.w * 0.25, api.h * 0.52, kit.INK, 22); }
      combo += 1; bestCombo = Math.max(bestCombo, combo);
      shout = 0.25;
      api.sfx.good(); api.haptic(12);
    }

    return {
      update(dt, input, t) {
        for (const tap of input.taps) judge(t);
        if (input.justDown && !input.taps.length) { /* holds don't count */ }
        for (const n of notes) {
          if (!n.judged && t - n.at > WINDOW_GOOD) { n.judged = true; n.grade = "miss"; miss += 1; combo = 0; }
        }
        const beat = Math.floor((t - START) / BEAT);
        if (beat !== lastBeat && t > START - BEAT) { lastBeat = beat; api.sfx.beat(); }
        shout = Math.max(0, shout - dt);
      },
      hud() { return combo > 2 ? `${combo} in a row` : ""; },
      draw(g, t) {
        const W = api.w, H = api.h;
        kit.paper();
        // Sky and sea.
        g.fillStyle = "#dcd3b8"; g.fillRect(0, 0, W, H * 0.5);
        kit.hatch(0, H * 0.42, W, H * 0.08, 7, 0.25, -0.2);
        g.strokeStyle = kit.INK; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, H * 0.5); g.lineTo(W, H * 0.5); g.stroke();
        // Mast and the sail that climbs with every good haul.
        const total = notes.length * 0.85;
        const k = Math.min(1, sail / total);
        const mastX = W * 0.62;
        kit.shape((c) => c.rect(mastX - 7, H * 0.04, 14, H * 0.5), "#6b4a2b", 3);
        kit.shape((c) => c.rect(mastX - W * 0.27, H * 0.08, W * 0.54, 9), "#6b4a2b", 3);
        const sailTop = H * 0.1, sailH = H * 0.32 * (0.12 + k * 0.88);
        const billow = Math.sin(t * 2) * 6 * k;
        kit.shape((c) => {
          c.moveTo(mastX - W * 0.25, sailTop);
          c.lineTo(mastX + W * 0.25, sailTop);
          c.quadraticCurveTo(mastX + W * 0.27 + billow, sailTop + sailH / 2, mastX + W * 0.24, sailTop + sailH);
          c.lineTo(mastX - W * 0.24, sailTop + sailH);
          c.quadraticCurveTo(mastX - W * 0.27 + billow, sailTop + sailH / 2, mastX - W * 0.25, sailTop);
        }, "#f7efdc", 3);
        kit.hatch(mastX - W * 0.24, sailTop, W * 0.48, sailH, 10, 0.12);
        if (k > 0.5) kit.text("☠", mastX, sailTop + sailH * 0.5, Math.min(40, sailH * 0.5), { outline: false });
        // Deck.
        kit.shape((c) => c.rect(-4, H * 0.5, W + 8, H * 0.5 + 4), "#b18a5b", 0);
        g.strokeStyle = "rgba(29,26,22,.35)"; g.lineWidth = 1.5;
        for (let y = H * 0.56; y < H; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

        // The rope: knots slide right-to-left into your hand.
        const ropeY = H * 0.66, handX = W * 0.25;
        g.strokeStyle = "#8a6a3a"; g.lineWidth = 9; g.lineCap = "round";
        g.beginPath(); g.moveTo(-10, ropeY); g.lineTo(W + 10, ropeY); g.stroke();
        g.strokeStyle = kit.INK; g.lineWidth = 2;
        for (let x = ((t * W / TRAVEL) % 18); x < W; x += 18) {
          g.beginPath(); g.moveTo(W - x, ropeY - 4); g.lineTo(W - x - 6, ropeY + 4); g.stroke();
        }
        // Hand target pulses on every beat, even without a knot.
        const beatPhase = ((t - START) / BEAT) % 1;
        const pulse = beatPhase < 0 ? 0 : 1 - Math.min(1, ((beatPhase + 1) % 1) * 4);
        g.strokeStyle = kit.INK; g.lineWidth = 3;
        g.beginPath(); g.arc(handX, ropeY, 30 + pulse * 8, 0, Math.PI * 2); g.stroke();
        kit.shape((c) => c.ellipse(handX, ropeY + 4, 20, 15, 0, 0, Math.PI * 2), shout > 0 ? "#f2c9a0" : "#d9b48c", 3);
        for (const n of notes) {
          const dx = (n.at - t) / TRAVEL;
          if (dx < -0.2 || dx > 1.1) continue;
          if (n.judged && n.grade !== "miss") continue;
          const x = handX + dx * (W - handX + 20);
          const fill = n.grade === "miss" ? "rgba(184,64,42,.55)" : kit.INK;
          kit.shape((c) => c.arc(x, ropeY, 13, 0, Math.PI * 2), fill, 2);
        }
        // The bosun.
        const bx = W * 0.83, by = H * 0.88;
        kit.shape((c) => { c.moveTo(bx - 48, H + 4); c.quadraticCurveTo(bx - 46, by - 52, bx, by - 52); c.quadraticCurveTo(bx + 46, by - 52, bx + 48, H + 4); c.closePath(); }, "#46392d", 3);
        kit.shape((c) => c.ellipse(bx, by - 74, 22, 24, 0, 0, Math.PI * 2), "#d9b48c", 3);
        kit.shape((c) => { c.moveTo(bx - 20, by - 66); c.quadraticCurveTo(bx, by - 40, bx + 20, by - 66); }, "#3a332b", 3);
        const mouth = shout > 0 || beatPhase < 0.2 ? 7 : 2;
        kit.shape((c) => c.ellipse(bx, by - 66, 6, mouth, 0, 0, Math.PI * 2), kit.INK, 0);
        const lines = ["Way, haul away!", "Heave, ye dogs!", "Put your back in it!", "Haul away, joe!"];
        kit.text(lines[Math.floor(t / 5) % lines.length], W * 0.62, H * 0.75, 20, { italic: true });
      },
      result() {
        const n = notes.length;
        const score = (perfect + good * 0.7 - stray * 0.5) / n;
        return { score, stat: `${perfect} perfect, ${good} good, ${miss + stray} missed · best run ${bestCombo}` };
      },
    };
  },
});

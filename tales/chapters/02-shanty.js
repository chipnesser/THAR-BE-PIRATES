/* Chapter 2: Haul Away. Verb: tap on the drum as each knot reaches your hand. */
Tales.register({
  id: 2, act: 1, actName: "The Wreck",
  title: "Haul Away",
  verb: "tap", hint: "tap", hintText: "Pull WITH Big Tam: tap as he heaves",
  log: "Ship's log, morning. Pressed into the crew. The bosun says haul the mainsail up with Big Tam, in time, or swim.",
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
    let lastBeat = -1, heave = 0, sour = 0, gull = -1, shownK = 0;

    function jollyRoger(x, y, t) {
      const fw = 66, fh = 44;
      const wave = (u) => Math.sin(t * 6 - u * 4) * 4 * u;
      kit.shape((c) => {
        c.moveTo(x, y);
        for (let i = 1; i <= 6; i += 1) c.lineTo(x + fw * i / 6, y + wave(i / 6));
        for (let i = 6; i >= 0; i -= 1) c.lineTo(x + fw * i / 6, y + fh + wave(i / 6));
        c.closePath();
      }, kit.INK, 2);
      const sx = x + fw * 0.5, sy = y + fh * 0.4 + wave(0.5);
      kit.shape((c) => c.ellipse(sx, sy, 7, 7.5, 0, 0, Math.PI * 2), kit.PAPER, 1.4, kit.PAPER);
      kit.shape((c) => c.rect(sx - 4, sy + 5, 8, 4), kit.PAPER, 1, kit.PAPER);
      kit.line([[sx - 13, sy + 15], [sx + 13, sy + 5]], 2.2, kit.PAPER);   // crossed cutlasses
      kit.line([[sx - 13, sy + 5], [sx + 13, sy + 15]], 2.2, kit.PAPER);
      kit.shape((c) => { c.arc(sx - 3, sy - 1, 1.8, 0, Math.PI * 2); c.moveTo(sx + 4.8, sy - 1); c.arc(sx + 3, sy - 1, 1.8, 0, Math.PI * 2); }, kit.INK, 0.6);
    }
    function drawTam(x, ropeY, lean, t) {
      // A big sailor in a striped shirt, hands on the rope just ahead of yours.
      const back = lean * 16, top = ropeY - 118;
      g2(() => {
        kit.shape((c) => { c.moveTo(x - 34 + back, ropeY + 40); c.quadraticCurveTo(x - 40 + back, top + 40, x + back, top + 36); c.quadraticCurveTo(x + 40 + back, top + 40, x + 36 + back, ropeY + 40); c.closePath(); }, "#f3ead6", 3);
        for (let i = 0; i < 4; i += 1) kit.line([[x - 33 + back, top + 56 + i * 16], [x + 33 + back, top + 56 + i * 16]], 3, "#2f6f8f");
        kit.shape((c) => c.ellipse(x + back * 1.2, top + 14, 19, 21, 0, 0, Math.PI * 2), kit.PAPER, 3);
        kit.face(x + back * 1.2, top + 16, 0.85, lean > 0.4 ? "puff" : lean < -0.2 ? "calm" : "grin", ((t % 4.1) < 0.12) ? 1 : 0, -1);
        kit.shape((c) => { c.moveTo(x - 20 + back * 1.2, top + 6); c.quadraticCurveTo(x + back * 1.2, top - 16, x + 20 + back * 1.2, top + 6); c.closePath(); }, "#b8402a", 2);   // knit cap
        kit.line([[x - 24 + back, top + 60], [x - 10 - lean * 4, ropeY]], 7);   // arms to the rope
        kit.line([[x + 22 + back, top + 60], [x + 8 - lean * 4, ropeY]], 7);
      });
      kit.text("BIG TAM", x, ropeY + 58, 13, { outline: false });
    }
    function g2(fn) { fn(); }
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
        shownK += (k - shownK) * Math.min(1, 0.12);   // the yard eases up after each heave
        const mastX = W * 0.62;
        kit.shape((c) => c.rect(mastX - 7, H * 0.075, 14, H * 0.455), "#7a5634", 3);
        // Calico Jack's flag (skull over crossed cutlasses, flown 1718–1720) streams from the masthead.
        jollyRoger(mastX + 7, H * 0.085, t);
        // The halyard runs from the masthead block down to the deck and along to your hands.
        kit.shape((c) => c.arc(mastX, H * 0.08, 6, 0, Math.PI * 2), "#7a5634", 2);
        kit.line([[mastX - 6, H * 0.08], [mastX - 10, H * 0.62], [W * 0.5, H * 0.66]], 2.2, "#8a6a3a");
        // Hoisting: the yard climbs the mast; the sail hangs from it down to the boom.
        const foot = H * 0.42, yardY = foot - (H * 0.04 + shownK * H * 0.29);
        const sailH = foot - yardY - 8;
        const gust = Math.sin(t * 2.1) * 0.6 + Math.sin(t * 5.3) * 0.25 + Math.sin(t * 9.7) * 0.15;   // breeze
        const billow = (4 + shownK * 9) * gust;
        const ripple = (y) => Math.sin(t * 7 + y * 0.05) * (1.5 + shownK * 2.5);
        kit.shape((c) => {
          const top = yardY + 8, L = mastX - W * 0.26, R = mastX + W * 0.26;
          c.moveTo(L, top);
          for (let i = 1; i <= 6; i += 1) c.lineTo(L + (R - L) * i / 6, top + Math.sin(t * 6 + i) * 1.2 * shownK);
          c.quadraticCurveTo(R + W * 0.03 + billow, top + sailH / 2 + ripple(top), R - 2, top + sailH);
          for (let i = 5; i >= 0; i -= 1) c.lineTo(L + 2 + (R - L - 4) * i / 6, top + sailH + Math.sin(t * 8 + i * 1.7) * (1 + shownK * 2.5));
          c.quadraticCurveTo(L - W * 0.03 + billow, top + sailH / 2 + ripple(top + 40), L, top);
        }, "#f7efdc", 3);
        // Furled folds while it's still low.
        if (shownK < 0.6) for (let i = 1; i <= 3; i += 1) kit.line([[mastX - W * 0.24, yardY + 8 + sailH * i / 4], [mastX + W * 0.24, yardY + 8 + sailH * i / 4 + 2]], 1.4, "rgba(29,26,22,.5)");
        if (shownK > 0.45) kit.splash(mastX + billow * 0.5, yardY + 8 + sailH * 0.55, sailH * 0.22, sailH * 0.2, "#b8402a", 0.9, 9);
        kit.shape((c) => c.rect(mastX - W * 0.28, yardY, W * 0.56, 10), "#7a5634", 3);          // the yard
        kit.shape((c) => c.rect(mastX - W * 0.27, foot, W * 0.54, 8), "#7a5634", 2.6);         // the boom
        // Deck.
        kit.shape((c) => c.rect(-6, H * 0.5, W + 12, H * 0.52), "#d6bd93", 2.5, kit.INK, { flat: true });
        for (let y = H * 0.56; y < H; y += 30) kit.line([[0, y], [W, y + 2]], 1.2, "rgba(29,26,22,.6)");
        // A crewmate further down the line, bobbing to the beat.
        for (const [cx, sz] of [[0.72, 0.68]]) {
          const x = cx * W, y = H * 0.66 - (heave > 0 ? 8 : 0) - onBeat * 3;
          kit.shape((c) => { c.moveTo(x - 26 * sz, H * 0.7); c.quadraticCurveTo(x - 24 * sz, y - 20 * sz, x, y - 20 * sz); c.quadraticCurveTo(x + 24 * sz, y - 20 * sz, x + 26 * sz, H * 0.7); c.closePath(); }, "#4a3d31", 2.5);
          kit.shape((c) => c.ellipse(x, y - 34 * sz, 13 * sz, 14 * sz, 0, 0, Math.PI * 2), kit.PAPER, 2.5);
          kit.face(x, y - 33 * sz, 0.55 * sz, heave > 0 ? "grin" : "calm", 0);
        }

        // Big Tam hauls right in front of you: he leans in as a knot comes, and heaves back as it arrives.
        // Pull when he pulls.
        const ropeY = H * 0.66, handX = W * 0.26;
        let lean = 0;
        for (const n of notes) {
          const d = n.at - t;
          if (d > 0 && d < 0.3) lean = Math.max(lean, -(1 - d / 0.3) * 0.6);      // winding up
          if (d <= 0 && d > -0.35) lean = Math.max(lean, 1 + d / 0.35);             // heaving back
        }
        drawTam(W * 0.47, ropeY, lean, t);
        // The rope: knots slide in from the right to your hand.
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
        const lines = ["Way, haul away!", "Pull with Tam, ye dogs!", "Put your back in it!", "Haul away, Joe!"];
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

/* Chapter 6: The Parrot Knows. Verb: repeat the parrot's pattern on four carved stones. */
Tales.register({
  id: 6, act: 2, actName: "The Island",
  title: "The Parrot Knows",
  verb: "tap", hint: "tap", hintText: "Watch the parrot · then tap the same stones",
  log: "Ship's log, noon. Fenwick's parrot, the Admiral, knows the way inland. The Admiral does not give directions for free.",
  cliffhanger: "The parrot says one more word: mutiny.",
  duration: 50,
  music: { bpm: 100, start: 0 },
  quips: [
    ["The Admiral called you a word we can't print.", "You and the parrot are no longer on speaking terms."],
    ["The Admiral is unimpressed but cooperative.", "Lost twice, found once."],
    ["Sharp memory. The Admiral nodded.", "You remember the way. Mostly."],
    ["Flawless. The Admiral wants to sail with you.", "You out-parroted the parrot."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    const STONES = ["anchor", "skull", "shell", "star"];
    const NOTES = [523, 392, 659, 784];
    const seq = [];
    let phase = "wait", phaseT = 0, showI = 0, inputI = 0, lit = -1, litT = 0;
    let best = 0, rounds = 0, mistakes = 0, flap = 0, mood = "calm", startAt = 3.4;
    const addStep = () => seq.push(Math.floor(Math.random() * 4));
    for (let i = 0; i < 3; i += 1) addStep();
    const STEP = () => Math.max(0.38, 0.62 - seq.length * 0.025);

    function stoneRect(i) {
      const W = api.w, H = api.h;
      const cw = W * 0.38, ch = H * 0.16, gx = W * 0.07, top = H * 0.52;
      const col = i % 2, row = Math.floor(i / 2);
      return { x: W / 2 - cw - gx / 2 + col * (cw + gx), y: top + row * (ch + H * 0.03), w: cw, h: ch };
    }
    function squawk(i) { flap = 0.3; lit = i; litT = 0.32; api.tone(NOTES[i], 0.24, "square", 0.045, NOTES[i] * 1.25); }

    return {
      update(dt, input, t) {
        phaseT += dt; litT = Math.max(0, litT - dt); if (litT <= 0) lit = -1;
        flap = Math.max(0, flap - dt);
        if (phase === "wait" && t > startAt) { phase = "show"; phaseT = 0; showI = 0; }
        if (phase === "show") {
          if (phaseT >= STEP() * (showI + 1) && showI < seq.length) { squawk(seq[showI]); showI += 1; }
          if (showI >= seq.length && phaseT > STEP() * (seq.length + 1)) { phase = "input"; phaseT = 0; inputI = 0; mood = "calm"; }
        } else if (phase === "input") {
          for (const tap of input.taps) {
            const i = [0, 1, 2, 3].find((k) => { const r = stoneRect(k); return tap.x > r.x && tap.x < r.x + r.w && tap.y > r.y && tap.y < r.y + r.h; });
            if (i === undefined) continue;
            lit = i; litT = 0.22;
            if (i === seq[inputI]) {
              inputI += 1; api.tone(NOTES[i], 0.2, "triangle", 0.06); kit.jolt(2);
              if (inputI >= seq.length) {
                rounds += 1; best = Math.max(best, seq.length);
                kit.pop(api.pick(["SQUAWK! Correct!", "BRAWK! Good!", "Clever sailor!"]), api.w * 0.5, api.h * 0.44, kit.TEAL, 24);
                mood = "grin"; addStep(); phase = "pause"; phaseT = 0;
              }
            } else {
              mistakes += 1; mood = "angry";
              kit.pop("BAWK! WRONG!", api.w * 0.5, api.h * 0.44, kit.RED, 30);
              kit.jolt(10); api.sfx.bad(); api.haptic(50);
              phase = "pause"; phaseT = 0;
            }
            break;
          }
        } else if (phase === "pause" && phaseT > 1.0) { phase = "show"; phaseT = 0; showI = 0; }
      },
      hud() { return best ? `best ${best}` : ""; },
      draw(g, t) {
        const W = api.w, H = api.h;
        kit.paper("#e6dcc0");
        // Jungle: big painted leaves and hanging vines.
        kit.splash(W * 0.15, H * 0.12, W * 0.35, H * 0.14, "#7aa35a", 0.55, 5);
        kit.splash(W * 0.9, H * 0.2, W * 0.3, H * 0.16, "#7aa35a", 0.5, 8);
        for (const [vx, len] of [[0.1, 0.3], [0.32, 0.18], [0.78, 0.26], [0.95, 0.4]]) {
          const pts = []; for (let k = 0; k <= 8; k += 1) pts.push([vx * W + Math.sin(k + t * 1.2 + vx * 9) * 5, k * len * H / 8]);
          kit.line(pts, 2, "#3d5a2f");
        }
        // The branch and the Admiral.
        kit.line([[-10, H * 0.34], [W * 0.5, H * 0.32], [W + 10, H * 0.36]], 9, "#7a5634");
        const bx = W * 0.5, by = H * 0.27 - (flap > 0 ? 4 : 0) + Math.sin(t * 2) * 1.5;
        const wing = flap > 0 ? -0.9 : 0;
        kit.shape((c) => { c.moveTo(bx - 4, by + 40); c.lineTo(bx + 6, by + 78); c.lineTo(bx + 16, by + 40); c.closePath(); }, "#2f6f8f", 2);
        kit.shape((c) => c.ellipse(bx + 4, by + 16, 24, 32, 0.15, 0, Math.PI * 2), "#b8402a", 2.6);
        g.save(); g.translate(bx + 18, by + 6); g.rotate(wing);
        kit.shape((c) => c.ellipse(6, 14, 11, 26, 0.3, 0, Math.PI * 2), "#1f6f6b", 2.2);
        g.restore();
        kit.shape((c) => c.arc(bx - 2, by - 20, 18, 0, Math.PI * 2), "#b8402a", 2.6);
        kit.shape((c) => { c.moveTo(bx - 20, by - 22); c.quadraticCurveTo(bx - 36, by - 16, bx - 28, by - 4); c.quadraticCurveTo(bx - 22, by - 10, bx - 16, by - 14); c.closePath(); }, "#e0b04a", 2);
        kit.shape((c) => c.arc(bx - 6, by - 26, 6, 0, Math.PI * 2), P, 1.6);
        g.fillStyle = kit.INK; g.beginPath(); g.arc(bx - 7 + (lit >= 0 ? (lit % 2 ? 2 : -2) : 0), by - 26, 2.6, 0, Math.PI * 2); g.fill();
        if (mood === "angry") kit.line([[bx - 14, by - 36], [bx, by - 32]], 2.2);
        // A little admiral's hat.
        kit.shape((c) => { c.moveTo(bx - 16, by - 36); c.quadraticCurveTo(bx - 2, by - 56, bx + 14, by - 36); c.quadraticCurveTo(bx - 2, by - 42, bx - 16, by - 36); }, kit.INK, 1.4);
        for (const s of [-1, 1]) kit.line([[bx + s * 5, by + 46], [bx + s * 8, by + 54]], 2.4);
        // Speech bubble while showing.
        if (phase === "show" && lit >= 0) {
          kit.shape((c) => c.ellipse(bx + W * 0.24, by - 40, 54, 22, 0, 0, Math.PI * 2), P, 2);
          kit.text(["ANCHOR!", "SKULL!", "SHELL!", "STAR!"][lit], bx + W * 0.24, by - 40, 15, { outline: false });
        }
        const label = phase === "input" ? "Your turn" : phase === "show" ? "Watch the Admiral…" : phase === "pause" ? "" : "";
        if (label) kit.text(label, W / 2, H * 0.47, 22, { italic: true });
        // Four carved stones.
        for (let i = 0; i < 4; i += 1) {
          const r = stoneRect(i), on = lit === i;
          kit.shape((c) => c.rect(r.x, r.y, r.w, r.h), on ? "#e0b04a" : "#a89f8c", on ? 4 : 2.6);
          const cx = r.x + r.w / 2, cy = r.y + r.h / 2, s = Math.min(r.w, r.h) * 0.3;
          const ink = kit.INK;
          if (STONES[i] === "anchor") { kit.line([[cx, cy - s], [cx, cy + s]], 4); kit.line([[cx - s * 0.5, cy - s * 0.5], [cx + s * 0.5, cy - s * 0.5]], 4); kit.line([[cx - s, cy + s * 0.2], [cx - s * 0.6, cy + s], [cx, cy + s], [cx + s * 0.6, cy + s], [cx + s, cy + s * 0.2]], 4); kit.shape((c) => c.arc(cx, cy - s * 1.15, s * 0.22, 0, Math.PI * 2), null, 3); }
          if (STONES[i] === "skull") { kit.shape((c) => c.ellipse(cx, cy - s * 0.15, s * 0.8, s * 0.75, 0, 0, Math.PI * 2), P, 3); g.fillStyle = ink; g.beginPath(); g.arc(cx - s * 0.32, cy - s * 0.2, s * 0.2, 0, Math.PI * 2); g.arc(cx + s * 0.32, cy - s * 0.2, s * 0.2, 0, Math.PI * 2); g.fill(); kit.shape((c) => c.rect(cx - s * 0.4, cy + s * 0.45, s * 0.8, s * 0.4), P, 2.4); }
          if (STONES[i] === "shell") { kit.shape((c) => { c.moveTo(cx - s, cy + s * 0.6); c.quadraticCurveTo(cx - s, cy - s, cx, cy - s); c.quadraticCurveTo(cx + s, cy - s, cx + s, cy + s * 0.6); c.closePath(); }, P, 3); for (let k = -2; k <= 2; k += 1) kit.line([[cx, cy + s * 0.6], [cx + k * s * 0.4, cy - s * 0.8]], 1.8); }
          if (STONES[i] === "star") { kit.shape((c) => { for (let k = 0; k < 10; k += 1) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? s * 0.45 : s; k ? c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); }, P, 3); }
        }
        // Progress beads for the current pattern.
        if (phase === "input") for (let k = 0; k < seq.length; k += 1) {
          kit.shape((c) => c.arc(W / 2 + (k - (seq.length - 1) / 2) * 18, H * 0.93, 6, 0, Math.PI * 2), k < inputI ? "#1f6f6b" : null, 2);
        }
        kit.vignette(0.22);
      },
      result() {
        const score = Math.max(0, Math.min(1, (best - 2) / 6));
        return { score, stat: best ? `Longest pattern: ${best} · ${rounds} rounds · ${mistakes} squawked at` : "The Admiral gave up on you" };
      },
    };
  },
});

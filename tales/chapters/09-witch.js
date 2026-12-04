/* Chapter 9: The Sea-Witch. Verb: choose. Three riddles, then the pearl decision that shapes the ending. */
Tales.register({
  id: 9, act: 3, actName: "The Pearl",
  title: "The Sea-Witch",
  verb: "choose", hint: "tap", hintText: "Tap an answer",
  log: "Ship's log, midnight. She is the pearl's keeper. She'll bargain, she says, with anyone clever enough to answer her.",
  cliffhanger: "The witch smiles. Out in the fog, something with black sails is listening.",
  duration: 80,
  music: { bpm: 76, start: 0 },
  quips: [
    ["The witch laughed so hard the tide went out.", "Zero for three. She's keeping that one for parties."],
    ["One right. The witch was mildly amused.", "Not clever, but honest. She liked that."],
    ["Two out of three. The witch raised an eyebrow.", "Sharp enough to bargain with."],
    ["Three for three. Even the witch was impressed.", "Riddle master. The sea will talk about this."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    const POOL = [
      { q: "What do you call a baby oyster?", a: ["Spat", "A pup", "A pearl"], c: 0 },
      { q: "The more of me you take, the more you leave behind.", a: ["Footsteps", "Gold", "Rum"], c: 0 },
      { q: "Facing the bow, which way is port?", a: ["Left", "Right", "Behind you"], c: 0 },
      { q: "I'm full of holes, yet I still hold water.", a: ["A sponge", "A net", "A barrel"], c: 0 },
      { q: "What gets wetter the more it dries?", a: ["A towel", "A sail", "The sea"], c: 0 },
      { q: "Eight arms, three hearts, and blue blood. What am I?", a: ["An octopus", "A lobster", "A jellyfish"], c: 0 },
      { q: "Counting its claws, how many legs does a crab have?", a: ["Ten", "Eight", "Six"], c: 0 },
      { q: "What do sailors call the back of a ship?", a: ["The stern", "The bow", "The keel"], c: 0 },
    ];
    // Pick three and shuffle the answers so the right one moves around.
    const riddles = POOL.slice().sort(() => Math.random() - 0.5).slice(0, 3).map((r) => {
      const order = [0, 1, 2].sort(() => Math.random() - 0.5);
      return { q: r.q, a: order.map((i) => r.a[i]), c: order.indexOf(r.c) };
    });
    const CHOICES = [
      { id: "keep", title: "Keep the pearl", sub: "It's yours now. Let her try." },
      { id: "trade", title: "Trade it", sub: "For safe passage home." },
      { id: "return", title: "Give it back", sub: "It was never yours." },
    ];
    const LIMIT = 13;
    let idx = 0, phase = "riddle", phaseT = 0, correct = 0, picked = -1, chosen = null, mood = "calm";
    let started = 3.2;

    function buttons(n, top, h) {
      const W = api.w, H = api.h;
      return Array.from({ length: n }, (_, i) => ({ x: W * 0.08, y: H * top + i * (H * h + 10), w: W * 0.84, h: H * h }));
    }
    const inside = (p, r) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;

    return {
      done: false,
      update(dt, input, t) {
        if (t < started) return;
        phaseT += dt;
        if (phase === "riddle") {
          const bs = buttons(3, 0.6, 0.085);
          for (const tap of input.taps) {
            const i = bs.findIndex((b) => inside(tap, b));
            if (i < 0) continue;
            picked = i;
            if (i === riddles[idx].c) { correct += 1; mood = "grin"; kit.pop("“Clever.”", api.w / 2, api.h * 0.42, kit.TEAL, 26); api.sfx.good(); kit.jolt(3); }
            else { mood = "angry"; kit.pop("“Hee hee hee!”", api.w / 2, api.h * 0.42, kit.RED, 26); api.sfx.bad(); kit.jolt(8); }
            phase = "feedback"; phaseT = 0;
            break;
          }
          if (phase === "riddle" && phaseT > LIMIT) { picked = -1; mood = "angry"; kit.pop("“Too slow.”", api.w / 2, api.h * 0.42, kit.RED, 26); phase = "feedback"; phaseT = 0; }
        } else if (phase === "feedback" && phaseT > 1.3) {
          idx += 1; picked = -1; mood = "calm"; phaseT = 0;
          phase = idx >= riddles.length ? "choice" : "riddle";
        } else if (phase === "choice") {
          const bs = buttons(3, 0.56, 0.11);
          for (const tap of input.taps) {
            const i = bs.findIndex((b) => inside(tap, b));
            if (i < 0) continue;
            chosen = CHOICES[i].id; api.setChoice(chosen);
            mood = chosen === "keep" ? "angry" : "grin";
            kit.pop(chosen === "keep" ? "“So be it.”" : chosen === "trade" ? "“A bargain, then.”" : "“…Thank you.”", api.w / 2, api.h * 0.42, kit.INK, 28);
            kit.jolt(chosen === "keep" ? 14 : 4); api.sfx.star();
            phase = "chosen"; phaseT = 0;
            break;
          }
        } else if (phase === "chosen" && phaseT > 2) this.done = true;
      },
      hud() { return phase === "choice" || phase === "chosen" ? "" : `riddle ${Math.min(idx + 1, 3)} of 3`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        kit.paper("#2a2f31");
        kit.splash(W * 0.5, H * 0.2, W * 0.7, H * 0.25, "#3c4f51", 0.7, 23);
        kit.shape((c) => c.arc(W * 0.82, H * 0.07, 16, 0, Math.PI * 2), P, 1.6);
        kit.shape((c) => c.rect(-6, H * 0.36, W + 12, H * 0.7), "#1f3a3a", 2, P);
        for (let i = 0; i < 5; i += 1) { const y = H * (0.38 + i * 0.03); kit.line([[-10, y + Math.sin(t + i) * 3], [W / 2, y - 2], [W + 10, y + Math.cos(t + i) * 3]], 1.3, "rgba(241,230,204,.35)"); }
        // The witch: seaweed hair streaming, glowing eyes, rising from the water.
        const wx = W / 2, wy = H * 0.23 + Math.sin(t * 1.3) * 4;
        kit.splash(wx, wy + 20, 110, 120, "#1f6f6b", 0.35, 17);
        for (let i = 0; i < 9; i += 1) { const a = -1.1 + i * 0.27; const pts = []; for (let k = 0; k <= 7; k += 1) pts.push([wx + Math.sin(a) * k * 15 + Math.sin(t * 2 + k + i) * 7, wy - 34 + k * 20]); kit.line(pts, 3.2, "#2f6f6b"); }
        kit.shape((c) => { c.moveTo(wx - 46, H * 0.37); c.quadraticCurveTo(wx - 50, wy + 30, wx, wy + 2); c.quadraticCurveTo(wx + 50, wy + 30, wx + 46, H * 0.37); c.closePath(); }, "#1d2b2b", 2.4, P);
        kit.shape((c) => c.ellipse(wx, wy - 22, 25, 30, 0, 0, Math.PI * 2), "#9cc3c9", 2.4);
        kit.face(wx, wy - 20, 1.1, mood, ((t % 4) < 0.12) ? 1 : 0, 0);
        kit.splash(wx - 8, wy - 26, 6, 4, "#e0b04a", 0.6 + Math.sin(t * 5) * 0.2, 2);
        kit.splash(wx + 8, wy - 26, 6, 4, "#e0b04a", 0.6 + Math.sin(t * 5) * 0.2, 4);
        // The pearl in her hand warms with each right answer.
        const px = wx + 56, py = wy + 30;
        kit.line([[wx + 30, wy + 10], [px - 4, py + 4]], 5, "#9cc3c9");
        kit.splash(px, py, 18 + correct * 10, 18 + correct * 10, "#e0b04a", 0.25 + correct * 0.18, 6);
        kit.shape((c) => c.arc(px, py, 11, 0, Math.PI * 2), kit.INK, 2, P);
        if (t < started) return;
        if (phase === "riddle" || phase === "feedback") {
          const r = riddles[Math.min(idx, 2)];
          // Parchment with the riddle and an hourglass bar.
          kit.shape((c) => c.rect(W * 0.06, H * 0.44, W * 0.88, H * 0.13), "#efe2c4", 2.6, kit.INK, { flat: true });
          const lines = wrap(g, r.q, W * 0.8, 19);
          lines.forEach((ln, i) => kit.text(ln, W / 2, H * 0.5 - (lines.length - 1) * 12 + i * 24, 19, { italic: true, outline: false }));
          const left = phase === "riddle" ? Math.max(0, 1 - phaseT / LIMIT) : 0;
          g.fillStyle = "#b8402a"; g.fillRect(W * 0.1, H * 0.555, W * 0.8 * left, 4);
          buttons(3, 0.6, 0.085).forEach((b, i) => {
            const isRight = phase === "feedback" && i === r.c, isWrong = phase === "feedback" && i === picked && i !== r.c;
            kit.shape((c) => c.rect(b.x, b.y, b.w, b.h), isRight ? "#7aa35a" : isWrong ? "#b8402a" : "#e6d6b2", 2.4, kit.INK, { flat: !isRight && !isWrong });
            kit.text(r.a[i], b.x + b.w / 2, b.y + b.h / 2, 22, { outline: false });
          });
        } else {
          kit.shape((c) => c.rect(W * 0.06, H * 0.44, W * 0.88, H * 0.1), "#efe2c4", 2.6, kit.INK, { flat: true });
          kit.text("“Now. What will you do", W / 2, H * 0.475, 19, { italic: true, outline: false });
          kit.text("with my pearl?”", W / 2, H * 0.51, 19, { italic: true, outline: false });
          buttons(3, 0.56, 0.11).forEach((b, i) => {
            const on = chosen === CHOICES[i].id;
            kit.shape((c) => c.rect(b.x, b.y, b.w, b.h), on ? "#e0b04a" : "#e6d6b2", on ? 4 : 2.4, kit.INK, { flat: !on });
            kit.text(CHOICES[i].title, b.x + b.w / 2, b.y + b.h * 0.4, 24, { outline: false });
            kit.text(CHOICES[i].sub, b.x + b.w / 2, b.y + b.h * 0.72, 15, { outline: false, italic: true, weight: 400 });
          });
        }
        kit.vignette(0.3);
      },
      result() {
        if (!chosen) api.setChoice("trade");
        return { score: correct / 3, stat: `${correct} of 3 riddles · you chose to ${({ keep: "keep the pearl", trade: "trade the pearl", return: "give the pearl back" })[api.choice]}` };
      },
    };
    function wrap(g, str, maxW, size) {
      g.font = `italic 700 ${size}px Georgia, serif`;
      const out = []; let line = "";
      for (const w of str.split(" ")) { const tt = line ? `${line} ${w}` : w; if (g.measureText(tt).width > maxW && line) { out.push(line); line = w; } else line = tt; }
      if (line) out.push(line);
      return out;
    }
  },
});

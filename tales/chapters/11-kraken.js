/* Chapter 11: The Kraken. Verb: tap the tentacles before they drag your crew overboard. */
Tales.register({
  id: 11, act: 3, actName: "The Pearl",
  title: "The Kraken",
  verb: "tap", hint: "tap", hintText: "Tap the tentacles before they grab your crew",
  log: "Ship's log, morning. The ghost ship went down. Something much bigger came up.",
  cliffhanger: "It lets go. It isn't done with you. But for now, the sea goes quiet.",
  duration: 45,
  music: { bpm: 138, start: 0 },
  quips: [
    ["The Kraken ate well today.", "Most of the crew went for an unplanned swim."],
    ["Some of the crew stayed aboard. Some.", "The Kraken took a few souvenirs."],
    ["Fast hands. The crew owes you rum.", "Smack, smack, smack. Good work."],
    ["Not one sailor lost. The Kraken is embarrassed.", "Calamari for everyone."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    const crew = [0.16, 0.3, 0.44, 0.58, 0.72, 0.86].map((x, i) => ({ x, gone: 0, hat: i % 3 }));
    const tentacles = [];
    let spawned = 0, smacked = 0, lost = 0, nextAt = 3.2, eye = 0;
    const deckY = () => api.h * 0.56;

    function spawn(t) {
      const free = crew.map((c, i) => i).filter((i) => crew[i].gone <= 0 && !tentacles.some((tt) => tt.target === i && !tt.done));
      if (!free.length) return;
      const target = api.pick(free);
      const side = crew[target].x < 0.5 ? -1 : 1;
      tentacles.push({ target, side, t: 0, rise: Math.max(1.0, 1.7 - t * 0.016), done: false, smacked: 0, seed: Math.random() * 10 });
      spawned += 1;
    }
    // Tentacle curve: rises from the water at the ship's side and curls over the rail toward its sailor.
    function points(tt, k) {
      const W = api.w, H = api.h, cx = crew[tt.target].x * W;
      const baseX = tt.side < 0 ? W * 0.02 : W * 0.98, baseY = H * 0.7;
      const pts = [];
      for (let i = 0; i <= 10; i += 1) {
        const u = (i / 10) * k;
        const x = baseX + (cx - baseX) * Math.min(1, u * 1.1) + Math.sin(u * 6 + tt.seed + i * 0.2) * 10 * (1 - u);
        const y = baseY - Math.sin(u * Math.PI * 0.95) * H * 0.3 * k - u * (baseY - deckY() + 40) * 0.6;
        pts.push([x, y]);
      }
      return pts;
    }

    return {
      update(dt, input, t) {
        eye = Math.max(0, eye - dt);
        if (t >= nextAt && t < 43) { spawn(t); if (t > 18 && Math.random() < 0.4) spawn(t); nextAt = t + Math.max(0.55, 1.4 - t * 0.02); }
        for (const c of crew) if (c.gone > 0) { c.gone -= dt; if (c.gone <= 0) kit.pop("Back aboard!", c.x * api.w, deckY() - 80, kit.INK, 16); }
        for (const tt of tentacles) {
          if (tt.done) { tt.smacked += dt; continue; }
          tt.t += dt;
          const k = Math.min(1, tt.t / tt.rise);
          for (const tap of input.taps) {
            const pts = points(tt, k);
            if (pts.some(([x, y]) => Math.hypot(tap.x - x, tap.y - y) < 34)) {
              tt.done = true; smacked += 1;
              const tip = pts[pts.length - 1];
              kit.pop(api.pick(["SMACK!", "THWACK!", "Back off!", "Ha!"]), tip[0], tip[1] - 30, kit.INK, 26);
              kit.burst(tip[0], tip[1], "#9a6a8a", 8, 220, 500);
              kit.jolt(5); api.sfx.good(); api.haptic(15);
              break;
            }
          }
          if (!tt.done && k >= 1) {
            tt.done = true; tt.grabbed = true; lost += 1; eye = 0.8;
            const c = crew[tt.target]; c.gone = 4;
            kit.pop("GLUG!", c.x * api.w, deckY() - 60, kit.RED, 30);
            kit.burst(c.x * api.w, api.h * 0.7, P, 12, 260, 500);
            kit.jolt(14); api.sfx.splash(); api.haptic(60);
          }
        }
        for (let i = tentacles.length - 1; i >= 0; i -= 1) if (tentacles[i].done && tentacles[i].smacked > 0.5) tentacles.splice(i, 1);
      },
      hud() { return `${smacked} smacked`; },
      draw(g, t) {
        const W = api.w, H = api.h, dy = deckY();
        kit.paper("#cdc3a8");
        kit.splash(W * 0.5, H * 0.1, W * 0.9, H * 0.14, "#7f8a8c", 0.7, 37);
        kit.shape((c) => c.rect(-6, H * 0.62, W + 12, H * 0.5), "#2f4f52", 2);
        // The Kraken's eye under the water, opening when it catches someone.
        const eo = 0.3 + eye;
        kit.splash(W * 0.5, H * 0.85, 70, 34 * Math.min(1, eo), "#e0b04a", 0.5 + eye * 0.4, 21);
        kit.shape((c) => c.ellipse(W * 0.5, H * 0.85, 9, 26 * Math.min(1, eo), 0, 0, Math.PI * 2), kit.INK, 1, P);
        for (let r = 0; r < 4; r += 1) { const y = H * (0.66 + r * 0.08), pts = []; for (let x = -10; x <= W + 10; x += 24) pts.push([x, y + Math.sin(x * 0.04 + t * 2 + r) * 4]); kit.line(pts, 1.3, "rgba(241,230,204,.35)"); }
        // The ship, side-on.
        const bob = Math.sin(t * 1.8) * 4;
        g.save(); g.translate(0, bob);
        kit.line([[W * 0.5, dy - 4], [W * 0.5, H * 0.1]], 5, "#7a5634");
        kit.shape((c) => { c.moveTo(W * 0.28, H * 0.13); c.lineTo(W * 0.72, H * 0.13); c.quadraticCurveTo(W * 0.76, H * 0.25, W * 0.7, H * 0.36); c.lineTo(W * 0.3, H * 0.36); c.quadraticCurveTo(W * 0.24, H * 0.25, W * 0.28, H * 0.13); }, "#f7efdc", 2.4);
        kit.splash(W * 0.5, H * 0.24, 30, 28, "#b8402a", 0.85, 5);
        for (const c of crew) {
          if (c.gone > 0) continue;
          const x = c.x * W, threatened = tentacles.some((tt) => !tt.done && tt.target === crew.indexOf(c));
          const jump = threatened ? Math.abs(Math.sin(t * 14)) * 5 : 0;
          kit.shape((cc) => { cc.moveTo(x - 14, dy); cc.quadraticCurveTo(x - 12, dy - 36 - jump, x, dy - 36 - jump); cc.quadraticCurveTo(x + 12, dy - 36 - jump, x + 14, dy); cc.closePath(); }, ["#4a3d31", "#2f6f8f", "#7a5634"][c.hat], 2);
          kit.shape((cc) => cc.arc(x, dy - 50 - jump, 12, 0, Math.PI * 2), P, 2);
          kit.face(x, dy - 49 - jump, 0.5, threatened ? "shock" : "calm", 0, 0);
          if (c.hat === 0) kit.shape((cc) => { cc.moveTo(x - 11, dy - 56 - jump); cc.quadraticCurveTo(x, dy - 74 - jump, x + 11, dy - 56 - jump); cc.closePath(); }, "#b8402a", 1.4);
          if (c.hat === 1) kit.shape((cc) => { cc.moveTo(x - 16, dy - 56 - jump); cc.quadraticCurveTo(x, dy - 80 - jump, x + 16, dy - 56 - jump); cc.quadraticCurveTo(x, dy - 62 - jump, x - 16, dy - 56 - jump); }, kit.INK, 1.2);
        }
        kit.shape((c) => { c.moveTo(W * 0.04, dy); c.lineTo(W * 0.96, dy); c.quadraticCurveTo(W * 0.9, dy + H * 0.08, W * 0.78, dy + H * 0.1); c.lineTo(W * 0.22, dy + H * 0.1); c.quadraticCurveTo(W * 0.1, dy + H * 0.08, W * 0.04, dy); c.closePath(); }, "#7a5634", 2.6);
        for (let i = 0; i < 6; i += 1) kit.shape((c) => c.arc(W * (0.2 + i * 0.12), dy + H * 0.04, 6, 0, Math.PI * 2), kit.INK, 1);
        g.restore();
        // Tentacles: thick painted curves with suckers.
        for (const tt of tentacles) {
          const k = tt.done && !tt.grabbed ? Math.max(0, Math.min(1, tt.t / tt.rise) - tt.smacked * 2) : Math.min(1, tt.t / tt.rise);
          if (k <= 0.02) continue;
          const pts = points(tt, k);
          kit.line(pts, 26 - (tt.done ? 6 : 0), "#5e3f52", true);
          kit.line(pts, 18, "#9a6a8a", true);
          for (let i = 2; i < pts.length - 1; i += 2) kit.shape((c) => c.arc(pts[i][0] + 4, pts[i][1] + 4, 3.5, 0, Math.PI * 2), "#efe2d8", 1);
          if (!tt.done && k > 0.6) {
            const tip = pts[pts.length - 1];
            g.strokeStyle = `rgba(184,64,42,${(k - 0.6) * 2})`; g.lineWidth = 3;
            g.beginPath(); g.arc(tip[0], tip[1], 30 + Math.sin(t * 20) * 4, 0, Math.PI * 2); g.stroke();
          }
        }
        kit.vignette(0.28);
      },
      result() {
        return { score: spawned ? smacked / spawned : 0, stat: `Smacked ${smacked} of ${spawned} tentacles · ${lost} sailor${lost === 1 ? "" : "s"} took a swim` };
      },
    };
  },
});

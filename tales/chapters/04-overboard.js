/* Chapter 4: Overboard. Verb: hold to dive and swim under the waves, release to breathe. */
Tales.register({
  id: 4, act: 1, actName: "The Wreck",
  title: "Overboard",
  verb: "hold", hint: "hold", hintText: "Hold to dive under waves · let go to breathe",
  log: "Ship's log, unknown hour. There is no ship. There is a light on a beach, very far away.",
  cliffhanger: "The light on the beach is a lantern. Someone is holding it.",
  duration: 50,
  quips: [
    ["The tide carried you in. Eventually. Face-first.", "You reached the beach the way driftwood does."],
    ["Soggy, sputtering, alive.", "Half drowned. The good half made it."],
    ["Strong swimmer. Stronger lungs.", "You beat the waves. Most of them."],
    ["You swam like you owed the sea money.", "Under every wave. The fish were taking notes."],
  ],
  create(api) {
    const { kit } = api;
    let progress = 0, breath = 1, under = false, gasping = 0, tumbles = 0, ducked = 0;
    let finishedAt = null;
    const waves = [];
    let nextWave = 3.6;

    return {
      done: false,
      update(dt, input, t) {
        if (finishedAt !== null) { if (t - finishedAt > 1.6) this.done = true; return; }
        gasping = Math.max(0, gasping - dt);
        const wantsUnder = input.down && gasping <= 0;
        if (wantsUnder !== under) { under = wantsUnder; if (!under) api.sfx.splash(); }
        if (under) {
          breath -= dt / 3.4;
          progress += dt * 0.052;
          if (breath <= 0) {
            breath = 0; under = false; gasping = 1.1;
            kit.pop("GASP!", api.w * 0.35, api.h * 0.36, kit.RED, 28);
            api.sfx.bad(); api.haptic(50);
          }
        } else {
          breath = Math.min(1, breath + dt / 1.3);
          progress += dt * 0.016;
        }

        nextWave -= dt;
        if (nextWave <= 0) { waves.push({ x: -0.3, hit: false }); nextWave = api.rand(2.6, 3.8) - Math.min(0.8, t * 0.015); }
        for (const w of waves) {
          w.x += dt * 0.42;
          if (!w.hit && w.x >= 0.35) {
            w.hit = true;
            if (under) { ducked += 1; kit.pop("Under it!", api.w * 0.35, api.h * 0.62, kit.TEAL, 22); api.sfx.good(); }
            else {
              tumbles += 1; progress = Math.max(0, progress - 0.06);
              kit.pop("TUMBLED!", api.w * 0.35, api.h * 0.3, kit.RED, 30);
              api.sfx.thud(); api.haptic(70);
            }
          }
        }
        for (let i = waves.length - 1; i >= 0; i -= 1) if (waves[i].x > 1.4) waves.splice(i, 1);

        if (progress >= 1) { progress = 1; finishedAt = t; kit.pop("ASHORE!", api.w / 2, api.h * 0.3, kit.INK, 40); api.sfx.star(); }
        this._t = t;
      },
      hud() { return `${Math.round(progress * 100)}% to shore`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        const sea = H * 0.42;
        // Night sky with the distant lantern; the beach grows as you get closer.
        g.fillStyle = "#26302f"; g.fillRect(0, 0, W, sea);
        g.fillStyle = "rgba(241,230,204,.7)";
        for (let i = 0; i < 24; i += 1) g.fillRect((i * 97) % W, (i * 53) % (sea * 0.8), 2, 2);
        const beachX = W * (1.05 - progress * 0.45);
        kit.shape((c) => { c.moveTo(beachX, sea); c.quadraticCurveTo(beachX + W * 0.2, sea - 30 - progress * 40, W + 20, sea - 10 - progress * 30); c.lineTo(W + 20, sea); c.closePath(); }, "#3d3a2c", 2, kit.PAPER);
        const lx = beachX + W * 0.12, ly = sea - 22 - progress * 40;
        const lg = g.createRadialGradient(lx, ly, 2, lx, ly, 40 + progress * 40);
        lg.addColorStop(0, "rgba(255,214,120,.95)"); lg.addColorStop(1, "rgba(255,214,120,0)");
        g.fillStyle = lg; g.beginPath(); g.arc(lx, ly, 40 + progress * 40, 0, Math.PI * 2); g.fill();
        // Water.
        g.fillStyle = "#1f4a49"; g.fillRect(0, sea, W, H - sea);
        kit.hatch(0, sea, W, H - sea, 12, 0.18, -0.4);
        // Surface line with the incoming waves (crests move left to right).
        g.fillStyle = "#1f4a49"; g.strokeStyle = kit.PAPER; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 6) {
          let y = sea + Math.sin(x * 0.04 + t * 3) * 4;
          for (const w of waves) {
            const d = (x / W - w.x) / 0.12;
            y -= Math.exp(-d * d) * H * 0.12;
          }
          g.lineTo(x, y);
        }
        g.lineTo(W, H); g.closePath(); g.fill();
        g.beginPath();
        for (let x = 0; x <= W; x += 6) {
          let y = sea + Math.sin(x * 0.04 + t * 3) * 4;
          for (const w of waves) { const d = (x / W - w.x) / 0.12; y -= Math.exp(-d * d) * H * 0.12; }
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
        // Warning: a crest that's about to reach you.
        for (const w of waves) {
          if (!w.hit && w.x > 0.05 && w.x < 0.35) kit.text("WAVE!", w.x * W, sea - H * 0.16, 18, { color: kit.PAPER, outlineColor: kit.INK });
        }
        // You.
        const px = W * 0.35;
        const py = under ? sea + H * 0.17 + Math.sin(t * 4) * 6 : sea - 4 + Math.sin(t * 3) * 3;
        g.save(); g.translate(px, py);
        if (under) {
          g.rotate(0.1);
          kit.shape((c) => c.ellipse(0, 0, 30, 10, 0, 0, Math.PI * 2), "#2e3a3f", 3, kit.PAPER);
          kit.shape((c) => c.arc(32, -2, 10, 0, Math.PI * 2), "#d9b48c", 3, kit.PAPER);
          const kick = Math.sin(t * 14) * 8;
          g.strokeStyle = kit.PAPER; g.lineWidth = 3;
          g.beginPath(); g.moveTo(-28, 0); g.lineTo(-44, kick); g.moveTo(-28, 2); g.lineTo(-44, -kick); g.stroke();
          // Bubbles.
          g.fillStyle = "rgba(241,230,204,.6)";
          for (let i = 0; i < 4; i += 1) g.fillRect(36 + ((t * 30 + i * 9) % 20), -10 - ((t * 60 + i * 17) % 50), 4, 4);
        } else {
          kit.shape((c) => c.arc(0, -6, 12, 0, Math.PI * 2), "#d9b48c", 3, gasping > 0 ? kit.RED : kit.PAPER);
          g.strokeStyle = kit.PAPER; g.lineWidth = 3;
          const stroke = Math.sin(t * 6) * 10;
          g.beginPath(); g.moveTo(-8, 4); g.lineTo(-22, stroke); g.moveTo(8, 4); g.lineTo(22, -stroke); g.stroke();
        }
        g.restore();
        // Breath meter.
        const bw = W * 0.5, bx = W * 0.25, by = H - 44;
        kit.text("BREATH", W / 2, by - 16, 13, { color: kit.PAPER, outline: false });
        kit.shape((c) => c.rect(bx, by, bw, 14), "rgba(241,230,204,.15)", 2, kit.PAPER);
        g.fillStyle = breath < 0.3 ? kit.RED : kit.PAPER;
        g.fillRect(bx + 3, by + 3, (bw - 6) * breath, 8);
      },
      result() {
        if (finishedAt !== null) {
          // Reaching shore earns at least 2 stars; speed earns the third.
          const speedBonus = api.clamp(1 - (finishedAt - 22) / 14, 0, 1);
          return { score: 0.62 + 0.38 * speedBonus, stat: `Ashore in ${finishedAt.toFixed(1)}s · ducked ${ducked} waves, tumbled ${tumbles}` };
        }
        return { score: progress * 0.55, stat: `Made it ${Math.round(progress * 100)}% of the way · the tide did the rest` };
      },
    };
  },
});

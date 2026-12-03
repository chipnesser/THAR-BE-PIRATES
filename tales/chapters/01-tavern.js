/* Chapter 1: Last Call at the Rusty Anchor. Verb: swipe left/right to dodge tankards. */
Tales.register({
  id: 1, act: 1, actName: "The Wreck",
  title: "Last Call at the Rusty Anchor",
  verb: "swipe", hint: "swipe", hintText: "Swipe to dodge",
  log: "Ship's log, night one. A quiet pint at the Rusty Anchor. It did not stay quiet.",
  cliffhanger: "You wake up at sea. You did not sign anything. You signed something.",
  duration: 45,
  quips: [
    ["The tankards had more fight than you.", "You caught every mug in Port Royal. With your face."],
    ["Damp, dented, still standing. Mostly.", "You dodged some. The floor caught the rest of you."],
    ["Nimble. The barkeep's impressed.", "A few dents. Nothing a pint won't fix."],
    ["Untouchable. They're writing a song about you.", "Not a drop on you. The pirates noticed."],
  ],
  create(api) {
    const { kit } = api;
    const lanes = [0.2, 0.5, 0.8];
    let lane = 1, laneX = 0.5, stagger = 0;
    let thrown = 0, dodged = 0, hits = 0;
    let nextThrow = 2.6;
    const mugs = [];

    function flight(t) { return Math.max(0.78, 1.45 - t * 0.016); }
    function gap(t) { return Math.max(0.62, 1.35 - t * 0.018); }

    function throwMugs(t) {
      // Later on, two mugs at once leave one safe lane.
      const count = t > 16 && Math.random() < Math.min(0.55, (t - 16) / 30) ? 2 : 1;
      // Brawlers mostly aim at you, so standing still isn't a strategy.
      const others = [0, 1, 2].filter((l) => l !== lane).sort(() => Math.random() - 0.5);
      const targets = Math.random() < 0.7 ? [lane, ...others] : [...others, lane];
      for (let i = 0; i < count; i += 1) {
        mugs.push({ lane: targets[i], t: 0, dur: flight(t), spin: api.rand(-6, 6), done: false });
        thrown += 1;
      }
    }

    return {
      update(dt, input, t) {
        for (const s of input.swipes) {
          if (s === "left") lane = Math.max(0, lane - 1);
          if (s === "right") lane = Math.min(2, lane + 1);
        }
        // Tapping a side of the screen also works.
        for (const tap of input.taps) {
          const x = tap.x / api.w;
          lane = x < 0.36 ? 0 : x > 0.64 ? 2 : 1;
        }
        laneX += (lanes[lane] - laneX) * Math.min(1, dt * 16);
        stagger = Math.max(0, stagger - dt);

        nextThrow -= dt;
        if (nextThrow <= 0 && t < this.length - 1.6) { throwMugs(t); nextThrow = gap(t); }

        for (const m of mugs) {
          m.t += dt;
          if (!m.done && m.t >= m.dur) {
            m.done = true;
            const px = lanes[m.lane];
            if (Math.abs(laneX - px) < 0.12) {
              hits += 1; stagger = 0.35;
              kit.pop("SPLASH!", px * api.w, api.h * 0.62, kit.RED, 30);
              api.sfx.splash(); api.haptic(60);
            } else {
              dodged += 1;
              if (Math.random() < 0.3) kit.pop(api.pick(["Ha!", "Missed!", "Too slow!", "Nope!"]), px * api.w, api.h * 0.7, kit.INK, 22);
              api.sfx.thud();
            }
          }
        }
        for (let i = mugs.length - 1; i >= 0; i -= 1) if (mugs[i].t > mugs[i].dur + 0.5) mugs.splice(i, 1);
      },
      length: 45,
      hud() { return `${dodged} dodged`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        kit.paper("#e9d9b5");
        // Back wall planks.
        for (let y = 0; y < H * 0.42; y += 34) {
          g.strokeStyle = "rgba(29,26,22,.35)"; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
        }
        kit.hatch(0, 0, W, H * 0.42, 9, 0.12);
        // Hanging lanterns.
        for (const lx of [0.15, 0.85]) {
          g.strokeStyle = kit.INK; g.lineWidth = 2;
          g.beginPath(); g.moveTo(lx * W, 0); g.lineTo(lx * W, H * 0.08); g.stroke();
          kit.shape((c) => c.rect(lx * W - 11, H * 0.08, 22, 28), kit.GOLD, 2.5);
        }
        // Tavern sign with an oyster.
        kit.shape((c) => c.rect(W * 0.27, H * 0.05, W * 0.46, H * 0.07), kit.PAPER2, 3);
        kit.text("THE RUSTY ANCHOR", W / 2, H * 0.085, Math.min(15, W * 0.036), { outline: false });
        // Brawlers behind the bar: three silhouettes that wind up before throwing.
        lanes.forEach((lx, i) => {
          const aiming = mugs.some((m) => m.lane === i && m.t < 0.18);
          const bx = lx * W, by = H * 0.33;
          kit.shape((c) => { c.moveTo(bx - 34, by + 14); c.quadraticCurveTo(bx - 30, by - 30, bx, by - 30); c.quadraticCurveTo(bx + 30, by - 30, bx + 34, by + 14); c.closePath(); }, "#3a332b", 3);
          kit.shape((c) => { c.ellipse(bx, by - 46, 17, 19, 0, 0, Math.PI * 2); }, "#d9b48c", 3);
          // Bandana.
          kit.shape((c) => { c.moveTo(bx - 17, by - 52); c.quadraticCurveTo(bx, by - 72, bx + 17, by - 52); c.closePath(); }, kit.RED, 2.5);
          // Raised arm with a mug when about to throw.
          if (aiming) {
            g.strokeStyle = kit.INK; g.lineWidth = 7; g.lineCap = "round";
            g.beginPath(); g.moveTo(bx + 22, by - 18); g.lineTo(bx + 30, by - 58); g.stroke();
            kit.shape((c) => c.rect(bx + 22, by - 78, 16, 20), "#9b7b4c", 2);
          }
        });
        // The bar counter.
        kit.shape((c) => c.rect(-4, H * 0.36, W + 8, H * 0.07), "#6b4a2b", 3);
        kit.hatch(0, H * 0.36, W, H * 0.07, 7, 0.3);
        // Floor with perspective boards.
        g.strokeStyle = "rgba(29,26,22,.3)"; g.lineWidth = 1.5;
        for (let i = -3; i <= 3; i += 1) {
          g.beginPath(); g.moveTo(W / 2 + i * W * 0.08, H * 0.43); g.lineTo(W / 2 + i * W * 0.42, H); g.stroke();
        }
        // Lane shadows: where each mug will land grows darker as it comes.
        for (const m of mugs) {
          if (m.done) continue;
          const k = m.t / m.dur;
          const sx = lanes[m.lane] * W;
          g.fillStyle = `rgba(29,26,22,${0.1 + k * 0.35})`;
          g.beginPath(); g.ellipse(sx, H * 0.86, 18 + k * 26, 6 + k * 8, 0, 0, Math.PI * 2); g.fill();
        }
        // Flying tankards, growing as they approach.
        for (const m of mugs) {
          const k = Math.min(1.2, m.t / m.dur);
          const sx = lanes[m.lane] * W;
          const sy = H * 0.3 + (H * 0.5) * k - Math.sin(Math.min(1, k) * Math.PI) * H * 0.12;
          const s = 0.5 + k * 1.3;
          if (m.done && m.t > m.dur + 0.1) continue;
          g.save(); g.translate(sx, sy); g.rotate(m.t * m.spin); g.scale(s, s);
          kit.shape((c) => c.rect(-11, -14, 22, 28), "#9b7b4c", 2.5);
          kit.shape((c) => { c.arc(14, 0, 8, -Math.PI / 2, Math.PI / 2); }, null, 3);
          kit.shape((c) => c.rect(-12, -18, 24, 7), "#fffbe9", 2);
          g.restore();
        }
        // You: seen from behind, wobbling when hit.
        const px = laneX * W + (stagger > 0 ? Math.sin(t * 60) * 6 : 0);
        const py = H * 0.86;
        kit.shape((c) => { c.moveTo(px - 52, H + 10); c.quadraticCurveTo(px - 50, py - 40, px, py - 40); c.quadraticCurveTo(px + 50, py - 40, px + 52, H + 10); c.closePath(); }, "#2e3a3f", 3.5);
        kit.shape((c) => c.ellipse(px, py - 58, 24, 26, 0, 0, Math.PI * 2), "#d9b48c", 3);
        // Tricorn hat.
        kit.shape((c) => { c.moveTo(px - 38, py - 70); c.quadraticCurveTo(px, py - 118, px + 38, py - 70); c.quadraticCurveTo(px, py - 82, px - 38, py - 70); }, kit.INK, 2);
        kit.vignette(0.3);
      },
      result() {
        const score = thrown ? dodged / thrown : 0;
        return { score, stat: `Dodged ${dodged} of ${thrown} tankards` };
      },
    };
  },
});

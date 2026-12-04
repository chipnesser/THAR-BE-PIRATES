/* Chapter 1: Last Call at the Rusty Anchor. Verb: swipe left/right to dodge tankards. */
Tales.register({
  id: 1, act: 1, actName: "The Wreck",
  title: "Last Call at the Rusty Anchor",
  verb: "swipe", hint: "swipe", hintText: "Swipe to dodge",
  log: "Ship's log, night one. A quiet pint at the Rusty Anchor. It did not stay quiet.",
  cliffhanger: "You wake up at sea. You did not sign anything. You signed something.",
  duration: 45,
  music: { bpm: 116, start: 0 },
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
    let thrown = 0, dodged = 0, hits = 0, laugh = 0;
    let nextThrow = 2.6;
    const mugs = [];
    const foam = []; // beer foam on the "lens" after a hit
    const brawlers = lanes.map((x, i) => ({ x, wind: 0, blinkAt: 1 + i * 1.3 }));

    function flight(t) { return Math.max(0.78, 1.45 - t * 0.016); }
    function gap(t) { return Math.max(0.62, 1.35 - t * 0.018); }

    function throwMugs(t) {
      const count = t > 16 && Math.random() < Math.min(0.55, (t - 16) / 30) ? 2 : 1;
      // Brawlers mostly aim at you, so standing still isn't a strategy.
      const others = [0, 1, 2].filter((l) => l !== lane).sort(() => Math.random() - 0.5);
      const targets = Math.random() < 0.7 ? [lane, ...others] : [...others, lane];
      for (let i = 0; i < count; i += 1) {
        // A short wind-up (negative time) telegraphs the throw.
        mugs.push({ lane: targets[i], t: -0.32, dur: flight(t), spin: api.rand(-6, 6), done: false });
        brawlers[targets[i]].wind = 0.32;
        thrown += 1;
      }
    }

    function splat() {
      for (let i = 0; i < 7; i += 1) {
        foam.push({ x: api.rand(0.05, 0.95) * api.w, y: api.rand(0.05, 0.6) * api.h, r: api.rand(18, 46), t: 0, drip: api.rand(40, 120) });
      }
    }

    return {
      update(dt, input, t) {
        for (const s of input.swipes) {
          if (s === "left") lane = Math.max(0, lane - 1);
          if (s === "right") lane = Math.min(2, lane + 1);
        }
        for (const tap of input.taps) {
          const x = tap.x / api.w;
          lane = x < 0.36 ? 0 : x > 0.64 ? 2 : 1;
        }
        laneX += (lanes[lane] - laneX) * Math.min(1, dt * 16);
        stagger = Math.max(0, stagger - dt);
        laugh = Math.max(0, laugh - dt);
        for (const b of brawlers) b.wind = Math.max(0, b.wind - dt);
        for (const f of foam) f.t += dt;
        for (let i = foam.length - 1; i >= 0; i -= 1) if (foam[i].t > 1.4) foam.splice(i, 1);

        nextThrow -= dt;
        if (nextThrow <= 0 && t < 43.4) { throwMugs(t); nextThrow = gap(t); }

        for (const m of mugs) {
          m.t += dt;
          if (!m.done && m.t >= m.dur) {
            m.done = true;
            const px = lanes[m.lane];
            if (Math.abs(laneX - px) < 0.12) {
              hits += 1; stagger = 0.4; laugh = 1.2;
              kit.pop("SPLASH!", px * api.w, api.h * 0.55, kit.RED, 34);
              kit.jolt(14);
              splat();
              api.sfx.splash(); api.haptic(60);
            } else {
              dodged += 1;
              kit.burst(px * api.w, api.h * 0.84, "#c8962e", 9, 260);
              kit.burst(px * api.w, api.h * 0.84, "#fffbe9", 5, 180);
              kit.jolt(3);
              if (Math.random() < 0.3) kit.pop(api.pick(["Ha!", "Missed!", "Too slow!", "Nope!"]), px * api.w, api.h * 0.68, kit.INK, 24);
              api.sfx.shatter();
            }
          }
        }
        for (let i = mugs.length - 1; i >= 0; i -= 1) if (mugs[i].done) mugs.splice(i, 1);
      },
      hud() { return `${dodged} dodged`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        kit.paper("#ecdcb8");
        // Warm lantern light splashed on the wall.
        const flicker = 1 + Math.sin(t * 11) * 0.04 + Math.sin(t * 23) * 0.03;
        kit.splash(W * 0.16, H * 0.13, 70 * flicker, 60 * flicker, "#e0b04a", 0.45, 3);
        kit.splash(W * 0.84, H * 0.13, 70 * flicker, 60 * flicker, "#e0b04a", 0.45, 7);
        // Wall planks.
        for (let y = 28; y < H * 0.42; y += 34) kit.line([[0, y], [W * 0.5, y + 2], [W, y]], 1, "rgba(29,26,22,.5)");
        kit.hatch(0, H * 0.3, W, H * 0.12, 7, 0.22);
        // Hanging lanterns that swing a little.
        for (const [lx, ph] of [[0.16, 0], [0.84, 1.7]]) {
          const sw = Math.sin(t * 1.4 + ph) * 0.08;
          const bx = lx * W + Math.sin(sw) * H * 0.08, by = H * 0.08;
          kit.line([[lx * W, -4], [bx, by]], 1.5);
          kit.shape((c) => c.rect(bx - 12, by, 24, 30), "#e0b04a", 2.5);
          kit.shape((c) => { c.moveTo(bx - 15, by); c.lineTo(bx, by - 10); c.lineTo(bx + 15, by); c.closePath(); }, kit.INK, 2);
        }
        // Tavern sign.
        g.save(); g.translate(W / 2, H * 0.085); g.rotate(Math.sin(t * 0.9) * 0.02);
        kit.shape((c) => c.rect(-W * 0.24, -H * 0.035, W * 0.48, H * 0.07), "#e6d6b2", 3, kit.INK, { flat: true });
        kit.text("THE RUSTY ANCHOR", 0, 0, Math.min(16, W * 0.038), { outline: false });
        g.restore();
        // Brawlers: sway, wind up, and laugh when you get soaked.
        brawlers.forEach((b, i) => {
          const bx = b.x * W + Math.sin(t * 1.8 + i * 2) * 4, by = H * 0.33 + Math.sin(t * 3 + i) * 2;
          const winding = b.wind > 0;
          kit.shape((c) => { c.moveTo(bx - 36, by + 16); c.quadraticCurveTo(bx - 32, by - 30, bx, by - 30); c.quadraticCurveTo(bx + 32, by - 30, bx + 36, by + 16); c.closePath(); }, "#4a3d31", 3);
          const armA = winding ? -2.4 + (0.32 - b.wind) * 4 : -0.6 + Math.sin(t * 2 + i) * 0.1;
          const hx = bx + 26 + Math.cos(armA) * 34, hy = by - 16 + Math.sin(armA) * 34;
          kit.line([[bx + 24, by - 16], [hx, hy]], 6);
          if (winding) kit.shape((c) => c.rect(hx - 8, hy - 12, 16, 20), "#c8962e", 2);
          kit.shape((c) => c.ellipse(bx, by - 48, 19, 21, 0, 0, Math.PI * 2), kit.PAPER, 3);
          const blink = ((t + b.blinkAt) % 3.2) < 0.12 ? 1 : 0;
          const mood = laugh > 0 ? "grin" : winding ? "angry" : (i === 1 ? "calm" : "angry");
          kit.face(bx, by - 46, 0.9, mood, blink, (laneX - b.x) * 2);
          kit.shape((c) => { c.moveTo(bx - 20, by - 56); c.quadraticCurveTo(bx, by - 80, bx + 20, by - 56); c.closePath(); }, "#b8402a", 2.5);
          if (laugh > 0) kit.text("HAR!", bx, by - 92 - Math.sin(t * 20) * 3, 14, { italic: true });
        });
        // The bar counter.
        kit.shape((c) => c.rect(-6, H * 0.36, W + 12, H * 0.07), "#7a5634", 3, kit.INK, { angle: -0.4 });
        // Floor boards in perspective.
        for (let i = -3; i <= 3; i += 1) kit.line([[W / 2 + i * W * 0.08, H * 0.43], [W / 2 + i * W * 0.42, H + 4]], 1.2, "rgba(29,26,22,.55)");
        // Landing shadows darken as each mug comes in.
        for (const m of mugs) {
          if (m.t < 0) continue;
          const k = m.t / m.dur;
          g.fillStyle = `rgba(29,26,22,${0.12 + k * 0.38})`;
          g.beginPath(); g.ellipse(lanes[m.lane] * W, H * 0.86, 18 + k * 28, 6 + k * 9, 0, 0, Math.PI * 2); g.fill();
        }
        // Flying tankards.
        for (const m of mugs) {
          if (m.t < 0) continue;
          const k = Math.min(1, m.t / m.dur);
          const sx = lanes[m.lane] * W;
          const sy = H * 0.3 + (H * 0.5) * k - Math.sin(k * Math.PI) * H * 0.12;
          const s = 0.55 + k * 1.35;
          g.save(); g.translate(sx, sy); g.rotate(m.t * m.spin); g.scale(s, s);
          kit.shape((c) => c.rect(-11, -14, 22, 28), "#c8962e", 2.2);
          kit.shape((c) => { c.arc(14, 0, 8, -Math.PI / 2, Math.PI / 2); }, null, 2.6);
          kit.shape((c) => { c.moveTo(-13, -14); c.quadraticCurveTo(-8, -24, 0, -18); c.quadraticCurveTo(8, -26, 13, -14); c.closePath(); }, "#fffbe9", 1.8);
          g.restore();
        }
        // You, from behind, wobbling when hit.
        const px = laneX * W + (stagger > 0 ? Math.sin(t * 60) * 7 : 0);
        const py = H * 0.86 + Math.sin(t * 4) * 2;
        kit.shape((c) => { c.moveTo(px - 54, H + 10); c.quadraticCurveTo(px - 52, py - 42, px, py - 42); c.quadraticCurveTo(px + 52, py - 42, px + 54, H + 10); c.closePath(); }, "#2f6f8f", 3.5);
        kit.shape((c) => c.ellipse(px, py - 60, 25, 27, 0, 0, Math.PI * 2), kit.PAPER, 3);
        kit.shape((c) => { c.moveTo(px - 40, py - 72); c.quadraticCurveTo(px, py - 122, px + 40, py - 72); c.quadraticCurveTo(px, py - 84, px - 40, py - 72); }, kit.INK, 2);
        kit.vignette(0.32);
        // Foam on your face (the screen) after a hit.
        for (const f of foam) {
          const a = Math.max(0, 1 - f.t / 1.4);
          const fy = f.y + f.t * f.drip;
          g.globalAlpha = a * 0.92;
          kit.splash(f.x + 4, fy + 5, f.r * 1.1, f.r * 0.9, "#d8a23a", a * 0.85, f.r + 1);
          kit.splash(f.x, fy, f.r, f.r * 0.8, "#fffdf4", a * 0.95, f.r);
          g.globalAlpha = a;
          g.strokeStyle = "#1d1a16"; g.lineWidth = 2;
          g.beginPath(); g.ellipse(f.x, fy, f.r * 0.98, f.r * 0.78, 0.2, 0.3, 2.6); g.stroke();
          g.strokeStyle = "rgba(200,150,46,.7)"; g.lineWidth = 3;
          g.beginPath(); g.moveTo(f.x, fy); g.lineTo(f.x + 2, fy + f.r + f.t * 40); g.stroke();
          g.globalAlpha = 1;
        }
      },
      result() {
        const score = thrown ? dodged / thrown : 0;
        return { score, stat: `Dodged ${dodged} of ${thrown} tankards` };
      },
    };
  },
});

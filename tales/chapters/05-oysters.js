/* Chapter 5: The Oyster Beds. Verb: slice through oysters to shuck them; leave the crabs alone. */
Tales.register({
  id: 5, act: 2, actName: "The Island",
  title: "The Oyster Beds",
  verb: "slice", hint: "drag", hintText: "Slice the oysters · not the crabs",
  log: "Ship's log, island morning. Fenwick says the beds haven't been picked in twenty years. He says it twice.",
  cliffhanger: "The pearl is warm. It shouldn't be warm.",
  duration: 45,
  music: { bpm: 112, start: 0 },
  quips: [
    ["Fenwick ate alone tonight.", "You shucked a crab. The crab shucked you back."],
    ["Lunch, technically.", "Half the oysters escaped. Fenwick looked betrayed."],
    ["A fine shucking. Fenwick wept a little.", "Quick knife. Fenwick wants to adopt you."],
    ["Shucked like a Tempest regular.", "Twenty years of oysters, gone in a minute."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    const items = [];
    let tossed = 0, shucked = 0, crabbed = 0, missed = 0, cheer = 0, pearl = null;
    let nextToss = 2.4, prev = null, trail = [];
    let pearlTossed = false;

    function toss(t) {
      const n = t > 20 && Math.random() < 0.45 ? (Math.random() < 0.35 ? 3 : 2) : 1;
      for (let i = 0; i < n; i += 1) {
        const crab = t > 8 && Math.random() < Math.min(0.28, 0.08 + t * 0.005);
        const glint = !crab && !pearlTossed && t > 24;
        if (glint) pearlTossed = true;
        const x = api.rand(0.18, 0.82) * api.w;
        items.push({
          x, y: api.h + 30, vx: (api.w / 2 - x) * api.rand(0.25, 0.6), vy: -api.h * api.rand(1.15, 1.35),
          r: crab ? 24 : 27, kind: crab ? "crab" : glint ? "glint" : "oyster", cut: false, spin: api.rand(-3, 3), a: 0, t: 0,
        });
        if (!crab) tossed += 1;
      }
    }
    // Does the segment a→b pass within r of point c?
    function hitSeg(ax, ay, bx, by, cx, cy, r) {
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const k = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / l2));
      return Math.hypot(ax + k * dx - cx, ay + k * dy - cy) < r;
    }

    return {
      update(dt, input, t) {
        const g = api.h * 1.45;
        cheer = Math.max(0, cheer - dt);
        nextToss -= dt;
        if (nextToss <= 0 && t < 42.5) { toss(t); nextToss = Math.max(0.55, 1.25 - t * 0.016); }
        // The knife: segments between finger positions while it's down.
        const cur = input.down ? { x: input.x, y: input.y } : null;
        if (cur) { trail.push({ x: cur.x, y: cur.y, t }); }
        trail = trail.filter((p) => t - p.t < 0.14);
        if (cur && prev && Math.hypot(cur.x - prev.x, cur.y - prev.y) > 6) {
          for (const it of items) {
            if (it.cut || !hitSeg(prev.x, prev.y, cur.x, cur.y, it.x, it.y, it.r)) continue;
            it.cut = true; it.cutAt = t;
            it.cutAngle = Math.atan2(cur.y - prev.y, cur.x - prev.x);
            if (it.kind === "crab") {
              crabbed += 1;
              kit.pop("PINCH!", it.x, it.y - 30, kit.RED, 32);
              kit.jolt(12); api.sfx.bad(); api.haptic(60);
            } else {
              shucked += 1; cheer = 0.6;
              kit.burst(it.x, it.y, "#f4ead2", 6, 200, 600);
              kit.jolt(3); api.sfx.shatter();
              if (it.kind === "glint") {
                pearl = { x: it.x, y: it.y, t: 0 };
                kit.pop("THE BLACK PEARL!", api.w / 2, api.h * 0.3, kit.INK, 30);
                kit.jolt(10); api.sfx.star();
              } else if (Math.random() < 0.3) kit.pop(api.pick(["Shucked!", "+1", "Clean!", "Ha!"]), it.x, it.y - 26, kit.INK, 22);
            }
          }
        }
        prev = cur;
        for (const it of items) {
          it.t += dt; it.vy += g * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.spin * dt;
          if (!it.gone && it.y > api.h + 40 && it.vy > 0) {
            it.gone = true;
            if (!it.cut && it.kind !== "crab") missed += 1;
          }
        }
        for (let i = items.length - 1; i >= 0; i -= 1) if (items[i].gone) items.splice(i, 1);
        if (pearl) pearl.t += dt;
      },
      hud() { return `${shucked} shucked`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        kit.paper("#e9dcc0");
        kit.splash(W * 0.5, H * 0.1, W * 0.7, H * 0.12, "#9cc3c9", 0.55, 14);
        kit.splash(W * 0.82, H * 0.07, 30, 28, "#e0b04a", 0.85, 3);
        // Sea and the rocky tide pool.
        kit.shape((c) => c.rect(-6, H * 0.2, W + 12, H * 0.12), "#2f6f8f", 2);
        for (let i = 0; i < 5; i += 1) { const x = ((i * 0.23 + t * 0.02) % 1.2 - 0.1) * W; kit.line([[x, H * 0.24], [x + 12, H * 0.235], [x + 24, H * 0.24]], 1.5, P); }
        kit.shape((c) => { c.moveTo(-10, H * 0.32); c.quadraticCurveTo(W * 0.3, H * 0.28, W * 0.6, H * 0.33); c.quadraticCurveTo(W * 0.85, H * 0.36, W + 10, H * 0.31); c.lineTo(W + 10, H + 10); c.lineTo(-10, H + 10); c.closePath(); }, "#c9b48c", 2.4);
        kit.shape((c) => c.ellipse(W * 0.5, H * 0.86, W * 0.48, H * 0.12, 0, 0, Math.PI * 2), "#1f6f6b", 3);
        for (const [rx, ry, rr] of [[0.08, 0.5, 30], [0.92, 0.58, 38], [0.2, 0.72, 24], [0.86, 0.78, 26]]) {
          kit.shape((c) => { c.moveTo(rx * W - rr, ry * H + 10); c.quadraticCurveTo(rx * W - rr * 0.7, ry * H - rr, rx * W, ry * H - rr * 0.9); c.quadraticCurveTo(rx * W + rr, ry * H - rr * 0.6, rx * W + rr, ry * H + 10); c.closePath(); }, "#7a7266", 2.4);
        }
        // Fenwick, the castaway, cheering from his rock.
        const fx = W * 0.15, fy = H * 0.47 - (cheer > 0 ? 6 : 0);
        g.save(); g.translate(fx, fy + 26); g.scale(1.6, 1.6); g.translate(-fx, -(fy + 26));
        kit.shape((c) => { c.moveTo(fx - 22, fy + 26); c.quadraticCurveTo(fx - 20, fy - 6, fx, fy - 6); c.quadraticCurveTo(fx + 20, fy - 6, fx + 22, fy + 26); c.closePath(); }, "#8a7a5c", 2.2);
        kit.shape((c) => c.ellipse(fx, fy - 20, 14, 15, 0, 0, Math.PI * 2), P, 2);
        kit.shape((c) => { c.moveTo(fx - 12, fy - 14); c.quadraticCurveTo(fx, fy + 12, fx + 12, fy - 14); c.quadraticCurveTo(fx, fy - 4, fx - 12, fy - 14); }, "#e6d6b2", 1.6);
        kit.face(fx, fy - 22, 0.6, cheer > 0 ? "grin" : "calm", ((t % 3.3) < 0.12) ? 1 : 0, 1);
        if (cheer > 0) kit.line([[fx + 18, fy - 2], [fx + 30, fy - 24]], 4);
        g.restore();
        // Oysters, crabs, and the glinting one.
        for (const it of items) {
          g.save(); g.translate(it.x, it.y); g.rotate(it.a);
          if (it.kind === "crab") {
            if (it.cut) g.rotate(Math.PI);
            kit.shape((c) => c.ellipse(0, 0, 22, 15, 0, 0, Math.PI * 2), "#b8402a", 2.4);
            for (const s of [-1, 1]) {
              kit.line([[s * 16, -6], [s * 28, -18]], 3); kit.shape((c) => c.ellipse(s * 30, -22, 7, 5, s * 0.6, 0, Math.PI * 2), "#b8402a", 1.8);
              for (let k = 0; k < 3; k += 1) kit.line([[s * 12, 4 + k * 4], [s * 26, 10 + k * 6]], 2);
            }
            g.fillStyle = kit.INK; g.beginPath(); g.arc(-6, -10, 2.4, 0, Math.PI * 2); g.arc(6, -10, 2.4, 0, Math.PI * 2); g.fill();
          } else if (!it.cut) {
            kit.shape((c) => { c.moveTo(-26, 4); c.quadraticCurveTo(-24, -18, 0, -16); c.quadraticCurveTo(24, -18, 26, 4); c.quadraticCurveTo(0, 18, -26, 4); }, "#9a917e", 2.4);
            kit.line([[-18, -4], [-4, -10], [12, -6]], 1.2); kit.line([[-16, 4], [2, 0], [16, 2]], 1.2);
            if (it.kind === "glint") {
              const s = 1 + Math.sin(t * 14) * 0.3;
              kit.line([[0, -30 * s], [0, -18]], 2.4, "#c8962e"); kit.line([[-10 * s, -24], [10 * s, -24]], 2.4, "#c8962e");
              kit.splash(0, 0, 32, 22, "#e0b04a", 0.35, 9);
            }
          } else {
            // Opened: two half shells drifting apart, the meat showing.
            const k = Math.min(1, (t - it.cutAt) * 3);
            for (const s of [-1, 1]) {
              g.save(); g.translate(s * 10 * k, s * 6 * k); g.rotate(s * 0.4 * k);
              kit.shape((c) => { c.moveTo(-24, 0); c.quadraticCurveTo(0, s * 16, 24, 0); c.quadraticCurveTo(0, -s * 4, -24, 0); }, s < 0 ? "#9a917e" : "#f1e6cc", 2);
              if (s > 0) kit.shape((c) => c.ellipse(0, 4, 12, 6, 0, 0, Math.PI * 2), "#d9c3a0", 1.4);
              g.restore();
            }
          }
          g.restore();
        }
        // The pearl, lifted up and glowing for a moment.
        if (pearl && pearl.t < 2.4) {
          const k = Math.min(1, pearl.t * 1.5);
          const px = pearl.x + (W / 2 - pearl.x) * k, py = pearl.y + (H * 0.42 - pearl.y) * k;
          kit.splash(px, py, 40 + Math.sin(t * 10) * 4, 40, "#e0b04a", 0.5 * (1 - pearl.t / 2.4), 2);
          kit.shape((c) => c.arc(px, py, 14, 0, Math.PI * 2), "#1d1a16", 2.4, kit.PAPER);
          g.fillStyle = "rgba(241,230,204,.8)"; g.beginPath(); g.arc(px - 5, py - 5, 3.5, 0, Math.PI * 2); g.fill();
        }
        // The knife's trail.
        if (trail.length > 1) kit.line(trail.map((p) => [p.x, p.y]), 3.5, "rgba(29,26,22,.75)", true);
        kit.vignette(0.22);
      },
      result() {
        const score = tossed ? Math.max(0, shucked / tossed - crabbed * 0.08) : 0;
        return { score, stat: `Shucked ${shucked} of ${tossed} · ${crabbed} crab${crabbed === 1 ? "" : "s"} · ${pearl ? "you found the black pearl" : "Fenwick found the black pearl in your leftovers"}` };
      },
    };
  },
});

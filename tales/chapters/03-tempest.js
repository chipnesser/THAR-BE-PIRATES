/* Chapter 3: The Tempest. Verb: drag to steer between rocks you only see in the lightning. */
Tales.register({
  id: 3, act: 1, actName: "The Wreck",
  title: "The Tempest",
  verb: "drag", hint: "drag", hintText: "Drag to steer",
  log: "Ship's log, nightfall. The storm came out of nowhere. The rocks came out of the storm.",
  cliffhanger: "The mast cracks. Then the hull. Then everything.",
  duration: 45,
  quips: [
    ["You found every rock in the sea. Thorough.", "The ship is now several smaller ships."],
    ["The hull is mostly holes, but they're your holes.", "Rough sailing. Rougher steering."],
    ["Steady hand in a mean storm.", "Only a few scrapes. The captain owes you a drink."],
    ["Threaded the needle. In the dark. In a hurricane.", "Not a scratch. The storm took it personally."],
  ],
  create(api) {
    const { kit } = api;
    let shipX = 0.5, targetX = 0.5, hull = 100, hits = 0, invuln = 0;
    let flash = 0, nextFlash = 1.2, dist = 0;
    const rocks = [];
    let nextRock = 2.4;
    const rain = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: api.rand(0.6, 1.2) }));

    function speed(t) { return 0.2 + Math.min(0.18, t * 0.004); } // screen heights per second

    return {
      update(dt, input, t) {
        if (input.down) targetX = api.clamp(input.x / api.w, 0.1, 0.9);
        if (input.keyDir === "left") targetX = Math.max(0.1, targetX - dt * 0.9);
        if (input.keyDir === "right") targetX = Math.min(0.9, targetX + dt * 0.9);
        // A cross-swell nudges the ship; you have to correct.
        const swell = Math.sin(t * 0.7) * 0.03;
        shipX += (targetX + swell - shipX) * Math.min(1, dt * 5);
        invuln = Math.max(0, invuln - dt);
        dist += speed(t) * dt;

        nextFlash -= dt;
        if (nextFlash <= 0) { flash = 1; nextFlash = api.rand(2.0, 3.6); api.sfx.thud(); }
        flash = Math.max(0, flash - dt * 1.6);

        nextRock -= dt;
        if (nextRock <= 0 && t < 42) {
          // Rocks come in rows with one guaranteed gap.
          const count = t > 14 && Math.random() < 0.6 ? 2 : 1;
          const gapAt = api.rand(0.15, 0.85);
          for (let i = 0; i < count; i += 1) {
            let x = api.rand(0.12, 0.88);
            if (Math.abs(x - gapAt) < 0.22) x = gapAt + (x < gapAt ? -0.26 : 0.26);
            rocks.push({ x: api.clamp(x, 0.08, 0.92), y: -0.08, r: api.rand(0.06, 0.1), hit: false, seed: Math.random() * 10 });
          }
          nextRock = Math.max(0.75, 1.5 - t * 0.02);
        }
        for (const r of rocks) {
          r.y += speed(t) * dt;
          if (!r.hit && invuln <= 0) {
            const dx = (r.x - shipX) * api.w, dy = (r.y - 0.78) * api.h;
            if (Math.hypot(dx, dy * 0.8) < r.r * api.w + 18) {
              r.hit = true; hits += 1; hull = Math.max(0, hull - 18); invuln = 1;
              kit.pop("CRUNCH!", r.x * api.w, api.h * 0.66, kit.RED, 30);
              api.sfx.bad(); api.haptic(80);
            }
          }
        }
        for (let i = rocks.length - 1; i >= 0; i -= 1) if (rocks[i].y > 1.2) rocks.splice(i, 1);
        for (const d of rain) { d.y += dt * 1.6 * d.s; d.x -= dt * 0.25 * d.s; if (d.y > 1) { d.y = 0; d.x = Math.random() * 1.2; } }
      },
      hud() { return `Hull ${hull}%`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        // Sea: dark ink with scrolling swell lines.
        g.fillStyle = "#2a3a3a"; g.fillRect(0, 0, W, H);
        g.strokeStyle = "rgba(241,230,204,.25)"; g.lineWidth = 2;
        for (let i = 0; i < 16; i += 1) {
          const y = ((i / 16 + dist * 0.5) % 1) * H;
          g.beginPath();
          for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i + t * 2) * 6);
          g.stroke();
        }
        // Rocks.
        for (const r of rocks) {
          const x = r.x * W, y = r.y * H, rad = r.r * W;
          kit.shape((c) => {
            for (let a = 0; a < 7; a += 1) {
              const ang = (a / 7) * Math.PI * 2;
              const rr = rad * (0.8 + 0.25 * Math.sin(r.seed + a * 2.1));
              a ? c.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.8) : c.moveTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.8);
            }
            c.closePath();
          }, r.hit ? "#5b4b3f" : "#7d7466", 3, kit.PAPER);
          g.strokeStyle = "rgba(241,230,204,.6)"; g.lineWidth = 2;
          g.beginPath(); g.ellipse(x, y + rad * 0.3, rad * 1.25, rad * 0.45, 0, 0, Math.PI); g.stroke();
        }
        // The ship (top-down), blinking after a hit.
        const sx = shipX * W, sy = H * 0.78;
        if (!(invuln > 0 && Math.floor(t * 12) % 2)) {
          g.save(); g.translate(sx, sy); g.rotate((targetX - shipX) * 1.2);
          kit.shape((c) => { c.moveTo(0, -40); c.quadraticCurveTo(22, -10, 16, 34); c.lineTo(-16, 34); c.quadraticCurveTo(-22, -10, 0, -40); }, "#8a6a3a", 3, kit.PAPER);
          kit.shape((c) => c.rect(-26, -8, 52, 8), kit.PAPER, 2.5);
          kit.shape((c) => c.arc(0, -4, 5, 0, Math.PI * 2), kit.INK, 0);
          g.restore();
        }
        // Darkness: a lantern glow around the ship; lightning lights everything.
        const dark = 0.86 * (1 - flash);
        const glow = g.createRadialGradient(sx, sy - 40, 40, sx, sy - 40, H * 0.42);
        glow.addColorStop(0, `rgba(10,14,16,${dark * 0.15})`);
        glow.addColorStop(1, `rgba(10,14,16,${dark})`);
        g.fillStyle = glow; g.fillRect(0, 0, W, H);
        if (flash > 0.7) {
          g.strokeStyle = `rgba(255,252,235,${flash})`; g.lineWidth = 3;
          g.beginPath();
          let lx = W * (0.2 + (t * 7 % 0.6)), ly = 0;
          g.moveTo(lx, ly);
          while (ly < H * 0.35) { lx += api.rand(-24, 24); ly += api.rand(18, 34); g.lineTo(lx, ly); }
          g.stroke();
          g.fillStyle = `rgba(255,252,235,${(flash - 0.7) * 0.5})`; g.fillRect(0, 0, W, H);
        }
        // Rain.
        g.strokeStyle = "rgba(241,230,204,.35)"; g.lineWidth = 1.2;
        g.beginPath();
        for (const d of rain) { g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W - 6, d.y * H + 16); }
        g.stroke();
        if (t > 42.5) kit.text("CRACK!", W / 2, H * 0.4, 44, { color: kit.RED });
      },
      result() { return { score: hull / 100, stat: `Hull at ${hull}% · ${hits} rock${hits === 1 ? "" : "s"} hit` }; },
    };
  },
});

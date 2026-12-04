/* Chapter 3: The Tempest. Verb: drag to steer between rocks you only see in the lightning. */
Tales.register({
  id: 3, act: 1, actName: "The Wreck",
  title: "The Tempest",
  verb: "drag", hint: "drag", hintText: "Drag to steer",
  log: "Ship's log, nightfall. The storm came out of nowhere. The rocks came out of the storm.",
  cliffhanger: "The mast cracks. Then the hull. Then everything.",
  duration: 45,
  music: { bpm: 132, start: 0 },
  quips: [
    ["You found every rock in the sea. Thorough.", "The ship is now several smaller ships."],
    ["The hull is mostly holes, but they're your holes.", "Rough sailing. Rougher steering."],
    ["Steady hand in a mean storm.", "Only a few scrapes. The captain owes you a drink."],
    ["Threaded the needle. In the dark. In a hurricane.", "Not a scratch. The storm took it personally."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    let shipX = 0.5, targetX = 0.5, hull = 100, hits = 0, invuln = 0;
    let flash = 0, nextFlash = 1.2, dist = 0, boltSeed = 0;
    const rocks = [];
    let nextRock = 2.4;
    const rain = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: api.rand(0.6, 1.2) }));

    function speed(t) { return 0.2 + Math.min(0.18, t * 0.004); } // screen heights per second

    return {
      update(dt, input, t) {
        if (input.down) targetX = api.clamp(input.x / api.w, 0.1, 0.9);
        if (input.keyDir === "left") targetX = Math.max(0.1, targetX - dt * 0.9);
        if (input.keyDir === "right") targetX = Math.min(0.9, targetX + dt * 0.9);
        const swell = Math.sin(t * 0.7) * 0.03; // a cross-swell you have to correct for
        shipX += (targetX + swell - shipX) * Math.min(1, dt * 5);
        invuln = Math.max(0, invuln - dt);
        dist += speed(t) * dt;

        nextFlash -= dt;
        if (nextFlash <= 0) { flash = 1; boltSeed = Math.random() * 100; nextFlash = api.rand(2.0, 3.6); api.sfx.thud(); kit.jolt(5); }
        flash = Math.max(0, flash - dt * 1.6);

        nextRock -= dt;
        if (nextRock <= 0 && t < 42) {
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
              kit.pop("CRUNCH!", r.x * api.w, api.h * 0.64, kit.RED, 34);
              kit.burst(shipX * api.w, api.h * 0.76, "#8a6a3a", 12, 300, 300);
              kit.burst(shipX * api.w, api.h * 0.76, P, 8, 240, 200);
              kit.jolt(16);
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
        // Scratchboard night: dark painted sea, pale scratched lines.
        g.fillStyle = "#203534"; g.fillRect(-20, -20, W + 40, H + 40);
        kit.splash(W * 0.5, H * 0.5, W * 0.75, H * 0.55, "#26433f", 0.8, 21);
        for (let i = 0; i < 14; i += 1) {
          const y = ((i / 14 + dist * 0.5) % 1) * H;
          const pts = [];
          for (let x = -10; x <= W + 10; x += 24) pts.push([x, y + Math.sin(x * 0.03 + i + t * 2) * 7]);
          kit.line(pts, 1.3, "rgba(241,230,204,.42)");
          // Whitecaps.
          const cx = ((i * 97 + t * 30) % (W + 40)) - 20;
          kit.line([[cx - 8, y - 2], [cx, y - 7], [cx + 8, y - 2]], 1.6, "rgba(241,230,204,.7)");
        }
        // Rocks with foam rings.
        for (const r of rocks) {
          const x = r.x * W, y = r.y * H, rad = r.r * W;
          kit.shape((c) => {
            for (let a = 0; a < 7; a += 1) {
              const ang = (a / 7) * Math.PI * 2;
              const rr = rad * (0.8 + 0.25 * Math.sin(r.seed + a * 2.1));
              const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr * 0.8;
              a ? c.lineTo(px, py) : c.moveTo(px, py);
            }
            c.closePath();
          }, r.hit ? "#3c332b" : "#5e574c", 3, P);
          kit.shape((c) => c.ellipse(x, y + rad * 0.35, rad * 1.3, rad * 0.45, 0, 0.1, Math.PI - 0.1), null, 2, P);
        }
        // The ship from above, with a painted lantern glow; blinks after a hit.
        const sx = shipX * W, sy = H * 0.78 + Math.sin(t * 3) * 3;
        kit.splash(sx, sy - 10, 58, 50, "#f2c14e", 0.34, 4);
        if (!(invuln > 0 && Math.floor(t * 12) % 2)) {
          g.save(); g.translate(sx, sy); g.rotate((targetX - shipX) * 1.2 + Math.sin(t * 2.2) * 0.05);
          kit.shape((c) => { c.moveTo(0, -44); c.quadraticCurveTo(24, -10, 17, 36); c.lineTo(-17, 36); c.quadraticCurveTo(-24, -10, 0, -44); }, "#8a6a3a", 3, P);
          kit.shape((c) => c.rect(-30, -10, 60, 9), "#f7efdc", 2.5, P);
          kit.shape((c) => c.rect(-22, 12, 44, 7), "#f7efdc", 2, P);
          kit.shape((c) => c.arc(0, -4, 5, 0, Math.PI * 2), kit.INK, 2, P);
          if (hull < 60) kit.line([[-8, 20], [-2, 26], [-6, 32]], 1.6, P);
          if (hull < 30) kit.line([[9, -16], [4, -8], [10, 0]], 1.6, P);
          g.restore();
        }
        // Darkness: a lantern's reach around the ship; lightning lights everything.
        const dark = 0.84 * (1 - flash);
        const glow = g.createRadialGradient(sx, sy - 40, 46, sx, sy - 40, H * 0.42);
        glow.addColorStop(0, `rgba(8,12,14,${dark * 0.12})`);
        glow.addColorStop(1, `rgba(8,12,14,${dark})`);
        g.fillStyle = glow; g.fillRect(-20, -20, W + 40, H + 40);
        if (flash > 0.55) {
          const pts = [];
          let lx = W * (0.2 + (boltSeed % 0.6)), ly = -10;
          let s = boltSeed;
          while (ly < H * 0.38) { pts.push([lx, ly]); s += 1.7; lx += Math.sin(s * 3.1) * 26; ly += 22 + Math.abs(Math.sin(s)) * 14; }
          kit.line(pts, 5, `rgba(255,252,235,${flash})`);
          g.fillStyle = `rgba(255,252,235,${(flash - 0.55) * 0.45})`; g.fillRect(-20, -20, W + 40, H + 40);
        }
        // Rain.
        g.strokeStyle = "rgba(241,230,204,.38)"; g.lineWidth = 1.4;
        g.beginPath();
        for (const d of rain) { g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W - 6, d.y * H + 16); }
        g.stroke();
        if (t > 42.5) kit.text("CRACK!", W / 2, H * 0.4, 48, { color: kit.RED });
      },
      result() { return { score: hull / 100, stat: `Hull at ${hull}% · ${hits} rock${hits === 1 ? "" : "s"} hit` }; },
    };
  },
});

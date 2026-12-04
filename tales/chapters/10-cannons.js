/* Chapter 10: Cannon Duel. Verb: pull back and release, like a slingshot, to arc shots onto the ghost ship. */
Tales.register({
  id: 10, act: 3, actName: "The Pearl",
  title: "Cannon Duel",
  verb: "pull", hint: "drag", hintText: "Pull back · aim the arc · let go to fire",
  log: "Ship's log, dawn. Blackwater came back for us. So did the ship with the black sails.",
  cliffhanger: "Something enormous moves under the boat.",
  duration: 45,
  music: { bpm: 120, start: 0 },
  quips: [
    ["The ghost ship sends its regards. And cannonballs.", "You hit the sea. Repeatedly. It's fine."],
    ["A few hits. The ghosts were annoyed.", "You scared some ghosts. Briefly."],
    ["Good gunnery. Blackwater nodded once.", "Holes in the black sails. Nice."],
    ["Master gunner. Blackwater wants you on her crew for life.", "You sank the unsinkable."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    const G = () => api.h * 0.9;          // gravity, px/s²
    let anchor = null, pull = null, reload = 0, shots = 0, hits = 0, sunk = 0, recoil = 0;
    const balls = [], incoming = [], splashes = [];
    let ship = { x: 0.3, dir: 1, dmg: 0, sinking: 0, appear: 0 };
    let enemyFire = 4;

    const cannon = () => ({ x: api.w / 2, y: api.h * 0.84 });
    const shipY = () => api.h * 0.34;
    const launchVel = (p) => {
      const k = 6.5, max = api.h * 1.45;   // a ~110px pull just reaches the ship
      let vx = p.x * k, vy = p.y * k;
      const m = Math.hypot(vx, vy); if (m > max) { vx *= max / m; vy *= max / m; }
      return { vx, vy };
    };

    return {
      update(dt, input, t) {
        reload = Math.max(0, reload - dt); recoil = Math.max(0, recoil - dt);
        // The ghost ship tacks back and forth across the horizon, faster as it goes on.
        if (ship.sinking > 0) {
          ship.sinking += dt;
          if (ship.sinking > 2.2) ship = { x: Math.random() < 0.5 ? 0.15 : 0.85, dir: Math.random() < 0.5 ? 1 : -1, dmg: 0, sinking: 0, appear: 0 };
        } else {
          ship.appear = Math.min(1, ship.appear + dt * 0.8);
          ship.x += ship.dir * dt * (0.09 + sunk * 0.03 + t * 0.0015);
          if (ship.x > 0.86) ship.dir = -1; if (ship.x < 0.14) ship.dir = 1;
        }
        // Aim: touch anywhere, drag back like a slingshot.
        if (input.justDown) anchor = { x: input.x, y: input.y };
        if (input.down && anchor) pull = { x: anchor.x - input.x, y: anchor.y - input.y };
        if (input.justUp && anchor && pull) {
          if (Math.hypot(pull.x, pull.y) > 24 && reload <= 0) {
            const c = cannon(), v = launchVel(pull);
            balls.push({ x: c.x, y: c.y - 20, vx: v.vx, vy: v.vy, t: 0 });
            shots += 1; reload = 0.6; recoil = 0.25;
            kit.jolt(6); api.sfx.thud();
            kit.burst(c.x, c.y - 30, "#efe6d0", 6, 140, -200);
          }
          anchor = null; pull = null;
        }
        if (!input.down) { anchor = anchor && input.justUp ? null : anchor; }
        for (const b of balls) {
          b.t += dt; b.vy += G() * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.done) continue;
          const sx = ship.x * api.w, sy = shipY();
          if (b.vy > 0 && b.y > sy - 50 && b.y < sy + 14 && Math.abs(b.x - sx) < 70 && ship.sinking === 0 && ship.appear > 0.6) {
            b.done = true; hits += 1; ship.dmg += 1;
            kit.burst(b.x, b.y, "#8a6a3a", 10, 220, 400); kit.burst(b.x, b.y, "#e0b04a", 6, 180, 300);
            kit.pop(ship.dmg >= 3 ? "SHE'S GOING DOWN!" : api.pick(["HIT!", "BOOM!", "Direct hit!"]), b.x, b.y - 50, kit.RED, ship.dmg >= 3 ? 26 : 30);
            kit.jolt(8); api.sfx.good();
            if (ship.dmg >= 3) { ship.sinking = 0.01; sunk += 1; }
          } else if (b.vy > 0 && b.y > sy + 14 && b.y < sy + 40 && !b.missed) {
            b.missed = true; splashes.push({ x: b.x, y: b.y, t: 0 });
          }
        }
        for (let i = balls.length - 1; i >= 0; i -= 1) if (balls[i].done || balls[i].y > api.h + 40) balls.splice(i, 1);
        // They shoot back (for show — it's loud, it shakes, it splashes).
        enemyFire -= dt;
        if (enemyFire <= 0 && ship.sinking === 0 && ship.appear > 0.8) {
          enemyFire = api.rand(2.4, 3.6);
          incoming.push({ x0: ship.x * api.w, y0: shipY() - 10, x1: api.w * api.rand(0.2, 0.8), y1: api.h * api.rand(0.56, 0.7), t: 0 });
          api.tone(90, 0.3, "sawtooth", 0.05, 50);
        }
        for (const c of incoming) { c.t += dt; if (!c.hit && c.t > 1.1) { c.hit = true; splashes.push({ x: c.x1, y: c.y1, t: 0, big: true }); kit.jolt(9); api.sfx.splash(); } }
        for (let i = incoming.length - 1; i >= 0; i -= 1) if (incoming[i].hit) incoming.splice(i, 1);
        for (const s of splashes) s.t += dt;
        for (let i = splashes.length - 1; i >= 0; i -= 1) if (splashes[i].t > 0.8) splashes.splice(i, 1);
      },
      hud() { return `${hits} hit${hits === 1 ? "" : "s"}`; },
      draw(g, t) {
        const W = api.w, H = api.h, sy = shipY();
        kit.paper("#d9cdb2");
        kit.splash(W * 0.5, H * 0.12, W * 0.8, H * 0.16, "#9ba3a5", 0.7, 29);
        kit.splash(W * 0.2, H * 0.24, W * 0.4, H * 0.06, "#efe6d0", 0.6, 9);
        kit.shape((c) => c.rect(-6, H * 0.3, W + 12, H * 0.75), "#4f6466", 2);
        for (let r = 0; r < 7; r += 1) { const y = H * (0.33 + r * 0.06), pts = []; for (let x = -10; x <= W + 10; x += 24) pts.push([x, y + Math.sin(x * 0.04 + t * 2 + r) * (2 + r)]); kit.line(pts, 1.2, "rgba(241,230,204,.4)"); }
        // Ghost ship with black sails (and its damage, and its sinking).
        const sx = ship.x * W;
        g.save(); g.globalAlpha = ship.appear;
        g.translate(sx, sy + (ship.sinking > 0 ? ship.sinking * 40 : 0) + Math.sin(t * 2) * 3); g.rotate(ship.sinking > 0 ? ship.sinking * 0.3 : Math.sin(t * 1.6) * 0.03);
        g.scale(ship.dir, 1);
        kit.shape((c) => { c.moveTo(-60, -10); c.lineTo(60, -10); c.quadraticCurveTo(54, 12, 34, 14); c.lineTo(-40, 14); c.quadraticCurveTo(-58, 8, -60, -10); c.closePath(); }, "#1d1a16", 2.4, P);
        for (const mx of [-22, 18]) {
          kit.line([[mx, -10], [mx, -86]], 2.4, P);
          kit.shape((c) => { c.moveTo(mx - 22, -80); c.lineTo(mx + 22, -80); c.quadraticCurveTo(mx + 30, -60, mx + 20, -34); c.lineTo(mx - 20, -34); c.quadraticCurveTo(mx - 14, -60, mx - 22, -80); }, "#2b2620", 1.8, P);
        }
        for (let d = 0; d < ship.dmg; d += 1) kit.line([[-30 + d * 22, -76 + d * 8], [-24 + d * 22, -60 + d * 8], [-32 + d * 22, -48 + d * 8]], 2, P);
        kit.shape((c) => { c.moveTo(18, -86); c.lineTo(38, -82 + Math.sin(t * 8) * 3); c.lineTo(18, -76); c.closePath(); }, "#1d1a16", 1.2, P);
        g.restore();
        if (ship.sinking > 0) kit.splash(sx, sy + 20, 60 + ship.sinking * 20, 16, "#efe6d0", 0.6, 7);
        // Incoming enemy shots (an arc toward you) and splashes.
        for (const c of incoming) {
          const k = c.t / 1.1, x = c.x0 + (c.x1 - c.x0) * k, y = c.y0 + (c.y1 - c.y0) * k - Math.sin(k * Math.PI) * H * 0.18;
          kit.shape((cc) => cc.arc(x, y, 4 + k * 8, 0, Math.PI * 2), kit.INK, 1.2, P);
        }
        for (const s of splashes) { const k = s.t / 0.8; kit.splash(s.x, s.y - k * 20, (s.big ? 40 : 22) * (0.5 + k), (s.big ? 60 : 30) * (1 - k * 0.6), "#efe6d0", 0.8 * (1 - k), 3); }
        // Your shots.
        for (const b of balls) kit.shape((c) => c.arc(b.x, b.y, 8, 0, Math.PI * 2), kit.INK, 1.6, P);
        // Aim preview: dotted arc.
        if (pull && Math.hypot(pull.x, pull.y) > 12) {
          const c = cannon(), v = launchVel(pull);
          let x = c.x, y = c.y - 20, vx = v.vx, vy = v.vy;
          g.fillStyle = reload > 0 ? "rgba(241,230,204,.35)" : "rgba(241,230,204,.9)";
          for (let i = 0; i < 26; i += 1) { for (let k = 0; k < 3; k += 1) { vy += G() * 0.016; x += vx * 0.016; y += vy * 0.016; } if (y > H) break; g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
          kit.line([[anchor.x, anchor.y], [anchor.x - pull.x, anchor.y - pull.y]], 2, "rgba(241,230,204,.6)", true);
        }
        // Your deck and cannon.
        kit.shape((c) => c.rect(-6, H * 0.86, W + 12, H * 0.2), "#7a5634", 2.6);
        kit.shape((c) => c.rect(-6, H * 0.84, W + 12, 12), "#8a6a3a", 2.4);
        const c = cannon();
        const ang = pull ? Math.atan2(-(pull.y), pull.x) : -Math.PI / 2;
        g.save(); g.translate(c.x, c.y - recoil * 30); g.rotate(ang + Math.PI / 2);
        kit.shape((cc) => { cc.moveTo(-16, 0); cc.lineTo(-11, -64); cc.lineTo(11, -64); cc.lineTo(16, 0); cc.closePath(); }, "#1d1a16", 2.4, P);
        kit.shape((cc) => cc.rect(-14, -70, 28, 8), "#1d1a16", 2, P);
        g.restore();
        kit.shape((cc) => cc.arc(c.x - 26, c.y + 10, 14, 0, Math.PI * 2), "#7a5634", 2.4);
        kit.shape((cc) => cc.arc(c.x + 26, c.y + 10, 14, 0, Math.PI * 2), "#7a5634", 2.4);
        if (reload > 0) kit.text("reloading…", W / 2, H * 0.97, 14, { italic: true, color: P, outline: false });
        kit.vignette(0.25);
      },
      result() {
        return { score: Math.min(1, hits / 8), stat: `${hits} hits from ${shots} shots · ${sunk} ship${sunk === 1 ? "" : "s"} sunk` };
      },
    };
  },
});

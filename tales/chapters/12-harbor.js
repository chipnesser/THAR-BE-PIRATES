/* Chapter 12: Safe Harbor. Verb: trace the course home on the old chart; dodge the sea serpents. */
Tales.register({
  id: 12, act: 3, actName: "The Pearl",
  title: "Safe Harbor",
  verb: "trace", hint: "drag", hintText: "Drag the ship along the course home",
  log: "Ship's log, the last page. Blackwater hands you the wheel and an old chart. “Take us home,” she says.",
  cliffhanger: "There's a light on the dock. It looks a lot like an oyster bar.",
  duration: 50,
  music: { bpm: 104, start: 0 },
  quips: [
    ["Home, eventually. The scenic route.", "You found every serpent on the chart."],
    ["Late, wet, and home.", "The crew counted the bumps. They lost count."],
    ["Smooth sailing. Blackwater almost smiled.", "A clean course. The chart approves."],
    ["Fastest crossing in Blackwater's log.", "Straight home. Not a scratch."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    const WAY = [[0.2, 0.86], [0.44, 0.8], [0.72, 0.72], [0.78, 0.6], [0.56, 0.53], [0.27, 0.47], [0.24, 0.36], [0.46, 0.28], [0.72, 0.24], [0.8, 0.13]];
    let route = [], total = 0;
    function build() {
      // Catmull-Rom through the waypoints, sampled densely, with running arc length.
      const pts = WAY.map(([x, y]) => [x * api.w, y * api.h]);
      route = [];
      for (let i = 0; i < pts.length - 1; i += 1) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        for (let k = 0; k < 24; k += 1) {
          const t = k / 24, t2 = t * t, t3 = t2 * t;
          const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
          route.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
        }
      }
      route.push({ x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] });
      total = 0; route[0].s = 0;
      for (let i = 1; i < route.length; i += 1) { total += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y); route[i].s = total; }
    }
    build();
    const at = (s) => {
      let i = route.findIndex((p) => p.s >= s); if (i <= 0) i = 1;
      const a = route[i - 1], b = route[i], k = (s - a.s) / Math.max(1e-6, b.s - a.s);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang: Math.atan2(b.y - a.y, b.x - a.x) };
    };
    let prog = 0, finishedAt = null, bumps = 0, hitCool = 0, offCourse = 0;
    const serpents = [{ along: 0.33, phase: 0, speed: 0.55, span: 0.26 }, { along: 0.68, phase: 2, speed: 0.7, span: 0.3 }];
    const serpentPos = (sp, t) => {
      const c = at(total * sp.along), nx = -Math.sin(c.ang), ny = Math.cos(c.ang);
      const off = Math.sin(t * sp.speed + sp.phase) * api.w * sp.span;
      return { x: c.x + nx * off, y: c.y + ny * off, ang: c.ang + Math.PI / 2 * Math.sign(Math.cos(t * sp.speed + sp.phase)) };
    };

    return {
      done: false,
      update(dt, input, t) {
        hitCool = Math.max(0, hitCool - dt); offCourse = Math.max(0, offCourse - dt);
        if (finishedAt !== null) { if (t - finishedAt > 1.8) this.done = true; return; }
        if (input.down && hitCool <= 0) {
          // Find the closest point of the course a little ahead of the ship.
          let best = null, bd = Infinity;
          for (const p of route) {
            if (p.s < prog - 20 || p.s > prog + 90) continue;
            const d = Math.hypot(p.x - input.x, p.y - input.y);
            if (d < bd) { bd = d; best = p; }
          }
          if (best && bd < 40) prog = Math.max(prog, best.s);
          else if (bd < 120) offCourse = 0.3;
        }
        const ship = at(prog);
        for (const sp of serpents) {
          const sp2 = serpentPos(sp, t);
          if (hitCool <= 0 && Math.hypot(sp2.x - ship.x, sp2.y - ship.y) < 34) {
            hitCool = 1.2; bumps += 1; prog = Math.max(0, prog - 70);
            kit.pop("SERPENT!", ship.x, ship.y - 34, kit.RED, 28);
            kit.jolt(12); api.sfx.bad(); api.haptic(60);
          }
        }
        if (prog >= total - 2) { prog = total; finishedAt = t; kit.pop("HOME!", api.w / 2, api.h * 0.4, kit.INK, 48); api.sfx.star(); kit.jolt(8); }
      },
      hud() { return `${Math.round((prog / total) * 100)}% home`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        // An old chart: aged paper, coastlines, a compass rose, a sea monster or two.
        kit.paper("#e9d8b0");
        kit.splash(W * 0.1, H * 0.92, W * 0.3, H * 0.1, "#c9a66b", 0.35, 3);
        kit.splash(W * 0.9, H * 0.08, W * 0.3, H * 0.1, "#c9a66b", 0.35, 5);
        g.strokeStyle = "rgba(29,26,22,.12)"; g.lineWidth = 1;
        for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
        for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        // The island you leave and the harbor you head for.
        kit.shape((c) => { c.moveTo(-10, H * 0.82); c.quadraticCurveTo(W * 0.12, H * 0.8, W * 0.16, H * 0.88); c.quadraticCurveTo(W * 0.2, H * 0.97, -10, H + 10); c.closePath(); }, "#a8b37a", 2.4);
        kit.text("Fenwick's Rock", W * 0.1, H * 0.95, 13, { italic: true, outline: false });
        kit.shape((c) => { c.moveTo(W * 0.62, -10); c.quadraticCurveTo(W * 0.68, H * 0.06, W * 0.86, H * 0.08); c.quadraticCurveTo(W * 0.98, H * 0.1, W + 10, H * 0.05); c.lineTo(W + 10, -10); c.closePath(); }, "#a8b37a", 2.4);
        const hx = W * 0.82, hy = H * 0.08;
        kit.splash(hx, hy, 30 + Math.sin(t * 5) * 3, 24, "#e0b04a", finishedAt !== null ? 0.9 : 0.55, 4);
        kit.shape((c) => c.rect(hx - 14, hy - 10, 28, 18), "#7a5634", 2);
        kit.shape((c) => { c.moveTo(hx - 18, hy - 10); c.lineTo(hx, hy - 24); c.lineTo(hx + 18, hy - 10); c.closePath(); }, kit.INK, 1.6);
        kit.text("Home", W * 0.68, H * 0.03, 13, { italic: true, outline: false });
        // Compass rose.
        const cx = W * 0.14, cy = H * 0.18;
        for (let i = 0; i < 4; i += 1) { const a = i * Math.PI / 2; kit.shape((c) => { c.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); c.lineTo(cx + Math.cos(a + 0.4) * 9, cy + Math.sin(a + 0.4) * 9); c.lineTo(cx + Math.cos(a - 0.4) * 9, cy + Math.sin(a - 0.4) * 9); c.closePath(); }, i === 3 ? "#b8402a" : kit.INK, 1.4); }
        kit.shape((c) => c.arc(cx, cy, 24, 0, Math.PI * 2), null, 1.4);
        // The dotted course: inked where you've sailed, faint ahead.
        for (let i = 0; i < route.length; i += 3) {
          const p = route[i];
          g.fillStyle = p.s <= prog ? "#b8402a" : "rgba(29,26,22,.45)";
          g.beginPath(); g.arc(p.x, p.y, p.s <= prog ? 3.4 : 2.6, 0, Math.PI * 2); g.fill();
        }
        // Sea serpents looping across the course.
        for (const sp of serpents) {
          const s = serpentPos(sp, t);
          const pts = [];
          for (let k = 0; k < 6; k += 1) pts.push([s.x - Math.cos(s.ang) * k * 12, s.y - Math.sin(s.ang) * k * 12 + Math.sin(t * 6 + k) * 6]);
          kit.line(pts, 11, "#1f6f6b", true);
          kit.shape((c) => c.ellipse(s.x, s.y, 12, 9, s.ang, 0, Math.PI * 2), "#1f6f6b", 2);
          g.fillStyle = kit.INK; g.beginPath(); g.arc(s.x + Math.cos(s.ang) * 5, s.y + Math.sin(s.ang) * 5 - 3, 2, 0, Math.PI * 2); g.fill();
        }
        // Your ship.
        const ship = at(prog);
        g.save(); g.translate(ship.x, ship.y); g.rotate(ship.ang + (offCourse > 0 ? Math.sin(t * 40) * 0.15 : 0));
        kit.shape((c) => { c.moveTo(18, 0); c.quadraticCurveTo(6, -10, -14, -8); c.lineTo(-14, 8); c.quadraticCurveTo(6, 10, 18, 0); }, "#7a5634", 2.2);
        kit.shape((c) => c.rect(-6, -14, 12, 28), "#f7efdc", 1.6);
        g.restore();
        if (offCourse > 0) kit.text("stay on the course", W / 2, H * 0.97, 15, { italic: true, outline: false });
        kit.vignette(0.24);
      },
      result() {
        if (finishedAt !== null) {
          const speed = api.clamp(1 - (finishedAt - 16) / 22, 0, 1);
          return { score: 0.62 + 0.38 * speed, stat: `Home in ${finishedAt.toFixed(1)}s · ${bumps} serpent${bumps === 1 ? "" : "s"}` };
        }
        return { score: (prog / total) * 0.55, stat: `${Math.round((prog / total) * 100)}% of the way · the tide brought you the rest` };
      },
    };
  },
});

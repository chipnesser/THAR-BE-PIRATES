/* Chapter 7: The Dark Cave. Verb: drag your lantern to find the chalk marks. Don't wake the skeletons. */
Tales.register({
  id: 7, act: 2, actName: "The Island",
  title: "The Dark Cave",
  verb: "drag", hint: "drag", hintText: "Drag your lantern · find the chalk marks",
  log: "Ship's log, dusk. The Admiral's way ends at a cave. Fenwick marked the path in chalk, years ago. He will not go in.",
  cliffhanger: "Your crewmates are waiting at the cave mouth. With swords.",
  duration: 45,
  music: { bpm: 84, start: 0 },
  quips: [
    ["The skeletons say hi. Repeatedly.", "You toured the cave thoroughly. Too thoroughly."],
    ["Lost a while. Found the way. Kept your bones.", "A slow walk in the dark, but a walk."],
    ["Steady lantern. The bats were impressed.", "In and out with barely a rattle."],
    ["Like you'd been here before.", "Not one skeleton woke up. Ninja."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    let lx = api.w / 2, ly = api.h * 0.6, chambers = 0, grabs = 0, stun = 0, fade = 0, found = 0;
    let room = null;
    const RADIUS = () => Math.min(api.w, api.h) * 0.3;

    function newRoom() {
      const W = api.w, H = api.h;
      const spot = () => ({ x: api.rand(0.14, 0.86) * W, y: api.rand(0.18, 0.86) * H });
      const far = (a, list, d) => list.every((b) => Math.hypot(a.x - b.x, a.y - b.y) > d);
      // The first mark is closer, so the idea clicks fast.
      const minD = chambers === 0 ? H * 0.18 : H * 0.3;
      let mark; do { mark = spot(); } while (Math.hypot(mark.x - lx, mark.y - ly) < minD || (chambers === 0 && Math.hypot(mark.x - lx, mark.y - ly) > H * 0.35));
      const things = [mark];
      const skel = [];
      for (let i = 0; i < Math.min(4, 2 + Math.floor(chambers / 2)); i += 1) {
        let s, n = 0; do { s = spot(); n += 1; } while (!far(s, things, 90) && n < 30);
        things.push(s); skel.push({ ...s, heat: 0, wake: 0, flip: Math.random() < 0.5 });
      }
      const bats = Array.from({ length: 3 }, () => ({ ...spot(), fly: 0, vx: api.rand(-1, 1), vy: -1 }));
      const rocks = Array.from({ length: 9 }, () => ({ ...spot(), r: api.rand(18, 46), s: Math.random() * 10 }));
      room = { mark: { ...mark, heat: 0, dir: api.pick([-1, 1]) }, skel, bats, rocks };
    }
    newRoom();

    return {
      update(dt, input, t) {
        stun = Math.max(0, stun - dt);
        if (fade > 0) { fade -= dt; if (fade <= 0) newRoom(); return; }
        if (input.down && stun <= 0) {
          lx += (input.x - lx) * Math.min(1, dt * 14);
          ly += (input.y - ly) * Math.min(1, dt * 14);
        }
        const R = RADIUS();
        const lit = (p, f = 0.55) => Math.hypot(p.x - lx, p.y - ly) < R * f;
        if (stun <= 0 && lit(room.mark, 0.45)) {
          room.mark.heat += dt;
          if (room.mark.heat > 0.45) {
            chambers += 1; found += 1; fade = 0.55;
            kit.pop("This way!", room.mark.x, room.mark.y - 40, kit.PAPER, 26);
            api.sfx.good(); kit.jolt(3);
          }
        }
        for (const s of room.skel) {
          if (s.wake > 0) { s.wake -= dt; continue; }
          s.heat = lit(s, 0.5) ? s.heat + dt : Math.max(0, s.heat - dt * 0.6);
          if (s.heat > 0.8) {
            s.wake = 2.2; s.heat = 0; grabs += 1; stun = 1.3;
            kit.pop("RATTLE!", s.x, s.y - 40, kit.RED, 32);
            kit.jolt(14); api.sfx.bad(); api.haptic(70);
          }
        }
        for (const b of room.bats) {
          if (!b.fly && lit(b, 0.6)) { b.fly = 0.01; api.tone(1400, 0.12, "square", 0.02, 2200); kit.jolt(2); }
          if (b.fly) { b.fly += dt; b.x += b.vx * 260 * dt; b.y += b.vy * 200 * dt; }
        }
      },
      hud() { return `${chambers} chamber${chambers === 1 ? "" : "s"}`; },
      draw(g, t) {
        const W = api.w, H = api.h, R = RADIUS();
        // The cave itself (drawn fully, then darkness laid over it).
        kit.paper("#8f8676");
        for (const r of room.rocks) kit.shape((c) => { for (let a = 0; a < 6; a += 1) { const ang = a / 6 * Math.PI * 2, rr = r.r * (0.8 + 0.25 * Math.sin(r.s + a * 2)); a ? c.lineTo(r.x + Math.cos(ang) * rr, r.y + Math.sin(ang) * rr * 0.7) : c.moveTo(r.x + Math.cos(ang) * rr, r.y + Math.sin(ang) * rr * 0.7); } c.closePath(); }, "#6b6356", 2.2);
        // Chalk mark: an arrow with a little X.
        const m = room.mark;
        kit.line([[m.x - 26 * m.dir, m.y], [m.x + 22 * m.dir, m.y]], 5, P);
        kit.line([[m.x + 8 * m.dir, m.y - 14], [m.x + 24 * m.dir, m.y], [m.x + 8 * m.dir, m.y + 14]], 5, P);
        kit.line([[m.x - 30, m.y - 30], [m.x - 18, m.y - 18]], 3, P); kit.line([[m.x - 18, m.y - 30], [m.x - 30, m.y - 18]], 3, P);
        if (m.heat > 0) kit.shape((c) => c.arc(m.x, m.y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, m.heat / 0.45)), null, 3, kit.GOLD);
        // Sleeping skeletons; they stir as the light lingers.
        for (const s of room.skel) {
          const stir = s.wake > 0 ? 1 : s.heat / 0.8;
          const shake = stir > 0.3 ? Math.sin(t * 40) * stir * 3 : 0;
          g.save(); g.translate(s.x + shake, s.y); if (s.flip) g.scale(-1, 1);
          kit.shape((c) => c.ellipse(0, -6, 15, 14, 0, 0, Math.PI * 2), P, 2.4);
          g.fillStyle = kit.INK; g.beginPath(); g.arc(-5, -8, 3.6 + stir * 1.5, 0, Math.PI * 2); g.arc(6, -8, 3.6 + stir * 1.5, 0, Math.PI * 2); g.fill();
          kit.line([[-6, 4], [6, 4]], 2);
          for (let k = 0; k < 4; k += 1) kit.line([[-14, 16 + k * 7], [14, 16 + k * 7]], 2.2, P);
          kit.line([[0, 10], [0, 42]], 3, P);
          const reach = s.wake > 0 ? 1 : stir;
          kit.line([[12, 18], [26 + reach * 18, 12 - reach * 22], [36 + reach * 22, 4 - reach * 28]], 2.6, P);
          g.restore();
        }
        for (const b of room.bats) {
          if (b.fly > 2) continue;
          const f = Math.sin(t * (b.fly ? 30 : 2)) * (b.fly ? 10 : 3);
          kit.shape((c) => { c.moveTo(b.x - 18, b.y - f); c.quadraticCurveTo(b.x - 8, b.y - 2, b.x, b.y + 3); c.quadraticCurveTo(b.x + 8, b.y - 2, b.x + 18, b.y - f); c.quadraticCurveTo(b.x, b.y + 8, b.x - 18, b.y - f); }, kit.INK, 1.4);
        }
        // Darkness with a lantern-shaped hole; it gutters when you're grabbed.
        const flick = stun > 0 ? 0.35 + Math.random() * 0.3 : 1 + Math.sin(t * 13) * 0.03;
        const r = R * flick;
        const grd = g.createRadialGradient(lx, ly, r * 0.55, lx, ly, r);
        grd.addColorStop(0, "rgba(10,9,8,0)"); grd.addColorStop(1, "rgba(10,9,8,.97)");
        g.fillStyle = grd; g.fillRect(-20, -20, W + 40, H + 40);
        g.fillStyle = "rgba(10,9,8,.97)";
        g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.arc(lx, ly, r, 0, Math.PI * 2, true); g.fill("evenodd");
        // Warmer, warmer: the flame brightens as you near the chalk mark.
        const near = Math.max(0, 1 - Math.hypot(m.x - lx, m.y - ly) / (R * 3));
        kit.splash(lx, ly, r * (0.5 + near * 0.35), r * (0.45 + near * 0.3), "#e0b04a", 0.16 + near * 0.3, 6);
        if (near > 0.45) {
          // Faint chalk dust glinting through the dark.
          g.fillStyle = `rgba(241,230,204,${(near - 0.45) * 0.9})`;
          for (let i = 0; i < 6; i += 1) { const a = t * 2 + i; g.fillRect(m.x + Math.cos(a * 1.7) * 30, m.y + Math.sin(a * 2.3) * 24, 2.5, 2.5); }
        }
        if (t < 3.6) {
          // Show what to look for.
          const a = Math.min(1, t * 3, (3.6 - t) * 2.5);
          g.save(); g.globalAlpha = a;
          const sx = W / 2, sy = H * 0.3;
          g.fillStyle = "rgba(61,56,49,.95)"; g.beginPath(); g.arc(sx, sy, 62, 0, Math.PI * 2); g.fill();
          kit.line([[sx - 26, sy], [sx + 22, sy]], 5, P); kit.line([[sx + 8, sy - 14], [sx + 24, sy], [sx + 8, sy + 14]], 5, P);
          kit.line([[sx - 30, sy - 30], [sx - 18, sy - 18]], 3, P); kit.line([[sx - 18, sy - 30], [sx - 30, sy - 18]], 3, P);
          kit.text("Find marks like this", sx, sy + 86, 20, { color: P, outlineColor: kit.INK, italic: true });
          g.restore();
        }
        // The lantern itself.
        kit.line([[lx, ly - 26], [lx, ly - 18]], 2, P);
        kit.shape((c) => c.rect(lx - 9, ly - 18, 18, 22), "#e0b04a", 2, P);
        if (fade > 0) { g.fillStyle = `rgba(10,9,8,${1 - Math.abs(fade - 0.275) / 0.275})`; g.fillRect(-20, -20, W + 40, H + 40); }
      },
      result() {
        const score = Math.max(0, Math.min(1, chambers / 6 - grabs * 0.05));
        return { score, stat: `${chambers} chambers crossed · ${grabs} skeleton${grabs === 1 ? "" : "s"} woken` };
      },
    };
  },
});

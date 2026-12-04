/* Chapter 4: Overboard. Verb: hold to dive and swim under the waves, release to breathe. */
Tales.register({
  id: 4, act: 1, actName: "The Wreck",
  title: "Overboard",
  verb: "hold", hint: "hold", hintText: "Hold to dive under waves · let go to breathe",
  log: "Ship's log, unknown hour. There is no ship. There is a light on a beach, very far away.",
  cliffhanger: "The light on the beach is a lantern. Someone is holding it.",
  duration: 50,
  music: { bpm: 92, start: 0 },
  quips: [
    ["The tide carried you in. Eventually. Face-first.", "You reached the beach the way driftwood does."],
    ["Soggy, sputtering, alive.", "Half drowned. The good half made it."],
    ["Strong swimmer. Stronger lungs.", "You beat the waves. Most of them."],
    ["You swam like you owed the sea money.", "Under every wave. The fish were taking notes."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    let progress = 0, breath = 1, under = false, gasping = 0, tumbles = 0, ducked = 0, tumbleSpin = 0;
    let finishedAt = null;
    const waves = [];
    let nextWave = 3.6;
    const fish = Array.from({ length: 4 }, (_, i) => ({ x: Math.random(), y: 0.62 + i * 0.08, v: api.rand(0.04, 0.09) * (i % 2 ? 1 : -1) }));
    const debris = [{ x: 0.12, kind: "barrel" }, { x: 0.7, kind: "plank" }];

    return {
      done: false,
      update(dt, input, t) {
        for (const f of fish) { f.x = (f.x + f.v * dt + 1.2) % 1.2; }
        for (const d of debris) d.x -= dt * 0.03;
        tumbleSpin = Math.max(0, tumbleSpin - dt);
        if (finishedAt !== null) { if (t - finishedAt > 1.6) this.done = true; return; }
        gasping = Math.max(0, gasping - dt);
        const wantsUnder = input.down && gasping <= 0;
        if (wantsUnder !== under) {
          under = wantsUnder;
          kit.burst(api.w * 0.35, api.h * 0.42, P, 6, 160, 500);
          api.sfx.splash();
        }
        if (under) {
          breath -= dt / 3.4;
          progress += dt * 0.052;
          if (breath <= 0) {
            breath = 0; under = false; gasping = 1.1;
            kit.pop("GASP!", api.w * 0.35, api.h * 0.32, kit.RED, 32);
            kit.jolt(6);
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
            if (under) { ducked += 1; kit.pop("Under it!", api.w * 0.35, api.h * 0.6, kit.TEAL, 24); api.sfx.good(); kit.jolt(3); }
            else {
              tumbles += 1; progress = Math.max(0, progress - 0.06); tumbleSpin = 0.7;
              kit.pop("TUMBLED!", api.w * 0.35, api.h * 0.28, kit.RED, 34);
              kit.burst(api.w * 0.35, api.h * 0.4, P, 14, 280, 500);
              kit.jolt(15);
              api.sfx.thud(); api.haptic(70);
            }
          }
        }
        for (let i = waves.length - 1; i >= 0; i -= 1) if (waves[i].x > 1.4) waves.splice(i, 1);

        if (progress >= 1) { progress = 1; finishedAt = t; kit.pop("ASHORE!", api.w / 2, api.h * 0.28, kit.INK, 44); api.sfx.star(); }
      },
      hud() { return `${Math.round(progress * 100)}% to shore`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        const sea = H * 0.42;
        const surfaceY = (x) => {
          let y = sea + Math.sin(x * 0.04 + t * 3) * 4;
          for (const w of waves) { const d = (x / W - w.x) / 0.12; y -= Math.exp(-d * d) * H * 0.12; }
          return y;
        };
        // Night sky, moon, and the far beach with its lantern growing closer.
        g.fillStyle = "#22292a"; g.fillRect(-20, -20, W + 40, sea + 20);
        kit.splash(W * 0.22, H * 0.1, 26, 24, "#f1e6cc", 0.9, 2);
        g.fillStyle = "rgba(241,230,204,.75)";
        for (let i = 0; i < 26; i += 1) { const tw = Math.sin(t * 2 + i) > 0.6 ? 3 : 2; g.fillRect((i * 97) % W, (i * 53) % (sea * 0.8), tw, tw); }
        const beachX = W * (1.05 - progress * 0.45);
        kit.shape((c) => { c.moveTo(beachX, sea); c.quadraticCurveTo(beachX + W * 0.2, sea - 30 - progress * 40, W + 20, sea - 10 - progress * 30); c.lineTo(W + 20, sea); c.closePath(); }, "#3d3a2c", 2.5, P);
        // Palm.
        const palmX = beachX + W * 0.26, palmY = sea - 22 - progress * 32;
        kit.line([[palmX, palmY], [palmX - 4, palmY - 24 - progress * 20], [palmX + 2, palmY - 44 - progress * 34]], 3, P);
        for (let i = 0; i < 4; i += 1) {
          const a = -2.6 + i * 0.75 + Math.sin(t + i) * 0.05, tx = palmX + 2, ty = palmY - 44 - progress * 34;
          kit.line([[tx, ty], [tx + Math.cos(a) * 18, ty + Math.sin(a) * 12 - 4], [tx + Math.cos(a) * 30, ty + Math.sin(a) * 20 + 6]], 2.4, P);
        }
        const lx = beachX + W * 0.12, ly = sea - 22 - progress * 40 + Math.sin(t * 1.3) * 2;
        kit.splash(lx, ly, 26 + progress * 34, 22 + progress * 30, "#e0b04a", 0.5 + Math.sin(t * 9) * 0.05, 8);
        kit.shape((c) => c.rect(lx - 5, ly - 6, 10, 12), "#e0b04a", 1.6, P);
        // Water body: a painted teal wash under the moving surface.
        g.save();
        g.beginPath(); g.moveTo(-20, H + 20);
        for (let x = -20; x <= W + 20; x += 8) g.lineTo(x, surfaceY(x));
        g.lineTo(W + 20, H + 20); g.closePath();
        g.fillStyle = "#1d4f4e"; g.fill(); g.clip();
        kit.splash(W * 0.5, H * 0.72, W * 0.9, H * 0.35, "#1f6f6b", 0.7, 13);
        kit.hatch(0, sea, W, H - sea, 13, 0.25, -0.4);
        // Fish and sinking wreckage.
        for (const f of fish) {
          const fx = f.x * W - W * 0.1, fy = f.y * H + Math.sin(t * 2 + f.y * 9) * 6, dir = Math.sign(f.v);
          kit.shape((c) => { c.ellipse(fx, fy, 12, 6, 0, 0, Math.PI * 2); }, "#e0b04a", 1.8, P);
          kit.line([[fx - dir * 12, fy], [fx - dir * 20, fy - 6], [fx - dir * 20, fy + 6], [fx - dir * 12, fy]], 1.6, P);
        }
        for (const d of debris) {
          const dx = ((d.x % 1.3) + 1.3) % 1.3 * W, dy = surfaceY(dx) + 4;
          if (d.kind === "barrel") kit.shape((c) => c.ellipse(dx, dy, 14, 10, 0.3, 0, Math.PI * 2), "#8a6a3a", 2, P);
          else kit.shape((c) => c.rect(dx - 26, dy - 3, 52, 7), "#8a6a3a", 2, P);
        }
        g.restore();
        // Surface line in pale ink, with the crests.
        const pts = [];
        for (let x = -20; x <= W + 20; x += 10) pts.push([x, surfaceY(x)]);
        kit.line(pts, 3, P);
        for (const w of waves) {
          if (w.x < -0.1 || w.x > 1.2) continue;
          const cx = w.x * W, cy = surfaceY(cx);
          kit.line([[cx - 16, cy + 6], [cx - 4, cy - 4], [cx + 10, cy + 2], [cx + 4, cy + 8]], 2.4, P);
          if (!w.hit && w.x > 0.05 && w.x < 0.35) kit.text("WAVE!", cx, cy - 26, 20, { color: P, outlineColor: kit.INK });
        }
        // You.
        const px = W * 0.35;
        const py = under ? sea + H * 0.17 + Math.sin(t * 4) * 6 : surfaceY(px) - 2 + Math.sin(t * 3) * 3;
        g.save(); g.translate(px, py);
        if (tumbleSpin > 0) g.rotate(tumbleSpin * 9);
        if (under) {
          // Side-view breaststroke: arms sweep forward and out, legs flutter, cheeks puffed.
          g.rotate(0.06 + Math.sin(t * 2.5) * 0.04);
          g.scale(1.35, 1.35);
          const ph = (t * 1.6) % 1;
          const reach = ph < 0.45 ? ph / 0.45 : 1 - (ph - 0.45) / 0.55;
          const glide = Math.sin(ph * Math.PI * 2) * 2;
          const kick = Math.sin(t * 12);
          // Far leg and far arm first (slightly darker), then body, then near limbs.
          const leg = (k, w, col) => kit.line([[-24, 2], [-40, 4 + k * 7], [-56, 2 - k * 9], [-63, -k * 11]], w, col);
          const arm = (r, w, col, dy) => kit.line([[16, -5 + dy], [16 + 18 * r, -2 + dy - 8 * (1 - r)], [16 + 34 * r, 2 + dy + 10 * (1 - r)]], w, col);
          leg(-kick, 6, "#9fb9b4");
          arm(reach * 0.9, 5, "#9fb9b4", 3);
          kit.shape((c) => { c.moveTo(-26, -6); c.quadraticCurveTo(-4, -12 + glide, 20, -9); c.quadraticCurveTo(28, 0, 18, 7); c.quadraticCurveTo(-6, 9, -26, 5); c.closePath(); }, "#2f6f8f", 2.6, P);
          kit.shape((c) => c.rect(-30, -6, 12, 12), "#7a5634", 2, P);
          leg(kick, 6.5, P);
          arm(reach, 5.5, P, 0);
          // Head with a red bandana and puffed cheeks.
          kit.shape((c) => c.arc(32, -9, 12, 0, Math.PI * 2), P, 1.5);
          kit.shape((c) => { c.moveTo(21, -13); c.quadraticCurveTo(31, -25, 43, -14); c.quadraticCurveTo(32, -17, 21, -13); }, "#b8402a", 1);
          kit.line([[22, -15], [14, -20 + Math.sin(t * 8) * 2], [9, -16 + Math.sin(t * 8 + 1) * 2]], 2, "#b8402a", true);
          g.fillStyle = kit.INK; g.beginPath(); g.arc(37.5, -10.5, 1.6, 0, Math.PI * 2); g.fill();
          g.fillStyle = "rgba(216,140,110,.6)"; g.beginPath(); g.arc(37, -4.5, 3.6, 0, Math.PI * 2); g.fill();
          kit.line([[41.5, -4], [43.5, -3.5]], 1, kit.INK, true);
          g.fillStyle = "rgba(241,230,204,.75)";
          for (let i = 0; i < 6; i += 1) { g.beginPath(); g.arc(46 + ((t * 26 + i * 11) % 16), -14 - ((t * 55 + i * 19) % 70), 1.8 + (i % 3), 0, Math.PI * 2); g.fill(); }
        } else {
          const stroke = Math.sin(t * 6) * 12;
          kit.line([[-8, 4], [-24, stroke]], 3.5, P);
          kit.line([[8, 4], [24, -stroke]], 3.5, P);
          kit.shape((c) => c.arc(0, -8, 14, 0, Math.PI * 2), P, 2.6, gasping > 0 ? kit.RED : kit.INK);
          kit.face(0, -9, 0.55, gasping > 0 || tumbleSpin > 0 ? "shock" : "calm", 0, 1);
        }
        g.restore();
        // Breath meter.
        const bw = W * 0.5, bx = W * 0.25, by = H - 46;
        kit.text("BREATH", W / 2, by - 16, 14, { color: P, outline: false });
        kit.shape((c) => c.rect(bx, by, bw, 14), null, 2, P);
        if (breath > 0) kit.shape((c) => c.rect(bx + 4, by + 4, (bw - 8) * breath, 6), breath < 0.3 ? "#b8402a" : "#e0b04a", 0);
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

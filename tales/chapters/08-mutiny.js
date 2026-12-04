/* Chapter 8: Mutiny. Verb: tap the side the blade comes from, right as it flashes. */
Tales.register({
  id: 8, act: 2, actName: "The Island",
  title: "Mutiny",
  verb: "tap", hint: "tap", hintText: "Tap the side the blade comes from",
  log: "Ship's log, nightfall. Blackwater's first mate, Silas Crane, washed up too. He has heard about the pearl. He has a sword.",
  cliffhanger: "From the beach: “Give back what you took.”",
  duration: 45,
  music: { bpm: 128, start: 0 },
  quips: [
    ["Crane carved his initials in your hat.", "You parried with your face. Bold."],
    ["Bruised, but you kept the pearl.", "Crane won on points. You kept the treasure."],
    ["Crane's sword arm is very tired.", "Sharp blocking, sailor."],
    ["Crane surrendered. Twice.", "Untouchable. Crane is asking for lessons."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    let attacks = 0, parries = 0, hits = 0, combo = 0, nerve = 10, disarmedAt = null, slash = null, clash = null;
    let cur = null, nextAt = 3.4, stagger = 0, recoil = 0, sparks = 0, hurt = 0;
    const WINDOW = 0.26;            // how long the parry is open around the strike
    function plan(t) {
      // Wind-up shrinks as the duel goes on; later there are quick double strikes.
      const wind = Math.max(0.5, 0.95 - t * 0.011);
      const side = Math.random() < 0.5 ? -1 : 1;
      cur = { side, start: t, strikeAt: t + wind, resolved: false };
      attacks += 1;
    }
    return {
      done: false,
      update(dt, input, t) {
        if (disarmedAt !== null) { if (t - disarmedAt > 1.8) this.done = true; return; }
        stagger = Math.max(0, stagger - dt); recoil = Math.max(0, recoil - dt);
        sparks = Math.max(0, sparks - dt); hurt = Math.max(0, hurt - dt);
        if (!cur && t >= nextAt && t < 43) plan(t);
        if (!cur) return;
        for (const tap of input.taps) {
          if (cur.resolved) break;
          const side = tap.x < api.w / 2 ? -1 : 1;
          const dtS = t - cur.strikeAt;
          if (dtS > -WINDOW && dtS < WINDOW * 0.6) {
            cur.resolved = true;
            if (side === cur.side) {
              parries += 1; combo += 1; sparks = 0.3; stagger = combo >= 4 ? 0.9 : 0.35; nerve -= 1;
              clash = { side: cur.side, t };
              if (nerve <= 0) {
                disarmedAt = t; stagger = 2;
                kit.pop("DISARMED!", api.w / 2, api.h * 0.3, kit.RED, 44);
                api.sfx.star(); kit.jolt(16);
              } else kit.pop(combo >= 4 ? "He's rattled!" : api.pick(["CLANG!", "PARRY!", "CLASH!"]), api.w / 2 + cur.side * api.w * 0.2, api.h * 0.42, kit.INK, combo >= 4 ? 26 : 32);
              kit.burst(api.w / 2 + cur.side * api.w * 0.18, api.h * 0.55, "#e0b04a", 8, 260, 400);
              kit.jolt(combo >= 4 ? 12 : 6);
              api.tone(1500, 0.18, "square", 0.04, 900); api.haptic(20);
              if (combo >= 4) combo = 0;
            } else {
              hits += 1; combo = 0; hurt = 0.5;
              kit.pop("WRONG SIDE!", api.w / 2, api.h * 0.4, kit.RED, 30);
              kit.jolt(14); api.sfx.bad(); api.haptic(60);
            }
          } else if (dtS <= -WINDOW) {
            // Too early: Crane feints and laughs, no damage.
            kit.pop("too soon…", api.w / 2 + side * api.w * 0.2, api.h * 0.6, kit.INK, 18);
          }
        }
        if (!cur.resolved && t >= cur.strikeAt && !cur.slashed) { cur.slashed = true; slash = { side: cur.side, t }; }
        if (!cur.resolved && t - cur.strikeAt > WINDOW * 0.6) {
          cur.resolved = true; hits += 1; combo = 0; hurt = 0.5;
          kit.pop("OUCH!", api.w / 2 + cur.side * api.w * 0.2, api.h * 0.45, kit.RED, 32);
          kit.jolt(14); api.sfx.bad(); api.haptic(60);
        }
        if (cur.resolved && t - cur.strikeAt > 0.25) {
          const quick = t > 20 && Math.random() < 0.35;
          nextAt = t + (quick ? 0.15 : api.rand(0.45, 0.9) - Math.min(0.25, t * 0.004));
          cur = null;
        }
      },
      hud() { return `${parries} parried`; },
      draw(g, t) {
        const W = api.w, H = api.h;
        // Night beach by torchlight.
        kit.paper("#cfc2a5");
        kit.splash(W * 0.5, H * 0.12, W * 0.9, H * 0.18, "#2b3034", 0.85, 19);
        kit.shape((c) => c.arc(W * 0.82, H * 0.08, 14, 0, Math.PI * 2), P, 1.6);
        kit.shape((c) => c.rect(-6, H * 0.3, W + 12, H * 0.07), "#2f6f8f", 2);
        kit.shape((c) => c.rect(-6, H * 0.37, W + 12, H * 0.7), "#d9c49a", 2.2, kit.INK, { flat: true });
        for (const tx of [0.08, 0.92]) {
          kit.line([[tx * W, H * 0.62], [tx * W, H * 0.38]], 4, "#7a5634");
          kit.splash(tx * W, H * 0.36 - Math.sin(t * 12 + tx * 9) * 3, 18, 24, "#e0b04a", 0.85, tx * 10);
          kit.splash(tx * W, H * 0.36, 60, 60, "#e0b04a", 0.18, tx * 7);
        }
        // Crane: lunges toward the side he's attacking.
        const winding = cur && !cur.resolved;
        const k = winding ? Math.min(1, (t - cur.start) / (cur.strikeAt - cur.start)) : 0;
        const side = cur ? cur.side : 1;
        const cx = W / 2 + (stagger > 0 ? Math.sin(t * 30) * 4 : 0) + side * k * 10;
        const cy = H * 0.7;
        g.save(); g.translate(cx, cy + 80); g.scale(1.3, 1.3); g.translate(-cx, -(cy + 80));
        kit.shape((c) => { c.moveTo(cx - 46, cy + 80); c.quadraticCurveTo(cx - 50, cy - 70, cx, cy - 74); c.quadraticCurveTo(cx + 50, cy - 70, cx + 46, cy + 80); c.closePath(); }, "#4a3d31", 3);
        kit.shape((c) => c.rect(cx - 46, cy - 6, 92, 12), "#b8402a", 2.4);
        kit.shape((c) => c.ellipse(cx, cy - 110, 30, 33, 0, 0, Math.PI * 2), P, 3);
        kit.face(cx, cy - 108, 1.3, stagger > 0 ? "shock" : hurt > 0 ? "grin" : "angry", ((t % 2.9) < 0.1) ? 1 : 0, 0);
        // Eye patch and tricorn.
        kit.line([[cx - 26, cy - 126], [cx + 26, cy - 108]], 2.4);
        kit.shape((c) => c.ellipse(cx + 9, cy - 113, 8, 6, 0.3, 0, Math.PI * 2), kit.INK, 1);
        kit.shape((c) => { c.moveTo(cx - 40, cy - 128); c.quadraticCurveTo(cx, cy - 178, cx + 40, cy - 128); c.quadraticCurveTo(cx, cy - 140, cx - 40, cy - 128); }, kit.INK, 2);
        // The sword: raised on the attacking side during the wind-up, flashing at the strike.
        const hx = cx + side * 50, hy = cy - 40;
        const ang = winding ? side * (-2.3 + k * 0.6) : side * -0.6;
        const tipX = hx + Math.sin(ang) * 120, tipY = hy - Math.cos(ang) * 120;
        kit.line([[cx + side * 30, cy - 54], [hx, hy]], 9);
        kit.line([[hx, hy], [tipX, tipY]], 5, "#c9c3b4", true);
        kit.line([[hx - 10, hy + 6], [hx + 10, hy - 6]], 4);
        g.restore();
        if (winding) {
          const glint = Math.max(0, (k - 0.55) / 0.45);
          // The figure is drawn scaled 1.3x about his feet; map the sword tip into screen space.
          const gx = cx + (tipX - cx) * 1.3, gy = cy + 80 + (tipY - cy - 80) * 1.3;
          if (glint > 0) kit.splash(gx, gy, 20 + glint * 30, 20 + glint * 30, "#fff3c4", 0.35 + glint * 0.5, 5);
          // Big side cue: the half of the screen to tap.
          g.fillStyle = `rgba(184,64,42,${0.06 + glint * 0.16})`;
          g.fillRect(side < 0 ? 0 : W / 2, H * 0.2, W / 2, H * 0.8);
          kit.text(side < 0 ? "‹" : "›", side < 0 ? W * 0.12 : W * 0.88, H * 0.55, 60 + glint * 20, { color: kit.RED });
        }
        if (sparks > 0) kit.splash(W / 2 + side * W * 0.18, H * 0.52, 40, 40, "#e0b04a", sparks * 2, 3);
        // The blade's slash streak, so you see where the swing went.
        if (slash && t - slash.t < 0.22) {
          const a = 1 - (t - slash.t) / 0.22, sd = slash.side;
          kit.line([[W / 2 + sd * W * 0.45, H * 0.28], [W / 2 + sd * W * 0.3, H * 0.5], [W / 2 + sd * W * 0.05, H * 0.66]], 10 * a, `rgba(241,230,204,${a})`, true);
        }
        // A crossed-blades clash on a good parry.
        if (clash && t - clash.t < 0.3) {
          const a = 1 - (t - clash.t) / 0.3, x = W / 2 + clash.side * W * 0.2, y = H * 0.52;
          kit.line([[x - 40, y - 40], [x + 40, y + 40]], 6, `rgba(201,195,180,${a})`, true);
          kit.line([[x + 40, y - 40], [x - 40, y + 40]], 6, `rgba(201,195,180,${a})`, true);
        }
        // Crane's nerve: parry ten swings and he drops the sword.
        const bw = W * 0.5;
        kit.text("CRANE'S NERVE", W / 2, H * 0.11, 12, { outline: false, color: kit.PAPER });
        kit.shape((c) => c.rect(W / 2 - bw / 2, H * 0.125, bw, 12), null, 2, kit.PAPER);
        if (nerve > 0) kit.shape((c) => c.rect(W / 2 - bw / 2 + 3, H * 0.125 + 3, (bw - 6) * (nerve / 10), 6), "#b8402a", 0);
        if (disarmedAt !== null) {
          const k = Math.min(1, (t - disarmedAt) / 1.2);
          g.save(); g.translate(W * (0.5 + k * 0.35), H * (0.45 - Math.sin(k * Math.PI) * 0.3 + k * 0.4)); g.rotate(t * 12);
          kit.line([[0, -50], [0, 40]], 5, "#c9c3b4", true); kit.line([[-12, 30], [12, 30]], 5);
          g.restore();
        }
        // Your sword at the bottom.
        const yx = W / 2 + (sparks > 0 ? side * 60 : 0), yy = H * 0.98;
        kit.line([[yx, yy], [yx + (sparks > 0 ? side * 30 : 0), yy - 150]], 6, "#c9c3b4", true);
        kit.line([[yx - 22, yy - 26], [yx + 22, yy - 26]], 6);
        if (hurt > 0) { g.fillStyle = `rgba(184,64,42,${hurt * 0.4})`; g.fillRect(-20, -20, W + 40, H + 40); }
        kit.vignette(0.3);
      },
      result() {
        const base = attacks ? parries / attacks : 0;
        const score = disarmedAt !== null ? Math.max(base, 0.7 + 0.3 * base) : base;
        return { score, stat: disarmedAt !== null ? `Disarmed Crane in ${disarmedAt.toFixed(0)}s · took ${hits} hit${hits === 1 ? "" : "s"}` : `Parried ${parries} of ${attacks} · Crane's nerve held` };
      },
    };
  },
});

/* Chapter 8: Mutiny. Verb: read Crane's stance and trace the answer.
   Slash from a side → swipe toward that side. Overhead chop → swipe UP. Thrust → swipe DOWN (beat it aside).
   When he stumbles open → TAP him. The first time each move appears, the duel slows and shows you the answer. */
Tales.register({
  id: 8, act: 2, actName: "The Island",
  title: "Mutiny",
  verb: "swipe", hint: "swipe", hintText: "Read his stance, trace your answer",
  log: "Ship's log, nightfall. Blackwater's first mate, Silas Crane, washed up too. He has heard about the pearl. He has a sword.",
  cliffhanger: "From the beach: “Give back what you took.”",
  duration: 55,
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
    // Each move: the gesture that answers it, and what the lesson card says the first time.
    const MOVES = {
      slashL: { answer: "left", lesson: "Blade from the left — swipe LEFT to meet it" },
      slashR: { answer: "right", lesson: "Blade from the right — swipe RIGHT to meet it" },
      overhead: { answer: "up", lesson: "Overhead chop — swipe UP to block high" },
      thrust: { answer: "down", lesson: "He lunges — swipe DOWN to beat the point aside" },
      open: { answer: "tap", lesson: "He's wide open — TAP him to strike back!" },
    };
    const TALK = {
      start: ["That pearl's mine, guppy.", "I've gutted mackerel with more fight.", "Hand it over and I'll make it quick."],
      landed: ["Ha! Like cutting butter.", "You fight like a deckhand!", "Is that a sword or a soup spoon?", "Your grog's going warm, sailor.", "Too slow!", "My granny swings harder."],
      blocked: ["Lucky.", "Hmph.", "Again!", "Not bad… for a cabin boy.", "Fine. FINE."],
      rattled: ["Now hold on…", "Let's not be hasty!", "My mother was a mermaid, you know.", "We could split it?"],
      riposte: ["Ow! My good coat!", "That's my sword arm!", "Unfair! I wasn't ready!"],
      flinch: ["Flinched! Ha!", "Jumpy, aren't we?"],
      disarmed: ["…Fine. Truce?"],
    };
    const firstOrder = ["slashL", "overhead", "slashR", "thrust", "open"];
    const taught = new Set();
    let attacks = 0, parries = 0, hits = 0, ripostes = 0, streak = 0, nerve = 20, disarmedAt = null;
    let cur = null, nextAt = 3.0, stagger = 0, sparks = 0, hurt = 0, clash = null, slash = null, guard = null;
    let say = { text: api.pick(TALK.start), t: 0.6 };
    const talk = (kind, t, chance = 1) => { if (Math.random() < chance) say = { text: api.pick(TALK[kind]), t }; };

    function plan(t) {
      let move;
      if (firstOrder.length && attacks >= [0, 1, 3, 5, 7][5 - firstOrder.length]) move = firstOrder.shift();
      else if (streak >= 3 && taught.has("open")) move = "open";
      else move = api.pick(["slashL", "slashR", "slashL", "slashR", "overhead", "thrust"].filter((m) => taught.has(m)));
      const lesson = !taught.has(move);
      // Wind-up shrinks as the duel goes on; an opening stays open a little longer.
      const wind = move === "open" ? 1.15 : Math.max(0.6, 1.15 - t * 0.012);
      cur = { move, start: t, strikeAt: t + wind, wind, lesson, frozen: 0, resolved: false };
      if (move !== "open") attacks += 1;
    }
    const kOf = (t) => (cur ? Math.min(1, (t - cur.start - cur.frozen) / cur.wind) : 0);

    function defend(t, gesture) {
      const m = MOVES[cur.move];
      cur.resolved = true; guard = { g: gesture, t };
      if (cur.move === "open") {
        ripostes += 1; nerve -= 4; streak = 0; stagger = 0.8; sparks = 0.3;
        kit.pop(api.pick(["TOUCHÉ!", "GOT HIM!", "HA!"]), api.w / 2, api.h * 0.36, kit.RED, 38);
        kit.burst(api.w / 2, api.h * 0.55, "#b8402a", 10, 260, 400); kit.jolt(12);
        api.tone(520, 0.12, "square", 0.05, 260); api.haptic(30);
        talk("riposte", t);
      } else {
        parries += 1; streak += 1; nerve -= 1; sparks = 0.3; stagger = 0.3;
        clash = { g: gesture, t };
        kit.pop(api.pick(["CLANG!", "PARRY!", "CLASH!"]), api.w / 2, api.h * 0.42, kit.INK, 32);
        kit.burst(api.w / 2 + dirX(gesture) * api.w * 0.18, api.h * 0.55 + dirY(gesture) * 60, "#e0b04a", 8, 260, 400);
        kit.jolt(6); api.tone(1500, 0.18, "square", 0.04, 900); api.haptic(20);
        if (nerve <= 6) talk("rattled", t, 0.7); else talk("blocked", t, 0.45);
      }
      if (nerve <= 0) {
        nerve = 0; disarmedAt = t; stagger = 2;
        kit.pop("DISARMED!", api.w / 2, api.h * 0.3, kit.RED, 44);
        api.sfx.star(); kit.jolt(16); talk("disarmed", t);
      }
    }
    function struck(t, label) {
      cur.resolved = true; hits += 1; streak = 0; hurt = 0.5;
      if (cur.move !== "open") slash = { move: cur.move, t };
      kit.pop(label, api.w / 2, api.h * 0.45, kit.RED, 30);
      kit.jolt(14); api.sfx.bad(); api.haptic(60);
      talk("landed", t, 0.8);
    }
    const dirX = (d) => (d === "left" ? -1 : d === "right" ? 1 : 0);
    const dirY = (d) => (d === "up" ? -1 : d === "down" ? 1 : 0);

    return {
      done: false,
      get move() { return cur && !cur.resolved ? cur.move : null; },
      update(dt, input, t) {
        stagger = Math.max(0, stagger - dt); sparks = Math.max(0, sparks - dt); hurt = Math.max(0, hurt - dt);
        if (disarmedAt !== null) { if (t - disarmedAt > 2.2) this.done = true; return; }
        if (!cur && t >= nextAt && t < 52) plan(t);
        if (!cur) return;
        // A lesson holds the wind-up just before the strike until you answer correctly.
        if (cur.lesson && !cur.resolved && kOf(t) >= 0.7) cur.frozen += dt;
        const gestures = [...input.swipes, ...input.taps.map(() => "tap")];
        for (const gst of gestures) {
          if (cur.resolved) break;
          const k = kOf(t);
          if (k < 0.2) { if (gst !== "tap") { kit.pop("too soon…", api.w / 2, api.h * 0.62, kit.INK, 18); talk("flinch", t, 0.5); } continue; }
          if (gst === MOVES[cur.move].answer) { if (cur.lesson) taught.add(cur.move); defend(t, gst); }
          else if (cur.lesson) { kit.pop("Not that way — look again", api.w / 2, api.h * 0.62, kit.RED, 20); kit.jolt(4); }
          else if (cur.move === "open") { cur.resolved = true; kit.pop("Missed your chance", api.w / 2, api.h * 0.45, kit.INK, 22); streak = 0; }
          else struck(t, "WRONG GUARD!");
        }
        const k = kOf(t);
        if (!cur.resolved && k >= 1 && t - (cur.start + cur.frozen + cur.wind) > 0.15) {
          if (cur.move === "open") { cur.resolved = true; streak = 0; kit.pop("He recovers…", api.w / 2, api.h * 0.45, kit.INK, 22); }
          else struck(t, "OUCH!");
        }
        if (cur.resolved) {
          nextAt = t + api.rand(0.5, 0.95) - Math.min(0.3, t * 0.005);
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
        const live = cur && !cur.resolved;
        const move = live ? cur.move : null;
        const k = live ? kOf(t) : 0;
        // Crane's stance tells you the move: sword high on a side, straight up, pointed at you, or dropped.
        const side = move === "slashL" ? -1 : move === "slashR" ? 1 : 0;
        const lunge = move === "thrust" ? k : 0;
        const cx = W / 2 + (stagger > 0 ? Math.sin(t * 30) * 4 : 0) + side * k * 10;
        const cy = H * 0.7 + lunge * 16;
        const sc = 1.3 + lunge * 0.18;
        g.save(); g.translate(cx, cy + 80); g.scale(sc, sc); g.translate(-cx, -(cy + 80));
        if (move === "open") g.rotate(Math.sin(t * 6) * 0.04);
        kit.shape((c) => { c.moveTo(cx - 46, cy + 80); c.quadraticCurveTo(cx - 50, cy - 70, cx, cy - 74); c.quadraticCurveTo(cx + 50, cy - 70, cx + 46, cy + 80); c.closePath(); }, "#4a3d31", 3);
        kit.shape((c) => c.rect(cx - 46, cy - 6, 92, 12), "#b8402a", 2.4);
        kit.shape((c) => c.ellipse(cx, cy - 110, 30, 33, 0, 0, Math.PI * 2), P, 3);
        const mood = move === "open" || stagger > 0 ? "shock" : hurt > 0 ? "grin" : say && t - say.t < 0.4 ? "grin" : "angry";
        kit.face(cx, cy - 108, 1.3, mood, ((t % 2.9) < 0.1) ? 1 : 0, 0);
        kit.line([[cx - 26, cy - 126], [cx + 26, cy - 108]], 2.4);
        kit.shape((c) => c.ellipse(cx + 9, cy - 113, 8, 6, 0.3, 0, Math.PI * 2), kit.INK, 1);
        kit.shape((c) => { c.moveTo(cx - 40, cy - 128); c.quadraticCurveTo(cx, cy - 178, cx + 40, cy - 128); c.quadraticCurveTo(cx, cy - 140, cx - 40, cy - 128); }, kit.INK, 2);
        // Sword pose.
        let hx, hy, tipX, tipY;
        if (move === "slashL" || move === "slashR") {
          hx = cx + side * 50; hy = cy - 40;
          const ang = side * (0.35 + k * 0.75);   // cocked back up and out on his attacking side
          tipX = hx + Math.sin(ang) * 120; tipY = hy - Math.cos(ang) * 120;
        } else if (move === "overhead") {
          hx = cx + 12; hy = cy - 150 - k * 14;
          tipX = hx - 30 + k * 10; tipY = hy - 110;
        } else if (move === "thrust") {
          hx = cx + 14; hy = cy - 30;
          tipX = hx - 4; tipY = hy + 10 - 34 * (1 - k);    // foreshortened: pointed straight at you
        } else if (move === "open") {
          hx = cx + 60; hy = cy + 20;
          tipX = hx + 70; tipY = hy + 60;
        } else {
          hx = cx + 50; hy = cy - 40; tipX = hx + Math.sin(-0.6) * 120; tipY = hy - Math.cos(-0.6) * 120;
        }
        kit.line([[cx + (hx > cx ? 30 : -30), cy - 54], [hx, hy]], 9);
        kit.line([[hx, hy], [tipX, tipY]], 5, "#c9c3b4", true);
        if (move === "thrust") kit.shape((c) => c.ellipse(hx, hy, 15 + k * 8, 13 + k * 7, 0, 0, Math.PI * 2), "#c9c3b4", 2.6);   // the cup hilt, point straight at you
        else kit.line([[hx - 10, hy + 6], [hx + 10, hy - 6]], 4);
        g.restore();
        const toScreen = (x, y) => [cx + (x - cx) * sc, cy + 80 + (y - cy - 80) * sc];
        if (live && move !== "open") {
          const glint = Math.max(0, (k - 0.5) / 0.5);
          const [gx, gy] = move === "thrust" ? toScreen(hx, hy - 6) : toScreen(tipX, tipY);
          if (glint > 0) kit.splash(gx, gy, 20 + glint * 34, 20 + glint * 34, "#fff3c4", 0.35 + glint * 0.5, 5);
        }
        if (live && move === "open") {
          // A target on his chest: the opening.
          const [ox, oy] = toScreen(cx, cy - 30);
          const pulse = 1 + Math.sin(t * 10) * 0.12;
          kit.shape((c) => c.arc(ox, oy, 34 * pulse, 0, Math.PI * 2), null, 3, kit.RED);
          kit.text("OPEN!", ox, oy - 54, 22, { color: kit.RED });
        }
        // Lesson: the answer traced as a big arrow, plus the rule in words.
        if (live && cur.lesson && k >= 0.5) {
          const a = Math.min(1, (k - 0.5) / 0.2);
          const ans = MOVES[move].answer;
          g.save(); g.globalAlpha = a;
          g.fillStyle = "rgba(29,26,22,0.45)"; g.fillRect(0, H * 0.78, W, H * 0.13);
          kit.text(MOVES[move].lesson, W / 2, H * 0.845, 17, { italic: true, color: P, outlineColor: kit.INK });
          const ax = W / 2, ay = H * 0.56, L = 70, f = (t * 1.6) % 1;
          if (ans === "tap") {
            kit.shape((c) => c.arc(ax, ay, 18 + f * 26, 0, Math.PI * 2), null, 4, kit.RED);
          } else {
            const dx = dirX(ans), dy = dirY(ans);
            kit.line([[ax - dx * L, ay - dy * L], [ax + dx * L, ay + dy * L]], 8, kit.RED);
            kit.line([[ax + dx * L, ay + dy * L], [ax + dx * L - dx * 22 - dy * 18, ay + dy * L - dy * 22 + dx * 18]], 8, kit.RED);
            kit.line([[ax + dx * L, ay + dy * L], [ax + dx * L - dx * 22 + dy * 18, ay + dy * L - dy * 22 - dx * 18]], 8, kit.RED);
            kit.shape((c) => c.arc(ax - dx * L + dx * 2 * L * f, ay - dy * L + dy * 2 * L * f, 12, 0, Math.PI * 2), P, 2.4);
          }
          g.restore();
        }
        if (sparks > 0) kit.splash(W / 2, H * 0.52, 40, 40, "#e0b04a", sparks * 2, 3);
        // His swing, streaked, when it lands.
        if (slash && t - slash.t < 0.22) {
          const a = 1 - (t - slash.t) / 0.22, col = `rgba(241,230,204,${a})`;
          if (slash.move === "overhead") kit.line([[W * 0.52, H * 0.2], [W * 0.5, H * 0.45], [W * 0.48, H * 0.72]], 10 * a, col, true);
          else if (slash.move === "thrust") kit.splash(W / 2, H * 0.6, 90 * (1.4 - a), 90 * (1.4 - a), "#f1e6cc", a * 0.8, 2);
          else { const sd = slash.move === "slashL" ? -1 : 1; kit.line([[W / 2 + sd * W * 0.45, H * 0.28], [W / 2 + sd * W * 0.3, H * 0.5], [W / 2 + sd * W * 0.05, H * 0.66]], 10 * a, col, true); }
        }
        if (clash && t - clash.t < 0.3) {
          const a = 1 - (t - clash.t) / 0.3, x = W / 2 + dirX(clash.g) * W * 0.2, y = H * 0.52 + dirY(clash.g) * 60;
          kit.line([[x - 40, y - 40], [x + 40, y + 40]], 6, `rgba(201,195,180,${a})`, true);
          kit.line([[x + 40, y - 40], [x - 40, y + 40]], 6, `rgba(201,195,180,${a})`, true);
        }
        // Trash talk.
        if (say && t - say.t < 2.4 && t >= say.t) {
          const a = Math.min(1, (t - say.t) * 6, (2.4 - (t - say.t)) * 3);
          g.save(); g.globalAlpha = a;
          g.font = `italic 700 17px Georgia, serif`;
          const bw = Math.min(W * 0.86, g.measureText(say.text).width + 30), bx = W / 2 - bw / 2, by = H * 0.17;
          kit.shape((c) => { c.rect(bx, by, bw, 38); c.moveTo(W / 2 - 8, by + 38); c.lineTo(W / 2 + 6, by + 58); c.lineTo(W / 2 + 12, by + 38); }, P, 2.4, kit.INK, { flat: true });
          kit.text(say.text, W / 2, by + 19, 17, { italic: true, outline: false });
          g.restore();
        }
        // Crane's nerve: every parry chips it, a riposte takes a chunk. At zero he drops the sword.
        const bw = W * 0.5;
        kit.text("CRANE'S NERVE", W / 2, H * 0.105, 12, { outline: false, color: kit.PAPER });
        kit.shape((c) => c.rect(W / 2 - bw / 2, H * 0.12, bw, 12), null, 2, kit.PAPER);
        if (nerve > 0) kit.shape((c) => c.rect(W / 2 - bw / 2 + 3, H * 0.12 + 3, (bw - 6) * (nerve / 20), 6), "#b8402a", 0);
        if (disarmedAt !== null) {
          const kk = Math.min(1, (t - disarmedAt) / 1.2);
          g.save(); g.translate(W * (0.5 + kk * 0.35), H * (0.45 - Math.sin(kk * Math.PI) * 0.3 + kk * 0.4)); g.rotate(t * 12);
          kit.line([[0, -50], [0, 40]], 5, "#c9c3b4", true); kit.line([[-12, 30], [12, 30]], 5);
          g.restore();
        }
        // Your sword at the bottom follows your last guard.
        const gd = guard && t - guard.t < 0.35 ? guard.g : null;
        const yx = W / 2 + dirX(gd) * 60, yy = H * 0.98 + (gd === "down" ? 30 : 0);
        const tipDX = gd === "tap" ? 0 : dirX(gd) * 40, tipDY = gd === "up" ? -190 : gd === "down" ? -90 : gd === "tap" ? -230 : -150;
        kit.line([[yx, yy], [yx + tipDX, yy + tipDY]], 6, "#c9c3b4", true);
        kit.line([[yx - 22, yy - 26], [yx + 22, yy - 26]], 6);
        if (hurt > 0) { g.fillStyle = `rgba(184,64,42,${hurt * 0.4})`; g.fillRect(-20, -20, W + 40, H + 40); }
        kit.vignette(0.3);
      },
      result() {
        const base = attacks ? parries / attacks : 0;
        const score = disarmedAt !== null ? Math.max(base, 0.7 + 0.3 * base) : base;
        const rip = ripostes ? ` · ${ripostes} riposte${ripostes === 1 ? "" : "s"}` : "";
        return { score, stat: disarmedAt !== null ? `Disarmed Crane in ${disarmedAt.toFixed(0)}s · took ${hits} hit${hits === 1 ? "" : "s"}${rip}` : `Parried ${parries} of ${attacks}${rip} · Crane's nerve held` };
      },
    };
  },
});

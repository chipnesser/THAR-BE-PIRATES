/* Tavern game: Liar's Dice against One-Eyed Mags at the Rusty Anchor.
   Three dice each, hidden under cups. Bid how many of a face are on the WHOLE table (hers + yours).
   Raise the count, or keep the count and raise the face. Or call LIAR! Whoever's wrong loses a die. */
Tales.register({
  id: "dice", bonus: true,
  title: "Liar's Dice",
  verb: "tap", hint: "tap", hintText: "Bid on ALL the dice — or call LIAR!",
  log: "The Rusty Anchor, back corner. One-Eyed Mags slaps down a leather cup. “Three dice each. Bid on what's under both cups. Lose a challenge, lose a die. Lose 'em all, buy the round.”",
  cliffhanger: "Mags rattles her cup. “Again?”",
  duration: 600,
  music: { bpm: 96, start: 0 },
  quips: [
    ["Mags is wearing your hat now.", "You owe Mags a round. And your boots."],
    ["So close Mags almost bought a round.", "She'll remember that bluff."],
    ["Mags squints at you with her one good eye.", "You took her for two dice and a sea shanty."],
    ["Mags bought the round. Mags never buys the round.", "Card shark. Well, dice shark."],
  ],
  create(api) {
    const { kit } = api;
    const P = kit.PAPER;
    const START = 3;
    const TALK = {
      intro: ["Read 'em and weep.", "Your coin or your dignity, sailor.", "I can smell a bluff from Tortuga."],
      bid: ["Raise you.", "Easy.", "Hmm… I'll say…", "Try this.", "Plenty more where that came from."],
      bluff: ["Oh, I've got 'em. Trust me.", "Don't look at me like that."],
      call: ["LIAR! Lift your cup.", "Pfft. Liar!", "Not a chance. LIAR!"],
      winRound: ["Ha! Hand it over.", "Like taking grog from a gull.", "Another one for Mags!"],
      loseRound: ["Barnacles!", "Lucky roll.", "Hmph. Enjoy it while it lasts."],
      winGame: ["Your round, sailor. I'll take a stout."],
      loseGame: ["…Fine. Drinks are on me. Don't tell anyone."],
    };
    const roll = (n) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
    let mine = roll(START), hers = roll(START), myCount = START, herCount = START;
    let phase = "rolling", phaseT = 0, turn = "me", bid = null, pick = { q: 1, f: 2 }, rounds = 0, history = [];
    let reveal = null, say = { text: api.pick(TALK.intro), t: 0.4 }, lostDie = null, over = null, herThink = 0;
    const talk = (k, t) => { say = { text: api.pick(TALK[k]), t }; };
    const total = () => myCount + herCount;
    const legal = (b) => b.q >= 1 && b.q <= total() && b.f >= 1 && b.f <= 6 && (!bid || b.q > bid.q || (b.q === bid.q && b.f > bid.f));
    function minLegalFor(f) { if (!bid) return { q: 1, f }; return f > bid.f ? { q: bid.q, f } : { q: bid.q + 1, f }; }
    const name = (b) => `${["", "one", "two", "three", "four", "five", "six"][b.q] || b.q} ${b.f}${b.q === 1 ? "" : "s"}`;

    // Mags: knows her own dice; each unseen die is a 1-in-6 for any face.
    function magsMove(t) {
      const unseen = myCount;
      const has = (f) => hers.filter((d) => d === f).length;
      if (bid) {
        const expect = has(bid.f) + unseen / 6;
        const need = bid.q - has(bid.f);
        // The chance the bid is true, roughly: need at least `need` of `unseen` dice.
        let pTrue = 0;
        for (let k = Math.max(0, need); k <= unseen; k += 1) pTrue += binom(unseen, k) * Math.pow(1 / 6, k) * Math.pow(5 / 6, unseen - k);
        if (need <= 0) pTrue = 1;
        if (pTrue < 0.38 + Math.random() * 0.12 && expect < bid.q + 0.2) return { call: true };
      }
      // Raise on her best face; sometimes bluff a face she doesn't have.
      let best = 1, bc = -1;
      for (let f = 1; f <= 6; f += 1) { const c = has(f) + Math.random() * 0.6; if (c > bc) { bc = c; best = f; } }
      const bluff = Math.random() < 0.18;
      const face = bluff ? 1 + Math.floor(Math.random() * 6) : best;
      let b = minLegalFor(face);
      if (b.q > total()) { b = null; for (let f = 1; f <= 6; f += 1) { const c = minLegalFor(f); if (c.q <= total()) { b = c; break; } } }
      if (!b || (b.q - has(b.f)) > unseen / 6 + 1.3) return bid ? { call: true } : { bid: { q: 1, f: best } };
      return { bid: b, bluff };
    }
    function binom(n, k) { let r = 1; for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i; return r; }

    function placeBid(who, b, t) {
      bid = b; history.push({ who, b }); turn = who === "me" ? "her" : "me";
      herThink = api.rand(1.1, 2.0);
      if (turn === "me") pick = minLegalFor(b.f) .q <= total() ? minLegalFor(b.f) : { q: b.q, f: b.f };
      api.tone(who === "me" ? 660 : 440, 0.08, "triangle", 0.05);
    }
    function callLiar(who, t) {
      const count = [...mine.slice(0, myCount), ...hers.slice(0, herCount)].filter((d) => d === bid.f).length;
      const bidTrue = count >= bid.q;
      // If the bid stands, the caller loses a die; if not, the bidder does.
      const bidder = history[history.length - 1].who;
      const loser = bidTrue ? who : bidder;
      reveal = { who, count, bidTrue, loser, t };
      phase = "reveal"; phaseT = 0;
      kit.jolt(10); api.sfx.thud ? api.sfx.thud() : null;
      if (who === "her") talk("call", t);
    }

    // Layout.
    const L = () => {
      const W = api.w, H = api.h, ds = Math.min(52, W * 0.13);
      return {
        W, H, ds,
        faces: Array.from({ length: 6 }, (_, i) => ({ x: W * 0.08 + i * (W * 0.84 / 6) + (W * 0.84 / 6 - ds * 0.9) / 2, y: H * 0.715, s: ds * 0.9, f: i + 1 })),
        minus: { x: W * 0.12, y: H * 0.80, w: 54, h: 46 },
        plus: { x: W * 0.88 - 54, y: H * 0.80, w: 54, h: 46 },
        bidBtn: { x: W * 0.08, y: H * 0.885, w: W * 0.4, h: 52 },
        liarBtn: { x: W * 0.52, y: H * 0.885, w: W * 0.4, h: 52 },
      };
    };
    const inside = (p, r) => p.x > r.x && p.x < r.x + (r.w || r.s) && p.y > r.y && p.y < r.y + (r.h || r.s);

    function newRound(t) {
      mine = roll(myCount); hers = roll(herCount); bid = null; history = []; reveal = null;
      phase = "rolling"; phaseT = 0; rounds += 1; pick = { q: 1, f: mine[0] };
    }

    return {
      done: false,
      update(dt, input, t) {
        phaseT += dt;
        if (phase === "rolling") {
          if (phaseT > 1.2) { phase = "bidding"; phaseT = 0; herThink = api.rand(1.0, 1.8); if (rounds === 0 && history.length === 0) turn = "me"; }
          return;
        }
        if (phase === "over") { if (phaseT > 2.6) this.done = true; return; }
        if (phase === "reveal") {
          if (phaseT > 0.9 && !reveal.applied) {
            reveal.applied = true;
            if (reveal.loser === "me") { myCount -= 1; lostDie = { who: "me", t }; talk("winRound", t); api.sfx.bad(); kit.jolt(8); }
            else { herCount -= 1; lostDie = { who: "her", t }; talk("loseRound", t); api.sfx.good(); }
          }
          if (phaseT > 3.0) {
            if (myCount === 0 || herCount === 0) { over = myCount > 0 ? "won" : "lost"; phase = "over"; phaseT = 0; talk(over === "won" ? "loseGame" : "winGame", t); if (over === "won") api.sfx.star(); }
            else { turn = reveal.loser; newRound(t); }
          }
          return;
        }
        // Bidding.
        if (turn === "her") {
          herThink -= dt;
          if (herThink <= 0) {
            const m = magsMove(t);
            if (m.call) callLiar("her", t);
            else { placeBid("her", m.bid, t); talk(m.bluff && Math.random() < 0.5 ? "bluff" : "bid", t); }
          }
          return;
        }
        const lay = L();
        for (const tap of input.taps) {
          const fb = lay.faces.find((r) => inside(tap, r));
          if (fb) { const m = minLegalFor(fb.f); pick = { q: Math.max(m.q, pick.f === fb.f ? pick.q : m.q), f: fb.f }; api.tone(500 + fb.f * 60, 0.05, "triangle", 0.04); continue; }
          if (inside(tap, lay.minus)) { const c = { q: pick.q - 1, f: pick.f }; if (legal(c)) pick = c; continue; }
          if (inside(tap, lay.plus)) { const c = { q: pick.q + 1, f: pick.f }; if (c.q <= total()) pick = c; continue; }
          if (inside(tap, lay.bidBtn)) { if (legal(pick)) placeBid("me", { ...pick }, t); else kit.pop("Bid higher than Mags", api.w / 2, api.h * 0.62, kit.RED, 20); continue; }
          if (inside(tap, lay.liarBtn) && bid && history[history.length - 1].who === "her") callLiar("me", t);
        }
      },
      hud() { return `You ${myCount} · Mags ${herCount}`; },
      draw(g, t) {
        const lay = L(), { W, H, ds } = lay;
        // Tavern: plank wall, lantern glow, table.
        kit.paper("#c9b48c");
        for (let i = 0; i < 6; i += 1) kit.line([[0, H * (0.05 + i * 0.06)], [W, H * (0.05 + i * 0.06)]], 1.6, "rgba(60,40,20,.35)");
        kit.splash(W * 0.82, H * 0.08, 70, 70, "#e0b04a", 0.3, 3);
        // Mags.
        const mx = W / 2, my = H * 0.2;
        kit.shape((c) => { c.moveTo(mx - 70, my + 120); c.quadraticCurveTo(mx - 74, my + 20, mx, my + 14); c.quadraticCurveTo(mx + 74, my + 20, mx + 70, my + 120); c.closePath(); }, "#2f6f8f", 3);
        kit.shape((c) => c.ellipse(mx, my - 22, 36, 40, 0, 0, Math.PI * 2), P, 3);
        const mood = phase === "over" ? (over === "won" ? "shock" : "grin") : reveal && reveal.applied ? (reveal.loser === "her" ? "angry" : "grin") : turn === "her" && phase === "bidding" ? "calm" : "grin";
        kit.face(mx, my - 20, 1.5, mood, ((t % 3.3) < 0.1) ? 1 : 0, phase === "bidding" && turn === "me" ? 0.4 : 0);
        kit.shape((c) => c.ellipse(mx - 12, my - 26, 10, 8, -0.2, 0, Math.PI * 2), kit.INK, 1);           // the eye patch
        kit.line([[mx - 36, my - 40], [mx + 34, my - 22]], 2.2);
        kit.shape((c) => { c.moveTo(mx - 40, my - 44); c.quadraticCurveTo(mx, my - 84, mx + 40, my - 44); c.quadraticCurveTo(mx, my - 56, mx - 40, my - 44); }, "#b8402a", 2.4);  // bandana
        // Table.
        kit.shape((c) => c.rect(-6, H * 0.37, W + 12, H * 0.66), "#7a5634", 2.6, kit.INK, { flat: true });
        kit.shape((c) => c.rect(W * 0.04, H * 0.695, W * 0.92, H * 0.29), "#efe2c4", 2.4, kit.INK, { flat: true });   // the bidding slate
        kit.line([[0, H * 0.375], [W, H * 0.375]], 3);
        // Her cup, or her dice when revealed.
        const cupY = H * 0.42;
        const shaking = phase === "rolling" ? Math.sin(t * 40) * 6 : 0;
        if (reveal || phase === "over") drawRow(hers.slice(0, herCount), W / 2, cupY + 6, ds * 0.8, reveal ? reveal : null);
        else drawCup(W / 2 + shaking, cupY, 1);
        for (let i = 0; i < START; i += 1) drawPip(W * 0.82 + i * 14, H * 0.39, i < herCount);
        // Bid banner.
        const by = H * 0.5;
        kit.shape((c) => c.rect(W * 0.08, by, W * 0.84, 46), "#efe2c4", 2.4, kit.INK, { flat: true });
        let banner = phase === "rolling" ? "Shaking the cups…" : !bid ? (turn === "me" ? "Your opening bid" : "Mags is thinking…") : `${history[history.length - 1].who === "me" ? "You bid" : "Mags bids"}: ${name(bid)}`;
        if (reveal) banner = `${reveal.count} × ${bid.f} on the table — ${reveal.bidTrue ? "the bid stands" : "a lie!"}`;
        if (phase === "over") banner = over === "won" ? "Mags is out of dice!" : "You're out of dice!";
        kit.text(banner, W / 2, by + 23, 18, { outline: false });
        // Your dice.
        const yy = H * 0.6;
        if (phase === "rolling") drawCup(W / 2 - shaking, yy - 6, 1);
        else drawRow(mine.slice(0, myCount), W / 2, yy, ds, reveal);
        for (let i = 0; i < START; i += 1) drawPip(W * 0.82 + i * 14, H * 0.655, i < myCount);
        // A die rolling off the table.
        if (lostDie && t - lostDie.t < 1.4) {
          const k = (t - lostDie.t) / 1.4, sy = lostDie.who === "me" ? yy : cupY;
          g.save(); g.translate(W * (0.55 + k * 0.6), sy + Math.sin(k * Math.PI) * -60 + k * 120); g.rotate(t * 9);
          drawDie(-ds * 0.35, -ds * 0.35, ds * 0.7, 1 + Math.floor(t * 8) % 6, false); g.restore();
        }
        // Controls.
        const myTurn = phase === "bidding" && turn === "me";
        g.save(); g.globalAlpha = myTurn ? 1 : 0.35;
        for (const r of lay.faces) drawDie(r.x, r.y, r.s, r.f, pick.f === r.f, true);
        const q = { x: W * 0.3, y: H * 0.80, w: W * 0.4, h: 46 };
        kit.text(`${pick.q} × ${pick.f}${pick.q === 1 ? "" : "s"}`, W / 2, q.y + 23, 24, { outline: false });
        button(lay.minus, "−", false); button(lay.plus, "+", false);
        button(lay.bidBtn, "BID", legal(pick) && myTurn, "#1f6f6b");
        button(lay.liarBtn, "LIAR!", myTurn && !!bid, "#b8402a");
        g.restore();
        // Mags talks.
        if (say && t - say.t < 2.6 && t >= say.t) {
          const a = Math.min(1, (t - say.t) * 6, (2.6 - (t - say.t)) * 3);
          g.save(); g.globalAlpha = a;
          g.font = `italic 700 16px Georgia, serif`;
          const bw = Math.min(W * 0.62, g.measureText(say.text).width + 26), bx = Math.min(W - bw - 8, mx + 44), byy = H * 0.075;
          kit.shape((c) => { c.rect(bx, byy, bw, 36); c.moveTo(bx + 14, byy + 36); c.lineTo(bx - 4, byy + 56); c.lineTo(bx + 30, byy + 36); }, P, 2.2, kit.INK, { flat: true });
          kit.text(say.text, bx + bw / 2, byy + 18, bw < W * 0.6 ? 16 : 13, { italic: true, outline: false });
          g.restore();
        }
        if (phase === "over") kit.text(over === "won" ? "You win! Mags buys the round." : "Mags wins. You're buying.", W / 2, H * 0.32, 26, { color: over === "won" ? kit.TEAL : kit.RED });
        kit.vignette(0.3);

        function button(r, label, on, col) {
          kit.shape((c) => c.rect(r.x, r.y, r.w, r.h), on ? col || "#e6d6b2" : "#e6d6b2", on ? 3 : 2.2, kit.INK, { flat: !on || !col });
          kit.text(label, r.x + r.w / 2, r.y + r.h / 2, label.length > 1 ? 22 : 28, { outline: false, color: on && col ? P : kit.INK });
        }
        function drawCup(x, y, sc) {
          kit.shape((c) => { c.moveTo(x - 40 * sc, y + 30 * sc); c.lineTo(x - 30 * sc, y - 30 * sc); c.lineTo(x + 30 * sc, y - 30 * sc); c.lineTo(x + 40 * sc, y + 30 * sc); c.closePath(); }, "#5a3d26", 3);
          kit.line([[x - 38 * sc, y + 18 * sc], [x + 38 * sc, y + 18 * sc]], 2.2, "#c8962e");
        }
        function drawRow(dice, cx, y, s, rv) {
          const gap = s * 0.25, w = dice.length * s + (dice.length - 1) * gap;
          dice.forEach((d, i) => drawDie(cx - w / 2 + i * (s + gap), y - s / 2, s, d, rv && bid && d === bid.f));
        }
        function drawPip(x, y, on) { kit.shape((c) => c.rect(x - 5, y - 5, 10, 10), on ? P : "rgba(0,0,0,0)", 1.6); }
        function drawDie(x, y, s, f, hl, ctl) {
          kit.shape((c) => c.rect(x, y, s, s), hl ? "#e0b04a" : "#f3ead6", hl ? 3.2 : 2.4, kit.INK, { flat: !hl });
          const pts = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.27, 0.22], [0.73, 0.22], [0.27, 0.5], [0.73, 0.5], [0.27, 0.78], [0.73, 0.78]] }[f];
          g.fillStyle = kit.INK;
          for (const [px, py] of pts) { g.beginPath(); g.arc(x + px * s, y + py * s, s * 0.085, 0, Math.PI * 2); g.fill(); }
        }
      },
      result() {
        const won = over === "won";
        const score = won ? 0.7 + 0.3 * (myCount / START) : over === "lost" ? 0.5 * ((START - herCount) / START) : 0.3 * ((START - herCount) / START);
        return { score, title: won ? "Mags buys the round!" : over === "lost" ? "You're buying." : undefined, stat: `${rounds + 1} round${rounds ? "s" : ""} · you kept ${myCount} of ${START} dice · Mags kept ${herCount}` };
      },
    };
  },
});

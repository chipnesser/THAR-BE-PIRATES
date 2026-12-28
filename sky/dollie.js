// Dollie, a Great Pyrenees and the co-pilot. Part mountain, part cushion. Dark eyeliner, ears that arrive late, and a low opinion of your landings.
// She's sculpted from a few soft shapes that melt into each other, with locks of fur laid over the top. Head faces -z; one unit is about half her head.
(function () {
  const T = THREE, { orb, tube, skin, meld } = Soft, { near, clamp, rng } = Kit, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const WOOL = 0xfffaf0, MILK = 0xf4ead6, HONEY = 0xefdab2, KOHL = 0x2a211e, BLACK = 0x1b1817, lam = c => new T.MeshLambertMaterial({ color: c });
  // blobs [x, y, z, rx, ry, rz] melted together, then wrapped in a skin as seen from the point o
  function sculpt(p, blobs, o, soft, paint, shag = 0, rows = 34, seg = 38) {
    const f = q => { let d = 9; for (const [x, y, z, a, b, c] of blobs) { const X = q.x - x, Y = q.y - y, Z = q.z - z, k0 = Math.hypot(X / a, Y / b, Z / c), k1 = Math.hypot(X / a / a, Y / b / b, Z / c / c) || 1, e = k0 * (k0 - 1) / k1, h = clamp(.5 + .5 * (d - e) / soft, 0, 1); d = d * (1 - h) + e * h - soft * h * (1 - h); } return d - (shag ? shag * Math.abs(Math.sin(Math.atan2(q.x, q.z) * 9 + q.y * 2.2)) : 0); };
    const O = V(...o), surf = dir => { const d = dir.clone().normalize(); let r = 3.6; for (let i = 0; i < 60; i++) { const e = f(V().copy(O).addScaledVector(d, r)); if (e < .002) break; r -= e * .7; } return V().copy(O).addScaledVector(d, Math.max(.05, r)); };
    const normal = q => V(f(V(q.x + .01, q.y, q.z)) - f(V(q.x - .01, q.y, q.z)), f(V(q.x, q.y + .01, q.z)) - f(V(q.x, q.y - .01, q.z)), f(V(q.x, q.y, q.z + .01)) - f(V(q.x, q.y, q.z - .01))).normalize();
    const P = [], N = [], C = [], I = [], K = new T.Color(); for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const a = i / rows * Math.PI, b = j / seg * Math.PI * 2, q = surf(V(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), -Math.cos(a))), n = normal(q); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); paint(q, K); C.push(K.r, K.g, K.b); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const at = k => V(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]), m = Math.floor(rows / 2) * (seg + 1) * 6 / 6, t0 = Math.floor(rows / 2) * seg * 6, A = at(I[t0]), B = at(I[t0 + 1]), D = at(I[t0 + 2]), face = B.clone().sub(A).cross(D.sub(A)); if (face.dot(V(N[I[t0] * 3], N[I[t0] * 3 + 1], N[I[t0] * 3 + 2])) < 0) for (let i = 0; i < I.length; i += 3) { const s = I[i]; I[i] = I[i + 1]; I[i + 1] = s; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); skin(p, g, new T.MeshLambertMaterial({ vertexColors: true })); return { surf, normal };
  }
  // a lock of fur: rooted at a, combed towards the direction d
  function lock(p, c, a, d, len, w, curl = .2) { const m = skin(p, tube([[0, 0, 0, w * .7, w * .4], [0, -len * .35, curl * len * .5, w, w * .5], [0, -len * .75, curl * len * .4, w * .6, w * .32], [0, -len, 0, .004, .004]], 6, 7), lam(c)); m.position.copy(a); m.quaternion.setFromUnitVectors(V(0, -1, 0), d.clone().normalize()); return m; }
  const ribbon = (p, c, pts, r) => skin(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, r, 6), lam(c));

  function build() {
    const G = new T.Group(), R = rng(11), body = new T.Group(), head = new T.Group(); G.add(body, head);
    // ---- the mountain ----
    const cream = new T.Color(HONEY), wool = new T.Color(WOOL), dark = new T.Color(KOHL);
    sculpt(body, [[0, -.95, .3, .92, .8, .82], [0, -2.3, .35, 1.3, 1.5, 1.1], [0, -1.5, -.2, .85, .8, .7], [0, -3.7, .4, 1.5, 1.5, 1.2]], [0, -1.8, .3], .35, (q, k) => k.copy(wool).lerp(cream, clamp((q.z - .7) * .5, 0, .35)), .05, 22, 36);
    for (const [y, r, n, len, w] of [[-1.55, 1.13, 17, .8, .24], [-1.12, 1.02, 16, .74, .22], [-.72, .88, 15, .7, .21]]) for (let i = 0; i < n; i++) { const a = (i + (n % 2) * .5) / n * 6.283 + R.ran(-.08, .08), s = Math.sin(a), c = Math.cos(a); lock(body, [WOOL, WOOL, MILK][i % 3], V(s * r * .9, y + R.ran(-.06, .06), .2 + c * r * .8), V(s * .42, -1, c * .42), len * R.ran(.85, 1.15), w, .15); }
    const scarf = skin(body, new T.TorusGeometry(.98, .1, 8, 30), lam(0xb8402a)); scarf.rotation.x = Math.PI / 2 - .1; scarf.position.set(0, -.98, .1); scarf.scale.set(1.04, .98, 1); const knot = orb(body, 0xb8402a, .17, -.62, -1.08, -.72, 1, .9, .9, 10); for (const k of [0, 1]) { const t = skin(body, tube([[0, 0, 0, .06, .04], [0, -.35, -.05, .17, .04], [0, -.75, .02, .2, .03], [0, -.82, .02, .01, .01]], 6, 8), lam(k ? 0xa03520 : 0xb8402a)); t.position.set(-.62 + k * .1, -1.12, -.8); t.rotation.set(-.12, .5, -.25 + k * .5); }
    meld(body);
    // forelegs: one on the yoke, one that comes looking for you
    const legs = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .85, -1.75, -.35); skin(g, tube([[0, 0, .1, .42, .42], [s * .06, -.12, -.5, .34, .36], [s * .06, -.05, -1.2, .27, .27], [s * .04, -.02, -1.5, .27, .25], [0, -.02, -1.6, .02, .02]], 9, 12), lam(WOOL)); orb(g, WOOL, .34, s * .04, -.04, -1.62, 1, .78, 1.1, 16); for (let i = -1; i <= 1; i++) { orb(g, WOOL, .15, s * .04 + i * .19, -.08, -1.93 + Math.abs(i) * .06, .9, .95, 1.1, 10); } for (let i = 0; i < 4; i++) lock(g, i % 2 ? MILK : WOOL, V(s * .05 + (i - 1.5) * .12, -.25, -.35 - i * .18), V(0, -1, .5), .5, .15); G.add(meld(g)); return g; });
    // ---- the head ----
    const still = new T.Group(); head.add(still);
    const S = sculpt(still, [[0, .12, .14, .94, .72, .96], [-.5, -.24, .05, .52, .56, .66], [.5, -.24, .05, .52, .56, .66], [0, .02, -.45, .56, .5, .5], [0, -.18, -.9, .47, .42, .6], [0, -.24, -1.3, .4, .36, .46]], [0, -.05, -.3], .34, (q, k) => {
      k.copy(wool); const ear = Math.exp(-((Math.abs(q.x) - .72) ** 2 + (q.y - .4) ** 2 + (q.z - .05) ** 2) * 5), crown = clamp(q.y - .55, 0, 1) * .5; k.lerp(cream, clamp(ear * .8 + crown * .5, 0, .8)); // honey behind the ears and over the top
      const tip = clamp((-q.z - 1.3) / .4, 0, 1); k.lerp(dark, tip * .3); }, 0, 40, 40);
    const on = (x, y, z) => S.surf(V(x, y, z).sub(V(0, -.05, -.3)));
    // big black nose, black lips that turn up at the corners whether she's pleased or not
    orb(still, BLACK, .2, 0, -.06, -1.74, 1.25, .95, .8, 18); orb(still, 0x8f8a88, .055, -.06, .07, -1.86, 1.6, .7, .6, 8); for (const s of [-1, 1]) orb(still, 0x050505, .05, s * .11, -.09, -1.88, 1, .8, .6, 8); ribbon(still, KOHL, [V(0, -.22, -1.79), V(0, -.36, -1.77), V(0, -.47, -1.7)], .022);
    for (const s of [-1, 1]) ribbon(still, KOHL, [V(0, -.47, -1.7), on(s * .2, -.54, -1.48), on(s * .36, -.5, -1.12), on(s * .46, -.44, -.86), on(s * .53, -.32, -.72)], .036);
    // cheek fur, combed back into the ruff
    for (const s of [-1, 1]) for (let i = 6; i < 9; i++) { const a = i / 8, q = on(s * (.75 + a * .2), .05 - a * .75, .1 + (i % 2) * .22 - a * .25); lock(still, i % 3 === 1 ? MILK : WOOL, q.multiplyScalar(.93), V(s * .5, -.85, .55), .52 + (i % 2) * .14, .17, .1); }
    for (let i = 0; i < 5; i++) lock(still, i % 2 ? MILK : WOOL, on((i - 2) * .16, .9, .12 + Math.abs(i - 2) * .05).multiplyScalar(.97), V((i - 2) * .22, .3, 1), .34, .11, .1);
    for (const [y, n, len] of [[-.25, 13, .7], [.2, 11, .62], [.55, 8, .5]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 3.5; lock(still, [WOOL, MILK, WOOL][i % 3], on(Math.sin(a), y, Math.cos(a) * .9 + .1).multiplyScalar(.95), V(Math.sin(a) * .5, -.8, Math.cos(a) * .6), len * R.ran(.85, 1.15), .19, .12); }
    // goggles, pushed up. She has never once pulled them down
    const band = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = V(Math.sin(a), .92 + Math.cos(a) * .3, -.3 - Math.cos(a) * .95 + .25); band.push(on(q.x, q.y - .35, q.z)); } skin(still, new T.TubeGeometry(new T.CatmullRomCurve3(band, true), 60, .055, 7, true), lam(0x553623)); for (const s of [-1, 1]) { const g = new T.Group(); g.position.copy(on(s * .27, .62, -.72)).multiplyScalar(1.03); g.lookAt(s * .6, 2.1, -2.4); still.add(g); const r = skin(g, new T.TorusGeometry(.22, .06, 8, 20), lam(0xc79a4a)); orb(g, 0x7fbfc4, .22, 0, 0, -.02, 1, 1, .4, 14); orb(g, 0xeafcff, .05, -.07, .08, .08, 1.4, .7, .4, 8); } orb(still, 0xc79a4a, .07, 0, on(0, .62, -.72).y + .03, on(0, .62, -.72).z, 1.6, .7, .7, 8);
    meld(still);
    // jaw and tongue
    const jaw = new T.Group(); jaw.position.set(0, -.42, -.5); head.add(jaw); orb(jaw, WOOL, .3, 0, -.08, -.5, .92, .5, 1.75, 16); orb(jaw, 0x5a2a2c, .27, 0, -.01, -.52, .9, .42, 1.7, 14); meld(jaw); const tongue = new T.Group(); tongue.position.set(-.04, .03, -.8); jaw.add(tongue); skin(tongue, tube([[0, .02, .35, .13, .05], [0, .07, 0, .17, .055], [-.03, .02, -.26, .18, .055], [-.09, -.2, -.38, .19, .055], [-.11, -.4, -.38, .14, .05], [-.11, -.5, -.37, .01, .01]], 14, 10), lam(0xe58595));
    // eyes: kohl first, then the eye, then a heavy lid that does most of the talking
    const eyes = [-1, 1].map(s => { const q = on(s * .43, .13, -.88), n = S.normal(q), e = new T.Group(); e.position.copy(q).addScaledVector(n, -.035); e.lookAt(V().copy(e.position).add(V(s * .52, .08, -.85))); head.add(e); // local +z looks out of the head
      const k = new T.Group(); e.add(k); k.rotation.z = s * .3; orb(k, KOHL, .2, 0, 0, .0, 1.3, .86, .5, 18); orb(k, KOHL, .07, s * .235, .03, .0, 1.9, .55, .5, 10); orb(k, KOHL, .07, -s * .22, -.02, .01, 1.7, .6, .5, 10); meld(k);
      orb(e, 0xf6efe4, .145, 0, 0, .035, 1, 1, .8, 16); const ball = new T.Group(); ball.position.z = .035; e.add(ball); orb(ball, 0x6b3f22, .102, 0, 0, .052, 1, 1, .72, 14); orb(ball, 0x14100f, .062, 0, 0, .092, 1, 1, .6, 12); meld(ball); const glint = orb(e, 0xffffff, .03, -.045, .055, .166, 1, 1, .6, 8);
      const lid = new T.Group(); lid.position.z = .03; e.add(lid); const dome = new T.SphereGeometry(.168, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2); skin(lid, dome, new T.MeshLambertMaterial({ color: 0xdcc7a8, side: T.DoubleSide })); const edge = skin(lid, new T.TorusGeometry(.166, .019, 6, 22), lam(KOHL)); edge.rotation.x = Math.PI / 2;
      return { e, ball, lid, glint, s }; });
    // ears: hung from the top corner, always half a second behind the rest of her
    const ears = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * 1.02, .44, -.02); const m = skin(e, tube([[0, .12, 0, .1, .06], [0, -.06, 0, .36, .12], [.02, -.42, 0, .44, .12], [.06, -.8, 0, .33, .1], [.08, -1.02, 0, .15, .07], [.08, -1.1, 0, .01, .01]], 12, 14), lam(HONEY)); m.rotation.y = Math.PI / 2; head.add(e); return { e, s, a: 0, v: 0, b: 0, w: 0 }; });

    // ---- how she feels about it ----
    // sees: front (radians left of dead ahead, for the road), you (the same, for your face). want: a mood asked for by the game
    let mood = 'watch', left = 4, woof = 0, joy = 0, yaw = 1.2, pitch = 0, roll = 0, gaze = 0, lid = .3, open = 0, tongueOut = 0, paw = 0, lastYaw = 1.2, lastUp = 0, blink = 2, nod = 0, wag = 0, up = 0;
    const turns = ['side', 'watch', 'pant', 'watch', 'judge', 'wind', 'watch', 'doze']; let turnNo = 0;
    const MOODS = { // turn towards you 0-1, eyes (extra turn), lid 0 open - 1 shut, chin up, tilt, jaw, tongue
      watch: [0, 0, .24, .1, 0, 0, 0], wind: [.05, 0, .5, .34, .05, .06, 0], pant: [.42, .3, .12, .06, -.08, .34, 1], side: [.16, 1, .42, .04, 0, 0, 0], judge: [.62, 1, .44, .16, .05, 0, 0], ask: [.86, .6, .16, -.06, .2, 0, 0], happy: [.8, .3, .78, .2, -.22, .34, 1], doze: [.12, 0, .9, -.3, .22, 0, 0], cats: [-.12, 0, .02, .16, 0, .05, 0], tilt: [.5, .5, 0, .04, .42, 0, 0] };
    function set(m, t) { mood = m; left = t; }
    function pose(v, dt) { // v: t, front, you, climb, bank, shake, cats, calm, hold
      left -= dt; joy = Math.max(0, joy - dt); woof = Math.max(0, woof - dt * 3.2); blink -= dt; if (blink < -.13) blink = 2 + Math.random() * 3.5;
      if (v.cats) set('cats', .6); else if (left <= 0) { if (mood === 'doze') set('judge', 1.6); else if (mood !== 'watch') set('watch', 2.5 + Math.random() * 2.5); else { mood = turns[turnNo++ % turns.length]; left = { side: 2.6, judge: 2.8, pant: 5, wind: 3.6, doze: 4.2, watch: 2 }[mood]; } }
      const M = MOODS[mood], quick = dt * (mood === 'judge' || mood === 'side' ? 2.6 : mood === 'cats' ? 9 : 4.5), span = v.you - v.front; nod = mood === 'doze' ? Math.sin(v.t * 1.5) * .12 : 0;
      yaw = near(yaw, v.front + span * M[0] + (mood === 'watch' ? Math.sin(v.t * .6) * .16 : mood === 'cats' ? Math.sin(v.t * 1.7) * .1 : 0) - v.bank * .2, quick); const toYou = v.front + span - yaw; gaze = near(gaze, clamp(toYou * M[1], -.3, .95), dt * 9); lid = near(lid, M[2], dt * (mood === 'cats' ? 14 : 6)); pitch = near(pitch, M[3], quick); roll = near(roll, M[4], quick); open = near(open, M[5], dt * 7); tongueOut = near(tongueOut, M[6], dt * 6); paw = near(paw, mood === 'ask' ? 1 : 0, dt * 5); wag = near(wag, mood === 'happy' ? 1 : 0, dt * 6);
      const pant = tongueOut * Math.sin(v.t * 17), breath = Math.sin(v.t * 1.9), bump = v.calm ? 0 : Math.sin(v.t * 7) * .015 + v.shake * Math.sin(v.t * 41) * .06; body.scale.set(1 + breath * .008, 1 + breath * .012, 1 + breath * .008); body.rotation.set(0, v.front * .55, v.bank * .12 + wag * Math.sin(v.t * 14) * .05);
      head.rotation.set(pitch - v.climb * .1 + nod + woof * .28 + pant * .012, yaw, roll + v.bank * .22 + wag * Math.sin(v.t * 14) * .07); up = near(up, mood === 'cats' ? .3 : mood === 'doze' ? -.12 : 0, dt * 5); body.position.y = up * .6; head.position.set(-Math.sin(yaw) * .12, up + bump + woof * .12 + pant * .012 + v.climb * -.06 - (mood === 'doze' ? .08 : 0), -.05 - Math.cos(yaw) * .12 - woof * .2);
      jaw.rotation.x = -(open + woof * .5 + Math.max(0, pant) * .06); tongue.visible = tongueOut > .15; tongue.scale.set(1, 1, .5 + tongueOut * .5); tongue.rotation.x = pant * .09; tongue.position.y = .02;
      const wink = blink < 0 ? 1 : 0; for (const o of eyes) { const L = Math.max(wink, clamp(lid - woof * .3, 0, 1)); o.lid.rotation.x = -1.35 + L * 2.35; o.ball.rotation.y = gaze * .7; o.ball.rotation.x = -.05 + pitch * .5; o.glint.visible = L < .75;  }
      // the ears are on springs: turning, climbing and every bump throws them about
      const spin = clamp((yaw - lastYaw) / Math.max(dt, .008), -6, 6), lift = clamp((v.climb - lastUp) / Math.max(dt, .008), -5, 5); lastYaw = yaw; lastUp = v.climb; const gust = mood === 'wind' ? .55 + Math.sin(v.t * 13) * .22 : 0;
      for (const o of ears) { o.v += ((.1 + gust * .5 + Math.max(0, -v.climb) * .5 + woof * .9 - o.a) * 70 - o.v * 6 + Math.abs(lift) * 5 + v.shake * 22 * Math.sin(v.t * 31 + o.s) + tongueOut * Math.sin(v.t * 17) * 3) * dt; o.a = clamp(o.a + o.v * dt, -.05, 1.5); o.w += ((gust * 1.1 - o.b) * 60 - o.w * 6 - spin * 9 * o.s) * dt; o.b = clamp(o.b + o.w * dt, -.7, 1.2); o.e.rotation.set(o.b * .8, 0, o.s * o.a - head.rotation.z * .7); }
      legs[0].rotation.set(.12 + paw * (.42 + Math.max(0, Math.sin(v.t * 5)) * .2), v.front * .55 + paw * 1.05, 0); legs[1].rotation.set(.1, v.front * .3, 0);
    }
    return Dollie.last = { g: G, head, pose(v, dt) { this.v = v; pose(v, dt); }, woof() { woof = 1; }, feel: set, get mood() { return mood; } };
  }
  window.Dollie = { build };
})();

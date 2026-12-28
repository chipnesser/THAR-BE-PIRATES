// Building blocks: low-poly shapes, spray, and a random number maker that can replay a course.
(function () {
  const cache = {}, col = c => new THREE.Color(c), T = THREE;
  const mat = (c, o) => o ? new T.MeshLambertMaterial(Object.assign({ color: c }, o)) : cache[c] || (cache[c] = new T.MeshLambertMaterial({ color: c }));
  const flat = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
  const add = (p, g, c, x = 0, y = 0, z = 0, o) => { const m = new T.Mesh(Ink.outward(g.index ? g.toNonIndexed() : g), c && c.isMaterial ? c : mat(c, o)); m.geometry.computeVertexNormals(); m.position.set(x, y, z); m.castShadow = m.receiveShadow = m.material.isMeshLambertMaterial && !m.material.transparent; p.add(m); return Ink.trace(m); };
  const box = (p, c, sx, sy, sz, x, y, z) => add(p, new T.BoxGeometry(sx, sy, sz), c, x, y, z);
  const ball = (p, c, r, x, y, z, d = 1) => add(p, new T.IcosahedronGeometry(r, d), c, x, y, z);
  const rod = (p, c, a, b, r, r2 = r, n = 6) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = add(p, new T.CylinderGeometry(r2, r, A.distanceTo(B), n), c); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return m; };
  // a skin stretched over cross-sections: [z, half width, bottom, top]. paint(x, y, z) picks each facet's colour
  function loft(p, secs, paint, keel = .5) {
    const ring = ([z, w, b, t]) => { const h = t - b; return [[0, b], [w * .62, b + h * .16 * keel], [w, b + h * .42], [w * .92, b + h * .72], [w * .5, t - h * .04], [0, t], [-w * .5, t - h * .04], [-w * .92, b + h * .72], [-w, b + h * .42], [-w * .62, b + h * .16 * keel]].map(([x, y]) => [x, y, z]); }, R = secs.map(ring), pos = [], cols = [], n = 10;
    const tri = (a, b, c) => { const k = col(paint((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3)); for (const v of [a, b, c]) { pos.push(...v); cols.push(k.r, k.g, k.b); } };
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const a = R[i][j], b = R[i][(j + 1) % n], c = R[i + 1][j], d = R[i + 1][(j + 1) % n]; tri(a, b, c); tri(b, d, c); }
    for (let j = 1; j + 1 < n; j++) { tri(R[0][0], R[0][j + 1], R[0][j]); const e = R[R.length - 1]; tri(e[0], e[j], e[j + 1]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); return add(p, g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  }
  // melt a still group into one mesh, so the phone draws it in one go
  function bake(group) {
    group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), pos = [], cols = [], v = new T.Vector3(), M = new T.Matrix4(), dead = [];
    group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.material.isMeshLambertMaterial || o.material.map || o.material.transparent || o.material.emissive.getHex()) return; M.multiplyMatrices(inv, o.matrixWorld); const P = o.geometry.attributes.position, K = o.material.vertexColors ? o.geometry.attributes.color : null, c = o.material.color, turn = M.determinant() < 0; for (let i = 0; i < P.count; i += 3) for (const j of turn ? [0, 2, 1] : [0, 1, 2]) { v.fromBufferAttribute(P, i + j).applyMatrix4(M); pos.push(v.x, v.y, v.z); K ? cols.push(K.getX(i + j), K.getY(i + j), K.getZ(i + j)) : cols.push(c.r, c.g, c.b); } dead.push(o); });
    for (const o of dead) { o.parent.remove(o); o.geometry.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); add(group, g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); return group;
  }
  const rng = seed => { let s = (seed * 48271 + 11) % 2147483647 || 7; const f = () => (s = s * 16807 % 2147483647) / 2147483647; f(); f(); f.ran = (a, b) => a + f() * (b - a); f.pick = a => a[Math.floor(f() * a.length)]; f.mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }; return f; };
  // an island: radius, height, colours from the waterline up, and how pointed it is. Returns ground(x, z) too
  function hill(p, x, z, r, h, tones, seed = 1, sharp = 1.5, crater = 0) {
    const R = rng(seed), a = R() * 9, b = R() * 9, hi = (q, w) => { const e = 1 + Math.sin(w * 3 + a) * .14 + Math.sin(w * 5 + b) * .09, f = Math.min(1, q / e); let y = h * Math.pow(1 - f, sharp) * (1 + Math.sin(w * 4 + b + q * 5) * .16 + Math.sin(w * 7 + a) * .08); if (crater && f < crater) y = Math.min(y, h * Math.pow(1 - crater, sharp) - (crater - f) * h * .5); return y - (f > .97 ? 3 : .2); };
    const pos = [], cols = [], n = 30, rings = [0, .07, .15, .25, .37, .5, .63, .76, .88, 1, 1.18], pt = (q, j) => { const w = j / n * Math.PI * 2; return [Math.cos(w) * q * r, hi(q, w), Math.sin(w) * q * r]; };
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const A = pt(rings[i], j), B = pt(rings[i], j + 1), Cc = pt(rings[i + 1], j), D = pt(rings[i + 1], j + 1); for (const t of [[A, B, Cc], [B, D, Cc]]) { const y = (t[0][1] + t[1][1] + t[2][1]) / 3 / h, k = col(tones[Math.max(0, Math.min(tones.length - 1, Math.floor((y * .96 + R() * .09) * tones.length)))]).multiplyScalar(.93 + R() * .13); for (const v of t) { pos.push(...v); cols.push(k.r, k.g, k.b); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); const m = add(p, g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), x, 0, z); m.ground = (X, Z) => { const dx = X - x, dz = Z - z; return hi(Math.hypot(dx, dz) / r, Math.atan2(dz, dx)); }; return m;
  }
  const many = (p, geo, list, o) => { const im = new T.InstancedMesh(flat(geo), new T.MeshLambertMaterial(Object.assign({ color: 0xffffff }, o)), list.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(); list.forEach(([x, y, z, ry, sx, sy, sz, c, rx = 0, rz = 0], i) => { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); im.setMatrixAt(i, M); im.setColorAt(i, col(c)); }); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; p.add(im); return Ink.trace(im); };
  // text or drawings on a surface
  function sign(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return new T.MeshLambertMaterial(Object.assign({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }, o)); }
  // spray, smoke, feathers: one pool of little tumbling chips
  function chips(scene, N = 220) {
    const im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff }), N), L = Array.from({ length: N }, () => ({ l: 0 })), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), K = new T.Color(); im.frustumCulled = false; for (let i = 0; i < N; i++) im.setColorAt(i, K.set(0xffffff)); scene.add(im); let n = 0;
    return { add(k, x, y, z, o = {}) { const { spread = 1, vx = 0, vy = 4, vz = 0, size = .3, life = .9, color = 0xffffff, fall = 9, wild = 1 } = o; while (k-- > 0) { n = (n + 1) % N; const r = () => Math.random() - .5; L[n] = { l: life * (.6 + Math.random() * .6), m: life, x: x + r() * spread, y: y + r() * spread * .5, z: z + r() * spread, vx: vx + r() * 5 * wild, vy: vy * (.4 + Math.random() * .8), vz: vz + r() * 5 * wild, s: size * (.5 + Math.random()), f: fall, a: Math.random() * 6 }; im.setColorAt(n, K.set(color)); } im.instanceColor.needsUpdate = true; },
      tick(dt) { L.forEach((q, i) => { let s = 0; if (q.l > 0) { q.l -= dt; q.vy -= q.f * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += dt * 5; s = q.s * Math.min(1, Math.max(0, q.l / q.m) * 1.8); } M.compose(P.set(q.x || 0, q.y || 0, q.z || 0), Q.setFromEuler(E.set(q.a || 0, q.a || 0, 0)), S.set(s, s, s)); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; } };
  }
  const drop = g => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); }, near = (a, b, k) => a + (b - a) * Math.min(1, k);
  window.Kit = { col, mat, flat, add, box, ball, rod, loft, bake, rng, hill, many, sign, chips, drop, clamp, ease, near };
})();

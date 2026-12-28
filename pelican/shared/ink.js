// The house hand: a thin pen line round everything, and engraver's hatching where the light doesn't reach.
// The line is real geometry (a slightly swollen dark copy behind each shape), so it stays sharp at any size.
(function () {
  const T = THREE, INK = 0x1d1a16, WEIGHT = 1.55, V = new T.Vector3();
  const U = { tall: { value: 390 }, dots: { value: 2 }, haze: { value: new T.Color(0xf4e8d0) }, ink: { value: new T.Color(INK) }, weight: { value: WEIGHT }, hatch: { value: 1 }, bend: { value: 0 } };
  const line = flat => new T.ShaderMaterial({
    uniforms: U, side: flat ? T.DoubleSide : T.BackSide, polygonOffset: flat, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6,
    vertexShader: `attribute vec3 sn;uniform float tall,weight,bend;varying float far;
      void main(){float r=length(sn);vec3 n=r>0.?sn/r:vec3(0.,1.,0.);mat4 mv=modelViewMatrix;
      #ifdef USE_INSTANCING
      mv=modelViewMatrix*instanceMatrix;
      #endif
      vec4 p=mv*vec4(position,1.);mat3 m=mat3(mv);vec3 s2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));vec3 d=normalize(m*(n/max(s2,vec3(1e-9))));
      far=-p.z;float dot1=2.*max(far,.01)/(projectionMatrix[1][1]*tall);
      // a pen presses harder in some places than others
      float press=.72+.5*sin(position.x*2.3+position.y*3.1+position.z*1.7)*.5+.18;
      float w=weight*press*clamp(26./max(far,.01),.42,1.)*dot1;w=min(w,length(m*n)*r*.13);p.xyz+=d*w;p.x+=bend*p.z*p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader: 'uniform vec3 ink,haze;varying float far;void main(){gl_FragColor=vec4(mix(ink,haze,smoothstep(60.,900.,far)*.85),1.);}'
  });
  const round = line(false), thin = line(true);
  const triV = (P, i, a) => a.set(P.getX(i), P.getY(i), P.getZ(i)), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), M = new T.Vector3();
  // make sure every facet of a closed shape faces outward, or its line would swallow it
  function outward(g) {
    const P = g.attributes.position; M.set(0, 0, 0); for (let i = 0; i < P.count; i++) M.add(triV(P, i, V)); M.multiplyScalar(1 / P.count); let v = 0; for (let i = 0; i < P.count; i += 3) { triV(P, i, A).sub(M); triV(P, i + 1, B).sub(M); triV(P, i + 2, C).sub(M); v += A.dot(B.cross(C)); }
    if (v < -1e-9) for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize, d = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const p = (i + 1) * n + j, q = (i + 2) * n + j, t = d[p]; d[p] = d[q]; d[q] = t; } } return g;
  }
  // corners shared by several facets get one common direction to swell in
  function swell(g, flat) {
    const P = g.attributes.position, n = P.count, out = new Float32Array(n * 3); g.computeBoundingSphere(); const r = Math.max(1e-6, g.boundingSphere.radius);
    if (flat) { M.set(0, 0, 0); for (let i = 0; i < n; i++) M.add(triV(P, i, V)); M.multiplyScalar(1 / n); for (let i = 0; i < n; i++) { triV(P, i, V).sub(M).normalize().multiplyScalar(r); out.set([V.x, V.y, V.z], i * 3); } }
    else { const seen = new Map(), key = new Int32Array(n), sum = [], N = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), q = 2000 / r, at = [A, B, C];
      for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * q) * 73856093 ^ Math.round(P.getY(i) * q) * 19349663 ^ Math.round(P.getZ(i) * q) * 83492791; let s = seen.get(k); if (s === undefined) { s = sum.length; sum.push(0, 0, 0); seen.set(k, s); } key[i] = s; }
      for (let i = 0; i < n; i += 3) { for (let j = 0; j < 3; j++) triV(P, i + j, at[j]); N.copy(e1.copy(B).sub(A)).cross(e2.copy(C).sub(A)); if (N.lengthSq() < 1e-14) continue; N.normalize(); for (let j = 0; j < 3; j++) { const a = at[j], w = e1.copy(at[(j + 1) % 3]).sub(a).angleTo(e2.copy(at[(j + 2) % 3]).sub(a)) || 0, s = key[i + j]; sum[s] += N.x * w; sum[s + 1] += N.y * w; sum[s + 2] += N.z * w; } }
      for (let i = 0; i < n; i++) { const s = key[i]; V.set(sum[s], sum[s + 1], sum[s + 2]).normalize().multiplyScalar(r); out.set([V.x, V.y, V.z], i * 3); } }
    g.setAttribute('sn', new T.Float32BufferAttribute(out, 3)); return g;
  }
  const plain = m => m && m.isMeshLambertMaterial && !m.transparent && !m.map;
  function trace(m) {
    if (!plain(m.material)) return m; const g = m.geometry, flat = g.attributes.position.count <= 6; swell(g, flat); let h;
    if (m.isInstancedMesh) { h = new T.InstancedMesh(g, round, 0); h.count = m.count; h.instanceMatrix = m.instanceMatrix; h.frustumCulled = false; h.dispose = () => {}; } else h = new T.Mesh(g, flat ? thin : round);
    h.name = 'ink'; m.add(h); return m;
  }
  const wrap = m => { const h = new T.Mesh(m.geometry, round); h.name = 'ink'; h.frustumCulled = m.frustumCulled; m.add(h); return m; }; // for shapes that bring their own 'sn'
  // a gentle bend in the whole picture, so a straight course looks and feels like a winding one
  const curve = s => { s.uniforms.bend = U.bend; s.vertexShader = 'uniform float bend;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.x+=bend*mvPosition.z*mvPosition.z;gl_Position=projectionMatrix*mvPosition;'); };
  T.MeshBasicMaterial.prototype.onBeforeCompile = curve;
  // hatching, added to every ordinary material. Line spacing is held steady on screen, so it reads as pen work near and far
  T.MeshLambertMaterial.prototype.extensions = { derivatives: true };
  T.MeshLambertMaterial.prototype.onBeforeCompile = s => {
    s.uniforms.dots = U.dots; s.uniforms.hatch = U.hatch; curve(s); s.vertexShader = 'varying vec3 hp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhp=position;');
    s.fragmentShader = `varying vec3 hp;uniform float dots,hatch;
      float pen(float q,float gap){float w=max(fwidth(q),1e-6),lv=log2(1./(w*gap)),k=exp2(floor(lv)),u=q*k,b=fract(lv);float px=w*k,a=abs(fract(u)-.5)/px,c=abs(fract(u+.5)-.5)/px;float e=.42*dots;return max(1.-smoothstep(e-.6,e+.6,a),(1.-smoothstep(e-.6,e+.6,c))*smoothstep(.35,.95,b));}\n` + s.fragmentShader.replace(/vec3 outgoingLight = [^;]+;/, m => m + `
      #ifndef USE_MAP
      if(hatch>0.){float full=dot(diffuseColor.rgb,vec3(1.)),lit=dot(reflectedLight.directDiffuse,vec3(1.))/max(full,.05);float wob=sin(hp.x*3.1+hp.y*2.3)*.02+sin(hp.z*2.7)*.02;
        float shade=1.-smoothstep(.10,.34,lit),deep=1.-smoothstep(.0,.05,lit),gap=6.5*dots;float ln=pen(dot(hp,vec3(.62,.71,.33))+wob,gap)*shade;ln=max(ln,pen(dot(hp,vec3(-.55,.68,.49))-wob,gap)*deep*.55);
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.36,.33,.32),ln*hatch*.62);}
      #endif`);
  };
  window.Ink = { U, trace, wrap, outward, INK: '#1d1a16', PAPER: '#faf2df', PAPER2: '#f1e5c8', RED: '#b8402a', TEAL: '#1f6f6b', GOLD: '#f6d98c', SERIF: 'Georgia, "Iowan Old Style", "Times New Roman", serif', size(h, ratio) { U.tall.value = h; U.dots.value = ratio; } };
})();

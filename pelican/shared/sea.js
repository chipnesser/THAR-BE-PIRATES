// The sea, the sky and the light. Each place has a palette; mix() slides from one to another.
(function () {
  const T = THREE, WAVE = 'float wave(vec2 p){return am*(sin(p.x*.083+t*1.05)*.55+sin(p.y*.121-t*1.3+p.x*.037)*.62+sin((p.x+p.y)*.29+t*2.1)*.16);}';
  // low, mid, high: sky. haze: horizon. sun: colour. at: where the sun is. up, down: soft light from sky and sea. deep, shal: water. cloud 0-1, star 0-1, aur: northern lights 0-1, am: wave size, dim: sunlight strength
  const P = {
    gulf: { low: 0xffdca0, mid: 0xffd2c0, high: 0x6fb6e2, haze: 0xffeccb, sun: 0xfff0c0, at: [.32, .17, -.93], up: 0xfff4e6, down: 0x4fa6a0, deep: 0x0f86a8, shal: 0x4fe0cf, cloud: .35, star: 0, aur: 0, am: .5, dim: .95 },
    lagoon: { low: 0xf6f0c4, mid: 0xc4e0c0, high: 0x86bfa8, haze: 0xeaf0d2, sun: 0xfff3c4, at: [-.42, .26, -.87], up: 0xf6f8de, down: 0x5d9468, deep: 0x1b6b52, shal: 0x9fdc9a, cloud: .15, star: 0, aur: 0, am: .12, dim: .8 },
    surf: { low: 0xf4f4dc, mid: 0xc6e6da, high: 0x7cc0b4, haze: 0xeef4e4, sun: 0xfff8dc, at: [.4, .4, -.82], up: 0xfbfff0, down: 0x66a58c, deep: 0x178066, shal: 0x92e6bc, cloud: .3, star: 0, aur: 0, am: .8, dim: .84 },
    reef: { low: 0xfff0bc, mid: 0xbfe6c4, high: 0x4fae9c, haze: 0xe6f0cc, sun: 0xfff0b4, at: [-.3, .32, -.9], up: 0xf6fbe0, down: 0x3f9478, deep: 0x067a62, shal: 0x5cf0b8, cloud: .35, star: 0, aur: 0, am: .45, dim: .86 },
    rookery: { low: 0xffd27a, mid: 0xe0a27c, high: 0x5c7a78, haze: 0xf6c890, sun: 0xffc86e, at: [.2, .15, -.97], up: 0xf4d8b0, down: 0x3f5c4c, deep: 0x23503f, shal: 0xa8b878, cloud: .35, star: .15, aur: 0, am: .16, dim: .84 },
    hawaii: { low: 0xffd98a, mid: 0xffb48c, high: 0x3f79c8, haze: 0xffd9a0, sun: 0xffe0a0, at: [-.45, .34, -.82], up: 0xffe9d0, down: 0x4a7f98, deep: 0x1267a0, shal: 0x3fd4d0, cloud: .5, star: 0, aur: 0, am: .6, dim: .9 },
    alaska: { low: 0xffe3e0, mid: 0xb9cbe8, high: 0x5b82bd, haze: 0xe9e4ee, sun: 0xffe8dc, at: [.5, .3, -.8], up: 0xeef2ff, down: 0x5d7f9c, deep: 0x2b6183, shal: 0x8fd6dc, cloud: .65, star: 0, aur: 0, am: .75, dim: .75 },
    iceland: { low: 0x86c8b0, mid: 0x2f5f86, high: 0x101c44, haze: 0x6fa8a0, sun: 0xcfe8d8, at: [-.5, .2, -.84], up: 0xa8d0d8, down: 0x24405a, deep: 0x123f58, shal: 0x4fb8b0, cloud: .25, star: .9, aur: 1, am: .8, dim: .55 },
    newengland: { low: 0xffb45e, mid: 0xe0604e, high: 0x453a78, haze: 0xf4a368, sun: 0xffb060, at: [.3, .12, -.95], up: 0xffc9a8, down: 0x5a4a78, deep: 0x2a4470, shal: 0x8a9ab0, cloud: .55, star: .1, aur: 0, am: .8, dim: .8 },
    north: { low: 0xa8d6c4, mid: 0x4f7f9e, high: 0x16244e, haze: 0x9cc4c0, sun: 0xe4f4ea, at: [-.4, .2, -.88], up: 0xc4e0e4, down: 0x3a5668, deep: 0x1b4c66, shal: 0x6fc4bc, cloud: .2, star: .7, aur: .9, am: .14, dim: .62 },
    bayou: { low: 0xffe2a0, mid: 0xc8d8a0, high: 0x7fb0a0, haze: 0xe6e0b0, sun: 0xfff0b8, at: [-.3, .24, -.92], up: 0xf0f2d0, down: 0x5f7040, deep: 0x3d5c3c, shal: 0x8a9a55, cloud: .3, star: 0, aur: 0, am: .16, dim: .85 },
    loch: { low: 0xe8dcd8, mid: 0xb0b0c8, high: 0x68789c, haze: 0xd4d2d8, sun: 0xfff2e0, at: [.4, .3, -.87], up: 0xe8e6f0, down: 0x59664f, deep: 0x26414c, shal: 0x6f8f8a, cloud: .8, star: 0, aur: 0, am: .4, dim: .65 },
    squall: { low: 0x9aa7a4, mid: 0x5b6b72, high: 0x2a3440, haze: 0x87959a, sun: 0xdfe6e0, at: [.3, .4, -.86], up: 0xc0ccd0, down: 0x3b4a52, deep: 0x284650, shal: 0x7f9a9c, cloud: 1, star: 0, aur: 0, am: 1.15, dim: .5 },
    lakes: { low: 0x9fb08c, mid: 0x55685f, high: 0x232c3c, haze: 0x83927e, sun: 0xd8dcae, at: [-.3, .4, -.86], up: 0xb4c4b8, down: 0x2f4048, deep: 0x26474f, shal: 0x6f9a8c, cloud: 1, star: 0, aur: 0, am: 1.05, dim: .5 },
    home: { low: 0xffa05a, mid: 0x9a4a86, high: 0x1c1b4c, haze: 0xd97f6c, sun: 0xffa860, at: [-.28, .1, -.95], up: 0xd8a8c8, down: 0x3a3568, deep: 0x232c5c, shal: 0x6a6aa0, cloud: .4, star: .6, aur: 0, am: .45, dim: .62 },
    night: { low: 0x4a6a98, mid: 0x24386c, high: 0x0b1034, haze: 0x44608c, sun: 0xdfe8ff, at: [.3, .42, -.85], up: 0x8aa4d8, down: 0x1c2850, deep: 0x142a58, shal: 0x4a78a8, cloud: .3, star: 1, aur: 0, am: .5, dim: .5 }
  };
  const KEYS = ['low', 'mid', 'high', 'haze', 'sun', 'up', 'down', 'deep', 'shal'], NUMS = ['cloud', 'star', 'aur', 'am', 'dim'];
  function build(scene) {
    const U = { t: { value: 0 }, at: { value: new T.Vector3(0, .5, -1) }, eye: { value: new T.Vector3() }, isle: { value: new T.Vector3(0, 0, 0) }, flash: { value: 0 }, dots: Ink.U.dots, bend: Ink.U.bend, soft: { value: 0 }, mist: { value: 0 } }; for (const k of KEYS) U[k] = { value: new T.Color() }; for (const k of NUMS) U[k] = { value: 0 }; Ink.U.haze = U.haze;
    const NOISE = 'float ch(vec2 q){q=fract(q*vec2(123.34,345.45));q+=dot(q,q+34.345);return fract(q.x*q.y);}float cn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}';
    const sky = new T.Mesh(new T.SphereGeometry(2600, 32, 18), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 low,mid,high,haze,sun,at;uniform float t,cloud,star,aur,flash;varying vec3 p;' + NOISE + `void main(){vec3 n=normalize(p);float h=clamp(n.y*1.6,0.,1.);vec3 c=mix(haze,low,smoothstep(0.,.06,h));c=mix(c,mid,smoothstep(.04,.34,h));c=mix(c,high,smoothstep(.22,.95,h));float a=max(0.,dot(n,normalize(at)));
      if(star>0.&&n.y>0.){vec2 g=n.xz/(n.y+.35)*46.;vec2 i=floor(g);float s=ch(i),d=length(fract(g)-.5);c+=star*step(.955,s)*smoothstep(.22,.0,d)*(.5+.5*sin(t*2.+s*90.))*smoothstep(.12,.45,h);}
      if(aur>0.&&n.y>.05){float x=n.x/(abs(n.z)+.3),w=x*3.+sin(x*5.+t*.35)*.35+t*.05,b=cn(vec2(w*2.6,t*.12)),y=n.y-.16-.09*sin(x*3.2+t*.22);float v=smoothstep(0.,.05,y)*exp(-max(0.,y)*5.5)*(.25+b);c+=aur*v*mix(vec3(.18,.95,.62),vec3(.55,.35,.95),smoothstep(.05,.3,y));}
      c+=sun*(pow(a,14.)*.26+pow(a,160.)*.4);c=mix(c,sun+.12,smoothstep(.9975,.9984,a));
      if(cloud>0.&&n.y>.015){vec2 q=n.xz/(n.y+.16)*vec2(.6,1.3)+t*.006;float k=cn(q)*.55+cn(q*2.3+7.)*.3+cn(q*5.1+3.)*.15;k=smoothstep(.74-.34*cloud,.94-.28*cloud,k)*smoothstep(.015,.13,n.y)*.8;c=mix(c,mix(mix(low,vec3(1.),.45),mid*.75,cloud*.55*smoothstep(.5,1.,cloud))+sun*.12*pow(a,4.),k);}
      
      // a wash of paint on paper: brush streaks, and the cream showing through
      float br=cn(vec2(n.x*2.+n.z*2.,n.y*60.))*.6+cn(vec2(n.x*7.-n.z*5.,n.y*170.))*.4;c*=.955+.09*br;c=mix(c,vec3(.98,.95,.875),.16*(1.-star)*(1.-cloud*.4));gl_FragColor=vec4(c+flash*vec3(.5,.55,.7),1.);}` })); sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);
    // the water: small facets close by, big ones far off
    const nx = 84, nz = 120, g = new T.PlaneGeometry(2, 2, nx, nz), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), v = (pos.getY(i) + 1) / 2; pos.setXYZ(i, Math.sign(x) * (Math.abs(x) * 90 + Math.pow(Math.abs(x), 4) * 2300), 0, 45 - v * 260 - Math.pow(v, 5) * 2300); }
    const water = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, extensions: { derivatives: true }, vertexShader: 'uniform float t,am,bend;varying vec3 w;varying float hh;' + WAVE + 'void main(){w=(modelMatrix*vec4(position,1.)).xyz;hh=wave(w.xz);w.y+=hh;vec4 q=viewMatrix*vec4(w,1.);q.x+=bend*q.z*q.z;gl_Position=projectionMatrix*q;}',
      fragmentShader: 'uniform vec3 low,mid,haze,sun,at,eye,deep,shal,isle;uniform float t,am,dim,flash,dots,soft,mist;varying vec3 w;varying float hh;' + NOISE + `void main(){vec3 v=normalize(w-eye);float far=length(w-eye);vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(n.y<0.)n=-n;if(soft>0.){vec2 q=w.xz;float a1=q.x*.083+t*1.05,a2=q.y*.121-t*1.3+q.x*.037,a3=(q.x+q.y)*.29+t*2.1;vec2 g=am*vec2(.0457*cos(a1)+.0229*cos(a2)+.0464*cos(a3),.075*cos(a2)+.0464*cos(a3));vec2 r=q*.55+vec2(t*.35,-t*.22);float e=.35,r0=cn(r);g+=vec2(cn(r+vec2(e,0.))-r0,cn(r+vec2(0.,e))-r0)*.42*exp(-far/90.);n=normalize(vec3(-g.x,1.,-g.y));}n=normalize(mix(n,vec3(0.,1.,0.),clamp(far/500.,0.,1.)));vec3 s=normalize(at);
      float f=pow(1.-max(0.,dot(-v,n)),3.);float sh=clamp(hh/(am+.2)*.35+.4,0.,1.);vec3 c=mix(deep,shal,sh*.42);if(isle.z>0.){float d=length(w.xz-isle.xy)/isle.z;c=mix(c,shal,smoothstep(1.75,1.02,d)*.8);float r=smoothstep(.05,.0,abs(d-1.1-.02*sin(t*1.2)+.05*(cn(w.xz*.12)-.5)));c=mix(c,vec3(1.),r*.65);}
      c*=.72+.42*max(0.,dot(n,s))+.12*dim;c=mix(c,mix(haze,mid,.35),f*.72);vec3 r=reflect(v,n);float gl=max(0.,dot(r,s));c+=sun*dim*(pow(gl,60.)*.9+pow(gl,9.)*.16);
      float path=pow(max(0.,dot(normalize(v.xz),normalize(s.xz))),40.);c+=sun*dim*path*step(.72,cn(w.xz*vec2(.35,.9)+t*vec2(.3,1.1)))*.5*smoothstep(30.,200.,far);
      float foam=smoothstep(.80,.98,hh/(am*1.15+.02)+cn(w.xz*.7)*.28)*smoothstep(260.,40.,far)*smoothstep(.3,.7,am);c=mix(c,vec3(1.),foam*.6);
      
      // light through clear shallows, dancing on the sand
      if(soft>0.){vec2 q=w.xz*.42;float k1=abs(cn(q+t*vec2(.16,.1))-.5),k2=abs(cn(q*1.3-t*vec2(.12,.17)+5.)-.5);c+=shal*smoothstep(.12,.0,min(k1,k2))*.13*exp(-far/60.)*soft;}
      // pen strokes along the swells
      float lv=hh/(am+.12)*1.9+(cn(w.xz*vec2(.06,.13))-.5)*1.3,fw=max(fwidth(lv),1e-5),pn=abs(fract(lv)-.5)/fw,brk=smoothstep(.5,.64,cn(w.xz*vec2(.16,.42)+7.));float st=(1.-smoothstep(.45*dots-.6,.45*dots+.6,pn))*brk*smoothstep(230.,50.,far);c=mix(c,c*vec3(.28,.30,.32),st*.62);
      c=mix(c,haze,smoothstep(mix(160.,45.,mist),mix(1500.,430.,mist),far));gl_FragColor=vec4(c+flash*vec3(.22,.25,.32),1.);}` })); water.frustumCulled = false; scene.add(water);
    const hemi = new T.HemisphereLight(0xffffff, 0x888888, .8), lamp = new T.DirectionalLight(0xffffff, .8); scene.add(hemi, lamp, lamp.target); scene.fog = new T.Fog(0xffffff, 170, 1500);
    const a1 = new T.Vector3(), a2 = new T.Vector3(), A = new T.Color(), B = new T.Color(); let bolt = 0;
    const S = {
      U, lamp, hemi, P, dir: new T.Vector3(.3, .6, .4), aim(x, y, z) { lamp.target.position.set(x, y, z); S.shade(true); const g = lamp.shadow.camera.right / lamp.shadow.mapSize.x * 8, q = v => Math.round(v / g) * g; if (lamp.castShadow) lamp.target.position.set(q(x), q(y), q(z)); lamp.position.copy(S.dir).multiplyScalar(110).add(lamp.target.position); lamp.target.updateMatrixWorld(); },
      // real shadows, when the device has room for them. off: nothing near enough to need them
      shade(want) { const L = Quality.now, on = want && !!L.sh && !S.dull; lamp.castShadow = on; if (!on || lamp.shadow.mapSize.x === L.sh && S.lit) return; S.lit = 1; const c = lamp.shadow.camera; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 10; c.far = 260; c.updateProjectionMatrix(); lamp.shadow.bias = -.0012; lamp.shadow.normalBias = .09; lamp.shadow.mapSize.set(L.sh, L.sh); if (lamp.shadow.map) { lamp.shadow.map.dispose(); lamp.shadow.map = null; } },
      mix(p, q = p, k = 0) { for (const n of KEYS) U[n].value.copy(A.set(p[n])).lerp(B.set(q[n]), k); for (const n of NUMS) U[n].value = p[n] + (q[n] - p[n]) * k; U.at.value.copy(a1.set(...p.at).normalize().lerp(a2.set(...q.at).normalize(), k)).normalize(); hemi.color.copy(U.up.value); hemi.groundColor.copy(U.down.value); lamp.color.copy(U.sun.value); S.back ? S.dir.set(U.at.value.x, Math.max(.42, U.at.value.y * 1.3), -.42) : S.dir.set(U.at.value.x * .8 + .25, Math.max(.5, U.at.value.y), .45); lamp.intensity = U.dim.value; hemi.intensity = (.70 + U.dim.value * .16) * (S.back ? 1.12 : 1); scene.fog.color.copy(U.haze.value); },
      isle(x, z, r) { U.isle.value.set(x, z, r); }, flash(v = 1) { bolt = Math.max(bolt, v); },
      h(x, z) { const t = U.t.value, p = Math; return U.am.value * (p.sin(x * .083 + t * 1.05) * .55 + p.sin(z * .121 - t * 1.3 + x * .037) * .62 + p.sin((x + z) * .29 + t * 2.1) * .16); },
      tick(t, eye, dt) { U.t.value = t % 5000; U.eye.value.copy(eye); sky.position.copy(eye); water.position.set(eye.x, 0, eye.z); bolt = Math.max(0, bolt - dt * 3.2); U.flash.value = bolt * (.6 + .4 * Math.sin(t * 60)); }
    }; S.mix(P.gulf); return S;
  }
  window.Sea = { build, P };
})();

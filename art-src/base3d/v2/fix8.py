# after fix7.py: the gate that stands in the way now is seen from afar: two columns of red light over its towers. They sink with every blow and turn blue when it is won.
D='/home/user/corner-page4/'; s=open(D+'corner.js').read()
def R(a,b):
    global s; assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
R("  let size0; const man = { at: null,","""  const beams = [-2.45, 2.45].map(x => { const g = new T.PlaneGeometry(1, 1).translate(0, .5, 0), u = { uT: { value: 0 }, uC: { value: new T.Color() }, uO: { value: 0 } }, m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; uniform float uT, uO; uniform vec3 uC; float h(float n) { return fract(sin(n * 41.7) * 43758.5); } float n1(float x) { float i = floor(x), f = fract(x); f *= f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
      void main() { float wide = mix(.34, 1., sqrt(u.y)), x = abs(u.x * 2. - 1.) / wide, body = exp(-x * x * 5.) * smoothstep(1., .5, x), core = exp(-x * x * 40.); float smoke = .55 + .45 * n1(u.y * 6. - uT * 1.3 + n1(u.x * 5. + uT * .4) * 2.);
        gl_FragColor = vec4((uC * body * smoke + mix(uC, vec3(1., .85, .7), .5) * core * .5) * pow(1. - u.y, 1.5) * smoothstep(0., .05, u.y) * uO, 1.); }` })); m.visible = false; m.renderOrder = 4; m.quaternion.copy(eye.quaternion); m.userData.x = x; scene.add(m); return m; });
  let beamOn = 0, beamWon = 0, beamAt = null;
  function light(t, dt) { const d = lands.find(q => q.state === 'shut' || q.state === 'siege'), fresh_ = lands.find(q => q.state === 'free'); if (d && !fresh_ && !beamWon) beamAt = gateAt(d); const goal = d && !fresh_ && !beamWon ? d.state === 'siege' ? .3 + .14 * (d.hp ?? 4) : 1 : 0; beamOn += (goal - beamOn) * (calm ? 1 : Math.min(1, dt * 3)); if (beamWon) beamWon = Math.max(0, beamWon - dt / 2.2);
    for (const m of beams) { const u = m.material.uniforms, o = beamWon ? Math.min(1, beamWon * 2.2) * 1.3 : beamOn; m.visible = o > .02 && !!beamAt; if (!m.visible) continue; m.position.set(beamAt[0] + m.userData.x, beamAt[2] + 5, -beamAt[1]); m.scale.set(3.4, beamWon ? 15 : 9 + 2 * beamOn, 1); u.uT.value = calm ? 2 : t; u.uO.value = o * (calm ? .8 : .8 + .1 * Math.sin(t * 5 + m.userData.x)); u.uC.value.setRGB(...(beamWon ? [.12, .5, .8] : [.95, .16, .06])); } }
  let size0; const man = { at: null,""")
R("    burn(t); step();","    burn(t); light(t, Math.min(.05, dt / 1000)); step();")
R("shine(flash, a[0], a[1] - 1.6, a[2] + 3, 15, 800);","shine(flash, a[0], a[1] - 1.6, a[2] + 3, 15, 800); if (!calm) { beamAt = [...a]; beamWon = 1; }")
open(D+'corner.js','w').write(s)
# the smith may finish loading in the middle of a siege: until he stands somewhere, a blow and a heap do not wait for him
s=open(D+'corner.js').read()
R("if (man.h && !calm) man.go.push({ smite:","if (man.h && man.at && !calm) man.go.push({ smite:")
R("if (!man.h || calm) return breakHeap(d, j);","if (!man.h || !man.at || calm) return breakHeap(d, j);")
open(D+'corner.js','w').write(s)

# each gate its own fire: run after fix8.py
D='/home/user/corner-page4/'; s=open(D+'corner.js').read()
def R(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
R("smoothstep(.05, .3, outgoingLight.r - 1.5 * max(outgoingLight.g, outgoingLight.b));","max(smoothstep(.05, .3, outgoingLight.r - 1.5 * max(outgoingLight.g, outgoingLight.b)), max(smoothstep(.06, .3, outgoingLight.g - 1.45 * max(outgoingLight.r, outgoingLight.b)), smoothstep(.06, .3, outgoingLight.b - 1.5 * max(outgoingLight.g, outgoingLight.r))));")
R("  function burn(t) {","  const EMBER = [[0xff5a1c, [.95, .16, .06]], [0x2fae52, [.10, .62, .22]], [0x7a3cff, [.42, .16, .95]]];      // red iron, pale fire in bones, violet in black rock\n  fires.forEach((m, k) => m.material.color.setHex(EMBER[Math.floor(k / 3) % 3][0]));\n  function burn(t) {")
R("let beamOn = 0, beamWon = 0, beamAt = null;","let beamOn = 0, beamWon = 0, beamAt = null, beamOf = 0;")
R("&& !beamWon) beamAt = gateAt(d);","&& !beamWon) { beamAt = gateAt(d); beamOf = lands.indexOf(d); }")
R("[.12, .5, .8] : [.95, .16, .06]","[.12, .5, .8] : EMBER[beamOf % 3][1]")
# the gate being won stands in the middle of the free part of the screen, above the buttons, the lowest one too
R("to.zoom = 2.3 *","to.zoom = 1.8 *")
R("to.y = a[1] + 2.6;","to.y = a[1] - 2.2;")
R(".3 * (d.hp ?? 4) / 4 : .5 : .22",".13 * (d.hp ?? 4) / 4 : .42 : .2")      # a glow, not a veil over the iron
open(D+'corner.js','w').write(s)

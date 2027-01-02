# the trial page's engine (page/corner.js) -> src/base3d/scene.ts, and its baked files -> public/base3d. Run after paint/finish.py.
# The engine is kept in one place, the page; the game takes the drawing and the clearing from it and brings its own labels, sheets and saves.
import base64, json, os, re, shutil, subprocess, sys
P, G = sys.argv[1], '/home/user/kuznia-ryftiv/'; L = open(P + '/corner.js').read().split('\n')
at = lambda s, n=0: next(i for i in range(n, len(L)) if L[i].startswith(s))
head = '\n'.join(L[at('async function bytes'):at('async function start')]); draw = '\n'.join(L[at('async function start') + 2:at('  const fingers')])
live = '\n'.join(L[at('  // ---- the living part'):at('  const WHAT')]); fly = '\n'.join(L[at('  function fly('):at('  const tell')]); tail = '\n'.join(L[at('const pad = '):at('window.corner = ')])
def sub(t, a, b, n=None):
    c = t.count(a); assert c and (n is None or c == n), (a, c); return t.replace(a, b)
head = sub(head, "  return new Blob(parts);", "  return new Blob(parts);"); head = re.sub(r"\$\('pr'\)\.value = ([^;]+);", r"told(\1);", head); head = sub(head, 'bytes(url, from, to)', 'bytes(url, from, to, told)')
draw = sub(draw, "gl.setClearColor(0, 0);", "gl.setClearColor(0, 0); opts.made(() => { gl.dispose(); gl.forceContextLoss(); });"); draw = sub(draw, "fetch('scene.json')", "fetch(AT + 'scene.json?v=' + V)"); draw = re.sub(r"\$\('pr'\)\.value = ([^;]+);", r"told(\1);", draw)
i = draw.index('  const b64 = '); j = draw.index('  const tex = {}'); draw = draw[:i] + "  const buf = await data(told);\n" + draw[j:]
draw = sub(draw, "loadAsync(n + '.webp')", "loadAsync(AT + n + '.webp?v=' + V)"); draw = re.sub(r"color: (0x[0-9a-f]+)", r"color: raw(\1)", draw)
i = draw.index("  gl.domElement.addEventListener('webglcontextlost'"); j = draw.index('\n', draw.index("gl.domElement.tabIndex")); draw = draw[:i] + "  gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); opts.lost(); });\n  stage.append(gl.domElement); gl.domElement.setAttribute('aria-hidden', 'true');" + draw[j:]
draw = sub(draw, "new ResizeObserver(size).observe(stage); size();", "const ro = new ResizeObserver(() => { size(); opts.moved(); }); ro.observe(stage); size();")
head = sub(head, 'SIZE = 9.3e6', 'SIZE = 7e6')
draw = sub(draw, "/ half - .02 +", "/ half - (cam.aspect > 1 ? .08 : .01) +"); draw = sub(draw, "/ cam.aspect, 25,", "/ cam.aspect, 27.5,"); draw = sub(draw, "Math.max(A[1] - ry, low_)", "Math.max(A[1] - ry, low_) - h_ * (lands.some(q => q.state === 'siege') ? .9 : .3)")      # the game's own bars lie over both edges
live = re.sub(r"color: (0x[0-9a-f]+|0)\b", r"color: raw(\1)", live); live = re.sub(r"Light\((0x[0-9a-f]+)", r"Light(raw(\1)", live); live = re.sub(r"Light\(raw\((0x[0-9a-f]+)\), (0x[0-9a-f]+)", r"Light(raw(\1), raw(\2)", live)
live = sub(live, "material.color.setHex(i % 3 ? 0xb8a58c : 0x8d8378)", "material.color.setHex(i % 3 ? 0xb8a58c : 0x8d8378, T.LinearSRGBColorSpace)")
live = sub(live, "import('./hero.js').then(m => m.hero('hnat', 3))", "import('../hero3d').then(m => m.heroActor(opts.hero, 3))"); live = sub(live, "emissive.set(0xffffff)", "emissive.setRGB(1, 1, 1)")
live = re.sub(r"lands = info\.lands\.map\(.*?\), KEEP = \{ level: 3 \};", "lands = info.lands.map((l, i) => ({ ...l, i, left: l.heaps, state: 'shut' }));", live)
i = live.index('  function opened(d)'); j = live.index('  const BLOWS = '); gates = live[j:]; live = live[:i]      # the template has its own opened(); the gate and its siege come from the page
gates = re.sub(r" ?tell\('[^;]*\);", '', gates); gates = sub(gates, "choose(null, ''); ", ''); gates = sub(gates, "d.state = 'free'; p.userData.off = true;", "d.state = 'free'; p.userData.off = true; opts.won(d.i);")
live = sub(live, "gone(p); s.w = 1; if (!d.left) opened(d); }); mark(); if (d.left) lead(d);", "gone(p); s.w = 1; if (!d.left) opened(d); }); opts.broke(d.i, j); mark();")
fly = sub(fly, "tell('Готово, будівля на новому місці.'); mark();", "mark();")
out = open(G + 'art-src/base3d/to-game.ts').read()
for k, v in dict(HEAD=head, DRAW=draw, LIVE=live, GATES=gates, FLY=fly, TAIL=tail).items(): out = out.replace('//' + k + '//', v)
open(G + 'src/base3d/scene.ts', 'w').write(out)
D = G + 'public/base3d/'; os.makedirs(D, exist_ok=True)
open(D + 'scene.dat', 'wb').write(base64.b64decode(json.load(open(P + '/scene-data.json')))); shutil.copy(P + '/scene.json', D)
for f in os.listdir(P):
    if f.endswith('.webp'): shutil.copy(P + '/' + f, D)
print({f: os.path.getsize(D + f) // 1024 for f in sorted(os.listdir(D))})

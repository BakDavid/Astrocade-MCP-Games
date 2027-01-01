import re
s=open('../Hold the Bridge/src/boss.js',encoding='utf8').read()
def rep(o,n):
    global s
    assert s.count(o)>=1,o[:90]
    s=s.replace(o,n,1)
def cut(a,b,n):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+n+s[j:]
rep('[0x7fe8ff, 0x3ffff0, 0xc8ff4a, 0xff8a1f, 0x8dff5a, 0xff6ab8, 0x20f0e0, 0xb58bff]','[0xff6a4a, 0xff5fc0, 0xb8ff3a, 0xffd23f, 0x7fe8ff, 0x5affd8, 0xff9a2a, 0xc77bff]')
cut('const BUILDP = [','const RX =','''const BUILDP = [
  { ar: 1.12, hd: 1.1, w: 1.06, h: 1.0, lean: .15, mat: 0 }, { ar: 1.04, hd: 1.16, w: 1.02, h: 1.02, lean: .08, mat: 1 }, { ar: 1.14, hd: 1.06, w: 1.02, h: 1.03, lean: .18, mat: 0 }, { ar: 1.06, hd: 1.16, w: .98, h: 1.06, lean: .06, mat: 4 },
  { ar: 1.06, hd: 1.06, w: 1.06, h: 1.02, lean: .14, mat: 4 }, { ar: 1.08, hd: 1.04, w: 1.04, h: 1.02, lean: .08, mat: 4 }, { ar: 1.2, hd: 1.04, w: 1.06, h: 1.02, lean: .16, mat: 0 }, { ar: 1.08, hd: 1.06, w: 1.0, h: 1.1, lean: .05, mat: 4 },
];
''')
i=s.index('const BUILD = ['); j=s.index('const cache = []'); s=s[:i]+open('tools/bosses.js',encoding='utf8').read()+s[j:]
i=s.index("  if (w === 0) { rock(b"); j=s.index('  return b.done();',i)
s=s[:i]+'''  if (w === 0) { b.part({ c: 0xd8504a, k: .06, h: .05 }).ball([0, 0, 0], [.4, .34, .3]).ball([.12, .1, .02], [.3, .26, .28]); b.part({ c: 0xffd8c8, h: .05, k: .04 }).ring([0, 0, 0], .33, .06, { rot: [PI / 2, 0, 0] }); b.part({ c: 0xfff6e0, h: .05, k: .03 }).limb([-.2, -.2, 0], [-.55, -.5, 0], .1, .09).ball([-.58, -.44, 0], .12).ball([-.5, -.58, 0], .12); }
  else if (w === 1) { b.cube(.66, .66, .66, { c: 0xff5fa8 }); b.cube(.7, .7, .16, { c: 0xffe04a }); b.cube(.16, .7, .7, { c: 0xffe04a }); for (const q of [-1, 1]) b.hoop(.14, .055, { c: 0xffe04a, at: [q * .15, .44, 0], rot: [0, 0, q * .5] }, 12); }
  else if (w === 2) { b.cyl(.3, .3, .74, { c: 0x4fae2a }, 14); for (const q of [-.3, 0, .3]) b.hoop(.31, .04, { c: 0xffd21f, at: [0, q, 0], rot: [PI / 2, 0, 0] }, 14); b.orb(.27, { c: G, at: [0, .36, 0], s: [1, .4, 1], team: 3 }, 10); sp(6, .3, 0xc8ff4a, .26); }
  else if (w === 3) { b.orb(.44, { c: 0xffffff }, 16); for (let i = 0; i < 6; i++) b.orb(.2, { c: [0xff3a50, 0x35a8ff, 0xffd23f][i % 3], at: [Math.cos(i * 2.1) * .3, Math.sin(i * 3.3) * .3, Math.sin(i * 2.1) * .3] }, 9); b.cyl(.08, .1, .14, { c: 0x2a2638, at: [0, .46, 0] }, 9); b.orb(.1, { c: 0xffe04a, at: [0, .6, 0], team: 3 }, 8); }
  else if (w === 4) { b.cyl(.44, .44, .26, { c: 0x20283f, rot: [1.2, 0, 0] }, 20); b.hoop(.44, .05, { c: G, team: 3, rot: [1.2 + PI / 2, 0, 0] }, 20); sp(9, .3, 0xd8faff, .34); }
  else if (w === 5) { b.orb(.42, { c: 0x4a5670 }, 14); sp(13, .4, 0xaab6cc, .22); b.hoop(.44, .06, { c: 0xe8a83a }, 18); }
  else if (w === 6) { b.part({ c: 0x9a94a4, k: .03, h: .06 }).box([0, 0, 0], [.4, .28, .34], .04, { rot: [.3, .4, .2] }).box([.15, .2, .1], [.2, .2, .2], .03, { rot: [.8, .2, .5] }); for (let i = 0; i < 4; i++) b.cyl(.03, .03, .8, { c: 0xc8703a, at: [i * .12 - .2, .05, .05], rot: [i, 0, i * .7] }, 5); }
  else { b.part({ c: 0xf2e6c8, k: .05, h: .045 }).ball([0, .06, 0], [.36, .34, .36]).ball([0, -.26, .16], [.2, .14, .18]); for (const q of [-1, 1]) b.orb(.12, { c: G, team: 3, at: [q * .14, .06, .3] }); for (let i = 0; i < 5; i++) b.cone(.12, .5, { c: 0x8dff5a, team: 3, at: [(i - 2) * .13, .2, -.38], rot: [-1.2, 0, (i - 2) * -.15] }, 6); }
'''+s[j:]
rep("if (W === 2 || W === 6) { if","if (W === 1 || W === 2) { if")
rep("      else if (a.a === 'summon')","""      else if (a.a === 'pool') { if (p < .5) { U({ ln: -.42, sq: 1.08, hp: .7 + w, jw: .2, fl: -.3, fr: .1, sl: .8, sr: .8, el: 1, er: .9, wr: -.8 }); k = 11; } else { U({ ln: .72, sq: .9, hp: -.1 + w, jw: 1.1, fl: -.5, fr: -.3, sl: .9, sr: .7, el: .5, er: .5, wr: -.8, ll: .25, lr: -.25 }); k = 24; z = .5; } }
      else if (a.a === 'roll') { if (p < .5) { U({ ln: -.25, sq: .9, tw: .7, fl: 1.9, fr: -.5, el: .6, er: .7, hp: .1, jw: .3, wr: -.8, ll: .3, lr: -.3 }); k = 11; } else { U({ ln: .8, sq: .86, tw: -.7, fl: .7, fr: 1.5, el: .1, er: .1, hp: .3, jw: .8, wr: -1.3, lr: .35, ll: -.3 }); k = 27; z = .5; } }
      else if (a.a === 'summon')""")
s=s.replace("Each has its own sculpt, proportions, surface material, projectile and fighting style on one rig.","Each is its own sculpt with its own proportions, surface, weapon and projectile, on one spring-driven rig.",1)
open('src/boss.js','w',encoding='utf8',newline='\n').write(s)

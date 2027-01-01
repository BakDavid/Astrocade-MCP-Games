import re
H='../Hold the Bridge/'
def load(p): return open(H+p,encoding='utf8').read()
def save(p,s): open(p,'w',encoding='utf8',newline='\n').write(s)
def R(s,o,n,all=False):
    assert o in s,'MISSING '+o[:120]
    return s.replace(o,n) if all else s.replace(o,n,1)
# ---------- index.html ----------
s=load('index.html')
for a,b in [('#0b1a3a','#1a0d2b'),('rgba(5,12,32','rgba(18,6,32'),('rgba(6,20,60','rgba(34,8,60'),('rgba(9,22,54','rgba(26,10,46'),('rgba(9,24,58','rgba(24,9,44'),('rgba(8,24,66','rgba(24,9,48'),('rgba(8,20,50','rgba(24,9,44'),('rgba(6,14,38','rgba(18,6,34'),('rgba(3,8,24','rgba(12,4,24'),('rgba(6,16,44','rgba(22,8,40'),('rgba(11,26,58','rgba(30,14,52'),('rgba(18,42,92','rgba(48,24,92'),('rgba(20,40,90','rgba(50,20,90'),
 ('#5cc0ff,#2b8df0 52%,#1b74dc 53%,#2584ea','#c39bff,#9155f2 52%,#7a3bdc 53%,#8749e8'),('#6cc6ff,#2c8cf0 55%,#1f74da','#c39bff,#8c50ee 55%,#7238d2'),('#6cc6ff,#2c8cf0 60%,#1f74da','#c39bff,#8c50ee 60%,#7238d2'),('#1552a6','#4e1f9c'),('#3f7fdc,#2a5cb0','#6d49bf,#472a8e'),
 ('#ffdf62,#ffb31c 60%,#f39a0c','#ffb95a,#ff8420 60%,#ec660c'),('#c26a07','#a8430a'),('#a4f05a,#55cf32 52%,#3db523 53%,#4bc42d','#cdfb55,#8ade22 52%,#6fc414 53%,#7ed01c'),
 ('#132650','#24123f'),('#12284f,#1c3a72','#2a1648,#45267a'),('#3d86e6,#1d4796 58%,#12295c','#7d50d6,#472a8e 58%,#27124f'),('#24499a,#152c62','#4c2d8a,#2b1656'),('rgba(18,41,92,0),#12295c','rgba(39,18,79,0),#27124f'),('#4d5f86,#3a4a6e','#5d4d80,#433462'),('#8fa1c6','#a493c8'),('#3a4a6e','#433462'),('#5b6d94','#5d4d80'),('#4d5f86,#34446a','#5d4d80,#3c2d5a'),('#2c6fd6 0 18px,#2560bf','#7d45dc 0 18px,#6b37c4'),('#8fa0bd,#6b7d9e 52%,#5c6e90 53%,#667899','#a99cc0,#8577a0 52%,#756792 53%,#7f719b'),
 ('#8ba6d8','#b39ce0'),('#7689b4,#36476f','#8a76b4,#43315f'),('--a:#6b7da6;--b:#2c3a5e','--a:#7d6ba6;--b:#36274f'),('#5bb6ff;--b:#1d5fc8;--l:#a9dcff','#a97bff;--b:#5a2bbc;--l:#dcc4ff'),('rgba(38,84,190,.86),rgba(7,14,40,.93)','rgba(92,48,180,.86),rgba(20,6,40,.94)'),('rgba(28,110,220','rgba(110,56,214'),('rgba(28,62,124','rgba(72,42,130'),('#c6efff,#3d7fce','#e4d2ff,#8a55e0'),('#10244c','#24123f'),('#8fd6ff,#2f7edb','#c9a8ff,#7a45d8'),('#2c8cf0','#8c50ee'),('#0c1730','#160a26'),('#4d9cc6','#2a1648'),('#14284e','#2a1240'),('#1b5fae','#2a1450'),('#cfe0ff','#e2d2ff'),
 ('background-size:800% 400%','background-size:800% 500%'),('Hold the Bridge</title>','Zombie Roadblock</title>'),('grid-template-columns:repeat(4,1fr);background:linear-gradient(#4c2d8a','grid-template-columns:repeat(5,1fr);background:linear-gradient(#4c2d8a')]:
    s=R(s,a,b,True)
s=R(s,'#nav button{position:relative;font-size:27px','#nav button{position:relative;font-size:26px'); s=R(s,'width:112px;height:112px;margin-left:-56px','width:106px;height:106px;margin-left:-53px'); s=R(s,'#nav button.dot:after{right:22px','#nav button.dot:after{right:10px'); s=R(s,'left:auto!important;right:18px;top:24px!important','left:auto!important;right:10px;top:20px!important')
# load screen
i=s.index('#load{display:flex'); j=s.index('#go{width:460px'); s=s[:i]+'''#load{z-index:5;background:#1d0c38 center/cover no-repeat;transition:opacity .4s}#load.gone{opacity:0;pointer-events:none}#load:before{content:"";position:absolute;left:0;top:0;width:720px;height:1280px;background:linear-gradient(rgba(20,6,40,.5),rgba(20,6,40,0) 34%,rgba(20,6,40,0) 66%,rgba(20,6,40,.85))}
#logo{position:absolute;left:60px;top:26px;width:600px;animation:drop .5s cubic-bezier(.2,1.5,.5,1)}
'''+s[j:]
s=R(s,'#go{width:460px;height:150px;margin-top:44px;font-size:78px','#go{position:absolute;left:110px;bottom:92px;width:500px;height:160px;font-size:84px')
s=R(s,'margin-top:56px;overflow:hidden}#lb i','position:absolute;left:195px;bottom:150px;overflow:hidden}#lb i')
s=re.sub(r'<section id="load" class="layer">.*?</section>','<section id="load" class="layer"><img id="logo" alt="Zombie Roadblock" hidden><div id="lb"><i></i></div><button id="go" class="btn green" hidden>Play</button></section>',s,flags=re.S)
s=R(s,'<button id="n-endless" class="out" data-i="skull">','<button id="n-hunt" class="out" data-i="trophy">Bosses</button><button id="n-endless" class="out" data-i="skull">')
drip="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 720 96' preserveAspectRatio='none'%3E%3Cpath d='M-9-9H729V22C716 22 716 60 700 60S686 26 668 26 650 82 630 82 612 30 590 30 574 48 558 48 546 24 520 24 500 70 482 70 466 26 440 26 420 40 404 40 392 22 366 22 346 88 326 88 308 30 284 30 268 52 250 52 238 24 210 24 192 66 174 66 160 28 136 28 118 44 102 44 88 22 66 22 50 76 32 76 18 24-9 24z' fill='%238ade22' stroke='%231a0d2b' stroke-width='6'/%3E%3Cpath d='M0 8H720' stroke='%23d8ff7a' stroke-width='7' opacity='.8'/%3E%3C/svg%3E\")"
s=R(s,'/* sheets */','''/* slime */
.slime{position:absolute;left:0;right:0;top:0;height:74px;background:'''+drip+''' 0 0/100% 100% no-repeat;pointer-events:none}
.box>.slime{border-radius:40px 40px 0 0;height:84px;overflow:hidden}
#nav:before{content:"";position:absolute;left:0;right:0;top:-5px;height:44px;background:'''+drip+''' 0 0/100% 100% no-repeat;opacity:.95}
/* sheets */''')
s=R(s,'<header><div class="pill" data-i="coin"><span id="sheetCoins">','<div class="slime"></div><header><div class="pill" data-i="coin"><span id="sheetCoins">')
s=R(s,'#sheetBody.still{','#sheet>.slime{height:60px;z-index:1;opacity:.95}#sheet header{height:158px;background:linear-gradient(#4a2a92 78%,rgba(74,42,146,0))}#sheet>.slime{top:138px}#sheetBody.still{')
s=R(s,'top:136px;bottom:0;padding:22px 24px 70px','top:140px;bottom:0;padding:78px 24px 70px')
# boss bar notches, intro, trophies, hunt page
s=R(s,'/* rank-up picker */','''#bosstrack{position:relative}#bosstrack u{position:absolute;top:0;bottom:0;width:6px;margin-left:-3px;background:#1a0d2b}#bosstrack.mini u{display:none}#bossbar.rage #bosshp{background:linear-gradient(#ffe27a,#ff8a1f 55%,#e8500c)}
#intro{pointer-events:none;overflow:hidden;z-index:3}#intro:before,#intro:after{content:"";position:absolute;left:0;right:0;height:150px;background:#12061f;transition:transform .35s}#intro:before{top:0}#intro:after{bottom:0}#intro.off:before{transform:translateY(-150px)}#intro.off:after{transform:translateY(150px)}
#introN{position:absolute;left:0;right:0;bottom:176px;text-align:center;transition:transform .25s,opacity .25s}#introN h2{font-size:104px;line-height:112px;animation:punch .5s .25s backwards cubic-bezier(.2,1.6,.5,1)}#introN p{display:inline-block;padding:0 30px 4px;border-radius:18px;border:5px solid #1a0d2b;background:linear-gradient(#ff8b78,#e63c40);font-size:38px;line-height:52px;animation:drop .4s .1s backwards}#intro.off #introN{transform:translateY(80px);opacity:0}
#banner .ic{width:72px;height:72px;vertical-align:-16px;margin:0 4px 0 14px}
.cups{display:flex;justify-content:center}.cup{position:relative;width:104px;height:104px;margin:0 6px;border-radius:28px;border:5px solid #1a0d2b;background:rgba(26,10,46,.5);box-shadow:inset 0 4px 0 rgba(0,0,0,.25)}.cup .ic{width:90px;height:90px;margin:2px;filter:brightness(0);opacity:.35}.cup.on .ic,.cup.nx .ic{opacity:1}.cup.on{background:linear-gradient(var(--m),var(--n));box-shadow:inset 0 4px 0 rgba(255,255,255,.5)}.cup.on .ic{filter:drop-shadow(0 4px 0 rgba(18,6,32,.4))}.cup.nx{background:linear-gradient(#ff8b78,#e63c40);box-shadow:0 0 0 5px #fff;animation:float .8s infinite alternate ease-in-out}.cup.nx .ic{filter:brightness(0);opacity:.55}
.t1{--m:#f0a878;--n:#a6562a}.t2{--m:#e8f0fa;--n:#8496b4}.t3{--m:#ffe67a;--n:#f09a10}.t4{--m:#9af8ff;--n:#2aa0d8}.t5{--m:#f09aff;--n:#9a2ae0}
.hunt{height:760px}.hunt .big{position:absolute;left:110px;top:70px;width:460px;height:460px;filter:drop-shadow(0 14px 0 rgba(18,6,32,.3));animation:float 1.8s infinite alternate ease-in-out}.hunt.shut .big{filter:brightness(0);opacity:.55}.hunt .rays{top:310px}.hunt h2{z-index:1}.hunt .cups{position:absolute;left:0;right:0;top:508px;z-index:1}.hunt .acts{bottom:24px;display:flex;align-items:center;justify-content:center}.hunt .acts .btn{min-width:330px;margin-left:22px}.bon{position:relative;height:92px;line-height:80px;padding:0 24px 0 84px;border-radius:26px;border:5px solid #1a0d2b;background:rgba(26,10,46,.6);font-size:44px;white-space:nowrap}.bon .ic{position:absolute;left:6px;top:4px;width:74px;height:74px}
.thumb .bf{transform:scale(1.15)}.thumb .cp{position:absolute;right:-6px;bottom:-8px;width:62px;height:62px;border-radius:20px;border:4px solid #1a0d2b;background:linear-gradient(var(--m),var(--n))}.thumb .cp .ic{width:52px;height:52px;margin:1px}
/* rank-up picker */''')
s=R(s,'<div id="bosstrack"><div id="bosshp"></div></div>','<div id="bosstrack"><div id="bosshp"></div><u style="left:66%"></u><u style="left:33%"></u></div>')
s=R(s,'<section id="perks"','<section id="intro" class="layer off" hidden><div id="introN"></div></section>\n<section id="perks"')
save('index.html',s)
# ---------- ui.js ----------
s=load('src/ui.js')
s=R(s,'UNIFORMS, PERKS, DAILY,','UNIFORMS, PERKS, DAILY, TROPHIES, TIERS, ')
s=R(s,'8 x 4 atlas','8 x 5 atlas'); s=R(s,"chisel hero gun chest'","chisel hero gun chest turret wall cure moon truck'"); s=R(s,'Math.floor(i / 8) / 3 * 100','Math.floor(i / 8) / 4 * 100'); s=s.replace('#14284e','#2a1240')
s=R(s,"wins: 'trophy' }","wins: 'trophy', cured: 'cure' }")
s=R(s,"'arsenal', 'endless',","'arsenal', 'hunt', 'endless',")
s=R(s,"if (bs) { e","if (bs && url('boss_faces')) { e")
s=R(s,"$('skill').addEventListener('pointerdown'","$('logo').src = url('logo');\n    $('skill').addEventListener('pointerdown'") if False else s
s=R(s,"    const e = $('n-endless'), shut = S.level < 6; e.classList.toggle('locked', shut); if (shut && !e.querySelector('.lk')) e.insertAdjacentHTML('beforeend', ic('lock', 'lk')); if (!shut && e.querySelector('.lk')) e.querySelector('.lk').remove();","""    dot('hunt', WORLDS.some((w, i) => Sv.tier(i) === 1 && !S.seen['t' + i]));
    for (const [id, shut] of [['n-endless', S.level < 6], ['n-hunt', S.level < 11]]) { const e = $(id); e.classList.toggle('locked', shut); if (shut && !e.querySelector('.lk')) e.insertAdjacentHTML('beforeend', ic('lock', 'lk')); if (!shut && e.querySelector('.lk')) e.querySelector('.lk').remove(); }""")
s=R(s,"    this.clear(); this.open = t; $('sheet').hidden = !t;","    if (t === 'hunt' && S.level < 11) { sfx.no(); this.toast('Level 11', 'lock'); return; }\n    this.clear(); this.open = t; $('sheet').hidden = !t;")
s=R(s,"arsenal: 'Weapons', endless","arsenal: 'Weapons', hunt: 'Boss Hunt', endless"); s=R(s,"t === 'endless' ? 'red'","t === 'endless' || t === 'hunt' ? 'red'")
s=R(s,"this.wsel = this.wsel || 'pistol';","this.wsel = this.wsel || 'pistol'; if (t === 'hunt') { const n = WORLDS.findIndex((w, i) => Sv.huntOpen(i)); if (this.bsel === undefined || !Sv.huntOpen(this.bsel)) this.bsel = Math.max(0, n); S.seen['t' + this.bsel] = 1; }")
s=R(s,"    if (t === 'endless') h = this.endlessPage();","    if (t === 'endless') h = this.endlessPage(); if (t === 'hunt') h = this.huntPage();")
s=R(s,"  endlessPage() {","""  // Every beaten boss comes back meaner. Five cups each, and every cup is a lasting bonus.
  huntPage() {
    const w = this.bsel, W = WORLDS[w], t = Sv.tier(w), q = TROPHIES[w], open = Sv.huntOpen(w), show = n => '+' + (q.per >= 1 ? q.per * n : Math.round(q.per * n * 100) + '%'), COL = [['#b8f08a', '#2f7a3a'], ['#ffb0e0', '#a02f8a'], ['#e0ff7a', '#5a8a1a'], ['#ff9a8a', '#a81d4a'], ['#c8f2ff', '#3a78b8'], ['#9af0d0', '#1f6a6a'], ['#c0b0ff', '#4a35a8'], ['#d8a0ff', '#5a1f9a']];
    return `<div class="panel cos hunt ${t ? '' : 'shut'}" style="--a:${COL[w][0]};--b:${COL[w][1]}"><span class="rays"></span><h2 class="out">${t ? W.boss : '? ? ?'}</h2><div class="big">${this.face('boss:' + w, 460)}</div>${t ? '' : ic('lock', 'biglock')}<div class="cups">${[1, 2, 3, 4, 5].map(k => `<span class="cup t${k} ${k <= t ? 'on' : k === t + 1 && open ? 'nx' : ''}">${ic('trophy')}</span>`).join('')}</div><div class="acts"><span class="bon out">${ic(q.stat)}${show(open ? t + 1 : Math.max(1, t))}</span>${open ? `<button class="btn red" data-a="hunt" data-v="${w}">Fight ${coin(Sv.huntPay(w))}</button>` : t ? '' : `<span class="on out" style="margin-left:24px">Level ${(w + 1) * 10}</span>`}</div></div><div class="grid4">` + WORLDS.map((b, k) => { const n = Sv.tier(k); return `<button class="thumb tap ${n ? '' : 'shut'} ${k === w ? 'sel' : ''}" style="${n ? `background:radial-gradient(circle at 50% 35%,${COL[k][0]},${COL[k][1]} 85%)` : ''}" data-a="bsel" data-v="${k}" aria-label="${b.boss}">${this.face('boss:' + k)}${n ? `<span class="cp t${n}">${ic('trophy')}</span>` : ic('lock', 'mini')}</button>`; }).join('') + '</div>';
  }
  endlessPage() {""")
s=R(s,"    else if (a === 'goheroes')","    else if (a === 'bsel') { this.bsel = +v; S.seen['t' + v] = 1; sfx.click(); }\n    else if (a === 'hunt') { sfx.click(); this.sheet(null); this.api.hunt(+v, Sv.tier(+v) + 1); return; }\n    else if (a === 'goheroes')")
s=R(s,"$('lvl').textContent = sim.endless ? sim.wave : sim.level.L;","$('intro').hidden = true; $('lvl').textContent = sim.endless ? sim.wave : sim.hunt ? sim.level.hunt.tier : sim.level.L;")
s=R(s,"$('skill').hidden = !sim.endless && sim.level.L < 2;","$('skill').hidden = !sim.endless && !sim.hunt && sim.level.L < 2;")
s=R(s,"const b = sim.boss; this.set('b', !!b, v => { $('bossbar').hidden = !v; if (v) $('bossname').textContent = b.name; });","const b = sim.boss || sim.champ; this.set('b', b ? b.id : 0, v => { $('bossbar').hidden = !v; if (v) { $('bossname').textContent = b.name; $('bosstrack').className = sim.boss ? '' : 'mini'; } }); this.set('bg', !!(b && b.stage === 2), v => $('bossbar').classList.toggle('rage', v));")
s=R(s,"  // picks collected so far","""  intro(name, sub) { const e = $('intro'); $('introN').innerHTML = `<p class="out">${sub}</p><h2 class="out">${name}</h2>`; e.hidden = false; e.classList.add('off'); void e.offsetWidth; e.classList.remove('off'); $('hud').style.opacity = 0; }
  introEnd() { $('intro').classList.add('off'); $('hud').style.opacity = ''; setTimeout(() => { if ($('intro').classList.contains('off')) $('intro').hidden = true; }, 400); }
  // picks collected so far""")
s=R(s,"<div class=\"panel box\">${ribbon(","<div class=\"panel box\"><div class=\"slime\"></div>${ribbon(")
s=R(s,"${r.endless ? `<div>${ic('skull')}","${r.cup ? `<div>${ic(TROPHIES[r.cup.w].stat)}+${TROPHIES[r.cup.w].per >= 1 ? TROPHIES[r.cup.w].per : Math.round(TROPHIES[r.cup.w].per * 100) + '%'}</div>` : ''}${r.endless ? `<div>${ic('skull')}")
s=R(s,"(r.win ? `<div class=\"st3\">","(r.hunt && r.win ? `<div class=\"cups\" style=\"margin:40px 0 34px\">${[1, 2, 3, 4, 5].map(k => `<span class=\"cup t${k} ${k <= r.cup.t ? 'on' : ''}\">${ic('trophy')}</span>`).join('')}</div>` : r.win ? `<div class=\"st3\">")
s=R(s,"r.endless ? '' : this.goal())","r.endless || r.hunt ? '' : this.goal())")
s=R(s,"btn('next', 'green', 'Next')","btn('next', 'green', r.hunt ? 'Bosses' : 'Next')")
s=R(s,"if (r.win) for (let k = 0; k < r.stars","if (r.win && !r.hunt) for (let k = 0; k < r.stars")
save('src/ui.js',s)
# ---------- audio.js ----------
s=load('src/audio.js')
s=R(s,"pop: ['s_pop', .02, .19, .34, .05, .22]","pop: ['s_pop', 1.02, .2, .6, .05, .24]"); s=R(s,"chip: ['s_stone', .06, .16, .3, .09, .2]","chip: ['s_slime', 0, .26, .6, .09, .2]"); s=R(s,"hurt: ['s_hurt', .1, .4, .42, .16, .16]","hurt: ['s_bite', 0, .4, .5, .16, .16]")
s=R(s,"unlock: ['s_break', 0, 3, .75, .3, 0]","unlock: ['s_burst', 0, 1.6, .8, .3, 0], moon: ['s_moon', 0, 4, .7, 1, 0], truck: ['s_truck', 0, 2.4, .75, 1, 0], cure: ['s_cure', 0, 1.8, .7, .25, .08], scream: ['s_scream', 0, 1.4, .4, .9, .12], turret: ['s_rifle', .02, .13, .14, .1, .1]"); s=R(s,"horn: ['s_horn', 0, 1.7, .5, 1, .02]","horn: ['s_siren', 0, 1.9, .32, 1, .02]"); s=R(s,"roar: ['s_roar', 0, 1.6,","roar: ['s_roar', 0, 2,")
s=R(s,"  freeze() {","  moon() { play('moon'); duck(3000); }, truck() { play('truck'); duck(1200); }, cure() { play('cure'); }, scream() { play('scream'); }, turret() { play('turret'); }, wood() { play('smack', 1, .7); }, splat() { play('chip', 1.6, .7); },\n  freeze() {")
save('src/audio.js',s)
# ---------- game.js ----------
s=load('game.js')
i=s.index('import'); s='''/* Zombie Roadblock
 * A portrait lane shooter. Drag a crew between three lanes: gates that add people, slime cocoons that hold
 * stronger weapons, and a road where the dead never stop walking. src/sim.js holds the rules, src/view.js draws them. */
'''+s[i:]
s=R(s,"import { Sim, endlessLevel }","import { Sim, endlessLevel, bossLevel }"); s=R(s,"'Hold the Bridge'","'Zombie Roadblock'")
s=R(s,"booted = false;","booted = false, wi = 0;")
s=R(s,"  preview(wi) { if","  hunt(w, tier) { begin(new Sim(bossLevel(w, tier), Sv.stats(), { hunt: true, seed: Math.floor(Math.random() * 9999) })); ui.banner(sim.level.bossName, 'boss:' + w, 'enemy'); },\n  preview(w) { wi = w; if"); s=R(s,"view.setStage(wi, 'classic'","view.setStage(w, 'classic'")
s=R(s,"sim = s; paused","sim = s; view.intro = null; view.moonK = 0; paused")
s=R(s,"home() { sim = null;","home() { sim = null; view.intro = null; $('intro').hidden = true; $('hud').style.opacity = '';")
s=R(s,"endless = sim && sim.endless; if (a === 'next')","endless = sim && sim.endless, h = sim && sim.hunt && sim.level.hunt; if (h && a === 'next') { api.home(); ui.bsel = h.w; ui.sheet('hunt'); } else if (h && a === 'retry') api.hunt(h.w, h.tier); else if (a === 'next')")
s=R(s,"skill() { if (sim && !paused","skill() { if (sim && !view.intro && !paused")
s=R(s,"['skills', 'skills']]","['skills', 'skills'], ['cured', 'cured']]")
s=R(s,"  if (won) {\n","""  if (sim.hunt) {
    const h = sim.level.hunt; S.coins += coins; if (!won) { Sv.save(true); sfx.fail(); buzz('error'); song('music_menu'); ui.result({ hunt: true, coins, pct: Math.min(99, Math.floor(sim.levelKills / sim.level.total * 100)) }); return; }
    const pay = Math.round(Sv.huntPay(h.w) * (cfg().coinScale || 1)), up = Sv.setTier(h.w, h.tier); if (up) { S.coins += pay; coins += pay; S.chests += 1; chests = 1; } Sv.track('wins', 1); Sv.save(true); sfx.win(); buzz('success'); song('music_menu'); ui.result({ hunt: true, win: true, coins, chests, stars: 3, cup: { w: h.w, t: h.tier } }); return;
  }
  let cup;
  if (won) {
""")
s=R(s,"if (sim.level.isBoss) { S.chests += 2; chests += 2; }","if (sim.level.isBoss) { S.chests += 2; chests += 2; if (Sv.setTier(sim.level.wi, 1)) cup = { w: sim.level.wi, t: 1 }; }")
s=R(s,"streak: S.streak, coins, chests, hero,","streak: S.streak, coins, chests, hero, cup,")
s=R(s,"ui.banner(e.e.name, 'boss:' + sim.level.wi, 'enemy'); break;","""ui.intro(e.e.name, sim.hunt ? 'Rematch ' + sim.level.hunt.tier : ['Meat for everyone', 'Shop till you drop', 'Handle with care', 'The show never ends', 'Winter is hungry', 'Lost with all hands', 'Top of the food chain', 'Long live the dead'][sim.level.wi]); view.intro = { e: e.e, t: 0, T: 2.7, act: e.e.act }; break;
    case 'champ': sfx.roar(); buzz('warning'); ui.banner(e.e.name, '', 'enemy'); break; case 'moon': sfx.moon(); buzz('warning'); ui.banner('Blood Moon ' + ui.icon('coin') + '×2', '', 'enemy'); break; case 'cured': sfx.cure(); buzz('tick'); break; case 'rollerDown': sfx.boom(e.hit ? .8 : .3); if (e.hit) buzz('thud'); break; case 'spike': sfx.wood(); break; case 'mend': sfx.wood(); break; case 'scream': sfx.scream(); break; case 'turret': sfx.turret(); break; case 'splat': if (e.big) sfx.splat(); break;""")
s=R(s,"({ nika: () => { sfx.power(); sfx.freeze(); }, volt: sfx.zap, ember: sfx.flame }[id]","({ rosa: sfx.truck, scoops: () => { sfx.power(); sfx.freeze(); }, doc: () => { sfx.boom(.4); sfx.cure(); }, sparks: sfx.zap, blaze: sfx.flame }[id]")
s=R(s,"  if (ranking) return;\n","  if (ranking) return;\n  const I = view.intro; if (I) { I.e.act = { a: 'roar', t: Math.max(0, I.t - .5), T: 1.9 }; if (I.t > I.T - .35 && !I.out) { I.out = 1; ui.introEnd(); I.e.act = I.act || null; } if (I.out) I.e.act = I.act || null; return; }\n")
s=R(s,"st.addEventListener('pointerdown', e => { unlock();","st.addEventListener('pointerdown', e => { unlock(); if (view.intro && view.intro.t > .7) view.intro.t = Math.max(view.intro.t, view.intro.T - .45);")
s=s.replace("{ hero: S.hero, menuWeapon:","{ hero: S.hero, boss: wi, menuWeapon:")
s=R(s,"  fit(); window.addEventListener('resize', fit);\n","  fit(); window.addEventListener('resize', fit); { const a = k => { const q = lib.getAsset && lib.getAsset(k); return q ? q.url : ''; }; $('load').style.backgroundImage = `url(\"${a('splash')}\")`; $('logo').src = a('logo'); $('logo').hidden = !a('logo'); }\n")
save('game.js',s)
u=open('src/ui.js',encoding='utf8').read(); u=R(u,"  face(key, size = 0)","  icon(k) { return ic(k); }\n  face(key, size = 0)"); save('src/ui.js',u)
# --- polish pass ---
s=open('index.html',encoding='utf8').read()
s=R(s,'.hunt.shut .big{','.hunt .big .face{width:100%;height:100%}.hunt.shut .big{')
s=R(s,'transform:scale(1.22)','transform:scale(1.36)'); s=R(s,'.thumb .bf{transform:scale(1.15)}','.thumb .bf{transform:scale(1.3)}'); s=R(s,'bottom:-48px;z-index:3','bottom:-70px;z-index:3')
s=R(s,'.rec .bf{transform:scale(1.36)}','.rec0{transform:none}') if '.rec .bf{transform:scale(1.36)}' in s and False else s
save('index.html',s)

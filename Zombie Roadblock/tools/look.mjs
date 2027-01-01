// node tools/look.mjs <outdir> [quality 0-5 or -] <scene> <scene> ...   e.g. first, home, sheet:heroes, w3 (world), boss2, champ2, js:<code>
import { open } from './cdp.mjs';
const [out, q, ...scenes] = process.argv.slice(2), p = await open('Play.html' + (q !== '-' ? '#q' + q : ''), 720, 1280, 100), t0 = Date.now();
console.log(await p.until('!!(window.__game&&document.getElementById("go")&&!document.getElementById("go").hidden)', 300) ? 'ready ' + ((Date.now() - t0) / 1000).toFixed(1) : 'NOT READY');
const S = (L, k = '') => p.ev(`(()=>{const G=__game;Object.assign(G.S,{level:${L},coins:48250,chests:2,stars:'3'.repeat(${Math.max(0, L - 1)}),wave:${L > 5 ? 12 : 0},score:${L > 5 ? 2315 : 0},dayN:2,tr:[5,3,2,1,1,0,0,0],hero:0,w:{pistol:[3,2],rifle:[4,9],shotgun:[3,8],minigun:[2,3],flamer:[2,1],frost:[2,5],laser:[1,1]},h:{rosa:[3,9],scoops:[2,1],doc:[1,2]},up:{dmg:12,men:6,turret:6,wall:7,rate:5,crit:3,armor:2,loot:4},seen:{mv:1,sk:1,wrifle:1,wshotgun:1,wminigun:1,wflamer:1,wfrost:1,wlaser:1}});${k}})()`);
const sim = (n, x = '') => p.ev(`(()=>{const s=__game.sim;s.ranks=99;for(let i=0;i<${n};i++){if(s.state!=='play')break;s.sq.n=Math.max(s.sq.n,46);s.sq.tx=Math.sin(i*.02)*3;s.step(1/30);const e=s.events;s.events=[];for(const v of e)if(['splat','die','statue','weapon'].includes(v.type))__game.view.handle(v,s);if(s.boss)break}${x}})()`);
for (const s of scenes) {
  const n = s.startsWith('js:') ? 'js' + (scenes.indexOf(s) + 1) : s.replace(/[^a-z0-9]/gi, '_').slice(0, 30);
  if (s === 'load') { await p.shot(`${out}/${n}.jpg`); continue; }
  if (s === 'first') { await p.ev('document.getElementById("go").click()'); await p.sleep(900); await p.shot(`${out}/first1.jpg`); await p.sleep(5000); await p.shot(`${out}/first2.jpg`); continue; }
  await p.ev(`document.getElementById('load').hidden=true`); let m;
  if (s === 'home') { await S(24, 'G.api.home()'); await p.sleep(3500); }
  else if ((m = /^home(\d+)/.exec(s))) { await S(+m[1], 'G.api.home()'); await p.sleep(3500); }
  else if ((m = /^sheet:(\w+)(?::(.*))?/.exec(s))) { await S(37, `G.api.home();G.ui.sheet('${m[1]}');${m[2] || ''}`); await p.sleep(900); }
  else if ((m = /^w(\d)(?:s(\d+))?/.exec(s))) { await S(81, `G.api.start(${(m[1] - 1) * 10 + 5});G.sim.sq.weapon=${Math.min(10, +m[1] + 1)};G.S.hero=0`); await sim(+(m[2] || 420)); await p.sleep(900); }
  else if ((m = /^boss(\d)(.?)(\w*)/.exec(s))) { await S(81, `G.api.hunt(${m[1] - 1},2);G.sim.sq.weapon=${Math.min(10, +m[1] + 1)}`); await p.ev(`(()=>{const s=__game.sim;s.ranks=99;for(let i=0;i<9000&&!s.boss;i++){s.sq.n=60;s.step(1/30);for(const e of s.enemies)if(e.type!=='boss')e.hp=Math.min(e.hp,.01);if(!s.boss)s.events=[]}})()`); await p.sleep(m[2] === 'i' ? 1900 : 4200);
    if (m[2] === 'a') { await p.ev(`(()=>{const s=__game.sim,w=${JSON.stringify(m[3])};s.sq.n=80;for(let i=0;i<4000;i++){s.sq.n=80;s.boss&&(s.boss.hp=s.boss.max*.6);s.step(1/60);const e=s.events;s.events=[];for(const v of e)__game.view.handle(v,s);if(e.some(v=>v.type==='bossAttack'&&(!w||v.a===w)))break}})()`); await p.sleep(850); } }
  else if ((m = /^champ(\d)/.exec(s))) { await S(81, `G.api.start(${(m[1] - 1) * 10 + 5});G.sim.sq.weapon=${Math.min(10, +m[1] + 1)}`); await p.ev(`(()=>{const s=__game.sim;s.sq.n=60;s.ranks=99;s.enemies.length=0;const e=s.spawnAt('champ',0,-17);s.step(1/60)})()`); await p.sleep(1500); }
  else if ((m = /^moon(\d)/.exec(s))) { await S(81, `G.api.start(${(m[1] - 1) * 10 + 5});G.sim.level.moon=true;G.sim.wv=9`); await p.ev('__game.sim.sq.n=60'); await p.sleep(3500); }
  else if ((m = /^skill(\d)/.exec(s))) { await S(81, `G.S.hero=${m[1]};G.api.start(25);G.sim.sq.weapon=5`); await sim(500); await p.ev('__game.sim.skillCharge=1;__game.api.skill()'); await p.sleep(450); }
  else if (s.startsWith('js:')) { await p.ev(s.slice(3)); await p.sleep(3500); }
  await p.shot(`${out}/${n}.jpg`);
}
console.log(await p.ev('JSON.stringify({q:__game.view.level,fps:__game.view.fps,info:__game.view.gl&&__game.view.gl.info?__game.view.gl.info.render:0})')); console.log([...new Set(p.errors.map(e => e.replace(/data:text\/javascript;base64,[\w+\/=]+/g, "src").slice(0, 500)))].filter(e => !e.startsWith("Scripts")).slice(0, 8).join('\n') || 'no errors'); await p.close(); process.exit(0);

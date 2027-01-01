// node tools/falls.mjs <outdir> <quality|-> <type> <way 0-3> [world]   filmstrip frames of one big zombie going down
import { open } from './cdp.mjs';
const [out, q, type, way, w = 1] = process.argv.slice(2), p = await open('Play.html' + (q !== '-' ? '#q' + q : ''), 720, 1280, 100);
await p.until('!!(window.__game&&document.getElementById("go")&&!document.getElementById("go").hidden)', 300);
await p.ev(`(()=>{document.getElementById('load').hidden=true;const G=__game;Object.assign(G.S,{level:81,seen:{mv:1,sk:1}});G.api.start(${(w - 1) * 10 + 5});G.sim.sq.n=60;G.sim.ranks=99;G.sim.step=()=>{};G.sim.enemies.length=0})()`); await p.sleep(1200);
const n = 8; await p.ev(`(()=>{const G=__game,v=G.view,s=G.sim,e=s.spawnAt('${type}',0,-11);s.enemies.length=0;window.__R=v.render.bind(v);window.__T=0;v.render=()=>{};v.fallN=${way};if(${way}===3)s.fx.freeze=1;v.handle({type:'die',e},s);s.fx.freeze=0;v.handle({type:'giantDown',e},s)})()`);
const F = [.12, .45, .85, 1.1, 1.4, 1.8, 2.2, 2.7]; let t = 0;
for (let i = 0; i < n; i++) { await p.ev(`(()=>{const G=__game,v=G.view;for(let i=0;i<${Math.round((F[i] - t) * 60)};i++)__R(1/60,G.sim)})()`); t = F[i]; await p.shot(`${out}/${type}${way}_${i}.jpg`); }
console.log(type, way, [...new Set(p.errors)].map(e => e.slice(0, 300)).filter(e => !e.startsWith('Scripts')).join('\n') || 'no errors'); await p.close(); process.exit(0);

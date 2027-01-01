// node tools/battle.mjs <quality> <level>   plays a level fast through the real renderer; reports errors, big deaths, triangles and the cost of a frame
import { open } from './cdp.mjs';
const [q, L] = process.argv.slice(2), p = await open('Play.html#q' + q, 720, 1280, 100);
await p.until('!!(window.__game&&document.getElementById("go")&&!document.getElementById("go").hidden)', 300);
console.log('q' + q, 'L' + L, await p.ev(`(()=>{document.getElementById('load').hidden=true;const G=__game;Object.assign(G.S,{level:81,seen:{mv:1,sk:1}});G.api.start(${L});const s=G.sim,v=G.view,R=v.render.bind(v);v.render=()=>{};s.ranks=99;s.sq.weapon=5;let n=0,peak=0,left=0,cost=0,m=0;const t0=performance.now();
for(let i=0;i<9000&&performance.now()-t0<40000&&s.state==='play';i++){s.sq.n=Math.max(s.sq.n,90);s.sq.tx=Math.sin(i*.02)*3;s.step(1/30);const e=s.events;s.events=[];for(const x of e){v.handle(x,s);if(x.type==='giantDown')n++}peak=Math.max(peak,v.falls.length);if(i%6===0){const a=performance.now();R(1/30,s);cost+=performance.now()-a;m++}else v.drawFx&&0}
const tri=k=>{const c=v.crowds[k];return c?c.geo.index.count/3:0};return JSON.stringify({state:s.state,wave:s.wv,big:n,peakFalls:peak,ms:(cost/m).toFixed(1),grunt:tri('@grunt00'),far:tri('@grunt10'),lo:tri('grunt20'),giant:tri('giant00'),soldier:v.soldierGeo('rifle').index.count/3})})()`));
console.log([...new Set(p.errors)].map(e => e.slice(0, 300)).filter(e => !e.startsWith('Scripts')).join('\n') || 'no errors'); await p.close(); process.exit(0);

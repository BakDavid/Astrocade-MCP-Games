// node tools/switch.mjs <outdir>   changes quality during a battle, goes through menus, then loses and restores the graphics context
import { open } from './cdp.mjs';
const out = process.argv[2], p = await open('Play.html#q1', 720, 1280, 100), G = x => p.ev(`(()=>{const G=__game;${x}})()`);
await p.until('!!(window.__game&&document.getElementById("go")&&!document.getElementById("go").hidden)', 300); await G(`document.getElementById('go').click();Object.assign(G.S,{level:45,coins:9e4,stars:'3'.repeat(44),seen:{mv:1,sk:1}});G.api.home()`); await p.sleep(1500);
await G('G.api.start(44);setInterval(()=>{if(G.sim)G.sim.sq.n=Math.max(G.sim.sq.n,70)},50)'); await p.sleep(3000); await G('G.view.step=5;G.view.apply()'); await p.sleep(2500); await p.shot(out + '/sw1.jpg');
await G('G.api.home()'); await p.sleep(1500); await G(`G.ui.sheet('heroes')`); await p.sleep(500); await G('G.ui.sheet(null)'); await p.sleep(500); await p.shot(out + '/sw2.jpg'); await G('G.api.start(44)'); await p.sleep(2500); await p.shot(out + '/sw3.jpg');
await G('G.view.step=0;G.view.apply();G.api.home()'); await p.sleep(1500); await G('G.api.start(44)'); await p.sleep(2500); await p.shot(out + '/sw4.jpg');
await G(`window.__x=G.view.r.getContext().getExtension('WEBGL_lose_context');__x.loseContext()`); await p.sleep(700); await G('__x.restoreContext()'); await p.sleep(2500); await p.shot(out + '/sw5.jpg');
await G('G.api.pause(true)'); await p.sleep(400); await p.shot(out + '/sw6.jpg');
console.log('geo', await G('return G.view.geo+" todo "+G.view.todo.length'), [...new Set(p.errors)].map(e => e.slice(0, 250)).filter(e => !e.startsWith('Scripts')).join('\n') || 'no errors'); await p.close(); process.exit(0);

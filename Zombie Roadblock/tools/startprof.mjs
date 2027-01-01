// node tools/startprof.mjs <quality> <level> <cpu>   sampled profile of pressing Play, or of a running battle with a 4th argument
import { open } from './cdp.mjs';
const [q, L = 65, cpu = 6, battle] = process.argv.slice(2), p = await open('Play.html#q' + q, 720, 1280, 100);
await p.until('!!(window.__game&&document.getElementById("go")&&!document.getElementById("go").hidden)', 600); await p.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
await p.ev(`document.getElementById('go').click();Object.assign(__game.S,{level:${L},seen:{mv:1,sk:1}});__game.api.home()`); await p.sleep(7000);
if (battle) { await p.ev(`__game.api.start(${L});(()=>{const s=__game.sim;s.ranks=99;s.sq.weapon=5;for(let i=0;i<1200;i++){s.sq.n=110;s.step(1/30);s.events=[]}setInterval(()=>{s.sq.n=110},30)})()`); await p.sleep(1500); }
await p.send('Profiler.enable'); await p.send('Profiler.setSamplingInterval', { interval: 500 }); await p.send('Profiler.start');
if (battle) await p.sleep(5000); else { await p.ev(`__game.api.start(${L})`); await p.sleep(400); }
const { profile: P } = await p.send('Profiler.stop'), self = {}, tot = {}, by = new Map(P.nodes.map(n => [n.id, n])), par = new Map(); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
const nm = n => n.callFrame.functionName || '(anon)' + n.callFrame.lineNumber; P.samples.forEach((id, i) => { const d = P.timeDeltas[i] / 1000; let n = by.get(id); self[nm(n)] = (self[nm(n)] || 0) + d; const seen = new Set(); while (n) { const k = nm(n); if (!seen.has(k)) { seen.add(k); tot[k] = (tot[k] || 0) + d; } n = by.get(par.get(n.id)); } });
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([k, v]) => k + ' ' + Math.round(v)).join(', '); console.log('SELF', top(self), '\nTOTAL', top(tot)); await p.close(); process.exit(0);

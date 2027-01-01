// Plays a game folder in its own headless Chrome through the local stand-in for Astrocade.
//   node check.mjs "<game folder>" <output folder> novice|tour|speed [lite] [slowdown]
// novice: fresh save, does only what the pointing hand shows for battles 1 to 3
// tour:   one battle per world with powers, champion and building actions, then win, loss and every menu page
// speed:  timings with the processor slowed down (default 6 times) at phone size
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const [dir, out, mode = 'novice', ...rest] = process.argv.slice(2); if (!dir || !out || !['novice', 'tour', 'speed'].includes(mode)) { console.log('usage: node check.mjs "<game folder>" <output folder> novice|tour|speed [lite] [slowdown]'); process.exit(1); }
const lite = rest.includes('lite'), rate = +(rest.find(x => +x) || (mode === 'speed' ? 6 : 1)), here = path.dirname(fileURLToPath(import.meta.url)), sleep = ms => new Promise(r => setTimeout(r, ms));
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => f && fs.existsSync(f)); if (!exe) { console.log('Chrome not found: set CHROME'); process.exit(1); }
fs.mkdirSync(out, { recursive: true }); const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'base-')), port = 9400 + Math.floor(Math.random() * 400), web = port + 1000, tag = mode + (lite ? '-lite' : '');
const server = spawn(process.execPath, [path.resolve(here, '../../idle-arcade-game/scripts/serve.mjs'), dir, '' + web], { stdio: ['ignore', 'ignore', 'inherit'] });
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', 'about:blank'], { stdio: 'ignore' });
let ws, id = 0, bad = 0; const wait = {}, errors = [], say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + t); };
const quit = async code => { try { if (ws) await Promise.race([send('Browser.close'), sleep(1200)]); } catch { /* closing */ } chrome.kill(); server.kill(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* still closing */ } process.exit(code); };
const giveUp = setTimeout(() => { console.log('FAIL  gave up after 110 seconds'); quit(1); }, 110000);
const send = (method, params = {}) => new Promise((r, j) => { wait[++id] = x => x.error ? j(new Error(x.error.message)) : r(x.result); ws.send(JSON.stringify({ id, method, params })); });
const ev = async s => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${s}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(out, tag + '-' + n + '.jpg'), Buffer.from(r.data, 'base64')); };
// Real presses in the 720x1280 frame, shown at half size
const press = async (x, y, dx = 0, dy = 0) => { const m = (type, a, b) => send('Input.dispatchMouseEvent', { type, x: a / 2, y: b / 2, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }); await m('mousePressed', x, y); if (dx || dy) for (let i = 1; i <= 5; i++) { await m('mouseMoved', x + dx * i / 5, y + dy * i / 5); await sleep(25); } await m('mouseReleased', x + dx, y + dy); };
const FRAMES = `window.__f=[];let l=performance.now();(function f(){requestAnimationFrame(()=>{const x=performance.now();__f.push(x-l);l=x;f()})})();`, WORST = `__f.slice().sort((a,b)=>b-a).slice(0,3).map(Math.round)`;

async function novice() {
  const s0 = await ev(`const r=__rr;return r.sim&&r.sim.L?{n:r.sim.L.n,wins:r.P.S.wins}:null`); await ev(`document.getElementById('play').click()`); await sleep(700); await shot('first-second');
  say(s0 && s0.n === 0, 'a new player lands straight in battle 1');
  for (let n = 0; n < 3; n++) {
    if (n) await ev(`__rr.UI.home(true);__rr.begin(${n})`); const seen = []; let over = 0; const t0 = Date.now(), wall = n ? 24000 : 42000;
    // Extra ticks make the battle run about three times as fast
    await ev(`clearInterval(window.__fast);window.__fast=setInterval(()=>{for(let i=0;i<2;i++)__rr.tick(.033)},33)`);
    while (Date.now() - t0 < wall) {
      const s = await ev(`const r=__rr,h=document.getElementById('hand'),sh=document.getElementById('shade'),S=r.sim.sides[0],m=h&&h.style.display==='block'&&/translate\\(([-\\d.]+)px, ?([-\\d.]+)px/.exec(h.style.transform),open=sh.style.display==='block',b=open&&(sh.querySelector('.cd')||sh.querySelector('.go'));let q=null;if(b){const a=b.getBoundingClientRect();q=[a.left*2+a.width,a.top*2+a.height,b.className.includes('cd')?'card':b.textContent.trim()]}return{over:r.sim.over,t:Math.round(r.sim.t),built:S.built,cast:S.cast,champs:S.champs,panel:!!document.getElementById('panel'),hand:m?[+m[1],+m[2],parseFloat(h.style.getPropertyValue('--dx'))||0,parseFloat(h.style.getPropertyValue('--dy'))||0,h.className]:null,q}`);
      if (s.over) { over = s.over; break; }
      if (s.q) { if (!seen.some(x => x[1] === s.q[2])) seen.push([s.t, s.q[2]]); await sleep(320); await press(s.q[0], s.q[1]); await sleep(150); continue; }
      if (s.hand) { const [x, y, dx, dy, c] = s.hand, w = c === 'drag' ? 'drag from ' + (x > 500 ? 'champion' : 'power') : s.panel ? 'choose in panel' : 'tap the reef'; if (seen.length < 30 && (!seen.length || seen[seen.length - 1][1] !== w)) { seen.push([s.t, w]); await shot(`b${n + 1}-step${seen.length}`); } await press(x, y, c === 'drag' ? dx : 0, c === 'drag' ? dy : 0); await sleep(220); continue; }
      await sleep(120);
    }
    await ev(`clearInterval(window.__fast)`); const e = await ev(`const S=__rr.sim.sides[0];return{t:Math.round(__rr.sim.t),built:S.built,cast:S.cast,champs:S.champs,up:Math.max(...S.nests.map(q=>q.b?q.b.l:0))}`);
    console.log(`battle ${n + 1}: ${over === 1 ? 'won' : over ? 'lost' : 'still going'} at ${e.t}s, built ${e.built}, best nest level ${e.up}, powers ${e.cast}, champions ${e.champs}\n      hand and cards: ` + seen.map(x => x[0] + 's ' + x[1]).join(', '));
    if (over) await ev(`if(document.getElementById('shade').style.display!=='block')__rr.finish();await new Promise(q=>setTimeout(q,900))`);
    if (n === 0) { say(e.built > 0, 'battle 1 teaches building'); say(e.cast > 0, 'battle 1 teaches powers'); say(e.up > 1, 'battle 1 teaches upgrading'); say(over === 1, 'following only the hand wins battle 1'); await shot('b1-result'); }
    if (n === 1) say(seen.some(x => /got it/i.test(x[1])), 'battle 2 explains the counters'); if (n === 2) say(e.champs > 0, 'battle 3 teaches the champion');
  }
}
async function tour() {
  await ev(`document.getElementById('play').click();${FRAMES}const P=__rr.P;for(let i=0;i<40;i++)P.S.stars[i]=3;Object.assign(P.S,{wins:40,tut:15,gems:99999,giftDay:1e6,seen:{u:99}})`);
  const D = await ev(`const D=await import('/src/data.js');return{worlds:D.REEFS.length,per:D.PER,sk:D.SK,ch:D.CHAMPS.length}`);
  for (let w = 0; w < Math.max(D.worlds, D.ch); w++) {
    const sp = [D.sk[w % D.sk.length], D.sk[(w + 1) % D.sk.length]], lv = (w % D.worlds) * D.per + 1 + w % 3, r = await ev(`const r=__rr;r.P.S.spells=${JSON.stringify(sp)};r.P.S.champ=${w};r.begin(${lv});r.auto(10);await new Promise(q=>setTimeout(q,500));const s=r.sim,S=s.sides[0],e=s.units.find(u=>u.s===1)||{x:0,z:-3},o={};S.pearls=9999;S.cds=S.cds.map(()=>0);S.champCd=0;__f.length=0;
      o.power1=s.cast(0,0,e.x,e.z);await new Promise(q=>setTimeout(q,300));o.power2=s.cast(0,1,e.x,e.z);o.champion=s.callChamp(0,0,2);const free=S.nests.concat(S.towers).find(q=>!q.b);o.build=!free||!!s.build(0,free,S.nests.includes(free)?'turtle':'tower');const b=S.nests.find(q=>q.b).b;o.upgrade=!!s.upgrade(b);o.swap=s.swap(b,b.k==='turtle'?'crab':'turtle')!==false;await new Promise(q=>setTimeout(q,900));return[Object.keys(o).filter(k=>!o[k]),${WORST}[0]]`);
    say(!r[0].length, `level ${lv + 1} with ${sp.join(' + ')} and champion ${w + 1}` + (r[0].length ? ': did not work: ' + r[0].join(', ') : `, slowest frame ${r[1]} ms`)); await shot('level' + (lv + 1));
  }
  for (const [side, n] of [[1, 'win'], [0, 'loss']]) { await ev(`const r=__rr;r.UI.home(true);r.begin(9);r.auto(12);r.sim.hit(r.sim.sides[${side}].hall,1e6,${1 - side});await new Promise(q=>setTimeout(q,1700))`); await shot(n + '-moment'); const t = await ev(`await new Promise(q=>setTimeout(q,${side ? 5200 : 1800}));return document.getElementById('shade').textContent`); say(t.length > 5, n + ' reaches the result page'); await shot(n); }
  await ev(`document.getElementById('shade').style.display='none';document.getElementById('shade').innerHTML='';__rr.UI.home(true);__rr.menuScene(0)`); await sleep(700); await shot('home');
  for (const p of ['army', 'ups', 'magic', 'league', 'hats', 'mis', 'gift']) { const h = await ev(`__rr.UI.page('${p}');await new Promise(q=>setTimeout(q,600));const e=document.getElementById('page');return e.style.display==='block'?e.innerText.length:0`); say(h > 20, 'page ' + p); await shot('page-' + p); }
}
async function speed(boot) {
  await ev(`const P=__rr.P;for(let i=0;i<3;i++)P.S.stars[i]=3;Object.assign(P.S,{wins:3,tut:15,gems:1240,giftDay:1e6});document.getElementById('play').click();__rr.UI.home(true);__rr.menuScene(0);${FRAMES}await new Promise(r=>setTimeout(r,2500))`); console.log(`slowed ${rate} times. Play button after ${(boot / 1000).toFixed(1)} s`);
  const tap = async (n, sel, ms) => { const r = await ev(`__f.length=0;document.querySelector('${sel}').click();await new Promise(r=>setTimeout(r,${ms}));return ${WORST}`); say(r[0] < 260, `${n}: slowest frames ${r.join(', ')} ms`); };
  for (let i = 0; i < 4; i++) await tap('next world', '.arw.r', 2000); await ev(`document.querySelector('#fight').click();await new Promise(r=>setTimeout(r,900))`);
  for (const p of ['army', 'ups', 'magic']) { await tap('page ' + p, `[data-a=${p}]`, 1100); await ev(`document.getElementById('back').click();await new Promise(r=>setTimeout(r,600))`); } await tap('battle start', '#fight', 2500);
  const f = await ev(`const r=__rr;r.auto(75);__f.length=0;const h=document.getElementById('shade');for(let i=0;i<40;i++){if(h.style.display==='block'){const b=h.querySelector('.cd');b&&b.click()}await new Promise(q=>setTimeout(q,100))}const a=__f.slice().sort((x,y)=>x-y),i=r.view.r.info.render,c=r.view.r.domElement;return{units:r.sim.units.length,frame:a[a.length>>1].toFixed(1),frame95:a[Math.floor(a.length*.95)].toFixed(1),calls:i.calls,triangles:i.triangles,canvas:c.width+'x'+c.height,lite:!!r.view.lite,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6)}`); console.log('busy battle', JSON.stringify(f)); await shot('battle');
}
try {
  let t; for (let i = 0; i < 80 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch { /* starting */ } if (!t) await sleep(150); }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id) { wait[d.id](d); delete wait[d.id]; } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(a => a.value || a.description).join(' ')); };
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setCPUThrottlingRate', { rate });
  const t0 = Date.now(); await send('Page.navigate', { url: `http://localhost:${web}/?fresh${lite ? '&lite' : ''}` }); let up = false; while (!up && Date.now() - t0 < 40000) { await sleep(150); try { up = await ev(`const p=document.getElementById('play');return !!(window.__rr&&p&&p.style.display==='block')`); } catch { /* loading */ } } if (!up) throw new Error('the Play button never appeared');
  await ({ novice, tour, speed })[mode](Date.now() - t0); say(!errors.length, errors.length ? 'errors:\n' + [...new Set(errors)].slice(0, 6).join('\n') : 'no errors');
} catch (e) { say(false, e.message + '\n' + errors.slice(0, 4).join('\n')); }
clearTimeout(giveUp); console.log(`${bad ? bad + ' problem(s)' : 'all good'}. Screenshots in ${path.resolve(out)}`); await quit(bad ? 1 : 0);

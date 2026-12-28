// Opens the built game in headless Chrome with a fresh save, takes screenshots and lists errors.
//   node play.mjs "<game folder>" <output folder>      Set CHROME to the browser path if it is not found.
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL } from 'url';
const [dir, out] = process.argv.slice(2); if (!dir || !out) { console.log('usage: node play.mjs "<game folder>" <output folder>'); process.exit(1); }
const page = path.resolve(dir, 'Play.html'); if (!fs.existsSync(page)) { console.log('No Play.html yet: run build.py in the game folder first.'); process.exit(1); }
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f => f && fs.existsSync(f)); if (!exe) { console.log('Chrome not found: set CHROME'); process.exit(1); }
fs.mkdirSync(out, { recursive: true }); const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-')), port = 9400 + Math.floor(Math.random() * 400), sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', '--mute-audio', '--window-size=720,1280', 'about:blank'], { stdio: 'ignore' });
const giveUp = setTimeout(() => { console.log('gave up after 100 seconds'); chrome.kill(); process.exit(1); }, 100000);
let tab; for (let i = 0; i < 80 && !tab; i++) { try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch { /* starting */ } if (!tab) await sleep(150); }
if (!tab) { console.log('Chrome did not start'); chrome.kill(); process.exit(1); }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let id = 0; const wait = {}, errors = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { wait[d.id](d.result || {}); delete wait[d.id]; } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(x => x.value || x.description).join(' ')); };
const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) errors.push('check failed: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result?.value; };
const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(out, n + '.jpg'), Buffer.from(r.data, 'base64')); };
await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 1280, deviceScaleFactor: 1, mobile: false });
const t0 = Date.now(); await send('Page.navigate', { url: pathToFileURL(page).href });
let ready = false; for (let i = 0; i < 100 && !ready; i++) { ready = await ev('!!(window.__game&&document.getElementById("go")&&!document.getElementById("go").hidden)'); if (!ready) await sleep(150); }
console.log(ready ? `Play button after ${((Date.now() - t0) / 1000).toFixed(1)}s` : 'PLAY BUTTON NEVER APPEARED'); await shot('00-play');
if (ready) {
  await ev('document.getElementById("go").click()'); await sleep(600); await shot('01-first-second');
  const s = JSON.parse(await ev('JSON.stringify(__game.sim?{L:__game.sim.level.L,foes:__game.sim.enemies.length}:null)') || 'null'); console.log(s && s.L === 1 && s.foes ? `new player is in level 1 at once, ${s.foes} enemies out` : 'NEW PLAYER IS NOT IN LEVEL 1');
  await sleep(4000); await shot('02-five-seconds');
  const worlds = await ev(`(()=>{Object.assign(__game.S,{level:81,coins:99999,chests:2,stars:'3'.repeat(80)});__game.api.home();return Math.ceil(80/10)})()`); await sleep(1200); await shot('10-home');
  for (const p of ['upgrades', 'heroes', 'costumes', 'arsenal', 'endless', 'missions', 'daily', 'chest', 'settings']) { await ev(p === 'costumes' ? `__game.ui.sheet('heroes');document.querySelector('[data-a="tab"][data-v="uniforms"]').click()` : `__game.ui.sheet('${p}')`); await sleep(700); await shot('11-' + p); }
  for (let w = 0; w < worlds; w++) { await ev(`(()=>{const G=__game;G.api.start(${w * 10 + 5 + w % 5});const s=G.sim;s.sq.n=70;s.sq.weapon=Math.min(10,${w}+2);s.ranks=99;for(let i=0;i<300;i++){s.sq.n=70;s.step(1/30)}s.events=[]})()`); await sleep(700); await shot('20-world' + (w + 1)); }
  await ev(`__game.sim.pending=1`); await sleep(1500); await shot('30-rank-up');
}
console.log(errors.length ? 'errors:\n' + [...new Set(errors)].slice(0, 8).join('\n') : 'no errors', '\nscreenshots in', path.resolve(out));
clearTimeout(giveUp); await Promise.race([send('Browser.close'), sleep(1500)]); chrome.kill(); await sleep(300); try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* still closing */ } process.exit(0);

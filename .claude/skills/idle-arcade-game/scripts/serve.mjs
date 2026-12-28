// node serve.mjs "<game folder>" [port]: local server with a stand-in Astrocade lib and local copies of the assets.
// ?fresh starts a new save, ?mode=edit opens edit mode. Local only: nothing here is uploaded.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const [dir, port = '8123'] = process.argv.slice(2); if (!dir) { console.log('usage: node serve.mjs "<game folder>" [port]'); process.exit(1); }
const root = path.resolve(dir), here = path.dirname(fileURLToPath(import.meta.url)), three = path.resolve(here, '../../../../Master Thief 3D/local-assets/three.min.js');
const mt = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' }, json = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')), safe = v => JSON.stringify(v).replace(/</g, '\\u003c');
function page(html) {
  const m = json('asset_map.json'), c = json('game_config.json'); delete c.persistent_storage_config;
  for (const k in m) m[k].url = '/local-assets/' + k + path.extname(m[k].url);
  if (fs.existsSync(three)) html = html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three[^"]+/, '/__three.js');
  return html.replace('</head>', () => `<script>window.__dev=1;window.gameConfig=${safe(c)};(()=>{const M=${safe(m)},q=new URLSearchParams(location.search),K='dev:'+${safe(path.basename(root))};window.mode=q.get('mode')||'play';if(q.has('fresh'))localStorage.removeItem(K);
window.lib={getAsset:k=>M[k],log:console.log,showGameParameters(){},haptics:{play(){}},shouldUseTouchControls:()=>true,getUserGameState:async()=>({success:true,state:JSON.parse(localStorage.getItem(K))}),saveUserGameState:async s=>{localStorage.setItem(K,JSON.stringify(s));return{success:true}},addPlayerScoreToLeaderboard:async s=>({success:true,userRank:2,entries:[{username:'Rival',score:9120},{username:'You',score:s}]}),share:async o=>{window.__shared=o}};
window.addEventListener('load',()=>window.run(window.mode))})()</script><script src="/__auto.js"></script></head>`);
}
http.createServer((q, r) => {
  const send = (type, d) => { r.setHeader('content-type', type); r.setHeader('cache-control', 'no-store'); r.end(d); };
  try {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
    if (u === '/__auto.js') return send(mt['.js'], fs.readFileSync(path.join(here, 'auto.js'))); if (u === '/__three.js') return send(mt['.js'], fs.readFileSync(three));
    const f = path.join(root, u); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.statusCode = 404; return r.end(); }
    send(mt[path.extname(f)] || 'application/octet-stream', u === '/index.html' ? page(fs.readFileSync(f, 'utf8')) : fs.readFileSync(f));
  } catch (e) { console.error(e.message); r.statusCode = 500; r.end(); }
}).listen(+port, '127.0.0.1', () => console.log(`${path.basename(root)}: http://localhost:${port}/`));

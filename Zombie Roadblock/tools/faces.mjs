import { open } from './cdp.mjs'; import fs from 'fs';
const p = await open('Play.html#q5', 720, 1280, 100); await p.until('!!window.__game');
const d = await p.ev(`(()=>{const c=document.createElement('canvas');c.width=1280;c.height=640;const g=c.getContext('2d');for(let i=0;i<8;i++){const s=__game.view.portrait('boss:'+i,320);g.drawImage(s,(i%4)*320,(i>>2)*320,320,320)}return c.toDataURL('image/webp',.9)})()`);
fs.writeFileSync('local-assets/boss_faces.webp', Buffer.from(d.split(',')[1], 'base64')); console.log(fs.statSync('local-assets/boss_faces.webp').size, p.errors.length); await p.close(); process.exit(0);

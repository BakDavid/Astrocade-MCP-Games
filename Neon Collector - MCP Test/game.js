// Neon Collector: steer a square through a field of coins and pursuing hunters.
let dispose;
function run(mode) {
  dispose?.();
  const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
  const menu = document.querySelector('section'), button = document.querySelector('button');
  const cfg = window.gameConfig;
  const slider = (key,min,max) => ({key,type:'slider',min,max,step:5});
  window.lib.showGameParameters({name:'Neon Collector', params:{
    'Player speed':slider('speed',280,500), 'Hunter speed':slider('chase',55,155)
  }});
  const events = new AbortController();
  const on = (el,type,fn) => el.addEventListener(type,fn,{signal:events.signal});
  const keys = new Set(), cyan='#37fff6', gold='#ffcb39', red='#ff315c';
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  let frame, last=performance.now(), state=mode==='edit'?'edit':'ready';
  let player, coins, enemies, stick, score, elapsed, burst;
  function reset() {
    player={x:cfg.x,y:cfg.y};
    enemies=[{x:100,y:180},{x:620,y:1110}];
    coins=[{x:360,y:505},{x:126,y:700},{x:590,y:562},{x:192,y:1040},{x:537,y:234}];
    score=elapsed=0;
    stick=burst=null;
    keys.clear();
  }
  reset();
  menu.hidden=state==='edit';
  menu.querySelector('h1').innerHTML='<strong>NEON</strong>COLLECTOR';
  button.textContent='PLAY';
  menu.querySelector('p').textContent='DRAG TO MOVE · WASD / ARROWS';
  function start() {
    if(state!=='ready' && state!=='over') return;
    reset();
    state='playing';
    menu.hidden=true;
    last=performance.now();
  }
  function finish() {
    state='over';
    stick=null;
    menu.querySelector('h1').innerHTML='<strong>GAME</strong>OVER';
    menu.querySelector('p').textContent='SCORE  '+score;
    button.textContent='RESTART';
    menu.hidden=false;
  }
  on(button,'click',start);
  on(window,'keydown',e=>{
    if(state==='edit'||e.altKey||e.ctrlKey||e.metaKey) return;
    const k=e.key.toLowerCase();
    if(!['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s','enter',' '].includes(k)) return;
    e.preventDefault();
    if(!e.repeat && (state==='ready'||k==='enter'||k===' ')) start();
    keys.add(k);
  });
  on(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  on(window,'blur',()=>{keys.clear();stick=null;});
  function point(e) {
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*1280/r.height};
  }
  on(canvas,'pointerdown',e=>{
    if(stick || (state!=='playing' && state!=='edit')) return;
    const p=point(e);
    if(state==='edit' && dist(player,p)>56) return;
    canvas.setPointerCapture(e.pointerId);
    stick={...p,id:e.pointerId,dx:0,dy:0};
  });
  on(canvas,'pointermove',e=>{
    if(stick?.id!==e.pointerId) return;
    const p=point(e);
    if(state==='edit'){
      player.x=cfg.x=Math.round(clamp(p.x,70,650));
      player.y=cfg.y=Math.round(clamp(p.y,350,930));
    } else {
      stick.dx=p.x-stick.x; stick.dy=p.y-stick.y;
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) on(canvas,type,e=>{if(stick?.id===e.pointerId) stick=null;});
  function update(dt) {
    elapsed+=dt;
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    const dx=stick?stick.dx/75:held('d','arrowright')-held('a','arrowleft');
    const dy=stick?stick.dy/75:held('s','arrowdown')-held('w','arrowup');
    const step=cfg.speed*dt/Math.max(1,Math.hypot(dx,dy));
    player.x=clamp(player.x+dx*step,40,680);
    player.y=clamp(player.y+dy*step,132,1240);
    if(enemies.length<Math.min(8,2+Math.floor(elapsed/12))){
      enemies.push({x:player.x<360?670:50,y:player.y<680?1220:150});
    }
    const speed=Math.min(cfg.speed*.83,cfg.chase+elapsed*2.4);
    // Separate converging hunters so they remain distinct threats.
    for(let i=1;i<enemies.length;i++) for(let j=0;j<i;j++){
      const a=enemies[i], b=enemies[j], d=dist(a,b);
      if(d<48 && d>0){
        const push=(48-d)*.5/d, x=(a.x-b.x)*push, y=(a.y-b.y)*push;
        a.x+=x; a.y+=y; b.x-=x; b.y-=y;
      }
    }
    for(const enemy of enemies){
      const f=Math.min(1,speed*dt/Math.max(1,dist(enemy,player)));
      enemy.x+=(player.x-enemy.x)*f;
      enemy.y+=(player.y-enemy.y)*f;
      const x=Math.max(0,Math.abs(enemy.x-player.x)-20);
      const y=Math.max(0,Math.abs(enemy.y-player.y)-20);
      if(x*x+y*y<=22*22) return finish();
    }
    for(const coin of coins){
      if(dist(coin,player)>41) continue;
      score++;
      burst={...coin,time:elapsed};
      for(let n=0;n<40;n++){
        const p={x:60+Math.random()*600,y:160+Math.random()*1050};
        if(dist(p,player)>120 && coins.every(c=>dist(c,p)>80)){
          Object.assign(coin,p); break;
        }
      }
    }
  }
  // Draw the static grid once.
  const grid=document.createElement('canvas');
  grid.width=720; grid.height=1280;
  const g=grid.getContext('2d'), bg=g.createRadialGradient(360,650,0,360,650,740);
  bg.addColorStop(0,'#1b1647'); bg.addColorStop(1,'#06081c');
  g.fillStyle=bg;g.fillRect(0,0,720,1280);
  g.fillStyle='#322e6066';
  for(let i=0;i<1280;i+=60){g.fillRect(i,0,1,1280);g.fillRect(0,i,720,1);}
  g.strokeStyle='#6454b1';g.lineWidth=3;g.strokeRect(17,109,686,1154);
  function circle(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function glow(c){ctx.shadowColor=c;ctx.shadowBlur=22;}
  function draw(t){
    ctx.drawImage(grid,0,0);
    ctx.font='bold 34px monospace';ctx.fillStyle=gold;
    ctx.fillText('SCORE '+String(score).padStart(3,'0'),35,69);
    ctx.fillStyle='#aaa9ef';ctx.textAlign='right';
    ctx.fillText(state==='edit'?'DRAG SQUARE':'LEVEL '+(1+Math.floor(elapsed/12)),685,69);
    ctx.textAlign='left';
    for(const c of coins){
      glow(gold);circle(c.x,c.y,18+Math.sin(t*4+c.x),gold);ctx.shadowBlur=0;
      circle(c.x,c.y,13,'#b36a09');circle(c.x,c.y,10,gold);
      ctx.fillStyle='#fff7bd';ctx.fillRect(c.x-3,c.y-8,6,16);
    }
    for(const e of enemies){
      glow(red);circle(e.x,e.y,22,red);ctx.shadowBlur=0;circle(e.x,e.y,15,'#590d36');
      const a=Math.atan2(player.y-e.y,player.x-e.x);
      circle(e.x+6*Math.cos(a),e.y+6*Math.sin(a),7,'#ffb1b5');
    }
    glow(cyan);ctx.fillStyle=cyan;ctx.fillRect(player.x-20,player.y-20,40,40);
    ctx.shadowBlur=0;ctx.fillStyle='#047e9a';ctx.fillRect(player.x-13,player.y-13,26,26);
    ctx.fillStyle='#daffff';ctx.fillRect(player.x-8,player.y-8,16,16);
    if(burst && elapsed-burst.time<.35){
      ctx.fillStyle=gold;ctx.fillText('+1',burst.x-20,burst.y-120*(elapsed-burst.time));
    }
    if(stick && state==='playing'){
      const k=60/Math.max(75,Math.hypot(stick.dx,stick.dy));
      circle(stick.x,stick.y,72,'#58edff35');
      circle(stick.x+stick.dx*k,stick.y+stick.dy*k,30,'#c9ffffaa');
    }
  }
  function tick(now){
    const dt=clamp((now-last)/1000,0,.05);
    last=now;
    if(state==='playing') update(dt);
    draw(now/1000);
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  dispose=()=>{events.abort();cancelAnimationFrame(frame);};
}
window.run = run;

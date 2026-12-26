// Master Thief 3D — one-screen capers. Bank the bag at the green gate.
function run(mode){
const T=window.THREE, root=document.querySelector('main'), ui=document.querySelector('#ui'), joy=document.querySelector('#joy'), cfg=window.gameConfig
lib.showGameParameters({name:'Heist',params:{
 'Run speed':{key:'speed',type:'slider',min:3,max:7,step:.1},
 'Seconds to capture':{key:'exposure',type:'slider',min:.6,max:2,step:.05},
 'Guard speed':{key:'patrol',type:'slider',min:1,max:3,step:.05}}})
let scale
function resize(){scale=Math.min(innerWidth/720,innerHeight/1280);root.style.transform='translate(-50%,-50%) scale('+scale+')'}
resize();window.addEventListener('resize',resize)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true}),scene=new T.Scene(),camera=new T.OrthographicCamera(-6.9,6.9,12.2667,-12.2667,.1,100)
renderer.setSize(720,1280);root.prepend(renderer.domElement)
// The art and plans use the original 12 x 18 grid. Convert to world units
// once so travel distances grow while movement speed and sight range stay fixed.
const roomScale=14/12, exitZ=8.45*roomScale, startZ=7.25*roomScale
const limitX=5.43*roomScale, north=8.34*roomScale, south=8.52*roomScale
camera.zoom=1/roomScale;camera.updateProjectionMatrix()
const px=720/(camera.right-camera.left)*camera.zoom,pz=px*.8
camera.position.set(0,32,24);camera.lookAt(0,0,0)
scene.add(new T.HemisphereLight(0xfffaff,0x9693ff,1.76))
const sun=new T.DirectionalLight(0xfff3d9,2.18);sun.position.set(-5,10,4);scene.add(sun)
const cube=new T.BoxGeometry(),ball=new T.DodecahedronGeometry(.5),gem=new T.OctahedronGeometry(.5),tube=new T.CylinderGeometry(.5,.5,1,12), mats={}
function group(parent,x=0,y=0,z=0){let a=new T.Group();parent.add(a);a.position.set(x,y,z);return a}
function mesh(p,geo,c,x,y,z,w,h,d){
 let glow=c[0]==='!',key=c
 let mat=mats[key]??=new (glow?T.MeshBasicMaterial:T.MeshLambertMaterial)({color:glow?c.slice(1):c,...(glow?{}:{flatShading:true})})
 let a=new T.Mesh(geo,mat);p.add(a);a.userData.dynamic=true;a.layers.set(1);a.position.set(x,y,z);a.scale.set(w,h,d);return a
}
const box=(p,c,...v)=>mesh(p,cube,c,...v),orb=(p,c,...v)=>mesh(p,ball,c,...v),pi=Math.PI,rand=Math.random,dist=Math.hypot
// Combine opaque scenery into a single vertex-colored draw.
function batch(p){
 let vertices=[],normals=[],colors=[],v=new T.Vector3(),n=new T.Matrix3()
 p.updateMatrixWorld(true)
 p.traverse(a=>{
 if(!a.isMesh)return
 let g=a.geometry,m=a.matrixWorld,c=a.material.color;n.getNormalMatrix(m)
 for(let i=0;i<(g.index?.count||g.attributes.position.count);i++){
 let j=g.index?g.index.getX(i):i
 v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m);vertices.push(v.x,v.y,v.z)
 v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(n);normals.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b)
 }})
 p.clear();let g=new T.BufferGeometry()
 for(let [k,d] of Object.entries({position:vertices,normal:normals,color:colors}))g.setAttribute(k,new T.Float32BufferAttribute(d,3))
 p.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})))
}
const navy='#181c40',black='#11132b',gold='#ffb523',mint='#48ffd1',white='#fffbec',rose='#ff285e'
const sites=[
 ['Coral Villa','#ffd19b','#eeac80','#1ba6a2','#fa5061',[[ -2.9,4,3.8,.65],[2.9,3,3.8,.65],[0,.2,.7,3.4],[-3,-3,3,.7],[3,-4,3,.7],[0,-6,2.3,.7]]],
 ['Moon Gallery','#adc8f7','#9baee2','#6651ab','#ed4679',[[-3.3,4,.7,3],[2.4,4,3.6,.7],[-.7,1,3.4,.7],[3,-.4,.7,3],[-3.7,-2.5,.7,3],[0,-4,3.7,.7],[4,-6,2,.7]]],
 ['Royal Mint','#92dace','#7bc8c2','#31559c','#ed7542',[[0,5,3,.7],[-3.5,2,.7,3],[3.5,2,.7,3],[0,.2,2,.7],[-2.8,-3,3,.7],[2.8,-3,3,.7],[0,-5.7,.7,2.5]]]]
let world,decor,hero,loot,watch,blocks,lasers,particles,level=0,phase='loading',clock=0,bag=0,count=0,heat=0,cloak=0,cool=0,seen=false,muted=false
let stage=1,job=0,cards=0,vault=false,stake=0,streak=0,chain=0,notice='',noticeUntil=0,layoutId=0,lock,usedCloak=false
const ring=new T.TorusGeometry(.61,.052,6,24)
let save={bank:0,total:0,best:0,levels:[0,0,0]},keys={},stick=null,ax=0,az=0,audio
// Decode the small effects once. Start audio only on a user gesture.
const clips={},volumes={pocket:.39,vault_open:.46,gem_chime:.48,loot_pop:.43,vanish:.4,alarm:.34,heist_failed:.63,escape:.54,night_shift:.19}
let music,bus,track,active=false
if(mode==='play'){
 try{
 audio=new AudioContext()
 bus=audio.createGain();bus.connect(audio.destination)
 track=audio.createGain();track.connect(bus)
 for(let id of Object.keys(volumes)){
  const asset=lib.getAsset(id)
  if(!asset?.url)continue
  fetch(asset.url).then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).then(buffer=>{
   let start=0,peak=.04
   if(id!=='night_shift'){
    const a=buffer.getChannelData(0)
    while(start<a.length&&Math.abs(a[start])<.012)start++
    for(let i=0;i<a.length;i+=3)peak=Math.max(peak,Math.abs(a[i]))
    start=Math.max(0,start/buffer.sampleRate-.009)
   }
   clips[id]={buffer,start,level:volumes[id]*(id==='night_shift'?1:Math.min(3,.83/peak))}
   if(id==='night_shift')startMusic()
  }).catch(()=>lib.log('Audio unavailable '+id))
 }
 }catch{}
}
function mix(){
 if(!bus)return
 bus.gain.setTargetAtTime(muted||document.hidden?0:1,audio.currentTime,.025)
 track.gain.setTargetAtTime(phase==='play'?volumes.night_shift:.055,audio.currentTime,.12)
}
function startMusic(){
 if(!active||music||!clips.night_shift)return
 music=audio.createBufferSource();music.buffer=clips.night_shift.buffer;music.loop=true
 music.connect(track);mix();music.start()
}
function sound(){
 if(!audio||mode==='edit')return
 active=true
 if(audio.state==='suspended')audio.resume().catch(()=>{})
 startMusic()
}
function fx(id,rate=1){
 const clip=clips[id]
 if(muted||!clip||!active)return
 const source=audio.createBufferSource(),gain=audio.createGain(),now=audio.currentTime
 source.buffer=clip.buffer;source.playbackRate.value=rate
 const duration=Math.min((clip.buffer.duration-clip.start)/rate,({loot_pop:.48,alarm:.62,vanish:1.04})[id]||2)
 if(duration<=0)return
 gain.gain.value=clip.level;gain.gain.setValueAtTime(clip.level,now+duration*.72)
 gain.gain.linearRampToValueAtTime(0,now+duration)
 source.connect(gain).connect(bus);source.start(now,clip.start);source.stop(now+duration)
}
document.addEventListener('visibilitychange',mix)
root.addEventListener('pointerdown',sound,true)
window.addEventListener('keydown',sound)
// A baked floor keeps soft shadows, parquet, rugs and pools of light off the frame budget.
const surface=document.createElement('canvas')
surface.width=768;surface.height=1152
const floorTexture=new T.CanvasTexture(surface);floorTexture.colorSpace=T.SRGBColorSpace
const floorMesh=new T.Mesh(new T.PlaneGeometry(12,18),new T.MeshBasicMaterial({map:floorTexture}))
floorMesh.scale.set(roomScale,roomScale,1);floorMesh.rotation.x=-pi/2;scene.add(floorMesh)
function paintFloor(){
 const c=surface.getContext('2d')
 c.setTransform(64,0,0,64,384,576)
 function rect(color,x,z,w,d){c.fillStyle=color;c.fillRect(x-w/2,z-d/2,w,d)}
 function trim(color,x,z,w,d,t=.032){c.strokeStyle=color;c.lineWidth=t;c.strokeRect(x-w/2,z-d/2,w,d)}
 function pool(x,z,r,color){
 const g=c.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(9,8,36,0)');rect(g,x,z,2*r,2*r)}
 rect(['#754343','#383c6b','#284755'][level],0,0,12,18)
 if(!level){
 for(let j=0;j<36;j++)for(let i=-1;i<6;i++){
 let x=i*2.35-6+(j%3)*.775,z=j*.5-8.75
 rect(['#ca8564','#cc8869','#d89671','#d58e68','#de9b76'][Math.floor(rand()*5)],x,z,2.34,.491)
 rect('#ffd9ac66',x,z-.227,2.32,.022)
 for(let k=0;k<6;k++)rect('#76434321',x+rand()*1.45-.725,z+rand()*.39-.19,rand()*.78,.013)
 }}else{
 for(let i=0;i<8;i++)for(let j=0;j<12;j++){
 let x=i*1.5-5.25,z=j*1.5-8.25
 rect(level===1?((i+j)%2?'#868ec1':'#929dcc'):((i+j)%2?'#6caa9d':'#78b5aa'),x,z,1.485,1.485)
 trim('#ffffff35',x,z,1.44,1.44,.019)
 c.save();c.translate(x+.75,z+.75);c.rotate(pi/4);rect(level===1?'#e1ccfa':'#ffce87',0,0,.12,.12);c.restore()
 }}
 for(let [x,z,w,d] of [[0,6.99,4.96,2.44],[0,-7.15,7.3,3.55]]){
 let col=['#982941','#553897','#144f57'][level]
 rect('#27193899',x,z+.06,w+.11,d+.1);rect(col,x,z,w,d)
 trim('#ffca77',x,z,w-.19,d-.19,.06);trim('#ffe4ac99',x,z,w-.4,d-.4)
 for(let i=-1;i<=1;i++){c.save();c.translate(x+i*1.08,z);c.rotate(pi/4)
 trim('#ffd89542',0,0,1.06,1.06,.054);trim('#ffd89533',0,0,.74,.74,.036);c.restore()}
 for(let i of [-1,1])for(let j of [-1,1])rect('#ffd584',x+i*(w/2-.23),z+j*(d/2-.23),.23,.23)
 }
 trim('#ffdda458',0,0,10.96,16.9,.055);trim('#54315155',0,0,10.8,16.72)
 for(let [x,z,w,d] of [...blocks,[0,-9,12,.5],[6,0,.5,18],[-6,0,.5,18],[0,9,12,.25]]){
 c.save();c.shadowColor='#180f39ad';c.shadowBlur=26;c.shadowOffsetY=12
 rect('#241a3e',x,z,w,d);c.restore()
 rect('#20143942',x+.08,z+.13,w+.09,d+.12)
 }
 for(let x of [-4,0,4])pool(x,-8.6,3.5,'#ffec9bb0')
 for(let x of [-5.9,5.9])for(let z of [-5.8,0,5.8])pool(x,z,2.8,'#ffdb8799')
 pool(0,8.48,2,'#46ffe3a8')
 floorTexture.needsUpdate=true
}
// One instanced draw per primitive and lighting model for moving figures and prizes.
const streams=new Map(),ink=new T.Color(),spectral=new T.Color('#00e5ee')
function streamMesh(o,ghost=false){
 if(o===hero.body&&cloak)ghost=true
 if(!o.visible)return
 if(o.isMesh&&o.userData.dynamic){
 const key=o.geometry.id*2+Number(o.material.isMeshBasicMaterial||false)
 let s=streams.get(key)
 if(!s){
 const material=key%2?new T.MeshBasicMaterial():new T.MeshLambertMaterial({flatShading:true})
 s=new T.InstancedMesh(o.geometry,material,384);s.frustumCulled=false;s.count=0;s.instanceMatrix.setUsage(T.DynamicDrawUsage);streams.set(key,s);scene.add(s)}
 let i=s.count++
 s.setMatrixAt(i,o.matrixWorld);s.setColorAt(i,ghost?ink.copy(o.material.color).lerp(spectral,.42+.14*Math.sin(clock*10)):o.material.color)
 }
 for(let a of o.children)streamMesh(a,ghost)
}
function render(){
 for(let s of streams.values())s.count=0
 world.updateMatrixWorld(true)
 streamMesh(world)
 for(let s of streams.values()){s.visible=s.count>0;if(s.count){s.instanceMatrix.needsUpdate=true;s.instanceColor.needsUpdate=true}}
 renderer.render(scene,camera)
}
const soft=document.createElement('canvas');soft.width=soft.height=64
const brush=soft.getContext('2d'),fade=brush.createRadialGradient(32,32,1,32,32,31)
fade.addColorStop(0,'#1b1030bf');fade.addColorStop(.52,'#1b10308c');fade.addColorStop(1,'#1b103000')
brush.fillStyle=fade;brush.fillRect(0,0,64,64)
const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(soft),transparent:true,depthWrite:false}),plane=new T.PlaneGeometry(1,1)
function shadow(p,w=1){
 const s=new T.Mesh(plane,shade);p.add(s);s.rotation.x=-pi/2;s.position.set(.05,.024,.09);s.scale.set(w*1.62,w*1.23,1)
}
function person(x,z,guard){
 let p=group(world,x,0,z),b=group(p),suit=guard?'#315be0':'#303363',head=group(b,0,1.37,0)
 p.scale.setScalar(1.075);shadow(p,1.28);p.body=b;p.legs=[];p.arms=[];p.head=head
 for(let side of [-1,1]){
 let foot=group(b,side*.195,.46,0),arm=group(b,side*.414,.87,0)
 orb(foot,navy,0,-.17,0,.32,.5,.34);orb(foot,black,0,-.32,.08,.37,.31,.52)
 orb(arm,suit,0,-.135,0,.31,.51,.36);orb(arm,black,0,-.37,.13,.32,.32,.33)
 p.arms.push(arm);p.legs.push(foot)}
 orb(b,suit,0,.72,0,.93,.97,.79)
 mesh(b,tube,black,0,.56,0,.88,.14,.76);box(b,gold,0,.56,.4,.21,.15,.06)
 orb(head,guard?'#ffb580':navy,0,0,0,1.29,1.18,1.17)
 orb(head,black,0,.04,.39,1.21,.68,.61)
 for(let side of [-1,1])box(head,guard?'!#cdedff':'!#72fff1',side*.215,.087,.672,.2,.207,.064).rotation.z=side*.19
 if(guard){
 mesh(head,tube,suit,0,.51,0,1.22,.36,1.15);box(head,navy,0,.37,.46,1.11,.1,.56)
 box(head,gold,0,.55,.55,.23,.26,.08)
 mesh(head,gem,gold,0,.71,0,.36,.065,.41)
 box(b,gold,.19,.85,.37,.16,.17,.1)
 p.wallet=group(b,0,.74,-.45)
 box(p.wallet,'#7e4126',0,0,0,.53,.52,.25);mesh(p.wallet,tube,'!#ffdf40',0,.46,-.24,.39,.17,.39)
 box(p.wallet,'#ffe465',0,.23,0,.47,.12,.26)
 }else{
 let silk=['#ff2954','#08e6ef','#ffbb1a','#ef68ff'][Math.min(3,Math.floor(starsTotal()/6))]
 mesh(b,tube,silk,0,1,0,1.02,.22,.93)
 p.scarf=group(b,-.32,.99,-.29)
 box(p.scarf,silk,0,0,-.48,.28,.134,.98)
 box(p.scarf,silk,-.17,0,-.62,.17,.14,.63).rotation.y=.5
 p.pack=orb(b,'#c67a38',0,.81,-.47,.81,.82,.72)
 mesh(head,tube,black,0,.38,0,1.22,.19,1.16)
 orb(head,'#39386a',0,.53,0,1.17,.54,1.09)
 box(head,silk,0,.655,-.07,.15,.12,.91)
 p.halo=mesh(p,ring,'!#78fff4',0,.082,0,1.12,1.12,1);p.halo.rotation.x=pi/2
 }
 return p
}
function medals(mask,labels=false){
 return '<div class="medals">'+['Diamond','Unseen','All loot'].map((name,i)=>'<div class="'+((mask&(1<<i))?'won':'')+'" style="animation-delay:'+i*.11+'s">★'+(labels?'<small>'+name+'</small>':'')+'</div>').join('')+'</div>'
}
function starsTotal(){return Object.values(save.medals||{}).reduce((sum,m)=>sum+(m&1)+((m>>1)&1)+((m>>2)&1),0)}
function walk(p,t,moving){
 const pace=moving?Math.sin(t):0
 p.body.position.y=moving?Math.abs(pace)*.115:.032*Math.sin(clock*4.5)
 p.head.rotation.x=-.26+.066*Math.sin(t*2)
 p.head.rotation.z=pace*.06
 p.body.rotation.x=moving?.105:0
 p.legs.forEach((leg,i)=>{leg.rotation.x=(i?1:-1)*pace*.79;p.arms[i].rotation.x=-leg.rotation.x*.95-.17})
 if(p.scarf){p.scarf.rotation.x=(moving?.17:-.5)+.11*Math.sin(clock*12);p.scarf.rotation.y=.53+.19*Math.sin(clock*8)}
}
const pinkEdge=new T.LineBasicMaterial({color:0xff4987}),redEdge=new T.LineBasicMaterial({color:0xff8745})
function sensor(x,z,x2,z2,angle){
 x*=roomScale;z*=roomScale;x2*=roomScale;z2*=roomScale
 let cam=angle!=null,p=cam?group(world,x,0,z):person(x,z,true)
 if(cam){p.body=group(p);box(p.body,navy,0,.7,0,.26,1.4,.26);box(p.body,white,0,1.48,0,.65,.59,.9);box(p.body,'!#ff1946',0,1.48,.47,.47,.36,.12)}
 let g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(34*3),3);g.setAttribute('position',a)
 let idx=[];for(let i=1;i<=32;i++)idx.push(0,i,i+1);g.setIndex(idx)
 let fan=new T.Mesh(g,new T.MeshBasicMaterial({color:cam?0xff166a:0xff421a,transparent:true,opacity:.43,side:T.DoubleSide,depthWrite:false}))
 fan.frustumCulled=false;world.add(fan)
 let edges=new T.BufferGeometry();edges.setAttribute('position',a);edges.setIndex([...Array.from({length:34},(_,i)=>i),0]);let line=new T.Line(edges,cam?pinkEdge:redEdge);line.frustumCulled=false;fan.add(line)
 const signal=group(p,0,cam?2.45:2.99,0)
 signal.visible=false
 box(signal,'!#ffef9f',0,.35,0,.16,.68,.16);orb(signal,'!#fffce7',0,-.12,0,.23,.23,.23)
 watch.push({p,x,z,x2,z2,cam,angle,a,fan,signal,t:rand()*6,r:cam?5.5:4.55+level*.35})
}
function blocked(x,z,r=.38){return blocks.some(([a,b,w,d])=>Math.abs(x-a)<w/2+r&&Math.abs(z-b)<d/2+r)}
// Each plan pairs cover with clear patrol lanes and laser crossings.
const plans=[
 null,null,null,
 {walls:[[-3.4,4,3.2,.72],[3.4,4,3.2,.72],[0,2,.75,3],[-2.8,-.4,2.4,.74],[2.8,-.4,2.4,.74],[0,-3.3,4.4,.76],[-3.35,-5.7,2.5,.74],[3.35,-5.7,2.5,.74]],guards:[[-5,1.9,-1],[1,1.9,5],[-5,-1.84,5],[-4.7,-4.55,4.7]],beams:[[0,-.45,3.2]]},
 {walls:[[-2.9,3.75,.8,3.2],[2.9,3.75,.8,3.2],[0,1.55,2.1,.8],[-3.5,-1.3,2.5,.8],[3.5,-1.3,2.5,.8],[-1.4,-3.75,.8,3.4],[1.4,-3.75,.8,3.4]],guards:[[-2,3.2,2],[-5,.14,5],[-5,-3.8,-2.25],[2.25,-3.8,5]],beams:[[0,-3.95,2.05],[0,-6,9]]},
 {walls:[[0,4.7,3.9,.8],[-3.6,2.15,2.5,.72],[2,2.15,3,.72],[0,-.66,4.5,.78],[-3,-3.15,3,.78],[3,-3.15,3,.78],[0,-5.65,3,.74]],guards:[[-5,3.39,5],[-4,.76,4],[-5,-2,5],[-4.7,-4.47,4.7]],beams:[[-.9,2.15,2.92],[0,-3.16,3]]},
 {walls:[[-2.4,4,3.3,.77],[3.2,4,2.1,.77],[-3.4,.9,2.8,.74],[2.4,.9,3.5,.74],[0,-1.84,.85,3.28],[-3.3,-4.15,3.4,.8],[3.3,-4.15,3.4,.8],[0,-6,2.1,.72]],guards:[[-5,2.5,5],[-5,-1.48,-1],[1,-1.48,5],[-4.8,-5.14,4.8]],beams:[[.7,4,2.93],[0,-4.15,3.25]]},
 {walls:[[-3.3,4.2,2.8,.7],[3.3,4.2,2.8,.7],[0,2.1,2.3,.76],[-3.1,-.8,.88,3.8],[3.1,-.8,.88,3.8],[0,-2.6,2.1,.75],[-2.9,-5.4,3.35,.8],[2.9,-5.4,3.35,.8]],guards:[[-5,3.17,5],[-2.2,-.3,2.2],[-5,-3.96,5],[-5,-6.61,5]],beams:[[0,4.2,3.8],[0,-5.4,2.5]]},
 {walls:[[0,4.82,3.25,.78],[-3.41,2.3,2.74,.78],[3.41,2.3,2.74,.78],[0,.05,.82,2.88],[-3.4,-1.58,2.5,.78],[3.4,-1.58,2.5,.78],[-1.66,-4.64,.8,3.2],[1.66,-4.64,.8,3.2]],guards:[[-5,3.58,5],[-5,.3,-1],[1,.3,5],[-5,-2.63,5],[-4.9,-4.37,-2.5],[2.5,-4.37,4.9]],beams:[[0,2.3,4.11],[0,-4.88,2.57]]}
]
function build(){
 if(world){scene.remove(world);decor.children[0].geometry.dispose();decor.children[0].material.dispose();for(let s of watch){s.fan.children[0].geometry.dispose();s.fan.geometry.dispose();s.fan.material.dispose()}}
 world=group(scene);decor=group(world);loot=[];watch=[];particles=[];lasers=[]
 bag=count=heat=clock=cloak=cool=0;seen=false
 let [,floor,tile,wall,rug]=sites[level]
 layoutId=(stage-1)%9
 const plan=plans[layoutId]
 const flip=stage>1&&rand()<.5?-1:1
 blocks=(plan?.walls||sites[layoutId][5]).map(([x,z,w,d])=>[x*flip,z,w,d])
 for(let b of blocks){
 if(stage>1&&b[2]>2)b[2]-=rand()*.83
 // Keep furniture a little narrower than the expanded aisles.
 b[2]*=.94;b[3]*=.94
 }
 marker=mesh(world,ring,'!#fffdeb',0,.12,0,.68,.68,.68);marker.rotation.x=pi/2;marker.visible=false
 stepsPath=Array.from({length:18},()=>{const p=mesh(world,tube,'!#ffffed',0,.098,0,.127,.023,.127);p.visible=false;return p})
 wisps=Array.from({length:10},()=>{let p=mesh(world,gem,'!#63fffb',0,.24,0,.14,.15,.14);p.visible=false;return p});lastWisp=0
 const B=(...a)=>box(decor,...a)
 // Rooftops and lit windows below the cutaway.
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
 let x=i*2.35,z=j*3-5,h=-3-rand()*5
 B('#202953',x,h-5,z,2.1,10,2.7);B('#354578',x,h,z,2.15,.14,2.75)
 for(let k=0;k<4;k++)for(let l=-1;l<=1;l++)if(rand()<.4)B(rand()<.5?'#ffbf6a':'#55bade',x+l*.55,h-.5-k*.84,z+1.36,.27,.39,.04)}
 B(navy,0,-.76,0,12.6,1.35,18.55);B(wall,0,-.22,0,12.5,.32,18.46)
 paintFloor()
 const trim=['#19556a','#494074','#144358'][level],brass='#e79e43',cap=['#46b8ae','#bba6ed','#55b2a1'][level]
 function barrier(x,z,w,d,h){
 B(trim,x,h*.5,z,w,h,d);B(cap,x,h,z,w+.055,.125,d+.055)
 B(brass,x,h-.14,z,w+.03,.045,d+.03);B(navy,x,.084,z,w+.04,.16,d+.04)}
 barrier(0,-9,12.44,.32,1.94)
 for(let sign of [-1,1]){
 barrier(6*sign,0,.32,18,.68);barrier(sign*3.67,9,4.7,.32,.49)
 for(let z of [-8.65,-5.7,0,5.7,8.65]){
 B(trim,sign*5.96,.5,z,.54,1,.6)
 B(brass,sign*5.96,1.03,z,.53,.085,.57)
 B('#fff1b1',sign*5.96,1.12,z,.36,.15,.41)}
 for(let x of [1.73,4.36]){
 let u=x*sign
 B(brass,u,1.06,-8.81,2.1,1.44,.13);B(navy,u,1.06,-8.72,1.96,1.28,.09)
 if(level===1){
 B(x>2?'#ea537e':'#634ddd',u,1.08,-8.64,1.74,1.08,.055)
 orb(decor,'#ffd265',u-.3,1.23,-8.6,.57,.58,.06)
 B('#46e9dc',u+.25,.92,-8.56,.75,.55,.055).rotation.z=.58
 }else{
 B('#283e80',u,1.07,-8.65,1.77,1.14,.055)
 for(let j=0;j<4;j++){
 let a=u-.62+j*.4,h=.26+rand()*.54
 B('#14284b',a,.48+h/2,-8.6,.36,h,.04)
 B('#ffd570',a,.32+h,-8.555,.13,.12,.04)}
 B(brass,u,1.07,-8.52,.083,1.25,.06);B(brass,u,1.19,-8.52,1.95,.065,.06)}
 B('#fff0ad',u,1.85,-8.62,.92,.11,.32)}
 B(mint,sign*1.28,.39,8.94,.18,.84,.42)
 for(let z of [-7.95,7.88]){
 let x=sign*5.22;mesh(decor,tube,'#c24a52',x,.26,z,.74,.52,.74);mesh(decor,tube,brass,x,.48,z,.81,.11,.81)
 for(let i=0;i<6;i++){
 let a=i*pi/3,leaf=orb(decor,['#0f895f','#35c583','#77dd6d'][i%3],x+.26*Math.cos(a),.89,z+.26*Math.sin(a),.38,1.12,.41)
 leaf.rotation.z=-Math.cos(a)*.74;leaf.rotation.x=Math.sin(a)*.74}
 orb(decor,'#5de37f',x,1.22,z,.42,1.32,.42)}}
 let no=0
 for(let [x,z,w,d] of blocks){
 const long=Math.max(w,d),wide=Math.min(w,d),c=group(decor,x,0,z)
 if(w<d)c.rotation.y=pi/2
 const slab=(color,y,len,ht,dep,zz=0)=>box(c,color,0,y,zz,len,ht,dep)
 slab(navy,.13,long,.26,wide)
 slab(brass,.265,long,.065,wide)
 if(!level){
 let cloth=no++%2?'#118589':'#115575'
 slab(cloth,.52,long,.56,wide)
 slab(cloth,.91,long,.62,.19,-wide*.4)
 const n=Math.max(2,Math.round(long/.86))
 for(let i=0;i<n;i++){
 let u=(i+.5)*long/n-long*.5
 box(c,'#35b1af',u,.8,.075,long/n-.05,.17,wide*.69)
 box(c,'#22848d',u,1.11,-.19,long/n-.035,.27,.25)
 }
 for(let i of [-1,1]){
 box(c,cloth,i*(long*.5-.105),.93,0,.22,.46,wide+.02)
 box(c,'#ffc252',i*(long*.5-.37),1.01,.04,.32,.32,.29).rotation.z=i*.32}
 }else if(level===1){
 slab('#e7ccee',.58,long,.61,wide);slab('#6743a1',.88,long,.08,wide+.08)
 slab('#ffeed8',.97,long,.12,wide+.14)
 for(let i of [-1,1]){box(c,brass,i*(long/2-.16),.6,0,.093,.65,wide+.04)
 mesh(c,tube,'#3f356a',i*long*.28,1.08,0,.46,.12,.46)
 orb(c,i===1?'#ef5a8b':'#44cabf',i*long*.28,1.32,0,.49,.5,.49)}
 }else{
 slab('#34637a',.6,long,.7,wide);slab(brass,.98,long,.12,wide+.04);slab('#235571',1.08,long,.12,wide)
 let n=Math.max(1,Math.floor(long/.88))
 for(let i=0;i<n;i++){
 let u=(i+.5)*long/n-long*.5
 box(c,navy,u,.62,wide*.5,long/n-.09,.52,.05)
 box(c,'#77c6bb',u,.62,wide*.5+.03,.2,.17,.04)
 box(c,'#4e8f91',u,1.15,0,long/n-.08,.05,wide-.13)}
 }
 }
 B('#16bd90',0,.026,8.45,2.38,.03,1.21)
 for(let i of [-1,1])B(white,i*.25,.052,8.5,.71,.025,.18).rotation.y=i*.55
 B('#19daab',0,-.23,9.3,2.57,.28,.14)
 batch(decor)
 decor.scale.set(roomScale,1,roomScale)
 blocks=blocks.map(b=>b.map(v=>v*roomScale))
 hero=person(0,startZ,false);hero.body.rotation.y=.35;hero.aura=mesh(hero,ring,"!#73faff",0,.12,0,1.64,1.64,1);hero.aura.rotation.x=pi/2;hero.aura.visible=false
 function guard(a,z,b){sensor(flip===1?a:-b,z,flip===1?b:-a,z)}
 function cam(x,angle){sensor(x*flip,-7.8,0,0,angle*flip)}
 if(!layoutId){guard(-4.8,1.94,-1);guard(-4.8,-1.69,4.8);cam(5.42,-.84);if(stage>3)guard(-4.9,-4.42,4.9)}
 if(layoutId===1){guard(-2.44,2.56,5);guard(-2.8,-1.89,2);guard(-4.8,-5.22,4.8);cam(-5.4,.74)}
 if(layoutId===2){guard(-5,4.28,-2);guard(2,4.28,5);guard(-5,-1.65,5);guard(-4.8,-4.37,4.8);cam(5.4,-.8)}
 if(plan){for(let [x,z,b] of plan.guards)guard(x,z,b);cam(5.4,-.79)}
 if(stage>=5)cam(layoutId===1?5.4:-5.4,layoutId===1?-.82:.82)
 function laser(x,z,w){
 x*=roomScale;z*=roomScale;w*=roomScale
 let beam=box(world,'!#ff1649',x,.36,z,w,.09,.09)
 for(let i of [-1,1])box(world,navy,x+i*w/2,.27,z,.24,.55,.41)
 const light=box(world,'!#ffdc62',x,.36,z,w,.032,.13);lasers.push({x,z,w,beam,light})}
 if(plan){for(let [x,z,w] of plan.beams)laser(x*flip,z,w)}
 else{
 laser(layoutId===1?2.8*flip:0,layoutId===1?-3:layoutId===2?-3.93:-5.05,layoutId===1?5.7:layoutId===2?10.9:4.7)
 if(layoutId===2)laser(0,2.1,6.3)}
 function prize(x,z,type){
 let p=group(world,x,0,z),obj=group(p)
 p.scale.setScalar(1.08);shadow(p,.95)
 if(!type){for(let i=0;i<3;i++){box(obj,'#18aa65',0,i*.13,0,.86,.12,.55);box(obj,'#fff593',0,i*.13+.01,0,.2,.13,.56)}}
 if(type===1)for(let i=-1;i<=1;i++)box(obj,'#ffb20d',i*.26,i===0?.27:0,0,.48,.28,.7)
 if(type===2){
 mesh(obj,gem,'#00ccff',0,.28,0,1.6,1.5,1.5)
 mesh(obj,tube,'#82faff',0,.49,0,1.19,.24,1.14)
 mesh(obj,gem,'!#f3ffff',0,.65,0,.89,.26,.89)
 mesh(p,tube,navy,0,.1,0,1.55,.18,1.55);mesh(p,tube,gold,0,.21,0,1.48,.08,1.48)
 }
 if(type===3){
 box(obj,'#512397',0,.08,0,1.19,.15,.86);box(obj,'!#fc60ff',0,.17,0,1.07,.05,.74)
 box(obj,navy,0,.21,-.13,1.05,.05,.16);box(obj,white,-.25,.21,.15,.25,.06,.2)}
 let star=group(p,.36,1.32,0);for(let i=0;i<2;i++)box(star,'!#fffde1',0,0,0,i?.38:.085,i?.085:.48,.08)
 loot.push({p,obj,star,x,z,type,value:Math.round([40,85,225,60][type]*(1+.17*(stage-1))*(1+.25*Math.min(5,streak)))})}
 prize((stage===1||rand()>.5?2.2:-2.2)*roomScale,6.55*roomScale,0);prize((rand()-.5)*5*roomScale,-7.65*roomScale,2)
 lock=group(loot[1].p);lock.visible=job>0
 if(job){
 for(let side of [-1,1]){
 box(lock,navy,side*.88,.87,0,.135,1.52,.23)
 box(lock,'!#fd61e8',side*.88,.87,.13,.057,1.38,.05)
 box(lock,navy,side*.88,.22,0,.34,.3,.44)
 box(lock,'!#ff89ed',side*.88,1.62,0,.22,.11,.31)}
 for(let y of [.41,1.51])box(lock,'!#ff56da',0,y,0,1.7,.045,.045)
 }
 if(job){
 let side=rand()<.5?-1:1
 prize(4.86*side*roomScale,(job===1?.4:1.04)*roomScale,3)
 if(job===2)prize(-4.9*side*roomScale,-4.6*roomScale,3)}
 for(let i=0;i<6+level;i++)for(let j=0;j<150;j++){
 let x=(rand()-.5)*10.05*roomScale,z=(5.45-rand()*12.4)*roomScale
 if(blocked(x,z,.83)||loot.some(l=>dist(x-l.x,z-l.z)<2.16)||lasers.some(l=>Math.abs(z-l.z)<.65)||watch.some(s=>s.cam&&dist(x-s.x,z-s.z)<1.6))continue
 prize(x,z,z<0||rand()<.3?1:0);break}
}
function ray(x,z,u,v,max){
 let end=Math.min(max,(Math.sign(u)*5.85*roomScale-x)/(u||1e-8),(Math.sign(v)*8.85*roomScale-z)/(v||1e-8))
 if(!u||!v)end=Math.min(max,u?(Math.sign(u)*5.85*roomScale-x)/u:99,v?(Math.sign(v)*8.85*roomScale-z)/v:99)
 for(let [a,b,w,d] of blocks){
 let dx=u||1e-8,dz=v||1e-8,l=(a-w/2-x)/dx,h=(a+w/2-x)/dx,t=(b-d/2-z)/dz,k=(b+d/2-z)/dz
 let near=Math.max(Math.min(l,h),Math.min(t,k))
 if(near>=0&&near<=Math.min(Math.max(l,h),Math.max(t,k)))end=Math.min(near,end)}
 return end
}
function patrol(dt){
 let risk=0,h=hero.position
 for(let s of watch){
 let {p,cam,a,r,fan}=s,angle
 if(!cam)p.wallet.position.y=.79+.095*Math.sin(clock*5+s.x)
 s.signal.visible=false
 if(!(s.stun>0))s.t+=dt*(s.lockTime>0?.16:1)*(1+count*.022+Math.min(stage-1,12)*.032+(vault?.26:0))
 if(s.stun>0){
 s.stun-=dt;fan.visible=false;s.sparks.rotation.y=clock*6;p.body.rotation.y+=dt*3;p.head.rotation.z=Math.sin(clock*10)*.24
 p.body.position.y=-.15;continue}
 fan.visible=true
 if(!cam&&s.sparks)s.sparks.visible=false
 if(cam&&job&&cards===job){fan.visible=false;p.body.rotation.x=.45;continue}
 if(cam)angle=s.angle+Math.sin(s.t*1.12)*.77
 else{
 let len=s.x2-s.x,q=s.t*cfg.patrol%(2*len+2),back=q>len
 p.position.x=s.x+(back?Math.max(0,len-Math.max(0,q-len-1)):q)
 angle=back?-pi/2:pi/2
 // The nearest lanes sweep north at both ends, away from the entry rug.
 const turn=s.z>2*roomScale?1:-1
 if(q>len&&q<len+1)angle=pi/2+turn*pi*(q-len)
 if(q>2*len+1)angle=-pi/2-turn*pi*(q-2*len-1)
 walk(p,s.t*9,true)}
 let {x,z}=p.position
 if(!cam&&s.lockTime>0){
 s.lockTime-=dt
 const target=Math.atan2(s.focusX-x,s.focusZ-z)
 angle+=Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*Math.min(1,s.lockTime*3)
 }
 p.body.rotation.y=angle
 let spread=cam?.49:.57
 a.setXYZ(0,x,.07,z)
 for(let i=0;i<=32;i++){
 let ang=angle+spread*(i/16-1),u=Math.sin(ang),v=Math.cos(ang),d=ray(x,z,u,v,r)
 a.setXYZ(i+1,x+u*d,.07,z+v*d)}
 a.needsUpdate=true
 let dx=h.x-x,dz=h.z-z,d=dist(dx,dz)||.001
 let dir=(dx*Math.sin(angle)+dz*Math.cos(angle))/d
 if(!cam&&phase==='play'&&p.wallet.visible&&dir<-.48&&d<1.17&&ray(x,z,dx/d,dz/d,d+.1)>d){
 p.wallet.visible=false;s.stun=2.65
 s.sparks=group(p,0,2.4,0)
 for(let i=0;i<3;i++)mesh(s.sparks,gem,'!#ffdf40',Math.cos(i*2*pi/3)*.52,.1,Math.sin(i*2*pi/3)*.52,.27,.39,.27)
 s.lockTime=0;fan.visible=false
 let value=Math.round(75*(1+stage*.13));bag+=value;cool=Math.max(0,cool-2.5)
 reward(x,z,value,'pocket');updateBag();continue
 }
 
 let hit=!cloak&&((!cam&&d<.8)||(dx*Math.sin(angle)+dz*Math.cos(angle)>d*Math.cos(spread)&&d<ray(x,z,dx/d,dz/d,r)))
 if(hit&&!cam){s.lockTime=1.05;s.focusX=h.x;s.focusZ=h.z}
 s.signal.visible=hit
 if(hit)s.signal.position.y=(cam?2.22:2.74)+.12*Math.sin(clock*17)
 fan.material.opacity=hit?.74:cloak?.21:level===2?.52:.43
 fan.material.color.set(hit?0xff1525:cam?0xff166a:0xff421a)
 if(hit)risk=Math.max(risk,d<.8?2:1)}
 for(let [i,l] of lasers.entries()){
 let q=(clock+i*2)%4.4,on=q<2.52;l.beam.visible=on||q>3.75&&Math.sin(clock*31)>0
 l.light.visible=on;l.beam.material=on?mats['!#ff1649']:mats['!#ffdc62']
 l.beam.scale.y=on?.17:.035
 let tripped=on&&!cloak&&Math.abs(h.x-l.x)<l.w/2+.24&&Math.abs(h.z-l.z)<.24
 if(tripped){if(!l.hit){heat+=.52;fx("alarm")}risk=2.7}l.hit=tripped}
 return risk
}
const el=id=>document.getElementById(id),cash=n=>'$'+n.toLocaleString('en-US')
function btn(id,label,cls=''){return '<button id="'+id+'" class="'+cls+'">'+label+'</button>'}
function bind(id,fn){el(id).onclick=()=>{fn()}}
let touchMode=!!lib.shouldUseTouchControls?.()||navigator.maxTouchPoints>0
function centerStick(){
 joy.firstChild.style.transform='none'
 joy.style.cssText=touchMode&&phase==='play'?'display:block;left:122px;top:1160px':'display:none'
}
function resetInput(){path=[];vx=vz=0;keys={};stick=null;ax=az=0;centerStick()}
function modal(kind){
 resetInput();mix()
 let veil=el('veil')
 if(!veil){
 ui.innerHTML='<div id="veil"><div class="'+kind+'"></div></div>'
 veil=el('veil')
 }else{
 veil.firstChild.style.animation='none'
 veil.firstChild.className=kind
 }
 veil.onclick=null
 return veil.firstChild
}
function dialog(title,content){
 modal('panel').innerHTML='<h2>'+title+'</h2>'+content
}
let writes=Promise.resolve()
function persist(){let data=JSON.parse(JSON.stringify(save));writes=writes.then(()=>lib.saveUserGameState(data)).catch(()=>lib.log('Save unavailable'))}
function setup(){
 level=Math.floor((stage-1)/3)%3
 job=(stage-1)%3
 unlockedAt=-9;denied=false;grace=2.4;usedCloak=false;vault=false;cards=0;chain=0;lastGrab=-99;noticeUntil=0
 build()
}
let unlockedAt=-9,denied=false
function caseBadge(){
 if(!job)return
 const caseUI=el('caseUI')
 if(!caseUI)return
 caseUI.hidden=vault||cards===job&&clock-unlockedAt>=.86
 caseUI.style.left=(360+loot[1].x*px)+'px'
 caseUI.classList.toggle('free',cards===job)
 caseUI.setAttribute('aria-label',cards+' of '+job+' keycards')
 for(let i=0;i<job;i++)caseUI.children[i+1].classList.toggle('filled',i<cards)
}
function hud(){
 centerStick()
 mix()
 ui.innerHTML='<div class="top row"><button id="floor" aria-label="Choose floor"></button><div class="haul"><svg viewBox="0 0 42 46"><path fill="#ffb01c" d="M11 3h20l-5 10c17 12 19 30-5 30S-1 25 16 13Z"/><path d="M12 13h18" stroke="#fff4ae" stroke-width="4"/><path d="M21 19l7 8-7 9-7-9z" fill="#fff394"/></svg><b id="money"></b></div><button id="pause" aria-label="Pause"><svg width="30" height="32" viewBox="0 0 30 32"><rect x="3" width="8" height="32" rx="3" fill="white"/><rect x="19" width="8" height="32" rx="3" fill="white"/></svg></button><div id="bar"></div></div><div id="warn"></div><div id="toast"></div><div id="guide" hidden>▼</div><div id="hand" hidden><svg width="86" height="96" viewBox="0 0 86 96"><path d="M25 74 L7 51 Q1 39 13 39 L25 47 V12 C25 1 40 1 40 12 V32 C40 23 54 23 54 33 C54 26 67 28 67 37 C71 32 81 36 81 45 L80 60 Q79 72 69 81 V90 H32 V82Z" fill="white" stroke="#181331" stroke-width="5" stroke-linejoin="round"/></svg></div><div id="exit" style="top:972px">EXIT</div><div class="bottom row"><div id="combo"></div><button id="cloak" aria-label="Cloak" title="Cloak"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="#241654" stroke-width="5"/><circle id="charge" cx="50" cy="50" r="46" fill="none" stroke="#d6baff" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 50 50)"/><g id="hood"><path d="M49 16C23 26 30 48 16 70l21-4 12 14 13-14 21 4C68 49 75 28 49 16Z" fill="#faf7ff"/><path d="M49 32Q28 44 31 58l18 13 18-13Q70 44 49 32" fill="#271557"/><path d="M35 48l11 4q-5 9-11-4M63 48l-11 4q5 9 11-4" fill="#7fffea"/><path d="M73 19l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff"/></g></svg></button></div>'
 if(job){
 ui.insertAdjacentHTML('beforeend','<div id="caseUI" role="img"><svg viewBox="0 0 36 42" width="32" height="39"><path d="M8 19V13a10 10 0 0 1 20 0v6" stroke="currentColor" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="2" y="16" width="32" height="24" rx="6" fill="currentColor"/><circle cx="18" cy="26" r="4" fill="#12132b"/><path stroke="#12132b" stroke-width="4" d="M18 26v8"/></svg>'+'<span class="slot"></span>'.repeat(job)+'</div>')
 caseBadge()
 }
 bind('floor',()=>levels())
 bind('pause',pause);el('cloak').onpointerdown=e=>{e.preventDefault();activate()};el('cloak').onclick=e=>{if(e.detail===0)activate()}
 updateBag();updateHud()}
function updateBag(){
 el('money').textContent=cash(stake+bag)
 el('floor').innerHTML='<svg width="34" height="34" viewBox="0 0 34 34" fill="#68ffde"><rect width="14" height="14" rx="4"/><rect y="20" width="14" height="14" rx="4"/><rect x="20" width="14" height="14" rx="4"/><rect x="20" y="20" width="14" height="14" rx="4"/></svg> '+stage
 el('exit').textContent=bag?'BANK ↓':'EXIT';el('exit').className=vault?'open':''
}
function notify(text){notice=text;noticeUntil=clock+1.15}
function coach(){
 let guide=el('guide'),button=el('cloak'),first=stage===1&&!save.taught
 let pulse=first&&((count&&!usedCloak)||heat>.45||vault)&&!cool
 let target=vault?{x:0,z:exitZ}:first&&!count?loot[0]:cards<job?loot.find(l=>l.type===3&&l.p.visible):loot[1]
 guide.hidden=!!pulse||job>0&&cards===job&&!vault&&clock-unlockedAt<.9
 let x=clamp(360+target.x*px,42,678),y=vault?894:503+target.z*pz
 if(guide.dataset.pos!==x+','+y){
 guide.dataset.pos=x+','+y;guide.style.left=x+'px';guide.style.top=y+'px'}
 if(button.classList.contains('pulse')!==!!pulse)button.classList.toggle('pulse',!!pulse)
 let hand=el('hand')
 hand.hidden=!first||!!stick||path.length>0||(!pulse&&cloak===0&&count>0&&!vault&&usedCloak)
 if(!hand.hidden){
 let loc=pulse?'cloak':guide.dataset.pos
 if(hand.dataset.pos!==loc){
 hand.dataset.pos=loc;hand.style.left=(pulse?578:x+(x>570?-40:0))+'px';hand.style.top=(pulse?1165:y+107)+'px'}}
}
function updateHud(){
 if(job&&cards===job){
 const age=clock-unlockedAt
 lock.scale.y=Math.max(.001,1-age*3.5)
 lock.visible=age<.28
 if(!el('caseUI').hidden&&(age>.86||vault))el('caseUI').hidden=true
 }
 el('bar').style.transform='scaleX('+heat+')'
 const w=el('warn')
 w.hidden=heat<.04
 if(!w.hidden)w.style.transform='translate('+(360+hero.position.x*px-43)+'px,'+(538+hero.position.z*pz)+'px) scaleX('+Math.min(1,heat)+')'
 let msg=heat>.06||job&&!el('caseUI').hidden?'':clock<noticeUntil?notice:''
 if(el('toast').textContent!==msg)el('toast').textContent=msg
 let state=cloak?'active':cool?'charging':'ready',ability=el('cloak')
 if(ability.dataset.state!==state)ability.dataset.state=state
 let offset=cloak?100*(1-cloak/cloakTime):cool*12.5
 if(lastOffset!==offset||!el('charge').hasAttribute('stroke-dashoffset'))el('charge').setAttribute('stroke-dashoffset',offset)
 lastOffset=offset
 let combo=clock-lastGrab<2.8&&chain>1?'+'+(chain-1)*15+'%':''
 if(el('combo').textContent!==combo){el('combo').textContent=combo}
 coach()
}
let cloakTime=1,lastOffset=-1
function activate(){if(phase==='play'&&!cool){cloak=stage===1&&!save.taught&&(!usedCloak||vault)?5.8:1.65+save.levels[2]*.32;cloakTime=cloak;usedCloak=true;cool=8;fx('vanish')}}
function resume(){phase='play';hud()}
// Three illustrated stops on the heist map.
function landmark(i){
 const windows='<path fill="#ffe799" d="M37 78h17v18H37zM106 78h17v18h-17zM37 113h17v18H37zM106 113h17v18h-17z"/>'
 const art=[
 '<path fill="#ffb28e" d="M23 67h114v77H23z"/><path fill="#f25758" d="M10 72L41 40h78l31 32z"/>'+windows+'<path fill="#ffdfae" d="M54 144V62l26-22 26 22v82z"/><path fill="#cf395a" d="M44 67l36-34 36 34-7 6-29-25-29 25z"/><circle cx="80" cy="77" r="10" fill="#37c7c3"/><path d="M68 144v-30a12 12 0 0124 0v30" fill="#19576c"/>',
 '<path fill="#5d54b5" d="M14 82h132v61H14z"/><path d="M43 83a37 37 0 0174 0" fill="#b5a3ff"/><path d="M80 47q-28 15-22 36h44q6-21-22-36" fill="#837bfa"/><path fill="#ffe488" d="M80 17l5 11 12 3-12 5-5 11-5-11-12-5 12-3z"/><path fill="#ece1ff" d="M8 78h144v10H8zM53 88h54v56H53z"/><path fill="#332965" d="M66 144v-32a14 14 0 0128 0v32"/><path fill="#8deafa" d="M22 99h19v31H22zM119 99h19v31h-19z"/>',
 '<path fill="#19797d" d="M24 64h112v76H24z"/><path fill="#ffe09a" d="M8 66l72-41 72 41zM12 69h136v9H12zM12 137h136v9H12z"/><path stroke="#bafbd5" stroke-width="14" d="M32 79v57M55 79v57M105 79v57M128 79v57"/><circle cx="80" cy="52" r="11" fill="#ffab23"/><path fill="#163853" d="M69 135V98h22v37z"/>'
 ][i]
 return '<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="85" r="72" fill="#fff" opacity=".1"/><ellipse cx="80" cy="145" rx="76" ry="10" fill="#101637" opacity=".6"/>'+art+'</svg>'
}
function levels(page=Math.floor((stage-1)/9)){
 phase='levels'
 const max=Math.max(9,save.high||1,save.floor||1,stage)
 const pages=Math.ceil(max/9)
 let rows=''
 for(let i=0;i<3;i++){
 let row=''
 for(let k=1;k<=3;k++){
 let n=page*9+i*3+k
 row+='<button id="level'+n+'" aria-label="Floor '+n+'" class="level '+(stage===n?'current':'')+'" '+(n>max?'disabled':'')+'>'+(n>max?'&#128274;':n)+(save.cleared?.includes(n)?medals(save.medals?.[n]||1):'')+'</button>'}
 rows+='<section class="district d'+i+'">'+landmark(i)+'<div><strong>'+sites[i][0]+'</strong><div class="route">'+row+'</div></div></section>'}
 const map=modal('map')
 if(!el('places')){
 map.innerHTML='<header class="row"><h2>Heists</h2><button id="back" aria-label="Close">×</button></header><div id="places"></div>'+(pages>1?'<div class="row">'+btn('prev','‹')+'<small id="pageNo"></small>'+btn('more','›')+'</div>':'')
 bind('back',resume)
 }
 el('places').innerHTML=rows
 el('veil').onclick=e=>{if(e.target===el('veil'))resume()}
 if(pages>1){
 el('pageNo').textContent=(page+1)+' / '+pages
 el('prev').disabled=page===0;el('more').disabled=page+1>=pages
 bind('prev',()=>levels(page-1));bind('more',()=>levels(page+1))
 }
 for(let n=page*9+1;n<=Math.min(max,page*9+9);n++)bind('level'+n,()=>{
 if(n===stage)return resume()
 function choose(){
  stake=streak=0;save.floor=n;persist();begin(n)
 }
 if(!stake&&!bag)return choose()
 dialog('Switch?', '<b>Lose '+cash(stake+bag)+'?</b>'+btn('stay','KEEP PLAYING','primary')+btn('switch','Go to floor '+n))
 bind('stay',resume);bind('switch',choose)
 })
}
function pause(){
 phase='pause';dialog('Paused',medals((vault?1:0)|(!seen?2:0)|(count===loot.length?4:0),true)+'<div class="stats">'+count+'/'+loot.length+' loot　•　Best '+cash(save.best)+'</div>'+btn('resume','RESUME','primary')+btn('pick','Floors')+btn('mute','Sound <span class="switch"></span>'))
 bind('resume',resume);bind('pick',()=>levels());const mute=el('mute');mute.setAttribute('role','switch');mute.setAttribute('aria-checked',String(!muted))
 bind('mute',()=>{muted=!muted;save.muted=muted;mute.setAttribute('aria-checked',String(!muted));mix();persist()})}
function begin(n){stage=n;resetInput();setup();phase='play';hud()}
function restart(){stake=streak=0;begin(save.floor||1)}
const milestones=[100,325,650,1100,1800,2750,4000,5500,7500,10000,13500,18000,24000,31000,40000]
function shower(){
 for(let i=0;i<24;i++){
 const c=document.createElement('span')
 c.className='confetti'
 c.style.cssText='left:'+(i%2?93:7)+'%;background:'+['#ffcd41','#6affde','#ff6081','#b088ff'][i%4]
 ui.append(c)
 const sign=i%2?-1:1,dx=(80+rand()*380)*sign
 c.animate([{transform:'translate(0,0) rotate(0deg)'},{transform:'translate('+dx*.58+'px,-'+(100+rand()*300)+'px) rotate(180deg)',offset:.42},{transform:'translate('+dx+'px,400px) rotate(570deg)',opacity:0}],{duration:900+rand()*480,easing:'ease-out'}).onfinish=()=>c.remove()
 }}
function bankRun(amount){
 save.bank+=amount;save.total+=amount;save.best=Math.max(save.best,amount)
 let upgrades=[]
 milestones.forEach((v,i)=>{if(save.total>=v&&save.levels[i%3]<Math.floor(i/3)+1){save.levels[i%3]++;upgrades.push(['Faster shoes','Longer reach','Longer cloak'][i%3])}})
 persist();lib.addPlayerScoreToLeaderboard?.(save.best).catch(()=>{})
 let k=milestones.filter(v=>save.total>=v).length,base=milestones[k-1]||0
 let meter=k===milestones.length?'<i>Max gear</i>':'<div><div class="row"><small>'+['Speed','Reach','Cloak'][k%3]+' ↑</small><small>'+cash(milestones[k]-save.total)+' left</small></div><div class="meter"><div style="width:'+100*(save.total-base)/(milestones[k]-base)+'%"></div></div></div>'
 dialog('Banked!','<b class="amount">+'+cash(amount)+'</b>'+(upgrades.length?'<i>'+[...new Set(upgrades)].join(' · ')+'</i>':'')+meter+btn('again','Floor '+(save.floor||1),'primary'))
 shower();bind('again',restart)
}
function finish(win){
 phase='result';resetInput()
 if(!win){
 root.animate([{marginLeft:"-7px"},{marginLeft:"6px"},{marginLeft:"-3px"},{marginLeft:"0px"}],{duration:186});fx('heist_failed');dialog('Caught!','<b>Lost '+cash(stake+bag)+'</b>'+btn('again','RETRY ','primary'))
 bind('again',()=>{stake=streak=0;begin(stage)});return}
 let amount=stake+Math.round(bag*(1+(seen?0:.25)+(count===loot.length?.5:0)))
 fx('escape')
 if(!vault)return bankRun(amount)
 const earned=1+(!seen?2:0)+(count===loot.length?4:0),before=starsTotal()
 save.medals??={};save.medals[stage]=(save.medals[stage]||0)|earned
 const styleUp=before<18&&Math.floor(before/6)<Math.floor(starsTotal()/6)
 save.taught=true;save.floor=stage+1;save.high=Math.max(save.high||1,save.floor)
 save.cleared??=[];if(!save.cleared.includes(stage))save.cleared.push(stage);persist()
 dialog('Floor clear',medals(earned,true)+'<b class="amount">'+cash(amount)+'</b>'+(styleUp?'<i>New scarf unlocked!</i>':'')+btn('next','Floor '+(stage+1)+'　+'+(Math.min(5,streak+1)*25)+'%','primary')+btn('bank','Bank now'))
 shower();bind('next',()=>{stake=amount;streak++;begin(stage+1)})
 bind('bank',()=>bankRun(amount))
}
let lastGrab=-99,grace=2.4
function reward(x,z,payout,id){
 fx(id,id==='loot_pop'?1+(chain-1)*.065:1)
 let label=document.createElement('div');label.className='gain';label.textContent=(id==='pocket'?'Swipe!  ':'')+'+'+cash(payout)
 label.style.left=360+clamp(x*px,-250,250)+'px';label.style.top=525+z*pz+'px';ui.append(label);setTimeout(()=>label.remove(),860)
 el('money').animate([{scale:'1'},{scale:'1.22',offset:.35},{scale:'1'}],{duration:280})
 const brilliant=id==='gem_chime'||id==='vault_open'
 for(let i=0;i<(brilliant?18:9);i++){
 let p=mesh(world,gem,i%2?brilliant?'!#32fff8':'!#ffcc11':'!#fffdeb',x,.62,z,.2,.3,.2)
 particles.push({p,u:rand()*5-2.5,v:rand()*5-2.5,t:0})}
}
function play(dt){
 clock+=dt;cool=Math.max(0,cool-dt);cloak=Math.max(0,cloak-dt)
 move(dt)
 let h=hero.position
 hero.aura.visible=!!cloak;hero.body.scale.setScalar(cloak?.84:1);hero.pack.scale.setScalar(.76+.38*count/loot.length);hero.aura.scale.x=hero.aura.scale.y=1.55+.18*Math.sin(clock*12)
 if(denied&&dist(h.x-loot[1].x,h.z-loot[1].z)>1.9)denied=false
 let risk=patrol(dt)
 if(risk){if(!heat)fx("alarm");seen=true}
 heat=Math.max(0,heat+dt*(risk?risk/cfg.exposure:-1.32))
 if(stage===1&&!save.taught&&!usedCloak&&heat>.73&&grace>0){grace-=dt;heat=.73}
 if(heat>=1)return finish(false)
 for(let l of loot)if(l.p.visible&&dist(h.x-l.x,h.z-l.z)<.87*(1+save.levels[1]*.2)&&ray(h.x,h.z,l.x-h.x,l.z-h.z,2)>=1){
 if(l.type===2&&cards<job){
 if(!denied){denied=true;el('caseUI').animate([{marginLeft:'0px'},{marginLeft:'-10px'},{marginLeft:'10px'},{marginLeft:'0px'}],{duration:240})}
 continue}
 if(l.type===3){cards++;if(cards===job){unlockedAt=clock;noticeUntil=0}caseBadge()}
 if(l.type===2){vault=true;notify('◆ ✓');cool=0;cloak=Math.min(cloak,.48)}
 chain=clock-lastGrab<2.8?Math.min(5,chain+1):1
 let payout=Math.round(l.value*(1+(chain-1)*.15))
 l.p.visible=false;bag+=payout;count++;lastGrab=clock;updateBag()
 reward(l.x,l.z,payout,l.type===2?'gem_chime':l.type===3?'vault_open':'loot_pop')
 }
 particles=particles.filter(a=>{a.t+=dt;a.p.position.x+=a.u*dt;a.p.position.z+=a.v*dt;a.p.position.y+=dt*(5-a.t*18)
 a.p.rotation.z+=dt*9;a.p.scale.setScalar(.24*(1-a.t/.64));if(a.t>.62){world.remove(a.p);return false}return true})
 if(bag&&h.z>7.93*roomScale&&Math.abs(h.x)<1.22*roomScale)return finish(true)
}
// A tap follows a shortest path via cover corners. Dragging takes over immediately.
let path=[],marker,vx=0,vz=0,stride=0,stepsPath=[],wisps=[],lastWisp=0
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function clearPoint(x,z,r=.32){
 return blocks.every(([a,b,w,d])=>dist(Math.max(0,Math.abs(a-x)-w/2),Math.max(0,Math.abs(b-z)-d/2))>=r)
}
function route(x,z){
 const h=hero.position
 let goal={x:clamp(x,-limitX,limitX),z:clamp(z,-north,south)}
 if(!clearPoint(goal.x,goal.z,.34)){
 outer:for(let r=.1;r<=2;r+=.1)for(let i=0;i<32;i++){
 let a=Math.atan2(h.z-z,h.x-x)+i*pi/16,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
 if(clearPoint(u,v,.35)&&Math.abs(u)<limitX&&Math.abs(v)<north){goal={x:u,z:v};break outer}}
 }
 let nodes=[{x:h.x,z:h.z,cost:0},goal]
 for(let [a,b,w,d] of blocks)for(let i of [-1,1])for(let j of [-1,1]){
 let u=a+i*(w/2+.39),v=b+j*(d/2+.39)
 if(Math.abs(u)<limitX&&Math.abs(v)<north&&clearPoint(u,v,.35))nodes.push({x:u,z:v})}
 function visible(a,b,len){
 let steps=Math.ceil(len/.12)
 for(let i=1;i<=steps;i++)if(!clearPoint(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,.317))return false
 return true}
 path=[];vx=vz=0
 while(true){
 let a=null
 for(let n of nodes)if(!n.done&&n.cost!=null&&(!a||n.cost<a.cost))a=n
 if(!a)break
 if(a===goal){while(a.prev){path.unshift(a);a=a.prev}break}
 a.done=true
 for(let b of nodes)if(!b.done){
 let len=dist(b.x-a.x,b.z-a.z)
 if((b.cost==null||a.cost+len<b.cost)&&visible(a,b,len)){b.cost=a.cost+len;b.prev=a}}
 }
 marker.position.set(goal.x,.1,goal.z)
}
function motionFX(){
 const h=hero.position
 let x=h.x,z=h.z,n=0
 if(path.length)for(let next of path){
 const d=dist(next.x-x,next.z-z)
 for(let t=.39;t<d-.18&&n<stepsPath.length;t+=.53){
 let dot=stepsPath[n++];dot.visible=true;dot.position.set(x+(next.x-x)*t/d,.098,z+(next.z-z)*t/d)
 }
 x=next.x;z=next.z}
 while(n<stepsPath.length)stepsPath[n++].visible=false
 if(cloak&&clock-lastWisp>.04){
 const p=wisps.find(o=>!o.visible)
 if(p){p.visible=true;p.born=clock;p.position.set(h.x+rand()*.65-.325,.33,h.z+rand()*.5-.25);lastWisp=clock}}
 for(let p of wisps)if(p.visible){
 let t=(clock-p.born)/.4;p.visible=t<1;p.position.y=.32+t*.89;p.scale.setScalar(Math.max(0,.24*(1-t)))}
}
function move(dt){
 const h=hero.position,ox=h.x,oz=h.z
 let x=ax+Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft))
 let z=az+Number(!!(keys.s||keys.arrowdown))-Number(!!(keys.w||keys.arrowup))
 let len=dist(x,z),speed=cfg.speed*(1+.055*save.levels[0])
 if(len>.01)path=[]
 if(path.length){
 let p=path[0],dx=p.x-h.x,dz=p.z-h.z,d=dist(dx,dz),step=Math.min(speed*dt,d)
 h.x+=dx*step/(d||1);h.z+=dz*step/(d||1)
 if(d<=step+.001)path.shift()
 }else{
 let k=1-Math.exp(-dt*(len?27:46))
 vx+=(speed*x/Math.max(1,len)-vx)*k;vz+=(speed*z/Math.max(1,len)-vz)*k
 h.x=clamp(h.x+vx*dt,-limitX,limitX);h.z=clamp(h.z+vz*dt,-north,south)
 for(let [a,b,w,d] of blocks){
 let dx=h.x-clamp(h.x,a-w/2,a+w/2),dz=h.z-clamp(h.z,b-d/2,b+d/2),r=dist(dx,dz)
 if(r>0&&r<.32){h.x+=dx*(.32/r-1);h.z+=dz*(.32/r-1)}}
 }
 marker.visible=!!path.length
 let dx=h.x-ox,dz=h.z-oz,travel=dist(dx,dz)
 if(travel>.001){
 let diff=Math.atan2(dx,dz)-hero.body.rotation.y
 hero.body.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-25*dt))
 stride+=travel*3.4}
 walk(hero,stride,travel>.002)
}
root.onpointerdown=e=>{
 if(phase!=='play'||stick||e.target.closest('button'))return
 root.setPointerCapture(e.pointerId)
 let r=root.getBoundingClientRect();stick={x:(e.clientX-r.left)/scale,y:(e.clientY-r.top)/scale,id:e.pointerId}
 path=[];vx=vz=0
 if(e.pointerType==='touch'&&!touchMode){touchMode=true;centerStick()}
 if(touchMode&&dist(stick.x-122,stick.y-1160)<114){
 stick.fixed=stick.drag=true;stick.x=122;stick.y=1160;steer(e)}}
root.onpointermove=steer
function steer(e){
 if(stick?.id!==e.pointerId)return
 let r=root.getBoundingClientRect(),x=(e.clientX-r.left)/scale-stick.x,z=(e.clientY-r.top)/scale-stick.y,d=dist(x,z)
 if(d<10&&!stick.drag)return
 stick.drag=true
 let u=x/(d||1),v=z/(d||1),power=clamp((d-5)/43,0,1)
 if(!stick.fixed&&d>57){stick.x+=u*(d-57);stick.y+=v*(d-57)}
 ax=u*power;az=v*power
 if(!touchMode)joy.style.cssText='display:block;left:'+stick.x+'px;top:'+stick.y+'px'
 joy.firstChild.style.transform='translate('+u*power*48+'px,'+v*power*48+'px)'}
root.onpointerup=e=>{
 if(stick?.id!==e.pointerId)return
 let {x,y,drag}=stick
 resetInput()
 if(!drag&&y>153&&y<1080){
 if(job&&cards<job&&y<241&&Math.abs(x-360-loot[1].x*px)<90){let key=loot.find(l=>l.type===3&&l.p.visible);route(key.x,key.z);return}
 if(!el('guide').hidden&&Math.abs(x-parseFloat(el('guide').style.left))<45&&Math.abs(y-parseFloat(el('guide').style.top)-30)<47){let l=vault?{x:0,z:exitZ}:stage===1&&!count?loot[0]:cards<job?loot.find(v=>v.type===3&&v.p.visible):loot[1];route(l.x,l.z);return}
 let target=loot.filter(l=>l.p.visible).sort((a,b)=>tapDistance(a)-tapDistance(b))[0]
 function tapDistance(l){return dist(x-360-l.x*px,y-616-l.z*pz)}
 if(y>957&&Math.abs(x-360)<85)route(0,exitZ)
 else if(target&&tapDistance(target)<49)route(target.x,target.z)
 else route((x-360)/px,(y-640)/pz)
 }}
root.onlostpointercapture=root.onpointercancel=e=>{if(stick?.id===e.pointerId)resetInput()}
window.onkeydown=e=>{
 let k=e.key.toLowerCase();if(k===' '||k.startsWith('arrow'))e.preventDefault()
 keys[k]=true;if(e.repeat)return
 if(k===' ')activate()
 if(k==='escape'){if(phase==='play')pause();else if(phase==='pause'||phase==='levels')resume()}
 }
window.onkeyup=e=>delete keys[e.key.toLowerCase()]
window.onblur=()=>{if(phase==='play')pause()}
if(mode==='edit'){setup();phase='edit';ui.innerHTML='<div class="top">MASTER THIEF 3D</div><div class="bottom">'+btn('switch','Preview next floor')+'</div>';bind('switch',()=>{stage=stage%9+1;setup()})}
else{
 const started=performance.now()
 lib.getUserGameState().then(r=>{if(r?.state?.levels){save=r.state;save.medals??={};for(let n of save.cleared||[])save.medals[n]??=1}}).catch(()=>{}).finally(()=>{
 stage=save.floor||1;save.high=Math.max(stage,save.high||1);muted=!!save.muted;mix();setup();patrol(0);render()
 el('loader').classList.add('loaded')
 setTimeout(()=>{phase='play';hud()},Math.max(220,950-(performance.now()-started)))
 })}
let last=performance.now()
function frame(now){
 let dt=Math.min(.065,(now-last)/1000);last=now
 if(!world||(phase!=='edit'&&phase!=='play')){requestAnimationFrame(frame);return}
 if(phase==='play'){let steps=Math.max(1,Math.ceil(dt*60));for(let i=0;i<steps&&phase==='play';i++)play(dt/steps);if(phase==='play'){motionFX();updateHud()}}
 else if(phase==='edit'){patrol(0);hero.body.rotation.y=.35*Math.sin(now*.001)}
 for(let l of loot)if(l.p.visible){l.obj.position.y=.48+.11*Math.sin(now*.004+l.x);l.obj.rotation.y=now*.0016+l.z;l.star.rotation.z=now*.002;l.star.scale.setScalar(.68+.32*Math.sin(now*.006+l.z))}
 render();requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
}
window.run = run;

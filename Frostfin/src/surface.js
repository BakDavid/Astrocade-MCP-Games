// Painted deck and shallow water. The shoreline is continuous across the entire harbor.
export function surfaces(scene) {
  const T = window.THREE;
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, tint: { value: new T.Color('#257ccd') } },
    vertexShader: `varying vec2 world; void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec2 world; uniform float clock; uniform vec3 tint;
 vec2 hash(vec2 p){return fract(sin(vec2(dot(p,vec2(57.21,96.2)),dot(p,vec2(17.92,193.3))))*4583.31);}
 void main(){
 vec2 uv=world/102.;uv.x+=.12*sin(uv.y*3.+clock*.68);uv.y+=.13*sin(uv.x*2.+clock*.71);
 vec2 p=floor(uv),f=fract(uv);float a=6.,b=6.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 g=vec2(float(i),float(j));vec2 d=g+.5+.35*sin(clock*.5+6.283*hash(p+g))-f;
  float r=dot(d,d);b=min(b,max(a,r));a=min(a,r);
 }
 float x=mod(world.x+1200.,1800.)-1200.;
 float z=mod(world.y+440.,1880.)-440.;float dist=max(-112.-x,246.-z)+4.*sin(world.y*.06+clock)+2.*cos(world.y*.16-clock);
 vec3 c=tint*(.64+.48*smoothstep(-.4,.8,cos(uv.x*.62+uv.y*.43)));
 c+=vec3(.09,.23,.26)*pow(1.-smoothstep(0.,87.,abs(dist)),2.);
 c+=vec3(.055,.105,.15)*(1.-smoothstep(0.,.04,b-a));
 c=mix(c,vec3(.79,.94,1.),1.-smoothstep(1.,3.,abs(dist-12.)));
 float bank=min(abs(x+1115.),abs(z-64.));
 c+=vec3(.02,.26,.23)*(1.-smoothstep(0.,108.,bank));
 float eddy=length((vec2(x,z)-vec2(-282.,66.))*vec2(.65,1.));
 c+=vec3(.26,.32,.27)*(1.-smoothstep(0.,150.,eddy))*(.5+.5*cos(.22*eddy-clock*4.+sin(uv.x*13.)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  });
  const sea = new T.Mesh(new T.PlaneGeometry(9400, 9600), mat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -22, 500);
  scene.add(sea);
  const deck = [],
    plane = new T.PlaneGeometry(600, 880);
  for (let id = 0; id < 5; id++) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 768;
    const c = cv.getContext('2d');
    c.fillStyle = ['#daa081', '#e3ac78', '#d48b77', '#e6b487', '#b995ac'][id];
    c.fillRect(0, 0, 512, 768);
    let seed = 57 + id;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < 30; j++) {
      let y = j * 25.6;
      c.fillStyle = j % 2 ? '#ffffff0d' : '#69292009';
      c.fillRect(0, y, 512, 25.6);
      for (let n = 0; n < 16; n++) {
        c.fillStyle = rnd() > 0.5 ? '#ffedcd30' : '#97563419';
        c.beginPath();
        c.ellipse(rnd() * 512, y + 3 + rnd() * 19, 6 + rnd() * 36, 0.4 + rnd() * 1.8, 0, 0, 7);
        c.fill();
      }
      c.fillStyle = '#7744284a';
      c.fillRect(0, y, 512, 1.4);
      c.fillStyle = '#ffebba69';
      c.fillRect(0, y + 1.4, 512, 1);
      const seam = 60 + ((j * 137) % 395);
      c.fillStyle = '#6e3d2952';
      c.fillRect(seam, y, 1.6, 25);
      for (const q of [-5, 6])
        for (const v of [6, 20]) {
          c.beginPath();
          c.arc(seam + q, y + v, 1.3, 0, 7);
          c.fill();
        }
      for (let i = 0; i < 4; i++) {
        let x = rnd() * 512;
        c.fillStyle = '#a456351a';
        c.beginPath();
        c.ellipse(x, y + 12, 5, 3, 0, 0, 7);
        c.fill();
        c.fillStyle = '#fff5d633';
        c.fillRect(x - 1, y + 11, 3, 3);
      }
    }
    let tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const d = new T.Mesh(plane, new T.MeshLambertMaterial({ map: tex, color: 0xeee7ee }));
    d.rotation.x = -Math.PI / 2;
    d.position.set(186 + [0, 1800, -1800, 0, 0][id], 0.1, 685 + [0, 0, 0, 1880, -1880][id]);
    d.receiveShadow = true;
    scene.add(d);
    deck.push(d);
  }
  return {
    update(time, n, color) {
      mat.uniforms.clock.value = time;
      mat.uniforms.tint.value.lerp(new T.Color(color), 0.035);
      const wood = [0xeee7ee, 0xffdb94, 0xacc2ff][n[0].region || 0];
      deck.forEach((m, i) => {
        m.visible = !n[i].locked;
        m.material.color.setHex(wood);
      });
    },
    dispose() {
      for (const d of deck) {
        d.material.map.dispose();
        d.material.dispose();
      }
      sea.geometry.dispose();
      mat.dispose();
      plane.dispose();
    },
  };
}

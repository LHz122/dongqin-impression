import {
  WebGLRenderer, Scene, OrthographicCamera, Group, Mesh, Vector2, Vector3, LatheGeometry,
  CanvasTexture, ShaderMaterial, TubeGeometry, CatmullRomCurve3, DoubleSide, RepeatWrapping
} from 'three'
import { inkColors } from '#shared'

const PI = Math.PI
const arc = (x, y, r, a, b) => Array.from({length: 13}, (_,i)=>{
  const u=a+(b-a)*i/12
  return [x+r*Math.cos(u),y+r*Math.sin(u)]
})
// Cross sections in model coordinates. The label uses cylindrical UVs based on physical height.
const shell=[[0,-3],[.8,-3],...arc(.84,-2.84,.16,-PI/2,0),[1,-2.7],[1,1.6],
  ...arc(.73,1.74,.27,0,PI/2),[.68,2.01]]
const lid=[[.56,2.06],[.82,2.06],...arc(.85,2.13,.07,-PI/2,0),[.92,2.25],
  ...arc(.754,2.83,.166,0,PI/2),[.62,2.996],[0,2.996]]
const mouth=[[.69,1.99],[.702,2.06],[.702,2.41],...arc(.661,2.45,.041,0,PI),[.62,2.3],[.62,.7],[0,.7]]

function label(design) {
  const sheet=document.createElement('canvas')
  sheet.width=2048;sheet.height=1664
  const g=sheet.getContext('2d')
  g.fillStyle='#f9f8f2';g.fillRect(0,0,2048,1664)
  g.fillStyle='#142e52';g.textAlign='center'
  g.font='bold 72px Georgia,serif';g.fillText('N E U Q',1024,368)
  g.font='16px Arial';g.fillText('D O N G Q I N   I M P R E S S I O N',1024,416)
  for(const [x,y,s] of [[1150,875,1],[996,945,.62],[872,895,.33]]){
    g.save();g.translate(x,y);g.scale(s,s);g.rotate(-.18)
    g.beginPath();g.moveTo(-90,-24);g.quadraticCurveTo(-35,-42,0,-4)
    g.quadraticCurveTo(40,-44,90,-21);g.quadraticCurveTo(36,-33,0,10)
    g.quadraticCurveTo(-36,-30,-90,-24);g.fill();g.restore()
  }
  if(design){
    g.fillStyle=inkColors[design.ink].color
    g.font=design.font==='serif'?'62px "Ma Shan Zheng", KaiTi, serif':'bold 52px "Microsoft YaHei",sans-serif'
    g.fillText(design.name,1024,638,420)
    g.font='27px Georgia';g.fillText('—   '+design.year+'   —',1024,700)
  }
  const wave=(x,j)=>1190+j*54+Math.sin(PI*x/256-j*.68)*56+Math.cos(PI*x/128-j*.55)*23+Math.sin(PI*x/64+j*.25)*7
  for(const [j,tone] of ['#92bfd4','#558fbb','#326c9b','#184979','#102e54'].entries()){
    g.fillStyle=tone;g.beginPath();g.moveTo(0,1514)
    for(let x=0;x<=2048;x+=2)g.lineTo(x,wave(x,j))
    g.lineTo(2048,1514);g.fill()
    for(const dy of [1,16,31]){
      g.strokeStyle='#f7f6ef';g.lineWidth=dy===1?7:2;g.beginPath()
      for(let x=0;x<=2048;x+=2)g.lineTo(x,wave(x,j)+dy)
      g.stroke()
    }
  }
  g.fillStyle='#1d4262';g.fillRect(0,1530,2048,3)
  return sheet
}
const vertexShader=`
 varying vec3 normalV;
 varying vec2 st;
 void main(){
  normalV=normalMatrix*normal;
  st=vec2(uv.x+.5,(position.y+3.)/5.01);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const fragmentShader=`
 varying vec3 normalV;
 varying vec2 st;
 uniform sampler2D artwork;
 uniform float kind;
 uniform float sweep;
 float bell(float x){ return exp(-x*x); }
 void main(){
  vec3 n=normalize(normalV);
  if(!gl_FrontFacing)n=-n;
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float a=atan(r.x,r.z)+sweep;
  float edge=pow(1.-max(0.,n.z),3.);
  float key=max(0.,dot(n,normalize(vec3(-.78,.42,.65))));
  float box=bell((a+1.42)*2.3)+.7*bell((a-2.04)*4.);
  float strip=bell((a+2.12)*17.)+.8*bell((a-1.83)*16.);
  vec3 light=vec3(.56,.61,.70)+key*vec3(.47,.41,.31);
  vec3 base=kind<.5 ? texture2D(artwork,st).rgb : vec3(.041,.111,.235);
  vec3 c=base*light+(.12*box+.042*strip+.32*edge)*vec3(.8,.94,1.);
  if(kind>.5)c+=.065*box+.055*max(n.y,0.);
  if(kind>1.5){
    float chrome=.35+.16*key+.19*sin(a*6.)+.59*box+.58*strip+.23*edge;
    c=chrome*vec3(.88,.927,.995);
    if(n.y>.68)c+=.18;
    if(kind>2.5)c*=.28;
  }
  if(kind<.5)c*=.93+.07*smoothstep(.0,.05,st.y);
  gl_FragColor=vec4(c,1.);
 }`

const smooth=t=>{const a=Math.max(0,Math.min(1,t));return a*a*(3-2*a)}
function pose(progress,spin,detail){
  const a=smooth(progress*2),b=smooth(progress*2-1)
  if(detail)return {zoom:1,turn:spin,tilt:0,pitch:.105,focus:0,lift:0}
  return {
    zoom:1+.15*a+.86*b,turn:spin-.09+2*PI*a+2*PI*b,
    tilt:-.21+.24*a+.25*b,pitch:.125+.29*a-.37*b,
    focus:.68*a-2.18*b,lift:1.42*smooth((progress-.21)*5.3)*(1-smooth((progress-.54)*8))
  }
}

export function createBottle(canvas,detail){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
  if(!context)return softwareBottle(canvas,detail)
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene=new Scene(),camera=new OrthographicCamera(-4,4,4,-4,.1,80)
  camera.position.z=18
  const root=new Group(),body=new Group(),cap=new Group()
  scene.add(root);root.add(body);body.add(cap)
  const texture=new CanvasTexture(label(null))
  texture.wrapS=RepeatWrapping
  texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
  const sweep={value:0}
  const materials=[0,1,2,3].map(kind=>new ShaderMaterial({
    side:DoubleSide,vertexShader,fragmentShader,
    uniforms:{artwork:{value:texture},kind:{value:kind},sweep}
  }))
  const lathe=(group,points,mat)=>group.add(new Mesh(new LatheGeometry(points.map(p=>new Vector2(...p)),112),materials[mat]))
  lathe(body,shell,0)
  lathe(body,mouth.slice(0,-3),2)
  lathe(body,mouth.slice(-4),3)
  lathe(body,[[.90,-2.987],[.955,-2.962],[.955,-2.948]],2)
  lathe(cap,lid,1)
  lathe(cap,[[.64,2.026],[.872,2.026],[.878,2.04],[.878,2.08],[.64,2.08]],2)
  lathe(cap,[[0,1.87],[.54,1.87],[.565,1.9],[.565,2.12]],1)
  const spiral=Array.from({length:265},(_,i)=>{
    const t=i/264,angle=t*6*PI
    return new Vector3(.707*Math.sin(angle),2.09+.308*t,.707*Math.cos(angle))
  })
  body.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(spiral),264,.028,10,false),materials[2]))
  let prev
  return {
    resize(w,h,dpr){
      renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
      const half=Math.max(detail?3.48:3.9,(detail?1.55:2.12)*h/w)
      camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right;camera.updateProjectionMatrix()
    },
    draw(progress,spin,design){
      const key=JSON.stringify(design)
      if(key!==prev){texture.image=label(design);texture.needsUpdate=true;prev=key}
      const p=pose(progress,spin,detail)
      body.rotation.y=p.turn
      cap.position.y=p.lift;cap.rotation.y=-p.lift*3.5
      root.rotation.set(p.pitch,0,p.tilt,'ZXY')
      root.scale.setScalar(p.zoom)
      body.position.y=-p.focus
      sweep.value=.2*Math.sin(progress*PI*3)
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>o.geometry?.dispose())
      materials.forEach(m=>m.dispose());texture.dispose();renderer.dispose()
    }
  }
}

// CPU projection for browsers that disable WebGL. Wrap the artwork around the
// visible half-cylinder and project the circular rims onto the same axis.
function softwareBottle(canvas,detail){
  const ctx=canvas.getContext('2d')
  let w,h,s,prev,art
  function gradient(radius,colors){
    const g=ctx.createLinearGradient(-radius,0,radius,0)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function oval(y,r,depth,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,y,r,r*depth,0,0,PI*2);ctx.fill()
  }
  return {
    resize(width,height,dpr){
      w=canvas.width=Math.round(width*dpr);h=canvas.height=Math.round(height*dpr)
      s=Math.min(h/(detail?6.96:7.8),w/(detail?3.1:4.24))
    },
    draw(progress,spin,design){
      const key=JSON.stringify(design)
      if(prev!==key){prev=key;art=label(design)}
      const p=pose(progress,spin,detail),d=Math.sin(p.pitch)
      ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-p.tilt)
      ctx.scale(s*p.zoom,s*p.zoom*Math.cos(p.pitch));ctx.translate(0,p.focus)
      const steel=gradient(.72,['#525e6b','#fff','#7e8b9e','#e4ecf4','#555b68','#eef2f9'])
      ctx.save();ctx.beginPath();ctx.roundRect(-1,-2.01,2,5.01+d,[.26,.26,.17,.17]);ctx.clip()
      ctx.fillStyle='#faf9f4';ctx.fillRect(-1,-2.01,2,5.5)
      const n=Math.ceil(s*p.zoom*2)
      for(let j=0;j<n;j++){
        const x=2*j/n-1,angle=Math.asin(x)
        const u=(.5+(angle-p.turn)/(2*PI)+8)%1
        ctx.drawImage(art,Math.floor(u*2048),0,Math.max(1,650/n),1664,x,-2.01+d*Math.cos(angle),3/n,5.01)
      }
      ctx.fillStyle=gradient(1,['#4057747a','#ffffff42','#ffffff00','#19344c22','#0a1f465e','#d0e2fb44'])
      ctx.fillRect(-1,-2.01,2,5.6);ctx.restore()
      ctx.fillStyle=steel;ctx.fillRect(-.7,-2.45,1.4,.47)
      for(let k=0;k<4;k++)oval(-2.12-k*.1,.72,d,steel)
      oval(-2.45,.7,d,steel);oval(-2.45,.62,d,'#263443')
      ctx.translate(0,-p.lift);oval(-2.05,.88,d,steel)
      const navy=gradient(.92,['#122641','#35517b','#122846','#0b1d38','#071329','#253f65'])
      ctx.fillStyle=navy;ctx.beginPath();ctx.roundRect(-.92,-3,1.84,.93+d,[.16,.16,.09,.09]);ctx.fill()
      oval(-2.08,.91,d,navy);oval(-2.96,.82,d,'#344968')
      ctx.restore()
    },dispose(){}
  }
}

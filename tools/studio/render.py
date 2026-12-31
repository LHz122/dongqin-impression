"""Render the original thermos spot. Python 3, ModernGL, NumPy, Pillow, imageio-ffmpeg."""
from pathlib import Path
import sys, os, subprocess
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'packages'))
from math import sin,cos,pi
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg, moderngl as gl

ctx=gl.create_standalone_context()
mobile='--mobile' in sys.argv
W,H=(960,540) if mobile else (1920,540)
coast='--coast' in sys.argv
portrait=mobile and coast
if coast: W,H=(900,1020) if mobile else (1560,540)
fbo=ctx.simple_framebuffer((W,H),components=3,samples=4)
out=ctx.simple_framebuffer((W,H),components=3)
fbo.use()
ctx.enable(gl.BLEND)
ctx.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA
fontdir='C:/Windows/Fonts/'
def font(s,name='msyhbd.ttc'):
    return ImageFont.truetype(fontdir+name,s)
def texture(img):
    txt=ctx.texture(img.size,4,img.tobytes())
    txt.build_mipmaps()
    txt.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
    return txt

# Procedural wrap artwork: lettering, gulls, alternating crests and fine foam lines.
def artwork():
    img=Image.new('RGBA',(3072,3072),(255,255,255,0))
    d=ImageDraw.Draw(img)
    d.text((1536,750),'N E U Q',font=font(116,'georgiab.ttf'),fill='#092854',anchor='mm')
    d.text((1536,890),'D O N G Q I N    I M P R E S S I O N',font=font(23,'arialbd.ttf'),fill='#244873',anchor='mm')
    for cx,cy,s in [(1660,1510,1.15),(1480,1650,.64),(1220,1810,.38)]:
        bird=[]
        for j in range(161):
            t=j/80-1
            bird.append((cx+int(t*132*s),cy+int((t*36-50*sin(pi*abs(t))**.75)*s)))
        d.line(bird,fill='#103d70',width=int(10*s))
        for j in range(5,71):
            d.line(bird[j:161-j],fill='#103d70',width=int((9+j*.19)*s))
    x=np.arange(0,3073)
    for j,color in enumerate(['#8fbad4','#4b8dbf','#26689e','#0f4379','#173863']):
        y=2220+j*88+80*np.sin(x*pi/384-j*.72)+27*np.cos(x*pi/128-j*.74)
        pts=list(zip(x.tolist(),y.astype(int).tolist()))
        d.polygon(pts+[(3072,2780),(0,2780)],fill=color)
        for dy,l in [(0,12),(29,5),(49,2)]:
            d.line([(a,b+dy) for a,b in pts],fill='#f9f8f1',width=l)
    d.line([(0,2780),(3072,2780)],fill='#164879',width=9)
    d.line([(0,2810),(3072,2810)],fill='#164879',width=4)
    return texture(img)
wrap=artwork()
def titles(shot):
    lines=[
      ('NEUQ    /    OCEAN SERIES','听海随行保温杯','把东秦的海，带在身边。'),
      ('01    /    OCEAN BLUE','环绕海浪纹' if portrait else '海浪，绕杯一周','雾白杯身  ·  山海蓝印花'),
      ('02    /    DETAIL','旋开一抹深蓝','深蓝旋盖  ·  不锈钢内胆'),
      ('NEUQ    /    480 mL','听海随行保温杯','东秦印象    生活系列')
    ][shot]
    img=Image.new('RGBA',(W,H))
    d=ImageDraw.Draw(img)
    x=65 if mobile else (117 if coast else 145)
    d.text((x,104 if portrait else 125),lines[0],font=font(24 if portrait else 17 if mobile else 20,'arialbd.ttf'),anchor='lm',fill='white')
    d.text((x-4,203 if portrait else 211),lines[1],font=font(64 if portrait else 57 if mobile else 72 if coast else 80),anchor='lm',fill='white')
    d.text((x,294 if portrait else 299),lines[2],font=font(30 if portrait else 26 if mobile else 32,'msyh.ttc'),anchor='lm',fill='white')
    return texture(img)
cards=[titles(i) for i in range(4)]
vs='''#version 330
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}'''
# Framebuffer is read in raster order, with uv.y=0 at the top.
bg=ctx.program(vertex_shader=vs,fragment_shader='''#version 330
in vec2 uv; out vec4 col; uniform float time,aspect,center,stage;
float gauss(float x){return exp(-x*x);}
void main(){
 vec2 p=vec2((uv.x-center)*aspect,uv.y-.5);
 float a=time*.74;
 float r=length(p*vec2(.62,1.));
 vec3 light=vec3(.95,.979,1.), blue=vec3(.22,.54,.78);
 vec3 c=mix(blue,light,clamp(.91-.26*r+.11*cos(uv.x*5.-a)+.18*p.y,0.,1.));
 c+=vec3(.14,.10,.055)*gauss(p.x+.28)*gauss((p.y-.02)*2.);
 float fr=sin(uv.y*5.+uv.x*aspect*2.4+a)+.2*cos(uv.x*15.-a)+.3*cos(uv.y*10.+a);
 c+=.12*gauss(fr*10.)*smoothstep(.22,.96,uv.x);
 c+=.06*gauss((fr-.11)*3.);
 if(stage<.5){
   c=mix(vec3(.013,.044,.102),vec3(.15,.44,.725),gauss((p.x+.18)*1.2)*gauss((p.y+.12)*1.55));
   c+=vec3(.33,.59,.77)*gauss((p.x*.5+p.y+.38-.22*sin(a))*3.)*gauss(p.x*1.22);
   c+=vec3(.19,.4,.67)*gauss((p.x*.35+p.y-.62)*11.);
 }
 if(stage>=2.5){
    float level=uv.y-.883;
    vec2 q=vec2(p.x,level*4.6);
    float h=length(q);
    float ripple=sin(h*39.-time*6.+sin(h*15.-a)+.32*sin(q.y*14.))*exp(-h*.8);
    vec3 ocean=mix(vec3(.29,.63,.85),vec3(.84,.95,1.),.76+.16*ripple);
    ocean+=.23*pow(max(0.,ripple),3.);
    ocean-=vec3(.5,.42,.35)*gauss(h*3.);
    ocean+=.25*gauss(q.x*9.);
    c=mix(c,ocean,smoothstep(.72,.90,uv.y));
    c-=.34*gauss(level*72.)*gauss(p.x*5.);
 }
 col=vec4(c,1.);
}''')
ty=ctx.program(vertex_shader=vs,fragment_shader='''#version 330
in vec2 uv;out vec4 col;uniform sampler2D atlas;uniform float enter,stage;
void main(){
  float a=texture(atlas,uv-vec2(0.,.033*(1.-enter))).a;
  col=vec4(stage<.5?vec3(.97,.99,1.):vec3(.029,.136,.26),a*enter);
}''')
quad=ctx.vertex_array(bg,[])
overlay=ctx.vertex_array(ty,[])
model=ctx.program(vertex_shader='''#version 330
in vec3 point,normal;in vec2 tex;out vec3 n,position;out vec2 st;
uniform float scale,center,aspect,turn,tilt,pitch,focus,offset;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 spin(vec3 p){
 p.xz=rot(turn)*p.xz;
 p.yz=rot(pitch)*p.yz;
 p.xy=rot(tilt)*p.xy;
 return p;
}
void main(){
 n=spin(normal); st=tex;
 position=spin(point+vec3(0.,offset-focus,0.));
 float w=1.-position.z/15.;
 gl_Position=vec4((center*2.-1.)*w+position.x*scale/aspect,-position.y*scale,-position.z*.045,w);
}''',fragment_shader='''#version 330
in vec3 n,position;in vec2 st;out vec4 col;uniform int material; uniform float time,stage;
uniform sampler2D printMap;
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
void main(){
 vec3 N=normalize(n);
 vec3 V=normalize(vec3(0.,0.,15.)-position);
 float ndv=clamp(dot(N,V),0.,1.);
 vec3 R=reflect(-V,N);
 float spec=atan(R.x,R.z);
 float a=.47*sin(2.1*time)+.25;
 float soft=bell((spec+1.24+a)*1.9)+.62*bell((spec-1.82+a)*4.);
 float line=bell((spec+1.83+a)*16.)+.63*bell((spec-1.93+a)*20.);
 float key=max(.0,dot(N,normalize(vec3(-.72+.42*sin(time*2.),.83,.65))));
 vec3 light=vec3(.51,.57,.67)+key*vec3(.56,.5,.4);
 vec3 base=vec3(.975,.967,.93);
 if(material==0){
   vec4 label=texture(printMap,st);
   base=mix(base,label.rgb,label.a);
 }
 if(material==1) base=vec3(.042,.101,.231);
 vec3 c=base*light;
 float edge=pow(1.-ndv,3.);
 if(material==2){
   c=vec3(.89,.948,1.)*(.24+.24*key+.16*sin(spec*6.+a*5.)+soft*.65+line*.47+edge*.29);
   if(N.y>.6) c+=vec3(.14);
   if(dot(N,position)<-.75)c*=.54;
 }else{
   c+=vec3(.84,.931,1.)*((material==1?.18:.095)*soft+.025*line+.39*edge);
   c+=.14*pow(max(0.,dot(R,normalize(vec3(-.6,.55,.42)))),19.);
   if(material==1)c+=.032*max(N.y,0.);
 }
 if(stage<.5)c*=.56+.48*smoothstep(.05,1.4,time);
 c+=.012*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5);
 col=vec4(c,1.);
}''')

def lathe(profile):
    # normals from the profile tangent, with an explicit seam for the printed label
    p=np.array(profile,dtype='f4')
    tr=np.gradient(p,axis=0)
    tr/=np.maximum(.000001,np.linalg.norm(tr,axis=1,keepdims=True))
    count=320
    angles=np.linspace(-pi,pi,count+1)
    data=[]
    for (radius,y),(dr,dy) in zip(p,tr):
        z=np.ones(count+1)
        data.append(np.stack([radius*np.sin(angles),z*y,radius*np.cos(angles),
                  dy*np.sin(angles),-dr*z,dy*np.cos(angles),angles/(2*pi)+.5,(2.2-y)*z/5.2],axis=1))
    ids=np.arange((len(profile)-1)*(count+1)).reshape(-1,count+1)[:,:-1].ravel()
    idx=np.stack([ids,ids+1,ids+count+1,ids+1,ids+count+2,ids+count+1],axis=1)
    return ctx.vertex_array(model,[(ctx.buffer(np.array(data,dtype='f4').tobytes()),'3f 3f 2f','point','normal','tex')],ctx.buffer(idx.astype('u4').tobytes()))
def arc(x,y,r,a,b):
    return [(x+r*cos(t),y+r*sin(t)) for t in np.linspace(a,b,12)]
body=lathe([(0,-3),(.8,-3)]+arc(.84,-2.84,.16,-pi/2,0)+[(1,-2.74),(1,1.72)]+arc(.715,1.81,.285,0,pi/2)+[(.67,2.095)])
lid=lathe([(0,2.12),(.80,2.12)]+arc(.85,2.18,.06,-pi/2,0)+[(.91,2.23),(.91,2.79)]+arc(.74,2.83,.17,0,pi/2)+[(.71,3.),(.68,3.),(0,3.)])
neck=lathe([(.68,2.06),(.72,2.08),(.72,2.14)]+[(.699+.024*cos(i*pi/7.5),2.15+i*.006) for i in range(49)]+arc(.661,2.473,.034,0,pi)+[(.627,2.38),(.627,1.),(0,.9)])
band=lathe([(.77,2.111),(.88,2.111),(.885,2.118),(.885,2.14),(.878,2.145)])
gasket=lathe([(.49,1.965),(.56,1.965),(.57,1.98),(.57,2.15)])

def setu(obj,**values):
    for k,v in values.items(): obj[k].value=v
def ease(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)
def frame(t):
    shot=int(t/3.75)
    u=(t%3.75)/3.75
    k=ease(u)
    tilt,pitch,offset=0,-.13,0
    if shot==0:
        scale,turn,tilt,pitch,focus=.94-.52*k,1.8-1.84*ease(u*1.3),-.72+.45*k,-.36+.28*k,1.82-1.0*k
    if shot==1:
        scale,turn,tilt,pitch,focus=.88-.22*k,-1.8+2.62*k,.74-.5*k,-.02,-1.64+.47*k
    if shot==2:
        offset=1.07*(ease(u*3.1)-ease((u-.68)*3.125))
        scale,turn,tilt,pitch,focus=.68+.075*k,.4-.75*k,-.28+.33*k,-.12+.60*k,2.2+.32*offset
    if shot==3:
        scale,turn,tilt,pitch,focus=.265-.012*k,2.8*(1-ease(u*1.76)),.25*(1-ease(u*1.6)),-.09,0
    center=.748 if mobile else .696
    if mobile and shot!=3:scale*=.66
    if portrait:
        center=.81 if shot<3 else .77
        if shot!=3:
            scale*=.56
            tilt*=.58
        else:scale*=.97
    fbo.clear()
    ctx.disable(gl.DEPTH_TEST)
    setu(bg,time=t,aspect=W/H,center=center,stage=shot)
    quad.render(vertices=3)
    ctx.enable(gl.DEPTH_TEST)
    wrap.use(0)
    setu(model,scale=scale,center=center,aspect=W/H,turn=turn,tilt=tilt,pitch=pitch,focus=focus,time=t,stage=shot,offset=0.)
    for geom,mat,lift in [(body,0,0),(neck,2,0),(lid,1,offset),(band,2,offset),(gasket,1,offset)]:
        setu(model,material=mat,offset=lift)
        geom.render()
    ctx.disable(gl.DEPTH_TEST)
    cards[shot].use(0)
    setu(ty,enter=ease(u*6.)*(1-ease((u-.93)*16.)),stage=shot)
    overlay.render(vertices=3)
    ctx.copy_framebuffer(out,fbo)
    return out.read(components=3,alignment=1)

if '--preview' in sys.argv:
    for i,t in enumerate([1.36,3.29,5.6,9.28,14.]):
        Image.frombytes('RGB',(W,H),frame(t)).save(here/f'frame{i}.jpg',quality=92)
else:
    dest=here.parents[1]/'frontend'/'public'/('tide-mobile.mp4' if mobile else 'tide.mp4')
    if coast:dest=dest.with_name('coast-mobile.mp4' if mobile else 'coast.mp4')
    wav=next(here.glob('music-15s-*.wav'))
    ff=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-video_size',f'{W}x{H}','-framerate','30','-i','-', '-i',str(wav),'-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(dest)],stdin=subprocess.PIPE)
    for i in range(450):
        ff.stdin.write(frame(i/30))
    ff.stdin.close()
    if ff.wait():raise RuntimeError('FFmpeg encoding failed')
    print(dest)

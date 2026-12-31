import {addPropertyControls,ControlType,RenderTarget} from "framer"
import * as React from "react"
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from "framer-motion"

const {useRef,useState,useEffect}=React
type Item={id:number,title:string,price:number}
interface Props {
  style?:React.CSSProperties
  photo?:string
  campus?:string
  movie?:string
  smallMovie?:string
  headline?:string
  campusTitle?:string
  autoplay?:boolean
  typeface?:React.CSSProperties
  items?:Item[]
  blocked?:boolean
  select?:(id:number)=>void
  browse?:(latest:boolean)=>void
  staticView?:boolean
}
const ink='#112f53'
const clear:React.CSSProperties={appearance:'none',padding:0,border:0,background:'none',color:'inherit',cursor:'pointer',font:'inherit',lineHeight:1,display:'inline-flex',alignItems:'center',justifyContent:'center',flexShrink:0}
const round:React.CSSProperties={...clear,width:36,height:36,borderRadius:40,background:'#ffffffc9',color:ink,backdropFilter:'blur(9px)'}
const row:React.CSSProperties={display:'flex',alignItems:'center'}
function Arrow({back=false}){
 return <svg width="19" height="19" viewBox="0 0 24 24" style={{transform:back?'rotate(180deg)':''}} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
}
function MediaIcon({playing=false}){
 return <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d={playing?'M5 4h5v16H5zm9 0h5v16h-5z':'M6 3l15 9-15 9z'}/></svg>
}
const notify=(name:string,value:any)=>window.dispatchEvent(new CustomEvent('dq-'+name,{detail:value}))
const markers=[[11,75.2,38],[12,89,50],[10,58.8,71]]
const names=['山海好物','听海随行保温杯宣传片','校园印象']
/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 420
 */
export default function Coast(props:Props){
 const {style,photo='https://framerusercontent.com/images/iARTX8wBJkU7BPE1AU3aAtRtjg.png',campus='https://framerusercontent.com/images/hL9jOcGkWDiOS80YwmUU4JQMyKQ.png',movie='https://framerusercontent.com/assets/svoF3dUAbISmvAEwGpBpqXgBWg.mp4',smallMovie='https://framerusercontent.com/assets/VUm8U4VvMX3ApaVjGWrZfavsuTY.mp4',headline='把海风带回家',campusTitle='东秦印象',autoplay=true,items,blocked=false,select,browse,typeface,staticView=RenderTarget.current()===RenderTarget.canvas}=props
 const ref=useRef<HTMLDivElement>(null),film=useRef<HTMLVideoElement>(null),start=useRef([0,0])
 const [width,resize]=useState(1200),[slide,setSlide]=useState(0),[paused,pause]=useState(!autoplay),[mute,muteFilm]=useState(true)
 const [visible,inView]=useState(true),[busy,hold]=useState(false),[hover,focus]=useState(0),[failed,fail]=useState(false)
 const [frozen,freeze]=useState(false),[registry,register]=useState<Record<number,Item>>({})
 const reduced=useReducedMotion(),still=staticView||reduced
 const [optin,allow]=useState(false)
 const x=useMotionValue(0),y=useMotionValue(0),mx=useSpring(x,{stiffness:75,damping:22}),my=useSpring(y,{stiffness:75,damping:22})
 const mobile=width<720, video=slide===1, scene=slide===0
 const active=visible&&!staticView&&!paused&&!blocked&&!frozen&&(!reduced||optin)
 const size=Math.min(1850,width), height=mobile?Math.max(425,Math.min(700,width*1.12)):Math.max(306,size*.345)
 const small=mobile||width<940
 const get=(id:number)=>items?items.find(p=>p.id===id):registry[id]
 function change(next:number,manual=true){
   if(manual){allow(true);pause(false)}
   if(slide===next && next===1 && film.current)film.current.currentTime=0
   muteFilm(true);fail(false);focus(0);hold(false);setSlide((next+3)%3)
 }
 function toggle(){if(reduced&&!optin){allow(true);pause(false)}else pause(p=>!p)}
 function shop(id:number){if(select)select(id);else notify('pick',id)}
 function explore(latest:boolean){if(browse)browse(latest);else notify('browse',latest)}
 useEffect(()=>{
   const root=ref.current!
   const sizing=new ResizeObserver(([e])=>{if(e.contentRect.width>0)resize(e.contentRect.width)})
   resize(root.clientWidth||1200);sizing.observe(root)
   let on=true
   function visibility(){inView(on&&!document.hidden)}
   const io=new IntersectionObserver(([e])=>{on=e.isIntersecting;visibility()})
   io.observe(root)
   function overlay(e:any){freeze(e.detail)}
   function list(e:any){register(e.detail)}
   window.addEventListener('dq-modal',overlay);window.addEventListener('dq-items',list)
   document.addEventListener('visibilitychange',visibility)
   notify('request',true)
   return ()=>{sizing.disconnect();io.disconnect();window.removeEventListener('dq-modal',overlay);window.removeEventListener('dq-items',list);document.removeEventListener('visibilitychange',visibility)}
 },[])
 useEffect(()=>{
   if(video&&!failed){
     const player=film.current
     if(!player)return
     if(!active)player.pause()
     else player.play().catch((e)=>{if(e.name==='NotAllowedError')pause(true)})
     return
   }
   if(!active||busy||hover)return
   const tick=setTimeout(()=>change(slide+1,false),10500)
   return ()=>clearTimeout(tick)
 },[slide,active,busy,hover,mobile,failed])
 const cta:React.CSSProperties={...clear,borderRadius:36,padding:small?'0 18px':'0 25px',height:small?40:48,gap:small?11:22,fontWeight:600,fontSize:small?14:16,color:'white',background:ink}
 const left=mobile?'6%':'7%'
 const motionIn=(delay:number)=>({initial:still?false as const:{opacity:0,y:16},animate:{opacity:1,y:0},transition:{delay,duration:.58,ease:[.22,1,.36,1] as [number,number,number,number]}})
 const label=scene?headline:campusTitle
 const artW=mobile?Math.max(width*(scene?1.78:1.7),640):Math.max(width,height*2.92)
 const artH=artW/3
 const artX=mobile?(width-artW)*(scene?.919:.90):(width-artW)*.76
 const artY=mobile?height-artH:(height-artH)*.5
 const bg=scene?'#bfdbef':'#d4e9f9'
 const filmLeft=mobile?'6.7%':'7.5%'
 return <div ref={ref} style={{width:'100%',position:'relative',...style}}>
 <section aria-label="首页推荐" aria-roledescription="轮播图"
  onTouchStart={e=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
  onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-start.current[0];if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.current[1]))change(slide+(dx<0?1:-1))}}
  onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();change(slide+(e.key==='ArrowLeft'?-1:1))}}}
  onPointerMove={e=>{if(still||mobile||video)return;const r=e.currentTarget.getBoundingClientRect();x.set(((e.clientX-r.left)/r.width-.5)*14);y.set(((e.clientY-r.top)/r.height-.5)*9)}}
  onPointerLeave={()=>{x.set(0);y.set(0);hold(false);focus(0)}}
  style={{position:'relative',overflow:'hidden',height,background:video?'#0e243d':bg,color:ink,fontFamily:'"DM Sans","Microsoft YaHei","PingFang SC",sans-serif',isolation:'isolate',touchAction:'pan-y pinch-zoom'}}>
 <AnimatePresence initial={false}>
 {!video&&<motion.div key={slide} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:still?0:.5}} style={{position:'absolute',inset:0,background:bg}}>
   <motion.div style={{position:'absolute',left:artX,top:artY,width:artW,height:artH,x:mx,y:my,scale:mobile?1:1.045}}>
     <img src={scene?photo:campus} alt={scene?'海鸥挂件、磨砂玻璃杯和学院短袖':'海岸与校园钟楼'} draggable={false} style={{display:'block',height:'100%',width:'100%',objectFit:'cover',userSelect:'none'}}/>
     <div style={{position:'absolute',inset:0,background:mobile?'linear-gradient('+bg+', transparent 29%)':'linear-gradient(90deg,rgba(240,248,255,.47),transparent 61%)'}}/>
     {scene&&markers.map(([id,l,t])=>{
       const item=get(id)
       if(items&&!item)return null
       const name=item?.title||({10:'NEUQ 浪花短袖 T 恤',11:'小海鸥毛绒挂件',12:'逐浪磨砂玻璃杯'} as Record<number,string>)[id]
       return <div key={id} style={{position:'absolute',left:l+'%',top:t+'%',transform:'translate(-50%,-50%)'}}>
       <motion.button aria-label={'选购'+name} onClick={()=>shop(id)} onHoverStart={()=>focus(id)} onHoverEnd={()=>focus(0)} onFocus={()=>focus(id)} onBlur={()=>focus(0)}
         whileHover={{scale:1.12}} whileTap={{scale:.9}} style={{...round,position:'relative',width:small?27:33,height:small?27:33,background:'white',boxShadow:'0 2px 14px #0e426430'}}>
        <motion.span aria-hidden style={{border:'1.5px solid #fff',borderRadius:'100%',position:'absolute',inset:-5}}
          animate={still||!active?{scale:1,opacity:.7}:{scale:[.87,1.3,1.3],opacity:[.9,0,0]}} transition={{duration:2.2,delay:id*.17,repeat:Infinity}}/>
        <span style={{width:13,height:1.6,background:ink}}/><span style={{width:1.6,height:13,position:'absolute',background:ink}}/>
       </motion.button>
       {hover===id&&<motion.div initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} style={{position:'absolute',pointerEvents:'none',right:l>85?0:'auto',left:l>85?'auto':-14,bottom:'145%',whiteSpace:'nowrap',fontSize:13,padding:'10px 15px',borderRadius:12,background:'white',boxShadow:'0 10px 34px #11223b20'}}>{name}　{item&&'¥'+item.price/100}</motion.div>}
       </div>
     })}
   </motion.div>
   <div style={{position:'absolute',left,top:mobile?28:'46%',transform:mobile?'none':'translateY(-50%)',pointerEvents:'none'}}>
     <motion.div {...motionIn(.01)} style={{...row,gap:11,fontSize:small?10:12,letterSpacing:2.2,fontWeight:700}}>
       <span style={{width:29,height:1.5,background:ink}}/>{scene?'NEUQ   /   海岸系列':'NEUQ   /   校园系列'}
     </motion.div>
     <h1 aria-label={label} style={{display:'flex',margin:small?'13px 0 10px -3px':'18px 0 16px -4px',whiteSpace:'nowrap',color:ink,fontFamily:'"Ma Shan Zheng",KaiTi,"STKaiti",serif',fontWeight:400,...typeface,fontSize:mobile?Math.min(width*.123,64):size*.061,letterSpacing:'.018em',lineHeight:1.13}}>
       {Array.from(label).map((c,i)=><motion.span key={i} {...motionIn(.055*i+.05)} style={{display:'inline-block'}}>{c}</motion.span>)}
     </h1>
     <motion.div {...motionIn(.2)} style={{fontSize:small?13:Math.min(20,width*.013),letterSpacing:'.09em',fontWeight:500}}>
       {scene?'东北大学秦皇岛分校 · 校园文创商店':'把熟悉的校园，装进每天的生活。'}
     </motion.div>
     <motion.div {...motionIn(.28)} style={{...row,gap:small?18:28,marginTop:mobile?20:Math.min(36,width*.024),pointerEvents:'auto'}}
       onHoverStart={()=>hold(true)} onHoverEnd={()=>hold(false)}>
       <motion.button style={cta} whileHover={{y:-3,backgroundColor:'#1d5692'}} whileTap={{scale:.96}} onClick={()=>explore(scene)}>{scene?'选购新品':'全部文创'}<Arrow/></motion.button>
       <motion.button style={{...clear,gap:9,fontWeight:600,fontSize:small?13:15}} whileHover={{x:4}} onClick={()=>change(1)}>
         <span style={{...row,border:'1px solid #16365870',borderRadius:40,width:small?30:34,height:small?30:34,justifyContent:'center'}}><MediaIcon/></span>观看短片
       </motion.button>
     </motion.div>
   </div>
 </motion.div>}
 </AnimatePresence>
 {video&&<>
   {failed?<a href={movie} style={{...row,justifyContent:'center',height:'100%',color:'white'}}>打开听海随行杯宣传片</a>:
   <video ref={film} key={mobile?'mobile':'wide'} playsInline muted={mute} src={mobile?smallMovie:movie} onClick={toggle}
     style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:mobile?'24% 26%':'31% center',cursor:'pointer'}} aria-label="听海随行保温杯宣传片" onError={()=>fail(true)}
     onEnded={()=>change(2,false)}/>}
   {(!items||get(7))&&<button style={{...cta,background:'white',color:ink,boxShadow:'0 3px 20px #112f531f',position:'absolute',left:filmLeft,top:mobile?'39%':'66%'}} onClick={()=>shop(7)}>查看同款<Arrow/></button>}
 </>}
 <div style={{...row,gap:6,position:'absolute',left,bottom:mobile?15:'6.5%',padding:'0 6px',borderRadius:40,background:mobile||video?'#ffffffbf':'transparent'}}>
   {names.map((s,i)=><button key={s} title={s} aria-label={'第 '+(i+1)+' 屏，'+s} aria-current={slide===i?'true':undefined}
     style={{...clear,width:slide===i?34:14,height:30}} onClick={()=>change(i)}>
     <motion.span animate={{width:slide===i?32:8,opacity:slide===i?1:.33}} style={{display:'block',height:8,borderRadius:12,background:ink}}/>
   </button>)}
   <button aria-label={active?'暂停播放':'继续播放'} style={{...clear,width:24,height:30}} onClick={toggle}><MediaIcon playing={active}/></button>
 </div>
 <div style={{...row,position:'absolute',right:mobile?'5%':'5.5%',bottom:mobile?14:'6%',gap:8}}>
   {video&&!failed&&<>
    <button style={{...round,fontSize:12,width:52}} onClick={()=>{muteFilm(!mute);allow(true);pause(false)}}>{mute?'开声音':'静音'}</button>
    {!mobile&&<button style={{...round,fontSize:12,width:52}} onClick={()=>film.current?.requestFullscreen?.()}>全屏</button>}
   </>}
   {[true,false].map(back=><motion.button key={String(back)} style={round} aria-label={back?'上一屏':'下一屏'} onClick={()=>change(slide+(back?-1:1))} whileHover={{scale:1.09,backgroundColor:'white'}} whileTap={{scale:.92}}><Arrow back={back}/></motion.button>)}
 </div>
 </section>
 </div>
}


addPropertyControls(Coast,{
 headline:{type:ControlType.String,defaultValue:'把海风带回家',title:'海岸标题'},
 campusTitle:{type:ControlType.String,defaultValue:'东秦印象',title:'校园标题'},
 autoplay:{type:ControlType.Boolean,defaultValue:true,title:'自动轮播'},
 typeface:{type:ControlType.Font,title:'字体'},
 photo:{type:ControlType.String,title:'海岸照片',defaultValue:'https://framerusercontent.com/images/iARTX8wBJkU7BPE1AU3aAtRtjg.png'},
 campus:{type:ControlType.String,title:'校园插画',defaultValue:'https://framerusercontent.com/images/hL9jOcGkWDiOS80YwmUU4JQMyKQ.png'},
 movie:{type:ControlType.String,title:'短片',defaultValue:'https://framerusercontent.com/assets/svoF3dUAbISmvAEwGpBpqXgBWg.mp4'},
 smallMovie:{type:ControlType.String,title:'移动短片',defaultValue:'https://framerusercontent.com/assets/VUm8U4VvMX3ApaVjGWrZfavsuTY.mp4'}
})

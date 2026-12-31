import * as React from "react"
import {addPropertyControls, ControlType, RenderTarget} from "framer"
import {motion} from "framer-motion"

type Product={id:number,title:string,price:number,category:string,description:string,sheet:string}
interface Props{
 style?:React.CSSProperties
 role?:string
 title?:string
 yuan?:number
 sku?:number
 category?:string
 description?:string
 sheet?:{src:string}|string
 emblem?:string
 shopName?:string
}
const ink='#112f53'
const row:React.CSSProperties={display:'flex',alignItems:'center',gap:12}
const button:React.CSSProperties={border:0,background:'none',cursor:'pointer',color:ink,font:'inherit',padding:0,display:'inline-flex',justifyContent:'center',alignItems:'center',gap:6,whiteSpace:'nowrap'}
const main:React.CSSProperties={...button,color:'white',background:ink,borderRadius:32,padding:'12px 22px',fontWeight:600,fontSize:15}
const type:React.CSSProperties={color:ink,fontFamily:'"DM Sans","PingFang SC","Microsoft YaHei",sans-serif',fontSize:15,boxSizing:'border-box',lineHeight:1.5}
function send(name:string,data:any){window.dispatchEvent(new CustomEvent('dq-'+name,{detail:data}))}
function pic(p:Product,w:number|string){
 const tile=(p.id-1)%9
 return <div role="img" aria-label={p.title} style={{aspectRatio:'1',width:w,flexShrink:0,backgroundImage:'url('+p.sheet+')',backgroundSize:'300% 300%',backgroundPosition:(tile%3)*50+'% '+Math.floor(tile/3)*50+'%',borderRadius:14}}/>
}
function Bag(){
 return <svg width="20" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round"><path d="M4 7h16l1 14H3L4 7zm4 2V6a4 4 0 1 1 8 0v3"/></svg>
}
function Tile({p}:{p:Product}){
 const [added,set]=React.useState(false)
 const timer=React.useRef<any>(null)
 React.useEffect(()=>{
   const feed=()=>send('register',p)
   feed()
   window.addEventListener('dq-refresh',feed)
   return ()=>{window.removeEventListener('dq-refresh',feed); clearTimeout(timer.current)}
 },[p.id,p.title,p.price,p.sheet,p.category,p.description])
 return <motion.article initial={false} whileHover={{y:-4}} style={{width:'100%',position:'relative',containerType:'inline-size'} as any}>
    <button style={{...button,display:'block',textAlign:'left',width:'100%',whiteSpace:'normal'}} onClick={()=>send('pick',p.id)}>
      <div style={{borderRadius:15,overflow:'hidden',background:'#e7f2fb'}}><motion.div whileHover={{scale:1.05}} transition={{duration:.45}}>{pic(p,'100%')}</motion.div></div>
      <div style={{fontSize:'clamp(13px,6cqw,18px)',fontWeight:600,margin:'14px 0 4px'}}>{p.title}</div>
      <div style={{fontSize:17,fontWeight:600,color:'#164886'}}>¥{p.price/100}</div>
    </button>
    <motion.button aria-label={'加购'+p.title} style={{...button,position:'absolute',right:10,top:10,background:'white',borderRadius:50,height:35,width:added?65:35,fontSize:13,boxShadow:'0 2px 16px #1231'}} whileTap={{scale:.91}} onClick={()=>{send('add',p.id);set(true);clearTimeout(timer.current);timer.current=setTimeout(()=>set(false),1300)}}>{added?'已加购':<Bag/>}</motion.button>
 </motion.article>
}
function Counter({badge,name}:{badge:string,name:string}){
 const [mode,view]=React.useState(''),[query,search]=React.useState(''),[group,filter]=React.useState('全部'),[id,pick]=React.useState(0)
 const [bag,save]=React.useState<Record<number,number>>({})
 const [products,load]=React.useState<Record<number,Product>>({})
 const [narrow,set]=React.useState(false)
 const dialog=React.useRef<HTMLDialogElement>(null),bar=React.useRef<HTMLDivElement>(null)
 const change=(n:number,k:number)=>save(last=>({...last,[n]:Math.min(99,Math.max(0,(last[n]||0)+k))}))
 function open(n:number){pick(n);view('商品详情')}
 function list(newest=false){search('');filter('全部');view(newest?'本季新品':'全部商品')}
 React.useEffect(()=>{
  const events:any={
   register:(e:any)=>load(last=>({...last,[e.detail.id]:e.detail})),
   add:(e:any)=>change(e.detail,1),
   pick:(e:any)=>open(e.detail),
   browse:(e:any)=>list(e.detail),
   request:()=>send('refresh',true)
  }
  const ro=new ResizeObserver(([e])=>set(e.contentRect.width<740))
  ro.observe(bar.current!)
  for(const n of Object.keys(events))window.addEventListener('dq-'+n,events[n])
  send('refresh',true)
  return ()=>{for(const n of Object.keys(events))window.removeEventListener('dq-'+n,events[n]);ro.disconnect()}
 },[])
 React.useEffect(()=>{send('items',products)},[products])
 React.useEffect(()=>{
  send('modal',!!mode)
  if(mode){dialog.current?.showModal();if(dialog.current)dialog.current.scrollTop=0}
  else dialog.current?.close()
 },[mode])
 const items=Object.values(products)
 const visible=items.filter(p=>(mode!=='本季新品'||p.id>9)&&(group==='全部'||group===p.category)&&(p.title+p.category).toLowerCase().includes(query.trim().toLowerCase()))
 const basket=items.filter(p=>bag[p.id]>0)
 const count=basket.reduce((s,p)=>s+bag[p.id],0)
 const current=products[id]
 return <>
  <div ref={bar} style={{...row,maxWidth:1540,width:'89%',height:narrow?68:80,margin:'0 auto',justifyContent:'space-between'}}>
    <button style={{...button,gap:10}} onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>
     <img width={narrow?39:47} src={badge} style={{borderRadius:'100%'}} alt="东北大学校徽"/>
     <div style={{textAlign:'left'}}><div style={{fontFamily:'"Ma Shan Zheng",KaiTi,serif',fontSize:narrow?23:28,lineHeight:1.15,letterSpacing:2}}>{name}</div><div style={{fontSize:narrow?8:9,fontWeight:700,letterSpacing:1.25}}>DONGQIN IMPRESSION</div></div>
    </button>
    <div style={{...row,gap:narrow?15:36,fontSize:narrow?13:15}}>
      {!narrow&&<button style={{...button,fontWeight:700}} onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>首页</button>}
      <button style={button} onClick={()=>list()}>全部商品</button>
      {!narrow&&<button style={button} onClick={()=>list(true)}>本季新品</button>}
    </div>
    <button aria-label="购物袋" style={{...button,gap:8}} onClick={()=>view('购物袋')}><Bag/>{!narrow?'购物袋 ':''}{count}</button>
  </div>
  <dialog ref={dialog} onCancel={()=>view('')} onClick={e=>{if(e.target===dialog.current)view('')}} style={{...type,background:'white',margin:'auto',padding:0,borderRadius:22,width:'min(94vw,540px)',maxHeight:'88dvh',border:0,boxShadow:'0 0 0 100vmax #091f404d,0 22px 90px #09264642',overscrollBehavior:'contain'}}>
   <div style={{display:'grid',gap:17,padding:narrow?18:28}}>
    <div style={{...row,justifyContent:'space-between'}}><strong style={{fontSize:23}}>{mode}</strong><button style={button} onClick={()=>view('')}>关闭</button></div>
    {mode==='商品详情'&&current&&<>
     <div style={{margin:'auto'}}>{pic(current,'min(58vw,270px)')}</div>
     <b style={{fontSize:18}}>{current.title}　¥{current.price/100}</b>
     <div style={{lineHeight:1.85,color:'#526579'}}>{current.description}</div>
     <div style={row}><button style={{...button,flex:1}} onClick={()=>list()}>继续挑选</button><button style={main} onClick={()=>{change(id,1);view('购物袋')}}>加入购物袋</button></div>
    </>}
    {['全部商品','本季新品'].includes(mode)&&<>
      <input placeholder="搜索商品名称或分类" aria-label="搜索" value={query} onChange={e=>search(e.target.value)} style={{border:'1px solid #cbd7e3',fontSize:16,padding:12,borderRadius:10,width:'100%',boxSizing:'border-box'}}/>
      <div style={{...row,flexWrap:'wrap',gap:9}}>{['全部',...Array.from(new Set(items.map(p=>p.category)))].map(n=><button key={n} onClick={()=>filter(n)} style={{...button,fontSize:13,color:n===group?'#1758a5':'#5c6b7a',fontWeight:n===group?700:400}}>{n}</button>)}</div>
      {visible.map(p=><button key={p.id} onClick={()=>open(p.id)} style={{...button,gap:12,textAlign:'left',whiteSpace:'normal'}}>{pic(p,64)}<b style={{flex:1}}>{p.title}</b>¥{p.price/100}</button>)}
      {!visible.length&&<div>没有找到相符的文创，换个关键词试试。</div>}
    </>}
    {mode==='购物袋'&&<>
     {!count&&<button style={main} onClick={()=>list()}>去挑选文创</button>}
     {basket.map(p=><div key={p.id} style={row}>{pic(p,55)}<div style={{flex:1}}>{p.title}<br/>¥{p.price/100}</div>
       <button style={button} aria-label="减少数量" onClick={()=>change(p.id,-1)}>−</button>{bag[p.id]}<button aria-label="增加数量" style={button} onClick={()=>change(p.id,1)}>＋</button>
     </div>)}
     {!!count&&<><b>合计　¥{basket.reduce((s,p)=>s+p.price*bag[p.id],0)/100}</b>
     <button style={main} onClick={()=>view('确认订单')}>模拟结算</button></>}
    </>}
    {mode==='确认订单'&&<>
      <div>东秦印象 · 校园文创自提点</div>
      {basket.map(p=><div key={p.id}>{p.title} × {bag[p.id]}　¥{bag[p.id]*p.price/100}</div>)}
      <button style={main} onClick={()=>{save({});view('模拟下单成功')}}>确认模拟支付　¥{basket.reduce((s,p)=>s+p.price*bag[p.id],0)/100}</button>
    </>}
    {mode==='模拟下单成功'&&<button style={main} onClick={()=>view('')}>返回商店</button>}
    <small style={{color:'#65768a'}}>Framer 交互演示 · 不会实际扣款或生成校内订单</small>
   </div>
  </dialog>
 </>
}
/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 300
 */
export default function Market(props:Props){
 const {style,role,sku=1,title='',category='',description='',yuan=0,shopName='东秦印象',emblem='',sheet}=props
 const src=typeof sheet==='string'?sheet:sheet?.src||''
 return <div style={{...type,width:'100%',...style}}>
  {role==='card'?<Tile p={{id:sku,title,price:Math.round(yuan*100),sheet:src,category,description}}/>:<Counter badge={emblem} name={shopName}/>}
 </div>
}
addPropertyControls(Market,{
 role:{type:ControlType.Enum,options:['nav','card'],optionTitles:['导航与购物袋','商品卡片'],defaultValue:'nav'},
 shopName:{type:ControlType.String,defaultValue:'东秦印象',hidden:p=>p.role==='card'},
 emblem:{type:ControlType.String,hidden:p=>p.role==='card'},
 title:{type:ControlType.String,hidden:p=>p.role!=='card'},
 sku:{type:ControlType.Number,min:1,step:1,hidden:p=>p.role!=='card'},
 yuan:{type:ControlType.Number,min:0,hidden:p=>p.role!=='card'},
 description:{type:ControlType.String,displayTextArea:true,hidden:p=>p.role!=='card'},
 category:{type:ControlType.String,hidden:p=>p.role!=='card'},
 sheet:{type:ControlType.ResponsiveImage,hidden:p=>p.role!=='card'}
})

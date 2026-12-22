import {useState,useEffect,useRef,useId,type ReactNode} from 'react'
import {MotionConfig,motion} from 'framer-motion'
import {ArrowRightLeft,RefreshCw,Package,ShoppingBag,Truck,Layers,ChartNoAxesColumn,Calculator,List,Plus,Minus,Trash2,Copy,Check,ChevronDown,SlidersHorizontal,Coins,ClipboardPlus,TrendingUp,Store, type LucideIcon} from 'lucide-react'
import {num,normalize,shipping,modes,landed,pricing,evaluate} from './lib/calc'

const initial={name:'',unit:'1650',qty:'1',local:'0',free:false,weight:'200',pack:'20',fee:'0',customFee:false,margin:20,custom:'',other:'',mode:0,freight:'0',channel:0,a:'小幫手 A',b:'小幫手 B',aFee:'10',bFee:'10',fixed:'0.24',split:'80',bMode:0,cards:[false,false,false],manual:'',buffer:'2',buffered:true}
type Settings=typeof initial
type Item={name:string,qty:number,unit:number,g:number,channel:string,mode:number,c:number,price:number,custom:number|null,net:number,freight:number,share:number}
const valid=Number.isFinite
const fmt=(n:number,d=0)=>valid(n)?n.toLocaleString('zh-TW',{maximumFractionDigits:d,minimumFractionDigits:d}):'—'
const money=(n:number,s='NT$')=>valid(n)?(n<0?'-':'')+s+fmt(Math.abs(n)):'—'
const pct=(v:number)=>valid(v)?fmt(v*100,1)+'%':'—'
function useStored<T,>(key:string,defaults:T){
 const [v,set]=useState<T>(()=>{try{return JSON.parse(localStorage.getItem(key)??'null')??defaults}catch{return defaults}})
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{/* Private browsing */}},[key,v])
 return [v,set] as const
}
function Tabs({labels,value,onChange}:{labels:string[],value:number,onChange:(n:number)=>void}){
 const id=useId()
 return <div className="tabs">{labels.map((l,i)=><button key={i} aria-pressed={value===i} onClick={()=>onChange(i)}>{value===i&&<motion.i layoutId={id} transition={{type:'spring',stiffness:420,damping:34}}/>}<span>{l}</span></button>)}</div>
}
function Card({icon:Icon,title,children,side}:{icon:LucideIcon,title:string,children:ReactNode,side?:ReactNode}){
 return <section><div className="heading"><h2><Icon size={20}/>{title}</h2>{side}</div>{children}</section>
}
function Toggle({label,on,change}:{label:string,on:boolean,change:()=>void}){
 return <button role="switch" aria-checked={on} className="row toggle" onClick={change}>{label}<i/></button>
}
function Row({label,children}:{label:string,children:ReactNode}){return <div className="row"><span>{label}</span><strong>{children}</strong></div>}
function Botanical(){
 return <svg className="plant" viewBox="0 0 240 210" fill="none" stroke="currentColor" aria-hidden="true">
 <path d="M245 210 Q174 79 43 44 M200 144Q170 72 189 4 M154 100Q97 78 23 105"/>
 {[[50,47,-155,48],[87,62,-100,54],[120,78,-55,62],[163,111,163,77],[183,64,-62,71],[186,103,-16,69],[192,125,135,61],[214,160,-50,84],[96,91,146,56],[74,93,184,66]].map(([x,y,a,l],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${l/80})`}><path d="M0 0Q24 -32 80 0Q32 31 0 0ZM0 0Q35 -5 80 0"/>{Array.from({length:9},(_,j)=><path key={j} d={`M${j*6+3} -1q10 -8 17 ${-13*Math.sin((j+2)*.28)} M${j*6+3} -1q10 8 17 ${14*Math.sin((j+2)*.28)}`}/>)}</g>)}</svg>
}
function App(){
 const [s,set]=useStored('ods.settings',initial),[items,setItems]=useStored<Item[]>('ods.items',[])
 function update(p:Partial<Settings>){set(v=>({...v,...p}))}
 const [list,showList]=useState(false),[fx,showFx]=useState(false),[loading,busy]=useState(true),[live,setLive]=useState({rate:.207,time:''})
 const [toast,say]=useState(''),timer=useRef(0)
 function notify(t:string){say(t);clearTimeout(timer.current);timer.current=window.setTimeout(()=>say(''),1900)}
 async function refresh(signal?:AbortSignal){
 try{
 const r=await fetch('https://open.er-api.com/v6/latest/JPY',{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(8000)]):AbortSignal.timeout(8000),cache:'no-store'})
 const data=await r.json()
 if(!r.ok||!(data.rates.TWD>0)||!valid(data.rates.TWD)||!data.time_last_update_unix)throw Error()
 setLive({rate:data.rates.TWD,time:new Date(data.time_last_update_unix*1000).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})})
 }catch{if(!signal?.aborted)setLive({rate:.207,time:''})}finally{if(!signal?.aborted)busy(false)}
 }
 useEffect(()=>{
   const controller=new AbortController()
   const start=window.setTimeout(()=>void refresh(controller.signal),0)
   return ()=>{
     clearTimeout(start)
     controller.abort()
   }
 },[])
 const market=s.manual?num(s.manual):live.rate,mult=s.buffered?1+num(s.buffer)/100:1,quote=market>0?market*mult:NaN
 const qty=Number.isInteger(num(s.qty))&&num(s.qty)>0?num(s.qty):NaN,g=num(s.weight)*qty,unit=num(s.unit)>0?num(s.unit):NaN
 const fee=num(s.fee)<100?num(s.fee)/100:NaN
 const ships=modes.map((_,i)=>shipping(i,g,quote,num(s.freight))),ship=ships[s.mode]
 const comparison=ships.map(({cost,yen},i)=>{
   const needsWeight=i===2&&!(g>=3000)
   const amount=i===5&&!(cost>0)?NaN:cost
   return {amount,yen,needsWeight,eligible:!needsWeight&&valid(amount)}
 })
 const cheapest=Math.min(...comparison.filter(v=>v.eligible).map(v=>v.amount))
 const names=[s.a||initial.a,s.b||initial.b,'自行網購']
 const ch=s.channel,split=ch===1&&s.bMode===2,share=split?(num(s.split)>0&&num(s.split)<=100?num(s.split)/100:NaN):1
 const costs=names.map((_,i)=>landed(unit,qty,num(s.local),i===1&&!s.bMode?(num(s.fixed)>0?num(s.fixed):NaN):quote,i===0?num(s.aFee)/100:i===1&&s.bMode===1?num(s.bFee)/100:0,s.cards[i],ship.cost,num(s.pack)))
 const best=Math.min(...costs.map(v=>v.cost).filter(valid)),selected=costs[ch],c=selected.cost
 const result=pricing(c,fee,s.margin/100,share),price=result.price
 const chosen=s.custom?num(s.custom):price,test=evaluate(c,chosen,fee,share),diff=chosen-num(s.other)
 function field(key:keyof Settings,label:string,pre='',post='',hint='0'){
 const numeric=!['name','a','b'].includes(key)
 return <label>{label}<span className="input">{pre}<input aria-label={label} inputMode={numeric?'decimal':'text'} placeholder={hint} value={String(s[key])} onFocus={e=>e.target.select()} onChange={e=>{
 const v=numeric?normalize(e.target.value):e.target.value
 if(numeric&&v.includes('-'))return
 update({[key]:v,...(key==='local'?{free:false}:{})})
 }}/>{post}</span></label>
 }
 function add(){
 if(!valid(price)||!valid(test.ods))return
 setItems([...items,{name:s.name.trim()||'未命名商品',unit,qty,g,channel:names[ch],mode:s.mode,c,price,custom:s.custom?chosen:null,net:chosen*(1-fee),share,freight:ship.cost}]);notify('已加入批次清單')
 }
 const sum=(fn:(i:Item)=>number)=>items.reduce((a,i)=>a+fn(i),0)
 const weight=sum(i=>i.g),yen=sum(i=>i.unit*i.qty),combined=shipping(s.mode,weight,quote,num(s.freight)).cost
 const total=sum(i=>i.c*i.qty-i.freight)+combined,profit=sum(i=>(i.net-i.c)*i.qty+i.freight)-combined
 const summary=['一抹日常｜批次購物清單',...items.map(i=>`${i.name} × ${i.qty}｜${i.channel}｜單件成本 ${money(i.c)}｜賣價 ${money(i.custom??i.price)}｜小計 ${money(i.c*i.qty)}`),`總日幣 ${money(yen,'¥')}・總重量 ${fmt(weight)} g`,`合箱國際運費（${modes[s.mode]}）${money(combined)}`,`總成本 ${money(total)}｜總預估利潤 ${money(profit)}`].join('\n')
 async function copy(){
 try{await navigator.clipboard.writeText(summary);notify('已複製')}catch{
 const box=document.createElement('textarea');box.value=summary;document.body.append(box);box.select()
 try{notify(document.execCommand('copy')?'已複製':'複製失敗')}catch{notify('複製失敗')}finally{box.remove()}
 }}
 const status=(v:typeof test)=><span className={'status '+(!valid(v.gap)?'neutral':v.gap>=-1e-8?'good':v.profit>=0?'warn':'bad')}>{v.status}</span>
 const shippingSelect=<select aria-label="國際運費模式" value={s.mode} onChange={e=>update({mode:+e.target.value})}>{modes.map((m,i)=><option key={m} value={i}>{i<3?'HIKARINOHOUSE ':i<5?'日本郵局 ':''}{m}</option>)}</select>
 const addButton=<button className="primary" disabled={!valid(price)||!valid(test.ods)} onClick={add}><ClipboardPlus size={18}/>加入<span className="hidden sm:inline">批次</span>清單</button>
 return <MotionConfig reducedMotion="user"><header><div className="wrap row"><div className="brand whitespace-nowrap"><img src="./leaf.svg" alt=""/>一抹日常<small className="hidden sm:inline">OneDailySelect</small></div>
 <div className="rate"><button onClick={()=>showFx(!fx)} aria-expanded={fx}><ArrowRightLeft size={16}/>{s.manual?'手動':'即時'}匯率 <b>{fmt(market,4)}</b><small>{loading?'更新中':live.time||'預設'}</small><ChevronDown size={14}/></button><button aria-label="更新匯率" disabled={loading} onClick={()=>{busy(true);void refresh()}}><RefreshCw size={15} className={loading?'animate-spin':''}/></button></div></div></header>
 <main className="wrap">
 {fx&&<section className="fx"><Row label="市場即時">{fmt(live.rate,6)}</Row><p>{live.time?'ExchangeRate-API・台北時間 '+live.time:'臺銀即期賣出預設值 0.2070'}</p>
 <div className="grid2">{field('manual','手動匯率','','','留空使用市場匯率')}{field('buffer','報價緩衝','','%')}</div>
 <Toggle label={`報價匯率含 ${s.buffer}% 緩衝`} on={s.buffered} change={()=>update({buffered:!s.buffered})}/><Row label={`報價匯率（×${+mult.toFixed(6)||'—'}）`}>{fmt(quote,5)}</Row></section>}
 <div className="title"><div><h1>成本・賣價計算機</h1><button className="sub" onClick={()=>showFx(!fx)}>報價匯率 <b>{fmt(quote,5)}</b> {s.buffered?'（含 '+s.buffer+'% 緩衝）':'（無緩衝）'}<SlidersHorizontal size={14}/></button></div>
 <nav>{['試算','清單'].map((l,i)=><button key={l} aria-pressed={list===!!i} onClick={()=>showList(!!i)}>{list===!!i&&<motion.i layoutId="nav"/>}{i?<List size={17}/>:<Calculator size={17}/>}{l}{i===1&&<b>{items.length}</b>}</button>)}</nav></div>
 {!loading&&!live.time&&<p className="fallback">無法取得即時匯率，使用預設 0.2070{s.manual&&'（目前採用手動匯率）'}</p>}
 {list?<div className="columns"><Card title="批次購物清單" icon={List} side={<button disabled={!items.length} onClick={()=>{if(confirm('確定清空批次清單？'))setItems([])}}>清空</button>}>
 {!items.length&&<button className="primary" onClick={()=>showList(false)}>回到試算加入商品</button>}
 {items.map((i,n)=><article key={n}><div className="row"><b>{i.name} × {i.qty}</b><button aria-label="刪除商品" onClick={()=>setItems(items.filter((_,j)=>j!==n))}><Trash2 size={18}/></button></div><p>{i.channel}・{modes[i.mode]}・{money(i.unit,'¥')}／件・{fmt(i.g)} g</p><p>單件成本 {money(i.c)}・賣價 {money(i.custom??i.price)}</p><Row label="小計">{money(i.c*i.qty)}</Row></article>)}</Card>
 <Card title="合箱試算" icon={Package}>{shippingSelect}{s.mode===5&&field('freight','合箱運費','NT$')}<Row label="總日幣">{money(yen,'¥')}</Row><Row label="總重量">{fmt(weight)} g</Row><Row label="合箱國際運費">{money(combined)}</Row>{weight>0&&!valid(combined)&&<p>請確認重量上限與運費設定</p>}<hr/><Row label="總成本">{money(items.length?total:0)}</Row><Row label="總預估利潤">{money(items.length?profit:0)}</Row><p>以合箱運費取代各筆原運費，利潤為分成前金額。</p><button className="primary" disabled={!items.length} onClick={copy}><Copy size={18}/>複製文字摘要</button></Card></div>:
 <div className="columns"><div className="stack">
 <Card title="商品資料" icon={Package}>
 {field('name','商品名稱','','','選填，例如：角落小夥伴玩偶')}
 <div className="grid2">{field('unit','日幣單價','¥')}<div>數量（件）<div className="step"><button aria-label="減少數量" onClick={()=>update({qty:String(Math.max(1,(qty||1)-1))})}><Minus size={17}/></button><input aria-label="數量" inputMode="decimal" value={s.qty} onChange={e=>update({qty:e.target.value.normalize('NFKC').includes('-')?s.qty:normalize(e.target.value)})}/><button aria-label="增加數量" onClick={()=>update({qty:String((qty||0)+1)})}><Plus size={17}/></button></div></div>
 {field('local','日本境內運費','¥')}{field('weight','單件含盒估重','','g')}</div>
 <div className="chips">{['¥0','¥550','¥660','滿 ¥3,980 免運'].map((l,i)=><button key={l} aria-pressed={s.free?i===3:i!==3&&num(s.local)===[0,550,660][i]} onClick={()=>update({local:String([0,550,660,0][i]),free:i===3})}>{l}</button>)}</div>
 {s.free&&<p>已套用滿 ¥3,980 免運，請確認訂單符合門檻。</p>}<p>重量請含商品原盒與包材</p>
 </Card>
 <Card title="採購通路" icon={ShoppingBag} side={<small>目前通路</small>}>
 <Tabs labels={names} value={ch} onChange={channel=>update({channel})}/>
 {ch<2&&field(ch?'b':'a','小幫手名稱')}
 {ch===1&&<Tabs labels={['固定匯率','匯率＋代購費','利潤分成']} value={s.bMode} onChange={bMode=>update({bMode})}/>}
 {ch===1&&!s.bMode?field('fixed','固定匯率'):<> {ch===2&&<p>自行網購＋集運，免代購費</p>}<Row label="採用報價匯率">{fmt(quote,5)}</Row>{split?<>{field('split','ODS 利潤分成','','%')}<p>小幫手分得 {valid(share)?pct(1-share):'—'}，ODS 比例須大於 0% 且不超過 100%。</p></>:ch===0||ch===1?field(ch?'bFee':'aFee','代購費','','%'):null}</>}
 <Toggle label="海外刷卡費 1.5%" on={s.cards[ch]} change={()=>update({cards:s.cards.map((v,i)=>i===ch?!v:v)})}/>
 <Row label="等效匯率">{fmt(selected.effective,4)}</Row></Card>
 <Card title="國際運費" icon={Truck} side={<small>共 {fmt(g)} g</small>}>{shippingSelect}
 {s.mode===5&&field('freight','整批國際運費','NT$')}
 <p>{['依實重每公斤 NT$250','最低 1 公斤，未滿 3 公斤加收 NT$100 派件費。小包裹容易虧損，建議合箱。','每公斤 NT$180，需湊滿 3kg','直寄台灣・第 1 地帶 2026，限 2kg','直寄台灣・第 1 地帶 2026，限 3kg。日本郵局公告 2027/2/1 起調整費率','依整批金額分攤'][s.mode]}</p>
 <Row label={valid(ship.cost)?'計費重量 '+fmt(ship.tier)+' g':'請確認重量與運費設定'}>{ship.yen>0&&money(ship.yen,'¥')+' ／ '}{money(ship.cost)}</Row>
 <details><summary>國際運費比一比</summary>
 {comparison.map(({amount,yen,needsWeight,eligible},i)=><Row key={i} label={modes[i]}>
   {needsWeight?'需湊滿 3kg ・ ':eligible&&amount===cheapest?'最低 ・ ':''}
   {yen>0&&money(yen,'¥')+' ／ '}{money(amount)}
 </Row>)}</details></Card>
 <Card title="包材與手續費" icon={Layers}>{field('pack','台灣分寄包材費（每件）','NT$')}<div>平台／金流手續費</div><div className="chips">{['0% 匯款／官網','2.5% 刷卡','7.5% 蝦皮','自訂'].map((l,i)=><button key={l} aria-pressed={s.customFee?i===3:s.fee===['0','2.5','7.5'][i]} onClick={()=>update({fee:['0','2.5','7.5',s.fee][i],customFee:i===3})}>{l}</button>)}</div>{s.customFee&&field('fee','自訂手續費','','%')}</Card>
 <Card title="目標毛利率" icon={TrendingUp} side={<strong>{s.margin}%</strong>}><input type="range" aria-label="目標毛利率" min="5" max="50" value={s.margin} onChange={e=>update({margin:+e.target.value})}/><div className="chips">{[15,20,25,30].map(m=><button key={m} aria-pressed={s.margin===m} onClick={()=>update({margin:m})}>{m}%</button>)}</div></Card>
 </div>
 <div className="stack results">
 <section className="hero" aria-live="polite"><Botanical/><div className="row"><h2><TrendingUp size={20}/>建議賣價</h2>{status(result)}</div>
 <button className="price" disabled={!valid(price)} onClick={()=>{update({custom:String(price)});notify('已填入自訂賣價')}}><small>NT$</small><motion.b key={price} initial={{opacity:.4}} animate={{opacity:1}}>{fmt(price)}</motion.b><Copy size={17}/></button>
 <div className="metrics"><div>單件到台成本<b>{money(c)}</b></div><div>單件淨利<b>{money(result.profit)}</b></div><div>毛利率<b>{pct(result.margin)}</b></div></div>
 {split&&<Row label="ODS 分得">{money(result.ods)}</Row>}
 <div className="prices">{[result.min,result.psych].map((p,i)=><button key={i} disabled={!valid(p)} onClick={()=>{update({custom:String(p)});notify('已填入自訂賣價')}}>{i?'推薦心理價':'保底進位價'}<b>{valid(p)?<>{money(p)}<Copy size={14}/></>:i&&valid(result.min)?<small>—（沿用保底價）</small>:'—'}</b></button>)}</div>
 <p>{valid(price)?!valid(result.psych)?'無符合底線的較低 X90 價，沿用保底進位價。':'點選價格帶入自訂賣價。':'請確認商品資料與匯率，手續費加目標毛利率須低於 100%。'}</p>
 {fee>0&&<p>保底進位價未含平台費，請確認扣費後淨利。</p>}
 <div className="desktopAdd">{addButton}</div>
 </section>
 <Card title="三通路比價" icon={ChartNoAxesColumn} side={<small>點選切換通路</small>}><div className="compare">{costs.map((v,i)=><button key={i} aria-pressed={ch===i} onClick={()=>update({channel:i})}>
 <b>{names[i]}</b><strong>{money(v.cost)}</strong><small>總計 {money(v.total)}</small>{v.cost===best&&valid(best)?<em><Check size={13}/>最划算</em>:<small>{valid(v.cost)?'比最划算多 '+money(v.cost-best):'—'}</small>}</button>)}</div></Card>
 <Card title="單件成本拆解" icon={Coins} side={<small>{names[ch]}</small>}>
 <div className="bar">{selected.parts.map((p,i)=><i key={i} className={'tone'+i} style={{width:c?p/c*100+'%':0}}/>)}</div>
 {['商品成本','代購費','海外刷卡費','日本境內運費','國際運費','台灣包材'].map((l,i)=>i===2&&!s.cards[ch]?null:<div className="row" key={l}><span><i className={'dot tone'+i}/>{l}</span><b>{money(selected.parts[i])}</b></div>)}
 <hr/><Row label="單件到台完整成本 C">{money(c)}</Row><Row label={'總成本（'+fmt(qty)+' 件）'}>{money(selected.total)}</Row>
 <Row label="ODS 利潤底線">{money(result.floor)}</Row><Row label="保底價">{money(result.base)}</Row></Card>
 <Card title="自訂賣價試算" icon={Calculator} side={status(test)}>{field('custom','想賣的台幣價','NT$','',fmt(price))}
 <Row label="單件淨利">{money(test.profit)}</Row><Row label="毛利率">{pct(test.margin)}</Row><Row label="投資報酬率 ROI">{pct(test.roi)}</Row>{split&&<Row label="ODS 分得">{money(test.ods)}</Row>}<Row label={test.gap<0?'距底線還差':'高於底線'}>{money(Math.abs(test.gap))}</Row></Card>
 <Card title="同業含運價比較" icon={Store}>{field('other','同業最低含運價','NT$','','選填')}<p>以{s.custom?'自訂':'建議'}賣價 {money(chosen)} 比較</p>{valid(diff)&&num(s.other)>0&&<><Row label={diff===0?'同價':diff>0?'較貴':'較便宜'}>{money(Math.abs(diff))}（{pct(Math.abs(diff)/num(s.other))}）</Row><p>{diff<=-20?'比同業便宜 '+money(-diff)+'，可主打價格優勢':diff<20?'與同業接近，可主打現貨速度／出貨保障':'比同業貴 '+money(diff)+'，仍可上架但須標注價格風險；售價不可為了追同業而破底線'}
 {test.gap < -1e-8&&<strong className="block">此價格{test.profit<0?'會虧損':'低於 ODS 底線'}，不建議為了比同業便宜而破底線。</strong>}</p></>}</Card>
 </div>
 <div className="summary"><div><small>單件到台成本 C</small><b>{money(c)}</b></div><div><small>建議賣價</small><b>{money(price)}</b></div>{status(result)}{addButton}</div>
 </div>}
 </main>{toast&&<motion.div role="status" className="toast" initial={{opacity:0}} animate={{opacity:1}}>{toast}</motion.div>}</MotionConfig>
}
export default App

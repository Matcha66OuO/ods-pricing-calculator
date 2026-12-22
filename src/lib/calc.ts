export const normalize = (s:string) => s.normalize('NFKC').replace(/[,，\s]/g,'')
export function num(s:string){
  const v=normalize(s)
  return /^(?:\d+\.?\d*|\.\d+)$/.test(v) && +v<=1e12 ? +v : NaN
}
export const modes=['快遞倉（合箱）','快遞倉（單獨寄）','集運倉（滿 3kg）','ePacket Light','EMS','自訂國際運費']
const ems=[[500,1450],[600,1600],[700,1750],[800,1900],[900,2050],[1000,2200],[1250,2500],[1500,2800],[1750,3100],[2000,3400],[2500,3900],[3000,4400]]
export function shipping(mode:number,g:number,rate:number,custom:number){
  let tier=g, yen=0, cost=NaN
  if(g>0){
    if(mode===0) cost=g*.25
    if(mode===1){tier=Math.max(1000,g); cost=tier*.25+(g<3000?100:0)}
    if(mode===2) cost=g*.18
    if(mode===3 && g<=2000){tier=Math.ceil(g/100)*100; yen=620+tier}
    if(mode===4 && g<=3000) [tier,yen]=ems.find(([w])=>w>=g)!
    if(yen) cost=yen*rate
    if(mode===5) cost=custom
  }
  return {tier,yen,cost}
}
export const floorFor=(c:number)=>c>=250?Math.max(40,c*.1):Math.max(30,c*.15)
export const ceil10=(n:number)=>Math.ceil((n-1e-8)/10)*10
export function evaluate(c:number,p:number,fee:number,share:number){
  const profit=p*(1-fee)-c, ods=profit*share, gap=ods-floorFor(c)
  return {profit,ods,gap,margin:p>0?profit/p:NaN,roi:c>0?profit/c:NaN,
    status:!Number.isFinite(gap)?'—':gap>=-1e-8?'守住底線':profit>=0?'低於底線（仍有賺）':'虧損'}
}
export function pricing(c:number,fee:number,margin:number,share:number){
  const floor=floorFor(c), base=c+floor/share, min=ceil10(base)
  const lower=min-min%100-10
  const candidate=min%100===90?min:min%100<=10?lower:NaN
  const psych=evaluate(c,candidate,fee,share).gap>=-1e-8?candidate:NaN
  const target=1-fee-margin>0?c/(1-fee-margin):NaN
  const price=Math.max(min,ceil10(target))
  return {floor,base,min,psych,price,...evaluate(c,price,fee,share)}
}
export function landed(unit:number,qty:number,local:number,rate:number,agent:number,card:boolean,freight:number,pack:number){
  const goods=unit*rate, domestic=local*rate/qty, service=(goods+domestic)*agent
  const swipe=card?(goods+domestic+service)*.015:0
  const parts=[goods,service,swipe,domestic,freight/qty,pack]
  const cost=parts.reduce((a,b)=>a+b,0)
  return {parts,cost,total:cost*qty,effective:rate*(1+agent)*(card?1.015:1)}
}

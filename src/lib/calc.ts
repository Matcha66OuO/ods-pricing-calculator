export const normalize = (s:string) => s.normalize('NFKC').replace(/[,，\s]/g,'')
export function num(s:string){
  const v=normalize(s)
  return /^(?:\d+\.?\d*|\.\d+)$/.test(v) && +v<=1e12 ? +v : NaN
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

export function quote(goods: number, freight: number) {
  const cost = goods + freight + 20
  const { min, psych } = pricing(cost, 0, 0.2, 1)
  return { goods, freight, cost, min, suggested: Number.isFinite(psych) ? psych : min }
}

export function compare(price: string, weight: string, rate: number) {
  const yen = num(price)
  const grams = weight.trim() ? num(weight) : 200
  const valid = yen > 0 && grams > 0
  const freight = valid ? grams / 1000 * 250 : NaN
  const a = quote(valid ? yen * rate * 1.1 : NaN, freight)
  const b = quote(valid ? yen * 0.24 : NaN, freight)
  // Ignore floating-point noise at the break-even rate.
  const difference = valid && Math.abs(rate * 1.1 - 0.24) < 1e-14 ? 0 : b.goods - a.goods
  return { a, b, difference }
}

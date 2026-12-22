import { useEffect, useRef, useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import { ChevronDown, Check, Truck, Weight, Tag, ShoppingBag, ShoppingBasket } from 'lucide-react'
import { compare, num, type quote } from './lib/calc'

const key = 'ods.calc.v2'
const defaults = { price: '1650', weight: '', manual: '', buffer: true }
type Settings = typeof defaults

function readSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved && typeof saved.price === 'string' && typeof saved.weight === 'string'
      && typeof saved.manual === 'string' && typeof saved.buffer === 'boolean') {
      const { price, weight, manual, buffer } = saved
      return { price, weight, manual, buffer }
    }
  } catch { /* Storage may be disabled. */ }
  return defaults
}

function useMarket() {
  const [market, setMarket] = useState({ rate: 0.207, status: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    let active = true
    async function load() {
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/JPY', { signal: controller.signal })
        if (!response.ok) throw Error()
        const rate = (await response.json()).rates?.TWD
        if (!Number.isFinite(rate) || rate <= 0) throw Error()
        if (active) setMarket({ rate, status: 'live' })
      } catch {
        if (active) setMarket({ rate: 0.207, status: 'fallback' })
      } finally {
        clearTimeout(timeout)
      }
    }
    void load()
    return () => { active = false; controller.abort(); clearTimeout(timeout) }
  }, [])
  return market
}

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
function amount(value: number) {
  return value > 0 && value < 0.005 ? '<0.01' : format.format(value)
}

function Money({ value }: { value: number }) {
  if (!Number.isFinite(value)) return <span>—</span>
  const digits = amount(value)
  return <motion.span className={digits.length > 8 ? 'money long' : 'money'} key={digits}
    initial={{ opacity: 0.65, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
    <small>NT$</small>{digits}
  </motion.span>
}

function Helper({ id, result, savings }: {
  id: 'A' | 'B'
  result: ReturnType<typeof quote>
  savings: number
}) {
  const Icon = id === 'A' ? ShoppingBag : ShoppingBasket
  return <article className={savings > 0 ? 'winner' : ''}>
    <div className="top">
      <h2><Icon size={20}/>小幫手 {id}</h2>
      {savings > 0 && <motion.strong className={amount(savings).length > 9 ? 'badge long' : 'badge'} initial={{ scale: 0.7 }} animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 18 }}>
        <Check size={14}/>較省 NT${amount(savings)}
      </motion.strong>}
    </div>
    <p>{id === 'A' ? '即時匯率＋代購費 10%' : '固定匯率 0.24'}</p>
    <div className="total">總成本<div><Money value={result.cost}/></div></div>
    <div className="row">不虧底價<Money value={result.min}/></div>
    <div className="row suggested">建議售價<Money value={result.suggested}/></div>
    <div className="details">
      <div className="row">商品<Money value={result.goods}/></div>
      <div className="row">快遞倉運費<Money value={result.freight}/></div>
    </div>
  </article>
}

export default function App() {
  const [settings, setSettings] = useState(readSettings)
  const { price, weight, manual, buffer } = settings
  const update = (change: Partial<Settings>) => setSettings(old => ({ ...old, ...change }))
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(settings)) } catch { /* Session only. */ }
  }, [settings])

  const market = useMarket()
  const custom = num(manual) > 0
  const rate = (custom ? num(manual) : market.rate) * (buffer ? 1.02 : 1)
  const { a, b, difference } = compare(price, weight, rate)
  const popover = useRef<HTMLDivElement>(null)

  return <MotionConfig reducedMotion="user"><main>
    <header>
      <div className="brand"><img src="./leaf.svg" alt=""/><div>一抹日常<span>OneDailySelect</span></div></div>
      <button className="pill" popoverTarget="exchange">
        <i data-status={custom ? 'manual' : market.status}/>{custom ? '手動' : 'JPY / TWD'} <b>{rate.toFixed(4)}</b><ChevronDown size={14}/>
      </button>
      <div popover="auto" id="exchange" ref={popover}>
        <div className="row">即時匯率 <b>{market.rate.toFixed(4)}</b></div>
        <label>手動匯率<input inputMode="decimal" placeholder="留空使用即時匯率" value={manual}
          onChange={e => update({ manual: e.target.value })}/></label>
        {manual && !custom && <p>請輸入正數，目前使用預設匯率</p>}
        <button className="row" role="switch" aria-checked={buffer} onClick={() => update({ buffer: !buffer })}>匯率緩衝 +2%<i/></button>
        <button className="done" onClick={() => popover.current?.hidePopover()}>完成</button>
      </div>
    </header>
    {!custom && market.status === 'fallback' && <aside>即時匯率暫時無法取得，採用備用匯率 0.2070</aside>}
    <div className="intro">
      <div><span>PRICING CALCULATOR</span><h1>成本與售價試算</h1></div>
      <img src="./fuji.svg" alt=""/>
    </div>
    <section className="inputs">
      <label><span><Tag size={17}/>日幣原價</span>
        <div className="field">¥<input inputMode="decimal" value={price} placeholder="0" onChange={e => update({ price: e.target.value })}/></div>
      </label>
      <div className="weight">
        <label><span><Weight size={17}/>重量</span>
          <div className="field"><input inputMode="decimal" value={weight} placeholder="預估 200g" onChange={e => update({ weight: e.target.value })}/>{weight && 'g'}</div>
        </label>
        <div className="chips">{[100,200,300,500].map(g =>
          <button key={g} aria-pressed={num(weight) === g} onClick={() => update({ weight: String(g) })}>{g}g</button>)}</div>
      </div>
    </section>
    <section className="comparison" aria-live="polite">
      {difference === 0 && <div className="tie">兩者相同</div>}
      <Helper id="A" result={a} savings={difference}/>
      <Helper id="B" result={b} savings={-difference}/>
    </section>
    <footer><Truck size={16}/>HIKARINOHOUSE 快遞倉 · NT$250/kg</footer>
  </main></MotionConfig>
}

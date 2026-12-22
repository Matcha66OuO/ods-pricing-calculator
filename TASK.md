# TASK: 一抹日常｜OneDailySelect (ODS) 成本・賣價計算機（全新網頁 App）

Build a brand-new, polished, mobile-first standalone React + Vite + Tailwind v4 + Framer Motion + Lucide app in this directory.
The project scaffold already exists (Vite react-ts). Tailwind v4 (@tailwindcss/vite), framer-motion and lucide-react are already installed. Do not add a CDN.
All UI text must be Traditional Chinese (zh-Hant, Taiwan wording). Set <html lang="zh-Hant">, title「一抹日常 ODS｜成本・賣價計算機」.

## Design bar (VERY IMPORTANT)
The owner rejected plain/basic UIs ("不要再給我這麼陽春的東西了"). Target: a refined mainstream consumer fintech / boutique Japanese select-shop feel (think Wise + Notion + a Japanese select shop).
- Warm ivory canvas background #FAF8F5; deep matcha forest green #1F4E3D / #2E6B52 primary accents; soft matcha tints (#E8F0EA-ish), warm neutrals, a subtle warm gold/amber accent for highlights is OK.
- Crisp elevated white cards, rounded-2xl, subtle borders (#EAE5DD-ish) and soft shadows.
- Numbers: tabular-nums everywhere (font-variant-numeric), money formatted with thousands separators: NT$1,804, ¥8,250.
- Header: brand row「一抹日常｜OneDailySelect」+ title, small live-rate chip (即時匯率 0.xxxx, updated time, refresh button).
- Tactile segmented controls / pill tabs (animated indicator with Framer Motion), nice switches/toggles, quick-pick chips.
- Smooth micro-interactions: result numbers animate/transition, button press scale, copy toast. Respect prefers-reduced-motion.
- Sticky mobile summary bar at the bottom of phone screens (390×844): shows 單件到台成本 C, 建議賣價, and a status pill, plus an「加入清單」button. Must not cover content (add bottom padding). Hide or adapt on desktop.
- Desktop 1280×800: a well-composed two-column layout (inputs left, results/comparison right, results sticky), max width ~1200px, not a stretched mobile column.
- Mobile: single column, comfortable tap targets (≥44px), numeric inputs use inputmode="decimal", no horizontal scroll, no overlapping elements, readable contrast.
- Use a good system font stack incl. "PingFang TC", "Noto Sans TC", "Microsoft JhengHei". No external fonts.
- Include a tasteful inline SVG favicon (matcha leaf / simple) in public/.

## Inputs & sections

### 0. 匯率 (live JPY/TWD)
- Fetch client-side https://open.er-api.com/v6/latest/JPY (CORS allowed), take rates.TWD as the market rate. Graceful fallback on failure: 臺銀即期賣出 0.2070 (show a small note 「無法取得即時匯率，使用預設 0.2070」).
- ODS 報價匯率 = 即期 × 1.02 buffer (editable buffer %, default 2%). Default fallback buffered = 0.21114.
- Show: 市場即時 0.xxxxxx (source + update time converted to Asia/Taipei), 報價匯率（×1.02）0.xxxxx. Provide a toggle「報價匯率含 2% 緩衝」default ON.
- The user can manually override the 即時匯率. Persist manual override in localStorage.
- "即時匯率" used by helper modes below = the 報價匯率 (buffered, if buffer ON) unless overridden; label clearly which number is used.

### 1. 採購通路（兩家小幫手＋自行網購）
Three channels, each with editable settings, persisted to localStorage:
- **小幫手 A**: name editable (default「小幫手 A」). Mode「即時匯率＋代購費 %」: 代購費 default 10% (editable). Optional toggle 海外刷卡費 1.5% (default off). Show 等效匯率 = 即時匯率 × (1 + 代購費%) × (1 + 刷卡費 if on), 4 decimals, e.g. 0.21114×1.10 = 0.2323.
- **小幫手 B**: name editable (default「小幫手 B」). Default mode「固定匯率」0.24 (editable). Mode selector with 3 modes:
  1. 固定匯率 (rate editable)
  2. 即時匯率＋代購費 % (fee editable, default 10%)
  3. 利潤 8:2 分成 (ODS 80% / 小幫手 20%, editable shares): cost uses 即時匯率 with no fee; profit is split, so ODS 分得 = 利潤 × 80%, and the floor is compared against ODS 分得 (required total profit = floor / 0.8).
  Also optional 海外刷卡費 1.5% toggle for B.
- **自行網購＋集運**: no fee, no split. Uses 即期 × 1.02 (報價匯率) + optional 海外刷卡費 1.5% toggle.
- A segmented control to pick the「目前通路」used for the detailed cost breakdown & selling price. Changing it animates.
- **三通路並排比價卡**: compute per-unit landed cost and total cost for all three channels; highlight the cheapest with a「最划算」badge, and show for the others「比最划算多 NT$xx」. Tapping a card selects that channel.

### 2. 商品資料
- 商品名稱 (optional), 日幣單價 ¥, 數量 (件, default 1, stepper), 日本境內運費 ¥ (default 0; quick chips: 0 / ¥550 / ¥660 / 滿¥3,980免運 → sets 0 with a note), 單件含盒估重 g (default 200; hint「重量請含商品原盒與包材」).
- 日本境內運費 is split across the quantity (per unit = total / qty).

### 3. 國際運費模式 (segmented / select)
Weight for intl = 單件含盒估重 × 數量 (for the whole shipment of this item).
1. HIKARINOHOUSE 快遞倉（合箱）: NT$250/kg × actual weight (DEFAULT)
2. HIKARINOHOUSE 快遞倉（單獨寄）: 未滿 1kg 按最低 1kg 計 NT$250; if total < 3kg add 派件費 NT$100. (Show a small warning that single small parcels can lose money; suggest 合箱.)
3. HIKARINOHOUSE 集運倉（滿 3kg）: NT$180/kg actual weight (note: 需湊滿 3kg)
4. 日本郵局 ePacket Light（直寄台灣・第1地帶 2026）: 100g ¥720, then +¥100 per 100g up to 2kg (200g ¥820, 300g ¥920, 400g ¥1,020, 500g ¥1,120, ... 1kg ¥1,620, 2kg ¥2,620). Round weight UP to next 100g tier. Convert ¥ with 報價匯率.
5. 日本郵局 EMS（直寄台灣・第1地帶 2026）: 500g ¥1,450, 600g ¥1,600, 700g ¥1,750, 800g ¥1,900, 900g ¥2,050, 1kg ¥2,200, 1.25kg ¥2,500, 1.5kg ¥2,800, 1.75kg ¥3,100, 2kg ¥3,400, 2.5kg ¥3,900, 3kg ¥4,400 (if <500g use 500g tier). Note「日本郵局公告 2027/2/1 起調整費率」. Convert with 報價匯率.
6. 自訂國際運費（NT$，total for the shipment）
Show the computed intl shipping (¥ and/or NT$) and the billed weight tier.
Also provide a compact「國際運費比一比」mini table/list of all modes' NT$ for the current weight, cheapest highlighted (optional but nice).

### 4. 包材與手續費
- 台灣分寄包材費 NT$ per unit (default 20, editable).
- 平台／金流手續費 % of selling price: chips 0% 匯款/官網 (default) / 2.5% 刷卡 / 7.5% 蝦皮 / 自訂.
- Platform fee is part of selling: net revenue per unit = P × (1 − fee%).

### 5. 成本拆解 → 單件到台完整成本 C
Clear breakdown for the selected channel, per unit: 商品成本, 代購費, 海外刷卡費 (if on), 日本境內運費, 國際運費, 台灣包材 → 單件到台完整成本 C; plus 總成本 for quantity.
Optional visual: stacked proportion bar of cost components.

### 6. 建議賣價 & ODS 底線檢核
- 目標毛利率 slider (range ~5–50%) + quick chips 15% / 20% / 25% / 30% (default 20%). Target price by margin: P = C / (1 − fee% − 目標毛利率) (guard if denominator ≤ 0).
- ODS 利潤底線: if C ≥ 250 → floor = max(40, 10% × C); if C < 250 (小物) → floor = max(30, 15% × C).
- Required ODS profit depends on channel: if channel mode is 利潤 8:2 分成 → required total profit = floor / ODS share (0.8); otherwise required = floor.
- Profit per unit at price P = P × (1 − fee%) − C. ODS 分得 = profit × ODS share (1 unless split mode).
- 保底價 = C + required total profit; **保底進位價** = ceil to NT$10 (guard floating point so exact multiples of 10 don't jump).
- **推薦心理價 X90**: from 保底進位價, if it ends in 00 or 10, check the next lower X90 (保底進位價 − 10/−20); recommend X90 only if ODS 分得 at that price still meets floor. Otherwise show the 保底進位價 as is, with a note.
- 建議賣價 = max(保底進位價, ceil-to-10 of target-margin price); if it ends 00/10 and X90 below still ≥ required and ≥ target, X90 may be shown as 心理價 alternative. Display 建議賣價 prominently, with 保底進位價 and 推薦心理價 beside it. Show expected 單件淨利 and 毛利率 at 建議賣價. Also show ODS 分得 when split mode.
- Tap a price chip to copy that price to the 自訂賣價 field.

### 7. 自訂賣價試算
- Input 想賣的台幣價. Live: 單件淨利 NT$, 毛利率 %, ROI % (= 淨利 / C), and for split mode ODS 分得. Status light: 🟢 守住底線 / 🟡 低於底線（仍有賺） / 🔴 虧損. Show how far from floor (差 NT$xx).

### 8. 同業最低含運價比較 (optional)
- Input competitor lowest price incl. shipping. Show difference in NT$ and % (貴 or 便宜), plus a short selling-point suggestion:
  - cheaper by ≥ NT$20: 「比同業便宜 NT$xx，可主打價格優勢」
  - within NT$20: 「與同業接近，可主打現貨速度／出貨保障」
  - more expensive: 「比同業貴 NT$xx，仍可上架但須標注價格風險；售價不可為了追同業而破底線」

### 9. 批次購物清單（多款合併試算）
- 「加入批次清單」button adds current item (name, qty, ¥ price, weight, channel, intl mode, C, suggested price, custom price if set).
- List shows items with per-line qty, 單件成本, 小計; delete per item; 清空 (with confirm).
- Totals: 總日幣, 總重量, 合箱國際運費 (recompute intl shipping on total weight with the selected/default mode, show which), 總成本, 總預估利潤 (at suggested or custom price).
- 「複製文字摘要」copies a clean Traditional Chinese summary to clipboard (navigator.clipboard with fallback), toast「已複製」.
- Persist list in localStorage. Also persist all settings (helpers, fx override, intl mode, fees, margin) and current inputs.
- Consider a 「清單」 view/tab or section; on mobile a top segmented tab「試算｜清單 (n)」is a nice touch.

### Robustness
- Live recalculation on input; empty/invalid inputs show「—」not NaN; negative values ignored; accept full-width digits and commas.
- Guard localStorage errors (private mode).
- Keep calculation logic in a pure module src/lib/calc.ts so it can be unit-tested.

## Build config
- vite.config.ts: base: './' (works on GitHub Pages subpaths).
- npm run build must pass with zero TypeScript errors.

## Self-check examples (verify with a small node/tsx script, then delete temp scripts)
Defaults: 報價匯率 0.21114, A = live+10%, B = fixed 0.24, online = live, 快遞倉合箱 250/kg, 包材 20, fee 0%, weight 200g, qty 1.
1. San-X example: 5 pieces, total ¥8,250 (e.g. unit ¥1,650 × 5), 250g total weight → intl 合箱 NT$62.5. Online channel total ≈ NT$1,742 + 62.5 + 100 (包材 20×5) = check your own arithmetic and report numbers.
2. 快遞倉單獨寄 250g: NT$250 + NT$100 = NT$350.
3. ePacket Light 300g tier ¥920; 250g rounds up to 300g.
4. EMS 250g → ¥1,450 (500g tier).
5. Floor: C=500 → 50; C=300 → 40; C=200 → 30.
Report the computed values for these in your final message.

## Do NOT
- Do not git push, do not deploy, do not create GitHub repos.
- Do not touch files outside this directory.
- Do not commit (I will commit).

At the end reply with a short summary: files created, design approach, self-check numbers, build result.

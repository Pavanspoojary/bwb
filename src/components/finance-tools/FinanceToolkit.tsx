import { useEffect as useFinEffect, useMemo, useState } from 'react'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'

function fmtNum(n: number): string {
  return Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '0'
}

function fmtCur(n: number, symbol: string): string {
  return `${symbol}${fmtNum(n)}`
}

/* ----------------------------------------------------------- EMI / Loan --- */

export function EmiCalculatorTool() {
  const [currency, setCurrency] = useState('$')
  const [principal, setPrincipal] = useState(500000)
  const [rate, setRate] = useState(8.5)
  const [years, setYears] = useState(10)

  useFinEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const c = sp.get('c'); if (c && ['$', '₹', '€', '£'].includes(c)) setCurrency(c)
    const p = Number(sp.get('p')); if (Number.isFinite(p) && p > 0) setPrincipal(p)
    const r = Number(sp.get('r')); if (Number.isFinite(r) && r >= 0 && sp.has('r')) setRate(r)
    const y = Number(sp.get('y')); if (Number.isFinite(y) && y >= 1) setYears(y)
  }, [])

  const stats = useMemo(() => {
    const p = Math.max(0, principal)
    const months = Math.max(1, Math.round(years * 12))
    const r = Math.max(0, rate) / 12 / 100
    const emi = r === 0 ? p / months : (p * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
    const total = emi * months
    const interest = Math.max(0, total - p)
    const interestPct = total > 0 ? Math.round((interest / total) * 100) : 0
    return { emi, total, interest, interestPct, months }
  }, [principal, rate, years])

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Currency</span>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${CONTROL} w-full`}>
            <option value="$">USD ($)</option>
            <option value="₹">INR (₹)</option>
            <option value="€">EUR (€)</option>
            <option value="£">GBP (£)</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Loan amount</span>
          <input type="number" min={0} step={1000} value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Interest rate (% / yr)</span>
          <input type="number" min={0} max={50} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Tenure (years)</span>
          <input type="number" min={1} max={40} step={1} value={years} onChange={(e) => setYears(Math.max(1, Number(e.target.value) || 1))} className={`${CONTROL} w-full`} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Monthly EMI</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{fmtCur(stats.emi, currency)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Total interest</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{fmtCur(stats.interest, currency)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Total payable ({stats.months} mo)</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{fmtCur(stats.total, currency)}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-[11px] text-neutral-400">
          <span>Principal ({100 - stats.interestPct}%)</span>
          <span>Interest ({stats.interestPct}%)</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-800">
          <div className="h-full bg-brand-accent" style={{ width: `${100 - stats.interestPct}%` }} />
        </div>
      </div>
      <ShareCalcBar params={{ c: currency, p: principal, r: rate, y: years }} />
    </div>
  )
}

/* --------------------------------------------------- SIP & Compound Int. -- */

export function SipCalculatorTool() {
  const [currency, setCurrency] = useState('$')
  const [monthly, setMonthly] = useState(500)
  const [lumpSum, setLumpSum] = useState(0)
  const [annualReturn, setAnnualReturn] = useState(12)
  const [years, setYears] = useState(10)

  useFinEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const c = sp.get('c'); if (c && ['$', '₹', '€', '£'].includes(c)) setCurrency(c)
    const m = Number(sp.get('m')); if (Number.isFinite(m) && m >= 0 && sp.has('m')) setMonthly(m)
    const l = Number(sp.get('l')); if (Number.isFinite(l) && l >= 0 && sp.has('l')) setLumpSum(l)
    const r = Number(sp.get('r')); if (Number.isFinite(r) && r >= 0 && sp.has('r')) setAnnualReturn(r)
    const y = Number(sp.get('y')); if (Number.isFinite(y) && y >= 1) setYears(y)
  }, [])

  const stats = useMemo(() => {
    const m = Math.max(0, monthly)
    const l = Math.max(0, lumpSum)
    const months = Math.max(1, Math.round(years * 12))
    const r = Math.max(0, annualReturn) / 12 / 100
    const sipFuture = r === 0 ? m * months : m * ((Math.pow(1 + r, months) - 1) / r) * (1 + r)
    const lumpFuture = l * Math.pow(1 + r, months)
    const totalValue = sipFuture + lumpFuture
    const invested = m * months + l
    const gain = Math.max(0, totalValue - invested)
    return { totalValue, invested, gain }
  }, [monthly, lumpSum, annualReturn, years])

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-5">
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Currency</span>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${CONTROL} w-full`}>
            <option value="$">USD ($)</option>
            <option value="₹">INR (₹)</option>
            <option value="€">EUR (€)</option>
            <option value="£">GBP (£)</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Monthly SIP</span>
          <input type="number" min={0} step={50} value={monthly} onChange={(e) => setMonthly(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Lump sum</span>
          <input type="number" min={0} step={500} value={lumpSum} onChange={(e) => setLumpSum(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Return (% / yr)</span>
          <input type="number" min={0} max={50} step={0.5} value={annualReturn} onChange={(e) => setAnnualReturn(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Duration (years)</span>
          <input type="number" min={1} max={50} value={years} onChange={(e) => setYears(Math.max(1, Number(e.target.value) || 1))} className={`${CONTROL} w-full`} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Invested amount</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{fmtCur(stats.invested, currency)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Est. returns</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-400">{fmtCur(stats.gain, currency)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Maturity value</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{fmtCur(stats.totalValue, currency)}</p>
        </div>
      </div>
      <ShareCalcBar params={{ c: currency, m: monthly, l: lumpSum, r: annualReturn, y: years }} />
    </div>
  )
}

/* ----------------------------------------------------- GST / Tax & Disc. -- */

export function GstCalculatorTool() {
  const [amount, setAmount] = useState(1000)
  const [taxRate, setTaxRate] = useState(18)
  const [discountPct, setDiscountPct] = useState(0)
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive')

  useFinEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const a = Number(sp.get('a')); if (Number.isFinite(a) && a >= 0 && sp.has('a')) setAmount(a)
    const t = Number(sp.get('t')); if (Number.isFinite(t) && t >= 0 && sp.has('t')) setTaxRate(t)
    const d = Number(sp.get('d')); if (Number.isFinite(d) && d >= 0 && sp.has('d')) setDiscountPct(d)
    const md = sp.get('mode'); if (md === 'exclusive' || md === 'inclusive') setMode(md)
  }, [])

  const stats = useMemo(() => {
    const baseInput = Math.max(0, amount) * (1 - Math.max(0, Math.min(100, discountPct)) / 100)
    const r = Math.max(0, taxRate) / 100
    if (mode === 'exclusive') {
      const tax = baseInput * r
      return { net: baseInput, tax, gross: baseInput + tax }
    }
    const net = baseInput / (1 + r)
    const tax = baseInput - net
    return { net, tax, gross: baseInput }
  }, [amount, taxRate, discountPct, mode])

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Amount</span>
          <input type="number" min={0} step={10} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Tax / GST (%)</span>
          <input type="number" min={0} max={100} step={0.5} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Discount (%)</span>
          <input type="number" min={0} max={100} step={1} value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Mode</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as 'exclusive' | 'inclusive')} className={`${CONTROL} w-full`}>
            <option value="exclusive">Add tax (+GST)</option>
            <option value="inclusive">Remove tax (-GST)</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[5, 12, 18, 28].map((slab) => (
          <button key={slab} type="button" onClick={() => setTaxRate(slab)} className={`rounded-lg px-2.5 py-1 text-xs ${taxRate === slab ? 'bg-brand-accent text-brand-ink font-semibold' : 'border border-neutral-800 bg-neutral-950 text-neutral-300'}`}>
            {slab}%
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Net price</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{stats.net.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Tax amount</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{stats.tax.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Total (Gross)</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{stats.gross.toFixed(2)}</p>
        </div>
      </div>
      <ShareCalcBar params={{ a: amount, t: taxRate, d: discountPct, mode }} />
    </div>
  )
}

/* ----------------------------------------------------- Shareable URL Bar --- */

function ShareCalcBar({ params }: { params: Record<string, string | number> }) {
  const [copied, setCopied] = useState(false)
  const copyShareUrl = () => {
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) sp.set(k, String(v))
    const next = `${window.location.pathname}?${sp.toString()}`
    window.history.replaceState(null, '', next)
    void navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={copyShareUrl}
        className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-300 transition hover:border-neutral-600 hover:text-white"
      >
        {copied ? 'Copied shareable link' : 'Share calculation link'}
      </button>
    </div>
  )
}

/* ------------------------------------------------- Percentage & Margin ----- */

export function PercentageCalculatorTool() {
  const [pctOfX, setPctOfX] = useState(18)
  const [pctOfY, setPctOfY] = useState(1250)
  const [fromVal, setFromVal] = useState(400)
  const [toVal, setToVal] = useState(520)
  const [cost, setCost] = useState(80)
  const [price, setPrice] = useState(120)

  useFinEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const x = Number(sp.get('x')); if (Number.isFinite(x)) setPctOfX(x)
    const y = Number(sp.get('y')); if (Number.isFinite(y)) setPctOfY(y)
    const f = Number(sp.get('f')); if (Number.isFinite(f)) setFromVal(f)
    const t = Number(sp.get('t')); if (Number.isFinite(t)) setToVal(t)
  }, [])

  const pctValue = (pctOfX / 100) * pctOfY
  const pctChange = fromVal === 0 ? 0 : ((toVal - fromVal) / Math.abs(fromVal)) * 100
  const profit = price - cost
  const marginPct = price === 0 ? 0 : (profit / price) * 100
  const markupPct = cost === 0 ? 0 : (profit / cost) * 100

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Percentage of value</p>
          <div className="flex items-center gap-2 text-xs text-neutral-300">
            <input type="number" aria-label="Percentage" value={pctOfX} onChange={(e) => setPctOfX(Number(e.target.value) || 0)} className={`${CONTROL} w-20`} />
            <span>% of</span>
            <input type="number" aria-label="Base value" value={pctOfY} onChange={(e) => setPctOfY(Number(e.target.value) || 0)} className={`${CONTROL} w-24`} />
          </div>
          <p className="text-2xl font-semibold text-neutral-100">{fmtNum(pctValue)}</p>
        </div>

        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Percentage change</p>
          <div className="flex items-center gap-2 text-xs text-neutral-300">
            <input type="number" aria-label="Initial value" value={fromVal} onChange={(e) => setFromVal(Number(e.target.value) || 0)} className={`${CONTROL} w-20`} />
            <span>to</span>
            <input type="number" aria-label="New value" value={toVal} onChange={(e) => setToVal(Number(e.target.value) || 0)} className={`${CONTROL} w-24`} />
          </div>
          <p className={`text-2xl font-semibold ${pctChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {pctChange >= 0 ? '+' : ''}{pctChange.toFixed(2)}%
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Margin vs markup</p>
          <div className="flex items-center gap-2 text-xs text-neutral-300">
            <input type="number" aria-label="Cost" value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} className={`${CONTROL} w-20`} placeholder="Cost" />
            <span>/</span>
            <input type="number" aria-label="Sell price" value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} className={`${CONTROL} w-24`} placeholder="Price" />
          </div>
          <p className="text-sm font-semibold text-neutral-100">
            Margin {marginPct.toFixed(1)}% <span className="text-neutral-500">|</span> Markup {markupPct.toFixed(1)}%
          </p>
        </div>
      </div>
      <ShareCalcBar params={{ x: pctOfX, y: pctOfY, f: fromVal, t: toVal }} />
    </div>
  )
}

/* --------------------------------------------------- Compound Interest ----- */

export function CompoundInterestTool() {
  const [currency, setCurrency] = useState('$')
  const [principal, setPrincipal] = useState(10000)
  const [monthlyAdd, setMonthlyAdd] = useState(250)
  const [rate, setRate] = useState(8)
  const [years, setYears] = useState(15)
  const [freq, setFreq] = useState<1 | 4 | 12>(12)

  useFinEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const c = sp.get('c'); if (c && ['$', '₹', '€', '£'].includes(c)) setCurrency(c)
    const p = Number(sp.get('p')); if (Number.isFinite(p) && p >= 0 && sp.has('p')) setPrincipal(p)
    const m = Number(sp.get('m')); if (Number.isFinite(m) && m >= 0 && sp.has('m')) setMonthlyAdd(m)
    const r = Number(sp.get('r')); if (Number.isFinite(r) && r >= 0 && sp.has('r')) setRate(r)
    const y = Number(sp.get('y')); if (Number.isFinite(y) && y >= 1) setYears(y)
  }, [])

  const stats = useMemo(() => {
    const p = Math.max(0, principal)
    const m = Math.max(0, monthlyAdd)
    const yr = Math.max(1, Math.min(60, Math.round(years)))
    const annualRate = Math.max(0, rate) / 100
    const periods = freq
    const ratePerPeriod = annualRate / periods
    let balance = p
    const yearly: { year: number; invested: number; balance: number }[] = []
    let invested = p
    for (let y = 1; y <= yr; y++) {
      for (let step = 0; step < periods; step++) {
        const contrib = (m * 12) / periods
        invested += contrib
        balance = (balance + contrib) * (1 + ratePerPeriod)
      }
      yearly.push({ year: y, invested, balance })
    }
    const interest = Math.max(0, balance - invested)
    return { balance, invested, interest, yearly }
  }, [principal, monthlyAdd, rate, years, freq])

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-5">
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Currency</span>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${CONTROL} w-full`}>
            <option value="$">USD ($)</option>
            <option value="₹">INR (₹)</option>
            <option value="€">EUR (€)</option>
            <option value="£">GBP (£)</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Principal</span>
          <input type="number" min={0} step={500} value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Monthly deposit</span>
          <input type="number" min={0} step={50} value={monthlyAdd} onChange={(e) => setMonthlyAdd(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Annual rate (%)</span>
          <input type="number" min={0} max={50} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Compounding ({years}y)</span>
          <div className="flex gap-1.5">
            <input type="number" min={1} max={60} value={years} onChange={(e) => setYears(Math.max(1, Number(e.target.value) || 1))} className={`${CONTROL} w-16`} />
            <select value={freq} onChange={(e) => setFreq(Number(e.target.value) as 1 | 4 | 12)} className={`${CONTROL} flex-1`}>
              <option value={12}>Monthly</option>
              <option value={4}>Quarterly</option>
              <option value={1}>Yearly</option>
            </select>
          </div>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Total deposits</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{fmtCur(stats.invested, currency)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Compound interest</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-400">{fmtCur(stats.interest, currency)}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Final balance</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">{fmtCur(stats.balance, currency)}</p>
        </div>
      </div>

      <div className="space-y-1.5 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
        <p className="mb-2 text-[11px] uppercase tracking-wider text-neutral-500">Growth timeline (final {stats.yearly.length} yrs)</p>
        <div className="flex h-20 items-end gap-1">
          {stats.yearly.map((pt) => {
            const pct = stats.balance > 0 ? Math.max(4, Math.round((pt.balance / stats.balance) * 100)) : 4
            return (
              <div
                key={pt.year}
                title={`Year ${pt.year}: ${fmtCur(pt.balance, currency)}`}
                className="flex-1 rounded-t bg-brand-accent/80 transition hover:bg-brand-accent"
                style={{ height: `${pct}%` }}
              />
            )
          })}
        </div>
      </div>
      <ShareCalcBar params={{ c: currency, p: principal, m: monthlyAdd, r: rate, y: years }} />
    </div>
  )
}

/* ----------------------------------------------------- Freelance Rate --- */

export function FreelanceCalculatorTool() {
  const [targetIncome, setTargetIncome] = useState(80000)
  const [expenses, setExpenses] = useState(6000)
  const [taxBufferPct, setTaxBufferPct] = useState(25)
  const [billableHrsWeek, setBillableHrsWeek] = useState(25)
  const [weeksOff, setWeeksOff] = useState(4)

  const stats = useMemo(() => {
    const workWeeks = Math.max(1, 52 - Math.max(0, Math.min(50, weeksOff)))
    const billableHrsYear = workWeeks * Math.max(1, billableHrsWeek)
    const grossTarget = (Math.max(0, targetIncome) + Math.max(0, expenses)) / Math.max(0.1, 1 - Math.max(0, Math.min(80, taxBufferPct)) / 100)
    const hourly = grossTarget / billableHrsYear
    const daily = hourly * 8
    const monthly = grossTarget / 12
    return { hourly, daily, monthly, grossTarget, billableHrsYear }
  }, [targetIncome, expenses, taxBufferPct, billableHrsWeek, weeksOff])

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-5">
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Target net / yr ($)</span>
          <input type="number" min={0} step={1000} value={targetIncome} onChange={(e) => setTargetIncome(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Expenses / yr ($)</span>
          <input type="number" min={0} step={500} value={expenses} onChange={(e) => setExpenses(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Tax buffer (%)</span>
          <input type="number" min={0} max={70} value={taxBufferPct} onChange={(e) => setTaxBufferPct(Number(e.target.value) || 0)} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Billable hrs / wk</span>
          <input type="number" min={1} max={80} value={billableHrsWeek} onChange={(e) => setBillableHrsWeek(Math.max(1, Number(e.target.value) || 1))} className={`${CONTROL} w-full`} />
        </label>
        <label className="space-y-1 text-xs text-neutral-400">
          <span>Weeks off / yr</span>
          <input type="number" min={0} max={40} value={weeksOff} onChange={(e) => setWeeksOff(Math.max(0, Number(e.target.value) || 0))} className={`${CONTROL} w-full`} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Hourly rate</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">${Math.ceil(stats.hourly)}/hr</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Day rate (8h)</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">${Math.ceil(stats.daily)}/day</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Gross revenue target</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-100">${fmtNum(stats.grossTarget)}</p>
        </div>
      </div>
    </div>
  )
}

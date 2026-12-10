import { useMemo, useState } from 'react'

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
    </div>
  )
}

/* ----------------------------------------------------- GST / Tax & Disc. -- */

export function GstCalculatorTool() {
  const [amount, setAmount] = useState(1000)
  const [taxRate, setTaxRate] = useState(18)
  const [discountPct, setDiscountPct] = useState(0)
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive')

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

import { Receipt as QuotationIcon } from 'lucide-react'
import { Quotation } from './utilities/Documents'
import { useEffect, useState } from 'react'
import { Briefcase, Calculator, ChevronDown, Coins, LockKeyhole, Percent, TrendingUp } from 'lucide-react'
import { Link } from '../lib/seo/router'
import { financeToolPath, type Page } from '../lib/seo/pages'
import { FaqPillCloud } from './FaqPillCloud'
import { SuiteToolNav } from './SuiteToolNav'
import { CompoundInterestTool, EmiCalculatorTool, FreelanceCalculatorTool, GstCalculatorTool, PercentageCalculatorTool, SipCalculatorTool } from './finance-tools/FinanceToolkit'

export type FinanceToolId = 'quotation-generator' | 'emi-calculator' | 'sip-calculator' | 'gst-calculator' | 'freelance-calculator' | 'percentage-calculator' | 'compound-interest'

const TOOLS: {
  id: FinanceToolId
  label: string
  short: string
  description: string
  icon: typeof Calculator
}[] = [
  {
    id: 'emi-calculator',
    label: 'Loan & EMI Calculator',
    short: 'EMI / Loan',
    description: 'Calculate monthly EMI, total interest, and principal-to-interest breakdown locally.',
    icon: Calculator,
  },
  {
    id: 'sip-calculator',
    label: 'SIP & Compound Interest Calculator',
    short: 'SIP & Growth',
    description: 'Project monthly SIP and lump-sum compounding returns over any horizon.',
    icon: TrendingUp,
  },
  {
    id: 'gst-calculator',
    label: 'GST, Tax & Discount Calculator',
    short: 'GST / Tax',
    description: 'Add or reverse-calculate GST / VAT tax slabs and percentage discounts.',
    icon: Percent,
  },
  {
    id: 'freelance-calculator',
    label: 'Freelance Hourly & Day Rate Calculator',
    short: 'Freelance Rate',
    description: 'Turn your target net income, expenses, and tax buffer into hourly and day rates.',
    icon: Briefcase,
  },
  {
    id: 'percentage-calculator',
    label: 'Percentage, Margin & Change Calculator',
    short: 'Percentages',
    description: 'Compute X% of Y, percent change, and profit margin vs markup in real time.',
    icon: Percent,
  },
  {
    id: 'compound-interest',
    label: 'Compound Interest & CAGR Calculator',
    short: 'Compound Int.',
    description: 'Project principal plus monthly deposits across monthly, quarterly, or annual compounding.',
    icon: Coins,
  },
  {
    id: 'quotation-generator',
    label: 'Quotation PDF generator',
    short: 'Quotation PDF generator',
    description: 'Make a PDF quote with a client name, expiry date, item prices and currency. Check the total and download a local copy.',
    icon: QuotationIcon,
  },
]

const VALID_IDS = new Set<FinanceToolId>(TOOLS.map((t) => t.id))

export function FinanceSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<FinanceToolId>(() => {
    if (page?.financeTool && VALID_IDS.has(page.financeTool as FinanceToolId)) {
      return page.financeTool as FinanceToolId
    }
    return 'emi-calculator'
  })

  useEffect(() => {
    if (page?.financeTool && VALID_IDS.has(page.financeTool as FinanceToolId)) {
      setActiveTool(page.financeTool as FinanceToolId)
    }
  }, [page?.financeTool])

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="finance-tools-heading">
      {page && page.crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-neutral-400">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            {page.crumbs.map((crumb) => (
              <li key={crumb.href} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="text-neutral-600">/</span>
                <Link to={crumb.href} className="hover:text-white">{crumb.label}</Link>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mb-6 text-center">
        <h1 id="finance-tools-heading" className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]">
          {page?.h1 ?? 'Finance & calculators'}
        </h1>
      </div>

      <SuiteToolNav
        label="Finance tools"
        tools={TOOLS}
        activeId={activeTool}
        getHref={financeToolPath}
      />

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'quotation-generator' && <Quotation />}
        {activeTool === 'emi-calculator' && <EmiCalculatorTool />}
        {activeTool === 'sip-calculator' && <SipCalculatorTool />}
        {activeTool === 'gst-calculator' && <GstCalculatorTool />}
        {activeTool === 'freelance-calculator' && <FreelanceCalculatorTool />}
        {activeTool === 'percentage-calculator' && <PercentageCalculatorTool />}
        {activeTool === 'compound-interest' && <CompoundInterestTool />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All financial numbers stay strictly in your browser tab with zero tracking or uploads.</span>
      </p>

      {page && (page.faqs.length > 0 || page.intro.length > 0) && (
        <details open className="group mt-8 border-t border-neutral-800/70 pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:text-neutral-100">
            <span>Info</span>
            <ChevronDown className="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="pt-4">
            {page.intro.map((p) => (
              <p key={p} className="mb-4 max-w-prose text-sm leading-relaxed text-neutral-400">{p}</p>
            ))}
            {page.faqs.length > 0 && (
              <FaqPillCloud faqs={page.faqs} headingId="finance-faq-heading" />
            )}
          </div>
        </details>
      )}
    </section>
  )
}

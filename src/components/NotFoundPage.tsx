import { ArrowLeft } from 'lucide-react'
import { Link } from '../lib/seo/router'
import type { Page } from '../lib/seo/pages'

export function NotFoundPage({ page }: { page: Page }) {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex min-h-[calc(100dvh-14rem)] flex-col items-center justify-center py-12 text-center"
    >
      <div className="relative select-none" aria-hidden="true">
        <svg
          viewBox="0 0 440 215"
          className="mx-auto w-[min(340px,86vw)] text-brand-accent sm:w-[420px]"
        >
          <defs>
            <filter id="bwb-404-big" x="-12%" y="-5%" width="124%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.0025 0.72"
                numOctaves="2"
                seed="1"
                result="noise"
              >
                <animate
                  attributeName="seed"
                  values="1;2;3;4;5;6;7;8;1"
                  dur="1.1s"
                  repeatCount="indefinite"
                />
              </feTurbulence>
              <feColorMatrix
                in="noise"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1 0"
                result="horizOnly"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="horizOnly"
                scale="15"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>

            <filter id="bwb-404-sub" x="-10%" y="-5%" width="120%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.003 0.85"
                numOctaves="2"
                seed="3"
                result="noise"
              >
                <animate
                  attributeName="seed"
                  values="3;6;2;8;4;7;3"
                  dur="1.1s"
                  repeatCount="indefinite"
                />
              </feTurbulence>
              <feColorMatrix
                in="noise"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1 0"
                result="horizOnly"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="horizOnly"
                scale="6"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>

          <text
            x="220"
            y="114"
            textAnchor="middle"
            fontSize="132"
            fontWeight="800"
            letterSpacing="-5"
            fontFamily="var(--font-sans)"
            fill="currentColor"
            filter="url(#bwb-404-big)"
          >
            404
          </text>
          <text
            x="220"
            y="174"
            textAnchor="middle"
            fontSize="44"
            fontWeight="700"
            letterSpacing="-1"
            fontFamily="var(--font-sans)"
            fill="currentColor"
            filter="url(#bwb-404-sub)"
          >
            not found
          </text>
        </svg>
      </div>

      <h1 id="not-found-heading" className="mt-1 text-lg font-medium tracking-[-0.02em] text-neutral-100">
        404 — Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-neutral-400">
        {page.intro[0] ?? 'That URL does not exist. Pick a tool suite below or head back home.'}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <Link
          to="/converter/"
          className="inline-flex items-center rounded-full border border-neutral-800 bg-converter-surface px-5 py-2.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:text-white"
        >
          All converters
        </Link>
      </div>

      <nav aria-label="Tool suites" className="mt-8 flex flex-wrap justify-center gap-2 text-xs text-neutral-400">
        <Link to="/pdf-tools/" className="rounded-md border border-neutral-800/80 px-3 py-1 hover:border-neutral-700 hover:text-neutral-200">PDF Toolkit</Link>
        <Link to="/tools/" className="rounded-md border border-neutral-800/80 px-3 py-1 hover:border-neutral-700 hover:text-neutral-200">Dev Tools</Link>
        <Link to="/devices/" className="rounded-md border border-neutral-800/80 px-3 py-1 hover:border-neutral-700 hover:text-neutral-200">Device Tests</Link>
        <Link to="/id-tools/" className="rounded-md border border-neutral-800/80 px-3 py-1 hover:border-neutral-700 hover:text-neutral-200">ID &amp; Exam Prep</Link>
        <Link to="/privacy-tools/" className="rounded-md border border-neutral-800/80 px-3 py-1 hover:border-neutral-700 hover:text-neutral-200">Privacy Suite</Link>
      </nav>
    </section>
  )
}

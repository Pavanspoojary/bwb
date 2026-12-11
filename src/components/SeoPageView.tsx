import { ArrowRight, ChevronDown, Info } from 'lucide-react'
import { FaqPillCloud } from './FaqPillCloud'
import { FileConverter, type PreferredFormat } from './FileConverter'
import { Link } from '../lib/seo/router.tsx'
import { formatLabel } from '../lib/converters/file-formats.ts'
import { pairFromSlug, pairPath, pairSlug, sourcesOf, targetsOf, type Page, type PageLink } from '../lib/seo/pages.ts'
import { SITE_NAME } from '../lib/seo/site.ts'
import imageMagickNotice from '../../node_modules/@imagemagick/magick-wasm/NOTICE?url'
import imageTracerLicense from '../../node_modules/imagetracerjs/LICENSE?url'
import imageMagickLicense from '../../node_modules/@imagemagick/magick-wasm/LICENSE?url'
import sheetJsLicense from '../../node_modules/xlsx/LICENSE?url'

function preferredFor(page: Page): PreferredFormat | null {
  if (page.pair) return { source: page.pair.source, target: page.pair.target }
  if (page.format) return { target: page.format }
  return null
}

function Breadcrumbs({ page }: { page: Page }) {
  if (page.crumbs.length === 0) return null
  return (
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
  )
}

function FaqList({ page }: { page: Page }) {
  return <FaqPillCloud faqs={page.faqs} headingId="faq-heading" className="mt-10 pt-7" />
}

function ConversionLinks({ links }: { links: PageLink[] }) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
      {links.map((link) => (
        <li key={`${link.href}-${link.label}`}>
          <Link to={link.href} className="block rounded px-1.5 py-1.5 text-sm text-neutral-300 hover:bg-neutral-900 hover:text-brand-signal">
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function LinkGrid({ page, limit = 48 }: { page: Page; limit?: number }) {
  if (page.links.length === 0) return null
  return (
    <section className="mt-10 border-t border-neutral-800 pt-7">
      <h2 className="text-xl font-semibold tracking-tight">
        {page.kind === 'pair'
          ? 'Related conversions'
          : page.kind === 'about' || page.kind === 'privacy' || page.kind === 'notFound'
            ? 'Explore tools'
            : 'Browse converters'}
      </h2>
      <ConversionLinks links={page.links.slice(0, limit)} />
    </section>
  )
}

function FormatDirections({ format }: { format: string }) {
  const label = format === 'jpeg' ? 'JPG / JPEG' : formatLabel(format)
  const directions = [
    { direction: 'from', pairs: targetsOf(format) },
    { direction: 'to', pairs: sourcesOf(format) },
  ]
  return directions.map(({ direction, pairs }) => {
    const links = pairs.map(({ source, target }) => ({
      href: pairPath(source, target),
      label: `${formatLabel(source)} to ${formatLabel(target)}`,
    }))
    if (!links.length) return null
    return (
      <section key={direction} className="mt-7 border-t border-neutral-800 pt-5">
        <h2 className="text-lg font-semibold">Convert {direction} {label}</h2>
        <ConversionLinks links={links.slice(0, 9)} />
        {links.length > 9 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-brand-signal">More ways to convert {direction} {label}</summary>
            <ConversionLinks links={links.slice(9)} />
          </details>
        )}
      </section>
    )
  })
}

export function SeoPageView({ page }: { page: Page }) {
  const isInfoPage = page.kind === 'about' || page.kind === 'privacy' || page.kind === 'notFound'
  const preferred = preferredFor(page)
  const reverse = page.pair && pairFromSlug(pairSlug(page.pair.target, page.pair.source))
  const convertHeading = page.pair
    ? `Convert ${formatLabel(page.pair.source)} to ${formatLabel(page.pair.target)}`
    : page.format
      ? `Convert ${formatLabel(page.format)} files`
      : 'Convert a file'

  const infoBody = (
    <div className={isInfoPage ? 'mt-6' : 'pt-4'}>
      {page.intro.map((paragraph) => (
        <p key={paragraph} className="mt-3 max-w-prose text-sm leading-relaxed text-neutral-300 first:mt-0">{paragraph}</p>
      ))}

      {page.steps.length > 0 && (
        <section aria-labelledby="how-heading" className="mt-8 border-t border-neutral-800 pt-6">
          <h2 id="how-heading" className="text-base font-medium tracking-tight">
            How to {page.pair ? `convert ${formatLabel(page.pair.source)} to ${formatLabel(page.pair.target)}` : page.kind === 'format' && page.format ? `convert ${formatLabel(page.format)}` : 'convert a file'}
          </h2>
          <ol className="mt-3 space-y-2">
            {page.steps.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-relaxed text-neutral-300">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-neutral-700 text-[11px] font-medium text-brand-signal">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {page.benefits.length > 0 && (
        <section aria-labelledby="why-heading" className="mt-8 border-t border-neutral-800 pt-6">
          <h2 id="why-heading" className="text-base font-medium tracking-tight">Why use this converter</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {page.benefits.map((benefit) => (
              <li key={benefit} className="flex gap-2.5 text-sm leading-relaxed text-neutral-300">
                <ArrowRight className="mt-0.5 size-4 shrink-0 text-brand-signal" aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {page.facts.length > 0 && (
        <section aria-labelledby="facts-heading" className="mt-8 border-t border-neutral-800 pt-6">
          <h2 id="facts-heading" className="text-base font-medium tracking-tight">At a glance</h2>
          <dl className="mt-3 max-w-prose divide-y divide-neutral-800/70 text-sm">
            {page.facts.map((fact) => (
              <div key={fact.label} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4 py-2">
                <dt className="text-neutral-400">{fact.label}</dt>
                <dd className="text-right font-medium text-neutral-200">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <FaqList page={page} />
      {!page.format && <LinkGrid page={page} limit={page.kind === 'index' ? 120 : 60} />}

      {page.kind === 'about' && (
        <>
          <section aria-labelledby="compare-heading" className="mt-10 border-t border-neutral-800 pt-7">
            <h2 id="compare-heading" className="text-xl font-semibold tracking-tight">Local-first vs. cloud tools</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-neutral-800 bg-converter-surface text-neutral-300">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Feature</th>
                    <th className="px-4 py-2.5 font-medium text-brand-signal">BuiltWhileBroke</th>
                    <th className="px-4 py-2.5 font-medium text-neutral-400">Cloud converters</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/70 text-neutral-300">
                  <tr><td className="px-4 py-2.5">File uploads</td><td className="px-4 py-2.5 font-medium">Zero (runs in browser)</td><td className="px-4 py-2.5 text-neutral-400">Uploaded to remote servers</td></tr>
                  <tr><td className="px-4 py-2.5">Daily / file limits</td><td className="px-4 py-2.5 font-medium">No hourly caps</td><td className="px-4 py-2.5 text-neutral-400">Often capped or paywalled</td></tr>
                  <tr><td className="px-4 py-2.5">Account required</td><td className="px-4 py-2.5 font-medium">None</td><td className="px-4 py-2.5 text-neutral-400">Sign-up for batch or large files</td></tr>
                  <tr><td className="px-4 py-2.5">Offline support</td><td className="px-4 py-2.5 font-medium">Works offline (PWA)</td><td className="px-4 py-2.5 text-neutral-400">Requires server connection</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="licenses-heading" className="mt-10 border-t border-neutral-800 pt-7">
          <h2 id="licenses-heading" className="text-xl font-semibold tracking-tight">Open-source licenses</h2>
          <p className="mt-2 max-w-prose text-sm text-neutral-400">
            BuiltWhileBroke runs client-side engines directly in your browser under their respective open-source licenses:
          </p>
          <ul className="mt-4 space-y-2 text-sm text-neutral-300">
            <li className="flex flex-wrap gap-3">
              <a className="underline hover:text-white" href={imageMagickLicense}>ImageMagick license</a>
              <a className="underline hover:text-white" href={imageMagickNotice}>Notices</a>
            </li>
            <li><a className="underline hover:text-white" href={imageTracerLicense}>ImageTracerJS (Unlicense)</a></li>
            <li><a className="underline hover:text-white" href={sheetJsLicense}>SheetJS CE (Apache-2.0)</a></li>
            <li><a className="underline hover:text-white" href="https://github.com/ofk/libarchive-wasm/tree/v1.2.0">libarchive WebAssembly source</a></li>
            <li className="flex flex-wrap gap-3">
              <a className="underline hover:text-white" href="/ffmpeg-core-gpl-2.0.txt">FFmpeg WebAssembly core license (GPL-2.0+)</a>
              <a className="underline hover:text-white" href="https://github.com/ffmpegwasm/ffmpeg.wasm/tree/c3a763857c5e615ae8674715ad5e4f63ff469e9d">Core 0.12.10 source</a>
            </li>
            <li><a className="underline hover:text-white" href="https://mozilla.github.io/pdf.js/">PDF.js (Apache-2.0)</a></li>
          </ul>
        </section>
        </>
      )}

      {!isInfoPage && (
        <p className="mt-8 max-w-prose text-xs leading-relaxed text-neutral-500">
          {SITE_NAME} converts on your device. Read the <Link to="/privacy/" className="underline hover:text-neutral-300">privacy policy</Link> or
          browse <Link to="/converter/" className="underline hover:text-neutral-300">all converters</Link>.
        </p>
      )}
    </div>
  )

  return (
    <article className="pb-4 pt-6 sm:pt-8">
      <Breadcrumbs page={page} />
      <header>
        <h1 className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]">{page.h1}</h1>
        {reverse && (
          <Link to={pairPath(reverse.source, reverse.target)} className="mt-3 inline-block text-sm text-neutral-300 underline-offset-4 hover:underline">
            {formatLabel(reverse.source)} to {formatLabel(reverse.target)}
          </Link>
        )}
      </header>

      {page.kind === 'about' && (
        <>
          <section aria-labelledby="compare-heading" className="mt-10 border-t border-neutral-800 pt-7">
            <h2 id="compare-heading" className="text-xl font-semibold tracking-tight">Local-first vs. cloud tools</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-800">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-neutral-800 bg-converter-surface text-neutral-300">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Feature</th>
                    <th className="px-4 py-2.5 font-medium text-brand-signal">BuiltWhileBroke</th>
                    <th className="px-4 py-2.5 font-medium text-neutral-400">Cloud converters</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/70 text-neutral-300">
                  <tr><td className="px-4 py-2.5">File uploads</td><td className="px-4 py-2.5 font-medium">Zero (runs in browser)</td><td className="px-4 py-2.5 text-neutral-400">Uploaded to remote servers</td></tr>
                  <tr><td className="px-4 py-2.5">Daily / file limits</td><td className="px-4 py-2.5 font-medium">No hourly caps</td><td className="px-4 py-2.5 text-neutral-400">Often capped or paywalled</td></tr>
                  <tr><td className="px-4 py-2.5">Account required</td><td className="px-4 py-2.5 font-medium">None</td><td className="px-4 py-2.5 text-neutral-400">Sign-up for batch or large files</td></tr>
                  <tr><td className="px-4 py-2.5">Offline support</td><td className="px-4 py-2.5 font-medium">Works offline (PWA)</td><td className="px-4 py-2.5 text-neutral-400">Requires server connection</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="licenses-heading" className="mt-10 border-t border-neutral-800 pt-7">
          <h2 id="licenses-heading" className="text-xl font-semibold tracking-tight">Open-source licenses</h2>
          <p className="mt-2 max-w-prose text-sm text-neutral-400">
            BuiltWhileBroke runs client-side engines directly in your browser under their respective open-source licenses:
          </p>
          <ul className="mt-4 space-y-2 text-sm text-neutral-300">
            <li className="flex flex-wrap gap-3">
              <a className="underline hover:text-white" href={imageMagickLicense}>ImageMagick license</a>
              <a className="underline hover:text-white" href={imageMagickNotice}>Notices</a>
            </li>
            <li><a className="underline hover:text-white" href={imageTracerLicense}>ImageTracerJS (Unlicense)</a></li>
            <li><a className="underline hover:text-white" href={sheetJsLicense}>SheetJS CE (Apache-2.0)</a></li>
            <li><a className="underline hover:text-white" href="https://github.com/ofk/libarchive-wasm/tree/v1.2.0">libarchive WebAssembly source</a></li>
            <li className="flex flex-wrap gap-3">
              <a className="underline hover:text-white" href="/ffmpeg-core-gpl-2.0.txt">FFmpeg WebAssembly core license (GPL-2.0+)</a>
              <a className="underline hover:text-white" href="https://github.com/ffmpegwasm/ffmpeg.wasm/tree/c3a763857c5e615ae8674715ad5e4f63ff469e9d">Core 0.12.10 source</a>
            </li>
            <li><a className="underline hover:text-white" href="https://mozilla.github.io/pdf.js/">PDF.js (Apache-2.0)</a></li>
          </ul>
        </section>
        </>
      )}

      {!isInfoPage && (
        <div className="mt-6">
          <h2 className="sr-only">{convertHeading}</h2>
          <FileConverter preferred={preferred} />
          <p className="mt-3 text-center text-xs text-neutral-500">
            Zero uploads · 100% private · No account
          </p>
          {page.kind === 'pair' && page.links.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
              {reverse && (
                <Link
                  to={pairPath(reverse.source, reverse.target)}
                  className="rounded-full border border-neutral-700/80 bg-neutral-900/60 px-3 py-1 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-600 hover:text-neutral-100"
                >
                  {formatLabel(reverse.source)} to {formatLabel(reverse.target)}
                </Link>
              )}
              {page.links
                .filter((l) => !reverse || l.href !== pairPath(reverse.source, reverse.target))
                .slice(0, 6)
                .map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="rounded-full border border-neutral-800/80 px-3 py-1 text-xs text-neutral-400 transition-colors hover:border-neutral-700 hover:text-neutral-200"
                  >
                    {link.label}
                  </Link>
                ))}
            </div>
          )}
        </div>
      )}

      {page.format && <FormatDirections format={page.format} />}

      {isInfoPage ? (
        infoBody
      ) : (
        <details className="group mt-8 border-t border-neutral-800/70 pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:text-neutral-100">
            <span className="inline-flex items-center gap-2">
              <Info className="size-3.5" aria-hidden="true" />
              <span>Info</span>
            </span>
            <ChevronDown className="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          {infoBody}
        </details>
      )}
    </article>
  )
}

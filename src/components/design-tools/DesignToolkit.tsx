import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'

const CONTROL = 'rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-signal'
const PRIMARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-2 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-50'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-700 hover:bg-neutral-900 disabled:opacity-50'

function CopyBtn({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 1400)
      }}
      className={SECONDARY_BTN}
    >
      {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
      <span>{copied ? 'Copied' : 'Copy CSS'}</span>
    </button>
  )
}

/* ----------------------------------------------------- CSS Gradient Maker -- */

export function CssGradientTool() {
  const [type, setType] = useState<'linear' | 'radial' | 'conic'>('linear')
  const [angle, setAngle] = useState(135)
  const [c1, setC1] = useState('#0ea5e9')
  const [c2, setC2] = useState('#6366f1')
  const [c3, setC3] = useState('#ec4899')
  const [useThird, setUseThird] = useState(false)

  const gradient = useMemo(() => {
    const stops = useThird ? `${c1}, ${c2}, ${c3}` : `${c1}, ${c2}`
    if (type === 'radial') return `radial-gradient(circle at center, ${stops})`
    if (type === 'conic') return `conic-gradient(from ${angle}deg at center, ${stops})`
    return `linear-gradient(${angle}deg, ${stops})`
  }, [type, angle, c1, c2, c3, useThird])

  const cssCode = `background: ${gradient};`

  return (
    <div className="space-y-4">
      <div className="h-44 w-full rounded-xl border border-neutral-800" style={{ background: gradient }} />
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Gradient type" value={type} onChange={(e) => setType(e.target.value as 'linear' | 'radial' | 'conic')} className={CONTROL}>
          <option value="linear">Linear</option>
          <option value="radial">Radial</option>
          <option value="conic">Conic</option>
        </select>
        {type !== 'radial' && (
          <label className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span>{angle}°</span>
            <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-24 accent-brand-accent" />
          </label>
        )}
        <label className="flex items-center gap-1.5 text-xs text-neutral-400">
          <span>Start</span>
          <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-neutral-400">
          <span>End</span>
          <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-neutral-300">
          <input type="checkbox" checked={useThird} onChange={(e) => setUseThird(e.target.checked)} className="accent-brand-accent" />
          <span>3rd stop</span>
        </label>
        {useThird && (
          <input type="color" aria-label="Third color" value={c3} onChange={(e) => setC3(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" />
        )}
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3">
        <code className="truncate font-mono text-xs text-neutral-200">{cssCode}</code>
        <CopyBtn value={cssCode} />
      </div>
    </div>
  )
}

/* ------------------------------------------------- Shadow & Glassmorphism -- */

export function ShadowGlassTool() {
  const [blur, setBlur] = useState(14)
  const [alpha, setAlpha] = useState(12)
  const [shadowY, setShadowY] = useState(20)
  const [shadowBlur, setShadowBlur] = useState(40)
  const [radius, setRadius] = useState(16)

  const cssCode = [
    `background: rgba(255, 255, 255, ${(alpha / 100).toFixed(2)});`,
    `backdrop-filter: blur(${blur}px);`,
    `-webkit-backdrop-filter: blur(${blur}px);`,
    `border: 1px solid rgba(255, 255, 255, 0.14);`,
    `border-radius: ${radius}px;`,
    `box-shadow: 0 ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, 0.35);`,
  ].join('\n')

  return (
    <div className="space-y-4">
      <div
        className="grid h-52 place-items-center rounded-xl border border-neutral-800 p-6"
        style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0e7490 100%)' }}
      >
        <div
          className="flex h-28 w-64 items-center justify-center text-xs font-medium text-white"
          style={{
            background: `rgba(255, 255, 255, ${alpha / 100})`,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: `${radius}px`,
            boxShadow: `0 ${shadowY}px ${shadowBlur}px rgba(0, 0, 0, 0.35)`,
          }}
        >
          Glass Surface Preview
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-400">
        <label className="flex items-center gap-1.5"><span>Blur {blur}px</span><input type="range" min={0} max={32} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-20 accent-brand-accent" /></label>
        <label className="flex items-center gap-1.5"><span>Opacity {alpha}%</span><input type="range" min={2} max={45} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-20 accent-brand-accent" /></label>
        <label className="flex items-center gap-1.5"><span>Shadow Y {shadowY}px</span><input type="range" min={0} max={48} value={shadowY} onChange={(e) => setShadowY(Number(e.target.value))} className="w-20 accent-brand-accent" /></label>
        <label className="flex items-center gap-1.5"><span>Shadow Blur {shadowBlur}px</span><input type="range" min={0} max={80} value={shadowBlur} onChange={(e) => setShadowBlur(Number(e.target.value))} className="w-20 accent-brand-accent" /></label>
        <label className="flex items-center gap-1.5"><span>Radius {radius}px</span><input type="range" min={0} max={32} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-20 accent-brand-accent" /></label>
      </div>

      <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
        <div className="flex justify-end"><CopyBtn value={cssCode} /></div>
        <pre className="overflow-x-auto font-mono text-xs text-neutral-200">{cssCode}</pre>
      </div>
    </div>
  )
}

/* --------------------------------------------------- WCAG Contrast Check -- */

function luminance(hex: string): number {
  const clean = hex.replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  const [r, g, b] = [(num >> 16) & 255, (num >> 8) & 255, num & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function ContrastCheckerTool() {
  const [fg, setFg] = useState('#f5f5f5')
  const [bg, setBg] = useState('#0a0a0a')

  const ratio = useMemo(() => {
    const l1 = luminance(fg)
    const l2 = luminance(bg)
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  }, [fg, bg])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-xs text-neutral-400">
          <span>Text</span>
          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-neutral-800 bg-transparent" />
          <input type="text" value={fg} onChange={(e) => setFg(e.target.value)} className={`${CONTROL} w-24 font-mono`} />
        </label>
        <label className="flex items-center gap-2 text-xs text-neutral-400">
          <span>Background</span>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-neutral-800 bg-transparent" />
          <input type="text" value={bg} onChange={(e) => setBg(e.target.value)} className={`${CONTROL} w-24 font-mono`} />
        </label>
        <button type="button" onClick={() => { setFg(bg); setBg(fg) }} className={SECONDARY_BTN}>Swap</button>
      </div>

      <div className="rounded-xl border border-neutral-800 p-6 text-center" style={{ backgroundColor: bg, color: fg }}>
        <p className="text-xl font-semibold">Sample Heading (20px Bold)</p>
        <p className="mt-1 text-sm">Regular body copy for WCAG readability verification.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-500">Contrast Ratio</p>
          <p className="mt-1 text-xl font-semibold text-neutral-100">{ratio.toFixed(2)} : 1</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-500">AA Normal (4.5:1)</p>
          <p className={`mt-1 text-sm font-semibold ${ratio >= 4.5 ? 'text-emerald-400' : 'text-rose-400'}`}>{ratio >= 4.5 ? 'Pass' : 'Fail'}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-500">AA Large (3.0:1)</p>
          <p className={`mt-1 text-sm font-semibold ${ratio >= 3 ? 'text-emerald-400' : 'text-rose-400'}`}>{ratio >= 3 ? 'Pass' : 'Fail'}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-500">AAA Normal (7.0:1)</p>
          <p className={`mt-1 text-sm font-semibold ${ratio >= 7 ? 'text-emerald-400' : 'text-rose-400'}`}>{ratio >= 7 ? 'Pass' : 'Fail'}</p>
        </div>
      </div>
    </div>
  )
}

/* ----------------------------------------------------- SVG Wave Generator -- */

export function SvgWaveTool() {
  const [color, setColor] = useState('#38bdf8')
  const [amplitude, setAmplitude] = useState(40)
  const [waves, setWaves] = useState(2)
  const [outUrl, setOutUrl] = useState('')

  const svgMarkup = useMemo(() => {
    const w = 1440
    const h = 240
    const pts: string[] = [`M0,${h}`]
    const steps = 60
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * w
      const y = h / 2 + Math.sin((i / steps) * Math.PI * 2 * waves) * amplitude
      pts.push(`L${x.toFixed(1)},${y.toFixed(1)}`)
    }
    pts.push(`L${w},${h} Z`)
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path fill="${color}" d="${pts.join(' ')}" /></svg>`
  }, [color, amplitude, waves])

  useEffect(() => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    setOutUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [svgMarkup])

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 pt-8">
        <div dangerouslySetInnerHTML={{ __html: svgMarkup }} className="w-full" />
      </div>
      <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-400">
        <label className="flex items-center gap-1.5"><span>Color</span><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-neutral-800 bg-transparent" /></label>
        <label className="flex items-center gap-1.5"><span>Height {amplitude}px</span><input type="range" min={10} max={90} value={amplitude} onChange={(e) => setAmplitude(Number(e.target.value))} className="w-24 accent-brand-accent" /></label>
        <label className="flex items-center gap-1.5"><span>Cycles {waves}</span><input type="range" min={1} max={5} value={waves} onChange={(e) => setWaves(Number(e.target.value))} className="w-24 accent-brand-accent" /></label>
        <div className="ml-auto flex items-center gap-2">
          <CopyBtn value={svgMarkup} />
          {outUrl && (
            <a href={outUrl} download="wave.svg" className={PRIMARY_BTN}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download SVG</span>
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

/* ----------------------------------------------------- Fluid clamp() Scale -- */

export function FluidTypeTool() {
  const [minFont, setMinFont] = useState(18)
  const [maxFont, setMaxFont] = useState(44)
  const [minVw, setMinVw] = useState(375)
  const [maxVw, setMaxVw] = useState(1280)

  const cssRule = useMemo(() => {
    const slope = ((maxFont - minFont) / Math.max(1, maxVw - minVw)) * 100
    const intercept = minFont - (slope * minVw) / 100
    return `font-size: clamp(${(minFont / 16).toFixed(3)}rem, ${intercept.toFixed(2)}px + ${slope.toFixed(3)}vw, ${(maxFont / 16).toFixed(3)}rem);`
  }, [minFont, maxFont, minVw, maxVw])

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="space-y-1 text-xs text-neutral-400"><span>Min size (px)</span><input type="number" min={10} max={120} value={minFont} onChange={(e) => setMinFont(Number(e.target.value) || 16)} className={`${CONTROL} w-full`} /></label>
        <label className="space-y-1 text-xs text-neutral-400"><span>Max size (px)</span><input type="number" min={12} max={160} value={maxFont} onChange={(e) => setMaxFont(Number(e.target.value) || 32)} className={`${CONTROL} w-full`} /></label>
        <label className="space-y-1 text-xs text-neutral-400"><span>Min viewport (px)</span><input type="number" min={240} max={1200} value={minVw} onChange={(e) => setMinVw(Number(e.target.value) || 375)} className={`${CONTROL} w-full`} /></label>
        <label className="space-y-1 text-xs text-neutral-400"><span>Max viewport (px)</span><input type="number" min={400} max={2400} value={maxVw} onChange={(e) => setMaxVw(Number(e.target.value) || 1280)} className={`${CONTROL} w-full`} /></label>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3">
        <code className="truncate font-mono text-xs text-neutral-200">{cssRule}</code>
        <CopyBtn value={cssRule} />
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'

const PHRASES = ['builtwhilebroke', 'Zero uploads']

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function FooterPixelWordmark() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const offscreen = document.createElement('canvas')
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true })
    if (!offCtx) return

    const step = 2.6
    const dot = 1.7
    let cols = 0
    let rows = 0
    let viewW = 0
    let viewH = 0
    let masks: Float32Array[] = []
    let visible = true

    const samplePhrase = (text: string): Float32Array => {
      offscreen.width = cols
      offscreen.height = rows
      offCtx.clearRect(0, 0, cols, rows)
      offCtx.fillStyle = '#ffffff'
      offCtx.textAlign = 'center'
      offCtx.textBaseline = 'middle'

      let fontSize = Math.floor(rows * 0.9)
      offCtx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`
      const measured = offCtx.measureText(text).width
      if (measured > 0) {
        const widthRatio = (cols * 0.97) / measured
        if (widthRatio < 1) {
          fontSize = Math.max(10, Math.floor(fontSize * widthRatio))
          offCtx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`
        }
      }
      offCtx.fillText(text, cols / 2, rows / 2 + 0.5)

      const img = offCtx.getImageData(0, 0, cols, rows).data
      const mask = new Float32Array(cols * rows)
      for (let i = 0; i < cols * rows; i++) {
        const a = img[i * 4 + 3] / 255
        mask[i] = a > 0.08 ? Math.min(1, Math.pow(a, 0.82) * 1.12) : 0
      }
      return mask
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const holdMs = 3400
    const transMs = 1600
    const cycleMs = holdMs + transMs
    const start = performance.now()
    let raf = 0
    let timer = 0

    const schedule = () => {
      if (!visible || raf || timer) return
      raf = requestAnimationFrame(draw)
    }

    const draw = (now: number) => {
      raf = 0
      const elapsed = now - start
      const phraseCount = masks.length || 1
      const idx = reducedMotion ? 0 : Math.floor(elapsed / cycleMs) % phraseCount
      const nextIdx = (idx + 1) % phraseCount
      const inCycle = reducedMotion ? 0 : elapsed % cycleMs
      const progress = inCycle > holdMs ? (inCycle - holdMs) / transMs : 0

      const curMask = masks[idx]
      const nextMask = masks[nextIdx]
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--color-brand-accent').trim() || '#f4f3ef'

      const offsetX = (viewW - cols * step) / 2
      const offsetY = (viewH - rows * step) / 2

      ctx.clearRect(0, 0, viewW, viewH)
      ctx.fillStyle = accent

      for (let r = 0; r < rows; r++) {
        const y = offsetY + r * step + (step - dot) / 2
        const rowNorm = r / rows
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c
          const a = curMask?.[i] ?? 0
          const b = nextMask?.[i] ?? 0
          if (a === 0 && b === 0) continue

          let alpha = a
          if (progress > 0) {
            const wave = (c / cols) * 0.42 + rowNorm * 0.14
            const noise = (((c * 97 + r * 53) % 23) / 23) * 0.16
            const delay = wave + noise
            const localT = Math.max(0, Math.min(1, (progress - delay) / 0.28))
            const eased = easeInOutCubic(localT)
            alpha = a * (1 - eased) + b * eased
          }

          if (alpha <= 0.025) continue
          ctx.globalAlpha = alpha
          ctx.fillRect(offsetX + c * step + (step - dot) / 2, y, dot, dot)
        }
      }
      ctx.globalAlpha = 1

      if (reducedMotion || !visible) return
      if (progress > 0) {
        raf = requestAnimationFrame(draw)
      } else {
        const waitMs = Math.max(16, holdMs - inCycle)
        timer = window.setTimeout(() => {
          timer = 0
          schedule()
        }, waitMs)
      }
    }

    const rebuild = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      viewW = Math.max(300, Math.round(rect.width))
      viewH = Math.max(96, Math.round(rect.height))
      canvas.width = viewW * dpr
      canvas.height = viewH * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.max(100, Math.floor(viewW / step))
      rows = Math.max(28, Math.floor(viewH / step))
      masks = PHRASES.map((p) => samplePhrase(p))
      schedule()
    }

    rebuild()
    const ro = new ResizeObserver(rebuild)
    ro.observe(canvas)

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
        if (visible) {
          schedule()
        } else {
          if (raf) { cancelAnimationFrame(raf); raf = 0 }
          if (timer) { clearTimeout(timer); timer = 0 }
        }
      },
      { threshold: 0.01 },
    )
    io.observe(canvas)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (timer) clearTimeout(timer)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return (
    <div className="py-1.5" aria-hidden="true">
      <canvas ref={canvasRef} className="block h-28 w-full sm:h-40" />
    </div>
  )
}

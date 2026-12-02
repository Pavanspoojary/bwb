import { useCallback, useEffect, useRef, useState } from 'react'
import { Gamepad2, Maximize2, Monitor, RotateCcw } from 'lucide-react'

const PIXEL_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Red', hex: '#ff0000' },
  { name: 'Green', hex: '#00ff00' },
  { name: 'Blue', hex: '#0000ff' },
  { name: 'Cyan', hex: '#00ffff' },
  { name: 'Magenta', hex: '#ff00ff' },
  { name: 'Yellow', hex: '#ffff00' },
  { name: '50% Gray', hex: '#808080' },
]

export function DeadPixelTester() {
  const [active, setActive] = useState(false)
  const [colorIdx, setColorIdx] = useState(0)
  const overlayRef = useRef<HTMLDivElement>(null)

  const exitTest = useCallback(() => {
    setActive(false)
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    }
  }, [])

  const startTest = async (startIdx = 0) => {
    setColorIdx(startIdx)
    setActive(true)
    requestAnimationFrame(() => {
      const el = overlayRef.current
      if (el && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          // Fullscreen blocked by browser policy; fixed inset-0 overlay remains active.
        })
      }
    })
  }

  useEffect(() => {
    if (!active) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        exitTest()
      } else if (e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault()
        setColorIdx((i) => (i + 1) % PIXEL_COLORS.length)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setColorIdx((i) => (i - 1 + PIXEL_COLORS.length) % PIXEL_COLORS.length)
      }
    }
    function onFsChange() {
      if (!document.fullscreenElement) setActive(false)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('fullscreenchange', onFsChange)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('fullscreenchange', onFsChange)
    }
  }, [active, exitTest])

  const current = PIXEL_COLORS[colorIdx]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-400">
          Inspect your display for stuck, hot, or dead subpixels across full-screen solid colors.
        </p>
        <button
          type="button"
          onClick={() => void startTest(0)}
          className="inline-flex items-center gap-1.5 rounded-md bg-brand-accent px-3.5 py-1.5 text-xs font-semibold text-brand-ink hover:bg-brand-hover"
        >
          <Maximize2 className="size-3.5" aria-hidden="true" />
          <span>Launch Fullscreen Test</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
        {PIXEL_COLORS.map((c, idx) => (
          <button
            key={c.name}
            type="button"
            onClick={() => void startTest(idx)}
            className="flex flex-col items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950 p-2 text-[11px] text-neutral-300 hover:border-neutral-700"
          >
            <span className="h-7 w-full rounded border border-neutral-700/60" style={{ backgroundColor: c.hex }} />
            <span>{c.name}</span>
          </button>
        ))}
      </div>

      {active && (
        <div
          ref={overlayRef}
          className="fixed inset-0 z-50 flex items-end justify-center p-6"
          style={{ backgroundColor: current.hex }}
        >
          <button
            type="button"
            aria-label={`Dead pixel test color ${current.name}. Click or press Space for next color, Escape to exit.`}
            onClick={() => setColorIdx((i) => (i + 1) % PIXEL_COLORS.length)}
            className="absolute inset-0 cursor-pointer focus-visible:outline-none"
          />
          <div className="relative z-10 flex items-center gap-3 rounded-full border border-neutral-700 bg-neutral-950/85 px-4 py-2 text-xs text-neutral-100 backdrop-blur">
            <span className="font-mono">{current.name} ({colorIdx + 1}/{PIXEL_COLORS.length})</span>
            <span className="text-neutral-400">Click / Space: Next</span>
            <button
              type="button"
              onClick={exitTest}
              className="rounded bg-brand-accent px-2.5 py-0.5 font-semibold text-brand-ink"
            >
              Exit
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function RefreshRateTester() {
  const [hz, setHz] = useState<number | null>(null)
  const [frameMs, setFrameMs] = useState<number | null>(null)
  const [jitterMs, setJitterMs] = useState<number | null>(null)
  const [measuring, setMeasuring] = useState(true)
  const [runId, setRunId] = useState(0)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let rafId = 0
    let last = performance.now()
    const deltas: number[] = []
    setMeasuring(true)

    const tick = (now: number) => {
      const dt = now - last
      last = now
      if (dt > 1 && dt < 100) {
        deltas.push(dt)
        if (deltas.length > 120) deltas.shift()
        if (deltas.length >= 20) {
          const sorted = [...deltas].sort((a, b) => a - b)
          const median = sorted[Math.floor(sorted.length / 2)]
          const estHz = Math.round(1000 / median)
          const spread = sorted[sorted.length - 1] - sorted[0]
          setHz(estHz)
          setFrameMs(Number(median.toFixed(2)))
          setJitterMs(Number(spread.toFixed(2)))
          if (deltas.length >= 90) setMeasuring(false)
        }
      }
      if (dotRef.current) {
        const x = ((now * 0.28) % 100)
        dotRef.current.style.left = `${x}%`
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [runId])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-3 text-xs font-mono">
          <div className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2">
            <div className="text-neutral-400">Estimated</div>
            <div className="mt-0.5 text-base font-semibold text-brand-signal">{hz ? `${hz} Hz` : '...'}</div>
          </div>
          <div className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2">
            <div className="text-neutral-400">Frame time</div>
            <div className="mt-0.5 text-base font-semibold text-neutral-100">{frameMs ? `${frameMs} ms` : '...'}</div>
          </div>
          <div className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2">
            <div className="text-neutral-400">Jitter</div>
            <div className="mt-0.5 text-base font-semibold text-neutral-100">{jitterMs !== null ? `${jitterMs} ms` : '...'}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRunId((r) => r + 1)}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:border-neutral-700 hover:text-neutral-100"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          <span>{measuring ? 'Sampling...' : 'Re-measure'}</span>
        </button>
      </div>

      <div className="relative h-14 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
        <div
          ref={dotRef}
          className="absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-accent"
          aria-hidden="true"
        />
      </div>

      <p className="flex items-center gap-2 text-xs text-neutral-400">
        <Monitor className="size-3.5 text-brand-signal" aria-hidden="true" />
        <span>
          Measured via `requestAnimationFrame` callback cadence. Browsers with battery saver or frame throttling may cap output to 60 Hz.
        </span>
      </p>
    </div>
  )
}

interface GamepadSnapshot {
  id: string
  index: number
  axes: number[]
  buttons: { pressed: boolean; value: number }[]
  hasRumble: boolean
}

function StickPad({ label, x, y }: { label: string; x: number; y: number }) {
  const drift = Math.hypot(x, y)
  const hasDrift = drift > 0.08
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
      <div className="flex w-full items-center justify-between text-xs font-mono">
        <span className="text-neutral-300">{label}</span>
        <span className={hasDrift ? 'text-brand-signal' : 'text-emerald-300'}>
          {hasDrift ? `Drift ${drift.toFixed(3)}` : 'Centered'}
        </span>
      </div>
      <div className="relative size-36 rounded-full border border-neutral-700 bg-neutral-900">
        <div className="absolute inset-0 m-auto size-6 rounded-full border border-dashed border-neutral-700" />
        <div className="absolute left-1/2 top-0 h-full w-px bg-neutral-800" />
        <div className="absolute left-0 top-1/2 h-px w-full bg-neutral-800" />
        <div
          className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-accent"
          style={{ left: `${50 + x * 44}%`, top: `${50 + y * 44}%` }}
        />
      </div>
      <div className="font-mono text-[11px] text-neutral-400">
        X: {x.toFixed(3)} · Y: {y.toFixed(3)}
      </div>
    </div>
  )
}

export function GamepadTester() {
  const [pad, setPad] = useState<GamepadSnapshot | null>(null)

  useEffect(() => {
    let rafId = 0
    const poll = () => {
      const list = navigator.getGamepads ? navigator.getGamepads() : []
      const first = Array.from(list).find((g): g is Gamepad => g !== null && g.connected)
      if (first) {
        setPad({
          id: first.id,
          index: first.index,
          axes: Array.from(first.axes),
          buttons: first.buttons.map((b) => ({ pressed: b.pressed, value: b.value })),
          hasRumble: Boolean(first.vibrationActuator),
        })
      } else {
        setPad(null)
      }
      rafId = requestAnimationFrame(poll)
    }
    rafId = requestAnimationFrame(poll)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const triggerRumble = () => {
    const first = navigator.getGamepads?.()[pad?.index ?? 0]
    if (first?.vibrationActuator) {
      void first.vibrationActuator.playEffect('dual-rumble', {
        duration: 350,
        strongMagnitude: 0.7,
        weakMagnitude: 0.4,
      })
    }
  }

  if (!pad) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-6 text-center">
        <Gamepad2 className="mb-3 size-6 text-brand-signal" aria-hidden="true" />
        <p className="text-sm font-semibold text-neutral-100">Connect a controller and press any button</p>
        <p className="mt-1 text-xs text-neutral-400">
          Supports Xbox, PlayStation DualSense/DualShock, Switch Pro, and USB/Bluetooth HID gamepads.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-neutral-100">{pad.id}</p>
          <p className="font-mono text-[11px] text-neutral-400">
            {pad.axes.length} axes · {pad.buttons.length} buttons
          </p>
        </div>
        {pad.hasRumble && (
          <button
            type="button"
            onClick={triggerRumble}
            className="rounded-md bg-brand-accent px-3 py-1.5 text-xs font-semibold text-brand-ink hover:bg-brand-hover"
          >
            Test Rumble
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StickPad label="Left Stick" x={pad.axes[0] ?? 0} y={pad.axes[1] ?? 0} />
        <StickPad label="Right Stick" x={pad.axes[2] ?? 0} y={pad.axes[3] ?? 0} />
      </div>

      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {pad.buttons.map((b, i) => (
          <div
            key={i}
            className={`rounded-md border px-2 py-1.5 text-center font-mono text-[11px] ${
              b.pressed
                ? 'border-brand-accent bg-brand-accent font-semibold text-brand-ink'
                : 'border-neutral-800 bg-neutral-950 text-neutral-400'
            }`}
          >
            B{i} {b.value > 0 && b.value < 1 ? `(${b.value.toFixed(1)})` : ''}
          </div>
        ))}
      </div>
    </div>
  )
}

interface TouchPoint {
  id: number
  x: number
  y: number
  type: string
  pressure: number
  color: string
}

const TOUCH_PALETTE = ['#fcd34d', '#38bdf8', '#f472b6', '#34d399', '#fb923c', '#a78bfa']

export function TouchscreenTester() {
  const [activePoints, setActivePoints] = useState<TouchPoint[]>([])
  const [maxTouches, setMaxTouches] = useState(0)
  const [totalStrokes, setTotalStrokes] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const prevPos = useRef<Map<number, { x: number; y: number }>>(new Map())

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = toLocal(e)
    prevPos.current.set(e.pointerId, pt)
    const color = TOUCH_PALETTE[e.pointerId % TOUCH_PALETTE.length]
    setTotalStrokes((s) => s + 1)
    setActivePoints((prev) => {
      const next = [
        ...prev.filter((p) => p.id !== e.pointerId),
        { id: e.pointerId, x: Math.round(pt.x), y: Math.round(pt.y), type: e.pointerType, pressure: e.pressure, color },
      ]
      setMaxTouches((m) => Math.max(m, next.length))
      return next
    })
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!prevPos.current.has(e.pointerId)) return
    const pt = toLocal(e)
    const last = prevPos.current.get(e.pointerId)!
    const color = TOUCH_PALETTE[e.pointerId % TOUCH_PALETTE.length]
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) {
      ctx.strokeStyle = color
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(pt.x, pt.y)
      ctx.stroke()
    }
    prevPos.current.set(e.pointerId, pt)
    setActivePoints((prev) =>
      prev.map((p) => (p.id === e.pointerId ? { ...p, x: Math.round(pt.x), y: Math.round(pt.y), pressure: e.pressure } : p))
    )
  }

  const endPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    prevPos.current.delete(e.pointerId)
    setActivePoints((prev) => prev.filter((p) => p.id !== e.pointerId))
  }

  const clearPad = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
    prevPos.current.clear()
    setActivePoints([])
    setMaxTouches(0)
    setTotalStrokes(0)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-neutral-400">
          <span>
            Active touches: <strong className="text-brand-signal">{activePoints.length}</strong>
          </span>
          <span>
            Max multi-touch: <strong className="text-neutral-100">{maxTouches}</strong>
          </span>
          <span>
            Contacts: <strong className="text-neutral-100">{totalStrokes}</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={clearPad}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:border-neutral-700 hover:text-neutral-100"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear Pad
        </button>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
        <canvas
          ref={canvasRef}
          width={800}
          height={360}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          className="block h-64 w-full touch-none cursor-crosshair sm:h-72"
        />
        {activePoints.length === 0 && totalStrokes === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <span className="text-sm font-semibold text-neutral-200">Touch or drag with multiple fingers</span>
            <span className="mt-1 text-xs text-neutral-400">
              Tracks simultaneous multi-touch points, dead zones, stylus pressure, and drag continuity.
            </span>
          </div>
        )}
      </div>

      {activePoints.length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          {activePoints.map((p) => (
            <span key={p.id} className="rounded border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-neutral-200">
              #{p.id} ({p.type}) · {p.x}, {p.y}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

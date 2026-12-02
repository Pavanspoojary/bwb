import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'

const KEY_ROWS: { code: string; label: string; w?: string }[][] = [
  [
    { code: 'Escape', label: 'Esc', w: 'w-11' },
    { code: 'F1', label: 'F1' },
    { code: 'F2', label: 'F2' },
    { code: 'F3', label: 'F3' },
    { code: 'F4', label: 'F4' },
    { code: 'F5', label: 'F5' },
    { code: 'F6', label: 'F6' },
    { code: 'F7', label: 'F7' },
    { code: 'F8', label: 'F8' },
    { code: 'F9', label: 'F9' },
    { code: 'F10', label: 'F10' },
    { code: 'F11', label: 'F11' },
    { code: 'F12', label: 'F12' },
  ],
  [
    { code: 'Backquote', label: '`' },
    { code: 'Digit1', label: '1' },
    { code: 'Digit2', label: '2' },
    { code: 'Digit3', label: '3' },
    { code: 'Digit4', label: '4' },
    { code: 'Digit5', label: '5' },
    { code: 'Digit6', label: '6' },
    { code: 'Digit7', label: '7' },
    { code: 'Digit8', label: '8' },
    { code: 'Digit9', label: '9' },
    { code: 'Digit0', label: '0' },
    { code: 'Minus', label: '-' },
    { code: 'Equal', label: '=' },
    { code: 'Backspace', label: 'Backspace', w: 'w-20' },
  ],
  [
    { code: 'Tab', label: 'Tab', w: 'w-14' },
    { code: 'KeyQ', label: 'Q' },
    { code: 'KeyW', label: 'W' },
    { code: 'KeyE', label: 'E' },
    { code: 'KeyR', label: 'R' },
    { code: 'KeyT', label: 'T' },
    { code: 'KeyY', label: 'Y' },
    { code: 'KeyU', label: 'U' },
    { code: 'KeyI', label: 'I' },
    { code: 'KeyO', label: 'O' },
    { code: 'KeyP', label: 'P' },
    { code: 'BracketLeft', label: '[' },
    { code: 'BracketRight', label: ']' },
    { code: 'Backslash', label: '\\', w: 'w-14' },
  ],
  [
    { code: 'CapsLock', label: 'Caps', w: 'w-16' },
    { code: 'KeyA', label: 'A' },
    { code: 'KeyS', label: 'S' },
    { code: 'KeyD', label: 'D' },
    { code: 'KeyF', label: 'F' },
    { code: 'KeyG', label: 'G' },
    { code: 'KeyH', label: 'H' },
    { code: 'KeyJ', label: 'J' },
    { code: 'KeyK', label: 'K' },
    { code: 'KeyL', label: 'L' },
    { code: 'Semicolon', label: ';' },
    { code: 'Quote', label: "'" },
    { code: 'Enter', label: 'Enter', w: 'w-20' },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', w: 'w-22' },
    { code: 'KeyZ', label: 'Z' },
    { code: 'KeyX', label: 'X' },
    { code: 'KeyC', label: 'C' },
    { code: 'KeyV', label: 'V' },
    { code: 'KeyB', label: 'B' },
    { code: 'KeyN', label: 'N' },
    { code: 'KeyM', label: 'M' },
    { code: 'Comma', label: ',' },
    { code: 'Period', label: '.' },
    { code: 'Slash', label: '/' },
    { code: 'ShiftRight', label: 'Shift', w: 'w-22' },
  ],
  [
    { code: 'ControlLeft', label: 'Ctrl', w: 'w-14' },
    { code: 'MetaLeft', label: 'Cmd/Win', w: 'w-16' },
    { code: 'AltLeft', label: 'Alt', w: 'w-12' },
    { code: 'Space', label: 'Space', w: 'flex-1 min-w-32' },
    { code: 'AltRight', label: 'Alt', w: 'w-12' },
    { code: 'MetaRight', label: 'Cmd', w: 'w-14' },
    { code: 'ControlRight', label: 'Ctrl', w: 'w-14' },
  ],
]

const NAV_KEYS = [
  { code: 'ArrowUp', label: 'Up' },
  { code: 'ArrowLeft', label: 'Left' },
  { code: 'ArrowDown', label: 'Down' },
  { code: 'ArrowRight', label: 'Right' },
]

export function KeyboardTester() {
  const [pressed, setPressed] = useState<Set<string>>(() => new Set())
  const [tested, setTested] = useState<Set<string>>(() => new Set())
  const [maxRollover, setMaxRollover] = useState(0)
  const [lastEvent, setLastEvent] = useState<{ key: string; code: string; repeat: boolean } | null>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
        e.preventDefault()
      }
      setLastEvent({ key: e.key === ' ' ? 'Space' : e.key, code: e.code, repeat: e.repeat })
      setPressed((prev) => {
        const next = new Set(prev)
        next.add(e.code)
        setMaxRollover((m) => Math.max(m, next.size))
        return next
      })
      setTested((prev) => {
        if (prev.has(e.code)) return prev
        const next = new Set(prev)
        next.add(e.code)
        return next
      })
    }

    function onKeyUp(e: KeyboardEvent) {
      setPressed((prev) => {
        if (!prev.has(e.code)) return prev
        const next = new Set(prev)
        next.delete(e.code)
        return next
      })
    }

    function onBlur() {
      setPressed(new Set())
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  const reset = () => {
    setPressed(new Set())
    setTested(new Set())
    setMaxRollover(0)
    setLastEvent(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-neutral-400">
          <span>
            Tested: <strong className="text-neutral-100">{tested.size}</strong>
          </span>
          <span>
            Held: <strong className="text-brand-signal">{pressed.size}</strong>
          </span>
          <span>
            Max rollover: <strong className="text-neutral-100">{maxRollover}KRO</strong>
          </span>
          {lastEvent && (
            <span className="rounded border border-neutral-800 bg-neutral-950 px-2 py-0.5 text-neutral-200">
              {lastEvent.code} ({lastEvent.key})
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:border-neutral-700 hover:text-neutral-100"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="min-w-[640px] space-y-1.5 rounded-xl border border-neutral-800 bg-neutral-950 p-3">
          {KEY_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex gap-1.5">
              {row.map((k) => {
                const isDown = pressed.has(k.code)
                const isDone = tested.has(k.code)
                return (
                  <div
                    key={k.code}
                    className={`flex h-9 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] transition-[background-color,border-color,color] duration-75 select-none ${
                      k.w ?? 'flex-1 min-w-8'
                    } ${
                      isDown
                        ? 'border-brand-accent bg-brand-accent font-semibold text-brand-ink'
                        : isDone
                          ? 'border-brand-accent/40 bg-brand-accent/15 text-brand-signal'
                          : 'border-neutral-800 bg-neutral-900 text-neutral-400'
                    }`}
                  >
                    {k.label}
                  </div>
                )
              })}
            </div>
          ))}
          <div className="flex justify-end gap-1.5 pt-1">
            {NAV_KEYS.map((k) => {
              const isDown = pressed.has(k.code)
              const isDone = tested.has(k.code)
              return (
                <div
                  key={k.code}
                  className={`flex h-8 w-14 items-center justify-center rounded-md border font-mono text-[11px] select-none ${
                    isDown
                      ? 'border-brand-accent bg-brand-accent font-semibold text-brand-ink'
                      : isDone
                        ? 'border-brand-accent/40 bg-brand-accent/15 text-brand-signal'
                        : 'border-neutral-800 bg-neutral-900 text-neutral-400'
                  }`}
                >
                  {k.label}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <p className="text-xs text-neutral-400">
        Press any key on your keyboard. Yellow highlights active keys; tinted keys show verified switches.
      </p>
    </div>
  )
}

interface ClickLogEntry {
  id: number
  button: string
  deltaMs: number | null
  fault: boolean
}

const BUTTON_NAMES: Record<number, string> = {
  0: 'Left',
  1: 'Middle',
  2: 'Right',
  3: 'Back',
  4: 'Forward',
}

export function MouseDoubleClickTester() {
  const [thresholdMs, setThresholdMs] = useState(80)
  const [totalClicks, setTotalClicks] = useState(0)
  const [faultCount, setFaultCount] = useState(0)
  const [minDelta, setMinDelta] = useState<number | null>(null)
  const [log, setLog] = useState<ClickLogEntry[]>([])
  const lastTimes = useRef<Map<number, number>>(new Map())
  const nextId = useRef(1)

  const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    const now = performance.now()
    const prev = lastTimes.current.get(e.button)
    lastTimes.current.set(e.button, now)

    const deltaMs = prev !== undefined ? Math.round(now - prev) : null
    const fault = deltaMs !== null && deltaMs < thresholdMs

    setTotalClicks((c) => c + 1)
    if (fault) setFaultCount((f) => f + 1)
    if (deltaMs !== null) {
      setMinDelta((m) => (m === null ? deltaMs : Math.min(m, deltaMs)))
    }
    setLog((prevLog) => [
      { id: nextId.current++, button: BUTTON_NAMES[e.button] ?? `Btn ${e.button}`, deltaMs, fault },
      ...prevLog.slice(0, 11),
    ])
  }

  const reset = () => {
    lastTimes.current.clear()
    setTotalClicks(0)
    setFaultCount(0)
    setMinDelta(null)
    setLog([])
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-neutral-400">
          <span>
            Clicks: <strong className="text-neutral-100">{totalClicks}</strong>
          </span>
          <span>
            Chatter faults (&lt;{thresholdMs}ms):{' '}
            <strong className={faultCount > 0 ? 'text-red-300' : 'text-emerald-300'}>{faultCount}</strong>
          </span>
          <span>
            Fastest: <strong className="text-brand-signal">{minDelta !== null ? `${minDelta} ms` : '--'}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-neutral-400">
            <span>Threshold (ms)</span>
            <input
              type="number"
              min={20}
              max={250}
              value={thresholdMs}
              onChange={(e) => setThresholdMs(Math.max(20, Math.min(250, Number(e.target.value) || 80)))}
              className="w-16 rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 font-mono text-xs text-neutral-100"
            />
          </label>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:border-neutral-700 hover:text-neutral-100"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <button
        type="button"
        onMouseDown={handleMouseDown}
        onContextMenu={(e) => e.preventDefault()}
        className={`flex min-h-44 w-full flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
          faultCount > 0
            ? 'border-red-400/50 bg-red-950/20'
            : 'border-neutral-700 bg-neutral-950 hover:border-brand-accent/60'
        }`}
      >
        <span className="text-sm font-semibold text-neutral-100">Click rapidly here (Left, Middle, or Right)</span>
        <span className="mt-1 text-xs text-neutral-400">
          Single clicks faster than {thresholdMs} ms on the same switch are flagged as double-click chatter.
        </span>
      </button>

      {log.length > 0 && (
        <div className="divide-y divide-neutral-800 rounded-lg border border-neutral-800 bg-neutral-950 text-xs font-mono">
          {log.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between px-3 py-2">
              <span className="text-neutral-200">{entry.button} button</span>
              <span className={entry.fault ? 'font-semibold text-red-300' : 'text-neutral-400'}>
                {entry.deltaMs !== null ? `${entry.deltaMs} ms` : 'First click'}
                {entry.fault ? ' · Chatter detected' : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function PollingRateTester() {
  const [liveHz, setLiveHz] = useState(0)
  const [peakHz, setPeakHz] = useState(0)
  const [avgHz, setAvgHz] = useState(0)
  const [samples, setSamples] = useState<number[]>([])
  const [active, setActive] = useState(false)
  const timestamps = useRef<number[]>([])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    setActive(true)
    const native = e.nativeEvent
    const coalesced = typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : [native]
    const now = performance.now()

    for (const ev of coalesced) {
      timestamps.current.push(ev.timeStamp || now)
    }

    const cutoff = (coalesced[coalesced.length - 1]?.timeStamp || now) - 1000
    timestamps.current = timestamps.current.filter((t) => t >= cutoff)

    const hz = timestamps.current.length
    setLiveHz(hz)
    setPeakHz((p) => Math.max(p, hz))
    setSamples((prev) => {
      const next = [...prev.slice(-29), hz]
      const sum = next.reduce((a, b) => a + b, 0)
      setAvgHz(Math.round(sum / next.length))
      return next
    })
  }

  const reset = () => {
    timestamps.current = []
    setLiveHz(0)
    setPeakHz(0)
    setAvgHz(0)
    setSamples([])
    setActive(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-3 text-xs font-mono">
          <div className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2">
            <div className="text-neutral-400">Live</div>
            <div className="mt-0.5 text-base font-semibold text-brand-signal">{liveHz} Hz</div>
          </div>
          <div className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2">
            <div className="text-neutral-400">Peak</div>
            <div className="mt-0.5 text-base font-semibold text-neutral-100">{peakHz} Hz</div>
          </div>
          <div className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2">
            <div className="text-neutral-400">Average</div>
            <div className="mt-0.5 text-base font-semibold text-neutral-100">{avgHz} Hz</div>
          </div>
        </div>

        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:border-neutral-700 hover:text-neutral-100"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setActive(false)}
        className={`flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors select-none ${
          active ? 'border-brand-accent/70 bg-brand-accent/[0.04]' : 'border-neutral-700 bg-neutral-950'
        }`}
      >
        <span className="text-sm font-semibold text-neutral-100">Move your mouse in continuous circles here</span>
        <span className="mt-1 text-xs text-neutral-400">
          Uses pointer coalesced events (`getCoalescedEvents`) to read hardware report rate (125 Hz to 8000 Hz).
        </span>
      </div>

      {samples.length > 0 && (
        <div className="flex h-14 items-end gap-1 rounded-lg border border-neutral-800 bg-neutral-950 p-2" aria-hidden="true">
          {samples.map((hz, i) => {
            const pct = Math.min(100, Math.max(6, Math.round((hz / Math.max(1000, peakHz)) * 100)))
            return <div key={i} className="flex-1 rounded-sm bg-brand-accent/80" style={{ height: `${pct}%` }} />
          })}
        </div>
      )}
    </div>
  )
}

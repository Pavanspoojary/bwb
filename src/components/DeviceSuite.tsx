import { useEffect, useState } from 'react'
import {
  Camera,
  Gamepad2,
  Hand,
  Headphones,
  Keyboard,
  LockKeyhole,
  Mic,
  Monitor,
  MousePointerClick,
  Activity,
  Tv,
} from 'lucide-react'
import { KeyboardTester, MouseDoubleClickTester, PollingRateTester } from './devices/InputTests'
import { HeadphoneTester, MicrophoneTester, WebcamTester } from './devices/AvTests'
import { DeadPixelTester, GamepadTester, RefreshRateTester, TouchscreenTester } from './devices/DisplayTouchTests'

export type DeviceToolId =
  | 'keyboard'
  | 'mouse-double-click'
  | 'polling-rate'
  | 'mic'
  | 'webcam'
  | 'dead-pixel'
  | 'headphones'
  | 'gamepad'
  | 'refresh-rate'
  | 'touchscreen'

interface DeviceToolMeta {
  id: DeviceToolId
  label: string
  short: string
  description: string
  icon: typeof Keyboard
}

const TOOLS: DeviceToolMeta[] = [
  {
    id: 'keyboard',
    label: 'Keyboard tester',
    short: 'Keyboard',
    description: 'Check every key switch, modifier, and simultaneous N-key rollover.',
    icon: Keyboard,
  },
  {
    id: 'mouse-double-click',
    label: 'Mouse double-click tester',
    short: 'Double-click',
    description: 'Detect switch chatter and unintended double-clicks down to the millisecond.',
    icon: MousePointerClick,
  },
  {
    id: 'polling-rate',
    label: 'Mouse polling rate tester',
    short: 'Polling rate',
    description: 'Measure real-time mouse report frequency (125 Hz to 8000 Hz) via coalesced pointer events.',
    icon: Activity,
  },
  {
    id: 'mic',
    label: 'Microphone tester',
    short: 'Microphone',
    description: 'Inspect live input gain, waveform, sample rate, and record a quick playback check.',
    icon: Mic,
  },
  {
    id: 'webcam',
    label: 'Webcam tester',
    short: 'Webcam',
    description: 'Preview your camera feed, check resolution/FPS, flip mirror, and capture a PNG frame.',
    icon: Camera,
  },
  {
    id: 'dead-pixel',
    label: 'Dead pixel tester',
    short: 'Dead pixel',
    description: 'Cycle fullscreen calibrated colors to spot dead, stuck, or hot display subpixels.',
    icon: Tv,
  },
  {
    id: 'headphones',
    label: 'Headphone L/R tester',
    short: 'Headphones',
    description: 'Isolate left/right stereo channels, center balance, and run a 40 Hz–14 kHz driver sweep.',
    icon: Headphones,
  },
  {
    id: 'gamepad',
    label: 'Gamepad & drift tester',
    short: 'Gamepad drift',
    description: 'Check analog stick drift against a deadzone ring, test buttons, and trigger rumble.',
    icon: Gamepad2,
  },
  {
    id: 'refresh-rate',
    label: 'Screen refresh rate estimator',
    short: 'Refresh rate',
    description: 'Estimate display refresh rate (Hz), frame time (ms), and frame pacing jitter.',
    icon: Monitor,
  },
  {
    id: 'touchscreen',
    label: 'Touchscreen tester',
    short: 'Touchscreen',
    description: 'Test multi-finger touch points, drag continuity, and dead zones on touch displays.',
    icon: Hand,
  },
]

const VALID_IDS = new Set<DeviceToolId>(TOOLS.map((t) => t.id))

function initialToolFromHash(): DeviceToolId {
  if (typeof window === 'undefined') return 'keyboard'
  const hash = window.location.hash.replace(/^#/, '') as DeviceToolId
  return VALID_IDS.has(hash) ? hash : 'keyboard'
}

export function DeviceSuite() {
  const [activeTool, setActiveTool] = useState<DeviceToolId>(initialToolFromHash)

  useEffect(() => {
    function onHashChange() {
      const hash = window.location.hash.replace(/^#/, '') as DeviceToolId
      if (VALID_IDS.has(hash)) setActiveTool(hash)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const selectTool = (id: DeviceToolId) => {
    setActiveTool(id)
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${id}`)
    }
  }

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="devices-heading">
      <div className="mb-8 text-center">
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.14em] text-brand-signal">
          Product 02 · Hardware diagnostics
        </p>
        <h1
          id="devices-heading"
          className="text-[clamp(2.25rem,6vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.045em]"
        >
          Device testing suite
        </h1>
        <p className="mt-3 text-sm sm:text-base text-neutral-400">
          10 browser-native diagnostics for input switches, audio, video, displays, gamepads, and touchscreens.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5" role="tablist" aria-label="Hardware test tools">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const selected = tool.id === activeTool
          return (
            <button
              key={tool.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => selectTool(tool.id)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                selected
                  ? 'border-brand-accent/60 bg-brand-accent/15 text-brand-signal'
                  : 'border-neutral-800 bg-converter-surface text-neutral-300 hover:border-neutral-700 hover:text-neutral-100'
              }`}
            >
              <Icon className={`size-3.5 shrink-0 ${selected ? 'text-brand-signal' : 'text-neutral-400'}`} aria-hidden="true" />
              <span className="truncate">{tool.short}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
        <div className="mb-5 border-b border-neutral-800 pb-4">
          <h2 className="text-lg font-semibold tracking-tight text-neutral-100">{current.label}</h2>
          <p className="mt-1 text-xs text-neutral-400">{current.description}</p>
        </div>

        {activeTool === 'keyboard' && <KeyboardTester />}
        {activeTool === 'mouse-double-click' && <MouseDoubleClickTester />}
        {activeTool === 'polling-rate' && <PollingRateTester />}
        {activeTool === 'mic' && <MicrophoneTester />}
        {activeTool === 'webcam' && <WebcamTester />}
        {activeTool === 'dead-pixel' && <DeadPixelTester />}
        {activeTool === 'headphones' && <HeadphoneTester />}
        {activeTool === 'gamepad' && <GamepadTester />}
        {activeTool === 'refresh-rate' && <RefreshRateTester />}
        {activeTool === 'touchscreen' && <TouchscreenTester />}
      </div>

      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-neutral-400">
        <LockKeyhole className="size-3.5 shrink-0 text-brand-signal" aria-hidden="true" />
        <span>All sensor, camera, and audio diagnostics stay local in your browser.</span>
      </p>
    </section>
  )
}

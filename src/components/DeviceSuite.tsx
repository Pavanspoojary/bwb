import { useEffect, useState } from 'react'
import {
  Camera,
  ChevronDown,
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
import { Link, navigate } from '../lib/seo/router'
import { deviceToolPath, type Page } from '../lib/seo/pages'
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

export function DeviceSuite({ page }: { page?: Page }) {
  const [activeTool, setActiveTool] = useState<DeviceToolId>(() => {
    if (page?.deviceTool && VALID_IDS.has(page.deviceTool as DeviceToolId)) {
      return page.deviceTool as DeviceToolId
    }
    return initialToolFromHash()
  })

  useEffect(() => {
    if (page?.deviceTool && VALID_IDS.has(page.deviceTool as DeviceToolId)) {
      setActiveTool(page.deviceTool as DeviceToolId)
    }
  }, [page?.deviceTool])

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
    navigate(deviceToolPath(id), { keepScroll: true })
  }

  const current = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0]

  return (
    <section className="pb-12 pt-8 sm:pb-16 sm:pt-12" aria-labelledby="devices-heading">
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
        <h1
          id="devices-heading"
          className="text-[clamp(2rem,5vw,3.15rem)] font-medium leading-[1.05] tracking-[-0.035em]"
        >
          {page?.h1 ?? 'Device testing suite'}
        </h1>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Hardware test tools">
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
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                selected
                  ? 'bg-brand-accent text-brand-ink'
                  : 'border border-neutral-800/90 bg-neutral-900/40 text-neutral-400 hover:border-neutral-700 hover:text-neutral-100'
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{tool.short}</span>
            </button>
          )
        })}
      </div>

      <div key={activeTool} className="bwb-enter mt-5 rounded-2xl border border-neutral-800 bg-converter-surface p-4 sm:p-6">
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

      {page && (page.faqs.length > 0 || page.intro.length > 0) && (
        <details className="group mt-8 border-t border-neutral-800/70 pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-medium uppercase tracking-[0.14em] text-neutral-400 transition-colors hover:text-neutral-100">
            <span>Info</span>
            <ChevronDown className="size-4 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="pt-4">
            {page.intro.map((p) => (
              <p key={p} className="mb-4 max-w-prose text-sm leading-relaxed text-neutral-400">{p}</p>
            ))}
            {page.faqs.length > 0 && (
              <section aria-labelledby="device-faq-heading" className="border-t border-neutral-800 pt-5">
                <h2 id="device-faq-heading" className="text-base font-medium tracking-tight">Frequently asked questions</h2>
                <div className="mt-3 divide-y divide-neutral-800 border-y border-neutral-800">
                  {page.faqs.map((faq) => (
                    <details key={faq.q} className="group/faq py-3">
                      <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium text-neutral-200">
                        {faq.q}
                        <ChevronDown className="size-4 shrink-0 text-neutral-500 transition-transform group-open/faq:rotate-180" aria-hidden="true" />
                      </summary>
                      <p className="mt-2 max-w-prose text-sm leading-relaxed text-neutral-400">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </div>
        </details>
      )}
    </section>
  )
}

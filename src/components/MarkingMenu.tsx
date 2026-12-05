import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, Camera, Home, Image, Info, Monitor, Search, Shield } from 'lucide-react'
import { Link } from '../lib/seo/router'

export interface MarkingMenuItem {
  id: string
  label: string
  to: string
  icon: typeof Home
}

const ITEMS: MarkingMenuItem[] = [
  { id: 'home', label: 'Home', to: '/', icon: Home },
  { id: 'converter', label: 'Converter', to: '/converter/', icon: ArrowLeftRight },
  { id: 'devices', label: 'Devices', to: '/devices/', icon: Monitor },
  { id: 'id-tools', label: 'ID Prep', to: '/id-tools/', icon: Camera },
  { id: 'privacy', label: 'Privacy', to: '/privacy-tools/', icon: Shield },
  { id: 'images', label: 'Images', to: '/converter/images/', icon: Image },
  { id: 'search', label: 'All Tools', to: '/#tool-directory', icon: Search },
  { id: 'about', label: 'About', to: '/about/', icon: Info },
]

const SIZE = 268
const CENTER = SIZE / 2
const INNER_R = 45
const OUTER_R = 134
const ICON_R = 92
const DOT_R = 34
const STEP = 360 / ITEMS.length

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function wedgePath(index: number): string {
  const startAngle = index * STEP - STEP / 2
  const endAngle = index * STEP + STEP / 2
  const p1 = polarToCartesian(CENTER, CENTER, OUTER_R, startAngle)
  const p2 = polarToCartesian(CENTER, CENTER, OUTER_R, endAngle)
  const p3 = polarToCartesian(CENTER, CENTER, INNER_R, endAngle)
  const p4 = polarToCartesian(CENTER, CENTER, INNER_R, startAngle)
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${OUTER_R} ${OUTER_R} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${INNER_R} ${INNER_R} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

interface MarkingMenuProps {
  open: boolean
  currentPath: string
  onClose: () => void
  onNavigate?: (to: string) => void
}

export function MarkingMenu({ open, currentPath, onClose, onNavigate }: MarkingMenuProps) {
  const dialRef = useRef<HTMLDivElement>(null)
  const wasActiveOnDownRef = useRef(true)
  const initialIndex = Math.max(
    0,
    ITEMS.findIndex((item) => (item.to === '/' ? currentPath === '/' : currentPath.startsWith(item.to.replace(/#.*/, '')))),
  )
  const [activeIndex, setActiveIndex] = useState(initialIndex)

  useEffect(() => {
    if (!open) return
    setActiveIndex(initialIndex)
  }, [open, initialIndex])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) => (prev + 1) % ITEMS.length)
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) => (prev - 1 + ITEMS.length) % ITEMS.length)
      } else if (e.key === 'Enter') {
        const active = ITEMS[activeIndex]
        if (active && onNavigate) {
          e.preventDefault()
          onNavigate(active.to)
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, activeIndex, onClose, onNavigate])

  if (!open) return null

  const sectorFromPoint = (clientX: number, clientY: number): number | null => {
    const rect = dialRef.current?.getBoundingClientRect()
    if (!rect) return null
    const dx = clientX - (rect.left + rect.width / 2)
    const dy = clientY - (rect.top + rect.height / 2)
    const dist = Math.hypot(dx, dy)
    if (dist < (rect.width * (INNER_R / SIZE)) * 0.85) return null
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    if (angle < 0) angle += 360
    return Math.round(angle / STEP) % ITEMS.length
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const idx = sectorFromPoint(e.clientX, e.clientY)
    if (idx === null) {
      wasActiveOnDownRef.current = true
      return
    }
    wasActiveOnDownRef.current = idx === activeIndex
    if (idx !== activeIndex) {
      setActiveIndex(idx)
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && e.buttons === 0) return
    const idx = sectorFromPoint(e.clientX, e.clientY)
    if (idx !== null && idx !== activeIndex) {
      setActiveIndex(idx)
    }
  }

  const activeItem = ITEMS[activeIndex]
  const dotAngle = activeIndex * STEP
  const hubPct = `${((INNER_R * 2) / SIZE) * 100}%`

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[3px] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation marking menu"
    >
      <div
        ref={dialRef}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        style={{
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.055), transparent 62%)',
        }}
        className="bwb-enter relative aspect-square w-[min(268px,calc(100vw-2.5rem))] touch-none select-none rounded-full border border-neutral-800 bg-converter-surface shadow-[0_30px_80px_-16px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.04),inset_0_1px_1px_rgba(255,255,255,0.09),inset_0_-12px_28px_rgba(0,0,0,0.35)]"
      >
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <circle
            cx={CENTER}
            cy={CENTER}
            r={OUTER_R - 10}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            className="text-neutral-800/55"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={INNER_R + 3}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            className="text-neutral-800/75"
          />
          {ITEMS.map((item, idx) => {
            const isActive = idx === activeIndex
            return (
              <path
                key={item.id}
                d={wedgePath(idx)}
                strokeWidth={1}
                className={
                  isActive
                    ? 'fill-neutral-100/[0.09] stroke-neutral-100/[0.08] transition-colors duration-150'
                    : 'fill-transparent stroke-transparent transition-colors duration-150'
                }
              />
            )
          })}
        </svg>

        {ITEMS.map((item, idx) => {
          const Icon = item.icon
          const pos = polarToCartesian(CENTER, CENTER, ICON_R, idx * STEP)
          const isActive = idx === activeIndex
          return (
            <Link
              key={item.id}
              to={item.to}
              aria-label={item.label}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={(e) => {
                if (!wasActiveOnDownRef.current || !isActive) {
                  e.preventDefault()
                  setActiveIndex(idx)
                  return
                }
                onClose()
              }}
              style={{
                left: `${(pos.x / SIZE) * 100}%`,
                top: `${(pos.y / SIZE) * 100}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute grid size-10 place-items-center rounded-full transition-[color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal ${
                isActive ? 'scale-110 text-neutral-100' : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <Icon className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
            </Link>
          )
        })}

        <div
          style={{ width: hubPct, height: hubPct }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-neutral-800 bg-converter-ground shadow-[0_10px_28px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.04),inset_0_1px_1px_rgba(255,255,255,0.07)]"
        >
          <div
            style={{ transform: `rotate(${dotAngle}deg)` }}
            className="absolute inset-0 transition-transform duration-150 ease-out"
          >
            <span
              style={{ top: `${((INNER_R - DOT_R - 2.5) / (INNER_R * 2)) * 100}%` }}
              className="absolute left-1/2 size-[5px] -translate-x-1/2 rounded-full bg-brand-accent shadow-[0_0_8px_rgba(244,243,239,0.55)]"
            />
          </div>
          <div className="flex h-full w-full items-center justify-center px-2 text-center">
            <span className="text-xs font-medium tracking-[-0.015em] text-neutral-100">
              {activeItem.label}
            </span>
          </div>
        </div>
      </div>

      <p className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-neutral-400">
        Move to select · Click or Enter · Esc to close
      </p>
    </div>
  )
}

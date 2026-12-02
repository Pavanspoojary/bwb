import { FileImage, FileCode2, Palette, Scale, ShieldCheck } from 'lucide-react'
import { Badge, Bar, Button, Collapse, Roll, Spinner, Stage, Window, type Act } from '../kit'
import './ConverterStage.css'

type StageState = {
  target: 'png' | 'webp'
  converting: boolean
  done: boolean
  kb: number
}

const initial: StageState = {
  target: 'png',
  converting: false,
  done: false,
  kb: 840,
}

const poster: StageState = {
  target: 'webp',
  converting: false,
  done: true,
  kb: 142,
}

async function script(a: Act<StageState>) {
  await a.wait(700)
  await a.move('target-webp')
  await a.click('target-webp')
  a.put({ target: 'webp' })
  await a.wait(320)

  await a.move('run-convert')
  await a.click('run-convert')
  a.put({ converting: true })
  await a.wait(650)

  a.put({ converting: false, done: true, kb: 142 })
  await a.wait(2400)

  a.put({ done: false, target: 'png', kb: 840 })
  await a.wait(500)
}

function Sidebar() {
  return (
    <div className="bwb-stage-side">
      <div className="bwb-stage-side-label">Converters</div>
      <div className="bwb-stage-side-item" data-active="true">
        <FileImage className="w-3.5 h-3.5 text-amber-400" />
        <span>Images</span>
      </div>
      <div className="bwb-stage-side-item">
        <FileCode2 className="w-3.5 h-3.5 text-neutral-500" />
        <span>Data & Code</span>
      </div>
      <div className="bwb-stage-side-item">
        <Palette className="w-3.5 h-3.5 text-neutral-500" />
        <span>Color</span>
      </div>
      <div className="bwb-stage-side-item">
        <Scale className="w-3.5 h-3.5 text-neutral-500" />
        <span>Units</span>
      </div>
      <div className="mt-auto pt-4 border-t border-neutral-800/80 flex items-center gap-2 text-[11px] text-neutral-500">
        <ShieldCheck className="w-3.5 h-3.5 text-neutral-400" />
        <span>Local browser</span>
      </div>
    </div>
  )
}

export function ConverterStage() {
  return (
    <Stage<StageState>
      width={720}
      height={390}
      compact={{ below: 520, width: 358, height: 380 }}
      theme="dark"
      initial={initial}
      poster={poster}
      script={script}
      className="bwb-stage"
    >
      {(s, _rect, layout) => (
        <Window
          url="builtwhilebroke.dev/convert"
          className="bwb-stage-win"
          sidebarWidth={156}
          sidebar={layout === 'compact' ? undefined : <Sidebar />}
        >
          <div className="bwb-stage-body">
            <div className="bwb-stage-head">
              <div className="bwb-stage-title">Image Queue</div>
              <div className="bwb-stage-controls">
                <span className="bwb-stage-pill" data-active={s.target === 'png'}>
                  PNG
                </span>
                <span
                  data-target="target-webp"
                  className="bwb-stage-pill"
                  data-active={s.target === 'webp'}
                >
                  WebP 85%
                </span>
                <span data-target="run-convert">
                  <Button variant="primary" size="small">
                    {s.converting ? 'Working' : s.done ? 'Saved' : 'Convert'}
                  </Button>
                </span>
              </div>
            </div>

            <div className="bwb-stage-queue">
              <div className="bwb-stage-row">
                <div className="bwb-stage-file">
                  <FileImage className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="bwb-stage-file-meta">
                    <span className="bwb-stage-file-name">
                      {s.done ? 'product-hero.webp' : 'product-hero.png'}
                    </span>
                    <span className="bwb-stage-file-sub">
                      {s.done ? '1920x1080 · -83%' : '1920x1080 · RGBA'}
                    </span>
                  </div>
                </div>
                <div className="bwb-stage-size">
                  <Roll>{String(s.kb)}</Roll> KB
                </div>
                <div className="bwb-stage-badge-cell">
                  {s.converting ? (
                    <Badge tone="neutral" icon={<Spinner size={11} />}>
                      Encoding
                    </Badge>
                  ) : s.done ? (
                    <Badge tone="success">Ready</Badge>
                  ) : (
                    <Badge tone="neutral">Queued</Badge>
                  )}
                </div>
              </div>

              <Collapse open={s.done} reveal="drop">
                <div className="bwb-stage-row bg-amber-500/[0.04]">
                  <div className="bwb-stage-file">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="bwb-stage-file-meta">
                      <span className="bwb-stage-file-name">0 bytes uploaded</span>
                      <span className="bwb-stage-file-sub">Canvas WebP · 14 ms</span>
                    </div>
                  </div>
                  <div className="bwb-stage-size text-amber-400">Local</div>
                  <div className="bwb-stage-badge-cell">
                    <Badge tone="accent">Verified</Badge>
                  </div>
                </div>
              </Collapse>

              {[0, 1, 2].map((idx) => (
                <div key={idx} className="bwb-stage-row">
                  <div className="bwb-stage-file">
                    <Bar w={16} h={16} r={4} tone={2} />
                    <div className="bwb-stage-file-meta">
                      <Bar w={[136, 112, 148][idx]} h={9} r={4} tone={2} />
                      <Bar w={84} h={7} r={3.5} tone={1} />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Bar w={42} h={8} r={4} tone={1} />
                  </div>
                  <div className="flex justify-end">
                    <Bar w={52} h={18} r={9} tone={1} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Window>
      )}
    </Stage>
  )
}

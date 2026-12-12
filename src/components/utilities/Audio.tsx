import { useEffect, useRef, useState } from 'react'
import { action, field, panel, Run, secondary, useUrl } from './ui'

async function join(files: File[]) {
  const ctx = new AudioContext({ sampleRate: 44100 })
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let bytes = 0
  try {
    for (const f of files) {
      if (f.size > 50000000) throw Error('Choose clips smaller than 50 MB.')
      const clip = await ctx.decodeAudioData(await f.arrayBuffer())
      bytes += clip.length * 4
      if (bytes > 105840000) throw Error('Keep the total audio under ten minutes.')
      const l = clip.getChannelData(0),
        r = clip.numberOfChannels > 1 ? clip.getChannelData(1) : l
      const pcm = new DataView(new ArrayBuffer(clip.length * 4))
      for (let i = 0; i < clip.length; i++) {
        pcm.setInt16(i * 4, Math.round(Math.max(-1, Math.min(1, l[i])) * 32767), true)
        pcm.setInt16(i * 4 + 2, Math.round(Math.max(-1, Math.min(1, r[i])) * 32767), true)
      }
      chunks.push(new Uint8Array(pcm.buffer))
    }
    const header = new Uint8Array(44),
      v = new DataView(header.buffer)
    const tag = (i: number, s: string) => header.set(new TextEncoder().encode(s), i)
    tag(0, 'RIFF')
    v.setUint32(4, 36 + bytes, true)
    tag(8, 'WAVEfmt ')
    v.setUint32(16, 16, true)
    v.setUint16(20, 1, true)
    v.setUint16(22, 2, true)
    v.setUint32(24, ctx.sampleRate, true)
    v.setUint32(28, ctx.sampleRate * 4, true)
    v.setUint16(32, 4, true)
    v.setUint16(34, 16, true)
    tag(36, 'data')
    v.setUint32(40, bytes, true)
    return new Blob([header, ...chunks], { type: 'audio/wav' })
  } finally {
    await ctx.close()
  }
}

export function AudioJoiner() {
  const [files, set] = useState<File[]>([]),
    [audio, result] = useState<Blob>(),
    [busy, wait] = useState(false)
  const url = useUrl(audio)
  function update(next: File[]) {
    set(next)
    result(undefined)
  }
  return (
    <div className={panel}>
      <label>
        Add clips in playback order
        <input
          className={field}
          type="file"
          accept="audio/*"
          multiple
          disabled={busy}
          onChange={(e) => {
            update([...files, ...Array.from(e.target.files || [])])
            e.target.value = ''
          }}
        />
      </label>
      <fieldset disabled={busy} className="min-w-0 space-y-2">
        {files.map((file, i) => (
          <div className="flex flex-wrap items-center gap-2" key={i}>
            <span className="min-w-24 flex-1 break-all">
              {i + 1}. {file.name}
            </span>
            {[-1, 1].map((d) => (
              <button
                key={d}
                className={secondary}
                disabled={!files[i + d]}
                onClick={() => {
                  const next = [...files]
                  next.splice(i, 1)
                  next.splice(i + d, 0, file)
                  update(next)
                }}
              >
                {d === 1 ? 'Down' : 'Up'}
              </button>
            ))}
            <button className={secondary} onClick={() => update(files.filter((_, j) => i !== j))}>
              Remove
            </button>
          </div>
        ))}
      </fieldset>
      <Run
        label="Join and preview"
        disabled={files.length < 2}
        run={async () => {
          wait(true)
          try {
            result(await join(files))
          } finally {
            wait(false)
          }
        }}
      />
      {audio && url && (
        <>
          <audio controls src={url} className="w-full" />
          <a href={url} className={action} download="joined.wav">
            Download WAV
          </a>
        </>
      )}
    </div>
  )
}

export function CallTest() {
  const video = useRef<HTMLVideoElement>(null),
    meter = useRef<HTMLMeterElement>(null)
  const cleanup = useRef(() => {}),
    generation = useRef(0)
  const [stage, step] = useState(0),
    [active, start] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState('')
  useEffect(
    () => () => {
      generation.current++
      cleanup.current()
    },
    [],
  )
  function stop(next: number) {
    generation.current++
    cleanup.current()
    cleanup.current = () => {}
    if (video.current) video.current.srcObject = null
    start(false)
    wait(false)
    step(next)
    warn('')
  }
  async function check() {
    stop(stage)
    const token = generation.current
    wait(true)
    try {
      if (stage === 2) {
        const ctx = new AudioContext()
        cleanup.current = () => {
          void ctx.close()
        }
        await ctx.resume()
        if (token !== generation.current) return
        const osc = ctx.createOscillator(),
          gain = ctx.createGain()
        gain.gain.value = 0.06
        osc.connect(gain).connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.7)
      } else {
        if (!navigator.mediaDevices?.getUserMedia)
          throw Error('Use HTTPS and a browser with camera and microphone support.')
        const ctx = stage === 1 ? new AudioContext() : undefined
        cleanup.current = () => {
          void ctx?.close()
        }
        if (ctx) await ctx.resume()
        if (token !== generation.current) return
        const stream = await navigator.mediaDevices.getUserMedia({ video: stage === 0, audio: stage === 1 })
        const release = () => stream.getTracks().forEach((t) => t.stop())
        if (token !== generation.current) {
          release()
          return
        }
        let frame = 0
        cleanup.current = () => {
          release()
          cancelAnimationFrame(frame)
          void ctx?.close()
        }
        if (ctx) {
          const analyser = ctx.createAnalyser()
          ctx.createMediaStreamSource(stream).connect(analyser)
          const samples = new Uint8Array(analyser.fftSize)
          const draw = () => {
            analyser.getByteTimeDomainData(samples)
            if (meter.current) meter.current.value = Math.max(...samples) - Math.min(...samples)
            frame = requestAnimationFrame(draw)
          }
          draw()
        } else if (video.current) {
          video.current.srcObject = stream
          await video.current.play()
        }
      }
      if (token === generation.current) start(true)
    } catch (e) {
      if (token !== generation.current) return
      stop(stage)
      warn(
        stage === 2
          ? 'Check your output device and browser audio settings.'
          : (e instanceof Error ? e.message + ' ' : '') +
              'Allow access in site settings, close other apps using the device and retry.',
      )
    } finally {
      if (token === generation.current) wait(false)
    }
  }
  return (
    <div className={panel}>
      <p>
        {
          [
            '1 / 3 · Check the camera preview.',
            '2 / 3 · Speak and watch the level move.',
            '3 / 3 · Set a comfortable volume, then play a short tone.',
            'You confirmed all three checks. Devices released.',
          ][stage]
        }
      </p>
      {stage === 0 && (
        <video ref={video} muted playsInline className="aspect-video max-h-64 w-full rounded-xl bg-black" />
      )}
      {stage === 1 && <meter aria-label="Microphone level" ref={meter} className="h-8 w-full" max={255} />}
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {stage < 3 && (!active || stage === 2) && (
          <button className={action} disabled={busy} onClick={check}>
            {['Test camera', 'Test microphone', 'Play tone'][stage]}
          </button>
        )}
        {active && (
          <button className={action} onClick={() => stop(stage + 1)}>
            {['I see myself', 'Level moves', 'I heard it'][stage]}
          </button>
        )}
        <button className={secondary} onClick={() => stop(0)}>
          {stage === 3 ? 'Test again' : 'Stop and reset'}
        </button>
      </div>
    </div>
  )
}

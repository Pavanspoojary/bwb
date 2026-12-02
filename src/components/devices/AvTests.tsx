import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, FlipHorizontal2, Headphones, Mic, Square, Volume2 } from 'lucide-react'

export function MicrophoneTester() {
  const [active, setActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deviceLabel, setDeviceLabel] = useState('')
  const [sampleRate, setSampleRate] = useState<number | null>(null)
  const [levelPct, setLevelPct] = useState(0)
  const [peakPct, setPeakPct] = useState(0)
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const rafRef = useRef<number | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const audioUrlRef = useRef<string | null>(null)

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    void ctxRef.current?.close()
    ctxRef.current = null
    setActive(false)
    setRecording(false)
    setLevelPct(0)
  }, [])

  useEffect(() => {
    return () => {
      stopMic()
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current)
    }
  }, [stopMic])

  const startMic = async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone API is unavailable in this browser context.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const track = stream.getAudioTracks()[0]
      setDeviceLabel(track?.label || 'Default Microphone')

      const audioCtx = new AudioContext()
      ctxRef.current = audioCtx
      setSampleRate(audioCtx.sampleRate)

      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 1024
      source.connect(analyser)

      const data = new Uint8Array(analyser.fftSize)
      setActive(true)
      setPeakPct(0)

      const draw = () => {
        analyser.getByteTimeDomainData(data)
        let sumSq = 0
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128
          sumSq += norm * norm
        }
        const rms = Math.sqrt(sumSq / data.length)
        const pct = Math.min(100, Math.round(rms * 260))
        setLevelPct(pct)
        setPeakPct((p) => Math.max(p, pct))

        const canvas = canvasRef.current
        if (canvas) {
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.fillStyle = '#0c0c0b'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.strokeStyle = '#fcd34d'
            ctx.lineWidth = 2
            ctx.beginPath()
            const slice = canvas.width / data.length
            for (let i = 0; i < data.length; i++) {
              const y = (data[i] / 255) * canvas.height
              if (i === 0) ctx.moveTo(0, y)
              else ctx.lineTo(i * slice, y)
            }
            ctx.stroke()
          }
        }
        rafRef.current = requestAnimationFrame(draw)
      }
      rafRef.current = requestAnimationFrame(draw)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Microphone permission denied.')
    }
  }

  const toggleRecord = () => {
    const stream = streamRef.current
    if (!stream) return
    if (recording) {
      recorderRef.current?.stop()
      setRecording(false)
      return
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
      setAudioUrl(null)
    }
    chunksRef.current = []
    const recorder = new MediaRecorder(stream)
    recorderRef.current = recorder
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
      const url = URL.createObjectURL(blob)
      audioUrlRef.current = url
      setAudioUrl(url)
    }
    recorder.start()
    setRecording(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-neutral-400">
          {active ? (
            <span>
              {deviceLabel} · <strong className="text-brand-signal">{sampleRate} Hz</strong>
            </span>
          ) : (
            <span>Grant microphone access to inspect live input level and waveform.</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {active && (
            <button
              type="button"
              onClick={toggleRecord}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                recording
                  ? 'border-red-400/60 bg-red-500/15 text-red-300'
                  : 'border-neutral-800 bg-neutral-900 text-neutral-200 hover:border-neutral-700'
              }`}
            >
              {recording ? <Square className="size-3.5" aria-hidden="true" /> : <Mic className="size-3.5 text-brand-signal" aria-hidden="true" />}
              <span>{recording ? 'Stop clip' : 'Record test clip'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => (active ? stopMic() : void startMic())}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold ${
              active
                ? 'border border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800'
                : 'bg-brand-accent text-brand-ink hover:bg-brand-hover'
            }`}
          >
            <Mic className="size-3.5" aria-hidden="true" />
            <span>{active ? 'Stop Mic' : 'Start Mic Test'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4">
        <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
          <span>Input level: <strong className="text-neutral-100">{levelPct}%</strong></span>
          <span>Peak: <strong className="text-brand-signal">{peakPct}%</strong></span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-900">
          <div
            className="h-full rounded-full bg-brand-accent transition-[width] duration-75"
            style={{ width: `${levelPct}%` }}
          />
        </div>
        <canvas ref={canvasRef} width={640} height={110} className="h-28 w-full rounded-lg border border-neutral-800" />
      </div>

      {audioUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3">
          <span className="text-xs font-medium text-neutral-300">Recorded playback</span>
          <audio controls src={audioUrl} className="h-8 max-w-full" />
        </div>
      )}
    </div>
  )
}

export function WebcamTester() {
  const [active, setActive] = useState(false)
  const [mirror, setMirror] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [meta, setMeta] = useState<{ w: number; h: number; fps?: number } | null>(null)
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setActive(false)
    setMeta(null)
  }, [])

  useEffect(() => {
    return () => stopCamera()
  }, [stopCamera])

  const startCamera = async (deviceId?: string) => {
    setError(null)
    stopCamera()
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera API is unavailable in this browser context.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : { width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      const track = stream.getVideoTracks()[0]
      const settings = track?.getSettings()
      setMeta({
        w: settings?.width ?? 0,
        h: settings?.height ?? 0,
        fps: settings?.frameRate ? Math.round(settings.frameRate) : undefined,
      })
      if (settings?.deviceId) setSelectedId(settings.deviceId)

      const all = await navigator.mediaDevices.enumerateDevices()
      setDevices(all.filter((d) => d.kind === 'videoinput'))
      setActive(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Camera permission denied.')
    }
  }

  const takeSnapshot = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (mirror) {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, 0, 0)
    setSnapshotUrl(canvas.toDataURL('image/png'))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-400">
          {meta ? (
            <span>
              Resolution: <strong className="text-brand-signal">{meta.w}x{meta.h}</strong>
              {meta.fps ? ` · ${meta.fps} fps` : ''}
            </span>
          ) : (
            <span>Start camera to verify feed, framing, and resolution.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {devices.length > 1 && (
            <select
              aria-label="Select camera"
              value={selectedId}
              onChange={(e) => void startCamera(e.target.value)}
              className="rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-200"
            >
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Camera ${i + 1}`}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setMirror((m) => !m)}
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:border-neutral-700"
          >
            <FlipHorizontal2 className="size-3.5" aria-hidden="true" />
            <span>{mirror ? 'Mirrored' : 'Normal'}</span>
          </button>
          {active && (
            <button
              type="button"
              onClick={takeSnapshot}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-700"
            >
              <span>Snapshot</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => (active ? stopCamera() : void startCamera())}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold ${
              active
                ? 'border border-neutral-700 bg-neutral-900 text-neutral-200 hover:bg-neutral-800'
                : 'bg-brand-accent text-brand-ink hover:bg-brand-hover'
            }`}
          >
            <Camera className="size-3.5" aria-hidden="true" />
            <span>{active ? 'Stop Camera' : 'Start Camera'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`aspect-video w-full object-contain bg-neutral-950 ${mirror ? '-scale-x-100' : ''}`}
        />
      </div>

      {snapshotUrl && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3">
          <img src={snapshotUrl} alt="Webcam snapshot" className="h-14 rounded border border-neutral-800 object-cover" />
          <a
            href={snapshotUrl}
            download="webcam-test.png"
            className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-brand-signal hover:bg-neutral-800"
          >
            Download PNG
          </a>
        </div>
      )}
    </div>
  )
}

export function HeadphoneTester() {
  const [playing, setPlaying] = useState<'left' | 'right' | 'both' | 'sweep' | null>(null)
  const [volume, setVolume] = useState(35)
  const ctxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)

  const stopAudio = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    void ctxRef.current?.close()
    ctxRef.current = null
    setPlaying(null)
  }, [])

  useEffect(() => stopAudio, [stopAudio])

  const playChannel = (mode: 'left' | 'right' | 'both' | 'sweep') => {
    stopAudio()
    const ctx = new AudioContext()
    ctxRef.current = ctx
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const panner = ctx.createStereoPanner()

    gain.gain.value = (volume / 100) * 0.25
    panner.pan.value = mode === 'left' ? -1 : mode === 'right' ? 1 : 0

    if (mode === 'sweep') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(40, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(14000, ctx.currentTime + 3.5)
    } else {
      osc.type = 'sine'
      osc.frequency.value = mode === 'left' ? 440 : mode === 'right' ? 587.33 : 523.25
    }

    osc.connect(gain)
    gain.connect(panner)
    panner.connect(ctx.destination)
    osc.start()
    setPlaying(mode)

    const durationMs = mode === 'sweep' ? 3600 : 1400
    timerRef.current = window.setTimeout(() => {
      stopAudio()
    }, durationMs)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <Headphones className="size-4 text-brand-signal" aria-hidden="true" />
          <span>Pure Web Audio stereo isolation test (no external audio files).</span>
        </div>
        <label className="flex items-center gap-2 text-xs font-mono text-neutral-400">
          <Volume2 className="size-3.5" aria-hidden="true" />
          <span>{volume}%</span>
          <input
            type="range"
            min={5}
            max={100}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="accent-brand-accent"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => playChannel('left')}
          className={`flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors ${
            playing === 'left'
              ? 'border-brand-accent bg-brand-accent/15 text-brand-signal'
              : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-700'
          }`}
        >
          <span className="font-mono text-xs text-brand-signal">Channel L · -1.0</span>
          <span className="text-sm font-semibold">Test Left Ear (440 Hz)</span>
        </button>

        <button
          type="button"
          onClick={() => playChannel('right')}
          className={`flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors ${
            playing === 'right'
              ? 'border-brand-accent bg-brand-accent/15 text-brand-signal'
              : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-700'
          }`}
        >
          <span className="font-mono text-xs text-brand-signal">Channel R · +1.0</span>
          <span className="text-sm font-semibold">Test Right Ear (587 Hz)</span>
        </button>

        <button
          type="button"
          onClick={() => playChannel('both')}
          className={`flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors ${
            playing === 'both'
              ? 'border-brand-accent bg-brand-accent/15 text-brand-signal'
              : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-700'
          }`}
        >
          <span className="font-mono text-xs text-neutral-400">Stereo Center · 0.0</span>
          <span className="text-sm font-semibold">Test Center Balance (523 Hz)</span>
        </button>

        <button
          type="button"
          onClick={() => playChannel('sweep')}
          className={`flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors ${
            playing === 'sweep'
              ? 'border-brand-accent bg-brand-accent/15 text-brand-signal'
              : 'border-neutral-800 bg-neutral-950 text-neutral-200 hover:border-neutral-700'
          }`}
        >
          <span className="font-mono text-xs text-neutral-400">Driver Sweep</span>
          <span className="text-sm font-semibold">40 Hz to 14 kHz Sweep</span>
        </button>
      </div>

      {playing && (
        <button
          type="button"
          onClick={stopAudio}
          className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800"
        >
          Stop Tone
        </button>
      )}
    </div>
  )
}

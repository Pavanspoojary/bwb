import { FFmpeg } from '@ffmpeg/ffmpeg'
import coreURL from '@ffmpeg/core?url'
import wasmURL from '@ffmpeg/core/wasm?url'
import { AUDIO_FORMATS, type MediaOutput } from './file-formats'

const AUDIO_CODECS: Partial<Record<MediaOutput, string>> = {
  mp3: 'libmp3lame', wav: 'pcm_s16le', m4a: 'aac', ogg: 'libvorbis',
  flac: 'flac', aac: 'aac', opus: 'libopus', aiff: 'pcm_s16be',
}
const VIDEO_CODECS: Partial<Record<MediaOutput, [string, string]>> = {
  mp4: ['libx264', 'aac'], webm: ['libvpx', 'libopus'], mov: ['libx264', 'aac'],
  mkv: ['libx264', 'aac'], avi: ['mpeg4', 'libmp3lame'], mpeg: ['mpeg2video', 'mp2'],
  flv: ['flv', 'libmp3lame'], wmv: ['wmv2', 'wmav2'], '3gp': ['mpeg4', 'aac'],
}

export async function convertMedia(file: File, source: string, target: MediaOutput) {
  const ffmpeg = new FFmpeg()
  const input = `input.${source}`
  const output = `output.${target}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 180_000)
  const options = { signal: controller.signal }
  controller.signal.addEventListener('abort', () => ffmpeg.terminate(), { once: true })

  try {
    await ffmpeg.load({ coreURL, wasmURL }, options)
    await ffmpeg.writeFile(input, new Uint8Array(await file.arrayBuffer()), options)
    const isAudio = (AUDIO_FORMATS as readonly string[]).includes(target)
    const codecs = VIDEO_CODECS[target]
    const args = target === 'gif'
      ? ['-map', '0:v:0', '-vf', 'fps=12,scale=480:-1:flags=lanczos', '-loop', '0']
      : isAudio
        ? ['-map', '0:a:0', '-vn', '-c:a', AUDIO_CODECS[target]!]
        : ['-map', '0:v:0', '-map', '0:a:0?', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
          '-pix_fmt', 'yuv420p', '-c:v', codecs![0], '-c:a', codecs![1]]
    if (codecs?.[0] === 'libx264') args.push('-preset', 'veryfast')
    if (target === 'webm') args.push('-deadline', 'realtime', '-cpu-used', '4', '-threads', '1')
    if (target === 'mpeg') args.push('-r', '25')
    if (target === '3gp') args.push('-ar', '44100')
    // Local files may reference other URLs. Limit FFmpeg to files in its own memory.
    const result = await ffmpeg.exec(['-protocol_whitelist', 'file', '-i', input, ...args, output], 165_000, options)
    if (result !== 0) throw new Error()
    const bytes = await ffmpeg.readFile(output, 'binary', options)
    if (typeof bytes === 'string' || !bytes.length) throw new Error()
    return new Blob([Uint8Array.from(bytes)])
  } catch {
    throw new Error(controller.signal.aborted
      ? 'Conversion timed out. Try a shorter clip.'
      : 'The media could not be converted. Check that it contains the required audio or video track.')
  } finally {
    clearTimeout(timer)
    ffmpeg.terminate()
  }
}

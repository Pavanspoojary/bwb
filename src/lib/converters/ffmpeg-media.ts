import { FFmpeg } from '@ffmpeg/ffmpeg'
import classWorkerURL from '@ffmpeg/ffmpeg/worker?worker&url'
import coreURL from '@ffmpeg/core?url'
import wasmURL from '@ffmpeg/core/wasm?url'
import type { MediaOutput } from './file-formats'

type VideoEncoding = { video: string; audio: string; muxer?: string; options?: string[] }
const VIDEO: Partial<Record<MediaOutput, VideoEncoding>> = {
  mp4: { video: 'libx264', audio: 'aac', muxer: 'mp4' },
  m4v: { video: 'libx264', audio: 'aac', muxer: 'mp4' },
  mov: { video: 'libx264', audio: 'aac', muxer: 'mov' },
  mkv: { video: 'libx264', audio: 'aac', muxer: 'matroska' },
  webm: { video: 'libvpx', audio: 'libvorbis', muxer: 'webm' },
  avi: { video: 'mpeg4', audio: 'libmp3lame', muxer: 'avi' },
  flv: { video: 'flv', audio: 'aac', muxer: 'flv' },
  wmv: { video: 'wmv2', audio: 'wmav2', muxer: 'asf' },
  ogv: { video: 'libtheora', audio: 'libvorbis', muxer: 'ogg' },
  ts: { video: 'libx264', audio: 'aac', muxer: 'mpegts' },
  '3gp': { video: 'mpeg4', audio: 'aac', muxer: '3gp' },
  mpg: { video: 'mpeg2video', audio: 'mp2', muxer: 'mpeg' },
}
const AUDIO: Partial<Record<MediaOutput, { codec: string; muxer: string }>> = {
  mp3: { codec: 'libmp3lame', muxer: 'mp3' },
  wav: { codec: 'pcm_s16le', muxer: 'wav' },
  m4a: { codec: 'aac', muxer: 'mp4' },
  m4r: { codec: 'aac', muxer: 'ipod' },
  aac: { codec: 'aac', muxer: 'adts' },
  ogg: { codec: 'libvorbis', muxer: 'ogg' },
  opus: { codec: 'opus', muxer: 'opus' },
  flac: { codec: 'flac', muxer: 'flac' },
  aiff: { codec: 'pcm_s16be', muxer: 'aiff' },
  caf: { codec: 'pcm_s16le', muxer: 'caf' },
  wma: { codec: 'wmav2', muxer: 'asf' },
  ac3: { codec: 'ac3', muxer: 'ac3' },
  au: { codec: 'pcm_s16be', muxer: 'au' },
  mp2: { codec: 'mp2', muxer: 'mp2' },
}
// Only allow self-contained file containers. Playlists and network protocols
// may make a demuxer open additional files that the user never selected.
const INPUT_FORMATS = 'mov,matroska,webm,mpeg,mpegts,mpegvideo,avi,flv,asf,ogg,mxf,mp3,wav,aac,flac,aiff,caf,ac3,eac3,dts,amr,au'
const LOSSLESS_AUDIO = new Set(['wav', 'flac', 'aiff', 'caf', 'au'])

export async function convertWithFfmpeg(file: File, target: MediaOutput, quality: number): Promise<Blob> {
  if (file.size > 128 * 1024 * 1024) throw new Error('Software media conversion supports files up to 128 MB.')
  const ffmpeg = new FFmpeg()
  const input = 'input'
  const output = `output.${target}`
  const video = VIDEO[target]
  const audio = AUDIO[target]
  const audioRate = Math.round(64 + quality * 1.28)
  let diagnostic = ''
  ffmpeg.on('log', ({ message }) => {
    diagnostic = (diagnostic + '\n' + message).slice(-2048)
  })
  try {
    await ffmpeg.load({
      classWorkerURL: new URL(classWorkerURL, location.href).href,
      coreURL: new URL(coreURL, location.href).href,
      wasmURL: new URL(wasmURL, location.href).href,
    }, { signal: AbortSignal.timeout(45_000) })
    await ffmpeg.writeFile(input, new Uint8Array(await file.arrayBuffer()))
    const args = ['-hide_banner', '-nostats', '-loglevel', 'error', '-protocol_whitelist', 'file', '-format_whitelist', INPUT_FORMATS, '-i', input, '-map_metadata', '-1', '-map_chapters', '-1']
    if (target === 'gif') {
      // Build the palette from the same frames that the animation uses.
      const filters = "fps=12,scale=w='min(720,iw)':h=-1:flags=lanczos,split[main][palette];[palette]palettegen[colors];[main][colors]paletteuse"
      args.push('-filter_complex', filters, '-an', '-loop', '0', '-f', 'gif')
    } else if (video) {
      args.push('-map', '0:v:0', '-map', '0:a:0?', '-c:v', video.video, '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-pix_fmt', 'yuv420p')
      const crf = Math.round(40 - quality * 0.28)
      if (video.video === 'libx264') args.push('-preset', 'ultrafast', '-crf', String(crf))
      else if (video.video === 'libvpx') args.push('-deadline', 'realtime', '-cpu-used', '5', '-crf', String(Math.max(4, crf)), '-b:v', `${Math.round(200 + quality * 16)}k`)
      else args.push('-q:v', String(Math.max(2, Math.round(15 - quality * 0.13))))
      args.push('-c:a', video.audio, '-ac', '2', '-ar', '48000', '-b:a', `${audioRate}k`, '-f', video.muxer ?? target)
    } else if (audio) {
      args.push('-map', '0:a:0', '-vn', '-c:a', audio.codec)
      if (!LOSSLESS_AUDIO.has(target)) {
        const rate = target === 'mp2' || target === 'ac3'
          ? [64, 96, 128, 160, 192].find((rate) => rate >= audioRate) ?? 192
          : audioRate
        args.push('-ac', '2', '-ar', '48000', '-b:a', `${rate}k`)
      }
      if (target === 'opus') args.push('-strict', 'experimental')
      args.push('-f', audio.muxer)
    } else {
      throw new Error(`Unsupported output format .${target}.`)
    }
    const code = await ffmpeg.exec([...args, '-threads', '1', output], 180_000, { signal: AbortSignal.timeout(185_000) })
    if (code !== 0) {
      const lines = diagnostic.trim().split('\n')
      const reason = lines.find((line) => /matches no streams/.test(line))
      if (reason) throw new Error(`This file has no ${video || target === 'gif' ? 'video' : 'audio'} track.`)
      throw new Error(`Could not convert this file to ${target.toUpperCase()}. ${lines[0] || 'The conversion stopped before it could finish.'}`)
    }
    const data = await ffmpeg.readFile(output)
    if (typeof data === 'string' || !data.length) throw new Error('The conversion produced no output.')
    return new Blob([data as Uint8Array<ArrayBuffer>])
  } catch (error) {
    if (error instanceof Error) throw error
    const reason = String(error).slice(0, 300)
    throw new Error(`Could not convert to ${target.toUpperCase()}. ${reason} ${diagnostic.trim().split('\n').at(-1) || ''}`)
  } finally {
    ffmpeg.terminate()
  }
}

export async function runFfmpegJob(
  file: File,
  outputName: string,
  mime: string,
  buildArgs: (input: string, output: string) => string[],
): Promise<Blob> {
  if (file.size > 128 * 1024 * 1024) throw new Error('Software media processing supports files up to 128 MB.')
  const ffmpeg = new FFmpeg()
  const input = 'input'
  let diagnostic = ''
  ffmpeg.on('log', ({ message }) => {
    diagnostic = (diagnostic + '\n' + message).slice(-2048)
  })
  try {
    await ffmpeg.load({
      classWorkerURL: new URL(classWorkerURL, location.href).href,
      coreURL: new URL(coreURL, location.href).href,
      wasmURL: new URL(wasmURL, location.href).href,
    }, { signal: AbortSignal.timeout(45_000) })
    await ffmpeg.writeFile(input, new Uint8Array(await file.arrayBuffer()))
    const base = ['-hide_banner', '-nostats', '-loglevel', 'error', '-protocol_whitelist', 'file', '-format_whitelist', INPUT_FORMATS, '-i', input, '-map_metadata', '-1', '-map_chapters', '-1']
    const code = await ffmpeg.exec([...base, ...buildArgs(input, outputName), '-threads', '1', outputName], 180_000, { signal: AbortSignal.timeout(185_000) })
    if (code !== 0) {
      const line = diagnostic.trim().split('\n')[0]
      throw new Error(line || 'Media processing failed before completion.')
    }
    const data = await ffmpeg.readFile(outputName)
    if (typeof data === 'string' || !data.length) throw new Error('Processing produced no output.')
    return new Blob([data as Uint8Array<ArrayBuffer>], { type: mime })
  } finally {
    ffmpeg.terminate()
  }
}

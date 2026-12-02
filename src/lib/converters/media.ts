import {
  ALL_FORMATS,
  AdtsOutputFormat,
  BlobSource,
  BufferTarget,
  Conversion,
  FlacOutputFormat,
  Input,
  MkvOutputFormat,
  MovOutputFormat,
  Mp3OutputFormat,
  Mp4OutputFormat,
  OggOutputFormat,
  Output,
  QUALITY_HIGH,
  QUALITY_LOW,
  QUALITY_MEDIUM,
  QUALITY_VERY_HIGH,
  WavOutputFormat,
  WebMOutputFormat,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
  type AudioCodec,
  type OutputFormat,
  type Quality,
  type VideoCodec,
} from 'mediabunny'
import type { MediaOutput } from './file-formats'

/**
 * Local video and audio conversion through WebCodecs. Mediabunny handles the
 * containers; the browser supplies the codecs, so an output is only possible
 * when the current browser can encode it.
 */

type Container = 'mp4' | 'mov' | 'mkv' | 'webm' | 'mp3' | 'wav' | 'ogg' | 'flac' | 'adts'

interface MediaTargetSpec {
  container: Container
  /** Codec preference list. Omitted for audio-only targets. */
  video?: readonly VideoCodec[]
  audio?: readonly AudioCodec[]
  /** The name shown in the error when this browser has no matching encoder. */
  codec: string
  mime: string
}

export const MEDIA_TARGETS: Record<MediaOutput, MediaTargetSpec> = {
  mp4: { container: 'mp4', video: ['avc', 'hevc', 'vp9', 'av1'], audio: ['aac', 'opus', 'mp3'], codec: 'MP4 (H.264)', mime: 'video/mp4' },
  m4v: { container: 'mp4', video: ['avc', 'hevc'], codec: 'M4V (H.264)', mime: 'video/x-m4v' },
  mov: { container: 'mov', video: ['avc', 'hevc'], audio: ['aac', 'pcm-s16'], codec: 'MOV', mime: 'video/quicktime' },
  mkv: { container: 'mkv', video: ['avc', 'hevc', 'vp9', 'av1'], audio: ['aac', 'opus', 'mp3', 'flac'], codec: 'MKV', mime: 'video/x-matroska' },
  webm: { container: 'webm', video: ['vp9', 'vp8', 'av1'], audio: ['opus', 'vorbis'], codec: 'WebM', mime: 'video/webm' },
  mp3: { container: 'mp3', audio: ['mp3'], codec: 'MP3', mime: 'audio/mpeg' },
  wav: { container: 'wav', audio: ['pcm-s16'], codec: 'WAV', mime: 'audio/wav' },
  m4a: { container: 'mp4', audio: ['aac'], codec: 'M4A (AAC)', mime: 'audio/mp4' },
  aac: { container: 'adts', audio: ['aac'], codec: 'AAC', mime: 'audio/aac' },
  ogg: { container: 'ogg', audio: ['opus', 'vorbis'], codec: 'OGG', mime: 'audio/ogg' },
  flac: { container: 'flac', audio: ['flac'], codec: 'FLAC', mime: 'audio/flac' },
}

function containerFormat(container: Container): OutputFormat {
  switch (container) {
    case 'mp4': return new Mp4OutputFormat()
    case 'mov': return new MovOutputFormat()
    case 'mkv': return new MkvOutputFormat()
    case 'webm': return new WebMOutputFormat()
    case 'mp3': return new Mp3OutputFormat()
    case 'wav': return new WavOutputFormat()
    case 'ogg': return new OggOutputFormat()
    case 'flac': return new FlacOutputFormat()
    case 'adts': return new AdtsOutputFormat()
  }
}

function qualityFor(percent: number): Quality {
  if (percent >= 90) return QUALITY_VERY_HIGH
  if (percent >= 70) return QUALITY_HIGH
  if (percent >= 50) return QUALITY_MEDIUM
  return QUALITY_LOW
}

export async function availableMediaTargets(
  file: Blob,
  targets: readonly MediaOutput[],
  quality = 85
): Promise<MediaOutput[]> {
  const level = qualityFor(quality)
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })

  try {
    const [videoTrack, audioTrack] = await Promise.all([
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ])
    const sourceVideo = videoTrack ? await videoTrack.getCodec() : null
    const sourceAudio = audioTrack ? await audioTrack.getCodec() : null

    const available: MediaOutput[] = []
    for (const target of targets) {
      const spec = MEDIA_TARGETS[target]
      // A target that would keep neither track writes an empty file.
      if (!(spec.video && videoTrack) && !(spec.audio && audioTrack)) continue
      const videoOk = !spec.video || !videoTrack
        || (sourceVideo !== null && spec.video.includes(sourceVideo))
        || await getFirstEncodableVideoCodec([...spec.video], { quality: level }) !== null
      if (!videoOk) continue
      const audioOk = !spec.audio || !audioTrack
        || (sourceAudio !== null && spec.audio.includes(sourceAudio))
        || await getFirstEncodableAudioCodec([...spec.audio], { quality: level }) !== null
      if (audioOk) available.push(target)
    }
    return available
  } finally {
    input.dispose()
  }
}

export async function convertMedia(file: File, target: MediaOutput, quality = 85): Promise<Blob> {
  const spec = MEDIA_TARGETS[target]
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })

  try {
    const [videoTrack, audioTrack] = await Promise.all([
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ])
    if (!videoTrack && !audioTrack) {
      throw new Error('No audio or video track was found in this file.')
    }

    const level = qualityFor(quality)
    const sourceVideo = videoTrack ? await videoTrack.getCodec() : null
    const sourceAudio = audioTrack ? await audioTrack.getCodec() : null
    // A source codec the container already accepts is copied, not re-encoded,
    // so it only needs an encoder when the codec actually changes.
    const videoCodec = spec.video
      ? sourceVideo !== null && spec.video.includes(sourceVideo)
        ? sourceVideo
        : await getFirstEncodableVideoCodec([...spec.video], { quality: level })
      : null
    const audioCodec = spec.audio
      ? sourceAudio !== null && spec.audio.includes(sourceAudio)
        ? sourceAudio
        : await getFirstEncodableAudioCodec([...spec.audio], { quality: level })
      : null

    if (spec.video && videoTrack && !videoCodec) {
      throw new Error(`This browser cannot encode ${spec.codec}. Try Chrome or Edge.`)
    }
    if (spec.audio && audioTrack && !audioCodec) {
      throw new Error(`This browser cannot encode the audio for ${spec.codec}. Try Chrome or Edge.`)
    }

    const output = new Output({ format: containerFormat(spec.container), target: new BufferTarget() })
    const conversion = await Conversion.init({
      input,
      output,
      // Leaving `codec` out when the source codec already fits lets mediabunny
      // copy the stream instead of re-encoding it.
      video: !videoTrack || !spec.video
        ? { discard: true }
        : sourceVideo !== null && spec.video.includes(sourceVideo)
          ? {}
          : { codec: videoCodec!, quality: level },
      audio: !audioTrack || !spec.audio
        ? { discard: true }
        : sourceAudio !== null && spec.audio.includes(sourceAudio)
          ? {}
          : { codec: audioCodec!, quality: level },
      showWarnings: false,
    })
    if (!conversion.isValid) {
      const reasons = Array.from(new Set(conversion.discardedTracks.map((entry) => entry.reason)))
      throw new Error(
        `This file cannot be written as ${spec.codec}.`
        + (reasons.length ? ` Reason: ${reasons.join(', ')}.` : '')
      )
    }

    const timer = setTimeout(() => void conversion.cancel(), 180_000)
    try {
      await conversion.execute()
    } catch (error) {
      if (error instanceof Error && /cancel/i.test(error.name)) {
        throw new Error('The conversion took longer than 3 minutes and was stopped.')
      }
      throw error
    } finally {
      clearTimeout(timer)
    }

    const buffer = output.target.buffer
    if (!buffer) throw new Error('The conversion produced no output.')
    return new Blob([buffer], { type: spec.mime })
  } finally {
    input.dispose()
  }
}

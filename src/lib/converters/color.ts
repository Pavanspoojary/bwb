export interface ParsedColor {
  r: number
  g: number
  b: number
  hex: string
  rgb: string
  hsl: string
  oklch: string
  contrastOnDark: number
  contrastOnLight: number
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100
  const ln = l / 100
  const k = (n: number) => (n + h / 30) % 12
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [clampByte(f(0) * 255), clampByte(f(8) * 255), clampByte(f(4) * 255)]
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min

  if (d === 0) return [0, 0, Math.round(l * 100)]

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4

  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)]
}

function linearize(c: number): number {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}

function rgbToOklch(r: number, g: number, b: number): [number, number, number] {
  const lr = linearize(r)
  const lg = linearize(g)
  const lb = linearize(b)

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bk = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s

  const C = Math.hypot(a, bk)
  let H = (Math.atan2(bk, a) * 180) / Math.PI
  if (H < 0) H += 360

  return [Number((L * 100).toFixed(1)), Number(C.toFixed(3)), Math.round(H)]
}

function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

function contrastRatio(l1: number, l2: number): number {
  const [bright, dark] = l1 > l2 ? [l1, l2] : [l2, l1]
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2))
}

export function parseAndConvertColor(input: string): ParsedColor {
  const s = input.trim()
  let r = 0
  let g = 0
  let b = 0

  const hex3 = /^#?([0-9a-f]{3})$/i.exec(s)
  const hex6 = /^#?([0-9a-f]{6})$/i.exec(s)
  const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})/i.exec(s)
  const hslMatch = /^hsla?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})%?\s*[,\s]\s*(\d{1,3})%?/i.exec(s)

  if (hex6) {
    r = parseInt(hex6[1].slice(0, 2), 16)
    g = parseInt(hex6[1].slice(2, 4), 16)
    b = parseInt(hex6[1].slice(4, 6), 16)
  } else if (hex3) {
    r = parseInt(hex3[1][0] + hex3[1][0], 16)
    g = parseInt(hex3[1][1] + hex3[1][1], 16)
    b = parseInt(hex3[1][2] + hex3[1][2], 16)
  } else if (rgbMatch) {
    r = clampByte(Number(rgbMatch[1]))
    g = clampByte(Number(rgbMatch[2]))
    b = clampByte(Number(rgbMatch[3]))
  } else if (hslMatch) {
    ;[r, g, b] = hslToRgb(Number(hslMatch[1]) % 360, Number(hslMatch[2]), Number(hslMatch[3]))
  } else {
    throw new Error('Enter HEX (#f59e0b), RGB (rgb(245, 158, 11)), or HSL (hsl(38, 92%, 50%)).')
  }

  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
  const [h, sat, l] = rgbToHsl(r, g, b)
  const [okL, okC, okH] = rgbToOklch(r, g, b)
  const lum = relativeLuminance(r, g, b)
  const lumDark = relativeLuminance(9, 9, 11) // #09090b
  const lumLight = 1

  return {
    r,
    g,
    b,
    hex,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${h}, ${sat}%, ${l}%)`,
    oklch: `oklch(${okL}% ${okC} ${okH})`,
    contrastOnDark: contrastRatio(lum, lumDark),
    contrastOnLight: contrastRatio(lum, lumLight),
  }
}

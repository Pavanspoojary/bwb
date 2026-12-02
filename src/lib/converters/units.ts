export type UnitCategory = 'bytes' | 'length' | 'temperature' | 'time'

export interface UnitDefinition {
  id: string
  label: string
  factor?: number // relative to base unit
}

export const UNIT_GROUPS: Record<UnitCategory, UnitDefinition[]> = {
  bytes: [
    { id: 'b', label: 'Bytes (B)', factor: 1 },
    { id: 'kb', label: 'Kilobytes (KB)', factor: 1_000 },
    { id: 'mb', label: 'Megabytes (MB)', factor: 1_000_000 },
    { id: 'gb', label: 'Gigabytes (GB)', factor: 1_000_000_000 },
    { id: 'kib', label: 'Kibibytes (KiB)', factor: 1_024 },
    { id: 'mib', label: 'Mebibytes (MiB)', factor: 1_048_576 },
    { id: 'gib', label: 'Gibibytes (GiB)', factor: 1_073_741_824 },
  ],
  length: [
    { id: 'mm', label: 'Millimeters (mm)', factor: 0.001 },
    { id: 'cm', label: 'Centimeters (cm)', factor: 0.01 },
    { id: 'm', label: 'Meters (m)', factor: 1 },
    { id: 'km', label: 'Kilometers (km)', factor: 1_000 },
    { id: 'in', label: 'Inches (in)', factor: 0.0254 },
    { id: 'ft', label: 'Feet (ft)', factor: 0.3048 },
    { id: 'mi', label: 'Miles (mi)', factor: 1_609.344 },
  ],
  temperature: [
    { id: 'c', label: 'Celsius (C)' },
    { id: 'f', label: 'Fahrenheit (F)' },
    { id: 'k', label: 'Kelvin (K)' },
  ],
  time: [
    { id: 'ms', label: 'Milliseconds (ms)', factor: 0.001 },
    { id: 's', label: 'Seconds (s)', factor: 1 },
    { id: 'min', label: 'Minutes (min)', factor: 60 },
    { id: 'hr', label: 'Hours (hr)', factor: 3_600 },
    { id: 'day', label: 'Days (d)', factor: 86_400 },
  ],
}

export function convertUnit(
  value: number,
  category: UnitCategory,
  fromId: string,
  toId: string
): number {
  if (!Number.isFinite(value)) throw new Error('Enter a valid number.')

  if (category === 'temperature') {
    let celsius = value
    if (fromId === 'f') celsius = ((value - 32) * 5) / 9
    else if (fromId === 'k') celsius = value - 273.15

    if (toId === 'c') return celsius
    if (toId === 'f') return (celsius * 9) / 5 + 32
    return celsius + 273.15
  }

  const group = UNIT_GROUPS[category]
  const fromUnit = group.find((u) => u.id === fromId)
  const toUnit = group.find((u) => u.id === toId)
  if (!fromUnit?.factor || !toUnit?.factor) {
    throw new Error('Unsupported unit conversion.')
  }
  return (value * fromUnit.factor) / toUnit.factor
}

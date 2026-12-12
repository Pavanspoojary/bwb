export interface RecentTool {
  path: string
  label: string
}

const STORAGE_KEY = 'bwb-recent-tools'
const PINNED_KEY = 'bwb-pinned-tools'
const MAX_ITEMS = 5
const MAX_PINNED = 8

function readToolList(key: string, max: number): RecentTool[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, max) : []
  } catch {
    return []
  }
}

function writeToolList(key: string, items: RecentTool[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function getRecentTools(): RecentTool[] {
  return readToolList(STORAGE_KEY, MAX_ITEMS)
}

export function recordRecentTool(path: string, label: string) {
  if (typeof window === 'undefined' || !path || path === '/' || path === '/about/' || path === '/privacy/') return
  const prev = getRecentTools().filter((item) => item.path !== path)
  writeToolList(STORAGE_KEY, [{ path, label }, ...prev].slice(0, MAX_ITEMS))
}

export function removeRecentTool(path: string): RecentTool[] {
  const next = getRecentTools().filter((item) => item.path !== path)
  writeToolList(STORAGE_KEY, next)
  return next
}

export function clearRecentTools() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function getPinnedTools(): RecentTool[] {
  return readToolList(PINNED_KEY, MAX_PINNED)
}

export function isToolPinned(path: string): boolean {
  return getPinnedTools().some((item) => item.path === path)
}

export function togglePinnedTool(path: string, label: string): RecentTool[] {
  if (typeof window === 'undefined' || !path || path === '/' || path === '/about/' || path === '/privacy/') {
    return getPinnedTools()
  }
  const existing = getPinnedTools()
  const next = existing.some((item) => item.path === path)
    ? existing.filter((item) => item.path !== path)
    : [{ path, label }, ...existing].slice(0, MAX_PINNED)
  writeToolList(PINNED_KEY, next)
  return next
}

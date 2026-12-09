export interface RecentTool {
  path: string
  label: string
}

const STORAGE_KEY = 'bwb-recent-tools'
const MAX_ITEMS = 5

export function getRecentTools(): RecentTool[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : []
  } catch {
    return []
  }
}

export function recordRecentTool(path: string, label: string) {
  if (typeof window === 'undefined' || !path || path === '/' || path === '/about/' || path === '/privacy/') return
  try {
    const prev = getRecentTools().filter((item) => item.path !== path)
    const next = [{ path, label }, ...prev].slice(0, MAX_ITEMS)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota / private mode errors
  }
}

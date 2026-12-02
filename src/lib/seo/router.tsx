import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react'
import { normalizePath } from './pages.ts'

/**
 * A deliberately tiny router.
 *
 * Internal pages are real anchors (crawlers and middle-click work), and plain
 * clicks are intercepted so navigation stays client-side. Trailing slashes are
 * normalised so `/convert/png-to-jpg` and `/convert/png-to-jpg/` are one URL.
 */

export function usePathname() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname))

  useEffect(() => {
    function onPopState() {
      setPath(normalizePath(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  return path
}

export function navigate(to: string, options: { replace?: boolean; keepScroll?: boolean } = {}) {
  const next = normalizePath(to)
  if (next === normalizePath(window.location.pathname)) return
  if (options.replace) window.history.replaceState(null, '', next)
  else window.history.pushState(null, '', next)
  window.dispatchEvent(new PopStateEvent('popstate'))
  if (!options.keepScroll) window.scrollTo({ top: 0, behavior: 'auto' })
}

function isModified(event: MouseEvent<HTMLAnchorElement>) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
}

export function Link({ to, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  return (
    <a
      {...props}
      href={to}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || isModified(event) || props.target === '_blank') return
        event.preventDefault()
        navigate(to)
      }}
    />
  )
}

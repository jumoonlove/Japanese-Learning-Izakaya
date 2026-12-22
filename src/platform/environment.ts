export function isStandalone(): boolean {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    matchMedia('(display-mode: standalone)').matches
  )
}

export interface Insets {
  top: number
  right: number
  bottom: number
  left: number
}

export function measureSafeArea(): Insets {
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
  document.body.append(probe)
  const style = getComputedStyle(probe)
  const insets = {
    top: Number.parseFloat(style.paddingTop),
    right: Number.parseFloat(style.paddingRight),
    bottom: Number.parseFloat(style.paddingBottom),
    left: Number.parseFloat(style.paddingLeft),
  }
  probe.remove()
  return insets
}

/** navigator.onLine만으로는 부족해서, 캐시하지 않는 파일을 실제로 받아 본다. */
export async function probeOnline(): Promise<boolean> {
  if (!navigator.onLine) return false
  try {
    const response = await fetch(`./online-check.txt?t=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    return response.ok
  } catch {
    return false
  }
}

/** 화면을 여는 데 필요한 파일이 모두 오프라인 캐시에 들어 있는지 확인한다. */
export async function isOfflineReady(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return false
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration?.active) return false
  const needed = [
    new URL('./index.html', document.baseURI).href,
    new URL('./fonts/Galmuri11.woff2', document.baseURI).href,
    ...Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]'), (el) => el.src),
    ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'), (el) => el.href),
  ]
  const found = await Promise.all(needed.map((url) => caches.match(url, { ignoreSearch: true })))
  return found.every((response) => response !== undefined)
}

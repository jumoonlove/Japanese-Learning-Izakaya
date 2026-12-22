import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export function UpdateBanner() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, r) => setRegistration(r) })

  // 홈 화면 앱은 며칠씩 열려 있을 수 있어서, 다시 앞으로 나올 때마다 새 버전을 찾아본다.
  useEffect(() => {
    if (!registration) return
    const check = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) registration.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [registration])

  if (!needRefresh) return null
  return (
    <div className="update-banner" role="status">
      <span>새 버전이 있어요.</span>
      <button type="button" onClick={() => void updateServiceWorker(true)}>
        업데이트
      </button>
    </div>
  )
}

import type { KeyValueStore } from '../platform/storage.ts'

export interface Launches {
  count: number
  firstAt: string
}

/**
 * 앱을 새로 연 횟수를 센다. 새로고침은 세지 않는다.
 * sessionStorage는 앱을 완전히 종료하면 비워지므로 '새로 열었는지'를 구분하는 데 쓴다.
 */
export async function recordLaunch(
  store: KeyValueStore,
  session: Pick<Storage, 'getItem' | 'setItem'>,
  now: string,
): Promise<Launches> {
  const saved = await store.get<Launches>('launches')
  if (saved && session.getItem('launched')) return saved
  const next = { count: (saved?.count ?? 0) + 1, firstAt: saved?.firstAt ?? now }
  await store.set('launches', next)
  session.setItem('launched', '1')
  return next
}

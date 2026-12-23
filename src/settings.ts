import type { KeyValueStore } from './platform/storage.ts'

export interface Settings {
  /** 한글 독음을 보여줄지. 7단계에서 '익힌 가나만 숨기기'를 추가한다. */
  reading: 'show' | 'hide'
}

const KEY = 'settings'
export const defaultSettings: Settings = { reading: 'show' }

export async function loadSettings(store: KeyValueStore): Promise<Settings> {
  const json = await store.get<string>(KEY)
  if (json === undefined) return defaultSettings
  const { reading } = JSON.parse(json) as Partial<Settings>
  return { reading: reading === 'hide' ? 'hide' : 'show' }
}

export function saveSettings(store: KeyValueStore, settings: Settings): Promise<void> {
  return store.set(KEY, JSON.stringify({ version: 1, ...settings }))
}

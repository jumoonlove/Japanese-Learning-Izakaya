/** 저장소 인터페이스. 웹은 IndexedDB, 나중에 iOS 앱은 Capacitor Preferences로 구현한다. */
export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>
  set(key: string, value: unknown): Promise<void>
}

const STORE = 'kv'

export class IndexedDbStore implements KeyValueStore {
  readonly #name: string
  #db: Promise<IDBDatabase> | null = null

  constructor(name: string) {
    this.#name = name
  }

  #open(): Promise<IDBDatabase> {
    this.#db ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.#name, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => {
        // iOS가 백그라운드에서 연결을 끊는 경우가 있어, 끊기면 다음 접근 때 다시 연다.
        request.result.onclose = () => (this.#db = null)
        resolve(request.result)
      }
      request.onerror = () => reject(request.error ?? new Error('IndexedDB를 열 수 없음'))
    }).catch((error: unknown) => {
      this.#db = null
      throw error
    })
    return this.#db
  }

  async get<T>(key: string): Promise<T | undefined> {
    const db = await this.#open()
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(key)
      request.onsuccess = () => resolve(request.result as T | undefined)
      request.onerror = () => reject(request.error)
    })
  }

  async set(key: string, value: unknown): Promise<void> {
    const db = await this.#open()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(value, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error ?? new Error('저장이 중단됨'))
    })
  }
}

import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { recordLaunch } from '../src/check/launches.ts'
import { WebSpeechRecognizer, type ListenHandlers } from '../src/platform/speech.ts'
import { IndexedDbStore } from '../src/platform/storage.ts'
import { sortJapaneseVoices, type Tts } from '../src/platform/tts.ts'

function fakeSession(): Pick<Storage, 'getItem' | 'setItem'> {
  const map = new Map<string, string>()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) }
}

describe('저장', () => {
  it('새로 연 저장소에서도 이전 값을 읽는다', async () => {
    await new IndexedDbStore('a').set('x', { n: 1 })
    expect(await new IndexedDbStore('a').get('x')).toEqual({ n: 1 })
    expect(await new IndexedDbStore('a').get('없음')).toBeUndefined()
  })
  it('다시 열면 실행 횟수가 늘고, 새로고침은 세지 않는다', async () => {
    const session = fakeSession()
    expect((await recordLaunch(new IndexedDbStore('b'), session, 't1')).count).toBe(1)
    expect((await recordLaunch(new IndexedDbStore('b'), session, 't2')).count).toBe(1)
    expect(await recordLaunch(new IndexedDbStore('b'), fakeSession(), 't3')).toEqual({ count: 2, firstAt: 't1' })
  })
})

describe('일본어 음성 고르기', () => {
  it('일본어만 남기고 자연스러운 목소리를 앞에 둔다', () => {
    const voices = [
      { lang: 'ja-JP', name: 'Eddy' },
      { lang: 'ko-KR', name: 'Yuna' },
      { lang: 'ja_JP', name: 'Kyoko' },
      { lang: 'jam', name: 'Patois' },
    ]
    expect(sortJapaneseVoices(voices).map((v) => v.name)).toEqual(['Kyoko', 'Eddy'])
  })
})

describe('음성인식', () => {
  class FakeRecognition extends EventTarget {
    static last: FakeRecognition
    aborted = false
    constructor() {
      super()
      FakeRecognition.last = this
    }
    started = false
    start() {
      this.started = true
    }
    stop() {}
    abort() {
      this.aborted = true
    }
    emit(type: string, extra: object = {}) {
      this.dispatchEvent(Object.assign(new Event(type), extra))
    }
  }

  const spoken: string[] = []
  const tts: Tts = {
    japaneseVoices: async () => [],
    speak: async (text) => {
      spoken.push(text)
      return { status: 'ended' }
    },
    stop: () => {},
  }
  /** 안내 음성이 끝나고 실제로 듣기 시작한 상태까지 진행한다. */
  async function listen(handlers?: ListenHandlers) {
    const session = new WebSpeechRecognizer(tts).listen(handlers)
    await vi.advanceTimersByTimeAsync(400)
    return session
  }

  beforeEach(() => {
    spoken.length = 0
    vi.useFakeTimers()
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognition)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('안내 음성이 끝나고 0.4초 뒤에 듣기 시작한다', async () => {
    let ready = false
    new WebSpeechRecognizer(tts).listen({ onReady: () => (ready = true) })
    expect(spoken).toEqual(['どうぞ'])
    await vi.advanceTimersByTimeAsync(399)
    expect([FakeRecognition.last.started, ready]).toEqual([false, false])
    await vi.advanceTimersByTimeAsync(1)
    expect([FakeRecognition.last.started, ready]).toEqual([true, true])
  })
  it('안내 음성 중에 멈추면 마이크를 켜지 않는다', async () => {
    const session = new WebSpeechRecognizer(tts).listen()
    session.stop()
    expect((await session.result).status).toBe('nothing')
    await vi.advanceTimersByTimeAsync(1000)
    expect(FakeRecognition.last.started).toBe(false)
  })
  it('시작만 하고 아무 신호가 없으면 스스로 멈춘다', async () => {
    const { result } = await listen()
    FakeRecognition.last.emit('start')
    await vi.advanceTimersByTimeAsync(12000)
    expect((await result).status).toBe('timeout')
    expect(FakeRecognition.last.aborted).toBe(true)
  })
  it('최종 결과 없이 끝나도 중간 결과를 쓴다', async () => {
    const heard: string[] = []
    const { result } = await listen({ onInterim: (t) => heard.push(t) })
    FakeRecognition.last.emit('start')
    FakeRecognition.last.emit('result', { results: [[{ transcript: 'おすすめは' }]] })
    FakeRecognition.last.emit('end')
    expect(await result).toMatchObject({ status: 'heard', transcript: 'おすすめは' })
    expect(heard).toEqual(['おすすめは'])
  })
  it('권한 거부는 오류로 알린다', async () => {
    const { result } = await listen()
    FakeRecognition.last.emit('error', { error: 'service-not-allowed' })
    FakeRecognition.last.emit('end')
    expect(await result).toMatchObject({ status: 'error', error: 'service-not-allowed' })
  })
  it('사파리가 aborted로 묶어 보낸 진짜 이유와 직접 멈춘 사실을 남긴다', async () => {
    const session = await listen()
    session.stop()
    FakeRecognition.last.emit('audioend')
    FakeRecognition.last.emit('error', { error: 'aborted', message: 'No speech detected' })
    FakeRecognition.last.emit('end')
    expect(await session.result).toMatchObject({
      status: 'error',
      error: 'aborted',
      message: 'No speech detected',
      stopped: true,
    })
  })
  it('지원하지 않는 브라우저를 알린다', async () => {
    vi.stubGlobal('webkitSpeechRecognition', undefined)
    expect((await (await listen()).result).status).toBe('unsupported')
  })
})

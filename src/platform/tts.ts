export interface SpeakResult {
  status: 'ended' | 'not-started' | 'stuck' | 'error' | 'stopped'
  /** 재생 요청부터 소리가 시작될 때까지 걸린 시간 */
  startDelayMs?: number
  error?: string
}

export interface SpeakOptions {
  rate: number
  /** 1이 보통. 목소리가 하나뿐이어도 인물을 구분할 수 있게 높낮이를 바꾼다. */
  pitch?: number
  voiceId?: string
}

export interface TtsVoice {
  id: string
  name: string
}

/** 소리 내어 읽기 인터페이스. 나중에 iOS 앱은 Capacitor 플러그인으로 구현한다. */
export interface Tts {
  japaneseVoices(): Promise<TtsVoice[]>
  /** iOS 사파리는 터치 처리 안에서 바로 불러야 소리가 난다. 앞에 await를 두지 말 것. */
  speak(text: string, options: SpeakOptions): Promise<SpeakResult>
  stop(): void
}

/** iOS에는 일본어로 등록된 장난스러운 목소리도 있어서, 자연스러운 목소리를 앞에 둔다. */
const PREFERRED = ['kyoko', 'o-ren', 'otoya', 'hattori', 'google', 'nanami', 'haruka', 'ayumi']

export function sortJapaneseVoices<T extends { lang: string; name: string }>(voices: readonly T[]): T[] {
  const rank = (voice: T) => {
    const index = PREFERRED.findIndex((name) => voice.name.toLowerCase().includes(name))
    return index === -1 ? PREFERRED.length : index
  }
  return voices.filter((voice) => /^ja([-_]|$)/i.test(voice.lang)).sort((a, b) => rank(a) - rank(b))
}

const START_TIMEOUT_MS = 4000
const END_TIMEOUT_MS = 30000

export class WebTts implements Tts {
  // 재생 중인 객체를 잡고 있지 않으면 브라우저가 정리해서 end 이벤트가 사라질 수 있다.
  #current: SpeechSynthesisUtterance | null = null

  async japaneseVoices(): Promise<TtsVoice[]> {
    if (!('speechSynthesis' in window)) return []
    // 목록이 늦게 채워지는 브라우저가 있어 잠시 기다린다.
    for (let i = 0; i < 10 && speechSynthesis.getVoices().length === 0; i++) {
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    return sortJapaneseVoices(speechSynthesis.getVoices()).map((v) => ({ id: v.voiceURI, name: v.name }))
  }

  speak(text: string, { rate, pitch = 1, voiceId }: SpeakOptions): Promise<SpeakResult> {
    if (!('speechSynthesis' in window)) return Promise.resolve({ status: 'error', error: 'unsupported' })
    return new Promise((resolve) => {
      if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'ja-JP'
      utterance.rate = rate
      utterance.pitch = pitch
      const voices = sortJapaneseVoices(speechSynthesis.getVoices())
      utterance.voice = voices.find((v) => v.voiceURI === voiceId) ?? voices[0] ?? null

      const requestedAt = performance.now()
      let startDelayMs: number | undefined
      const finish = (result: SpeakResult) => {
        clearTimeout(timer)
        if (this.#current === utterance) this.#current = null
        resolve({ startDelayMs, ...result })
      }
      let timer = setTimeout(() => finish({ status: 'not-started' }), START_TIMEOUT_MS)
      utterance.onstart = () => {
        startDelayMs = Math.round(performance.now() - requestedAt)
        clearTimeout(timer)
        timer = setTimeout(() => finish({ status: 'stuck' }), END_TIMEOUT_MS)
      }
      utterance.onend = () => finish({ status: 'ended' })
      utterance.onerror = ({ error }) =>
        finish(error === 'canceled' || error === 'interrupted' ? { status: 'stopped' } : { status: 'error', error })

      this.#current = utterance
      speechSynthesis.speak(utterance)
    })
  }

  stop(): void {
    if ('speechSynthesis' in window) speechSynthesis.cancel()
  }
}

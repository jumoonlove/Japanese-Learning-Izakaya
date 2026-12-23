import type { Tts } from './tts.ts'

export interface ListenResult {
  status: 'heard' | 'nothing' | 'error' | 'timeout' | 'unsupported'
  transcript: string
  error?: string
  /** 브라우저가 알려준 자세한 이유. 사파리는 iOS 음성인식 실패를 모두 aborted로 묶고 진짜 이유는 여기에만 적는다. */
  message?: string
  /** 사용자가 직접 멈췄는지 */
  stopped: boolean
  elapsedMs: number
  /** 문제를 추적하기 위한 브라우저 이벤트 순서 */
  events: string[]
}

export interface ListenSession {
  result: Promise<ListenResult>
  /** 꼭 필요할 때만 쓴다. iOS 27에서 중간에 끊으면 다음 인식이 되는지는 확인하지 못했다. */
  stop(): void
}

export interface ListenHandlers {
  /** 안내 음성이 끝나 이제 말해도 될 때 */
  onReady?(): void
  onInterim?(text: string): void
}

/** 음성인식 인터페이스. 나중에 iOS 앱은 Capacitor 플러그인으로 구현한다. */
export interface SpeechRecognizer {
  isSupported(): boolean
  /** 터치 처리 안에서 바로 불러야 한다. */
  listen(handlers?: ListenHandlers): ListenSession
}

// TypeScript 기본 타입에 webkit 접두사 버전이 없어 필요한 부분만 적는다.
interface Recognition extends EventTarget {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
}
interface RecognitionResultEvent extends Event {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

/** 마이크 허용 창에 답하는 시간까지 포함한다. */
const START_TIMEOUT_MS = 20000
/** 홈 화면 앱에서는 오류도 종료도 알리지 않고 멈춘다는 보고가 있어 직접 끊는다. */
const LISTEN_TIMEOUT_MS = 12000
const STOP_TIMEOUT_MS = 3000
/** 안내 음성이 끝나고 듣기 시작할 때까지의 간격. 아이폰에서 되는 것을 확인한 값이다. */
const CUE_GAP_MS = 400

const EVENTS = ['start', 'audiostart', 'speechstart', 'speechend', 'audioend', 'result', 'nomatch', 'error', 'end']

type RecognitionConstructor = new () => Recognition

function findRecognition(): RecognitionConstructor | undefined {
  const w = globalThis as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/**
 * iOS 27의 사파리는 인식이 한 번 끝나면 앱을 다시 켤 때까지 무음만 듣는다.
 * (https://github.com/WebKit/WebKit/pull/84786)
 * 매번 듣기 직전에 TTS로 짧게 말하면 되는 것을 아이폰(iOS 27.2)에서 확인해서, 마스터가 「どうぞ」라고 한 뒤 듣는다.
 */
export class WebSpeechRecognizer implements SpeechRecognizer {
  readonly #tts: Tts

  constructor(tts: Tts) {
    this.#tts = tts
  }

  isSupported(): boolean {
    return findRecognition() !== undefined
  }

  listen({ onReady, onInterim }: ListenHandlers = {}): ListenSession {
    const Constructor = findRecognition()
    if (!Constructor) {
      const result: ListenResult = { status: 'unsupported', transcript: '', stopped: false, elapsedMs: 0, events: [] }
      return { result: Promise.resolve(result), stop: () => {} }
    }
    const recognition = new Constructor()
    recognition.lang = 'ja-JP'
    recognition.interimResults = true
    recognition.continuous = false

    const events: string[] = []
    let transcript = ''
    let error: string | undefined
    let message: string | undefined
    let stopped = false
    let started = false
    let done = false
    const startedAt = performance.now()
    let stop: () => void = () => {}

    const result = new Promise<ListenResult>((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      const finish = (fallback: 'nothing' | 'error' | 'timeout') => {
        if (done) return
        done = true
        clearTimeout(timer)
        // 최종 결과 표시 없이 끝나는 경우가 있어, 중간 결과라도 있으면 들은 것으로 본다.
        resolve({
          status: transcript ? 'heard' : fallback,
          transcript,
          error,
          message,
          stopped,
          elapsedMs: Math.round(performance.now() - startedAt),
          events,
        })
      }
      const arm = (ms: number) => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          finish('timeout')
          recognition.abort()
        }, ms)
      }
      stop = () => {
        if (done) return
        if (!started) return finish('nothing')
        arm(STOP_TIMEOUT_MS)
        recognition.stop()
      }

      for (const type of EVENTS) {
        recognition.addEventListener(type, (event) => {
          if (done) return
          if (events.at(-1) !== type) events.push(type)
          if (type === 'start') arm(LISTEN_TIMEOUT_MS)
          if (type === 'result') {
            const { results } = event as RecognitionResultEvent
            transcript = Array.from(results, (r) => r[0]?.transcript ?? '').join('')
            onInterim?.(transcript)
          }
          if (type === 'error') {
            const detail = event as Event & { error?: string; message?: string }
            error = detail.error ?? 'unknown'
            message = detail.message || undefined
          }
          if (type === 'end') finish(error && error !== 'no-speech' ? 'error' : 'nothing')
        })
      }

      const start = () => {
        if (done) return
        arm(START_TIMEOUT_MS)
        try {
          recognition.start()
          started = true
          onReady?.()
        } catch (e) {
          error = e instanceof Error ? e.message : String(e)
          finish('error')
        }
      }
      // 일본어 음성이 없어 안내가 실패해도 듣기는 시도한다.
      void this.#tts.speak('どうぞ', { rate: 1 }).then(() => setTimeout(start, CUE_GAP_MS))
    })

    return {
      result,
      stop: () => {
        if (!done) stopped = true
        stop()
      },
    }
  }
}

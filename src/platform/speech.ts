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
  stop(): void
}

/** 음성인식 인터페이스. 나중에 iOS 앱은 Capacitor 플러그인으로 구현한다. */
export interface SpeechRecognizer {
  isSupported(): boolean
  /** 터치 처리 안에서 바로 불러야 한다. */
  listen(onInterim: (text: string) => void): ListenSession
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
/** 초급자는 문장 중간에 머뭇거리므로 너무 짧으면 말이 잘린다. */
const SILENCE_MS = 1800

const EVENTS = ['start', 'audiostart', 'speechstart', 'speechend', 'audioend', 'result', 'nomatch', 'error', 'end']

type RecognitionConstructor = new () => Recognition

function findConstructor(): RecognitionConstructor | undefined {
  const w = globalThis as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export class WebSpeechRecognizer implements SpeechRecognizer {
  isSupported(): boolean {
    return findConstructor() !== undefined
  }

  listen(onInterim: (text: string) => void): ListenSession {
    const Constructor = findConstructor()
    if (!Constructor) {
      const result: ListenResult = { status: 'unsupported', transcript: '', stopped: false, elapsedMs: 0, events: [] }
      return { result: Promise.resolve(result), stop: () => {} }
    }
    const recognition = new Constructor()
    recognition.lang = 'ja-JP'
    recognition.interimResults = true
    // iOS 사파리는 음성인식이 스스로 끝나면 마이크를 닫지 않아서, 앱을 다시 켤 때까지 다음 인식이 되지 않는다.
    // 스스로 끝나지 않게 두고, 말이 멈추면 우리가 stop()을 불러 마이크를 닫는다.
    recognition.continuous = true

    const events: string[] = []
    let transcript = ''
    let error: string | undefined
    let message: string | undefined
    let stopped = false
    let done = false
    const startedAt = performance.now()
    let stop: () => void = () => {}

    const result = new Promise<ListenResult>((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      let silence: ReturnType<typeof setTimeout> | undefined
      const finish = (fallback: 'nothing' | 'error' | 'timeout') => {
        if (done) return
        done = true
        clearTimeout(timer)
        clearTimeout(silence)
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
        clearTimeout(silence)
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
            const heard = Array.from(results, (r) => r[0]?.transcript ?? '').join('')
            if (heard && heard !== transcript) {
              transcript = heard
              onInterim(heard)
              clearTimeout(silence)
              silence = setTimeout(stop, SILENCE_MS)
            }
          }
          if (type === 'error') {
            const detail = event as Event & { error?: string; message?: string }
            error = detail.error ?? 'unknown'
            message = detail.message || undefined
          }
          if (type === 'end') finish(error && error !== 'no-speech' ? 'error' : 'nothing')
        })
      }

      arm(START_TIMEOUT_MS)
      try {
        recognition.start()
      } catch (e) {
        error = e instanceof Error ? e.message : String(e)
        finish('error')
      }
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

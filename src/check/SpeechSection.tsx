import { useRef, useState } from 'react'
import type { SpeechRecognizer } from '../platform/speech.ts'
import type { Report } from './CheckScreen.tsx'

const ROUNDS = 3

interface Props {
  recognizer: SpeechRecognizer
  report: Report
  online: boolean
}

export function SpeechSection({ recognizer, report, online }: Props) {
  const attempts = useRef<{ ok: boolean; detail: string }[]>([])
  const [count, setCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const supported = recognizer.isSupported()

  const listen = async () => {
    setBusy(true)
    setMessage('잠깐만요…')
    const result = await recognizer.listen({
      onReady: () => setMessage('지금 말하세요!'),
      onInterim: (text) => setMessage(`듣는 중… ${text}`),
    }).result
    const ok = result.status === 'heard'
    const detail = ok ? result.transcript : [result.status, result.error, result.message].filter(Boolean).join(' ')
    attempts.current.push({ ok, detail })
    setCount(attempts.current.length)
    report('speech', {
      passed: attempts.current.length >= ROUNDS && attempts.current.every((attempt) => attempt.ok),
      detail: attempts.current.map((attempt) => `${attempt.ok ? '○' : '×'} ${attempt.detail}`).join(' / '),
    })
    setMessage(ok ? `들었어요: ${result.transcript}` : '듣지 못했어요.')
    setBusy(false)
  }

  return (
    <section>
      <h2>4. 음성인식</h2>
      <p className="ja" lang="ja">
        おすすめは
        <ruby>
          何<rt>난</rt>
        </ruby>
        ですか
      </p>
      <p>
        「どうぞ」가 들린 뒤 <b>지금 말하세요!</b>가 뜨면 위 문장을 말해 주세요. 앱을 끄지 않고 {ROUNDS}번 해 보세요.
      </p>
      <button type="button" disabled={busy || !supported || !online} onClick={() => void listen()}>
        말하기 ({count} / {ROUNDS})
      </button>
      <p role="status">
        {!supported
          ? '이 브라우저는 음성인식을 지원하지 않아요.'
          : online
            ? message
            : '비행기 모드에서는 확인하지 않아도 돼요.'}
      </p>
      <p className="note">말한 소리는 글자로 바꾸기 위해 Apple 같은 브라우저 제조사의 서버로 전송될 수 있어요.</p>
    </section>
  )
}

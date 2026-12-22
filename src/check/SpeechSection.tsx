import { useEffect, useRef, useState } from 'react'
import { WebSpeechRecognizer, type ListenResult, type ListenSession } from '../platform/speech.ts'
import type { Report } from './CheckScreen.tsx'

const recognizer = new WebSpeechRecognizer()

const STATUS_TEXT: Record<ListenResult['status'], string> = {
  heard: '들었어요.',
  nothing: '말소리를 듣지 못했어요.',
  error: '오류가 났어요.',
  timeout: '응답이 없어서 멈췄어요.',
  unsupported: '이 브라우저는 음성인식을 지원하지 않아요.',
}

export function SpeechSection({ report, online }: { report: Report; online: boolean }) {
  const session = useRef<ListenSession | null>(null)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [last, setLast] = useState<ListenResult>()

  useEffect(() => () => session.current?.stop(), [])

  const start = () => {
    setInterim('')
    setLast(undefined)
    setListening(true)
    session.current = recognizer.listen(setInterim)
    void session.current.result.then((result) => {
      session.current = null
      setListening(false)
      setLast(result)
      report('speech', {
        passed: result.status === 'heard',
        detail: [result.transcript && `“${result.transcript}”`, result.status, result.error, result.events.join('>')]
          .filter(Boolean)
          .join(', '),
      })
    })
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
      <p>버튼을 누르고 위 문장을 말해 보세요. 사파리와 홈 화면 앱에서 각각 확인해 주세요.</p>
      <div className="row">
        <button type="button" disabled={listening || !online} onClick={start}>
          말하기 시작
        </button>
        {listening && (
          <button type="button" className="quiet" onClick={() => session.current?.stop()}>
            그만 듣기
          </button>
        )}
      </div>
      <p role="status">
        {!online
          ? '비행기 모드에서는 확인하지 않아도 돼요.'
          : listening
            ? `듣는 중… ${interim}`
            : last && `${STATUS_TEXT[last.status]} ${last.transcript || (last.error ?? '')}`}
      </p>
      <p className="note">말한 소리는 글자로 바꾸기 위해 Apple 같은 브라우저 제조사의 서버로 전송될 수 있어요.</p>
    </section>
  )
}

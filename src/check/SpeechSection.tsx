import { useEffect, useRef, useState } from 'react'
import { WebSpeechRecognizer, type ListenLanguage, type ListenResult, type ListenSession } from '../platform/speech.ts'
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

  const start = (language: ListenLanguage) => {
    setInterim('')
    setLast(undefined)
    setListening(true)
    session.current = recognizer.listen(setInterim, language)
    void session.current.result.then((result) => {
      session.current = null
      setListening(false)
      setLast(result)
      report(language === 'ja-JP' ? 'speech' : 'speech_ko', {
        passed: result.status === 'heard',
        detail: [
          result.transcript && `“${result.transcript}”`,
          result.status,
          result.error,
          result.message && `이유: ${result.message}`,
          result.stopped && '직접 멈춤',
          `${(result.elapsedMs / 1000).toFixed(1)}초`,
          result.events.join('>'),
        ]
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
      <p>
        앱을 막 연 상태에서, 다른 소리를 듣기 전에 해 보세요. 위 문장을 말한 뒤 저절로 끝날 때까지 기다려 주세요. 안 되면
        한국어로도 한 번 말해 보세요. 일본어만 안 되는지 알 수 있어요.
      </p>
      <div className="row">
        <button type="button" disabled={listening || !online} onClick={() => start('ja-JP')}>
          일본어로 말하기
        </button>
        <button type="button" className="quiet" disabled={listening || !online} onClick={() => start('ko-KR')}>
          한국어로 비교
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
            : last && `${STATUS_TEXT[last.status]} ${last.transcript || (last.message ?? last.error ?? '')}`}
      </p>
      <p className="note">말한 소리는 글자로 바꾸기 위해 Apple 같은 브라우저 제조사의 서버로 전송될 수 있어요.</p>
    </section>
  )
}

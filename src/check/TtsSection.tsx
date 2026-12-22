import { useState } from 'react'
import type { SpeakResult, Tts, TtsVoice } from '../platform/tts.ts'
import type { Report } from './CheckScreen.tsx'

const SPEEDS = {
  tts_normal: { label: '보통 속도로 듣기', rate: 1 },
  tts_slow: { label: '느리게 듣기', rate: 0.6 },
} as const
type SpeedId = keyof typeof SPEEDS

const STATUS_TEXT: Record<SpeakResult['status'], string> = {
  ended: '재생이 끝났어요.',
  'not-started': '4초 안에 소리가 시작되지 않았어요.',
  stuck: '재생이 끝났다는 신호가 오지 않았어요.',
  error: '오류가 났어요.',
  stopped: '재생이 중단됐어요.',
}

export function TtsSection({ tts, voices, report }: { tts: Tts; voices?: TtsVoice[]; report: Report }) {
  const [voiceId, setVoiceId] = useState('')
  const [playing, setPlaying] = useState(false)
  const [last, setLast] = useState<{ id: SpeedId; result: SpeakResult }>()
  const voice = voices?.find((v) => v.id === voiceId) ?? voices?.[0]

  const play = (id: SpeedId) => {
    setPlaying(true)
    setLast(undefined)
    void tts.speak('こんばんは。ここ、空いてますか？', { rate: SPEEDS[id].rate, voiceId: voice?.id }).then((result) => {
      setPlaying(false)
      setLast({ id, result })
    })
  }

  const verdict = (passed: boolean) => {
    if (!last) return
    const { status, startDelayMs, error } = last.result
    const parts = [voice?.name ?? '일본어 음성 없음', status, startDelayMs === undefined ? '' : `시작 ${startDelayMs}ms`, error]
    report(last.id, { passed, detail: parts.filter(Boolean).join(', ') })
    setLast(undefined)
  }

  return (
    <section>
      <h2>2. 일본어 음성 (TTS)</h2>
      <p className="ja" lang="ja">
        こんばんは。ここ、
        <ruby>
          空<rt>아</rt>
        </ruby>
        いてますか？
      </p>
      {voices?.length === 0 && (
        <p className="error">
          일본어 음성을 찾지 못했어요. 아이폰 설정 → 손쉬운 사용에서 일본어 음성을 내려받을 수 있어요.
        </p>
      )}
      {voices && voices.length > 1 && (
        <label>
          목소리{' '}
          <select value={voice?.id} onChange={(e) => setVoiceId(e.target.value)}>
            {voices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="row">
        {(Object.keys(SPEEDS) as SpeedId[]).map((id) => (
          <button key={id} type="button" disabled={playing} onClick={() => play(id)}>
            {SPEEDS[id].label}
          </button>
        ))}
      </div>
      <p role="status">{playing ? '재생 중…' : last && STATUS_TEXT[last.result.status]}</p>
      {last && (
        <div className="row">
          <button type="button" onClick={() => verdict(true)}>
            일본어로 잘 들려요
          </button>
          <button type="button" className="quiet" onClick={() => verdict(false)}>
            안 들리거나 이상해요
          </button>
        </div>
      )}
      <p className="note">안 들리면 음량과 무음 모드를 먼저 확인해 주세요.</p>
    </section>
  )
}

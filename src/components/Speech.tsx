import { useState } from 'react'
import { toPlainText, type Vars } from '../dialogue/markup.ts'
import { tts } from '../platform/current.ts'
import { Japanese } from './Japanese.tsx'

export const SLOW_RATE = 0.6

interface Props {
  ja: string
  /** 탭해야 보이는 한국어 뜻. 없으면 뜻 버튼을 숨긴다. */
  ko?: string
  vars?: Vars
  reading: boolean
  pitch?: number
}

export function speak(ja: string, { vars, rate = 1, pitch }: { vars?: Vars; rate?: number; pitch?: number } = {}) {
  void tts.speak(toPlainText(ja, vars), { rate, pitch })
}

/** 일본어 한 문장과 다시 듣기, 느리게 듣기, 뜻 보기. 문장이 바뀌면 key를 바꿔서 뜻을 다시 가린다. */
export function Speech({ ja, ko, vars, reading, pitch }: Props) {
  const [showMeaning, setShowMeaning] = useState(false)
  return (
    <div className="speech">
      <p>
        <Japanese markup={ja} vars={vars} reading={reading} />
      </p>
      {showMeaning && <p className="meaning">{ko}</p>}
      <div className="row tools">
        <button type="button" className="quiet" onClick={() => speak(ja, { vars, pitch })}>
          다시 듣기
        </button>
        <button type="button" className="quiet" onClick={() => speak(ja, { vars, pitch, rate: SLOW_RATE })}>
          느리게
        </button>
        {ko && (
          <button type="button" className="quiet" aria-pressed={showMeaning} onClick={() => setShowMeaning((v) => !v)}>
            {showMeaning ? '뜻 가리기' : '뜻 보기'}
          </button>
        )}
      </div>
    </div>
  )
}

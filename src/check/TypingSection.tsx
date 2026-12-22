import { useRef, useState } from 'react'
import { matchesAny } from '../lib/text.ts'
import type { Report } from './CheckScreen.tsx'

const ACCEPTED = ['好きなアニメは何ですか', '好きなアニメはなんですか', 'すきなアニメは何ですか', 'すきなアニメはなんですか']

export function TypingSection({ report }: { report: Report }) {
  return (
    <section>
      <h2>3. 일본어 입력</h2>
      <p className="ja" lang="ja">
        <ruby>
          好<rt>스</rt>
        </ruby>
        きなアニメは
        <ruby>
          何<rt>난</rt>
        </ruby>
        ですか
      </p>
      <p>위 문장을 두 가지 방법으로 넣어 보세요. 한자로 바꿔도, 히라가나로 두어도 돼요.</p>
      <TypingTest id="keyboard" title="일본어 키보드로 입력" report={report} />
      <TypingTest id="dictation" title="키보드의 마이크(받아쓰기)로 입력" report={report} />
    </section>
  )
}

function TypingTest({ id, title, report }: { id: 'keyboard' | 'dictation'; title: string; report: Report }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const counts = useRef<Record<string, number>>({})
  const [submitted, setSubmitted] = useState<string>()
  const [saved, setSaved] = useState('')

  const count = (type: string) => {
    counts.current[type] = (counts.current[type] ?? 0) + 1
  }
  const save = (passed: boolean, value: string) => {
    const log = Object.entries(counts.current).map(([type, n]) => `${type}×${n}`)
    report(id, { passed, detail: [`“${value}”`, ...log].join(', ') })
    counts.current = {}
    setSubmitted(undefined)
    setSaved(passed ? '성공으로 기록했어요.' : '실패로 기록했어요.')
  }
  const submit = () => {
    const value = inputRef.current?.value ?? ''
    if (!value) return
    if (matchesAny(value, ACCEPTED)) save(true, value)
    else {
      setSaved('')
      setSubmitted(value)
    }
  }

  return (
    <div className="typing-test">
      <label htmlFor={`typing-${id}`}>{title}</label>
      <div className="row">
        {/* 조합 중에 값을 다시 써 넣으면 글자가 깨질 수 있어서 React가 값을 관리하지 않게 둔다. */}
        <input
          id={`typing-${id}`}
          ref={inputRef}
          lang="ja"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="done"
          onCompositionStart={() => count('조합시작')}
          onCompositionEnd={() => count('조합끝')}
          onInput={() => count('입력')}
          onKeyDown={(e) => {
            // 변환을 확정하는 Enter는 제출이 아니다. 사파리는 이때 isComposing 대신 229를 보낸다.
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) submit()
          }}
        />
        <button type="button" onClick={submit}>
          확인
        </button>
      </div>
      {id === 'dictation' && (
        <button type="button" className="quiet" onClick={() => save(false, inputRef.current?.value ?? '')}>
          말해도 글자가 안 들어가요
        </button>
      )}
      {submitted !== undefined && (
        <>
          <p>
            예시와 달라요: <span lang="ja">“{submitted}”</span>
          </p>
          <div className="row">
            <button type="button" onClick={() => save(true, submitted)}>
              내가 넣은 그대로예요
            </button>
            <button type="button" className="quiet" onClick={() => save(false, submitted)}>
              글자가 깨졌어요
            </button>
          </div>
        </>
      )}
      <p role="status">{saved}</p>
    </div>
  )
}

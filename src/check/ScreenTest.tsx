import { useState } from 'react'
import type { CheckRecord } from './results.ts'

const CORNERS = ['왼쪽 위', '오른쪽 위', '왼쪽 아래', '오른쪽 아래'] as const

export function ScreenTest({ onDone }: { onDone: (record?: CheckRecord) => void }) {
  const [tapped, setTapped] = useState<readonly string[]>([])
  const all = tapped.length === CORNERS.length

  return (
    <div className="screen-test" role="dialog" aria-label="화면 테스트">
      <div className="screen-test-safe">
        {CORNERS.map((corner) => (
          <button
            key={corner}
            type="button"
            aria-pressed={tapped.includes(corner)}
            onClick={() => setTapped((list) => (list.includes(corner) ? list : [...list, corner]))}
          >
            {corner}
          </button>
        ))}
        <div className="screen-test-center">
          <p>{all ? '네 버튼이 온전히 다 보였나요?' : `${tapped.length} / 4 누름`}</p>
          {all && (
            <button type="button" onClick={() => onDone({ passed: true, detail: '네 귀퉁이 모두 보이고 눌림' })}>
              다 보여요
            </button>
          )}
          <button
            type="button"
            className="quiet"
            onClick={() => {
              const missed = CORNERS.filter((corner) => !tapped.includes(corner))
              onDone({ passed: false, detail: missed.length ? `안 눌림: ${missed.join(', ')}` : '일부가 가려짐' })
            }}
          >
            가려지거나 안 눌려요
          </button>
          <button type="button" className="quiet" onClick={() => onDone()}>
            그냥 닫기
          </button>
        </div>
      </div>
    </div>
  )
}

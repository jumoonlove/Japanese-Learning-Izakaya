import { useEffect, useState } from 'react'
import { CharacterCanvas } from '../art/CharacterCanvas.tsx'
import type { Character } from '../character/character.ts'
import { Speech } from '../components/Speech.tsx'
import { findExpression } from '../dialogue/content.ts'
import { findNpc } from '../npc/npcs.ts'
import { levelOf, levelRatio, MAX_LEVEL, registerFor } from '../progress/progress.ts'
import type { Scene } from '../schema/dialogue.ts'

interface Props {
  scene: Scene
  character: Character
  xpBefore: number
  xpAfter: number
  reading: boolean
  saveFailed: boolean
  onClose: () => void
}

export function SummaryScreen({ scene, character, xpBefore, xpAfter, reading, saveFailed, onClose }: Props) {
  const npc = findNpc(scene.npc)
  const leveledUp = levelOf(xpAfter) > levelOf(xpBefore)
  // 이전 상태 → 막대가 차오름 → (레벨이 올랐으면) 새 레벨 순서로 보여준다.
  const [phase, setPhase] = useState<'before' | 'filled' | 'after'>('before')
  useEffect(() => {
    const timers = [setTimeout(() => setPhase('filled'), 400), setTimeout(() => setPhase('after'), 1400)]
    return () => timers.forEach(clearTimeout)
  }, [])

  const level = levelOf(phase === 'after' ? xpAfter : xpBefore)
  const ratio =
    phase === 'before' ? levelRatio(xpBefore) : phase === 'filled' && leveledUp ? 1 : levelRatio(xpAfter)
  // 이번 대화에서 쓴 말투로 보여준다.
  const register = registerFor(xpBefore)

  return (
    <main className="screen summary">
      <h1>오늘도 잘 마셨어요</h1>
      <div className="stage pair">
        {npc && <CharacterCanvas appearance={npc.appearance} scale={4} label={npc.name_ko} />}
        <CharacterCanvas appearance={character.appearance} scale={4} label={character.name} />
      </div>

      <section aria-live="polite">
        <h2>
          {npc?.name_ko}와의 친밀도 Lv.{level}{' '}
          {phase !== 'before' && <span className="gain">+{xpAfter - xpBefore}</span>}
        </h2>
        <div
          className="gauge"
          role="progressbar"
          aria-label="다음 레벨까지"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
        >
          {/* 레벨이 오르면 막대를 새로 그려서, 거꾸로 줄어드는 것처럼 보이지 않게 한다. */}
          <div key={level} style={{ width: `${ratio * 100}%` }} />
        </div>
        <p>
          {phase !== 'after'
            ? '…'
            : leveledUp
              ? `레벨이 올랐어요! ${registerFor(xpBefore) !== registerFor(xpAfter) ? '이제 반말로 이야기해요.' : '조금 더 가까워졌어요.'}`
              : level === MAX_LEVEL
                ? '이제 둘도 없는 단골 친구예요.'
                : '조금 더 친해졌어요.'}
        </p>
        {saveFailed && <p className="error">저장하지 못했어요. 이번 친밀도와 표현은 앱을 끄면 사라져요.</p>}
      </section>

      <section>
        <h2>오늘 배운 표현</h2>
        {scene.new_expressions.map((id) => {
          const expression = findExpression(id)
          return expression && <Speech key={id} {...expression[register]} reading={reading} />
        })}
      </section>

      <button type="button" onClick={onClose}>
        가게로 돌아가기
      </button>
    </main>
  )
}

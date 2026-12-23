import { CharacterCanvas } from '../art/CharacterCanvas.tsx'
import type { Character } from '../character/character.ts'

interface Props {
  character: Character
  onEdit: () => void
  onCheck: () => void
}

/** 2단계에서 가게 화면으로 바뀔 임시 첫 화면 */
export function HomeScreen({ character, onEdit, onCheck }: Props) {
  return (
    <main className="screen">
      <h1>이자카야 단골 되기</h1>
      <div className="stage">
        <CharacterCanvas appearance={character.appearance} scale={8} label={`${character.name}의 모습`} />
        <p className="name" lang="ja">
          {character.name}
        </p>
      </div>
      <p className="on-night">가게는 준비 중이에요. 다음 단계에서 문을 엽니다.</p>
      <button type="button" onClick={onEdit}>
        캐릭터 바꾸기
      </button>
      <button type="button" className="quiet" onClick={onCheck}>
        기기 점검
      </button>
    </main>
  )
}

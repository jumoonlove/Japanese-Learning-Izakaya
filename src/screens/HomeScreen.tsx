import { CharacterCanvas } from '../art/CharacterCanvas.tsx'
import type { Character } from '../character/character.ts'

interface Props {
  character: Character
  reading: boolean
  onToggleReading: () => void
  onEnter: () => void
  onEdit: () => void
  onCheck: () => void
}

export function HomeScreen({ character, reading, onToggleReading, onEnter, onEdit, onCheck }: Props) {
  return (
    <main className="screen">
      <h1>이자카야 단골 되기</h1>
      <div className="stage">
        <CharacterCanvas appearance={character.appearance} scale={8} label={`${character.name}의 모습`} />
        <p className="name" lang="ja">
          {character.name}
        </p>
      </div>
      <button type="button" onClick={onEnter}>
        가게에 들어가기
      </button>
      <button type="button" className="quiet" onClick={onEdit}>
        캐릭터 바꾸기
      </button>
      <button type="button" className="quiet" aria-pressed={reading} onClick={onToggleReading}>
        한글 독음 {reading ? '켜짐' : '꺼짐'}
      </button>
      <button type="button" className="quiet" onClick={onCheck}>
        기기 점검
      </button>
    </main>
  )
}

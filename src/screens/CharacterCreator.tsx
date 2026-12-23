import { useState, type FormEvent } from 'react'
import { CharacterCanvas } from '../art/CharacterCanvas.tsx'
import {
  NAME_MAX,
  SLOT_NAMES,
  SLOT_ORDER,
  toAppearance,
  toKatakanaName,
  type Appearance,
  type Character,
} from '../character/character.ts'
import { itemsIn } from '../character/items.ts'
import type { Slot } from '../schema/items.ts'

interface Props {
  initial: Character | null
  onSave: (character: Character) => Promise<void>
  onCancel: () => void
}

export function CharacterCreator({ initial, onSave, onCancel }: Props) {
  const [appearance, setAppearance] = useState<Appearance>(() => initial?.appearance ?? toAppearance())
  const [slot, setSlot] = useState<Slot>('skin')
  const [error, setError] = useState<{ field: 'name' | 'save'; text: string }>()
  const [saving, setSaving] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = toKatakanaName(String(new FormData(event.currentTarget).get('name') ?? ''))
    if (!name) {
      setError({ field: 'name', text: `이름은 히라가나나 가타카나로 ${NAME_MAX}자까지 적어 주세요.` })
      document.getElementById('name')?.focus()
      return
    }
    setError(undefined)
    setSaving(true)
    onSave({ name, appearance }).catch(() => {
      setSaving(false)
      setError({ field: 'save', text: '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.' })
    })
  }

  return (
    <main className="screen creator">
      <h1>{initial ? '캐릭터 바꾸기' : '캐릭터 만들기'}</h1>
      <div className="stage">
        <CharacterCanvas appearance={appearance} scale={6} label="지금 고른 모습" />
      </div>

      <form onSubmit={submit}>
        <section>
          <label htmlFor="name">손님들이 부를 이름</label>
          {/* 조합 중에 값을 다시 써 넣으면 글자가 깨질 수 있어서 React가 값을 관리하지 않게 둔다. */}
          <input
            id="name"
            name="name"
            lang="ja"
            defaultValue={initial?.name}
            placeholder="ユウ"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            aria-describedby="name-help"
            aria-invalid={error?.field === 'name'}
            onKeyDown={(e) => {
              // 변환을 확정하는 Enter로 저장되지 않게 한다. 사파리는 이때 229를 보낸다.
              if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
            }}
          />
          <p id="name-help" className={error?.field === 'name' ? 'error' : 'note'} role="status">
            {error?.field === 'name' ? error.text : '히라가나로 적으면 가타카나로 바꿔 저장해요.'}
          </p>
        </section>

        <section>
          <div className="slots">
            {SLOT_ORDER.map((id) => (
              <button key={id} type="button" className="quiet" aria-pressed={id === slot} onClick={() => setSlot(id)}>
                {SLOT_NAMES[id]}
              </button>
            ))}
          </div>
          <fieldset className="options">
            <legend>{SLOT_NAMES[slot]} 고르기</legend>
            {itemsIn(slot).map((item) => (
              <label key={item.id}>
                <input
                  type="radio"
                  name="item"
                  value={item.id}
                  checked={appearance[slot] === item.id}
                  onChange={() => setAppearance((current) => ({ ...current, [slot]: item.id }))}
                />
                {item.colors ? (
                  <span className="swatch" style={{ background: item.colors[0], borderBottomColor: item.colors[1] }} />
                ) : (
                  <CharacterCanvas appearance={{ ...appearance, [slot]: item.id }} scale={2} />
                )}
                {item.name_ko}
              </label>
            ))}
          </fieldset>
        </section>

        {error?.field === 'save' && (
          <section role="alert">
            <p className="error">{error.text}</p>
          </section>
        )}
        <div className="row">
          <button type="submit" disabled={saving}>
            {initial ? '저장' : '이 모습으로 시작'}
          </button>
          {initial && (
            <button type="button" className="quiet" onClick={onCancel}>
              취소
            </button>
          )}
        </div>
      </form>
    </main>
  )
}

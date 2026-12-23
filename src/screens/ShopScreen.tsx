import { useEffect, useMemo, useRef, useState } from 'react'
import { sprites } from '../art/current.ts'
import { fitScale, PlaceCanvas } from '../art/PlaceCanvas.tsx'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../art/sprites.ts'
import type { Character } from '../character/character.ts'
import { guestsAt, masterOf } from '../npc/npcs.ts'

const PLACE = 'izakaya'
const art = sprites.place(PLACE)
const guests = guestsAt(PLACE).flatMap((npc, i) => {
  const seat = art.seats[i]
  return seat ? [{ npc, seat }] : []
})
const master = masterOf(PLACE)

interface Props {
  character: Character
  onLeave: () => void
}

export function ShopScreen({ character, onLeave }: Props) {
  const mainRef = useRef<HTMLElement>(null)
  const [scale, setScale] = useState(1)
  const [chosen, setChosen] = useState<string>()
  const [sitting, setSitting] = useState(false)
  const guest = guests.find(({ npc }) => npc.id === chosen)
  const playerSeat = sitting ? guest?.seat.player : undefined

  useEffect(() => {
    const main = mainRef.current
    if (!main) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(fitScale(entry.contentRect.width, art.width))
    })
    observer.observe(main)
    return () => observer.disconnect()
  }, [])

  const seated = useMemo(
    () => [
      ...guests.map(({ npc, seat }) => ({ appearance: npc.appearance, seat: seat.guest })),
      ...(playerSeat ? [{ appearance: character.appearance, seat: playerSeat }] : []),
    ],
    [character, playerSeat],
  )

  return (
    <main ref={mainRef} className="screen shop">
      <div className="bar">
        <h1>이자카야</h1>
        <button type="button" className="quiet" onClick={onLeave}>
          나가기
        </button>
      </div>

      <div className="place">
        <PlaceCanvas
          art={art}
          seated={seated}
          master={master?.appearance}
          scale={scale}
          label="등불이 켜진 작은 이자카야. 손님들이 카운터에 앉아 있고, 마스터가 카운터 안쪽에서 손님을 마주 보고 있다."
        />
        {guests.map(({ npc, seat }) => (
          <button
            key={npc.id}
            type="button"
            className="guest"
            aria-pressed={npc.id === chosen}
            disabled={sitting}
            style={{
              left: seat.guest.x * scale,
              top: seat.guest.y * scale,
              width: CHARACTER_WIDTH * scale,
              height: CHARACTER_HEIGHT * scale,
            }}
            onClick={() => setChosen(npc.id)}
          >
            <span>{npc.name_ko}</span>
          </button>
        ))}
      </div>

      <section aria-live="polite">
        {!guest ? (
          <p>누구 옆에 앉을까요? 손님을 눌러 보세요.</p>
        ) : sitting ? (
          <>
            <p>{guest.npc.name_ko} 옆에 앉았어요. 대화는 다음 단계에서 시작할 수 있어요.</p>
            <button type="button" className="quiet" onClick={() => setSitting(false)}>
              일어나기
            </button>
          </>
        ) : (
          <>
            <h2>
              {guest.npc.name_ko} <span lang="ja">{guest.npc.name_ja}</span>
            </h2>
            <p>{guest.npc.intro_ko}</p>
            <button type="button" onClick={() => setSitting(true)}>
              옆에 앉기
            </button>
          </>
        )}
      </section>
    </main>
  )
}

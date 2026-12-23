import { useEffect, useRef, useState } from 'react'
import { sprites } from '../art/current.ts'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH, type Spot } from '../art/sprites.ts'
import type { Appearance, Character } from '../character/character.ts'
import { guestsAt, masterOf } from '../npc/npcs.ts'

const PLACE = 'izakaya'
const art = sprites.place(PLACE)
const guests = guestsAt(PLACE).flatMap((npc, i) => {
  const seat = art.seats[i]
  return seat ? [{ npc, seat }] : []
})
const master = masterOf(PLACE)

/** 도트가 뭉개지지 않도록 화면 픽셀의 정수배로만 확대한다. */
function fitScale(width: number): number {
  return Math.max(1, Math.floor((width * devicePixelRatio) / art.width)) / devicePixelRatio
}

interface Props {
  character: Character
  onLeave: () => void
}

export function ShopScreen({ character, onLeave }: Props) {
  const mainRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [scale, setScale] = useState(1)
  const [chosen, setChosen] = useState<string>()
  const [seated, setSeated] = useState(false)
  const guest = guests.find(({ npc }) => npc.id === chosen)
  const playerSeat = seated ? guest?.seat.player : undefined

  useEffect(() => {
    const main = mainRef.current
    if (!main) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(fitScale(entry.contentRect.width))
    })
    observer.observe(main)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const person = (appearance: Appearance, { x, y }: Spot) => {
      ctx.save()
      ctx.translate(x, y)
      for (const draw of sprites.characterLayers(appearance)) draw(ctx)
      ctx.restore()
    }
    ctx.clearRect(0, 0, art.width, art.height)
    art.back(ctx)
    if (master) person(master.appearance, art.master)
    for (const { npc, seat } of guests) person(npc.appearance, seat.guest)
    if (playerSeat) person(character.appearance, playerSeat)
    art.front(ctx)
    for (const { seat } of guests) art.order(ctx, seat.guest)
    if (playerSeat) art.order(ctx, playerSeat)
  }, [character, playerSeat])

  return (
    <main ref={mainRef} className="screen shop">
      <div className="bar">
        <h1>이자카야</h1>
        <button type="button" className="quiet" onClick={onLeave}>
          나가기
        </button>
      </div>

      <div className="place">
        <canvas
          ref={canvasRef}
          className="pixel"
          width={art.width}
          height={art.height}
          style={{ width: art.width * scale, height: art.height * scale }}
          role="img"
          aria-label="등불이 켜진 작은 이자카야. 카운터에 손님들이 앉아 있고 안쪽에 마스터가 서 있다."
        />
        {guests.map(({ npc, seat }) => (
          <button
            key={npc.id}
            type="button"
            className="guest"
            aria-pressed={npc.id === chosen}
            disabled={seated}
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
        ) : seated ? (
          <>
            <p>{guest.npc.name_ko} 옆에 앉았어요. 대화는 다음 단계에서 시작할 수 있어요.</p>
            <button type="button" className="quiet" onClick={() => setSeated(false)}>
              일어나기
            </button>
          </>
        ) : (
          <>
            <h2>
              {guest.npc.name_ko} <span lang="ja">{guest.npc.name_ja}</span>
            </h2>
            <p>{guest.npc.intro_ko}</p>
            <button type="button" onClick={() => setSeated(true)}>
              옆에 앉기
            </button>
          </>
        )}
      </section>
    </main>
  )
}

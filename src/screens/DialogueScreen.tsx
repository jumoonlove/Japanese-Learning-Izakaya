import { useEffect, useMemo, useRef, useState } from 'react'
import { sprites } from '../art/current.ts'
import { fitScale, PlaceCanvas, type View } from '../art/PlaceCanvas.tsx'
import type { Character } from '../character/character.ts'
import { Japanese, KoreanNote } from '../components/Japanese.tsx'
import { speak, Speech } from '../components/Speech.tsx'
import type { DialogueEngine, Step } from '../dialogue/engine.ts'
import { findNpc, guestsAt, masterOf } from '../npc/npcs.ts'
import { tts } from '../platform/current.ts'
import type { Scene } from '../schema/dialogue.ts'

interface Props {
  scene: Scene
  engine: DialogueEngine
  character: Character
  reading: boolean
  onToggleReading: () => void
  onFinish: () => void
  onLeave: () => void
}

/** 두 사람의 얼굴과 카운터가 들어오는 만큼만 크게 보여준다. */
const VIEW = { width: 64, height: 46, y: 70 }

export function DialogueScreen({ scene, engine, character, reading, onToggleReading, onFinish, onLeave }: Props) {
  const mainRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const [scale, setScale] = useState(1)
  const [step, setStep] = useState<Step>()
  /** 답할 때도 다시 볼 수 있게 남겨 두는 마지막 대사 */
  const [line, setLine] = useState<Extract<Step, { type: 'line' }>>()
  const [noVoice, setNoVoice] = useState(false)
  const vars = useMemo(() => ({ player: character.name }), [character])

  const art = sprites.place(scene.place)
  const { seated, view } = useMemo(() => {
    const guests = guestsAt(scene.place).flatMap((npc, i) => {
      const seat = art.seats[i]
      return seat ? [{ npc, seat }] : []
    })
    const mine = guests.find(({ npc }) => npc.id === scene.npc)?.seat
    const left = mine ? Math.min(mine.guest.x, mine.player.x) - 3 : 0
    return {
      seated: [
        ...guests.map(({ npc, seat }) => ({ appearance: npc.appearance, seat: seat.guest })),
        ...(mine ? [{ appearance: character.appearance, seat: mine.player }] : []),
      ],
      view: { ...VIEW, x: Math.max(0, Math.min(left, art.width - VIEW.width)) } satisfies View,
    }
  }, [art, scene, character])

  const show = (next: Step) => {
    if (next.type === 'end') {
      onFinish()
      return
    }
    if (next.type === 'line') {
      setLine(next)
      speak(next.ja, { vars, pitch: findNpc(next.speaker)?.voice_pitch })
    }
    // 고른 문장이 틀렸더라도 귀에 남는 것은 올바른 문장이 되게 한다.
    if (next.type === 'reply') speak(next.answer, { vars })
    setStep(next)
  }
  const showRef = useRef(show)
  showRef.current = show

  useEffect(() => {
    let cancelled = false
    void engine.start().then((first) => !cancelled && showRef.current(first))
    void tts.japaneseVoices().then((voices) => !cancelled && setNoVoice(voices.length === 0))
    return () => {
      cancelled = true
      tts.stop()
    }
  }, [engine])

  useEffect(() => {
    const main = mainRef.current
    if (!main) return
    const observer = new ResizeObserver(([entry]) => entry && setScale(fitScale(entry.contentRect.width, VIEW.width)))
    observer.observe(main)
    return () => observer.disconnect()
  }, [])

  // 새 내용이 나오면 화면 읽기 프로그램과 키보드가 그 자리에서 이어지게 한다.
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
  }, [step])

  const speaker = line && findNpc(line.speaker)
  const master = masterOf(scene.place)
  const proceed = () => void engine.next().then(show)

  return (
    <main ref={mainRef} className="screen shop dialogue">
      <div className="bar">
        <button type="button" className="quiet" aria-pressed={reading} onClick={onToggleReading}>
          독음 {reading ? '켜짐' : '꺼짐'}
        </button>
        <button
          type="button"
          className="quiet"
          onClick={() => confirm('대화를 그만둘까요? 이번 대화는 저장되지 않아요.') && onLeave()}
        >
          그만하기
        </button>
      </div>

      <div className="place">
        <PlaceCanvas
          art={art}
          seated={seated}
          view={view}
          scale={scale}
          label={`${findNpc(scene.npc)?.name_ko ?? ''}와 나란히 앉아 있다.`}
        />
      </div>

      <section ref={panelRef} tabIndex={-1} aria-live="polite">
        {noVoice && <p className="error">이 기기에서 일본어 음성을 찾지 못해 소리 없이 진행해요.</p>}
        {line && speaker && step?.type !== 'reply' && (
          <>
            <h2>{speaker.name_ko}</h2>
            <Speech key={line.ja} {...line} vars={vars} reading={reading} pitch={speaker.voice_pitch} />
          </>
        )}

        {step?.type === 'line' && (
          <button type="button" onClick={proceed}>
            다음
          </button>
        )}

        {step?.type === 'prompt' && (
          <div className="prompt">
            <p>
              <b>{step.situation_ko}</b>
            </p>
            {step.help && (
              <div className="help">
                <p>
                  <KoreanNote text={step.help.why_ko} vars={vars} />
                </p>
                <p>
                  <b>{master?.name_ko}의 힌트</b> <KoreanNote text={step.help.hint_ko} vars={vars} />
                </p>
              </div>
            )}
            {step.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                className="quiet choice"
                disabled={step.ruledOut.includes(choice.id)}
                onClick={() => void engine.answer({ type: 'choice', id: choice.id }).then(show)}
              >
                <Japanese markup={choice.ja} vars={vars} reading={reading} />
              </button>
            ))}
          </div>
        )}

        {step?.type === 'reply' && (
          <>
            <h2>{step.result === 'correct' ? '좋아요!' : '뜻은 통했어요. 조사만 바꾸면 완벽해요.'}</h2>
            {step.result === 'particle' && (
              <p className="said">
                <Japanese markup={step.said} vars={vars} reading={false} />
              </p>
            )}
            <Speech key={step.answer} ja={step.answer} vars={vars} reading={reading} />
            {step.why_ko && (
              <p className="help">
                <KoreanNote text={step.why_ko} vars={vars} />
              </p>
            )}
            <button type="button" onClick={proceed}>
              다음
            </button>
          </>
        )}
      </section>
    </main>
  )
}

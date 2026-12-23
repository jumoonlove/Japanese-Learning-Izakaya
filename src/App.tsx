import { useEffect, useMemo, useState } from 'react'
import { loadCharacter, saveCharacter, type Character } from './character/character.ts'
import { CheckScreen } from './check/CheckScreen.tsx'
import { ScriptedDialogueEngine } from './dialogue/engine.ts'
import { tts } from './platform/current.ts'
import { IndexedDbStore } from './platform/storage.ts'
import {
  emptyProgress,
  finishScene,
  loadProgress,
  localDate,
  registerFor,
  saveProgress,
  xpOf,
  type Progress,
} from './progress/progress.ts'
import type { Scene } from './schema/dialogue.ts'
import { masterOf } from './npc/npcs.ts'
import { CharacterCreator } from './screens/CharacterCreator.tsx'
import { DialogueScreen } from './screens/DialogueScreen.tsx'
import { HomeScreen } from './screens/HomeScreen.tsx'
import { ShopScreen } from './screens/ShopScreen.tsx'
import { SummaryScreen } from './screens/SummaryScreen.tsx'
import { defaultSettings, loadSettings, saveSettings } from './settings.ts'

const store = new IndexedDbStore('izakaya')

type Screen =
  | { name: 'loading' | 'load-error' | 'creator' | 'home' | 'shop' | 'check' }
  | { name: 'dialogue'; scene: Scene }
  | { name: 'summary'; scene: Scene; xpBefore: number }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'loading' })
  const [character, setCharacter] = useState<Character | null>(null)
  const [progress, setProgress] = useState<Progress>(emptyProgress)
  const [settings, setSettings] = useState(defaultSettings)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    Promise.all([loadCharacter(store), loadProgress(store), loadSettings(store)]).then(
      ([savedCharacter, savedProgress, savedSettings]) => {
        setCharacter(savedCharacter)
        setProgress(savedProgress)
        setSettings(savedSettings)
        setScreen({ name: location.hash === '#check' ? 'check' : savedCharacter ? 'home' : 'creator' })
      },
      () => setScreen({ name: 'load-error' }),
    )
  }, [])

  useEffect(() => {
    scrollTo(0, 0)
  }, [screen])

  const scene = screen.name === 'dialogue' ? screen.scene : undefined
  const engine = useMemo(
    () => scene && new ScriptedDialogueEngine(scene, registerFor(xpOf(progress, scene.npc))),
    // 대화 도중에는 친밀도가 바뀌지 않으므로 장면이 바뀔 때만 새로 만든다.
    [scene],
  )

  const save = async (next: Character) => {
    await saveCharacter(store, next)
    // 저장 공간이 부족할 때 지워지지 않도록 부탁해 둔다. 거절돼도 게임은 그대로 된다.
    void navigator.storage?.persist?.().catch(() => {})
    setCharacter(next)
    setScreen({ name: 'home' })
  }

  const enterShop = () => {
    // iOS는 화면을 누른 순간에 소리를 한 번 내야 이후 대사도 자동으로 읽어 준다.
    void tts.speak('いらっしゃい！', { rate: 1, pitch: masterOf('izakaya')?.voice_pitch })
    setScreen({ name: 'shop' })
  }

  const finish = (finished: Scene) => {
    const next = finishScene(progress, finished, localDate())
    setScreen({ name: 'summary', scene: finished, xpBefore: xpOf(progress, finished.npc) })
    setProgress(next)
    saveProgress(store, next).then(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    )
  }

  const toggleReading = () => {
    const next = { ...settings, reading: settings.reading === 'show' ? 'hide' : 'show' } as const
    setSettings(next)
    void saveSettings(store, next).catch(() => {})
  }

  const leaveCheck = () => {
    history.replaceState(null, '', location.pathname)
    setScreen({ name: character ? 'home' : 'creator' })
  }

  const reading = settings.reading === 'show'

  if (screen.name === 'loading') return null
  if (screen.name === 'check') return <CheckScreen onClose={leaveCheck} />
  if (screen.name === 'load-error') {
    // 여기서 새로 만들게 하면 남아 있는 세이브를 덮어쓸 수 있다.
    return (
      <main className="screen">
        <section role="alert">
          <p>저장된 내용을 읽지 못했어요. 앱을 완전히 종료하고 다시 열어 주세요.</p>
        </section>
      </main>
    )
  }
  if (screen.name === 'creator' || !character) {
    return <CharacterCreator initial={character} onSave={save} onCancel={() => setScreen({ name: 'home' })} />
  }

  switch (screen.name) {
    case 'home':
      return (
        <HomeScreen
          character={character}
          reading={reading}
          onToggleReading={toggleReading}
          onEnter={enterShop}
          onEdit={() => setScreen({ name: 'creator' })}
          onCheck={() => setScreen({ name: 'check' })}
        />
      )
    case 'shop':
      return (
        <ShopScreen
          character={character}
          progress={progress}
          onStart={(chosen) => setScreen({ name: 'dialogue', scene: chosen })}
          onLeave={() => setScreen({ name: 'home' })}
        />
      )
    case 'dialogue':
      return (
        engine && (
          <DialogueScreen
            scene={screen.scene}
            engine={engine}
            character={character}
            reading={reading}
            onToggleReading={toggleReading}
            onFinish={() => finish(screen.scene)}
            onLeave={() => setScreen({ name: 'shop' })}
          />
        )
      )
    case 'summary':
      return (
        <SummaryScreen
          scene={screen.scene}
          character={character}
          xpBefore={screen.xpBefore}
          xpAfter={xpOf(progress, screen.scene.npc)}
          reading={reading}
          saveFailed={saveFailed}
          onClose={() => setScreen({ name: 'shop' })}
        />
      )
  }
}

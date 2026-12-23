import { useEffect, useState } from 'react'
import { loadCharacter, saveCharacter, type Character } from './character/character.ts'
import { CheckScreen } from './check/CheckScreen.tsx'
import { IndexedDbStore } from './platform/storage.ts'
import { CharacterCreator } from './screens/CharacterCreator.tsx'
import { ShopScreen } from './screens/ShopScreen.tsx'
import { HomeScreen } from './screens/HomeScreen.tsx'

const store = new IndexedDbStore('izakaya')

type Screen = 'loading' | 'creator' | 'home' | 'shop' | 'check' | 'load-error'

export function App() {
  const [screen, setScreen] = useState<Screen>('loading')
  const [character, setCharacter] = useState<Character | null>(null)

  useEffect(() => {
    loadCharacter(store).then(
      (saved) => {
        setCharacter(saved)
        setScreen(location.hash === '#check' ? 'check' : saved ? 'home' : 'creator')
      },
      () => setScreen('load-error'),
    )
  }, [])

  useEffect(() => {
    scrollTo(0, 0)
  }, [screen])

  const save = async (next: Character) => {
    await saveCharacter(store, next)
    // 저장 공간이 부족할 때 지워지지 않도록 부탁해 둔다. 거절돼도 게임은 그대로 된다.
    void navigator.storage?.persist?.().catch(() => {})
    setCharacter(next)
    setScreen('home')
  }

  const leaveCheck = () => {
    history.replaceState(null, '', location.pathname)
    setScreen(character ? 'home' : 'creator')
  }

  switch (screen) {
    case 'loading':
      return null
    case 'load-error':
      // 여기서 새로 만들게 하면 남아 있는 세이브를 덮어쓸 수 있다.
      return (
        <main className="screen">
          <section role="alert">
            <p>저장된 캐릭터를 읽지 못했어요. 앱을 완전히 종료하고 다시 열어 주세요.</p>
          </section>
        </main>
      )
    case 'check':
      return <CheckScreen onClose={leaveCheck} />
    case 'home':
      if (character) {
        return (
          <HomeScreen
            character={character}
            onEnter={() => setScreen('shop')}
            onEdit={() => setScreen('creator')}
            onCheck={() => setScreen('check')}
          />
        )
      }
      return null
    case 'shop':
      return character && <ShopScreen character={character} onLeave={() => setScreen('home')} />
    case 'creator':
      return <CharacterCreator initial={character} onSave={save} onCancel={() => setScreen('home')} />
  }
}

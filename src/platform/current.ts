import { WebSpeechRecognizer } from './speech.ts'
import { WebTts } from './tts.ts'

// iOS 앱을 만들 때는 여기서 Capacitor 구현으로 바꾼다.
export const tts = new WebTts()
export const recognizer = new WebSpeechRecognizer(tts)

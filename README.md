# 이자카야 단골 되기

이자카야 옆자리 손님과 일본어로 잡담하며 친해지는 픽셀아트 게임입니다. 아이폰 홈 화면에 추가해서 쓰는 PWA이고, 서버 없이 기기에만 저장합니다.

**현재 상태: 3-A단계.** 캐릭터를 만들고, 가게에서 하루토와 첫 번째 대화를 할 수 있습니다. 전체 계획은 [docs/PLAN.md](docs/PLAN.md)에 있습니다.

## 필요한 것

- Node.js **26 LTS** (Windows와 맥 모두 같은 버전, `.nvmrc`에 적혀 있음)
- Git

라이브러리 버전은 `package-lock.json`으로 고정합니다. 그래서 설치는 `npm install`이 아니라 `npm ci`로 합니다.

## 컴퓨터에서 실행

Windows와 맥에서 명령이 같습니다.

```bash
npm ci
```

```bash
npm run dev
```

터미널에 나온 `http://localhost:5173` 주소를 브라우저로 엽니다. 개발 모드에서는 오프라인 기능이 꺼져 있습니다. 오프라인까지 보려면 빌드한 결과를 실행합니다.

```bash
npm run build
```

```bash
npm run preview
```

| 명령 | 하는 일 |
|---|---|
| `npm test` | 자동 검사 |
| `npm run build` | 타입 검사 후 `dist/`에 빌드 |
| `npm run icons` | 등불 그림으로 앱 아이콘 다시 만들기 |

## 대화 추가하기

`data/scenes/`에 JSON 파일을 넣으면 코드를 고치지 않아도 장면이 추가됩니다. 표기 방법과 필드는 [docs/PLAN.md](docs/PLAN.md#대화-데이터)에 있고, `npm test`가 빠진 말투나 어긋난 정답을 찾아 줍니다.

## 배포

`main`에 push하면 GitHub Actions가 검사와 빌드를 거쳐 GitHub Pages에 올립니다. 검사가 실패하면 배포하지 않습니다.

처음 한 번은 저장소의 **Settings → Pages → Source**를 **GitHub Actions**로 바꿔야 합니다.

## 아이폰에서 점검하기

첫 화면의 **기기 점검**에서 TTS, 일본어 입력, 음성인식, 저장, 오프라인이 되는지 확인할 수 있습니다.

사파리와 홈 화면 앱은 결과가 다를 수 있어서 따로 확인합니다.

1. **사파리**에서 배포 주소를 열고 기기 점검에서 TTS와 음성인식을 확인한 뒤 **결과 복사**
2. 공유 버튼 → **홈 화면에 추가**
3. **홈 화면 아이콘**으로 열고 1~4번 항목 확인
4. “오프라인 준비 완료”가 보이면 앱을 완전히 종료
5. **비행기 모드**를 켜고(와이파이도 끄기) 앱을 다시 열어 TTS와 일본어 키보드 확인
6. **결과 복사**

## 라이선스

- 글꼴: [Galmuri](https://github.com/quiple/galmuri) (SIL Open Font License 1.1, [전문](public/fonts/Galmuri-OFL.md))
- 그림: 모두 이 저장소의 코드로 그린 오리지널

# 쇼츠 자동화 에이전트

대본 한 장(`대본.md`)을 쓰면 **목소리, 자막, 화면, 효과음, 배경음악이 들어간 세로 쇼츠(mp4)** 가 만들어진다.
촬영도 편집 프로그램도 쓰지 않는다. 모든 것이 내 컴퓨터에서 돌아가고, 돈이 들지 않는다.

```
대본.md ──▶ 음성 ──▶ 효과음·배경음악 ──▶ 화면 그리기 ──▶ video.mp4
          (Supertonic)   (수식으로 합성)     (크롬 + canvas)   (ffmpeg)
```

- 기본은 세로 9:16 (1080x1920). 대본 맨 위를 `- 화면: 가로`로 바꾸면 16:9 (1920x1080).
- Claude Code 같은 AI 에이전트와 함께 쓰면 주제 조사부터 대본, 화면까지 대화로 만들 수 있다. ([CLAUDE.md](CLAUDE.md))
- 처음부터 차근차근 따라 하려면 → **[docs/따라하기.md](docs/따라하기.md)**

## 가장 쉬운 시작: 링크와 주제만 말하기

Claude Code를 열고 아래 문장을 그대로 붙여 넣는다. `○○`만 내 주제로 바꾼다.

```
https://github.com/starlike2you/shorts-agent 를 받아서, 그 안의 CLAUDE.md 순서대로 "○○" 주제로 쇼츠 만들어줘.
```

그러면 Claude가 알아서 한다.

1. 저장소를 내 컴퓨터에 받는다.
2. 준비물(아래 표)이 있는지 확인하고, 없는 것을 알려 준다.
3. 주제 조사 → 대본 → 음성 → 화면 → 렌더 → 확인 순서로 진행한다. 단계마다 결과를 보여 주고 확인을 받는다.

준비물 설치는 내 컴퓨터에 프로그램을 까는 일이라, Claude가 먼저 물어보고 진행한다.

## 5분 시작

### 준비물 (한 번만)

| 무엇 | 확인하는 명령 | 없으면 |
|---|---|---|
| Node.js 18 이상 | `node -v` | https://nodejs.org |
| Python 3.9 이상 | `python3 -V` | https://www.python.org |
| uv | `uv --version` | https://docs.astral.sh/uv |
| ffmpeg | `ffmpeg -version` | 맥: `brew install ffmpeg` |
| 크롬 브라우저 | | https://www.google.com/chrome |

### 예시 영상 만들기

이 폴더에서 차례로 실행한다.

```bash
npm install
```

```bash
python3 tools/make.py examples/two-minute-rule
```

1분쯤 뒤에 `examples/two-minute-rule/out/video.mp4` (약 35초)가 생긴다.
처음 실행할 때는 음성 모델(약 400MB)을 내려받느라 몇 분 더 걸린다.

### 내 영상 만들기

```bash
mkdir -p episodes && cp -r template episodes/my-first
```

`episodes/my-first/대본.md`를 고쳐 쓴 다음:

```bash
python3 tools/make.py episodes/my-first
```

화면을 정하지 않아도 문장이 큰 글자로 나오는 영상이 만들어진다.
캐릭터, 목록, 비교 같은 화면을 넣으려면 `visuals.js`를 고친다. → [docs/화면-종류.md](docs/화면-종류.md)

## 폴더 구조

```
CLAUDE.md            AI 에이전트가 따를 작업 순서와 규칙
tools/
  make.py            아래 네 가지를 한 번에 실행
  script.py          1. 대본.md → script.json (숫자를 한글로)
  tts.py             2. 음성과 시간표 (build/voice.wav, timeline.json)
  sfx.py, bgm.py     3. 효과음과 배경음악을 섞기 (build/voice_mix.wav)
  render.mjs         4. 화면을 그려 mp4 로 (out/video.mp4)
engine/              화면을 그리는 코드 (화면 종류, 캐릭터)
template/            새 에피소드의 뼈대
examples/            완성된 예시 에피소드
docs/                따라하기.md, 화면-종류.md
```

에피소드 폴더 하나에는 이것만 있으면 된다.

```
대본.md       읽을 말과 설정
visuals.js    장면별 화면 (없어도 됨)
art/          쓰고 싶은 그림이나 bgm.mp3 (없어도 됨)
build/        중간 파일 (자동으로 생김)
out/          완성 영상 (자동으로 생김)
```

## 쓰는 것과 저작권

- 음성: [Supertonic](https://github.com/supertone-inc/supertonic) (내 컴퓨터에서 돌아가는 음성 합성). 모델의 사용 조건은 Supertonic 쪽 문서를 확인한다.
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard) (인터넷에서 불러온다. 안 되면 컴퓨터의 기본 한글 글꼴로 그린다.)
- 효과음, 배경음악, 캐릭터: 이 저장소의 코드가 직접 만든다. 남의 파일을 쓰지 않는다.
- 이 저장소의 코드와 문서: [MIT 라이선스](LICENSE). 누구나 자유롭게 쓰고 고치고 나눌 수 있다.

맥에서 만들고 확인했다. 윈도우와 리눅스는 아직 확인하지 못했다.

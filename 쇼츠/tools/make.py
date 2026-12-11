"""대본.md 에서 완성 영상까지 한 번에 만든다.

사용: python3 tools/make.py <에피소드 폴더>
      python3 tools/make.py <에피소드 폴더> --화면만    (소리는 그대로 두고 화면만 다시 그린다)

순서: script.py(대본 정리) → tts.py(음성) → sfx.py(효과음·배경음악) → render.mjs(영상)
"""
import pathlib, shutil, subprocess, sys

if len(sys.argv) < 2:
    sys.exit(__doc__)
tools = pathlib.Path(__file__).resolve().parent
ep = sys.argv[1]
only_video = "--화면만" in sys.argv
for name, hint in (("ffmpeg", "ffmpeg"), ("node", "Node.js"), ("uv", "uv")):
    if not shutil.which(name):
        sys.exit(f"{hint} 가 설치되어 있지 않습니다. docs/따라하기.md 의 0단계를 보세요.")
if not (tools.parent / "node_modules" / "puppeteer-core").exists():
    sys.exit("먼저 이 폴더에서 npm install 을 실행하세요.")
steps = [
    ("1/4 대본 정리", [sys.executable, str(tools / "script.py"), ep]),
    ("2/4 음성 만들기", ["uv", "run", "--python", "3.11", "--with", "supertonic", "python", str(tools / "tts.py"), ep]),
    ("3/4 효과음·배경음악", [sys.executable, str(tools / "sfx.py"), ep]),
    ("4/4 영상 만들기", ["node", str(tools / "render.mjs"), ep, "video"]),
]
for title, cmd in steps[3:] if only_video else steps:
    print(f"\n[{title}]", flush=True)
    if subprocess.run(cmd).returncode:
        sys.exit(f"\n'{title}' 단계에서 멈췄습니다. 위 메시지를 확인하세요.")

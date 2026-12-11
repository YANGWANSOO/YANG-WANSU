"""3단계: 효과음과 배경음악을 만들어 목소리에 섞는다 → build/voice_mix.wav

사용: python3 tools/sfx.py <에피소드 폴더> [배경음악 크기]

- 대본에 [효과음: 쿵] 처럼 적은 곳에 소리가 난다. (쿵 / 띵 / 뿅 / 휙)
- 장면이 바뀔 때마다 짧은 두 음이 난다.
- 배경음악: <에피소드>/art/bgm.mp3 가 있으면 그것을, 없으면 수식으로 만든 음악(tools/bgm.py)을 깐다.
- 모든 소리는 수식으로 만든다. 남의 소리 파일을 쓰지 않으므로 저작권 걱정이 없다.
"""
import json, math, pathlib, struct, subprocess, sys, wave

if len(sys.argv) < 2:
    sys.exit(__doc__)
ep = pathlib.Path(sys.argv[1])
b = ep / "build"
tl = json.loads((b / "timeline.json").read_text(encoding="utf-8"))
SR = 44100
T = tl["total"]
N = int(T * SR)
buf = [0.0] * N
TWO = 2 * math.pi


def note(t0, f, vol=0.3, dec=0.11, dur=0.28, f_end=None):
    """t0초에 f헤르츠 소리. dec가 작을수록 빨리 사라진다. f_end를 주면 음이 미끄러진다."""
    ph = 0.0
    for i in range(int(dur * SR)):
        k = int(t0 * SR) + i
        if k >= N:
            break
        t = i / SR
        ff = f if f_end is None else f + (f_end - f) * t / dur
        ph += TWO * ff / SR
        env = math.exp(-t / dec) * min(1, t / 0.004)
        if k >= 0:
            buf[k] += vol * env * (math.sin(ph) + 0.35 * math.sin(2 * ph) + 0.12 * math.sin(4 * ph))


KINDS = {
    "thud": lambda t: (note(t, 150, 0.32, 0.09, 0.3), note(t, 75, 0.3, 0.12, 0.35)),        # 쿵: 큰 숫자, 강조
    "ding": lambda t: (note(t, 1319, 0.16, 0.25, 0.7), note(t + 0.01, 2637, 0.05, 0.2, 0.5)),  # 띵: 깨달음, 정답
    "pop": lambda t: note(t, 500, 0.3, 0.05, 0.12, f_end=1100),                              # 뿅: 무언가 나타날 때
    "whoosh": lambda t: note(t, 900, 0.12, 0.2, 0.3, f_end=180),                             # 휙: 넘어갈 때
}
count = 0
for j, sc in enumerate(tl["scenes"]):
    if j:                                      # 장면이 바뀔 때 짧은 두 음
        note(sc["start"], 660, 0.10, 0.06, 0.16)
        note(sc["start"] + 0.09, 880, 0.10, 0.08, 0.2)
    for c in sc["chunks"]:
        if c.get("sfx"):
            KINDS[c["sfx"]](c["t"] + 0.05)
            count += 1
with wave.open(str(b / "sfx.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32000)) for v in buf))

vol = float(sys.argv[2]) if len(sys.argv) > 2 else float(tl["meta"].get("bgm", 0.13))
mix = ["ffmpeg", "-y", "-v", "error", "-i", str(b / "voice.wav"), "-i", str(b / "sfx.wav")]
if vol > 0:
    user, loop = ep / "art" / "bgm.mp3", b / "bgm_loop.wav"
    if not user.exists() and not loop.exists():
        subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name("bgm.py")), str(ep)], check=True)
    src = user if user.exists() else loop
    mix += ["-stream_loop", "-1", "-i", str(src), "-filter_complex",
            f"[2:a]atrim=0:{T},volume={vol},afade=t=in:d=1,afade=t=out:st={max(0, T - 1.5)}:d=1.5[m];"
            "[0:a][1:a][m]amix=inputs=3:normalize=0:duration=first,alimiter=limit=0.89:level=0"]
    music = f"배경음악 {src.name} (크기 {vol})"
else:
    mix += ["-filter_complex", "[0:a][1:a]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89:level=0"]
    music = "배경음악 없음"
subprocess.run(mix + ["-ar", "44100", str(b / "voice_mix.wav")], check=True)
print(f"voice_mix.wav: 효과음 {count}개, 장면 전환음 {len(tl['scenes']) - 1}개, {music}")

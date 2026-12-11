"""배경음악을 수식으로 만든다(저작권 걱정 없음). 잔잔한 화음 4개가 24초마다 되풀이된다.

사용: python3 tools/bgm.py <에피소드 폴더>   → build/bgm_loop.wav
직접 고른 음악을 쓰려면 <에피소드>/art/bgm.mp3 로 넣는다. 그러면 sfx.py가 그 파일을 대신 쓴다.
(보통은 sfx.py가 알아서 부르므로 따로 실행할 필요가 없다.)
"""
import math, pathlib, struct, sys, wave

ep = pathlib.Path(sys.argv[1])
out = ep / "build" / "bgm_loop.wav"
out.parent.mkdir(exist_ok=True)
SR, BAR = 44100, 6.0
L = int(BAR * 4 * SR)
buf = [0.0] * L
TWO = 2 * math.pi


def hz(n):                                     # 미디 음 번호 → 주파수
    return 440.0 * 2 ** ((n - 69) / 12)


def pad(t0, f, dur, vol, att, rel):            # 길게 깔리는 음
    n0 = int(t0 * SR)
    for i in range(int(dur * SR)):
        t = i / SR
        env = min(1, t / att) * min(1, (dur - t) / rel)
        buf[(n0 + i) % L] += vol * env * (math.sin(TWO * f * t) + 0.15 * math.sin(TWO * 2 * f * t))


def pluck(t0, f):                              # 톡 하고 사라지는 음
    n0 = int(t0 * SR)
    for i in range(int(1.6 * SR)):
        t = i / SR
        buf[(n0 + i) % L] += 0.055 * math.exp(-t / 0.45) * min(1, t / 0.006) * (math.sin(TWO * f * t) + 0.2 * math.sin(TWO * 2 * f * t))


# 화음: Cmaj7 - Am7 - Fmaj7 - G6
for b, ch in enumerate([[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 64]]):
    t0 = b * BAR
    for k, n in enumerate(ch):                 # 앞뒤 마디와 겹치게 해서 끊기지 않는다
        pad(t0 - 0.8, hz(n), BAR + 1.6, 0.050 if k else 0.075, 1.6, 1.6)
    for j, n in enumerate([ch[1], ch[2], ch[3], ch[2], ch[1], ch[3], ch[2], ch[1]]):
        pluck(t0 + j * 0.75, hz(n + 12))       # 0.75초마다 한 음씩
pk = max(abs(v) for v in buf)
with wave.open(str(out), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<h", int(v / pk * 0.5 * 32000)) for v in buf))
print("bgm_loop.wav")

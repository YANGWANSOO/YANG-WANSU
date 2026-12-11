"""2단계: script.json → 음성(build/voice.wav)과 시간표(build/timeline.json)

사용: uv run --python 3.11 --with supertonic python tools/tts.py <에피소드 폴더> [목소리] [속도]

문장마다 따로 음성을 만들고 길이를 재서 이어 붙인다. 그래서 자막과 화면이 목소리와 정확히 맞는다.
처음 실행할 때 Supertonic 음성 모델을 내려받는다(한 번만).
"""
import json, pathlib, subprocess, sys

if len(sys.argv) < 2:
    sys.exit(__doc__)
ep = pathlib.Path(sys.argv[1]).resolve()
script = json.loads((ep / "script.json").read_text(encoding="utf-8"))
meta = script["meta"]
voice = sys.argv[2] if len(sys.argv) > 2 else meta.get("voice", "M1")
speed = float(sys.argv[3]) if len(sys.argv) > 3 else float(meta.get("speed", 1.1))
out = ep / "build"
out.mkdir(exist_ok=True)
GAP_CHUNK, GAP_SCENE, TAIL = 0.16, 0.24, 1.2   # 문장 사이, 장면 사이, 마지막 말 뒤 여운(초)


def run(*a):
    subprocess.run(["ffmpeg", "-y", "-v", "error", *map(str, a)], check=True, cwd=out)


def dur(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


from supertonic import TTS
tts = TTS(auto_download=True)
style = tts.get_voice_style(voice_name=voice)


def synth(text, path):
    wav, _ = tts.synthesize(text, voice_style=style, lang="ko", speed=speed, total_steps=12)
    tts.save_audio(wav, str(path))


# 앞뒤 무음만 잘라낸다. 끝은 말꼬리가 잘리지 않게 낮은 기준(-58dB)으로, 0.12초 여유를 남긴다.
TRIM = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,"
        "silenceremove=start_periods=1:start_threshold=-58dB:start_silence=0.12,areverse,"
        "afade=t=in:d=0.01,areverse,afade=t=in:d=0.04,areverse")
t, timeline, parts = 0.0, [], []
for si, sc in enumerate(script["scenes"]):
    start, chunks = t, []
    for ci, c in enumerate(sc["chunks"]):
        raw, wav = f"{si:02d}_{ci:02d}_raw.wav", f"{si:02d}_{ci:02d}.wav"
        gap = GAP_SCENE if ci == len(sc["chunks"]) - 1 else GAP_CHUNK
        if c.get("say"):
            synth(c["say"], out / raw)
            run("-i", raw, "-af", f"{TRIM},aresample=44100,apad=pad_dur={gap}", "-ac", "1", wav)
        else:                                  # 말없이 쉬는 줄
            run("-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", c.get("dur", 0.9), wav)
        chunks.append({**{k: v for k, v in c.items() if k != "say"}, "t": round(t, 3)})
        parts.append(wav)
        t += dur(out / wav)
    timeline.append({"title": sc["title"], "start": round(start, 3), "end": round(t, 3), "chunks": chunks})
    print(f"  {sc['title']}: {t - start:.1f}초")
total = t + TAIL
(out / "timeline.json").write_text(json.dumps({"total": round(total, 3), "meta": meta, "scenes": timeline}, ensure_ascii=False, indent=1), encoding="utf-8")
(out / "concat.txt").write_text("\n".join(f"file '{p}'" for p in parts), encoding="utf-8")
run("-f", "concat", "-safe", "0", "-i", "concat.txt", "-af", f"apad=pad_dur={TAIL},loudnorm=I=-15:TP=-1.5", "-ar", "44100", "voice.wav")
print(f"voice.wav, timeline.json: 전체 {total:.1f}초 (목소리 {voice}, 속도 {speed})")

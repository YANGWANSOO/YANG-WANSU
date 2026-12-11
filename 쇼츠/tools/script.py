"""1단계: 대본.md → script.json (음성과 화면이 함께 쓰는 자료)

사용: python3 tools/script.py <에피소드 폴더>

대본.md 쓰는 법
  # 영상 제목
  - 화면: 세로            (세로 1080x1920 / 가로 1920x1080)
  - 목소리: M1            (Supertonic 목소리 이름)
  - 속도: 1.1
  - 자막: 켬              (켬 / 끔)
  - 배경음악: 0.13        (크기. 0이면 없음)
  - 읽기: AI=에이아이, kg=킬로그램     (잘못 읽는 말을 소리 나는 대로 적어 준다)

  ### 장면 이름           (visuals.js 에서 이 이름으로 화면을 정한다)
  [화면 설명]             ([ ] 안은 읽지 않는다)
  [효과음: 쿵]            (다음 문장이 시작될 때 소리. 쿵 / 띵 / 뿅 / 휙)
  [쉼: 1]                 (1초 동안 말없이 쉰다)
  읽을 문장. **강조할 말**은 자막에서 색이 바뀐다.

숫자는 음성이 잘못 읽지 않도록 한글로 풀어 쓴다. (2분 → 이 분, 3개 → 세 개)
"""
import json, pathlib, re, sys

D = "영일이삼사오육칠팔구"
N1 = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"]
N10 = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"]
# 하나, 둘, 셋으로 세는 단위 (99까지). 그 밖의 단위는 일, 이, 삼으로 읽는다.
NATIVE = ("번째", "시간", "가지", "마리", "그릇", "걸음", "사람", "군데", "켤레", "송이", "조각", "모금", "숟가락", "스푼", "방울",
          "개", "명", "살", "잔", "번", "병", "권", "통", "곳", "배", "달", "벌", "장", "컵", "줄", "채", "입", "알", "시")
JOSA = ("부터", "까지", "보다", "처럼", "은", "는", "이", "가", "을", "를", "의", "에", "도", "로", "와", "과")
SFX = {"쿵": "thud", "띵": "ding", "뿅": "pop", "휙": "whoosh"}


def sino(n):
    if n == 0:
        return "영"
    out = ""
    for unit, name in ((10 ** 12, "조"), (10 ** 8, "억"), (10 ** 4, "만"), (1, "")):
        q, n = divmod(n, unit)
        if not q:
            continue
        s = ""
        for u2, nm in ((1000, "천"), (100, "백"), (10, "십"), (1, "")):
            d, q = divmod(q, u2)
            if d:
                s += ("" if d == 1 and u2 > 1 else D[d]) + nm
        if name == "만" and s == "일":
            s = ""
        out += s + name
    return out


def native(n):
    return "스무" if n == 20 else N10[n // 10] + N1[n % 10]


def read_number(m):
    num, frac, ws, unit = m.group(1).replace(",", ""), m.group(2), m.group(3), m.group(4) or ""
    n = int(num)
    if frac:                                   # 1.5 → 일 점 오
        word = sino(n) + " 점 " + "".join(D[int(c)] for c in frac[1:])
    elif unit.startswith("번째") and n == 1:
        word = "첫"
    elif unit.startswith("월") and n in (6, 10):
        word = {6: "유", 10: "시"}[n]
    elif 0 < n < 100 and unit.startswith(NATIVE) and not (unit.startswith("시") and not unit.startswith("시간") and n > 12):
        word = native(n)
    else:
        word = sino(n)
    if unit == "%":
        unit = "퍼센트"
    if not unit:
        return word + ws
    if unit[0] in "만억조천백" or (unit.startswith(JOSA) and not unit.startswith(NATIVE)):
        return word + unit                     # 358만 → 삼백오십팔만, 2는 → 이는
    return word + " " + unit


def to_speech(text, reading):
    s = text.replace("…", "").replace('"', "").replace("**", "").replace("“", "").replace("”", "")
    for a, b in reading:
        s = s.replace(a, b)
    s = re.sub(r"(\d{1,2}):(\d{2})", lambda m: f"{native(int(m.group(1)))} 시 {sino(int(m.group(2)))} 분", s)   # 5:30
    s = re.sub(r"(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\s*)(%|[가-힣]+)?", read_number, s)
    return re.sub(r"\s+", " ", s).strip()


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    ep = pathlib.Path(sys.argv[1])
    src = ep / "대본.md"
    if not src.exists():
        sys.exit(f"대본이 없습니다: {src}")
    meta = {"title": "", "format": "vertical", "voice": "M1", "speed": 1.1, "subs": True, "bgm": 0.13}
    reading, scenes, cur, sfx = [], [], None, None
    for raw in src.read_text(encoding="utf-8").split("\n"):
        line = raw.strip()
        if not line or line.startswith("<!--"):
            continue
        if cur is None:                        # 맨 위 설정 부분
            if line.startswith("# "):
                meta["title"] = line[2:].strip()
            m = re.match(r"-\s*([^:：]+)[:：]\s*(.+)", line)
            if m:
                k, v = m.group(1).strip(), m.group(2).strip()
                if k == "화면":
                    meta["format"] = "horizontal" if "가로" in v else "vertical"
                elif k == "목소리":
                    meta["voice"] = v
                elif k == "속도":
                    meta["speed"] = float(v)
                elif k == "자막":
                    meta["subs"] = "끔" not in v
                elif k == "배경음악":
                    meta["bgm"] = float(v)
                elif k == "읽기":
                    reading += [tuple(p.strip() for p in pair.split("=", 1)) for pair in v.split(",") if "=" in pair]
        if re.match(r"#{2,3} ", line):
            cur = {"title": line.lstrip("#").strip(), "chunks": []}
            scenes.append(cur)
            continue
        if cur is None:
            continue
        for tag in re.findall(r"\[([^\]]*)\]", line):
            m = re.match(r"(효과음|쉼)\s*[:：]\s*(.+)", tag)
            if m and m.group(1) == "효과음":
                if m.group(2).strip() not in SFX:
                    sys.exit(f"모르는 효과음: {tag}  (쓸 수 있는 것: {' '.join(SFX)})")
                sfx = SFX[m.group(2).strip()]
            elif m:
                cur["chunks"].append({"dur": float(m.group(2)), "show": ""})
        text = re.sub(r"\[[^\]]*\]", "", line).strip()
        for sent in re.split(r"(?<=[.?!])\s+", text):
            sent = sent.strip()
            if not sent:
                continue
            say = to_speech(sent, sorted(reading, key=lambda p: -len(p[0])))
            if re.search(r"\d", say):
                sys.exit(f"숫자를 한글로 바꾸지 못했습니다: {say}\n→ 대본 맨 위 '- 읽기:' 에 읽는 법을 적어 주세요.")
            if re.search(r"[A-Za-z]", say):
                print(f"  주의: 영어 글자가 남아 있습니다 (잘못 읽을 수 있음): {say}")
            hl = re.search(r"\*\*(.+?)\*\*", sent)
            chunk = {"say": say, "show": sent.replace("**", "").replace('"', "").rstrip("."), "hl": hl.group(1) if hl else ""}
            if sfx:
                chunk["sfx"], sfx = sfx, None
            cur["chunks"].append(chunk)
    if not scenes:
        sys.exit("장면이 없습니다. '### 장면 이름' 줄을 넣어 주세요.")
    names = [s["title"] for s in scenes]
    if len(set(names)) != len(names):
        sys.exit("장면 이름이 겹칩니다. 서로 다르게 지어 주세요.")
    meta["width"], meta["height"] = (1920, 1080) if meta["format"] == "horizontal" else (1080, 1920)
    (ep / "script.json").write_text(json.dumps({"meta": meta, "scenes": scenes}, ensure_ascii=False, indent=1), encoding="utf-8")
    n = sum(len(s["chunks"]) for s in scenes)
    letters = sum(len(c.get("say", "").replace(" ", "")) for s in scenes for c in s["chunks"])
    print(f"script.json: 장면 {len(scenes)}개, 문장 {n}개, 예상 길이 약 {round(letters / 6.3 / meta['speed'] + n * 0.2)}초 ({meta['format']})")
    for s in scenes:
        for c in s["chunks"]:
            if c.get("say") and c["say"] != c["show"].replace('"', ""):
                if re.search(r"\d", c["show"]):
                    print(f"  읽기 확인: {c['show']}  →  {c['say']}")


if __name__ == "__main__":
    main()

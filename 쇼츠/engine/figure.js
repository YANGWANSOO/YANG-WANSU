// 캐릭터를 코드로 그린다. 그림 파일이 없어도 표정과 자세를 바꿀 수 있다.
// FIG.draw(컨텍스트, 표정, 시간, 옷 색) : 발이 (0,0)에 오고 키는 약 400.
// 표정: idle(기본) happy(만세) hi(손 흔들기) sad(시무룩) think(고민) shock(깜짝) point(가리키기)
window.FIG = (() => {
  const INK = '#0a0f1c';
  let x;
  // 팔다리: 검은 테두리 선 위에 흰 선을 겹쳐 그린다
  const limb = (pts, lw = 26) => { for (const [col, w] of [[INK, lw + 14], ['#fff', lw]]) { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); } };
  const MOODS = {
    //        왼팔(팔꿈치, 손)              오른팔(팔꿈치, 손)             눈       입
    idle:  { l: [[-105, -130], [-100, -70]], r: [[105, -130], [100, -70]], eyes: 'dot', mouth: 'smile' },
    happy: { l: [[-125, -225], [-155, -300]], r: [[125, -225], [155, -300]], eyes: 'joy', mouth: 'open' },
    hi:    { l: [[-105, -130], [-100, -70]], r: [[130, -210], [150, -295]], eyes: 'dot', mouth: 'open', wave: 1 },
    sad:   { l: [[-90, -120], [-80, -55]], r: [[90, -120], [80, -55]], eyes: 'down', mouth: 'frown', droop: 1 },
    think: { l: [[-105, -130], [-60, -110]], r: [[120, -150], [48, -212]], eyes: 'up', mouth: 'flat', sign: '?' },
    shock: { l: [[-140, -215], [-175, -255]], r: [[140, -215], [175, -255]], eyes: 'wide', mouth: 'o', sign: '!' },
    point: { l: [[-110, -125], [-70, -95]], r: [[125, -235], [165, -320]], eyes: 'dot', mouth: 'smile' },
  };
  function draw(ctx, mood, t = 0, color = '#ffd43b') {
    x = ctx; const m = MOODS[mood] || MOODS.idle, bob = Math.sin(t * 2.2) * 4, hy = -305 + bob + (m.droop ? 14 : 0), R = 92;
    x.save();
    // 그림자
    x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(0, 6, 120, 16, 0, 0, 7); x.fill();
    // 다리와 신발
    for (const sg of [-1, 1]) { limb([[sg * 34, -70], [sg * 40, -14]]); x.fillStyle = INK; x.beginPath(); x.roundRect(sg * 40 - 30 + sg * 8, -22, 60, 26, 12); x.fill(); }
    // 왼팔(몸 뒤)
    limb([[-62, -190 + bob], ...m.l]);
    // 몸통
    x.fillStyle = color; x.strokeStyle = INK; x.lineWidth = 12; x.beginPath(); x.roundRect(-78, -218 + bob, 156, 165, 44); x.fill(); x.stroke();
    // 오른팔(손을 흔들 때는 손끝이 움직인다)
    const r = m.r.map(p => [...p]); if (m.wave) r[1][0] += Math.sin(t * 9) * 22;
    limb([[62, -190 + bob], ...r]);
    // 머리
    x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 12; x.beginPath(); x.arc(0, hy, R, 0, 7); x.fill(); x.stroke();
    // 머리카락 한 가닥
    x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(-6, hy - R); x.quadraticCurveTo(10, hy - R - 46, 44, hy - R - 34); x.stroke();
    // 볼
    x.fillStyle = 'rgba(255,150,150,.7)'; for (const sg of [-1, 1]) { x.beginPath(); x.ellipse(sg * 54, hy + 28, 15, 10, 0, 0, 7); x.fill(); }
    // 눈 (가끔 깜빡인다)
    const blink = (t % 3.4) > 3.25, e = blink && m.eyes !== 'joy' ? 'line' : m.eyes; x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 9;
    for (const sg of [-1, 1]) { const ex = sg * 32, ey = hy + 4; x.beginPath();
      if (e === 'dot') { x.ellipse(ex, ey, 8, 11, 0, 0, 7); x.fill(); }
      else if (e === 'joy') { x.arc(ex, ey + 6, 13, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
      else if (e === 'down') { x.arc(ex, ey - 2, 12, Math.PI * 0.15, Math.PI * 0.85); x.stroke(); }
      else if (e === 'up') { x.ellipse(ex + 5, ey - 9, 8, 10, 0, 0, 7); x.fill(); }
      else if (e === 'wide') { x.arc(ex, ey, 16, 0, 7); x.fillStyle = '#fff'; x.fill(); x.stroke(); x.fillStyle = INK; x.beginPath(); x.arc(ex, ey, 6, 0, 7); x.fill(); }
      else { x.moveTo(ex - 12, ey); x.lineTo(ex + 12, ey); x.stroke(); } }
    // 입
    const my = hy + 42; x.beginPath(); x.lineWidth = 9;
    if (m.mouth === 'smile') { x.moveTo(-22, my - 5); x.quadraticCurveTo(0, my + 16, 22, my - 5); x.stroke(); }
    else if (m.mouth === 'open') { x.moveTo(-24, my - 8); x.quadraticCurveTo(0, my + 34, 24, my - 8); x.closePath(); x.fillStyle = '#ff6b6b'; x.fill(); x.stroke(); }
    else if (m.mouth === 'frown') { x.moveTo(-20, my + 10); x.quadraticCurveTo(0, my - 10, 20, my + 10); x.stroke(); }
    else if (m.mouth === 'o') { x.ellipse(0, my + 4, 12, 16, 0, 0, 7); x.fillStyle = INK; x.fill(); }
    else { x.moveTo(-16, my + 2); x.lineTo(16, my + 2); x.stroke(); }
    // 머리 옆에 뜨는 ? !
    if (m.sign) { const k = 1 + Math.sin(t * 5) * 0.06; x.save(); x.translate(128, hy - 92); x.rotate(0.2); x.scale(k, k); x.font = '900 110px Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 18; x.strokeStyle = INK; x.strokeText(m.sign, 0, 0); x.fillStyle = color; x.fillText(m.sign, 0, 0); x.restore(); }
    x.restore();
  }
  return { draw, has: n => n in MOODS, moods: Object.keys(MOODS) };
})();

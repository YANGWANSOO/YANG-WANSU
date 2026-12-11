// 화면 엔진. window.init(시간표) 뒤 window.renderAt(초)로 그 순간의 화면 한 장을 그린다.
// 세로(1080x1920)와 가로(1920x1080)를 모두 그린다. 짧은 변을 1080으로 보고 좌표를 잡는다.
// 장면별 화면은 에피소드의 visuals.js(window.VIS)에서 정한다. 정하지 않은 장면은 문장을 크게 보여 준다.
(() => {
  const c = document.getElementById('c'), x = c.getContext('2d');
  let TL, VIS = {}, IM = {}, META = {}, VW, VH, K, VERT;
  // 색과 글꼴. visuals.js 에서 window.THEME = { accent: '#ff922b' } 처럼 바꿀 수 있다.
  const TH = { bg: '#111a2e', bg2: '#22335c', ink: '#0a0f1c', text: '#ffffff', soft: '#c5cee0', accent: '#ffd43b', good: '#51cf66', bad: '#ff6b6b', font: 'Pretendard' };
  const font = () => `${TH.font}, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif`;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const eo = t => 1 - Math.pow(1 - clamp(t), 3);                                   // 부드럽게 멈춤
  const back = t => { t = clamp(t); const s = 1.70158; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };  // 살짝 튕김
  const pop = (u, t0, d = 0.28) => u < t0 ? 0 : back((u - t0) / d);                // t0초에 튀어나옴
  const fade = (u, t0, d = 0.3) => eo((u - t0) / d);                               // t0초에 서서히 나타남

  window.init = async (tl, opt = {}) => {
    TL = tl; META = tl.meta || {}; VIS = window.VIS || {}; Object.assign(TH, window.THEME || {});
    c.width = opt.width || META.width || 1080; c.height = opt.height || META.height || 1920;
    VERT = c.height >= c.width; K = Math.min(c.width, c.height) / 1080; VW = c.width / K; VH = c.height / K;
    await Promise.race([Promise.all(['900 100px', '800 60px', '700 40px'].map(f => document.fonts.load(`${f} ${TH.font}`, '가8'))), new Promise(r => setTimeout(r, 5000))]).catch(() => {});
    const names = new Set(), missing = []; for (const k in VIS) for (const v of VIS[k]) if (v.img) names.add(v.img);
    await Promise.all([...names].map(n => new Promise(r => { const i = new Image(); i.onload = () => { IM[n] = i; r(); }; i.onerror = () => { missing.push(n); r(); }; i.src = (opt.art || 'art/') + n; })));
    return { missing, unknown: Object.keys(VIS).filter(k => !TL.scenes.some(s => s.title === k)) };
  };

  // ───────── 그리기 도구 ─────────
  function T(s, px, py, size, o = {}) {       // 글자 한 줄. sc=크기 배율, a=투명도, sw=테두리 굵기
    const { fill = TH.text, stroke = TH.ink, sw = size * 0.16, align = 'center', w = 900, rot = 0, sc = 1, a = 1 } = o;
    if (sc <= 0 || a <= 0 || !s) return;
    x.save(); x.globalAlpha *= clamp(a); x.translate(px, py); x.rotate(rot); x.scale(sc, sc);
    x.font = `${w} ${size}px ${font()}`; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (sw) { x.lineWidth = sw; x.strokeStyle = stroke; x.strokeText(s, 0, 0); }
    x.fillStyle = fill; x.fillText(s, 0, 0); x.restore();
  }
  const tw = (s, size, w = 900) => { x.font = `${w} ${size}px ${font()}`; return x.measureText(s).width; };
  const fit = (s, size, max, w = 900) => Math.min(size, size * max / Math.max(1, tw(s, size, w)));   // 너비에 맞게 글자 크기를 줄인다
  function wrap(s, size, max, w = 900) {      // 너비에 맞게 줄을 나눈다 (띄어쓰기 기준)
    const out = []; let cur = '';
    for (const word of String(s).split(' ')) { const tryLine = cur ? cur + ' ' + word : word; if (cur && tw(tryLine, size, w) > max) { out.push(cur); cur = word; } else cur = tryLine; }
    if (cur) out.push(cur); return out;
  }
  function rr(px, py, w, h, r, fill, stroke, lw = 6) { x.beginPath(); x.roundRect(px, py, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } }
  function bg() {
    const g = x.createRadialGradient(VW / 2, VH * 0.42, 100, VW / 2, VH * 0.42, Math.max(VW, VH) * 0.75);
    g.addColorStop(0, TH.bg2); g.addColorStop(1, TH.bg); x.fillStyle = g; x.fillRect(0, 0, VW, VH);
  }
  const col = (k, d) => ({ accent: TH.accent, good: TH.good, bad: TH.bad, soft: TH.soft, white: TH.text })[k] || k || d;   // 'accent' 같은 이름이나 '#ff0000' 둘 다 받는다
  // 강조할 말(hl)만 색을 바꿔 한 줄을 그린다
  function line(s, cx, y, size, hl, o = {}) {
    T(s, cx, y, size, o); const i = hl ? s.indexOf(hl) : -1; if (i < 0) return;
    const w = o.w || 900, x0 = cx - tw(s, size, w) / 2 + tw(s.slice(0, i), size, w);
    T(hl, x0, y, size, { ...o, align: 'left', fill: TH.accent });
  }

  // ───────── 화면 종류 ─────────
  // 모두 (u, d, v, at, R) 을 받는다. u=이 화면이 시작되고 지난 초, d=이 화면의 길이, v=visuals.js 에 적은 내용,
  // at(문장 번호)=그 문장이 시작되는 때(u 기준), R=내용이 들어갈 자리 { cx, cy, w, h }
  const V = {
    // text: 큰 글자 몇 줄.  { type:'text', text:[['첫 줄'], ['둘째 줄','accent']], small:'작은 설명' }
    text(u, d, v, at, R) {
      const rows = v.text.map(r => Array.isArray(r) ? r : [r]), n = rows.length, size = v.size || (n > 2 ? 130 : 160), gap = size * 1.22, y0 = R.cy - (n - 1) * gap / 2 - (v.small ? 40 : 0);
      rows.forEach(([s, cl, when], i) => T(s, R.cx, y0 + i * gap, fit(s, size, R.w), { fill: col(cl), sc: pop(u, when != null ? at(when) : 0.1 + i * 0.4) }));
      if (v.small) T(v.small, R.cx, y0 + n * gap - 20, fit(v.small, 52, R.w, 700), { w: 700, sw: 10, fill: TH.soft, a: fade(u, 0.3 + n * 0.4) });
    },
    // card: 번호와 제목.  { type:'card', n:'1', title:'제목' }
    card(u, d, v, at, R) {
      const s = pop(u, 0.05, 0.35), ls = wrap(v.title, 110, R.w), size = Math.min(110, ...ls.map(l => fit(l, 110, R.w)));
      x.save(); x.translate(R.cx, R.cy - 190); x.scale(s, s); x.fillStyle = TH.accent; x.strokeStyle = TH.ink; x.lineWidth = 14; x.beginPath(); x.arc(0, 0, 130, 0, 7); x.fill(); x.stroke(); x.restore();
      T(v.n, R.cx, R.cy - 182, 170, { fill: TH.ink, sw: 0, sc: s });
      ls.forEach((l, i) => T(l, R.cx, R.cy + 70 + i * size * 1.25, size, { sc: pop(u, 0.3 + i * 0.12) }));
      const k = eo((u - 0.5) / 0.5), yy = R.cy + 70 + ls.length * size * 1.25; x.fillStyle = TH.accent; x.fillRect(R.cx - 240 * k, yy, 480 * k, 10);
    },
    // big: 큰 말 하나.  { type:'big', top:'윗글', main:'2분', note:'아랫글', color:'accent', mainAt:1 }
    big(u, d, v, at, R) {
      const t0 = v.mainAt != null ? at(v.mainAt) : 0.15, size = fit(v.main, v.size || 300, R.w);
      T(v.top, R.cx, R.cy - size * 0.5 - 90, fit(v.top || '', 60, R.w, 700), { w: 700, sw: 0, fill: TH.soft, a: fade(u, 0) });
      T(v.main, R.cx, R.cy, size, { fill: col(v.color), sc: pop(u, t0, 0.3) });
      T(v.note, R.cx, R.cy + size * 0.5 + 100, fit(v.note || '', 64, R.w, 700), { w: 700, sw: 0, fill: col(v.noteColor, TH.soft), a: fade(u, v.noteAt != null ? at(v.noteAt) : t0 + 0.6) });
    },
    // list: 문장에 맞춰 하나씩 나오는 목록.  { type:'list', title:'제목', items:[[문장 번호, '내용', 'x'(선택)], ...], numbered:true }
    list(u, d, v, at, R) {
      const n = v.items.length, gap = Math.min(150, (R.h - 160) / n), fs = Math.min(72, gap * 0.52), left = R.cx - R.w / 2, y0 = R.cy - (n - 1) * gap / 2 + 70;
      T(v.title, left, y0 - gap - 20, fit(v.title || '', 88, R.w), { align: 'left', fill: TH.accent, a: fade(u, 0) });
      v.items.forEach(([ci, s, mark], i) => {
        const t0 = at(ci), a = fade(u, t0, 0.25); if (a <= 0) return; const y = y0 + i * gap, sz = fit(s, fs, R.w - 110, 800), k = pop(u, t0, 0.25), r = fs * 0.58;
        x.save(); x.globalAlpha = a; x.translate((1 - a) * 60, 0);
        x.save(); x.translate(left + r, y); x.scale(k, k); x.fillStyle = mark === 'x' ? TH.bad : TH.good; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
        if (v.numbered) T(String(i + 1), 0, 3, r * 1.2, { fill: TH.ink, sw: 0 });
        else { x.strokeStyle = TH.ink; x.lineWidth = r * 0.24; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); const q = r * 0.4;
          if (mark === 'x') { x.moveTo(-q, -q); x.lineTo(q, q); x.moveTo(q, -q); x.lineTo(-q, q); } else { x.moveTo(-q * 1.1, 0); x.lineTo(-q * 0.3, q * 0.9); x.lineTo(q * 1.2, -q * 0.8); } x.stroke(); }
        x.restore();
        T(s, left + r * 2 + 30, y, sz, { align: 'left', w: 800, sw: 0, fill: mark === 'x' ? TH.soft : TH.text });
        x.restore();
      });
    },
    // vs: 둘을 견준다.  { type:'vs', top:'윗글', a:['이름','값','bad',문장 번호], b:['이름','값','good',문장 번호], note:'아랫글', noteAt:3 }
    vs(u, d, v, at, R) {
      const bw = VERT ? R.w : (R.w - 60) / 2, bh = VERT ? 300 : 380, off = VERT ? 185 : bw / 2 + 30;
      T(v.top, R.cx, R.cy - (VERT ? 440 : 290), fit(v.top || '', 60, R.w, 700), { w: 700, sw: 0, fill: TH.soft, a: fade(u, 0) });
      [[v.a, -1], [v.b, 1]].forEach(([q, sg]) => {
        const [lab, val, cl, ci] = q, t0 = Math.max(0.15, ci != null ? at(ci) : 0.15), cx = VERT ? R.cx : R.cx + sg * off, cy = VERT ? R.cy + sg * off : R.cy, a = fade(u, sg < 0 ? 0.05 : 0.2);
        x.save(); x.globalAlpha = a; rr(cx - bw / 2, cy - bh / 2, bw, bh, 40, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.28)', 5); x.restore();
        T(lab, cx, cy - bh * 0.27, fit(lab, 54, bw - 80, 700), { w: 700, sw: 0, fill: TH.soft, a });
        T(val, cx, cy + bh * 0.12, fit(val, 150, bw - 80), { fill: col(cl), sc: pop(u, t0) });
      });
      T(v.note, R.cx, R.cy + (VERT ? 440 : 290), fit(v.note || '', 60, R.w, 700), { w: 700, sw: 0, a: fade(u, v.noteAt != null ? at(v.noteAt) : 1) });
    },
    // bars: 막대 그래프.  { type:'bars', title:'제목', unit:'분', items:[['이름', 값, 'accent'(선택)], ...] }
    bars(u, d, v, at, R) {
      const n = v.items.length, gap = Math.min(170, (R.h - 140) / n), left = R.cx - R.w / 2, max = Math.max(...v.items.map(i => i[1])), y0 = R.cy - (n - 1) * gap / 2 + 60, bh = gap * 0.36;
      T(v.title, R.cx, y0 - gap - 10, fit(v.title || '', 68, R.w, 800), { w: 800, sw: 0, a: fade(u, 0) });
      v.items.forEach(([lab, val, cl], i) => {
        const k = eo((u - 0.3 - i * 0.2) / 0.6), y = y0 + i * gap, val_s = val.toLocaleString('en-US') + (v.unit || ''), bw = (R.w - tw(val_s, 64) - 30) * val / max * k;
        T(lab, left, y - bh / 2 - 34, fit(lab, 46, R.w, 700), { align: 'left', w: 700, sw: 0, fill: TH.soft, a: fade(u, 0.2 + i * 0.2) });
        rr(left, y - bh / 2 + 10, Math.max(bw, 12), bh, bh / 2, col(cl, TH.soft), TH.ink, 6);
        T(val_s, left + Math.max(bw, 12) + 24, y + 12, 64, { align: 'left', fill: col(cl, TH.text), sw: 0, a: k });
      });
    },
    // count: 숫자가 올라간다.  { type:'count', top:'윗글', to:1000, unit:'명', note:'아랫글', at:1 }
    count(u, d, v, at, R) {
      const t0 = v.at != null ? at(v.at) : 0.2, k = eo((u - t0) / 1.6), s = Math.round(v.to * k).toLocaleString('en-US') + (v.unit || ''), size = fit((v.to).toLocaleString('en-US') + (v.unit || ''), 260, R.w);
      T(v.top, R.cx, R.cy - size * 0.5 - 90, fit(v.top || '', 60, R.w, 700), { w: 700, sw: 0, fill: TH.soft, a: fade(u, 0) });
      T(s, R.cx, R.cy, size, { fill: col(v.color, TH.accent), sc: pop(u, Math.min(t0, 0.15), 0.3) });
      T(v.note, R.cx, R.cy + size * 0.5 + 100, fit(v.note || '', 64, R.w, 700), { w: 700, sw: 0, fill: TH.soft, a: fade(u, t0 + 1.2) });
    },
    // image: art 폴더의 그림을 화면 가득.  { type:'image', img:'사진.png', text:[['글자']] }
    image(u, d, v, at, R) {
      const i = IM[v.img]; if (i) { const p = u / Math.max(d, 0.1), s = Math.max(VW / i.width, VH / i.height) * (1.03 + 0.05 * p), w = i.width * s, h = i.height * s; x.drawImage(i, (VW - w) / 2, (VH - h) / 2, w, h); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, VW, VH); }
      if (v.text) V.text(u, d, v, at, R);
    },
    // say: 화면을 정하지 않은 곳. 지금 읽는 문장을 크게 보여 준다.
    say(u, d, v, at, R, ctx) {
      T(ctx.scene.title, R.cx, R.cy - R.h / 2 + 30, 50, { w: 700, sw: 0, fill: TH.soft });
      const s = ctx.chunk && ctx.chunk.show; if (!s) return;
      const size = 104, ls = wrap(s, size, R.w), a = fade(ctx.cu, 0, 0.2);
      ls.forEach((l, i) => line(l, R.cx, R.cy + (i - (ls.length - 1) / 2) * size * 1.3, size, ctx.chunk.hl, { a, sw: 0 }));
    },
  };

  // 아래 자막: 지금 읽는 문장
  function subtitle(ch) {
    if (!ch || !ch.show) return;
    const size = 56, ls = wrap(ch.show, size, VERT ? VW - 150 : 1500, 800), y0 = VERT ? 1640 : 985 - (ls.length - 1) * size * 0.65;
    ls.forEach((l, i) => line(l, VW / 2, y0 + i * size * 1.3, size, ch.hl, { w: 800, sw: 14 }));
  }

  window.renderAt = t => {
    x.setTransform(K, 0, 0, K, 0, 0); t = clamp(t, 0, TL.total);
    const sc = TL.scenes.filter(s => s.start <= t).pop() || TL.scenes[0], ch = sc.chunks, list = (VIS[sc.title] || []).slice().sort((a, b) => a.from - b.from);
    // 문장 번호 → 시각. 소수는 문장 중간(1.5 = 둘째 문장의 절반)
    const when = f => { const i = Math.floor(f), a = i < ch.length ? ch[i].t : sc.end, e = i + 1 < ch.length ? ch[i + 1].t : sc.end; return a + (e - a) * (f - i); };
    let idx = -1; list.forEach((v, i) => { if (when(v.from) <= t + 1e-6) idx = i; });
    const v = idx >= 0 ? list[idx] : { type: 'say' }, start = idx >= 0 ? when(v.from) : sc.start, end = idx + 1 < list.length ? when(list[idx + 1].from) : sc.end;
    const chunk = ch.filter(q => q.t <= t + 1e-6).pop(), u = t - start, fig = v.fig && window.FIG.has(v.fig) ? v.fig : null;
    const R = VERT ? { cx: VW / 2, cy: fig ? 620 : 800, w: VW - 140, h: fig ? 800 : 1150 } : { cx: fig ? 720 : VW / 2, cy: 450, w: fig ? 1180 : 1640, h: 660 };
    bg();
    (V[v.type] || V.say)(u, end - start, v, f => when(f) - start, R, { scene: sc, chunk, cu: chunk ? t - chunk.t : 0 });
    if (fig) {   // 캐릭터: 표정이 바뀔 때만 살짝 튀어나온다
      const prev = idx > 0 ? list[idx - 1].fig : null, s = (VERT ? 1.1 : 1.2) * (prev === fig ? 1 : 0.85 + 0.15 * pop(u, 0, 0.3));
      x.save(); x.translate(VERT ? VW / 2 : 1560, VERT ? 1500 : 900); x.scale(s, s); window.FIG.draw(x, fig, t, TH.accent); x.restore();
    }
    if (META.subs !== false && v.type !== 'say' && V[v.type] && v.subs !== false) subtitle(chunk);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, VW, 10); x.fillStyle = TH.accent; x.fillRect(0, 0, VW * t / TL.total, 10);   // 진행 막대
  };
})();

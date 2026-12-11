// 장면별 화면 표. 이 파일이 없거나 비어 있어도 영상은 만들어진다(문장이 크게 나온다).
// '장면 이름'은 대본.md 의 ### 제목과 똑같이 적는다.
// from = 그 화면이 시작되는 문장 번호. 장면 안에서 0부터 센다. 소수는 문장 중간(1.5 = 둘째 문장의 절반).
// fig = 캐릭터 표정: idle happy hi sad think shock point (빼면 캐릭터 없음)
// 화면 종류(type)와 쓰는 법은 docs/화면-종류.md 를 본다.
window.VIS = {
  '훅': [
    { from: 0, type: 'text', fig: 'think', text: [['첫 줄'], ['둘째 줄', 'accent']] },
    { from: 1, type: 'big', main: '강조할 말', color: 'accent' },
  ],
  // '본론' 은 적지 않았으므로 문장이 그대로 크게 나온다.
  '마무리': [
    { from: 0, type: 'text', fig: 'hi', text: [['해 볼 행동', 'accent'], ['1개']] },
  ],
};
// 색을 바꾸고 싶으면: window.THEME = { accent: '#ff922b', bg: '#1a1a1a', bg2: '#333333' };

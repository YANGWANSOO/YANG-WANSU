// 예시 에피소드의 화면 표. '장면 이름'은 대본.md 의 ### 제목과 같다.
// from = 그 화면이 시작되는 문장 번호(장면 안에서 0부터). 소수는 문장 중간.
window.VIS = {
  '훅': [
    { from: 0, type: 'text', fig: 'think', text: [['할 일을'], ['자꾸 미룬다면?', 'accent']] },
    { from: 1, type: 'text', fig: 'sad', text: [['어려운 건'], ['일이 아니라 시작', 'accent']] },
    { from: 2, type: 'big', fig: 'point', top: '딱 이만큼만', main: '2분', color: 'accent' },
  ],
  '규칙': [
    { from: 0, type: 'card', n: '1', title: '2분 안에 끝나면 지금 바로' },
    { from: 2, type: 'list', fig: 'happy', title: '이런 일은 지금', items: [[2, '그릇 1개 씻기'], [3, '답장 1통 보내기'], [4, '이불 개기']] },
    { from: 5, type: 'vs', top: '어느 쪽이 더 힘들까?', a: ['미루기', '계속 생각남', 'bad', 5], b: ['지금 하기', '2분이면 끝', 'good', 5.5] },
  ],
  '큰 일': [
    { from: 0, type: 'card', n: '2', title: '큰 일은 처음 2분만' },
    { from: 2, type: 'vs', fig: 'idle', top: '책 읽기를 시작할 때', a: ['이렇게 말고', '30쪽 읽기', 'soft', 2], b: ['이렇게', '1쪽만 펴기', 'accent', 2.5] },
    { from: 3, type: 'text', fig: 'happy', text: [['시작하면'], ['이어서 하기 쉽다', 'accent']] },
  ],
  '막힐 때': [
    { from: 0, type: 'count', fig: 'shock', top: '타이머를 맞춘다', to: 120, unit: '초', note: '울리면 그만해도 괜찮다', at: 0.5 },
  ],
  '마무리': [
    { from: 0, type: 'big', fig: 'point', top: '오늘 미룬 일 1개', main: '지금 2분만', color: 'accent' },
    { from: 1, type: 'text', fig: 'hi', text: [['저장해 두고'], ['다시 보기', 'accent']] },
  ],
};

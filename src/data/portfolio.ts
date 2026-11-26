export const github = 'https://github.com/Pirite08';

export const projects = [
  {
    slug: 'fairflow',
    title: 'FairFlow AI',
    category: 'Figma 플러그인 · 모델 비교',
    summary: '결제 화면의 위험 신호를 찾고, 판단 근거가 된 레이어부터 수정과 재검사까지 연결했습니다.',
    role: '플러그인과 판단 흐름 구현, 평가 데이터 구성',
    year: '2026',
    action: 'GitHub',
    link: 'https://github.com/Pirite08/fairflow-figma-plugin',
  },
  {
    slug: 'k-route',
    title: 'K-Route AI',
    category: 'LLM · 웹 프로토타입',
    summary: '여행 질문을 멀티에이전트 API에 연결한 챗봇입니다. 반응형 웹과 스트리밍 응답을 구현했습니다.',
    role: '반응형 웹, API 연동, 스트리밍과 시연용 응답 처리',
    year: '2026',
  },
  {
    slug: 'robust-navigation',
    title: '자율이동 정책의 외란 회복',
    category: '로보틱스 · 오프라인 강화학습',
    summary: 'Unity에서 외란을 받은 자율이동 정책을 비교했습니다. 같은 양의 데이터에서 학습 경험의 구성을 바꿔 회복을 관찰했습니다.',
    role: '시뮬레이션 설계·구현, 데이터 수집, 학습 및 평가',
    year: '2026',
  },
] as const;

export const competitions = [
  {
    slug: '2026-ncrc',
    title: '2026 NCRC',
    category: '로봇 시뮬레이션 대회',
    summary: 'Go2 학습과 체크포인트 선택, H1 연습 주행을 기록했습니다.',
    role: 'Go2 72회차 학습 담당',
    year: '2026',
  },
] as const;

export function sitePath(path = '') {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

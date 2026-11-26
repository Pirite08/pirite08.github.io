# 백승우 포트폴리오

Astro로 만든 AI·로보틱스 프로젝트와 대회 기록 사이트입니다. 페이지와 평가 결과는 빌드 시 정적 파일로 생성됩니다. 프로젝트 전환과 NCRC 연습 주행 탐색은 브라우저에서 동작합니다.

## 로컬에서 열기

Node.js 24 환경에서 실행합니다.

```sh
npm ci
npm run dev
```

## GitHub Pages 게시

`Pirite08.github.io` 이름의 사용자 저장소는 `https://pirite08.github.io/`에서 열립니다. 다른 저장소에서 게시하면 아래 워크플로가 해당 주소의 하위 경로를 적용합니다.

1. 이 소스 디렉터리의 내용을 저장소 `main`에 올립니다. `.github/workflows/pages.yml`과 `package-lock.json`을 함께 올립니다.
2. 저장소에서 **Settings → Pages → Build and deployment → Source → GitHub Actions**를 선택합니다.
3. **Actions → Deploy portfolio to GitHub Pages**에서 실행 상태와 게시 주소를 확인합니다. 최초 푸시가 Pages 설정 전에 이뤄졌다면 **Run workflow**를 한 번 누릅니다.

빌드된 정적 파일만 게시하려면 ZIP의 `github-pages-ready/` 안쪽 파일을 사용자 저장소 `main`의 루트에 올리고 Pages에서 **Deploy from a branch → main → /(root)**를 선택합니다. 이 빌드는 계정 페이지 루트 주소용입니다. `.nojekyll`도 포함합니다.

## 프로젝트와 대회 추가

- `src/data/portfolio.ts`에 제목, 역할, 요약, 슬러그를 추가합니다.
- `content/<슬러그>.html`에 상세 글을 작성합니다.
- 공개 가능한 평가 자료와 시연용 이미지는 `public/media/`에 둡니다.
- 홈페이지의 대표 작업이나 상세 상호작용을 바꿀 때는 해당 Astro 컴포넌트를 수정합니다.

## 시연 자료

- FairFlow 이미지는 공개 저장소의 [Figma QA 예제](https://github.com/Pirite08/fairflow-figma-plugin/tree/main/qa)를 재구성했습니다.
- K-Route 화면은 웹 연동 흐름을 설명하는 예시로 구성했습니다.
- H1 주행은 연습 로그의 시각·좌표 표본과 큐브 수집 이벤트를 사용했습니다.
- 자율이동 평가는 연구 보고서의 실험 수치와 회복 사례 그림을 사용했습니다.

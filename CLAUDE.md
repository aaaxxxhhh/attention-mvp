# CLAUDE.md — attention MVP v1

Claude Code가 이 저장소에서 작업할 때 따르는 규칙. 작성 aaa.attn

## 서비스 한 줄
신진 미술 작가를 고객에게 소개하고 팔리게 만드는 AI 큐레이터 attention의 웹 MVP v1.

## 구조
- `src/` 화면(정적 HTML·CSS·JS, 해시 라우팅 `#/` 홈 · `#/artist` 작가 소개글 · `#/taste` 고객 취향 추천)
- `api/` Vercel 서버 함수(`draft.js` 소개글 초안 F-AI-01, `followup.js` 작가 인터뷰 꼬리 질문, `recommend.js` 취향 추천 F-AI-02, `catalog.js` 예시 작품 목록, `collect.js` 이용 기록 저장, `site.js` 사이트 데이터, `admin.js` 관리자 API)
- `src/admin.html`·`admin.js`·`admin.css` 관리자 페이지(/admin.html), `src/boot.js` 사이트 시작 시 /api/site 값을 받아 app.js 실행
- `lib/` Gemini 호출·재시도·호출 제한(`gemini.js`), 예시 데이터(`catalog.js`, 실제 작가·작품 아님)
- `openspec/` 기능 명세(요구사항·시나리오), `docs/sources.md` 근거 문서 링크

## 반드시 지킬 것
1. AI 키(`GEMINI_API_KEY`)는 서버 환경 변수로만 사용. 화면 코드·저장소에 넣지 않음(`.env`는 `.gitignore`).
2. 소개글은 작가 답변에 있는 말로만 작성. 답변에 없는 사실·작업 과정·감정·평가어·재테크 표현 금지(정책서 P-08·P-16).
3. AI 실패 시 재시도(2026-12-28부터 최대 4회·전체 15초 상한) → 규칙 기반 대체(답변 모음·고정 문구) → 사람이 이어받기. 입력값은 항상 보존(정책서 P-18).
4. AI 3장면 유지: 대기(3단계 진행 문구·취소), 결과(배지·핵심 3줄·복사·하단 면책 고지), 오류([오류 체험]·다시 시도·대체 수단). [오류 체험]은 발표·검수용이며 실제 출시 배포 전 삭제.
5. 375px 화면에서 가로 스크롤이 생기면 안 됨.
6. 수치 기준(300자·30%·3분의 1·3점)은 목표 가설, 검증 전. 바꾸면 AI 기능명세서 6-3과 함께 갱신.
7. 검색 등록: `src/google6d91866e4a64b74a.html`은 Search Console 소유권 확인 파일이라 지우지 않음. 출시 준비 중에는 `index.html`의 noindex 줄을 유지하고, 모든 페이지 설계가 끝나면 noindex 줄 삭제 → `src/sitemap.xml` 추가 → Search Console 사이트맵 제출·홈 URL 검사 순서로 진행. `robots.txt`의 AI 학습 수집 거부는 유지.
8. 측정 동의: `index.html` 첫 스크립트가 동의 기본값을 정함. 분석은 허용, 광고 3종(ad_storage·ad_user_data·ad_personalization)은 처리방침 시행일 2026-12-30 0시(KST)부터 허용, `?test=1`은 미리 허용. 동의 배너(첫 방문 1회, 맨 아래 '쿠키 설정'으로 다시 열기)에서 고른 값은 localStorage `attn.consent`(an=사이트 개선, ad=광고)에 저장하고 gtag consent update·Clarity consentv2로 알림. 거부 시 `clarity('consent', false)`로 Clarity 쿠키 삭제. 처리방침은 서비스 전반 기준의 표준 문구로 유지하고(2026-12-29), 기능이 바뀔 때마다 항목을 나열해 고치지 않음. 4항에 없는 새 위탁 회사, 새 종류의 정보(결제·고유식별정보 등), 목적 변경이 생길 때만 1·4·5·11항을 고치고 시행 7일 전에 알림(Meta 픽셀은 GTM에서 일시중지).
9. UTM: `docs/utm-links.md` 규칙(DAY 7 교안 기준)만 사용. medium은 social·paid_social·referral·cpc·email만, campaign=활동 단위, content=위치·소재.
10. 측정 범위·이름(2026-12-24): GTM은 실제 주소(attention-mvp-seven.vercel.app)에서만 실행(미리보기·로컬 방문은 GA4·Clarity 미수집). 이벤트 매개변수에 `source`·`medium`·`campaign`처럼 GA4 유입 출처 이름을 쓰지 않음(유입 출처를 덮어써 Unassigned 발생) → 화면·위치 구분은 `ui_from`. GA4 주소에는 #/화면이 남지 않으므로 모든 이벤트에 `screen`(현재 화면)을 붙이고 화면 이동은 `view_screen`으로 기록, `item_id`는 작품 번호(m…)로 보냄(2026-12-29, GTM 버전 12). GA4 이벤트는 GTM 태그 'GA4 - attention 사이트 이벤트'(트리거: 이벤트 이름이 영어 소문자·밑줄)로만 보내고, Meta 연동이 만든 GA4 이벤트 태그는 일시중지 상태로 둠(GTM 버전 13). 새 매개변수는 데이터 영역 변수(DLV)를 만들고 이 태그에 추가. 화면이 바뀌면 Clarity 맞춤 태그 `screen`(home·taste·artist·privacy 등)을 보냄(열 지도는 필터 → 맞춤 태그로 화면별 확인).

11. 테스트 작품(2026-12-28): The Met 공개 소장품(CC0) 91점. 원본 목록 `scripts/met-works.tsv`(재료·주제·톤·장소는 큐레이터 판단값, 실제 판매가가 없어 가격은 비움 → 예산 선택·가격 정렬 자동 숨김) → `node scripts/gen-works.mjs`로 `lib/works.js`·`src/works.js` 생성. 이미지는 images.metmuseum.org 주소를 그대로 씀. 한 점 보기에 "이미지·작품 정보: The Met 공개 소장품(CC0) · 취향 진단을 위한 작품" 표시 유지(2026-12-28 확정). 실제 작가 작품으로 바꿀 때 이 목록을 교체.
    - 가상 작가 테스트 작품(2026-12-29): 116점(Figma 유화 21점·초기 샘플 3점 포함), 원본 목록 `scripts/our-works.tsv`, 이미지 `src/img/w/`(긴 변 1200px, AI로 만든 이미지). 추천 후보(`CANDIDATES`)는 이 작품만, The Met 작품은 취향 진단 9점·홈 목록·이번 주 선정에만. 분류에 아크릴·프린트 추가. 한 점 보기·추천 카드에 AI MADE 배지, 한 점 보기에 "AI MADE · 가상 작가의 테스트용 작품이며 판매하지 않습니다" 표시. 가격은 작가별 호당 기준(목표 가설, 검증 전). 실제 작가 작품이 들어오면 이 목록을 교체.

12. 이용 기록 저장(2026-12-29): `track()`이 GA4와 같은 이벤트를 묶어 `/api/collect`로 보냄 → 서버가 Firestore `events`에 이벤트 1건 = 문서 1개로 저장(문서 ID는 한국 시간순, 방문 정보·한국 시간 칸 포함)(서비스 계정 키 환경 변수 `FIREBASE_SA`, 키가 없으면 503으로 건너뜀). 실제 주소에서만, '사이트 개선' 동의를 끄면 보내지 않음. IP·이름·이메일 미저장, 방문자 번호는 임의 값(localStorage `attn.vid`). 분석용 CSV는 `node scripts/export-events.mjs 시작일 종료일`(합성 데이터 v2의 events_flat과 같은 열), 14개월 지난 기록은 `node scripts/export-events.mjs --prune`으로 삭제. 클라이언트는 `events`를 읽거나 쓸 수 없음(firestore.rules에 허용 규칙 없음).

13. 관리자 페이지(2026-12-29): `/admin.html`. Firebase 로그인 → `/api/admin`이 Google 로그인 서버(accounts:lookup)로 토큰을 확인하고 이메일이 환경 변수 `ADMIN_EMAILS`(쉼표로 여러 개)에 있을 때만 통과. 저장: Firestore `admin/settings`(기능 켜고 끄기·추천 숫자·큐레이터 선정·취향 진단·대체 작품·홈 배너), `works_admin/{id}`(작품 수정분·새 작품, 삭제는 deleted: true) / 이미지: Vercel Blob 스토어 attention-works(public, icn1, `BLOB_READ_WRITE_TOKEN`), 화면에서 긴 변 1600px JPEG로 줄여 올림. `lib/site.js`가 기본 작품(lib/works.js)과 저장값을 합침(20초 캐시, 저장값이 없거나 실패하면 기본값). 고객 화면은 `boot.js`가 `/api/site`를 받아 `window.ATTN_SET`(기능·선정·배너)을 넣고 app.js 실행(2.5초 넘으면 기본값으로 시작). 끈 기능은 body `off-키` 클래스와 app.js `FEAT()`로 숨김. 새 기능을 만들면 `lib/site.js` FEATURES에 추가하고 화면에서 FEAT()로 감쌀 것.
 (2026-12-22 브랜드 시안 v4 확정)
- 배경 #F9F9F6 · 글자 #1F1D1C · 보조 #66665F · 선 #E6E6E1 / #D8D6D0 · 모래색 띠 #F2EEE6
- 빨강 #C8432D = 주목의 점(로고 · 지금 메뉴 · 큐레이터 선정)에만. 마우스를 올린 작품은 빨강 55% 투명 라인(여백 없이 작품 가장자리)
- 버건디 #7A2E2E = 내가 담은 것(접힌 모서리 · 마이 어텐션 숫자)에만. 파란색·하늘색은 쓰지 않음
- 버튼: 주요 행동은 검정 채움 알약, 그 외 검정 선 알약(마우스 오버 시 검정 채움). 글자 링크(이동)는 끝에 → 를 붙임
- 글꼴: 제목·작품 제목 Noto Serif KR, 본문 Pretendard
- 작품 칸(홈·취향 추천 공통, 2026-12-22): 같은 폭 4칸 · 같은 높이 상자(4:5) 가운데에 작품 · 정보는 왼쪽 정렬, 작품 왼쪽 선보다 8px 안쪽에서 시작. 실제 이미지·정보 업로드 후 다시 다듬기로 함
- 홈 작품 목록: 기본은 작품만. 마우스 오버(0.25초) = 붉은 라인 + 작가명·작품명, 나머지는 0.3초에 옅어짐. 클릭(터치는 누르기) = 한 점 보기(상세 정보)
- 마이 어텐션 담기: 오른쪽 위 모서리에 마우스를 올릴 때만 옅게 접힘(#EFE6DF) → 누르면 버건디로 접힌 채 남음. 터치 화면은 목록에서 숨기고(누르면 바로 한 점 보기), 한 점 보기의 작품 모서리에 늘 옅게 접혀 있음
- 취향 추천 결과: 정보(큐레이터 선정 · 작가 · 작품명 · 재료 · 가격 · 추천 이유)를 늘 보여 줌. 마우스 오버 시 붉은 라인만
- 숫자 장식(작품 번호 · 회차 · 섹션 번호)은 쓰지 않음
- 문구는 고객·작가에게 최적화된 행동 문장으로 쓰고, 내부 규칙(글자 수 기준 등)은 화면에 설명하지 않음
14. 작가 작품 이미지·이미지 기반 질문(2026-12-30): 작가 화면 작품 정보에 이미지 칸(`#wImg`, 긴 변 1280px JPEG로 줄임). [이야기 시작하기] 때 `/api/artwork`가 ① 로그인한 작가면 Vercel Blob `artists/{uid}/`에 저장 ② Gemini가 이미지를 보고 기본 질문 6개의 주제·순서는 그대로 두고 문장만 그 작품에 맞게 다시 씀(q·보조 질문 f). 실패·16초 초과·이미지 없음이면 기본 질문(`BASE_QS`). 이미지 URL과 질문 출처(`qSource` image/base)는 인터뷰 기록(users/{uid}/logs)에 함께 저장, GA4는 ai_feature_view(feature=draft_image_q, result_source ai/fallback, latency_ms). 기능 `artImgSkip`(작품 이미지 없이 넘어가기): 켜면 이미지 없이 진행 가능(테스트 기간), 실제 배포 시 관리자 페이지에서 끄면 이미지 필수. 로그인 확인 공통 코드는 `lib/auth.js`(관리자 API도 사용).

## 버튼·배지·선택 규칙 v0.7 (2026-12-23 확정)
- 둥근 알약 = 누르는 버튼. 배지는 모서리 4px·높이 22px 사각(누를 수 없음). 화살표(→)는 메인→상세 같은 큰 화면 전환에만.
- 강조는 화면의 핵심 행동 1개만: 일반 화면 `.pill-on`(검정, 올림 #4A4643, 누름 #000), 작품 화면 `.pill-key`(옅은 베이지). 준비 중인 기능은 강조하지 않음. 모든 버튼 테두리 1px·글씨 굵기 500.
- 보조 `.pill`: 흰 바탕 + 1px 검정 테두리, 올림 sand, 누름 #E8E2D6. 완료 `.pill.done`: #E8E2D6 + ✓ + 아래 확인 문구 1줄(따로 뜨는 알림 없음).
- 선택됨 = 베이지 + 검정 테두리 + ✓ (검정 채움 금지). 탭은 밑줄. 액자 선택 체크는 벽색 밝기로 검정/흰 동그라미 자동 반전.
- 배지: 큐레이터 선정(`.badge.cur`), HUMAN MADE·AI MADE(`.badge.mk`), 결과 배지(`.badge.key`), 근거 배지(`.badge.line`). "큐레이터 선정 작품 안에서 추천" 배지는 쓰지 않음.
- 한 점 보기: 닫기는 위쪽 바 안. 버튼은 [마이 어텐션 ON][액자 커스텀] / [구매 문의하기](로그인 시). 구매 문의는 안내 창(데스크톱 가운데, 모바일 아래)에서 알림 신청 → notify_signup.
- 따로 뜨는 알림(toast)은 화면에 결과가 바로 안 보일 때만(예: 귀퉁이 담기).

## 점검·배포
- `npm run build` 로 서버 코드 문법과 화면 파일을 점검한 뒤 `main`에 푸시 → Vercel 자동 배포
- 배포 후 시크릿 창에서 로그인 없이 열리는지 확인

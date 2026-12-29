# AI 기능 통합 테스트 목록 (2026-12-22 작성 · 2026-12-23 갱신 · aaa.attn)

**요약** · AI 키를 넣은 환경(미리보기 또는 실제 배포)에서 한꺼번에 테스트할 항목. 통과 기준의 수치는 모두 목표 가설, 검증 전. 작성 2026-12-22 · 갱신 2026-12-23(구매 문의·회원가입 이벤트 추가) · aaa.attn

## 0. 테스트 전 준비

| 구분 · 항목 | 확인 내용 |
| --- | --- |
| 0-1 AI 키 | Vercel 환경 변수 GEMINI_API_KEY가 Preview·Production 모두에 있는지 |
| 0-2 테스트 코드 | ACCESS_CODE를 쓰는 경우 테스트 기기에 헤더 설정 여부 |
| 0-3 호출 제한 | 같은 접속 주소 10분 40회(lib/gemini.js, 2026-12-22 20 → 40) |
| 0-4 측정 확인 창 | GA4 DebugView 또는 실시간 보고서, GTM 미리보기 |

## 1. 작가 인터뷰 · AI 꼬리 질문 (api/followup.js)

| 구분 · 항목 | 확인 방법 · 통과 기준 |
| --- | --- |
| 1-1 인용 | 주제마다 답한 뒤 꼬리 질문 확인 · 작가가 쓴 표현을 작은따옴표로 그대로 인용 |
| 1-2 단계 | 같은 주제에서 꼬리 질문 2번 받기 · 1번째는 뜻·구체적 장면, 2번째는 이유·의미 |
| 1-3 더 묻지 않기 | 장면·감각·이유가 충분한 긴 답 입력 · 꼬리 질문 없이 다음 주제로 |
| 1-4 금지 사항 | 짧고 막연한 답 여러 번 · 칭찬·평가, 답 제안·예시, 답에 없는 사실 없음, 한 문장 50자 이내 |
| 1-5 속도 | 질문마다 대기 시간 기록 · 9초 안에 질문 표시(넘으면 고정 질문으로 대체) |
| 1-6 실패 대체 | [오류 체험] 켜고 인터뷰 · 첫 꼬리 질문은 고정 문구, 답변 보존 |
| 1-7 호출 수 | 인터뷰 1회 전체 진행 · 최대 13회 호출, 호출 제한에 걸리지 않음 |

## 2. 작가 소개글 초안 (api/draft.js)

| 구분 · 항목 | 확인 방법 · 통과 기준 |
| --- | --- |
| 2-1 꼬리 답 반영 | 꼬리 질문 답이 많은 인터뷰로 초안 받기 · 꼬리 질문 답의 표현이 초안에 밑줄로 반영 |
| 2-2 근거 없는 문장 | 결과 화면 [점검 기록] 확인 · 답에 없는 문장 자동 삭제 유지 |
| 2-3 짧게 쓰기 | 답변 합계 300자 미만으로 진행 · 짧게 쓰기 + [답변 더 쓰기] 안내 |
| 2-4 고치기 흐름 | [답변 고치러 가기] → 답 수정 → 다시 받기 · 고친 답으로 초안 생성 |

## 3. 고객 취향 추천 (api/recommend.js)

| 구분 · 항목 | 확인 방법 · 통과 기준 |
| --- | --- |
| 3-1 추천 결과 | 작품 3점 골라 추천받기 · 취향 요약·공통점 3줄·추천 카드 정상 |
| 3-2 담기 | 추천 카드 모서리로 담기 · 버건디 접힘, 마이 어텐션 숫자 증가 |
| 3-3 실패 대체 | [오류 체험] · 재료·주제가 같은 작품 먼저 보여 주기 |
| 3-4 결과 중복 기록 | '다시 추천'으로 결과를 두 번 받기 · 결과 1번에 response_complete 1건(DAY 7 100% 사건 대조). 2026-12-23 로컬 확인: 첫 추천 prompt_submit 1·response_complete 1, '다시 추천받기' 더블클릭 시 prompt_regenerate 1·response_complete 1(중복 없음). 대체 처리 경로 기준, AI 키 환경 재확인 필요 |

## 4. 측정 (GA4 · GTM)

| 구분 · 이벤트 | 확인 내용 |
| --- | --- |
| followup_view | result_source(ai·fallback), item_count(꼬리 질문 순서) 수집 |
| question_skip | ui_from(base·followup) 수집 |
| interview_complete | input_count(답한 주제 수), item_count(꼬리 질문 답 수) 수집 |
| select_promotion · view_item · sort_select | 홈 배너·한 점 보기·정렬 이벤트가 GA4까지 들어오는지(GTM 트리거 확인) |
| sign_up | 회원가입 완료 시 method=email, marketing_opt_in(yes·no) 수집 |
| inquire_purchase | 한 점 보기 [구매 문의하기] 클릭 시 item_id, ui_from=one_view, marketing_opt_in 수집 |
| marketing_opt_in | 안내 창에서 [동의하고 알림 받기] 시 ui_from=purchase_inquiry 1회 |
| notify_signup | 안내 창에서 알림 신청 완료 시 item_id, ui_from=one_view 수집(2026-12-23 추가). 구매 문의 테스트 지표: inquire_purchase ÷ view_item, notify_signup ÷ inquire_purchase(목표 가설, 검증 전) |
| 측정 오류 수정(2026-12-24) | 매개변수 source → ui_from(GTM GA4 이벤트 태그·데이터 영역 변수 함께 변경), GTM은 실제 주소에서만 실행, Clarity 맞춤 태그 screen 전송. 로컬에서 ui_from 수집·source 없음·screen 태그(home·taste) 확인 |
| 실제 사이트 전체 점검(2026-12-28, ?test=1) | GA4 전송 내용에서 20개 이벤트 확인, 모두 ep.source 없음·is_test=true: select_promotion(hero_collector), ai_feature_view, sort_select(high), view_item(home_curator·home_all·recommend), add_to_wishlist(home·recommend), remove_from_wishlist(home), inquire_purchase·notify_signup(one_view), marketing_opt_in(purchase_inquiry), my_attention_on(home·custom·my_attention)·off, frame_customize(frame), prompt_submit, prompt_regenerate, response_complete(ai, 29초), response_error, question_skip(base). GA4 실시간 보고서 수신 확인. Clarity screen 태그 전송(home·taste·login·my·attention·custom·artist·privacy), Clarity 필터 반영은 2시간 뒤 확인. 미점검: sign_up(비밀번호 입력 필요), 작가 인터뷰 AI 이벤트(followup_view·interview_complete·response_edit·ai_result_use). notify_signup 주요 이벤트 미지정 |
| 측정 보완(2026-12-29) | ① GA4 주소에 #/화면이 남지 않아(실측) 모든 이벤트에 screen 매개변수 추가, 화면 바뀔 때 view_screen 1회(담기 누르다 로그인 화면이면 ui_from=save) ② item_id를 칸 위치(c0·a0·rm…) 대신 작품 번호(m…)로 전송 ③ GTM GA4 이벤트 태그에서 Meta 이름(ViewContent)이 붙던 event_name 매개변수 제거 ④ marketing_opt_in이 보내는 값 목록(PARAMS)에 없어 빠지던 문제 수정. GTM 버전 12(DLV - screen·DLV - marketing_opt_in 추가) |
| GA4 전용 태그 분리(2026-12-29) | GTM 버전 13: 새 태그 'GA4 - attention 사이트 이벤트'(Meta 매개변수 없음) + 트리거 'CE - attention 사이트 이벤트'(이벤트 이름 ^[a-z][a-z_]*$), 기존 Meta 연동 GA4 이벤트 태그는 일시중지. 로그인 상태 운영 사이트 점검: view_item·add_to_wishlist·frame_customize(preset=oak)·remove_from_wishlist·view_screen 각 1회 전송, item_id 작품 번호, screen 수집, Meta 값(x-fb-ck-fbp 등) 없음. 버전 12 때는 Chrome의 _fbp 쿠키 값이 GA4로 함께 전송되던 것 확인. inquire_purchase의 marketing_opt_in=yes 수집 확인 |
| 기존 AI 이벤트 | prompt_submit · response_complete · response_error · ai_result_use 유지. 2026-12-23 실시간 보고서에서 ai_feature_view·prompt_submit·response_complete 수신 확인 |

## 5. AI 외 남은 결정·작업

| 구분 · 항목 | 상태 |
| --- | --- |
| 개인정보 처리방침 수정안(1항 처리 항목, 5항 로컬 저장, 11항 시행일) | 완료 · 2026-12-22 배포. 2026-12-23 광고(Google 광고) 항목 추가, 시행일 2026-12-30 |
| GA4 맞춤 측정기준 '액자 스타일' 설명 수정 | 완료 · 2026-12-22 |
| 관리자 페이지(히어로 배너·노출 작품 설정) + 많이 본 순·마이 어텐션 많은 순 정렬용 저장소 | 남음 |
| 노션 D6 검색광고 기획안·전환 설계 페이지 | 완료 · 2026-12-23 |
| feat/my-attention → main 병합·배포 | 완료 · 2026-12-22(c09fa79) |
| 회원가입·구매 문의 안내 창·디자인 규칙 v0.7 배포 | 완료 · 2026-12-23(7794679). 시안: [피그마 파일](https://www.figma.com/design/BRhCtkDQNCLlHSleH95C2z) |
| GA4에 notify_signup 수신 확인·주요 이벤트 지정 여부 결정 | 수신 확인 완료 · 2026-12-23 실제 사이트 실시간 보고서에서 inquire_purchase·marketing_opt_in·notify_signup 각 1건(is_test). notify_signup 주요 이벤트 지정 결정(2026-12-23) · GA4 관리 이벤트 목록에 아직 표시되지 않아 12/24 별표 지정 |
| 백로그 16 동의 배너 | 완료 · 2026-12-23 배포. 기본값 A안(고르기 전 분석 허용·광고는 12/30부터), [거부]·[허용] 같은 모양, 항목별 선택(사이트 개선·광고) 기본 꺼짐, 맨 아래 '쿠키 설정'. 로컬에서 기본값·저장·다시 열기·consent update·Clarity consentv2 확인 |


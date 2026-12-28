# UTM 규칙·캠페인 URL (v1.1 · 2026-12-23 · aaa.attn)

기준: 수습 PM 워크북 DAY 7 교안 · 유입 증대 이벤트 텍소노미 지침 7장(2026-12-23 개정)

## 규칙
- 값은 영문 소문자와 밑줄(_)만 사용
- source: 플랫폼 하나에 값 하나(instagram, kakao, slack, google)
- medium: GA4 채널 규칙 단어만 사용(social, paid_social, referral, cpc, email). messenger·share·influencer 금지
- campaign: 활동 단위(mvp_launch = 초대·인스타 출시 활동, search_mvp = 구글 검색 광고, user_test_1230 = 대면 사용자 테스트)
- content: 게시 위치·소재(profile, story_1223, invite_collector, invite_artist, invite_tester, taste, browse)
- 주소에 #이 있으면 UTM을 # 앞에 붙임. 사이트 내부 링크에는 UTM 미사용

## 캠페인 URL
| 게시 위치 | 링크 |
| --- | --- |
| 인스타 프로필 | https://attention-mvp-seven.vercel.app/?utm_source=instagram&utm_medium=social&utm_campaign=mvp_launch&utm_content=profile#/taste |
| 인스타 스토리 12/23 | https://attention-mvp-seven.vercel.app/?utm_source=instagram&utm_medium=social&utm_campaign=mvp_launch&utm_content=story_1223#/taste |
| 카카오톡 초대 · 고객 | https://attention-mvp-seven.vercel.app/?utm_source=kakao&utm_medium=referral&utm_campaign=mvp_launch&utm_content=invite_collector#/taste |
| 카카오톡 초대 · 작가 | https://attention-mvp-seven.vercel.app/?utm_source=kakao&utm_medium=referral&utm_campaign=mvp_launch&utm_content=invite_artist#/artist |
| 슬랙 초대 · 고객 | https://attention-mvp-seven.vercel.app/?utm_source=slack&utm_medium=referral&utm_campaign=mvp_launch&utm_content=invite_collector#/taste |
| 대면 사용자 테스트 12/30 (카카오톡 전달) | https://attention-mvp-seven.vercel.app/?utm_source=kakao&utm_medium=referral&utm_campaign=user_test_1230&utm_content=invite_tester |
| 구글 검색 광고 A | https://attention-mvp-seven.vercel.app/?utm_source=google&utm_medium=cpc&utm_campaign=search_mvp&utm_content=taste#/taste |
| 구글 검색 광고 B | https://attention-mvp-seven.vercel.app/?utm_source=google&utm_medium=cpc&utm_campaign=search_mvp&utm_content=browse |

노션: https://app.notion.com/p/43f00b40183f802da6dbebbb7b9ab1c9

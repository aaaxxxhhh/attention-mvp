<callout icon="📌" color="gray_bg">
	**요약** · DAY 8 실습. 퍼널·기기별 이탈·실험 숫자는 교안 합성 데이터(ga4_events_aimtoluv.csv)로 산출하고, attention은 같은 기준의 퍼널 정의·실험 설계서까지 작성하며 실측 칸은 미확인으로 둠. 실측 전 측정 오류 3건(유입 출처 덮어쓰기, 미리보기 주소 수집, Clarity 화면 구분 불가)을 2026-12-24 수정·배포.
</callout>
<table_of_contents/>
## ① 근거 표 (미션 01) {toggle="true"}
	<callout icon="🧾" color="blue_bg">
		유형 표시: 실측 · 합성 · 미확인. attention 실측은 테스트 방문이 섞여 있어 유입·행동 판정에 쓰지 않음
	</callout>
	<table header-row="true">
	<tr><td>구분 · 항목</td><td>내 기록 · 유형</td></tr>
	<tr><td>실습 링크의 UTM</td><td>slack / referral / mvp_launch / invite_collector · GA4 트래픽 획득에서 세션 2건, 채널 Referral로 분류 확인 · 실측. kakao·instagram 링크 유입 0건 · 미확인</td></tr>
	<tr><td>유입 리포트의 근거</td><td>GA4 트래픽 획득(11/26~12/23) 세션 45 = Direct 26, Unassigned 8, Paid Search 5, Referral 6, Organic Social 1. Paid Search 5건은 광고 미집행 상태의 테스트 방문, Unassigned 8건은 측정 오류(⑤) · 유입별 담기율 판정 불가 · 미확인. 퍼널 숫자는 교안 CSV 사용 · 합성</td></tr>
	<tr><td>내가 본 행동</td><td>Clarity 2026-12-24 07:55 모바일 방문 1건(4분 09초, 클릭 0, 1페이지) · 테스트 여부·화면 미확인. 열 지도 클릭 상위 5개는 동의 배너 테스트 클릭 · 행동 근거로 사용 안 함</td></tr>
	<tr><td>쿼리·검산에서 가져올 것</td><td>집계 단위 방문(session_id), 단계마다 DISTINCT 1회, 같은 방문 안에서 순서 조건. response_complete는 '다시 추천' 연속 클릭에도 1회만 기록(2026-12-23 로컬 점검) · 실측</td></tr>
	<tr><td>근거 링크와 유형</td><td>GA4 트래픽 획득 보고서 · Clarity 레코딩·열 지도 · DAY 7 UTM·Clarity 문서 · 교안 CSV(합성) · 측정 오류 수정 커밋 774eb4e</td></tr>
	</table>
## ② 집계 기준과 퍼널 (미션 02) {toggle="true"}
	<callout icon="📉" color="blue_bg">
		교안 CSV 기준 추천 시작 959 → 결과 481 → 추천 상품 상세 214 → 담기 78. 고른 구간은 추천 상품 상세 → 담기(36.4%, 모바일 27.5%)
	</callout>
	**집계 기준**
	<table header-row="true">
	<tr><td>구분 · 확인할 것</td><td>교안 실습몰 · attention</td></tr>
	<tr><td>대상과 집계 단위</td><td>추천을 시작한 방문, 같은 방문은 단계마다 1회 · attention 동일(is_test=true 제외)</td></tr>
	<tr><td>단계와 이벤트</td><td>ai_feature_view → response_complete → select_item(ai_recommendation) → add_to_cart · attention: ai_feature_view(recommend) → response_complete(recommend) → view_item(ui_from=recommend) → add_to_wishlist(ui_from=recommend)</td></tr>
	<tr><td>기간과 범위</td><td>2026-11-23~12-20, 전체 채널, 한 방문 안에서 순서대로 · attention: 2026-12-24(측정 오류 수정 배포) 이후, 실제 주소만</td></tr>
	<tr><td>이벤트 중복·누락 점검</td><td>response_complete 중복 기록(교안 7일차) · attention은 중복 없음 확인. 2026-12-24 이전 attention 데이터는 유입 출처 오류로 유입별 분석에서 제외</td></tr>
	<tr><td>출처와 데이터 상태</td><td>ga4_events_aimtoluv.csv · 합성 · attention GA4 · 실측 데이터 부족으로 미확인</td></tr>
	</table>
	**퍼널 (교안 CSV · 합성)**
	<table header-row="true">
	<tr><td>구분 · 구간</td><td>직전 → 다음 · 이탈 · 단계 전환율 · 전체 대비 도달</td></tr>
	<tr><td>추천 시작 → 추천 결과</td><td>959 → 481 · 478 · 50.2% · 50.2%</td></tr>
	<tr><td>추천 결과 → 추천 상품 상세</td><td>481 → 214 · 267 · 44.5% · 22.3%</td></tr>
	<tr><td>추천 상품 상세 → 담기</td><td>214 → 78 · 136 · 36.4% · 8.1%</td></tr>
	</table>
	- CSV 직접 검산(2026-12-24, SQLite): 14,689행, 2026-11-23~12-20. 단계별 고유 방문·기기별·순서 조건 담기(desktop 42, mobile 36)·FAQ 펼침·상세 → 담기 97/524(18.5%) 모두 교안 값과 일치
	- 담기 105와 78의 차이: 105는 담기가 있었던 모든 방문, 78은 추천 상품 상세를 연 다음 담은 방문. 추천 퍼널은 78, 전체 성과는 105
	**기기별 (교안 CSV · 합성)**
	<table header-row="true">
	<tr><td>구분 · 단계</td><td>desktop · mobile</td></tr>
	<tr><td>추천 시작 → 결과 → 상세 → 담기</td><td>321 → 171 → 83 → 42 · 638 → 310 → 131 → 36</td></tr>
	<tr><td>시작 → 결과</td><td>53.3% (171/321) · 48.6% (310/638)</td></tr>
	<tr><td>결과 → 상세</td><td>48.5% (83/171) · 42.3% (131/310)</td></tr>
	<tr><td>상세 → 담기</td><td>50.6% (42/83) · 27.5% (36/131)</td></tr>
	</table>
	**고른 구간**
	<table header-row="true">
	<tr><td>구분 · 항목</td><td>내용</td></tr>
	<tr><td>고른 구간</td><td>추천 상품 상세 → 담기 · 214 → 78, 이탈 136, 36.4%</td></tr>
	<tr><td>네 가지 기준</td><td>① 이탈 136(첫 구간 478보다 작음) ② 담기 바로 앞 단계 ③ 모바일 27.5%로 데스크톱 50.6%의 절반, 모바일 용량 질문 펼침 19.7% ④ 상세 화면 한 줄 변경으로 검증 가능</td></tr>
	<tr><td>보류한 구간</td><td>추천 시작 → 결과: 이탈은 가장 크나 기기 차이 작고(53.3% · 48.6%) 원인 단서 없음</td></tr>
	<tr><td>attention 실측에서 확인할 것</td><td>같은 4단계 퍼널의 단계별 고유 방문, 한 점 보기 → 담기의 기기별 차이, Clarity 맞춤 태그 screen=home 열 지도에서 귀퉁이 클릭 빈도</td></tr>
	</table>
## ③ 관찰 · 설명 · 변경 (미션 03) {toggle="true"}
	<callout icon="🔍" color="blue_bg">
		교안: 용량 한 줄 A/B. attention: 한 점 보기에 [마이 어텐션에 담기] 글자 버튼 한 개 추가 A/B(관찰 근거는 가설 카드 O2, 실측 미확인)
	</callout>
	**용량 질문 펼침 (교안 CSV · 합성)**
	<table header-row="true">
	<tr><td>구분 · 질문</td><td>desktop · mobile</td></tr>
	<tr><td>faq-choice · 다른 상품과의 차이</td><td>23 · 53</td></tr>
	<tr><td>faq-size · 한 개의 용량</td><td>9 · 69</td></tr>
	<tr><td>상품 상세를 본 방문(view_item)</td><td>174 · 350</td></tr>
	<tr><td>용량 질문을 연 비율</td><td>5.2% (9/174) · 19.7% (69/350)</td></tr>
	</table>
	**관찰 · 설명 · 변경 표**
	<table header-row="true">
	<tr><td>구분 · 항목</td><td>교안 실습몰 · attention</td></tr>
	<tr><td>본 사실</td><td>모바일 상세 방문 350 중 69(19.7%)가 용량 질문 펼침, 데스크톱 5.2% · attention: 실측 없음. 가설 카드 O2(모바일 한 점 보기에서 보고도 담지 않음)는 연습용 가정</td></tr>
	<tr><td>가능한 설명</td><td>용량이 설명 문장 안에만 있음 / 가격 부담 / 다른 상품과 비교 중 · attention: 귀퉁이로 담는 방법을 모름 / 작품이 취향에 맞지 않음 / 로그인 요구에서 멈춤</td></tr>
	<tr><td>통제할 변경 하나</td><td>가격 바로 아래 '용량 300 mL' 한 줄 · attention: 담지 않은 작품의 한 점 보기 작품 정보 아래 [마이 어텐션에 담기] 글자 버튼(귀퉁이와 같은 동작), 기존 안내 한 줄은 B에서 버튼으로 대체</td></tr>
	<tr><td>A/B 안</td><td>A 현재 상세, B 용량 한 줄 · attention: A 현재 한 점 보기(귀퉁이 + 안내 한 줄), B 글자 버튼. 작품 이미지·구매 문의 버튼·배치는 동일</td></tr>
	<tr><td>성공 행동</td><td>배정 후 7일 안에 add_to_cart 고유 사용자 · attention: 배정 후 7일 안에 add_to_wishlist 고유 사용자</td></tr>
	</table>
	- 가설(attention): 한 점 보기를 연 사용자에게 담는 방법을 글자 버튼으로 보여 주면, 귀퉁이를 담기 버튼으로 알아보지 못하는 문제가 줄어 마이 어텐션 담기 사용자 비율이 늘 것이다(목표 가설, 검증 전)
	- 실행 조건: 실측 Clarity(screen=home) 열 지도에서 귀퉁이 클릭이 드물고, 한 점 보기 → 담기율이 낮게 확인될 때만 실험 시작. 확인 전에는 관찰 근거 미확인
## ④ 실험 설계서 (미션 04) {toggle="true"}
	<callout icon="🧪" color="blue_bg">
		attention 한 점 보기 담기 버튼 A/B. 수치는 모두 목표 가설, 검증 전. 현재 유입으로는 모집 기간이 길어 유입 확보 후 시작
	</callout>
	<table header-row="true">
	<tr><td>구분 · 항목</td><td>attention 실험 설계</td></tr>
	<tr><td>문제·근거·가설</td><td>교안 합성 퍼널에서 상세 → 담기 36.4%(78/214), 모바일 27.5%(36/131). attention 같은 구간(한 점 보기 → 담기)은 실측 미확인. 담는 방법을 글자 버튼으로 보이면 담기 사용자 비율이 늘 것으로 가정</td></tr>
	<tr><td>방법과 대상</td><td>사용자 단위 무작위 A/B, 담지 않은 작품의 한 점 보기를 처음 연 고유 사용자 1:1 배정, 재방문 시 같은 군 유지. A 현재(귀퉁이 + 안내 한 줄), B [마이 어텐션에 담기] 글자 버튼. 로그인 전 사용자 포함(누르면 로그인 화면)</td></tr>
	<tr><td>주지표와 데이터</td><td>배정 후 7일 안에 add_to_wishlist 고유 사용자 ÷ 해당 군 배정 고유 사용자. 배정 ID·군(새 이벤트 experiment_exposure), add_to_wishlist, is_test=false만</td></tr>
	<tr><td>가드레일과 데이터</td><td>① 담기 취소율: 담은 뒤 24시간 안에 remove_from_wishlist가 있는 사용자 ÷ 배정 사용자, A보다 2%p 넘게 늘면 멈춤 ② 구매 문의 클릭률: inquire_purchase 사용자 ÷ 배정 사용자, A보다 2%p 넘게 줄면 멈추고 검토(버튼이 구매 문의 시선을 뺏는지)</td></tr>
	<tr><td>표본과 기간</td><td>현재 10% → 목표 20%(+10%p) 가정 시 그룹당 199명(합계 398명), 유의수준 5%·검정력 80%. 하루 한 점 보기 도달 사용자 4명 가정(최근 7일 활성 사용자 26명, 테스트 포함) 시 모집 약 100일 → 유입 채널(인스타·초대 링크) 가동 후 하루 도달 인원을 다시 재고 시작. 마지막 배정 후 7일 관찰</td></tr>
	<tr><td>QA</td><td>배정 저장(localStorage)·재방문 같은 군, experiment_exposure 1회, B 버튼 클릭 시 add_to_wishlist 1회·ui_from=one_view, 로그인 전 클릭 → 로그인 후 담기 유지, 375px 가로 스크롤 없음, is_test 제외, 배정 비율 1:1 이상 여부 매일 확인</td></tr>
	<tr><td>판정</td><td>목표 인원을 채운 뒤 A/B 결과 판독 계산기가 '유의함'이고 가드레일이 허용 범위 안이면 B 확대 검토. 가드레일 악화·추적 이상 시 수정·중단. 목표 인원 미달이거나 '유의하다고 보기 어려움'이면 보류. +10%p는 판정선이 아니라 인원 계산에 쓴 목표 차이</td></tr>
	</table>
	**표본 계산 검산**
	- 교안 예시 18.5% → 28.5%: 그룹당 282명(정규 근사 계산, 교안 계산기 283명과 1명 차이는 반올림)
	- 교안 예시 +5%p(18.5% → 23.5%): 그룹당 1,041명
	- attention 10% → 15%(+5%p): 그룹당 686명 · 유입이 적을수록 작은 차이를 확인하기 어려움
	**AI 검토 (수정할 문장 / 이유 / 확인할 근거)**
	<table header-row="true">
	<tr><td>구분 · 수정할 문장</td><td>이유 · 확인할 근거</td></tr>
	<tr><td>현재 10% → 목표 20%</td><td>attention 현재값이 실측이 아님 · 실제 사이트 4주 데이터의 한 점 보기 → 담기 고유 사용자 비율</td></tr>
	<tr><td>하루 4명</td><td>최근 7일 활성 사용자 26명에 테스트가 섞임 · is_test 제외 후 한 점 보기 도달 고유 사용자</td></tr>
	<tr><td>experiment_exposure</td><td>아직 사이트에 없는 이벤트 · 구현 후 GA4 실시간 수신 확인</td></tr>
	<tr><td>관찰 근거 O2</td><td>연습용 가정 카드 · Clarity screen=home 열 지도·녹화에서 귀퉁이 클릭 빈도</td></tr>
	</table>
	**판정 연습**
	- 사흘 뒤 A 5/30, B 8/30(+10%p): 보류. 그룹당 30명은 목표 199명(attention) · 283명(교안)의 일부이고 계산기 결과도 '유의하다고 보기 어려움'. 배정·수집을 점검하고 인원을 더 모음
## ⑤ 측정 오류 수정 기록 (2026-12-24) {toggle="true"}
	<callout icon="🛠️" color="blue_bg">
		실측 퍼널 전에 데이터 오염 원인 3건 수정 · 사이트 커밋 774eb4e · GTM 버전 11 게시
	</callout>
	<table header-row="true">
	<tr><td>구분 · 오류</td><td>원인 → 수정 · 확인</td></tr>
	<tr><td>유입 출처 덮어쓰기</td><td>GA4 이벤트 태그가 매개변수 source를 보내 세션 소스가 home·recommend·custom으로 기록, Unassigned 8세션 발생 → 매개변수 이름 ui_from(GTM 데이터 영역 변수 DLV - ui_from, GA4 맞춤 측정기준 '이벤트 위치' 추가) · 실제 사이트 전송 요청에서 ep.ui_from=low 확인, ep.source 없음</td></tr>
	<tr><td>미리보기 주소 수집</td><td>Vercel 미리보기 주소 방문이 Clarity 녹화 21건 중 11건 → GTM을 실제 주소(attention-mvp-seven.vercel.app)에서만 실행 · 로컬에서 GTM 미실행, 실제 사이트에서 실행 확인</td></tr>
	<tr><td>Clarity 화면 구분 불가</td><td>해시 화면이 모두 주소 '/'로 묶여 열 지도에 여러 화면이 섞임 → 화면 전환마다 Clarity 맞춤 태그 screen(home·taste·artist·privacy 등) 전송 · 로컬에서 전송 확인, Clarity 필터 반영은 30분~2시간 뒤 확인</td></tr>
	</table>
## ⑥ 확인하지 못한 부분 {toggle="true"}
	- attention 실측 퍼널·기기별 전환율: 측정 오류 수정 후 데이터 없음
	- Clarity 맞춤 태그 screen의 필터 반영과, 태그가 화면 전환 뒤 새 페이지에 붙는지 여부
	- 2026-12-24 이전 GA4 데이터의 유입 출처는 수정되지 않음(소급 불가)
	**백로그 카드 3줄**
	1. 한 점 보기 [마이 어텐션에 담기] 글자 버튼에 대한 사용자 단위 A/B를 설계하고, 실측 전 측정 오류 3건을 수정·배포함.
	2. 합성 데이터에서 추천 상품 상세 → 담기 78/214(36.4%), 모바일 36/131(27.5%), 모바일 상세 방문의 19.7%가 용량 질문을 펼침.
	3. attention 실측 전환율·하루 도달 인원·배정 로깅은 미확인이라 유입 확보 후 실행 전에 점검함.
<span color="gray">출처: DAY 8 교안 · ga4_events_aimtoluv.csv(합성) · [GA4 attention 속성](https://analytics.google.com/analytics/web/#/a421343704p570715739/reports/intelligenthome) · [Microsoft Clarity attention](https://clarity.microsoft.com/projects/view/zu9q794d47/dashboard) · [attention-mvp 저장소](https://github.com/aaaxxxhhh/attention-mvp) · 작성 aaa.attn · 2026-12-24</span>

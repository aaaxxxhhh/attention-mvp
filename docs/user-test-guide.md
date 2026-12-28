<callout icon="📌" color="gray_bg">
	**요약** · attention 대면 사용자 테스트 진행안(2026-12-30~). 참여자가 링크로 직접 사이트를 쓰고(과제 수행), 이어서 인터뷰 진행. 고객(컬렉터) 흐름과 작가 흐름 두 가지. 과제마다 관찰 포인트와 연결 지표(GA4·Clarity), 가설(O2·O4·O6·H) 검증 질문 포함. 수치 기준은 모두 목표 가설, 검증 전.
</callout>
<table_of_contents/>
## ① 진행 개요 {toggle="true"}
	<callout icon="🗓️" color="blue_bg">
		1인 약 45분: 안내 5분 → 사전 질문 5분 → 과제 20분 → 사후 인터뷰 15분 · 참여자 7명 · 2026-12-30~
	</callout>
	<table header-row="true">
	<tr><td>구분 · 항목</td><td>내용</td></tr>
	<tr><td>목적</td><td>① 핵심 흐름(가입 → 취향 진단 → 추천 → 마이 어텐션 → 구매 문의, 작가 인터뷰 → 소개글)이 막힘 없이 되는지 확인 ② 관찰 가설 O2·O4·O6·H 검증 단서 수집</td></tr>
	<tr><td>참여자</td><td>7명. 고객(그림 구매·관심 경험자)과 작가(작품 판매 경험 또는 의향자) 모두 포함. 참여자별로 해당하는 흐름(고객 C1~C7 / 작가 C1 + A1~A3)을 진행하고, 시간이 남으면 다른 흐름도 진행. 동시 진행해도 AI 호출 한도(10분당 200회) 안</td></tr>
	<tr><td>테스트 링크</td><td>https://attention-mvp-seven.vercel.app/?utm_source=kakao&utm_medium=referral&utm_campaign=user_test_1230&utm_content=invite_tester</td></tr>
	<tr><td>준비물</td><td>참여자 본인 휴대폰 또는 노트북, 테스트 링크(UTM 포함), 관찰 기록지, 녹음 동의(구두)</td></tr>
	<tr><td>진행자 원칙</td><td>도와주지 않기(막히면 "어떻게 하실 것 같아요?"), 생각을 소리 내 말해 달라고 요청, 칭찬·유도 질문 금지</td></tr>
	<tr><td>로그인 순서</td><td>고객·작가 모두 C1(가입·로그인)부터 진행. 로그인한 상태에서만 취향 진단·인터뷰 기록이 계정에 저장됨</td></tr>
	<tr><td>데이터 확인</td><td>GA4 실시간·트래픽 획득(캠페인 user_test_1230), Clarity 녹화(screen 태그), Firebase 콘솔(가입·담기·알림 신청·인터뷰 기록)</td></tr>
	</table>
## ② 시작 안내 (진행자 대본) {toggle="true"}
	- 오늘은 attention이라는 그림 추천 서비스를 써 보시고 의견을 듣는 자리예요. 서비스를 평가하는 자리이지, 참여자님을 평가하는 자리가 아니에요.
	- 쓰시면서 드는 생각을 소리 내 말씀해 주세요. "이게 뭐지?", "여기 누르면 되나?" 같은 말도 큰 도움이 돼요.
	- 화면 사용 기록은 서비스 개선 목적으로만 보고, 인터뷰 내용은 이름 없이 정리해요. 녹음해도 괜찮으실까요?
	- 지금 보이는 작품과 작가는 예시 데이터예요. 실제 구매는 이뤄지지 않아요.
## ③ 사전 질문 {toggle="true"}
	<table header-row="true">
	<tr><td>구분 · 대상</td><td>질문</td></tr>
	<tr><td>고객</td><td>1) 최근 1년 안에 그림·판화·사진 작품을 사거나 사려고 알아본 적이 있나요? 2) 작품은 주로 어디서 찾아보세요?(전시·온라인 몰·인스타그램 등) 3) 살까 말까 망설였던 순간이 있다면, 무엇 때문이었나요? 4) 집이나 작업실 어디에 두고 싶으세요?</td></tr>
	<tr><td>작가</td><td>1) 지금 작품은 어디서 어떻게 판매하세요? 2) 작품 소개글이나 작가 노트는 누가 어떻게 쓰나요? 3) 소개글을 쓸 때 가장 어려운 점은 무엇인가요? 4) 고객에게 꼭 전하고 싶은 작품 이야기는 무엇인가요?</td></tr>
	</table>
## ④ 과제 · 고객 흐름 {toggle="true"}
	<callout icon="🧭" color="blue_bg">
		과제 문장은 그대로 읽어 주고, 화면 위치나 버튼 이름은 알려 주지 않음
	</callout>
	<table header-row="true">
	<tr><td>구분 · 과제(읽어 줄 문장)</td><td>관찰 포인트 · 성공 기준 · 연결 지표</td></tr>
	<tr><td>C1 "이 서비스에 가입하고 로그인해 주세요."</td><td>가입 화면을 찾는 경로, 동의 항목에서 멈추는지 · 3분 안에 가입 완료 · sign_up, Firebase users</td></tr>
	<tr><td>C2 "마음에 드는 작품 하나를 크게 봐 주세요."</td><td>작품을 바로 누르는지, 여러 번 누르는지(O1) · 한 점 보기 열기 · view_item(home_*)</td></tr>
	<tr><td>C3 "그 작품을 나중에 다시 볼 수 있게 모아 두세요."</td><td>오른쪽 위 귀퉁이를 찾는지, 안내 문구를 읽는지(O2) · 도움 없이 담기 · add_to_wishlist, Clarity 귀퉁이 클릭</td></tr>
	<tr><td>C4 "내 취향에 맞는 작품을 추천받아 보세요."</td><td>작품 3점 고르기 이해, 대기 시간 반응(12/28 실측 약 1~4초), 추천 이유를 읽는지 · 추천 결과 확인 · prompt_submit → response_complete, latency</td></tr>
	<tr><td>C5 "추천이 마음에 들지 않으면 다시 받아 보세요."(자연스럽게 다시 받을 때만)</td><td>다시 받는 이유(O4) · prompt_regenerate</td></tr>
	<tr><td>C6 "모아 둔 작품을 우리 집 벽에 건 것처럼 보고, 액자를 바꿔 보세요."</td><td>마이 어텐션 ON·액자 커스텀 발견, 벽 색 선택 · my_attention_on, frame_customize</td></tr>
	<tr><td>C7 "이 작품을 사고 싶다면 어떻게 하시겠어요?"</td><td>구매 문의 버튼 발견, '준비 중' 안내에 대한 반응(H) · notify_signup, Firebase logs(notify)</td></tr>
	</table>
## ⑤ 과제 · 작가 흐름 {toggle="true"}
	<table header-row="true">
	<tr><td>구분 · 과제(읽어 줄 문장)</td><td>관찰 포인트 · 성공 기준 · 연결 지표</td></tr>
	<tr><td>A1 "작가로서 내 작품 하나를 소개하는 글을 만들어 보세요."</td><td>작가 메뉴 발견, 작품 정보 입력 · ai_feature_view(draft)</td></tr>
	<tr><td>A2 "질문에 편하게 답해 주세요."</td><td>꼬리 질문이 내 말을 잘 이어받는다고 느끼는지, 건너뛰는 순간(O6) · followup_view, question_skip</td></tr>
	<tr><td>A3 "소개글을 받아서 마음에 들게 고쳐 보세요."</td><td>초안이 내 말투·사실과 맞는지, 고친 부분 · response_complete, response_edit, ai_result_use, Firebase logs(interview)</td></tr>
	</table>
## ⑥ 과제 직후 질문 (과제마다) {toggle="true"}
	- 이 과제는 얼마나 쉬웠나요? 1(매우 어려움)~7(매우 쉬움)
	- 어디서 가장 헷갈렸나요? 그때 무엇을 기대했나요?
## ⑦ 사후 인터뷰 {toggle="true"}
	<table header-row="true">
	<tr><td>구분 · 주제</td><td>질문</td></tr>
	<tr><td>첫인상·가치</td><td>1) 이 서비스를 한 문장으로 설명한다면? 2) 기존에 작품을 찾던 방식과 비교해 무엇이 다른가요?</td></tr>
	<tr><td>추천 신뢰(고객)</td><td>3) 추천 이유가 납득됐나요? 어떤 문장이 그랬나요? 4) 추천 작품이 고른 작품과 이어진다고 느꼈나요?(O4)</td></tr>
	<tr><td>마이 어텐션(고객)</td><td>5) 담기 방법을 바로 알았나요?(O2) 6) 내 화면에 작품을 띄워 보는 기능을 실제로 쓸 것 같나요? 언제?</td></tr>
	<tr><td>구매 의향(고객, H)</td><td>7) 구매 문의가 아직 안 된다는 안내를 봤을 때 어땠나요? 8) 구매 기능이 없어도 다시 들어올 이유가 있나요? 9) 이 작품들의 가격대는 어떻게 느껴지나요?</td></tr>
	<tr><td>소개글(작가)</td><td>10) 초안이 내가 한 말로 쓰였다고 느꼈나요? 11) 꼬리 질문 중 좋았던 질문, 불편했던 질문은? 12) 이 소개글을 실제 판매 페이지에 쓸 수 있을까요?</td></tr>
	<tr><td>재방문·추천</td><td>13) 다음 주에 다시 들어온다면 무엇을 하러 오시겠어요? 14) 주변에 이 서비스를 알려 줄 사람이 떠오르나요? 누구인가요?</td></tr>
	<tr><td>마무리</td><td>15) 하나만 바꿀 수 있다면 무엇을 바꾸고 싶나요?</td></tr>
	</table>
## ⑧ 관찰 기록지 {toggle="true"}
	<table header-row="true">
	<tr><td>구분 · 칸</td><td>작성</td></tr>
	<tr><td>참여자 번호 · 유형 · 기기</td><td>P1 · 고객/작가 · 모바일/PC</td></tr>
	<tr><td>과제별 성공 여부 · 걸린 시간 · 쉬움 점수(1~7)</td><td>C1~C7 / A1~A3</td></tr>
	<tr><td>막힌 장면(화면·행동·참여자 발언 원문)</td><td></td></tr>
	<tr><td>가설 단서(O2·O4·O6·H)</td><td>본 사실과 해석을 나눠 기록</td></tr>
	<tr><td>인상적인 발언(원문)</td><td></td></tr>
	</table>
<span color="gray">출처: attention 행동 관찰 가설 O1~O6·H(2026-12-23 Clarity 연결 상태 Ⅲ장) · attention GA4 이벤트(app.js) · 작성 aaa.attn · 2026-12-28</span>

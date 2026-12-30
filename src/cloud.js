/* attention 클라우드 저장(Firebase 로그인 + Firestore) · 사용자 테스트용
   - firebase-config.js에 설정값이 있을 때만 켜짐. 없으면 window.cloud.ok = false → 기존 체험 로그인으로 동작
   - 저장 위치: users/{uid}(이메일·동의·담은 작품·액자 설정·알림 신청), users/{uid}/logs(취향 진단·작가 인터뷰 기록)
   - 보안 규칙(firestore.rules): 로그인한 본인 문서만 읽고 쓸 수 있음 */
(function () {
  const cfg = window.ATTN_FB;
  const ok = !!(cfg && cfg.apiKey && window.firebase);
  let auth = null, db = null;
  if (ok) {
    try { firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.firestore(); } catch (e) { console.warn('[cloud] init', e); }
  }
  const ready = !!(auth && db);
  const ts = () => firebase.firestore.FieldValue.serverTimestamp();
  const me = () => (auth && auth.currentUser) || null;
  const userDoc = () => db.doc('users/' + me().uid);
  // 화면에 보여 줄 오류 문구(사용자 관점)
  const MSG = {
    'auth/email-already-in-use': '이미 가입한 이메일이에요. 로그인해 주세요.',
    'auth/invalid-email': '이메일 주소를 다시 확인해 주세요.',
    'auth/weak-password': '비밀번호를 더 길게 만들어 주세요.',
    'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않아요.',
    'auth/wrong-password': '이메일 또는 비밀번호가 맞지 않아요.',
    'auth/user-not-found': '이메일 또는 비밀번호가 맞지 않아요.',
    'auth/too-many-requests': '시도가 많아 잠시 막혔어요. 잠시 후 다시 해 주세요.',
    'auth/network-request-failed': '인터넷 연결을 확인하고 다시 해 주세요.'
  };
  const errText = (e) => MSG[e && e.code] || '잠시 문제가 생겼어요. 다시 해 주세요.';

  window.cloud = {
    ok: ready,
    errText,
    onAuth(cb) { if (ready) auth.onAuthStateChanged(cb); },
    email() { const u = me(); return u ? u.email : null; },
    async token() { const u = me(); return u ? u.getIdToken() : null; }, // 서버 확인용(작품 이미지 저장)
    async signUp(email, pw, profile) {
      const c = await auth.createUserWithEmailAndPassword(email, pw);
      await db.doc('users/' + c.user.uid).set({ email, ...profile, saved: [], presets: {}, inq: [], createdAt: ts(), updatedAt: ts() }, { merge: true });
      return c.user;
    },
    signIn: (email, pw) => auth.signInWithEmailAndPassword(email, pw),
    signOut: () => (ready ? auth.signOut() : Promise.resolve()),
    async load() {
      if (!ready || !me()) return null;
      const s = await userDoc().get();
      return s.exists ? s.data() : {};
    },
    // 실패해도 화면 동작은 막지 않음(콘솔에만 남김)
    save(fields) {
      if (!ready || !me()) return Promise.resolve();
      return userDoc().set({ ...fields, updatedAt: ts() }, { merge: true }).catch((e) => console.warn('[cloud] save', e));
    },
    log(kind, data) {
      if (!ready || !me()) return Promise.resolve();
      return userDoc().collection('logs').add({ kind, ...data, at: ts(), page: location.hash || '#/' }).catch((e) => console.warn('[cloud] log', e));
    }
  };
})();

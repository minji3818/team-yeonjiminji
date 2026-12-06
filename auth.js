/* =========================================================
   auth.js : 회원가입 / 로그인 / 로그아웃 기능
   ---------------------------------------------------------
   🔗 로그인 공유 원리
   메인(index.html) · 공구(groupbuy.html) · 나눔(share.html) · login.html 이
   모두 이 auth.js 하나를 불러와요. 로그인하면 'sunny_currentUser' 라는 이름으로
   브라우저에 저장되고, 모든 페이지가 같은 이름을 읽어서 → 어디서 로그인해도 다 인식돼요!
   각 페이지에 필요한 건 딱 2줄:
     1) 상단 메뉴 안에   <div id="user-area"></div>
     2) </body> 바로 위에 <script src="auth.js"></script>
   ---------------------------------------------------------
   ⚠️ 꼭 알아두기
   이 사이트는 HTML/CSS/JS만 있는 "정적 사이트"라서 서버(DB)가 없어요.
   그래서 회원 정보를 브라우저의 localStorage(브라우저 안의 작은 저장공간)에 저장해요.
   - 같은 컴퓨터 + 같은 브라우저에서만 로그인 정보가 남아요.
   - 다른 사람 컴퓨터에서는 내 계정이 보이지 않아요.
   - 비밀번호가 암호화되지 않으니, 진짜 쓰는 비밀번호는 넣지 마세요!
   (과제용 "로그인 흉내" 기능이라고 생각하면 돼요.)
   ========================================================= */

// localStorage에 저장할 때 쓰는 이름(키)
const USERS_KEY = 'sunny_users';        // 가입한 회원 목록
const CURRENT_KEY = 'sunny_currentUser'; // 지금 로그인한 사람의 아이디

/* 회원 목록 가져오기
   저장된 모양 예시: { "minji": { password: "1234", nickname: "민지" } } */
function getUsers() {
  const saved = localStorage.getItem(USERS_KEY);
  // 저장된 게 없으면 빈 객체 {} 를 돌려줘요
  return saved ? JSON.parse(saved) : {};
}

// 회원 목록 저장하기 (객체 → 글자로 바꿔서 저장)
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/* 회원가입
   성공하면 { ok: true }, 실패하면 { ok: false, message: '이유' } 를 돌려줘요 */
function signup(id, password, nickname) {
  if (!id || !password || !nickname) {
    return { ok: false, message: '모든 칸을 채워주세요.' };
  }
  if (password.length < 4) {
    return { ok: false, message: '비밀번호는 4글자 이상으로 해주세요.' };
  }

  const users = getUsers();
  if (users[id]) {
    return { ok: false, message: '이미 있는 아이디예요. 다른 아이디를 써주세요.' };
  }

  users[id] = { password: password, nickname: nickname };
  saveUsers(users);
  return { ok: true };
}

// 로그인
function login(id, password) {
  const users = getUsers();
  const user = users[id];

  if (!user || user.password !== password) {
    return { ok: false, message: '아이디 또는 비밀번호가 맞지 않아요.' };
  }

  localStorage.setItem(CURRENT_KEY, id); // 로그인한 사람 기억하기
  return { ok: true };
}

// 로그아웃
// (메인·공구·나눔 어디서 로그아웃해도 지금 페이지에 그대로 있어요)
function logout() {
  localStorage.removeItem(CURRENT_KEY);
  location.reload(); // 지금 페이지를 새로고침해서 '로그아웃 상태'로 보여줘요
}

/* 로그인이 꼭 필요한 버튼에서 쓰기 (나눔 글쓰기, 공구 열기 등)
   - 로그인했으면 { id, nickname } 을 돌려줘요
   - 안 했으면 구석 로그인 창을 열고 null 을 돌려줘요
   사용 예)  const user = requireLogin();
            if (!user) return;   // 로그인 안 했으면 여기서 멈춤 */
function requireLogin() {
  const user = getCurrentUser();
  if (!user) openAuthPanel();
  return user;
}

/* 지금 로그인한 사람 정보 가져오기
   로그인 안 했으면 null, 했으면 { id, nickname } */
function getCurrentUser() {
  const id = localStorage.getItem(CURRENT_KEY);
  if (!id) return null;

  const user = getUsers()[id];
  if (!user) return null;

  return { id: id, nickname: user.nickname };
}

/* =========================================================
   🔑 구석 로그인 창 (모든 페이지 공통)
   ---------------------------------------------------------
   - 화면 오른쪽 아래 구석에 항상 [🔑 로그인] 버튼이 떠 있어요.
   - 누르면 작은 창이 열려서, 페이지 이동 없이 바로 로그인/회원가입 가능!
   - 로그인하면 "○○님" + [로그아웃] 으로 바뀌어요.
   - 상단 메뉴의 [로그인] 버튼을 눌러도 같은 창이 열려요.
   auth.js만 불러오면 어느 페이지든 자동으로 생겨요. (CSS도 여기서 넣어줘요)
   ========================================================= */

// 구석 창 디자인 (style.css의 색깔 변수를 써요)
const AUTH_WIDGET_CSS = `
#auth-widget { position: fixed; right: 18px; bottom: 18px; z-index: 1000; font-family: inherit; }
#auth-widget .aw-toggle {
  background: var(--yellow, #ffcd38); color: var(--brown, #5c3d1e); border: none;
  border-radius: 999px; padding: 10px 16px; font-size: 0.95rem; cursor: pointer;
  box-shadow: var(--shadow, 0 6px 18px rgba(0,0,0,.15)); font-family: inherit;
}
#auth-widget .aw-toggle:hover { background: var(--orange, #f59e2b); }
#auth-widget .aw-panel {
  position: absolute; right: 0; bottom: 52px; width: 260px; background: #fff;
  border-radius: 16px; padding: 16px; box-shadow: var(--shadow, 0 6px 18px rgba(0,0,0,.15));
  color: var(--brown, #5c3d1e);
}
#auth-widget .aw-panel[hidden] { display: none; }
#auth-widget .aw-tabs { display: flex; gap: 6px; margin-bottom: 10px; }
#auth-widget .aw-tabs button {
  flex: 1; padding: 6px; border: none; border-radius: 8px; cursor: pointer;
  background: var(--yellow-soft, #ffe8a3); color: inherit; font-family: inherit;
}
#auth-widget .aw-tabs button.active { background: var(--yellow, #ffcd38); font-weight: bold; }
#auth-widget input {
  width: 100%; box-sizing: border-box; margin: 4px 0; padding: 8px 10px;
  border: 1.5px solid var(--yellow-soft, #ffe8a3); border-radius: 8px; font-family: inherit;
}
#auth-widget input:focus { outline: none; border-color: var(--yellow, #ffcd38); }
#auth-widget .aw-submit {
  width: 100%; margin-top: 8px; padding: 8px; border: none; border-radius: 8px; cursor: pointer;
  background: var(--yellow, #ffcd38); color: inherit; font-family: inherit; font-size: 0.95rem;
}
#auth-widget .aw-msg { min-height: 1.2em; margin: 8px 0 0; font-size: 0.85rem; text-align: center; }
#auth-widget .aw-msg.error { color: #c0392b; }
#auth-widget .aw-msg.success { color: #2e8b57; }
#auth-widget .aw-note { font-size: 0.75rem; color: var(--brown-light, #8a6a48); margin: 8px 0 0; }
`;

// 구석 창 만들기 (페이지마다 한 번만)
function buildAuthWidget() {
  if (document.getElementById('auth-widget')) return;

  const style = document.createElement('style');
  style.textContent = AUTH_WIDGET_CSS;
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.id = 'auth-widget';
  box.innerHTML =
    '<button type="button" class="aw-toggle" id="aw-toggle"></button>' +
    '<div class="aw-panel" id="aw-panel" hidden>' +
      '<div class="aw-tabs">' +
        '<button type="button" data-tab="login" class="active">로그인</button>' +
        '<button type="button" data-tab="signup">회원가입</button>' +
      '</div>' +
      '<form id="aw-login">' +
        '<input id="aw-login-id" placeholder="아이디" autocomplete="username">' +
        '<input id="aw-login-pw" type="password" placeholder="비밀번호" autocomplete="current-password">' +
        '<button type="submit" class="aw-submit">로그인</button>' +
      '</form>' +
      '<form id="aw-signup" hidden>' +
        '<input id="aw-signup-id" placeholder="아이디">' +
        '<input id="aw-signup-nick" placeholder="닉네임">' +
        '<input id="aw-signup-pw" type="password" placeholder="비밀번호 (4글자 이상)" autocomplete="new-password">' +
        '<button type="submit" class="aw-submit">가입하기</button>' +
      '</form>' +
      '<p class="aw-msg" id="aw-msg"></p>' +
      '<p class="aw-note">※ 과제용이라 이 브라우저에만 저장돼요. 진짜 비밀번호는 쓰지 마세요!</p>' +
    '</div>';
  document.body.appendChild(box);

  const panel = document.getElementById('aw-panel');
  const msg = document.getElementById('aw-msg');
  function say(text, type) { msg.textContent = text; msg.className = 'aw-msg ' + (type || ''); }

  // 탭 바꾸기
  box.querySelectorAll('.aw-tabs button').forEach(function (tab) {
    tab.addEventListener('click', function () { switchAuthTab(tab.dataset.tab); say(''); });
  });

  // 구석 버튼: 로그인 안 했으면 창 열고 닫기
  document.getElementById('aw-toggle').addEventListener('click', function () {
    if (getCurrentUser()) return;            // 로그인 상태면 아무것도 안 함
    panel.hidden ? openAuthPanel() : (panel.hidden = true);
  });

  // 로그인
  document.getElementById('aw-login').addEventListener('submit', function (e) {
    e.preventDefault();
    const result = login(document.getElementById('aw-login-id').value.trim(),
                         document.getElementById('aw-login-pw').value);
    if (!result.ok) return say(result.message, 'error');
    say('로그인 성공! 🌻', 'success');
    setTimeout(function () { location.reload(); }, 500); // 지금 페이지 그대로 새로고침
  });

  // 회원가입 → 바로 로그인까지
  document.getElementById('aw-signup').addEventListener('submit', function (e) {
    e.preventDefault();
    const id = document.getElementById('aw-signup-id').value.trim();
    const pw = document.getElementById('aw-signup-pw').value;
    const nick = document.getElementById('aw-signup-nick').value.trim();
    const result = signup(id, pw, nick);
    if (!result.ok) return say(result.message, 'error');
    login(id, pw);
    say('가입 완료! 바로 로그인했어요 😊', 'success');
    setTimeout(function () { location.reload(); }, 600);
  });
}

function switchAuthTab(name) {
  const isLogin = name !== 'signup';
  document.getElementById('aw-login').hidden = !isLogin;
  document.getElementById('aw-signup').hidden = isLogin;
  document.querySelectorAll('#auth-widget .aw-tabs button').forEach(function (b) {
    b.classList.toggle('active', b.dataset.tab === (isLogin ? 'login' : 'signup'));
  });
}

// 다른 파일(예: groupbuy.js)에서도 부를 수 있어요: openAuthPanel() / openAuthPanel('signup')
function openAuthPanel(tab) {
  buildAuthWidget();
  switchAuthTab(tab || 'login');
  document.getElementById('aw-panel').hidden = false;
  const first = document.getElementById(tab === 'signup' ? 'aw-signup-id' : 'aw-login-id');
  if (first) first.focus();
}

/* 로그인 상태 보여주기
   - 상단 메뉴 오른쪽(#user-area): 로그인 전 [로그인] 버튼 / 후 "○○님 반가워요!" + [로그아웃]
   - 오른쪽 아래 구석 버튼: 로그인 전 "🔑 로그인" / 후 "🌻 ○○님" */
function showUserArea() {
  buildAuthWidget();
  const user = getCurrentUser();

  const toggle = document.getElementById('aw-toggle');
  toggle.textContent = user ? '🌻 ' + user.nickname + '님' : '🔑 로그인 / 회원가입';
  toggle.title = user ? '로그인 중이에요' : '눌러서 바로 로그인하세요';

  const area = document.getElementById('user-area');
  if (!area) return; // 이 페이지에 #user-area가 없으면 구석 창만 써요

  if (user) {
    area.innerHTML =
      '<span>🌻 ' + user.nickname + '님 반가워요!</span>' +
      '<button class="btn" onclick="logout()">로그아웃</button>';
  } else {
    // 상단 [로그인] 버튼도 페이지 이동 대신 구석 창을 열어요
    area.innerHTML = '<button type="button" class="btn" onclick="openAuthPanel()">로그인</button>';
  }
}

// 다른 탭(예: 메인 탭)에서 로그인/로그아웃하면 이 탭도 바로 바뀌게 해요
window.addEventListener('storage', function (e) {
  if (e.key === CURRENT_KEY || e.key === USERS_KEY) location.reload();
});

// 페이지가 다 열리면 자동으로 로그인 상태를 표시해요
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', showUserArea);
} else {
  showUserArea();
}

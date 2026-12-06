/* =========================================================
   groupbuy.js : 공동구매 등록 / 목록 / 참여 기능
   ---------------------------------------------------------
   흐름
   1) 로그인한 사람이 [+ 공구 열기]로 품목·개수·가격·인원·마감일을 등록
   2) 등록된 공구가 카드로 목록에 보임
   3) 다른 사람이 카드에서 [참여하기]를 누르면 인원이 1명씩 늘어남
   4) 인원이 다 차거나 마감일이 지나면 "마감"
   데이터는 auth.js와 마찬가지로 브라우저 localStorage에 저장돼요.
   ========================================================= */

const GB_KEY = 'sunny_groupbuys'; // 공구 목록을 저장하는 이름(키)

/* 공구 1개는 이런 모양으로 저장돼요
   {
     id: 1732930000000,        // 고유 번호 (등록한 시각)
     title: '제주 감귤 10kg',
     quantity: 40,             // 전체 개수
     price: 32000,             // 전체 가격
     maxPeople: 4,             // 모집 인원 (개설자 포함)
     deadline: '2026-12-05',   // 마감일
     desc: '학생회관 앞에서 나눠요',
     host: 'minji',            // 연 사람 아이디
     hostNick: '민지',
     participants: [ { id: 'minji', nickname: '민지' }, ... ]
   } */

// ---------- 저장 / 불러오기 ----------
function getGroupBuys() {
  const saved = localStorage.getItem(GB_KEY);
  if (!saved) return [];
  try {
    return JSON.parse(saved);
  } catch (e) {
    // 저장된 값이 깨져 있으면 페이지 전체가 멈추지 않게 빈 목록으로 시작해요
    console.error('공구 목록을 읽지 못했어요:', e);
    return [];
  }
}

function saveGroupBuys(list) {
  localStorage.setItem(GB_KEY, JSON.stringify(list));
}

// ---------- 작은 도우미 함수들 ----------

// 오늘 날짜를 '2026-11-30' 모양 글자로
function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + month + '-' + day;
}

// 마감일까지 남은 날 수 (오늘이 마감일이면 0)
function daysLeft(deadline) {
  const oneDay = 1000 * 60 * 60 * 24;
  const diff = new Date(deadline) - new Date(todayString());
  return Math.round(diff / oneDay);
}

// 숫자에 쉼표 넣기: 32000 → 32,000
function won(number) {
  return Math.round(number).toLocaleString('ko-KR');
}

/* 사용자가 쓴 글자를 화면에 안전하게 넣기
   (<script> 같은 글자를 쓰면 코드로 실행되는 걸 막아줘요) */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 마감 여부: 인원이 다 찼거나, 마감일이 지났으면 true
function isClosed(gb) {
  return gb.participants.length >= gb.maxPeople || daysLeft(gb.deadline) < 0;
}

// 이 사람이 이미 참여했는지
function hasJoined(gb, userId) {
  return gb.participants.some(function (p) { return p.id === userId; });
}

// [+ 공구 열기] 버튼 아래에 안내 문구 보여주기 (html 사용)
function showOpenMessage(html) {
  const box = document.getElementById('open-message');
  if (!box) return;
  box.innerHTML = html;
  box.className = html ? 'message error' : 'message';
}

/* 로그인 안 했으면 안내 문구를 보여주고 false, 로그인 했으면 true
   ⚠️ 예전에는 confirm() 창에서 [취소]를 누르거나 창이 막히면
      버튼이 "아무 반응 없는 것처럼" 보였어요. 이제는 화면에 직접 안내해요. */
function requireLogin() {
  // auth.js가 안 불러와졌으면(파일 없음/경로 틀림) 여기서 알려줘요
  if (typeof getCurrentUser !== 'function') {
    console.error('auth.js를 찾지 못했어요. groupbuy.html과 같은 폴더에 auth.js가 있는지 확인하세요.');
    showOpenMessage('auth.js 파일을 찾지 못했어요. groupbuy.html과 <b>같은 폴더</b>에 auth.js가 있는지 확인해 주세요.');
    return false;
  }
  if (getCurrentUser()) {
    showOpenMessage('');
    return true;
  }
  // 로그인 안 했으면 오른쪽 아래 로그인 창을 바로 열어줘요
  showOpenMessage('로그인이 필요해요. 오른쪽 아래 창에서 로그인해 주세요 👉');
  if (typeof openAuthPanel === 'function') openAuthPanel();
  return false;
}

// ---------- 등록 폼 ----------
const formSection = document.getElementById('form-section');
const form = document.getElementById('gb-form');
const formMessage = document.getElementById('form-message');
const preview = document.getElementById('gb-preview');

// 마감일은 오늘 이전 날짜를 못 고르게
document.getElementById('gb-deadline').min = todayString();

// [+ 공구 열기] 버튼
document.getElementById('open-form-btn').addEventListener('click', function () {
  if (!requireLogin()) return;
  formSection.classList.remove('hidden');
  formSection.scrollIntoView({ behavior: 'smooth' });
  document.getElementById('gb-title').focus(); // 바로 입력할 수 있게
});

// [취소] 버튼
document.getElementById('cancel-form-btn').addEventListener('click', function () {
  form.reset();
  preview.textContent = '';
  formMessage.textContent = '';
  formSection.classList.add('hidden');
});

// 개수/가격/인원을 입력할 때마다 1인당 가격 계산해서 보여주기
function updatePreview() {
  const quantity = Number(document.getElementById('gb-quantity').value);
  const price = Number(document.getElementById('gb-price').value);
  const people = Number(document.getElementById('gb-people').value);

  if (quantity > 0 && price >= 0 && people >= 2) {
    preview.textContent =
      '👉 1인당 약 ' + won(price / people) + '원 · ' +
      (Math.round((quantity / people) * 10) / 10) + '개씩 나눠 가져요';
  } else {
    preview.textContent = '';
  }
}
['gb-quantity', 'gb-price', 'gb-people'].forEach(function (id) {
  document.getElementById(id).addEventListener('input', updatePreview);
});

// [등록하기] 버튼
form.addEventListener('submit', function (event) {
  event.preventDefault(); // 새로고침 막기
  if (!requireLogin()) return;

  const user = getCurrentUser();
  const title = document.getElementById('gb-title').value.trim();
  const quantity = Number(document.getElementById('gb-quantity').value);
  const price = Number(document.getElementById('gb-price').value);
  const maxPeople = Number(document.getElementById('gb-people').value);
  const deadline = document.getElementById('gb-deadline').value;
  const desc = document.getElementById('gb-desc').value.trim();

  // 입력값 검사
  let error = '';
  if (!title) error = '품목 이름을 적어주세요.';
  else if (!(quantity >= 1)) error = '전체 개수는 1개 이상이어야 해요.';
  else if (!(price >= 0) || document.getElementById('gb-price').value === '') error = '전체 가격을 적어주세요.';
  else if (!(maxPeople >= 2)) error = '모집 인원은 나를 포함해 2명 이상이어야 해요.';
  else if (!deadline) error = '모집 마감일을 골라주세요.';
  else if (daysLeft(deadline) < 0) error = '마감일은 오늘 이후로 골라주세요.';

  if (error) {
    formMessage.textContent = error;
    formMessage.className = 'message error';
    return;
  }

  const newGb = {
    id: Date.now(),
    title: title,
    quantity: quantity,
    price: price,
    maxPeople: maxPeople,
    deadline: deadline,
    desc: desc,
    host: user.id,
    hostNick: user.nickname,
    participants: [{ id: user.id, nickname: user.nickname }] // 연 사람은 자동 참여
  };

  const list = getGroupBuys();
  list.unshift(newGb); // 새 공구를 맨 앞에
  saveGroupBuys(list);

  form.reset();
  preview.textContent = '';
  formMessage.textContent = '';
  formSection.classList.add('hidden');
  renderList();
  document.getElementById('gb-list').scrollIntoView({ behavior: 'smooth' });
});

// ---------- 참여 / 취소 / 삭제 ----------
function joinGroupBuy(id) {
  if (!requireLogin()) return;
  const user = getCurrentUser();
  const list = getGroupBuys();
  const gb = list.find(function (item) { return item.id === id; });

  if (!gb || isClosed(gb) || hasJoined(gb, user.id)) return;

  gb.participants.push({ id: user.id, nickname: user.nickname });
  saveGroupBuys(list);
  renderList();
}

function leaveGroupBuy(id) {
  const user = getCurrentUser();
  if (!user) return;
  const list = getGroupBuys();
  const gb = list.find(function (item) { return item.id === id; });
  if (!gb) return;

  // 나만 빼고 다시 저장
  gb.participants = gb.participants.filter(function (p) { return p.id !== user.id; });
  saveGroupBuys(list);
  renderList();
}

function deleteGroupBuy(id) {
  if (!confirm('이 공동구매를 삭제할까요? 되돌릴 수 없어요.')) return;
  const list = getGroupBuys().filter(function (item) { return item.id !== id; });
  saveGroupBuys(list);
  renderList();
}

// ---------- 목록 그리기 ----------
let currentFilter = 'all'; // 지금 고른 필터

// 필터 버튼 누르면 목록 다시 그리기
document.querySelectorAll('.gb-filters button').forEach(function (button) {
  button.addEventListener('click', function () {
    document.querySelectorAll('.gb-filters button').forEach(function (b) {
      b.classList.remove('active');
    });
    button.classList.add('active');
    currentFilter = button.dataset.filter;
    renderList();
  });
});

// 공구 1개를 카드 HTML로 만들기
function makeCard(gb, user) {
  const closed = isClosed(gb);
  const left = daysLeft(gb.deadline);
  const count = gb.participants.length;
  const percent = Math.min(100, (count / gb.maxPeople) * 100);
  const joined = user && hasJoined(gb, user.id);
  const isHost = user && user.id === gb.host;

  // 상태 뱃지
  let badge;
  if (closed) {
    badge = '<span class="badge closed">마감</span>';
  } else if (left <= 1) {
    badge = '<span class="badge soon">마감임박 ' + (left === 0 ? '오늘까지' : 'D-1') + '</span>';
  } else {
    badge = '<span class="badge">모집중 D-' + left + '</span>';
  }

  // 버튼: 상황에 따라 다르게
  let buttons = '';
  if (isHost) {
    buttons = '<button class="btn" disabled>내가 연 공구</button>' +
              '<button class="btn btn-delete" onclick="deleteGroupBuy(' + gb.id + ')">삭제</button>';
  } else if (joined) {
    buttons = closed
      ? '<button class="btn" disabled>참여 완료</button>'
      : '<button class="btn btn-outline" onclick="leaveGroupBuy(' + gb.id + ')">참여 취소</button>';
  } else {
    buttons = closed
      ? '<button class="btn" disabled>마감됐어요</button>'
      : '<button class="btn" onclick="joinGroupBuy(' + gb.id + ')">참여하기</button>';
  }

  // 참여자 닉네임 목록
  const names = gb.participants.map(function (p) { return escapeHtml(p.nickname); }).join(', ');

  return (
    '<article class="card gb-card' + (closed ? ' is-closed' : '') + '">' +
      badge +
      '<h3>' + escapeHtml(gb.title) + '</h3>' +
      '<div class="gb-price">1인당 ' + won(gb.price / gb.maxPeople) + '원</div>' +
      '<ul class="gb-info">' +
        '<li>📦 전체 ' + gb.quantity + '개 · ' + won(gb.price) + '원</li>' +
        '<li>🙋 1인당 ' + (Math.round((gb.quantity / gb.maxPeople) * 10) / 10) + '개</li>' +
        '<li>📅 마감 ' + gb.deadline + '</li>' +
        '<li>👑 개설자 ' + escapeHtml(gb.hostNick) + '</li>' +
      '</ul>' +
      (gb.desc ? '<p class="gb-desc">' + escapeHtml(gb.desc) + '</p>' : '') +
      '<div class="progress"><div class="progress-bar" style="width:' + percent + '%"></div></div>' +
      '<div class="gb-count">' + count + ' / ' + gb.maxPeople + '명 참여 <br><small>' + names + '</small></div>' +
      '<div class="gb-buttons">' + buttons + '</div>' +
    '</article>'
  );
}

function renderList() {
  const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  const listEl = document.getElementById('gb-list');

  // 필터에 맞는 공구만 고르기
  const list = getGroupBuys().filter(function (gb) {
    if (currentFilter === 'open') return !isClosed(gb);
    if (currentFilter === 'closed') return isClosed(gb);
    if (currentFilter === 'mine') return user && hasJoined(gb, user.id);
    return true; // 'all'
  });

  if (list.length === 0) {
    // 필터마다 다른 안내 문구
    let emptyText = '아직 공동구매가 없어요. 첫 공구를 열어보세요! 🛒';
    if (currentFilter === 'open') emptyText = '지금 모집 중인 공구가 없어요.';
    if (currentFilter === 'closed') emptyText = '마감된 공구가 없어요.';
    if (currentFilter === 'mine') emptyText = user ? '아직 참여한 공구가 없어요.' : '로그인하면 내가 참여한 공구를 볼 수 있어요.';
    listEl.innerHTML = '<p class="empty">' + emptyText + '</p>';
    return;
  }

  // 모집중인 공구가 위로, 마감된 공구는 아래로
  list.sort(function (a, b) { return isClosed(a) - isClosed(b); });

  listEl.innerHTML = list.map(function (gb) { return makeCard(gb, user); }).join('');
}

// 페이지가 열리면 목록 그리기
renderList();

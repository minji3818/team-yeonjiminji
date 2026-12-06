(function () {
  var KEY = 'haetsal-share-posts';
  var MINE = 'haetsal-share-mine';
  var NICK = 'haetsal-nick';
  var EMOJI = { '책': '📚', '옷': '👕', '생활용품': '🧺', '가전': '🔌', '기타': '🎁' };
  var STATUS = { open: '나눔 중', reserved: '예약 중', done: '나눔 완료' };

  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v || d; } catch (e) { return d; }
  }
  function write(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  var now = Date.now();
  var posts = read(KEY, null);
  if (!posts) {
    posts = [
      { id: 1, name: '햇살이', cat: '책', title: '경영학원론 교재', desc: '필기 조금 있어요. 학교 정문에서 드릴게요.', contact: '오픈채팅으로 연락 주세요', ts: now - 86400000, status: 'open',
        comments: [{ name: '노을', text: '저 주세요!', ts: now - 3600000, replies: [{ name: '햇살이', text: '네, 내일 정문에서 봐요!', ts: now - 1800000 }] }] },
      { id: 2, name: '달빛', cat: '생활용품', title: '미개봉 수건 3장', desc: '이사 선물로 받았는데 많아서 나눔해요.', contact: '', ts: now - 172800000, status: 'done', comments: [] }
    ];
  }
  // 예전에 저장된 글도 새 구조로 맞추기
  posts.forEach(function (p) {
    if (!p.status) p.status = p.done ? 'done' : 'open';
    p.comments.forEach(function (c) { if (!c.replies) c.replies = []; });
  });
  write(KEY, posts);

  var mine = read(MINE, []);
  var filter = 'all';
  var opened = {};
  var replying = {};

  var list = document.getElementById('post-list');
  var form = document.getElementById('post-form');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function day(ts) { var d = new Date(ts); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function btn(label, cls, onClick) {
    var b = el('button', 'btn btn-small ' + cls, label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  // 닉네임 + 글 입력칸이 있는 작은 폼 (신청, 답글 공용)
  function miniForm(placeholder, label, onSubmit) {
    var f = el('form', 'comment-form');
    var n = el('input'); n.placeholder = '닉네임'; n.maxLength = 12; n.required = true;
    n.value = read(NICK, ''); n.setAttribute('aria-label', '닉네임');
    var t = el('input'); t.placeholder = placeholder; t.maxLength = 60; t.required = true;
    t.setAttribute('aria-label', placeholder);
    var s = el('button', 'btn btn-small', label); s.type = 'submit';
    f.appendChild(n); f.appendChild(t); f.appendChild(s);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      write(NICK, n.value.trim());
      onSubmit(n.value.trim(), t.value.trim());
      write(KEY, posts);
      render();
    });
    return f;
  }

  function commentBox(p) {
    var box = el('div', 'comments');
    var isMine = mine.indexOf(p.id) !== -1;
    if (!p.comments.length) box.appendChild(el('p', 'empty', '아직 신청이 없어요.'));

    p.comments.forEach(function (c, i) {
      var item = el('div', 'comment-item');
      var row = el('p', 'comment');
      row.appendChild(el('strong', null, c.name));
      row.appendChild(document.createTextNode(' ' + c.text));
      if (p.status === 'reserved' && p.reservedIdx === i) row.appendChild(el('span', 'tag-reserved', '예약'));
      item.appendChild(row);

      c.replies.forEach(function (r) {
        var rr = el('p', 'reply');
        rr.appendChild(el('strong', null, r.name));
        rr.appendChild(document.createTextNode(' ' + r.text));
        item.appendChild(rr);
      });

      if (p.status !== 'done') {
        var acts = el('div', 'comment-actions');
        acts.appendChild(btn('답글', 'btn-link', function () {
          var k = p.id + '-' + i;
          replying[k] = !replying[k];
          render();
        }));
        if (isMine && p.status === 'open') {
          acts.appendChild(btn('이 분께 예약', 'btn-link', function () {
            p.status = 'reserved'; p.reservedIdx = i;
            write(KEY, posts); render();
          }));
        }
        item.appendChild(acts);
        if (replying[p.id + '-' + i]) {
          item.appendChild(miniForm('답글을 입력하세요', '등록', function (n, t) {
            c.replies.push({ name: n, text: t, ts: Date.now() });
          }));
        }
      }
      box.appendChild(item);
    });

    if (p.status !== 'done') {
      box.appendChild(miniForm('저 주세요!', '신청하기', function (n, t) {
        p.comments.push({ name: n, text: t, ts: Date.now(), replies: [] });
      }));
    }
    return box;
  }

  function card(p) {
    var c = el('article', 'card post' + (p.status === 'done' ? ' is-done' : '') + (p.status === 'reserved' ? ' is-reserved' : ''));
    var top = el('div', 'post-top');
    top.appendChild(el('span', 'emoji', EMOJI[p.cat] || '🎁'));
    top.appendChild(el('span', 'badge badge-' + p.status, STATUS[p.status]));
    c.appendChild(top);
    c.appendChild(el('h3', null, p.title));
    c.appendChild(el('p', 'post-desc', p.desc));
    if (p.contact) c.appendChild(el('p', 'post-contact', '연락: ' + p.contact));
    if (p.status === 'reserved' && p.comments[p.reservedIdx]) {
      c.appendChild(el('p', 'post-contact', '예약: ' + p.comments[p.reservedIdx].name + '님'));
    }
    c.appendChild(el('p', 'post-meta', p.name + ' · ' + p.cat + ' · ' + day(p.ts)));

    var actions = el('div', 'post-actions');
    var label = p.status === 'done' ? '신청 내역 ' : '저 주세요! ';
    actions.appendChild(btn(label + '(' + p.comments.length + ')', '', function () {
      opened[p.id] = !opened[p.id];
      render();
    }));
    if (mine.indexOf(p.id) !== -1) {
      if (p.status === 'reserved') actions.appendChild(btn('예약 취소', 'btn-outline', function () {
        p.status = 'open'; delete p.reservedIdx; write(KEY, posts); render();
      }));
      if (p.status !== 'done') actions.appendChild(btn('나눔 완료', 'btn-outline', function () {
        p.status = 'done'; write(KEY, posts); render();
      }));
      actions.appendChild(btn('삭제', 'btn-outline', function () {
        if (!confirm('이 글을 삭제할까요?')) return;
        posts = posts.filter(function (x) { return x.id !== p.id; });
        write(KEY, posts); render();
      }));
    }
    c.appendChild(actions);
    if (opened[p.id]) c.appendChild(commentBox(p));
    return c;
  }

  function render() {
    list.innerHTML = '';
    // '나눔 중' 필터에는 예약 중인 글도 함께 보여요
    var shown = posts.filter(function (p) { return filter === 'all' || (filter === 'done') === (p.status === 'done'); });
    if (!shown.length) list.appendChild(el('p', 'empty', '해당하는 글이 없어요. 첫 나눔 글을 올려보세요!'));
    shown.forEach(function (p) { list.appendChild(card(p)); });
  }

  document.getElementById('filters').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    filter = b.getAttribute('data-filter');
    document.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('active', x === b); });
    render();
  });

  document.getElementById('toggle-form').addEventListener('click', function () {
    form.classList.toggle('hidden');
    document.getElementById('f-name').value = read(NICK, '');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var id = Date.now();
    var name = document.getElementById('f-name').value.trim();
    posts.unshift({
      id: id, name: name,
      cat: document.getElementById('f-cat').value,
      title: document.getElementById('f-title').value.trim(),
      desc: document.getElementById('f-desc').value.trim(),
      contact: document.getElementById('f-contact').value.trim(),
      ts: id, status: 'open', comments: []
    });
    mine.push(id);
    write(KEY, posts); write(MINE, mine); write(NICK, name);
    form.reset();
    form.classList.add('hidden');
    render();
  });

  render();
})();

{
'use strict';
const { glyph, judge } = Strokes, { COURSES, NAMES } = Content;
const app = document.getElementById('app'), live = document.getElementById('live');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PICTURE = { 모자: '🧢', 기차: '🚂', 고구마: '🍠', 까치: '🐦‍⬛', 시계: '⏰', 낚시: '🎣', 볶음밥: '🍳', 떡볶이: '🍢', 닭장: '🐔', 여덟: '8️⃣', 나무: '🌳', 오리: '🦆', 포도: '🍇', 바다: '🌊', 나비: '🦋', 토끼: '🐰', 사과: '🍎', 의자: '🪑', 돼지: '🐷', 카메라: '📷', 가방: '🎒', 연필: '✏️', 우산: '☂️', 신발: '👟', 수박: '🍉', 자동차: '🚗', 무지개: '🌈', 강아지: '🐶', 선생님: '🧑‍🏫' };

// ---------- 기록: 이 기기의 브라우저에만 저장하고 학생별로 나눈다 ----------
const KEY = 'charye.v2', SEAT = 'charye.now';
const read = (box, k) => { try { return JSON.parse(box().getItem(k)); } catch { return null; } };
const write = (box, k, v) => { try { v === null ? box().removeItem(k) : box().setItem(k, JSON.stringify(v)); } catch {} };
const local = () => localStorage, session = () => sessionStorage;
let store = { students: {}, level: 'easy', speed: 'normal', voice: true, sound: true, ...read(local, KEY) };
let me = null;
const save = () => write(local, KEY, store);
const blank = who => ({ ...who, done: {}, miss: {}, why: {}, days: {}, beaten: 0, games: 0, best: {}, lv: {} });
const seat = w => `${w.grade}-${w.cls}-${w.num}-${w.name}`;
function enter(who) {
  const id = seat(who);
  if (!store.students[id]) {
    store.students[id] = blank(who);
    // 학생 구분이 없던 첫 버전의 기록은 처음 접속한 학생에게 옮긴다.
    const old = read(local, 'charye.v1');
    if (old) { Object.assign(store.students[id], { done: old.done || {}, miss: old.miss || {} }); write(local, 'charye.v1', null); }
  }
  me = store.students[id]; save(); write(session, SEAT, id);
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/* 지금 쓰는 글자에서 틀린 까닭. 시트로 보낼 때 함께 담는다. */
let tally = {};
const takeTally = () => { const t = tally; tally = {}; return t; };
function record(word, missed, wrote = true, kind = '학습') {
  if (wrote) {
    const c = COURSES.find(k => k.sets.some(s => s.items.includes(word)));
    Sheet.add(me, { kind, stage: c ? c.name : '', item: word, missed, why: takeTally() });
    me.done[word] = 1;
    if (missed) me.miss[word] = (me.miss[word] || 0) + missed; else delete me.miss[word];
  }
  me.days[today()] = (me.days[today()] || 0) + 1; save();
}
const slip = type => { tally[type] = (tally[type] || 0) + 1; me.why[type] = (me.why[type] || 0) + 1; save(); };
const weak = () => Object.entries(me.miss).filter(e => e[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => e[0]);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- 소리 ----------
const soundName = w => NAMES[w] || w;
let voice = null;
const findVoice = () => { voice = (window.speechSynthesis?.getVoices() || []).find(v => v.lang.startsWith('ko')) || null; };
findVoice();
window.speechSynthesis?.addEventListener?.('voiceschanged', findVoice);
function speak(text) {
  if (!store.voice || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = .85; if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch {}
}
let audio;
function beep(...notes) {
  if (!store.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    notes.forEach(([f, at, len = .14, type = 'triangle']) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
    });
  } catch {}
}
const good = n => beep([520 + n * 60, 0]);
const wrong = () => beep([190, 0, .18, 'sine']);
const cheer = () => beep([523, 0], [659, .1], [784, .2], [1047, .3, .3]);

// ---------- 그리기 도구 ----------
const path = pts => 'M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L');
const thick = ch => ch >= '가' ? 6 : 8;
const mini = (ch, colour) => `<svg viewBox="0 0 100 100" aria-hidden="true">${glyph(ch).map(s => `<path d="${path(s.pts)}" fill="none" stroke="${colour}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;

function monster(i, cls = '') {
  const skin = ['#20264f', '#5b2a6b', '#0f5a6b', '#7a2b3f', '#2f4a8a'][i % 5];
  const shape = [
    'M30 176C8 130 30 62 62 44C78 20 122 20 138 44C172 62 192 130 170 176C158 190 146 170 132 182C118 194 108 172 98 184C86 194 74 172 62 184C50 192 38 186 30 176Z',
    'M24 170C10 120 34 84 52 78L46 34L78 62C92 56 108 56 122 62L154 34L148 78C168 86 190 122 176 170C164 188 36 188 24 170Z',
    'M40 178C20 150 18 96 50 70C44 44 72 26 86 44C96 22 128 26 126 50C152 44 164 66 152 84C182 108 184 152 160 178C140 190 60 190 40 178Z',
    'M28 176L20 122L36 128L34 82L54 94L64 48L84 72L100 30L116 72L136 48L146 94L166 82L164 128L180 122L172 176C140 190 60 190 28 176Z',
    'M36 176C14 158 16 126 38 118C24 96 40 70 64 76C62 48 90 34 104 54C124 36 148 52 140 78C166 74 178 100 162 118C186 128 186 160 164 176C140 188 60 188 36 176Z'][i % 5];
  const one = i % 5 === 2;
  const eyes = one
    ? '<circle cx="100" cy="102" r="27" fill="#fff"/><circle cx="106" cy="106" r="12" fill="#14172f"/><circle cx="110" cy="101" r="4" fill="#fff"/>'
    : '<ellipse cx="76" cy="104" rx="17" ry="20" fill="#fff"/><ellipse cx="124" cy="104" rx="17" ry="20" fill="#fff"/><circle cx="81" cy="108" r="8" fill="#14172f"/><circle cx="119" cy="108" r="8" fill="#14172f"/><path d="M58 82L90 92M142 82L110 92" stroke="#14172f" stroke-width="6" stroke-linecap="round"/>';
  const drops = Array.from({ length: 9 }, (_, k) => { const a = k * .698; return `<circle cx="${100 + 78 * Math.cos(a)}" cy="${110 + 70 * Math.sin(a)}" r="${7 + k % 3 * 5}" fill="${skin}"/>`; }).join('');
  return `<svg class="monster ${cls}" viewBox="0 0 200 200" role="img" aria-label="먹물 괴물"><g class="splash">${drops}</g><g class="body"><path d="${shape}" fill="${skin}"/>${i % 5 === 1 ? '' : '<path d="M52 82C58 64 72 54 84 52" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="8" stroke-linecap="round"/>'}${eyes}<path d="M72 142Q100 ${i % 2 ? 128 : 166} 128 142" fill="${i % 2 ? 'none' : '#ff8672'}" stroke="#14172f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
}
const pencil = '<g><path d="M0 0L26 -14L26 14Z" fill="#f3d3a0"/><path d="M0 0L10 -5.4L10 5.4Z" fill="#20264f"/><rect x="26" y="-14" width="120" height="28" fill="#d93a26"/><rect x="26" y="-14" width="120" height="9" fill="#ee6a55"/><rect x="146" y="-14" width="14" height="28" fill="#c9cbd6"/><path d="M160 -14h12q10 0 10 14t-10 14h-12z" fill="#ff9d8d"/></g>';
function heroArt() {
  const g = glyph('한'), draw = (n, c) => g.slice(0, n).map(s => `<path d="${path(s.pts)}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const tip = g[2].pts[g[2].pts.length - 1];
  return `<svg viewBox="0 0 600 400" aria-hidden="true">
    <path d="M0 400V330Q150 280 300 330T600 310V400Z" fill="#f2ad00"/>
    <path d="M78 60L418 38L436 400H78Z" fill="#d99a00"/>
    <rect x="66" y="40" width="350" height="370" rx="16" fill="#fffdf6"/>
    <path d="M241 60V400M86 225H396" stroke="#f3cf66" stroke-width="3" stroke-dasharray="9 9"/>
    <g transform="translate(76 58) scale(3.3)">${draw(9, '#dcdce2')}${draw(3, '#20264f')}</g>
    <g transform="translate(${76 + tip[0] * 3.3} ${58 + tip[1] * 3.3 - 4}) rotate(-38) scale(1.25)">${pencil}</g>
    <svg x="400" y="196" width="190" height="190" viewBox="0 0 200 200">${monster(0)}</svg>
  </svg>`;
}

// ---------- 쓰기 판 ----------
const HINT = {
  order: n => `${n}번 획을 먼저 써요.`, direction: () => '화살표 방향으로 써요.', start: () => '빨간 점에서 시작해요.',
  merge: () => '여기까지 쓰고 손을 떼요.', split: () => '끝까지 한 번에 이어서 써요.', shape: () => '회색 글자 위를 천천히 따라가요.'
};
/* opt: guide(회색 글자), marks(시작점과 화살표), onStroke, onMiss, onDone */
function makeBoard(host, ch, opt) {
  const strokes = opt.strokes || glyph(ch), w = thick(ch);
  let k = 0, pid = null, pts = [], line = null, misses = 0, show = opt.marks, locked = false, anims = [], alive = true, penSeen = false;
  host.innerHTML = `<svg class="board" viewBox="0 0 100 100" role="img" aria-label="${ch} 쓰는 칸">
    <defs><marker id="tip" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d93a26"/></marker></defs>
    <path d="M50 3V97M3 50H97" stroke="#f3dc9a" stroke-width=".5" stroke-dasharray="2 2"/>
    <g class="guide"></g><g class="ink"></g><g class="marks"></g></svg>`;
  const svg = host.firstElementChild, gGuide = svg.querySelector('.guide'), gInk = svg.querySelector('.ink'), gMarks = svg.querySelector('.marks');
  const add = (g, d, c, width) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const [a, v] of Object.entries({ d, fill: 'none', stroke: c, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(a, v); g.append(p); return p; };
  if (opt.guide) glyph(ch).forEach(s => add(gGuide, path(s.pts), '#dcdce2', w));

  function marks() {
    gMarks.innerHTML = '';
    if (!show || k >= strokes.length) return;
    const p = strokes[k].pts, r = w * .62;
    const arrow = add(gMarks, path(p), '#d93a26', 1.1);
    arrow.setAttribute('stroke-dasharray', '2.4 2'); arrow.setAttribute('marker-end', 'url(#tip)');
    gMarks.insertAdjacentHTML('beforeend', `<circle cx="${p[0][0]}" cy="${p[0][1]}" r="${r}" fill="#d93a26"/><text x="${p[0][0]}" y="${p[0][1] + r * .42}" text-anchor="middle" font-size="${r * 1.35}" font-family="Jua,sans-serif" fill="#fff">${k + 1}</text>`);
  }
  marks();

  const at = e => { const b = svg.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100]; };
  svg.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') penSeen = true;
    if (locked || pid !== null || k >= strokes.length || (penSeen && e.pointerType === 'touch') || e.button > 0) return;
    e.preventDefault(); pid = e.pointerId;
    try { svg.setPointerCapture(pid); } catch {}
    pts = [at(e)]; line = add(gInk, path(pts), '#20264f', w * .82);
  });
  svg.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    const more = e.getCoalescedEvents?.() || [];
    (more.length ? more : [e]).forEach(m => pts.push(at(m)));
    line.setAttribute('d', path(pts));
  });
  const finish = e => {
    if (e.pointerId !== pid) return;
    pid = null;
    if (e.type === 'pointercancel') { line.remove(); return; }
    const res = judge(pts, strokes, k, store.level, !opt.guide);
    if (res.type === 'ok') {
      k++; misses = 0; show = opt.marks; marks(); good(k);
      opt.onStroke?.(k, strokes.length);
      if (k === strokes.length) { locked = true; opt.onDone?.(); }
    } else {
      misses++;
      const bad = line; bad.setAttribute('stroke', '#d93a26');
      bad.animate?.([{ opacity: .8 }, { opacity: 0 }], { duration: calm ? 1 : 650, fill: 'forwards' });
      setTimeout(() => bad.remove(), 660);
      if (misses >= (opt.patience ?? 1)) { show = true; marks(); }
      wrong();
      const text = HINT[res.type](k + 1);
      opt.onMiss?.(res.type, !opt.guide && res.type === 'shape' ? '글자 모양을 떠올리며 크게 써요.' : text);
    }
  };
  svg.addEventListener('pointerup', finish);
  svg.addEventListener('pointercancel', finish);

  return {
    count: strokes.length,
    get writing() { return pid !== null; },
    /* 획을 차례로 써 보이기 */
    async demo(onStep, pause = 260) {
      locked = true; gMarks.innerHTML = '';
      for (let i = 0; i < strokes.length && alive; i++) {
        onStep?.(i + 1);
        const p = add(gInk, path(strokes[i].pts), '#20264f', w * .82), ms = calm ? 300 : Math.max(450, Strokes.length(strokes[i].pts) * 14);
        p.setAttribute('pathLength', 1); p.setAttribute('stroke-dasharray', '1 2');
        const s = strokes[i].pts[0];
        gMarks.innerHTML = `<circle cx="${s[0]}" cy="${s[1]}" r="${w * .62}" fill="#d93a26"/><text x="${s[0]}" y="${s[1] + w * .26}" text-anchor="middle" font-size="${w * .84}" font-family="Jua,sans-serif" fill="#fff">${i + 1}</text>`;
        const a = p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, easing: 'ease-in-out' });
        anims.push(a);
        try { await a.finished; } catch { return false; }
        await new Promise(r => setTimeout(r, pause));
      }
      gMarks.innerHTML = '';
      return alive;
    },
    stop() { alive = false; anims.forEach(a => a.cancel()); }
  };
}

// ---------- 화면 ----------
let board = null, timer = 0, turn = 0;
const later = (f, ms) => { timer = setTimeout(f, ms); };
function leave() { clearTimeout(timer); tally = {}; turn++; board?.stop(); board = null; window.speechSynthesis?.cancel?.(); document.body.className = ''; scrollTo(0, 0); }
const on = (sel, f) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => f(el)));
function tell(text, bad, aloud = true) {
  const el = app.querySelector('.say'); el.textContent = text; el.classList.toggle('bad', !!bad); live.textContent = text;
  if (aloud) speak(text);
}

const bar = (title, back = '처음으로') => `<div class="bar"><button class="plain" id="back">${back}</button><h1>${title}</h1></div>`;

function login() {
  leave(); me = null; write(session, SEAT, null);
  app.innerHTML = `<div class="wrap hero"><form class="login" autocomplete="off"><h1>차례차례 한글</h1>
      <div class="seat"><label><input id="grade" inputmode="numeric" maxlength="1" required>학년</label><label><input id="cls" inputmode="numeric" maxlength="2" required>반</label><label><input id="num" inputmode="numeric" maxlength="2" required>번</label></div>
      <label class="name">이름<input id="who" maxlength="10" required></label>
      <p class="note" role="alert"></p>
      <div class="row"><button class="main big">들어가기</button><button type="button" class="plain" id="open-set">설정</button></div></form>${heroArt()}</div><button class="plain teacher-in" id="teacher">교사용</button>`;
  on('#open-set', openSettings); on('#teacher', () => Sheet.id() ? teacherDoor() : teacherSetup());
  const form = app.querySelector('form'), val = id => form.querySelector('#' + id).value.trim();
  let asked = '';
  form.addEventListener('submit', e => {
    e.preventDefault();
    const who = { grade: +val('grade'), cls: +val('cls'), num: +val('num'), name: val('who').replace(/\s+/g, ' ') }, note = form.querySelector('.note');
    if (!(who.grade >= 1 && who.grade <= 6 && who.cls >= 1 && who.num >= 1)) { note.textContent = '학년, 반, 번호를 숫자로 써 주세요.'; return; }
    if (!who.name) { note.textContent = '이름을 써 주세요.'; return; }
    const id = seat(who), same = Object.values(store.students).some(s => s.grade === who.grade && s.cls === who.cls && s.num === who.num);
    if (!store.students[id] && same && asked !== id) { asked = id; note.textContent = '같은 번호에 다른 이름이 있어요. 번호와 이름이 맞으면 한 번 더 눌러 주세요.'; return; }
    enter(who); menu();
  });
}

function menu() {
  leave();
  app.innerHTML = `<div class="wrap page"><div class="bar"><h1>${esc(me.name)}, 안녕!</h1><button class="plain" id="open-set">설정</button><button class="plain" id="out">나가기</button></div>
    <nav class="menu"><button data-go="learn"><svg viewBox="0 0 200 200" aria-hidden="true"><rect x="22" y="22" width="150" height="156" rx="12" fill="#fffdf6"/><g transform="translate(30 32) scale(1.36)">${glyph('ㄱ').map(s => `<path d="${path(s.pts)}" fill="none" stroke="#dcdce2" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g><path d="M62 69H118" stroke="#20264f" stroke-width="13" stroke-linecap="round"/><g transform="translate(120 66) rotate(-42) scale(.62)">${pencil}</g></svg>학습하기</button>
    <button data-go="play">${monster(0)}게임하기</button>
    <button data-go="log"><svg viewBox="0 0 200 200" aria-hidden="true"><rect x="30" y="18" width="140" height="164" rx="12" fill="#fffdf6"/><rect x="50" y="110" width="24" height="48" rx="5" fill="#ffc92e"/><rect x="88" y="82" width="24" height="76" rx="5" fill="#d93a26"/><rect x="126" y="50" width="24" height="108" rx="5" fill="#20264f"/></svg>학습 기록</button></nav></div>`;
  on('#open-set', openSettings); on('#out', login);
  on('[data-go]', el => ({ log, learn: courses, play: types })[el.dataset.go]());
}

const finished = items => items.filter(i => me.done[i]).length;
const stars = n => `<span class="stars" role="img" aria-label="별 ${n}개">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`;
const stageCards = extra => `<nav class="menu">${COURSES.map(c => {
  const word = { jamo: 'ㄱ', syll: '가', word: '나무' }[c.id];
  return `<button data-c="${c.id}"><span class="sample">${[...word].map(h => mini(h, '#20264f')).join('')}</span><span><small>${c.step}</small>${c.name}${extra ? extra(c) : ''}</span></button>`; }).join('')}</nav>`;
const pickStage = go => on('[data-c]', el => go(COURSES.find(c => c.id === el.dataset.c)));
function courses() {
  leave();
  app.innerHTML = `<div class="wrap page">${bar('학습하기')}${stageCards()}</div>`;
  on('#back', menu); pickStage(sets);
}

function sets(course) {
  leave();
  app.innerHTML = `<div class="wrap page">${bar(`학습하기: ${course.step} ${course.name}`, '뒤로')}<div class="two">${course.columns.map(col => `<section><h2>${col.name}</h2>${col.sets.map(s => {
    const n = finished(s.items);
    return `<button data-s="${s.id}"><b>${s.name}</b><span class="items">${s.items.join(' ')}</span><span class="count">${n === s.items.length ? '모두 완성' : `${s.items.length}개 중 ${n}개 완성`}</span></button>`; }).join('')}</section>`).join('')}</div></div>`;
  on('#back', courses);
  on('[data-s]', el => learn(course.sets.find(x => x.id === el.dataset.s)));
}
const courseOf = set => COURSES.find(c => c.sets.some(s => s.id === set.id));
const up = set => { const c = courseOf(set); c ? sets(c) : menu(); };

const WHY = { order: '순서가 바뀌었어요', direction: '방향이 반대였어요', start: '시작하는 곳이 달랐어요', merge: '두 획을 이어 썼어요', split: '한 획을 끊어 썼어요', shape: '회색 글자에서 벗어났어요' };
function log() {
  leave();
  const again = weak(), why = Object.entries(me.why).sort((a, b) => b[1] - a[1]).slice(0, 3), days = Object.entries(me.days).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 5);
  app.innerHTML = `<div class="wrap page">${bar('학습 기록')}<div class="log">
    <section><h2>완성한 글자</h2>${COURSES.map(c => { const all = c.sets.flatMap(s => s.items), n = finished(all); return `<div class="meter"><span>${c.name}</span><i><u style="width:${n / all.length * 100}%"></u></i><span>${n}/${all.length}</span></div>`; }).join('')}<p>이긴 게임: <b>${me.games || 0}판</b>, 물리친 먹물 괴물: <b>${me.beaten}마리</b></p></section>
    <section><h2>다시 써 볼 글자</h2>${again.length ? `<p class="again">${again.join(' ')}</p><button class="main" id="retry">다시 써 보기</button>` : '<p>아직 없어요.</p>'}</section>
    <section><h2>자주 틀린 까닭</h2>${why.length ? why.map(([t, n]) => `<p class="line"><span>${WHY[t] || ''}</span><b>${n}번</b></p>`).join('') : '<p>아직 없어요.</p>'}</section>
    <section><h2>공부한 날</h2>${days.length ? days.map(([d, n]) => `<p class="line"><span>${+d.slice(5, 7)}월 ${+d.slice(8)}일</span><b>${n}번 썼어요</b></p>`).join('') : '<p>오늘 처음 시작해요.</p>'}</section></div></div>`;
  on('#back', menu); on('#retry', () => learn({ id: 'again', name: '다시 써 볼 글자', items: again }));
}

const STEPS = ['보기', '따라 쓰기', '혼자 쓰기'];
function learn(set, i = 0, step = 0) {
  leave();
  const word = set.items[i]; let c = 0, missed = 0;
  app.innerHTML = `<div class="wrap"><div class="bar"><button class="plain" id="back">뒤로</button><h1>${set.name}</h1><button class="plain" id="hear">소리 듣기</button></div>
    <div class="work"><div class="side">
      <div class="pick-row">${set.items.map((w, n) => `<button class="pick ${me.done[w] ? 'done' : ''}" data-i="${n}" aria-current="${n === i}">${w}</button>`).join('')}</div>
      <div class="steps">${STEPS.map((s, n) => `<button data-step="${n}" aria-pressed="${n === step}">${s}</button>`).join('')}</div>
      ${PICTURE[word] ? `<div class="picture" aria-hidden="true">${PICTURE[word]}</div>` : ''}
      ${word.length > 1 ? '<div class="cells"></div>' : ''}
      <p class="say"></p>
      <div class="row"><button class="plain" id="redo">다시 하기</button><button class="main" id="next">다음</button></div>
    </div><div class="board-box"></div></div></div>`;
  on('#back', () => up(set)); on('#hear', () => speak(soundName(word)));
  on('[data-i]', el => learn(set, +el.dataset.i, 0)); on('[data-step]', el => learn(set, i, +el.dataset.step));
  on('#redo', () => learn(set, i, step));
  const forward = () => step < 2 ? learn(set, i, step + 1) : i + 1 < set.items.length ? learn(set, i + 1, 0) : up(set);
  on('#next', forward);
  const my = turn, box = app.querySelector('.board-box');
  const cells = () => { const el = app.querySelector('.cells'); if (el) el.innerHTML = [...word].map((h, n) => `<span class="cell" aria-current="${n === c}">${mini(h, n < c ? '#20264f' : '#dcdce2')}</span>`).join(''); };

  async function start() {
    cells(); board?.stop();
    if (step === 0) {
      board = makeBoard(box, word[c], { guide: true, marks: false });
      const ok = await board.demo(n => tell(`${n}번`, false, false));
      if (!ok || my !== turn) return;
      if (c + 1 < word.length) { c++; return start(); }
      tell('이제 따라 써 볼까요?'); return;
    }
    board = makeBoard(box, word[c], {
      guide: true, marks: step === 1,
      onMiss: (type, text) => { missed++; slip(type); tell(text, true); },
      onStroke: (n, all) => { if (n < all) tell('좋아요!', false, false); },
      onDone: () => {
        if (c + 1 < word.length) { later(() => { c++; start(); }, 500); return; }
        c++; cells(); cheer(); speak(soundName(word));
        if (step === 2) record(word, missed);
        app.querySelector('.say').textContent = missed ? '끝까지 썼어요!' : '순서대로 잘 썼어요!';
        later(() => app.querySelector('#next')?.focus(), 100);
      }
    });
  }
  const intro = ['쓰는 순서를 잘 보아요.', '빨간 점에서 시작해 화살표를 따라가요.', '번호 없이 순서대로 써요.'][step];
  if (step === 0) { tell(intro, false, false); speak(soundName(word)); } else tell(intro);
  start();
}

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const restart = (el, c) => { el.classList.remove(c); el.getBoundingClientRect(); el.classList.add(c); };
const face = {
  cat: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M20 62L18 14L48 32H72L102 14L100 62Q100 106 60 106T20 62Z" fill="#e8833a"/><path d="M52 34L56 52M68 34L64 52" stroke="#a8521a" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="66" r="7" fill="#20264f"/><circle cx="78" cy="66" r="7" fill="#20264f"/><path d="M54 78H66L60 85ZM60 85Q52 95 45 88M60 85Q68 95 75 88" fill="#20264f" stroke="#20264f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 74L30 78M6 90L30 86M114 74L90 78M114 90L90 86" stroke="#20264f" stroke-width="3" stroke-linecap="round"/></svg>',
  rabbit: '<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="42" cy="30" rx="12" ry="30" fill="#cfd4ea"/><ellipse cx="78" cy="30" rx="12" ry="30" fill="#cfd4ea"/><ellipse cx="42" cy="32" rx="5" ry="20" fill="#f7a8a0"/><ellipse cx="78" cy="32" rx="5" ry="20" fill="#f7a8a0"/><ellipse cx="60" cy="78" rx="42" ry="36" fill="#cfd4ea"/><circle cx="44" cy="74" r="7" fill="#20264f"/><circle cx="76" cy="74" r="7" fill="#20264f"/><path d="M55 84H65L60 90Z" fill="#d93a26"/><path d="M60 90V97M60 97Q53 102 48 97M60 97Q67 102 72 97" fill="none" stroke="#20264f" stroke-width="3" stroke-linecap="round"/></svg>'
};
const frog = '<path d="M-30 6Q-46 24 -24 24H24Q46 24 30 6Z" fill="#1f7a46"/><ellipse cx="0" cy="0" rx="32" ry="24" fill="#35a862"/><circle cx="-17" cy="-20" r="12" fill="#35a862"/><circle cx="17" cy="-20" r="12" fill="#35a862"/><circle cx="-17" cy="-22" r="7" fill="#fff"/><circle cx="17" cy="-22" r="7" fill="#fff"/><circle cx="-15" cy="-22" r="3.5" fill="#20264f"/><circle cx="19" cy="-22" r="3.5" fill="#20264f"/><path d="M-16 4Q0 16 16 4" fill="none" stroke="#14532d" stroke-width="4" stroke-linecap="round"/>';
const balloon = (c, x, y, r) => `<path d="M${x} ${y + r * 1.15}q${r * .5} ${r * .7} 0 ${r * 1.4}" fill="none" stroke="#20264f" stroke-width="${r * .1}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="${c}"/><ellipse cx="${x - r * .35}" cy="${y - r * .45}" rx="${r * .2}" ry="${r * .3}" fill="#fff" opacity=".6"/>`;
const TINT = ['#d93a26', '#2f63c9', '#17804f', '#8a3fb0', '#c25a00', '#0f7f92'];
const croc = '<path d="M-58 8Q-40 -14 -14 -12L34 -8V4H-10Q-30 16 -58 8Z" fill="#2f6b3a"/><path class="jaw" d="M-10 4H34L30 14H-8Z" fill="#2f6b3a"/><path d="M2 -9l4 9 4 -9 4 9 4 -9 4 9 4 -9 4 9 4 -9" fill="#fff"/><path d="M-44 -4l6 -9 6 7 6 -10 7 8" fill="#1f4a28"/><circle cx="-6" cy="-15" r="7" fill="#fff"/><circle cx="-4" cy="-15" r="3.5" fill="#20264f"/><path d="M-14 -22L0 -18" stroke="#1f4a28" stroke-width="4" stroke-linecap="round"/>';
const pond = () => `<svg class="pond" viewBox="0 0 400 190" role="img" aria-label="악어에게 쫓기는 개구리"><rect y="70" width="400" height="120" rx="20" fill="#3f9fc4"/><path d="M400 70H340Q326 130 350 190H380Q400 190 400 170Z" fill="#7cc36a"/>${[100, 150, 200, 250, 300].map((x, i) => `<ellipse cx="${x}" cy="${128 + i % 2 * 14}" rx="22" ry="9" fill="#cfd4dd"/>`).join('')}<path d="M376 96V38" stroke="#20264f" stroke-width="4"/><path d="M376 38L344 50L376 62Z" fill="#d93a26"/><g class="croc"><g class="swim">${croc}</g></g><g class="hopper"><g class="hop">${frog}</g></g></svg>`;
const crow = '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M20 122L62 104Q92 62 132 78Q160 88 154 116Q140 150 92 146Q58 144 20 122Z" fill="#2b2f4e"/><path class="wing" d="M70 108Q60 40 22 34Q70 24 118 100Z" fill="#454b78"/><path d="M150 94L192 108L152 118Z" fill="#f08a24"/><circle cx="134" cy="96" r="10" fill="#fff"/><circle cx="138" cy="97" r="5" fill="#14172f"/><path d="M120 82L146 88" stroke="#14172f" stroke-width="6" stroke-linecap="round"/></svg>';
const hero = '<svg viewBox="0 0 120 200" aria-hidden="true"><path d="M60 4L88 58H32Z" fill="#f3d3a0"/><path d="M60 4L71 25H49Z" fill="#20264f"/><rect x="32" y="58" width="56" height="106" fill="#d93a26"/><rect x="32" y="58" width="17" height="106" fill="#ee6a55"/><rect x="32" y="164" width="56" height="10" fill="#c9cbd6"/><rect x="32" y="174" width="56" height="20" rx="8" fill="#ff9d8d"/><circle cx="49" cy="96" r="9" fill="#fff"/><circle cx="73" cy="96" r="9" fill="#fff"/><circle cx="46" cy="97" r="4.5" fill="#20264f"/><circle cx="70" cy="97" r="4.5" fill="#20264f"/><path d="M52 122Q60 114 68 122" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>';
/* 왼쪽 적이 오른쪽 친구에게 다가오는 자리 */
const arena = (foe, friend) => `<div class="arena" role="img" aria-label="다가오는 적"><div class="chaser"><div class="chaser-in">${foe}</div></div><div class="prey">${friend}</div></div>`;

/* 게임 유형. round(g, word)는 한 문제를 진행한다. g.chase(초)로 적을 출발시키고, 맞히면 g.hit()과 g.win(), 틀리면 g.miss()를 부른다. */
const GAMES = {
  monster: {
    name: '괴물 물리치기', how: '괴물이 다가오기 전에 순서대로 써요.', writes: true, unit: '괴물',
    icon: () => monster(0), sky: i => i === 4 ? 'night boss' : 'night n' + i, cheer: '괴물이 사라졌어요!',
    round(g, word) {
      const total = [...word].reduce((s, h) => s + glyph(h).length, 0);
      g.stage.innerHTML = arena(monster(g.at), hero) + `<div class="shield" role="img" aria-label="괴물의 방패">${'<i></i>'.repeat(total)}</div>`;
      const m = g.stage.querySelector('.monster'), act = n => { m.classList.remove('hit', 'laugh'); restart(m, n); };
      g.tell(`${soundName(word)}, 순서대로 써요!`);
      g.chase(24);
      g.write(word, { guide: true, patience: 2 }, {
        hit: n => { g.stage.querySelectorAll('.shield i').forEach((el, k) => el.classList.toggle('off', k < n)); act('hit'); },
        miss: () => act('laugh'),
        done: () => { me.beaten++; m.classList.remove('hit', 'laugh'); m.classList.add('gone'); g.win(); }
      });
    }
  },
  balloon: {
    name: '풍선 터뜨리기', how: '까마귀가 오기 전에 먼저 쓰는 획부터 터뜨려요.', writes: false, unit: '글자',
    icon: () => `<svg viewBox="0 0 200 200" aria-hidden="true">${balloon('#d93a26', 62, 74, 40)}${balloon('#2f63c9', 138, 66, 40)}${balloon('#17804f', 102, 118, 40)}</svg>`,
    sky: () => 'sky', cheer: '풍선을 모두 터뜨렸어요!',
    round(g, word) {
      let c = 0;
      const letter = () => {
        const ch = word[c], strokes = glyph(ch), w = thick(ch); let k = 0, slips = 0, busy = false;
        g.cells(word, c);
        // 풍선이 겹치지 않도록 획마다 가장 떨어진 자리를 고른다.
        const spots = [];
        strokes.forEach(s => {
          const p = Strokes.resample(s.pts, 21), away = q => Math.min(99, ...spots.map(o => Math.hypot(o[0] - q[0], o[1] - q[1])));
          spots.push([10, 7, 13, 4, 16, 2, 18].map(i => p[i]).reduce((a, b) => away(b) > away(a) + 3 ? b : a));
        });
        const near = Math.min(...spots.flatMap((a, i) => spots.slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))), 16);
        const r = Math.max(3.2, Math.min(7.5, near * .5));
        g.box.innerHTML = `<svg class="board" viewBox="0 0 100 100" role="img" aria-label="${ch} 풍선"><g class="guide">${strokes.map(s => `<path d="${path(s.pts)}" fill="none" stroke="#dcdce2" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>${spots.map((q, i) => `<g class="pop" data-k="${i}">${balloon(TINT[i % 6], q[0], q[1], r)}</g>`).join('')}</svg>`;
        const svg = g.box.firstElementChild, ink = svg.querySelector('.guide');
        svg.addEventListener('pointerdown', e => {
          if (busy || g.over || k >= strokes.length) return;
          const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 100, y = (e.clientY - b.top) / b.height * 100;
          const left = spots.map((q, i) => [i, Math.hypot(q[0] - x, q[1] - y)]).filter(q => q[0] >= k).sort((a, z) => a[1] - z[1])[0];
          if (left[1] > Math.max(8, r * 1.8)) return;
          const el = svg.querySelector(`[data-k="${left[0]}"]`);
          if (left[0] !== k) { slips++; restart(el, 'shake'); if (slips > 1) svg.querySelector(`[data-k="${k}"]`).classList.add('glow'); g.miss('order', '더 먼저 쓰는 획이 있어요.', .2); return; }
          el.remove(); slips = 0; k++; good(k); g.hit(.1);
          ink.insertAdjacentHTML('beforeend', `<path d="${path(strokes[k - 1].pts)}" fill="none" stroke="#20264f" stroke-width="${w * .82}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 2"/>`);
          ink.lastElementChild.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: calm ? 1 : 350 });
          if (k === strokes.length) { busy = true; c++; g.cells(word, c); if (c < word.length) g.later(letter, 700); else g.win(); }
        });
      };
      g.stage.innerHTML = arena(crow, this.icon());
      g.tell('먼저 쓰는 획부터 눌러요!'); g.chase(18); letter();
    }
  },
  frog: {
    name: '개구리 징검다리', how: '순서를 기억해서 쓰며 악어에게서 달아나요.', writes: true, unit: '글자',
    icon: () => `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="150" rx="86" ry="30" fill="#3f9fc4"/><ellipse cx="100" cy="146" rx="52" ry="18" fill="#cfd4dd"/><g transform="translate(100 98) scale(1.9)">${frog}</g></svg>`,
    sky: () => 'pond-sky', cheer: '개구리가 연못을 건넜어요!',
    round(g, word) {
      const total = [...word].reduce((s, h) => s + glyph(h).length, 0);
      g.stage.innerHTML = pond();
      const f = g.stage.querySelector('.hopper'), hop = f.firstElementChild, go = n => { g.frogX = 100 + 268 * n / total; f.style.transform = `translate(${g.frogX}px,${n === total ? 66 : 104}px)`; };
      const c = g.stage.querySelector('.croc');
      g.move = t => c.setAttribute('transform', `translate(${-14 + t * (g.frogX - 41)} 140)`);
      go(0); g.chase(24);
      g.write(word, { guide: false, patience: 2, preview: true }, {
        hit: n => { go(n); restart(hop, 'jump'); }, miss: () => restart(hop, 'shake'), done: () => g.win()
      });
    }
  },
  judge: {
    name: '누가 맞게 썼을까', how: '바르게 쓴 친구를 골라요. 틀리면 하트를 잃어요.', writes: false, unit: '문제',
    icon: () => `<span class="pair">${face.cat}${face.rabbit}</span>`, sky: () => 'peach', cheer: '바르게 쓴 친구를 찾았어요!',
    async round(g, word) {
      const ch = [...word].sort((a, b) => glyph(b).length - glyph(a).length)[0], right = glyph(ch), bad = Strokes.mistake(right);
      const who = ['cat', 'rabbit'], names = { cat: '고양이', rabbit: '토끼' }, answer = who[Math.floor(Math.random() * 2)];
      g.stage.innerHTML = arena(monster(g.at), `<span class="pair">${face.cat}${face.rabbit}</span>`);
      g.box.innerHTML = `<div class="duel">${who.map(w => `<div><div class="mini-board" data-b="${w}"></div><button class="plain friend" data-w="${w}">${face[w]}${names[w]}</button></div>`).join('')}</div><button class="plain" id="replay">다시 보기</button>`;
      who.forEach(w => makeBoard(g.box.querySelector(`[data-b="${w}"]`), ch, { guide: true, marks: false, strokes: [] }));
      let run = 0;
      const show = async () => {
        const mine = ++run; let still = true;
        g.tell('누가 순서대로 썼을까요?');
        for (const w of who) {
          const host = g.box.querySelector(`[data-b="${w}"]`);
          board?.stop(); board = makeBoard(host, ch, { guide: true, marks: false, strokes: w === answer ? right : bad.strokes });
          host.classList.add('on'); still = await board.demo(null, 330); host.classList.remove('on');
          if (!still || mine !== run || !g.alive()) return;
        }
        if (!g.chasing && !g.over) g.chase(16);
      };
      g.box.querySelector('#replay').addEventListener('click', show);
      g.box.querySelectorAll('[data-w]').forEach(el => el.addEventListener('click', () => {
        if (g.over) return;
        if (el.dataset.w === answer) { run++; board?.stop(); el.classList.add('right'); g.win(); }
        else { run++; board?.stop(); el.disabled = true; g.slipped(); g.hurt(bad.type === 'order' ? `${names[el.dataset.w]}는 순서를 바꿔 썼어요.` : `${names[el.dataset.w]}는 한 획을 거꾸로 썼어요.`); }
      }));
      show();
    }
  },
  guess: {
    name: '무엇을 쓰고 있을까', how: '한 획씩 나타나는 글자를 빨리 알아맞혀요.', writes: false, unit: '문제',
    icon: () => `<svg viewBox="0 0 200 200" aria-hidden="true"><rect x="22" y="22" width="156" height="156" rx="20" fill="#e9ddfa"/><path d="M66 60V140" stroke="#20264f" stroke-width="16" stroke-linecap="round"/><text x="126" y="138" text-anchor="middle" font-family="Jua,sans-serif" font-size="104" fill="#d93a26">?</text></svg>`,
    sky: () => 'lilac', cheer: '맞혔어요!',
    async round(g, word) {
      const others = shuffle(g.set.items.filter(w => w !== word && (w.length === 1 || w[0] !== word[0]))).slice(0, 3);
      g.stage.innerHTML = arena(monster(g.at + 2), this.icon()) + `<div class="choices">${shuffle([word, ...others]).map(w => `<button class="plain" data-a="${w}">${w}</button>`).join('')}</div>`;
      let run = 0;
      const show = async () => {
        const mine = ++run;
        for (const ch of word) {
          board?.stop(); board = makeBoard(g.box, ch, { guide: false, marks: false });
          const ok = await board.demo(null, 700);
          if (!ok || mine !== run || !g.alive()) return;
          await wait(500); if (mine !== run || !g.alive()) return;
        }
      };
      g.stage.querySelectorAll('[data-a]').forEach(el => el.addEventListener('click', () => {
        if (g.over) return;
        if (el.dataset.a === word) { el.classList.add('right'); g.win(); }
        else { el.disabled = true; g.miss('look', '획이 나타나는 모습을 다시 보아요.', .4); if (!g.over) show(); }
      }));
      g.tell('무엇을 쓰고 있을까요?'); g.chase([...word].reduce((n, h) => n + glyph(h).length * 1.4, 9)); show();
    }
  }
};

function types() {
  leave(); document.body.className = 'game night';
  app.innerHTML = `<div class="wrap page">${bar('게임하기')}<nav class="types">${Object.entries(GAMES).map(([id, t]) => `<button data-t="${id}"><span class="art">${t.icon()}</span><b>${t.name}</b><small>${t.how}</small></button>`).join('')}</nav></div>`;
  on('#back', menu); on('[data-t]', el => stages(el.dataset.t));
}
function stages(type) {
  leave(); document.body.className = 'game night'; me.best = me.best || {};
  app.innerHTML = `<div class="wrap page">${bar(GAMES[type].name, '뒤로')}${stageCards(c => { const b = me.best[`${type}-${c.id}`]; return `<small class="best">${b ? `${stars(b.stars)} ${b.score}점` : '첫 도전'}</small>`; })}</div>`;
  on('#back', types); pickStage(c => play(type, c));
}

/* 단계 안의 수준은 쉬운 것부터 놓고, 학생이 잘하면 올리고 어려워하면 내린다. */
const LADDER = { jamo: ['v-basic', 'c-basic', 'c-twin', 'v-more'], syll: ['s-basic', 's-more', 's-one', 's-twin', 's-two'], word: ['w-basic', 'w-more', 'w-one', 'w-twin', 'w-two'] };
const SPEED = { off: Infinity, slow: 1.8, normal: 1, fast: .65 };
const heart = full => `<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C-4 10 3 0 9 2Q11 3 12 5.500Q13 3 15 2C21 0 28 10 12 21Z" fill="${full ? '#ff5a4a' : 'none'}" stroke="#fff" stroke-width="1.6"/></svg>`;

function play(type, course) {
  leave();
  const game = GAMES[type], my = turn, ROUNDS = 5, stumbled = new Set(), used = new Set();
  me.lv = me.lv || {}; me.best = me.best || {};
  const ladder = LADDER[course.id].map(id => course.sets.find(s => s.id === id));
  let lv = Math.min(me.lv[course.id] || 0, ladder.length - 1), streak = 0;
  let hearts = 3, score = 0, combo = 0, clean = 0, missed = 0, hurtNow = false, word = '', allMissed = 0;
  let t = 0, sec = 0, freeze = 0, last = 0, pulse = 0;
  app.innerHTML = `<div class="wrap"><div class="bar"><button class="plain" id="back">뒤로</button><h1></h1><div class="hud"><span class="hearts"></span><b class="score"></b></div></div>
    <div class="work t-${type}"><div class="side"><div class="stage"></div><div class="cells"></div><p class="say"></p></div><div class="board-box"></div></div><div class="banner" aria-hidden="true"></div></div>`;
  on('#back', () => stages(type));
  const el = q => app.querySelector(q);
  const hud = () => {
    el('.hearts').innerHTML = [0, 1, 2].map(i => heart(i < hearts)).join(''); el('.hearts').setAttribute('aria-label', `하트 ${hearts}개`); el('.hearts').setAttribute('role', 'img');
    el('.score').textContent = `${score}점`;
  };
  const banner = text => { const b = el('.banner'); b.textContent = text; restart(b, 'show'); };
  const g = {
    set: null, at: 0, over: false, chasing: false, tell, stage: el('.stage'), box: el('.board-box'),
    alive: () => my === turn,
    later: (f, ms) => later(() => my === turn && f(), ms),
    cells(w, c) { el('.cells').innerHTML = w.length > 1 ? [...w].map((h, n) => `<span class="cell" aria-current="${n === c}">${mini(h, n < c ? '#20264f' : '#dcdce2')}</span>`).join('') : ''; },
    /* 적이 friend에게 닿는 데 걸리는 시간(초). 뒤 문제일수록 빨라지고 대장은 더 빠르다. */
    chase(s) { sec = s * SPEED[store.speed || 'normal'] * (1 - g.at * .05) * (g.at === ROUNDS - 1 ? .85 : 1); t = 0; g.chasing = true; },
    push(d) { t = Math.max(0, Math.min(1, t + d)); },
    hit(back = .08) {
      combo++; score += 10 + Math.min(combo, 10); g.push(-back);
      if (combo % 10 === 0) { g.push(-.35); banner(`${combo}번 연속!`); beep([784, .05], [1047, .12], [1319, .2, .2]); }
      hud();
    },
    miss(why, text, lunge = .18) {
      missed++; combo = 0; if (WHY[why]) slip(why); wrong(); tell(text, true);
      restart(g.stage, 'lunge'); g.push(lunge);
      if (t >= 1) g.hurt();
    },
    slipped() { missed++; },
    /* 하트를 하나 잃는다. */
    hurt(text = '앗, 잡혔어요! 다시 힘내요.') {
      if (g.over) return;
      hearts--; combo = 0; hurtNow = true; t = 0; freeze = 1500; hud();
      restart(el('.hearts'), 'shake'); restart(el('.work'), 'ouch'); beep([220, 0, .2, 'sawtooth'], [150, .16, .3, 'sawtooth']);
      tell(text, true);
      if (hearts <= 0) { g.over = true; g.chasing = false; board?.stop(); el('.work').inert = true; adjust(false); g.later(() => finish(false), 1900); }
    },
    write(w, opt, call) {
      let c = 0, before = 0;
      const letter = async () => {
        if (!g.alive() || g.over) return;
        g.cells(w, c); board?.stop();
        if (opt.preview) {
          freeze = Infinity; tell('순서를 잘 기억해요.'); board = makeBoard(g.box, w[c], { guide: true, marks: false });
          if (!await board.demo(null, 160) || !g.alive()) return;
          await wait(500); if (!g.alive()) return;
          tell('이제 기억해서 써요!');
        }
        freeze = 0;
        const b = board = makeBoard(g.box, w[c], {
          guide: opt.guide, marks: false, patience: opt.patience,
          onStroke: n => { if (g.over) return; g.hit(); call.hit(before + n); },
          onMiss: (why, text) => { if (g.over) return; call.miss(); g.miss(why, text); },
          onDone: () => { if (g.over) return; before += b.count; c++; g.cells(w, c); if (c < w.length) { freeze = Infinity; g.later(letter, 500); } else call.done(); }
        });
      };
      letter();
    },
    win() {
      if (g.over) return;
      g.over = true; g.chasing = false; score += 50; hud();
      if (missed) stumbled.add(word); else clean++;
      el('.chaser')?.classList.add('flee'); el('.arena')?.classList.remove('danger');
      allMissed += missed; record(word, missed, game.writes, '게임 쓰기'); cheer(); adjust(!missed && !hurtNow);
      tell(game.cheer, false, false); speak(soundName(word)); g.at++;
      if (type === 'monster') document.body.className = 'game ' + game.sky(g.at);
      g.later(() => g.at < ROUNDS ? next() : finish(true), 1600);
    }
  };
  function adjust(well) {
    if (well) { if (++streak >= 2 && lv < ladder.length - 1) { lv++; streak = 0; } }
    else { streak = 0; if ((hurtNow || missed >= 3) && lv > 0) lv--; }
    me.lv[course.id] = lv; save();
  }
  function pick() {
    g.set = ladder[lv];
    let pool = g.set.items.filter(w => !used.has(w)); if (!pool.length) pool = g.set.items;
    const hard = pool.filter(w => me.miss[w]);
    const w = shuffle(hard.length && Math.random() < .5 ? hard : pool)[0];
    used.add(w); return w;
  }
  /* 적의 움직임. 획을 긋는 동안에는 멈춰서, 서두르지 않고 바르게 쓸 수 있게 한다. */
  function tick(now) {
    if (my !== turn) return;
    const dt = Math.min(100, now - (last || now)); last = now;
    if (g.chasing && !document.querySelector('dialog[open]')) {
      if (freeze > 0) freeze -= dt;
      else if (!board?.writing) { t += dt / 1000 / sec; if (t >= 1) g.hurt(); }
    }
    const danger = g.chasing && t > .65;
    if (g.move) g.move(t);
    else {
      const a = el('.arena'), c = el('.chaser');
      if (a && c && !g.over) c.style.transform = `translateX(${t * Math.max(0, a.clientWidth - c.offsetWidth - el('.prey').offsetWidth * .8)}px) scale(${(g.at === ROUNDS - 1 ? .95 : .75) + t * .3})`;
    }
    (el('.arena') || el('.pond'))?.classList.toggle('danger', danger);
    if (danger && now - pulse > 700 - t * 250) { pulse = now; beep([90, 0, .1, 'sine'], [80, .14, .1, 'sine']); }
    requestAnimationFrame(tick);
  }
  function next() {
    missed = 0; hurtNow = false; g.over = g.chasing = false; g.move = null; t = 0; freeze = 0; board?.stop(); board = null;
    word = pick();
    document.body.className = 'game ' + game.sky(g.at);
    el('h1').textContent = `${game.name} ${g.at + 1}/${ROUNDS}`;
    g.stage.innerHTML = g.box.innerHTML = ''; el('.cells').innerHTML = ''; hud();
    if (g.at === ROUNDS - 1) { banner('마지막 대장!'); beep([196, 0, .2, 'sawtooth'], [165, .2, .2, 'sawtooth'], [131, .4, .4, 'sawtooth']); }
    game.round(g, word);
  }
  function finish(won) {
    const key = `${type}-${course.id}`, old = me.best[key], got = won ? hearts : 0, record = !old || score > old.score;
    me.best[key] = { stars: Math.max(got, old?.stars || 0), score: Math.max(score, old?.score || 0) };
    if (won) me.games = (me.games || 0) + 1; else allMissed += missed;
    Sheet.add(me, { kind: '게임 결과', stage: course.name, item: game.name, missed: allMissed, why: takeTally(), score, stars: got });
    save(); leave();
    const again = [...stumbled];
    app.innerHTML = `<div class="wrap end"><h1>${won ? `${game.name} 성공!` : '아쉬워요, 다시 도전!'}</h1><div class="trophy">${game.icon()}</div>
      <p class="result">${stars(got)} <b class="jua">${score}점</b></p>
      <p>${record ? (old ? '최고 점수를 새로 세웠어요!' : '첫 기록을 남겼어요!') : `최고 점수는 ${old.score}점이에요.`} 다음에는 ‘${ladder[lv].name}’부터 나와요.</p>
      ${again.length ? `<p>다시 써 볼 것: <b class="jua">${again.join(', ')}</b></p>` : ''}
      <div class="row"><button class="main" id="more">${won ? '한 번 더 하기' : '다시 도전하기'}</button>${again.length ? '<button class="plain" id="retry">다시 써 보기</button>' : ''}<button class="plain" id="other">다른 게임</button><button class="plain" id="back">처음으로</button></div></div>`;
    on('#back', menu); on('#more', () => play(type, course)); on('#other', types);
    on('#retry', () => learn({ id: 'again', items: again, name: '다시 써 볼 글자' }, 0, 1));
    speak(won ? '성공! 참 잘했어요!' : '아쉬워요. 다시 도전해 봐요!');
  }
  next(); requestAnimationFrame(tick);
}

// ---------- 교사용 ----------
const HOME = 'https://junhyungwag.github.io/vibecoding/hangul-order/';
/* 내려받은 파일로 열었을 때는 그 파일의 주소를 쓴다. */
const studentLink = () => (location.protocol === 'file:' || location.hostname.endsWith('github.io') ? location.href.split('#')[0] : HOME) + '#sheet=' + Sheet.id();
const TROUBLE = {
  password: '비밀번호가 맞지 않아요.', locked: '비밀번호를 여러 번 틀려 10분 동안 잠겼어요.',
  server: '시트에서 오류가 났어요. 붙여 넣은 코드와 배포 설정을 확인해 주세요.',
  net: '시트에 연결하지 못했어요. 인터넷과 배포 설정(액세스 권한: 모든 사용자)을 확인해 주세요. claude.ai 미리보기에서는 연결되지 않아요.'
};
async function report(password, since, to) {
  let a; try { a = await Sheet.call({ action: 'report', password, since }, to); } catch { a = { error: 'net' }; }
  return a.ok ? a : { trouble: TROUBLE[a.error] || TROUBLE.server };
}
async function copy(text, button) {
  const before = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = '복사했어요'; }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); button.textContent = document.execCommand('copy') ? '복사했어요' : '복사하지 못했어요'; t.remove(); }
  setTimeout(() => { button.textContent = before; }, 1800);
}

function teacherDoor() {
  leave();
  app.innerHTML = `<div class="wrap page">${bar('교사용')}<form class="door"><label for="pw">비밀번호</label><input id="pw" type="password" autocomplete="current-password" required><p class="note" role="alert"></p>
    <div class="row"><button class="main">들어가기</button><button type="button" class="plain" id="redo">시트 다시 연결하기</button></div></form></div>`;
  on('#back', login); on('#redo', teacherSetup);
  const form = app.querySelector('form'), my = turn; form.querySelector('#pw').focus();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const pw = form.querySelector('#pw').value, go = form.querySelector('.main'), note = form.querySelector('.note');
    go.disabled = true; note.textContent = '확인하고 있어요.';
    const a = await report(pw, 0); if (my !== turn) return;
    go.disabled = false; if (a.trouble) { note.textContent = a.trouble; return; }
    teacherRoom(a.students, pw);
  });
}

function teacherSetup() {
  leave();
  app.innerHTML = `<div class="wrap page">${bar('교사용: 구글 시트 연결')}<div class="setup"><p>처음 한 번만 연결하면 학생 기록이 선생님의 구글 시트에 쌓입니다.</p><ol>
    <li><b>새 시트 열기</b><p><a href="https://sheets.new" target="_blank" rel="noopener">새 구글 시트</a>를 만들고, 메뉴에서 확장 프로그램, Apps Script를 차례로 누릅니다.</p></li>
    <li><b>비밀번호 정하고 코드 붙여 넣기</b><p>교사용 화면에 들어올 비밀번호를 여섯 자 이상으로 정합니다. 코드를 복사해서 Apps Script에 있던 내용을 모두 지우고 붙여 넣은 뒤 저장합니다.</p><div class="row"><input id="new-pw" type="text" minlength="6" maxlength="40" autocomplete="off" aria-label="새 비밀번호" placeholder="새 비밀번호"><button class="main" id="copy-code">코드 복사</button></div></li>
    <li><b>웹 앱으로 배포하기</b><p>배포, 새 배포, 유형 선택(톱니바퀴), 웹 앱을 차례로 누릅니다. 실행 사용자는 ‘나’, 액세스 권한은 ‘모든 사용자’로 고르고 배포합니다. ‘Google 계정이 있는 모든 사용자’가 아닙니다. 권한 승인 창이 나오면 선생님 계정으로 허용합니다. ‘확인되지 않은 앱’이라는 경고가 나오면 고급을 누르고 이동을 누릅니다.</p></li>
    <li><b>주소 붙여 넣기</b><p>배포한 뒤 나오는 웹 앱 URL을 붙여 넣습니다. 주소는 /exec로 끝납니다.</p><div class="row"><input id="url" type="url" autocomplete="off" aria-label="웹 앱 URL" placeholder="https://script.google.com/macros/s/.../exec"><button class="main" id="link">연결하기</button></div></li></ol>
    <p class="note" role="alert"></p><div class="row"><button class="plain" id="sample">예시 화면 보기</button></div></div></div>`;
  const pw = app.querySelector('#new-pw'), note = app.querySelector('.note'), my = turn;
  const okay = () => { if (pw.value.length >= 6) return true; note.textContent = '비밀번호를 여섯 자 이상 써 주세요.'; pw.focus(); return false; };
  on('#back', login); on('#sample', () => teacherRoom(sampleClass(), null));
  on('#copy-code', el => { if (okay()) { note.textContent = ''; copy(Sheet.code(pw.value), el); } });
  on('#link', async el => {
    const id = Sheet.idOf(app.querySelector('#url').value);
    if (!id) { note.textContent = '웹 앱 URL이 아니에요. /exec로 끝나는 주소를 붙여 넣어 주세요.'; return; }
    if (!okay()) return;
    el.disabled = true; note.textContent = '연결하고 있어요.';
    const a = await report(pw.value, 0, id); if (my !== turn) return;
    el.disabled = false; if (a.trouble) { note.textContent = a.trouble; return; }
    Sheet.connect(id); teacherRoom(a.students, pw.value);
  });
}

function sampleClass() {
  const all = COURSES.map(c => c.sets.flatMap(s => s.items));
  return [[1, '가온', 30, { order: 9, start: 2 }], [2, '나래', 74, { direction: 3 }], [3, '다솜', 12, { order: 14, merge: 5 }], [4, '라온', 51, { shape: 4, order: 2 }], [5, '마루', 40, { split: 6 }]].map(([num, name, n, why], i) => {
    const words = {}; all.flat().slice(0, n).forEach((w, k) => { words[w] = [1 + k % 2, (k * 7 + i * 3) % 5 === 0 ? 2 + (k + i) % 3 : 0]; });
    return { grade: 1, cls: 1, num, name, last: Date.now() - i * 5e7, wrote: Math.round(n * 1.5), games: 6 - i, won: 4 - Math.min(i, 3), words, why };
  });
}

function teacherRoom(students, password, since = 0) {
  leave();
  const RANGE = [['오늘', () => new Date().setHours(0, 0, 0, 0)], ['최근 7일', () => new Date().setHours(0, 0, 0, 0) - 6 * 864e5], ['전체', () => 0]];
  const my = turn, sample = password === null, classes = [...new Set(students.map(s => `${s.grade}-${s.cls}`))].sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));
  let range = since ? (since === RANGE[0][1]() ? 0 : 1) : 2, room = '';
  app.innerHTML = `<div class="wrap page">${bar(sample ? '교사용: 예시 화면' : '교사용', sample ? '뒤로' : '나가기')}
    ${sample ? '<p class="tip">지어낸 학생으로 보여 주는 예시입니다.</p>' : ''}
    <div class="tools"><div class="steps">${RANGE.map((x, i) => `<button data-r="${i}" aria-pressed="${i === range}" ${sample ? 'disabled' : ''}>${x[0]}</button>`).join('')}</div>
      <label>반<select id="room"><option value="">모두</option>${classes.map(c => `<option value="${esc(c)}">${esc(c.replace('-', '학년 '))}반</option>`).join('')}</select></label>
      ${sample ? '' : '<button class="main" id="share">학생용 주소 복사</button>'}</div>
    <div id="table"></div></div>`;
  on('#back', sample ? teacherSetup : login); on('#share', el => copy(studentLink(), el));
  on('[data-r]', async el => {
    const from = RANGE[el.dataset.r][1](); el.textContent = '불러오는 중';
    const a = await report(password, from); if (my !== turn) return;
    if (a.trouble) { app.querySelector('#table').innerHTML = `<p class="tip">${a.trouble}</p>`; return; }
    teacherRoom(a.students, password, from);
  });
  const pick = app.querySelector('#room'); pick.addEventListener('change', () => { room = pick.value; draw(); });
  const when = ms => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  function draw() {
    const list = students.filter(s => !room || `${s.grade}-${s.cls}` === room).sort((a, b) => a.grade - b.grade || a.cls - b.cls || a.num - b.num), box = app.querySelector('#table');
    if (!list.length) { box.innerHTML = '<p class="tip">이 기간에 쌓인 기록이 없어요. 학생 기기는 ‘학생용 주소’로 한 번 열어야 이 시트에 연결됩니다.</p>'; return; }
    const sum = {}; list.forEach(s => Object.entries(s.words).forEach(([w, [, m]]) => { if (m) { sum[w] = sum[w] || [0, 0]; sum[w][0] += m; sum[w][1]++; } }));
    const top = Object.entries(sum).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8);
    const done = (s, c) => { const all = c.sets.flatMap(k => k.items); return `${all.filter(w => s.words[w]).length}/${all.length}`; };
    box.innerHTML = `<section class="card"><h2>많이 틀린 글자</h2><p class="hard">${top.length ? top.map(([w, [m, n]]) => `<span><b>${esc(w)}</b>${m}번, ${n}명</span>`).join('') : '틀린 기록이 없어요.'}</p></section>
      <section class="card scroll"><table><thead><tr><th>학생</th>${COURSES.map(c => `<th>${c.name}</th>`).join('')}<th>쓴 횟수</th><th>게임 성공</th><th>자주 틀린 까닭</th><th>많이 틀린 글자</th><th>마지막 기록</th></tr></thead><tbody>${list.map(s => {
        const why = Object.entries(s.why).sort((a, b) => b[1] - a[1])[0], hard = Object.entries(s.words).filter(e => e[1][1]).sort((a, b) => b[1][1] - a[1][1]).slice(0, 4).map(e => e[0]);
        return `<tr><th>${room ? '' : `${esc(s.grade)}-${esc(s.cls)} `}${esc(s.num)}번 ${esc(s.name)}</th>${COURSES.map(c => `<td>${done(s, c)}</td>`).join('')}<td>${esc(s.wrote)}</td><td>${esc(s.won)}/${esc(s.games)}</td><td>${why ? `${WHY[why[0]] || ''} (${esc(why[1])})` : ''}</td><td class="jua">${esc(hard.join(' '))}</td><td>${when(s.last)}</td></tr>`; }).join('')}</tbody></table></section>
      <p class="tip">학생 이름은 시트로 보내지 않습니다. 시트의 ‘명단’ 탭에 학년, 반, 번호, 이름을 적으면 이 표에 이름이 나옵니다.</p>`;
  }
  draw();
}

// ---------- 설정 ----------
const dlg = document.getElementById('settings'), wipe = document.getElementById('wipe');
function openSettings() {
  dlg.querySelector(`[name=level][value=${store.level}]`).checked = true;
  dlg.querySelector(`[name=speed][value=${store.speed || 'normal'}]`).checked = true;
  dlg.querySelector('#opt-voice').checked = store.voice; dlg.querySelector('#opt-sound').checked = store.sound;
  wipe.textContent = me ? '내 기록 지우기' : '모든 학생 기록 지우기'; delete wipe.dataset.sure;
  dlg.showModal();
}
dlg.addEventListener('change', () => {
  store.level = dlg.querySelector('[name=level]:checked').value; store.speed = dlg.querySelector('[name=speed]:checked').value;
  store.voice = dlg.querySelector('#opt-voice').checked; store.sound = dlg.querySelector('#opt-sound').checked; save();
});
wipe.addEventListener('click', () => {
  if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = '한 번 더 누르면 지워져요'; return; }
  if (me) { Object.assign(me, blank({ grade: me.grade, cls: me.cls, num: me.num, name: me.name })); save(); menu(); } else { store.students = {}; write(local, 'charye.v1', null); save(); }
  wipe.textContent = '기록을 지웠어요'; delete wipe.dataset.sure;
});
document.getElementById('set-close').addEventListener('click', () => dlg.close());

Sheet.start();
me = store.students[read(session, SEAT)] || null;
me ? menu() : login();
}

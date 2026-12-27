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
let store = { students: {}, level: 'easy', voice: true, sound: true, ...read(local, KEY) };
let me = null;
const save = () => write(local, KEY, store);
const blank = who => ({ ...who, done: {}, miss: {}, why: {}, days: {}, beaten: 0, games: 0 });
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
function record(word, missed, wrote = true) {
  if (wrote) {
    me.done[word] = 1;
    if (missed) me.miss[word] = (me.miss[word] || 0) + missed; else delete me.miss[word];
  }
  me.days[today()] = (me.days[today()] || 0) + 1; save();
}
const slip = type => { me.why[type] = (me.why[type] || 0) + 1; save(); };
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
function leave() { clearTimeout(timer); turn++; board?.stop(); board = null; window.speechSynthesis?.cancel?.(); document.body.className = ''; scrollTo(0, 0); }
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
      <div class="row"><button class="main big">들어가기</button><button type="button" class="plain" id="open-set">설정</button></div></form>${heroArt()}</div>`;
  on('#open-set', openSettings);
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
  on('[data-go]', el => el.dataset.go === 'log' ? log() : courses(el.dataset.go));
}

const MODE = { learn: '학습하기', play: '게임하기' };
const finished = items => items.filter(i => me.done[i]).length;
function courses(mode) {
  leave(); document.body.className = mode === 'play' ? 'game night' : '';
  app.innerHTML = `<div class="wrap page">${bar(MODE[mode])}<nav class="menu">${COURSES.map(c => {
    const word = { jamo: 'ㄱ', syll: '가', word: '나무' }[c.id];
    return `<button data-c="${c.id}"><span class="sample">${[...word].map(h => mini(h, '#20264f')).join('')}</span><span><small>${c.step}</small>${c.name}</span></button>`; }).join('')}</nav></div>`;
  on('#back', menu); on('[data-c]', el => sets(mode, COURSES.find(c => c.id === el.dataset.c)));
}

function sets(mode, course) {
  leave(); document.body.className = mode === 'play' ? 'game night' : '';
  app.innerHTML = `<div class="wrap page">${bar(`${MODE[mode]}: ${course.step} ${course.name}`, '뒤로')}<div class="two">${course.columns.map(col => `<section><h2>${col.name}</h2>${col.sets.map(s => {
    const n = finished(s.items);
    return `<button data-s="${s.id}"><b>${s.name}</b><span class="items">${s.items.join(' ')}</span><span class="count">${n === s.items.length ? '모두 완성' : `${s.items.length}개 중 ${n}개 완성`}</span></button>`; }).join('')}</section>`).join('')}</div></div>`;
  on('#back', () => courses(mode));
  on('[data-s]', el => { const s = course.sets.find(x => x.id === el.dataset.s); mode === 'play' ? types(s) : learn(s); });
}
const courseOf = set => COURSES.find(c => c.sets.some(s => s.id === set.id));
const up = set => { const c = courseOf(set); c ? sets('learn', c) : menu(); };

const WHY = { order: '순서가 바뀌었어요', direction: '방향이 반대였어요', start: '시작하는 곳이 달랐어요', merge: '두 획을 이어 썼어요', split: '한 획을 끊어 썼어요', shape: '회색 글자에서 벗어났어요' };
function log() {
  leave();
  const again = weak(), why = Object.entries(me.why).sort((a, b) => b[1] - a[1]).slice(0, 3), days = Object.entries(me.days).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 5);
  app.innerHTML = `<div class="wrap page">${bar('학습 기록')}<div class="log">
    <section><h2>완성한 글자</h2>${COURSES.map(c => { const all = c.sets.flatMap(s => s.items), n = finished(all); return `<div class="meter"><span>${c.name}</span><i><u style="width:${n / all.length * 100}%"></u></i><span>${n}/${all.length}</span></div>`; }).join('')}<p>끝까지 한 게임: <b>${me.games || 0}판</b>, 물리친 먹물 괴물: <b>${me.beaten}마리</b></p></section>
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
const pond = () => `<svg class="pond" viewBox="0 0 400 190" role="img" aria-label="연못을 건너는 개구리"><rect y="70" width="400" height="120" rx="20" fill="#3f9fc4"/><path d="M0 70H70Q84 130 60 190H20Q0 190 0 170ZM400 70H330Q316 130 340 190H380Q400 190 400 170Z" fill="#7cc36a"/>${[100, 150, 200, 250, 300].map((x, i) => `<ellipse cx="${x}" cy="${128 + i % 2 * 14}" rx="20" ry="9" fill="#cfd4dd"/>`).join('')}<path d="M372 96V38" stroke="#20264f" stroke-width="4"/><path d="M372 38L340 50L372 62Z" fill="#d93a26"/><g class="hopper"><g class="hop">${frog}</g></g></svg>`;

/* 게임 유형. round(g, word)는 한 판을 진행하고 끝나면 g.win()을 부른다. */
const GAMES = {
  monster: {
    name: '괴물 물리치기', how: '순서대로 쓰면 괴물이 사라져요.', writes: true, unit: '괴물',
    icon: () => monster(0), sky: i => 'night n' + i, cheer: '괴물이 사라졌어요!',
    round(g, word) {
      const total = [...word].reduce((s, h) => s + glyph(h).length, 0);
      g.stage.innerHTML = monster(g.at) + `<div class="shield" role="img" aria-label="괴물의 방패">${'<i></i>'.repeat(total)}</div>`;
      const m = g.stage.querySelector('.monster'), act = n => { m.classList.remove('hit', 'laugh'); restart(m, n); };
      g.tell(`${soundName(word)}, 순서대로 써요!`);
      g.write(word, { guide: true, patience: 2 }, {
        hit: n => { g.stage.querySelectorAll('.shield i').forEach((el, k) => el.classList.toggle('off', k < n)); act('hit'); },
        miss: () => act('laugh'),
        done: () => { me.beaten++; m.classList.remove('hit', 'laugh'); m.classList.add('gone'); g.win(); }
      });
    }
  },
  balloon: {
    name: '풍선 터뜨리기', how: '먼저 쓰는 획부터 풍선을 톡톡 눌러요.', writes: false, unit: '글자',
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
          if (busy || k >= strokes.length) return;
          const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 100, y = (e.clientY - b.top) / b.height * 100;
          const left = spots.map((q, i) => [i, Math.hypot(q[0] - x, q[1] - y)]).filter(q => q[0] >= k).sort((a, z) => a[1] - z[1])[0];
          if (left[1] > Math.max(8, r * 1.8)) return;
          const el = svg.querySelector(`[data-k="${left[0]}"]`);
          if (left[0] !== k) { slips++; restart(el, 'shake'); if (slips > 1) svg.querySelector(`[data-k="${k}"]`).classList.add('glow'); g.miss('order', '더 먼저 쓰는 획이 있어요.'); return; }
          el.remove(); slips = 0; k++; good(k);
          ink.insertAdjacentHTML('beforeend', `<path d="${path(strokes[k - 1].pts)}" fill="none" stroke="#20264f" stroke-width="${w * .82}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 2"/>`);
          ink.lastElementChild.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: calm ? 1 : 350 });
          if (k === strokes.length) { busy = true; c++; g.cells(word, c); if (c < word.length) g.later(letter, 700); else g.win(); }
        });
      };
      g.stage.innerHTML = this.icon();
      g.tell('먼저 쓰는 획부터 눌러요!'); letter();
    }
  },
  frog: {
    name: '개구리 징검다리', how: '순서를 기억했다가 회색 글자 없이 써요.', writes: true, unit: '글자',
    icon: () => `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="150" rx="86" ry="30" fill="#3f9fc4"/><ellipse cx="100" cy="146" rx="52" ry="18" fill="#cfd4dd"/><g transform="translate(100 98) scale(1.9)">${frog}</g></svg>`,
    sky: () => 'pond-sky', cheer: '개구리가 연못을 건넜어요!',
    round(g, word) {
      const total = [...word].reduce((s, h) => s + glyph(h).length, 0);
      g.stage.innerHTML = pond();
      const f = g.stage.querySelector('.hopper'), hop = f.firstElementChild, go = n => { f.style.transform = `translate(${36 + 328 * n / total}px,${n === 0 || n === total ? 66 : 104}px)`; };
      go(0);
      g.write(word, { guide: false, patience: 2, preview: true }, {
        hit: n => { go(n); restart(hop, 'jump'); }, miss: () => restart(hop, 'shake'), done: () => g.win()
      });
    }
  },
  judge: {
    name: '누가 맞게 썼을까', how: '두 친구가 쓰는 모습을 보고 바르게 쓴 친구를 골라요.', writes: false, unit: '문제',
    icon: () => `<span class="pair">${face.cat}${face.rabbit}</span>`, sky: () => 'peach', cheer: '바르게 쓴 친구를 찾았어요!',
    async round(g, word) {
      const ch = [...word].sort((a, b) => glyph(b).length - glyph(a).length)[0], right = glyph(ch), bad = Strokes.mistake(right);
      const who = ['cat', 'rabbit'], names = { cat: '고양이', rabbit: '토끼' }, answer = who[Math.floor(Math.random() * 2)];
      g.stage.innerHTML = '';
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
      };
      g.box.querySelector('#replay').addEventListener('click', show);
      g.box.querySelectorAll('[data-w]').forEach(el => el.addEventListener('click', () => {
        if (g.over) return;
        if (el.dataset.w === answer) { run++; board?.stop(); el.classList.add('right'); g.win(); }
        else { el.disabled = true; g.miss('look', bad.type === 'order' ? `${names[el.dataset.w]}는 순서를 바꿔 썼어요.` : `${names[el.dataset.w]}는 한 획을 거꾸로 썼어요.`); }
      }));
      show();
    }
  },
  guess: {
    name: '무엇을 쓰고 있을까', how: '한 획씩 나타나는 글자를 보고 알아맞혀요.', writes: false, unit: '문제',
    icon: () => `<svg viewBox="0 0 200 200" aria-hidden="true"><rect x="22" y="22" width="156" height="156" rx="20" fill="#e9ddfa"/><path d="M66 60V140" stroke="#20264f" stroke-width="16" stroke-linecap="round"/><text x="126" y="138" text-anchor="middle" font-family="Jua,sans-serif" font-size="104" fill="#d93a26">?</text></svg>`,
    sky: () => 'lilac', cheer: '맞혔어요!',
    async round(g, word) {
      const others = shuffle(g.set.items.filter(w => w !== word && (w.length === 1 || w[0] !== word[0]))).slice(0, 3);
      g.stage.innerHTML = `<div class="choices">${shuffle([word, ...others]).map(w => `<button class="plain" data-a="${w}">${w}</button>`).join('')}</div>`;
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
        else { el.disabled = true; g.miss('look', '획이 나타나는 모습을 다시 보아요.'); show(); }
      }));
      g.tell('무엇을 쓰고 있을까요?'); show();
    }
  }
};

function types(set) {
  leave(); document.body.className = 'game night';
  app.innerHTML = `<div class="wrap page">${bar(`${courseOf(set).step} ${courseOf(set).name}, ${set.name}`, '뒤로')}<nav class="types">${Object.entries(GAMES).map(([id, t]) => `<button data-t="${id}"><span class="art">${t.icon()}</span><b>${t.name}</b><small>${t.how}</small></button>`).join('')}</nav></div>`;
  on('#back', () => sets('play', courseOf(set))); on('[data-t]', el => play(set, el.dataset.t));
}

function play(set, type) {
  leave();
  const game = GAMES[type], my = turn, stumbled = new Set();
  let list = shuffle(set.items); while (list.length < 5) list = list.concat(shuffle(set.items)); list = list.slice(0, 5);
  let clean = 0, missed = 0;
  app.innerHTML = `<div class="wrap"><div class="bar"><button class="plain" id="back">뒤로</button><h1></h1></div>
    <div class="work t-${type}"><div class="side"><div class="stage"></div><div class="cells"></div><p class="say"></p></div><div class="board-box"></div></div></div>`;
  on('#back', () => types(set));
  const g = {
    set, at: 0, over: false, tell, stage: app.querySelector('.stage'), box: app.querySelector('.board-box'),
    alive: () => my === turn,
    later: (f, ms) => later(() => my === turn && f(), ms),
    cells(word, c) { app.querySelector('.cells').innerHTML = word.length > 1 ? [...word].map((h, n) => `<span class="cell" aria-current="${n === c}">${mini(h, n < c ? '#20264f' : '#dcdce2')}</span>`).join('') : ''; },
    miss(why, text) { missed++; if (WHY[why]) slip(why); wrong(); tell(text, true); },
    /* 낱말을 한 글자씩 쓰게 한다. */
    write(word, opt, call) {
      let c = 0, before = 0;
      const letter = async () => {
        if (!g.alive()) return;
        g.cells(word, c); board?.stop();
        if (opt.preview) {
          tell('순서를 잘 기억해요.'); board = makeBoard(g.box, word[c], { guide: true, marks: false });
          if (!await board.demo(null, 160) || !g.alive()) return;
          await wait(500); if (!g.alive()) return;
          tell('이제 기억해서 써요!');
        }
        const b = board = makeBoard(g.box, word[c], {
          guide: opt.guide, marks: false, patience: opt.patience,
          onStroke: n => call.hit(before + n),
          onMiss: (why, text) => { missed++; slip(why); call.miss(); tell(text, true); },
          onDone: () => { before += b.count; c++; g.cells(word, c); if (c < word.length) g.later(letter, 500); else call.done(); }
        });
      };
      letter();
    },
    win() {
      if (g.over) return;
      g.over = true;
      const word = list[g.at];
      if (missed) stumbled.add(word); else clean++;
      record(word, missed, game.writes); cheer();
      tell(game.cheer, false, false); speak(soundName(word)); g.at++;
      if (type === 'monster') document.body.className = 'game ' + game.sky(g.at);
      g.later(() => g.at < list.length ? next() : finish(), 1600);
    }
  };
  function next() {
    missed = 0; g.over = false; board?.stop(); board = null;
    document.body.className = 'game ' + game.sky(g.at);
    app.querySelector('h1').textContent = `${game.name} ${g.at + 1}/${list.length}`;
    g.stage.innerHTML = g.box.innerHTML = ''; app.querySelector('.cells').innerHTML = '';
    game.round(g, list[g.at]);
  }
  function finish() {
    me.games = (me.games || 0) + 1; save(); leave();
    const again = [...stumbled];
    app.innerHTML = `<div class="wrap end"><h1>${game.name} 성공!</h1><div class="trophy">${game.icon()}</div>
      <p>${clean ? `${list.length}개 중 ${clean}개는 한 번도 틀리지 않았어요.` : '끝까지 포기하지 않고 해냈어요.'}</p>
      ${again.length ? `<p>다시 써 볼 것: <b class="jua">${again.join(', ')}</b></p>` : ''}
      <div class="row">${again.length ? '<button class="main" id="retry">다시 써 보기</button>' : ''}<button class="${again.length ? 'plain' : 'main'}" id="more">한 번 더 하기</button><button class="plain" id="other">다른 게임</button><button class="plain" id="back">처음으로</button></div></div>`;
    on('#back', menu); on('#more', () => play(set, type)); on('#other', () => types(set));
    on('#retry', () => learn({ ...set, id: 'again', items: again, name: '다시 써 볼 글자' }, 0, 1));
    speak('성공! 참 잘했어요!');
  }
  next();
}

// ---------- 설정 ----------
const dlg = document.getElementById('settings'), wipe = document.getElementById('wipe');
function openSettings() {
  dlg.querySelector(`[value=${store.level}]`).checked = true;
  dlg.querySelector('#opt-voice').checked = store.voice; dlg.querySelector('#opt-sound').checked = store.sound;
  wipe.textContent = me ? '내 기록 지우기' : '모든 학생 기록 지우기'; delete wipe.dataset.sure;
  dlg.showModal();
}
dlg.addEventListener('change', () => {
  store.level = dlg.querySelector('[name=level]:checked').value;
  store.voice = dlg.querySelector('#opt-voice').checked; store.sound = dlg.querySelector('#opt-sound').checked; save();
});
wipe.addEventListener('click', () => {
  if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = '한 번 더 누르면 지워져요'; return; }
  if (me) { Object.assign(me, blank({ grade: me.grade, cls: me.cls, num: me.num, name: me.name })); save(); menu(); } else { store.students = {}; write(local, 'charye.v1', null); save(); }
  wipe.textContent = '기록을 지웠어요'; delete wipe.dataset.sure;
});
document.getElementById('set-close').addEventListener('click', () => dlg.close());

me = store.students[read(session, SEAT)] || null;
me ? menu() : login();
}

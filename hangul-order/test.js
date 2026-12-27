/* 실행: node hangul-order/test.js */
const assert = require('assert');
const S = require('./strokes.js');
const { COURSES, NAMES } = require('./data.js');

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
assert.equal(new Set(COURSES.flatMap(c => c.sets.map(s => s.id))).size, COURSES.flatMap(c => c.sets).length);
const batchim = ch => ch >= '가' && ch <= '힣' && (ch.charCodeAt(0) - 0xAC00) % 28;
const TWIN = [2, 20], ONE = [1, 4, 7, 8, 16, 17, 19, 21, 22, 23, 24, 25, 26, 27];
for (const c of COURSES.slice(1)) {
  const [no, yes] = c.columns;
  for (const w of no.sets.flatMap(s => s.items)) assert(![...w].some(batchim), w + ': 받침이 없어야 함');
  const has = (set, f) => set.items.forEach(w => assert([...w].some(h => batchim(h) && f(batchim(h))), w + ': ' + set.name));
  has(yes.sets[0], n => ONE.includes(n)); has(yes.sets[1], n => TWIN.includes(n)); has(yes.sets[2], n => !ONE.includes(n) && !TWIN.includes(n));
}

// 아이 손글씨처럼 전체가 밀리고 선이 흔들린 획
const wobble = (pts, shift, shake) => {
  const dx = rnd() * 2 * shift, dy = rnd() * 2 * shift;
  return S.resample(pts, 30).map(p => [p[0] + dx + rnd() * 2 * shake, p[1] + dy + rnd() * 2 * shake]);
};
const chars = [...new Set(COURSES.flatMap(c => c.sets.flatMap(s => s.items.flatMap(w => [...w]))))];
const count = { 'ㄱ': 1, 'ㄴ': 1, 'ㄷ': 2, 'ㄹ': 3, 'ㅁ': 3, 'ㅂ': 4, 'ㅅ': 2, 'ㅇ': 1, 'ㅈ': 2, 'ㅊ': 3, 'ㅋ': 2, 'ㅌ': 3, 'ㅍ': 4, 'ㅎ': 3, 'ㅏ': 2, 'ㅑ': 3, 'ㅓ': 2, 'ㅕ': 3, 'ㅗ': 2, 'ㅛ': 3, 'ㅜ': 2, 'ㅠ': 3, 'ㅡ': 1, 'ㅣ': 1, 'ㅐ': 3, 'ㅔ': 3, 'ㅘ': 4, 'ㅝ': 4 };
for (const j in count) assert.equal(S.glyph(j).length, count[j], j + ' 획수');
for (const c of COURSES[0].sets.flatMap(s => s.items)) assert(NAMES[c], c + ' 이름');

const tally = {};
const run = (name, want, f, loose) => {
  let n = 0, hit = 0; const bad = {};
  for (const ch of chars) { const g = S.glyph(ch); g.forEach((_, k) => f(g, k, (u, at = k) => {
    n++; const r = S.judge(u, g, at, 'easy', loose).type;
    if (want.includes(r)) hit++; else (bad[r] = bad[r] || []).push(ch + (k + 1));
  })); }
  tally[name] = hit / n;
  console.log(name, `${hit}/${n}`, (100 * hit / n).toFixed(1) + '%', Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [...new Set(v)].slice(0, 14).join(' ')])));
};
run('바르게 쓴 획', ['ok'], (g, k, t) => { for (let i = 0; i < 20; i++) t(wobble(g[k].pts, 3, 1.2)); });
run('회색 글자 없이 쓴 획', ['ok'], (g, k, t) => { for (let i = 0; i < 10; i++) t(wobble(g[k].pts, 5, 1.5)); }, true);
run('순서를 바꾼 획', ['order'], (g, k, t) => { for (let j = k + 1; j < g.length; j++) t(wobble(g[j].pts, 2, 1)); });
run('거꾸로 쓴 획', ['direction'], (g, k, t) => { if (S.length(g[k].pts) >= 12) t(wobble(g[k].pts, 2, 1).reverse()); });
run('이어 쓴 획', ['merge'], (g, k, t) => { if (g[k + 1] && g[k + 1].jamo === g[k].jamo) t(wobble(g[k].pts.concat(g[k + 1].pts), 1.5, .8)); });
run('꺾는 획을 끊어 쓴 것', ['split', 'shape'], (g, k, t) => { if (['ㄱ', 'ㄴ'].includes(g[k].jamo)) t(wobble(S.resample(g[k].pts, 41).slice(0, 20), 1.5, .8)); });
assert(tally['바르게 쓴 획'] > .98);
assert(tally['회색 글자 없이 쓴 획'] > .93);
assert(tally['순서를 바꾼 획'] > .97);
assert(tally['거꾸로 쓴 획'] > .97);
assert(tally['이어 쓴 획'] > .97);
assert(tally['꺾는 획을 끊어 쓴 것'] > .97);
console.log('통과');

// 시트 코드: 구글 서비스를 흉내 내어 저장과 교사용 요청을 확인한다.
{
  const Sheet = require('./sheet.js'), vm = require('vm');
  const tabs = {}, cache = {};
  const tab = () => { const rows = []; return { rows, appendRow: r => rows.push(r), setFrozenRows() {}, getLastRow: () => rows.length, getDataRange: () => ({ getValues: () => rows }),
    getRange: (r, c, h, w) => ({ getValues: () => rows.slice(r - 1, r - 1 + h).map(x => x.slice(c - 1, c - 1 + w)), setValues: v => { assert.equal(v[0].length, w); v.forEach((x, i) => { rows[r - 1 + i] = x; }); } }) }; };
  const book = { getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = tab()) };
  const world = vm.createContext({ SpreadsheetApp: { getActiveSpreadsheet: () => book }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    ContentService: { MimeType: {}, createTextOutput: t => ({ t, setMimeType() { return this; } }) } });
  const pw = '비밀"\\$&`1';
  vm.runInContext(Sheet.code(pw), world);
  const post = q => { world.e = { postData: { contents: JSON.stringify(q) } }; return JSON.parse(vm.runInContext('doPost(e).t', world)); };
  const row = (id, more) => ({ id, at: Date.now(), grade: 2, cls: 1, num: 5, kind: '학습', stage: '낱자', item: 'ㄱ', missed: 1, why: { order: 1 }, ...more });
  assert.equal(post({ action: 'add', rows: [row('a'), row('b', { item: '=1+1' }), row('c', { kind: '게임 결과', item: '괴물 물리치기', stars: 2, score: 300 })] }).added, 3);
  assert.equal(post({ action: 'add', rows: [row('a')] }).added, 0);
  assert.equal(tabs['기록'].rows[2][6], "'=1+1");
  tabs['명단'].rows.push([2, 1, 5, '별이']);
  assert.deepEqual(post({ action: 'report', password: 'x' }), { ok: false, error: 'password' });
  const [s] = post({ action: 'report', password: pw }).students;
  assert.deepEqual([s.name, s.wrote, s.games, s.won, s.why.order, s.words['ㄱ']], ['별이', 2, 1, 1, 3, [1, 1]]);
  for (let i = 0; i < 10; i++) post({ action: 'report', password: 'x' });
  assert.equal(post({ action: 'report', password: pw }).error, 'locked');
  assert.equal(Sheet.idOf('https://script.google.com/macros/s/AKfycbx_123456789012345/exec'), 'AKfycbx_123456789012345');
  assert.equal(Sheet.idOf('https://script.google.com/a/macros/sen.go.kr/s/AKfycbx_123456789012345/exec'), 'AKfycbx_123456789012345');
  assert.equal(Sheet.idOf('https://example.com/s/AKfycbx_123456789012345/exec'), null);
  console.log('시트 코드 통과');
}

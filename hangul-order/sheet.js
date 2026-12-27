/* 구글 시트 연결: 학생 기록 보내기, 교사용 기록 받기, 시트에 붙여 넣을 Apps Script 코드 */
(function (root) {
  'use strict';

  /* 선생님 시트의 Apps Script에 붙여 넣는 코드. 비밀번호는 이 코드 안에만 있고 웹앱에는 저장하지 않는다. */
  const SCRIPT = String.raw`// 차례차례 한글: 학습 기록 저장
const PASSWORD = __PASSWORD__;
const RECORD = ['시각', '학년', '반', '번호', '구분', '단계', '내용', '틀린 횟수', '순서', '방향', '시작점', '이어 씀', '끊어 씀', '모양', '점수', '별', '기록 번호'];
const ROSTER = ['학년', '반', '번호', '이름'];

function doGet() { return ContentService.createTextOutput('차례차례 한글과 연결되었습니다.'); }

function doPost(e) {
  let out;
  try {
    const q = JSON.parse(e.postData.contents);
    out = q.action === 'add' ? add_(q) : q.action === 'report' ? report_(q) : { ok: false, error: 'unknown' };
  } catch (err) { out = { ok: false, error: 'server' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function tab_(name, head) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let s = book.getSheetByName(name);
  if (!s) { s = book.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}
const text_ = v => String(v == null ? '' : v).slice(0, 30).replace(/^[=+@-]/, "'$&");
const num_ = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));

function add_(q) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const s = tab_('기록', RECORD); tab_('명단', ROSTER);
    const last = s.getLastRow(), from = Math.max(2, last - 1500);
    const seen = new Set(last > 1 ? s.getRange(from, RECORD.length, last - from + 1, 1).getValues().map(r => String(r[0])) : []);
    const now = Date.now(), rows = [];
    q.rows.slice(0, 100).forEach(r => {
      const id = text_(r.id);
      if (!id || seen.has(id) || !num_(r.num, 99)) return;
      seen.add(id);
      const w = r.why || {}, at = r.at > now - 6048e5 * 8 && r.at < now + 864e5 ? r.at : now;
      rows.push([new Date(at), num_(r.grade, 6), num_(r.cls, 30), num_(r.num, 99), text_(r.kind), text_(r.stage), text_(r.item), num_(r.missed, 999)]
        .concat(['order', 'direction', 'start', 'merge', 'split', 'shape'].map(k => num_(w[k], 999)), [num_(r.score, 99999), num_(r.stars, 3), id]));
    });
    if (rows.length) s.getRange(last + 1, 1, rows.length, RECORD.length).setValues(rows);
    return { ok: true, added: rows.length };
  } finally { lock.releaseLock(); }
}

function report_(q) {
  const box = CacheService.getScriptCache(), fails = Number(box.get('fails')) || 0;
  if (fails >= 10) return { ok: false, error: 'locked' };
  if (q.password !== PASSWORD) { box.put('fails', String(fails + 1), 600); return { ok: false, error: 'password' }; }
  const names = {};
  tab_('명단', ROSTER).getDataRange().getValues().slice(1).forEach(r => { names[[r[0], r[1], r[2]].join('-')] = String(r[3]); });
  const since = Number(q.since) || 0, all = {};
  tab_('기록', RECORD).getDataRange().getValues().slice(1).forEach(r => {
    const at = new Date(r[0]).getTime();
    if (!(at >= since)) return;
    const key = [r[1], r[2], r[3]].join('-');
    const s = all[key] = all[key] || { grade: r[1], cls: r[2], num: r[3], name: names[key] || '', last: 0, wrote: 0, games: 0, won: 0, words: {}, why: {} };
    s.last = Math.max(s.last, at);
    ['order', 'direction', 'start', 'merge', 'split', 'shape'].forEach((k, i) => { if (r[8 + i]) s.why[k] = (s.why[k] || 0) + Number(r[8 + i]); });
    if (r[4] === '게임 결과') { s.games++; if (r[15] > 0) s.won++; return; }
    s.wrote++;
    const w = s.words[r[6]] = s.words[r[6]] || [0, 0];
    w[0]++; w[1] += Number(r[7]) || 0;
  });
  return { ok: true, students: Object.keys(all).map(k => all[k]) };
}
`;
  const code = password => SCRIPT.replace('__PASSWORD__', () => JSON.stringify(password));

  const ID = 'charye.sheet', QUEUE = 'charye.queue';
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const valid = id => /^[\w-]{20,200}$/.test(id || '');
  const id = () => { const v = get(ID); return valid(v) ? v : null; };
  /* 웹 앱 주소에서 배포 번호만 꺼낸다. */
  const idOf = url => { const m = /^https:\/\/script\.google\.com\/(?:a\/)?macros\/(?:[^/]+\/)?s\/([\w-]{20,200})\/exec/.exec(String(url).trim()); return m ? m[1] : null; };

  async function call(body, to = id()) {
    // text/plain으로 보내야 Apps Script가 사전 요청 없이 받는다.
    const res = await fetch(`https://script.google.com/macros/s/${to}/exec`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(30000) });
    return res.json();
  }

  let sending = false, timer = 0;
  async function flush() {
    clearTimeout(timer);
    const rows = (get(QUEUE) || []).slice(0, 50);
    if (sending || !id() || !rows.length) return;
    sending = true;
    let ok = false;
    try { ok = (await call({ action: 'add', rows })).ok === true; } catch {}
    sending = false;
    if (ok) { const sent = new Set(rows.map(r => r.id)); set(QUEUE, (get(QUEUE) || []).filter(r => !sent.has(r.id))); }
    if ((get(QUEUE) || []).length) timer = setTimeout(flush, ok ? 500 : 60000);
  }
  /* 이름은 보내지 않는다. 인터넷이 끊기면 기기에 두었다가 다시 보낸다. */
  function add(who, row) {
    if (!id()) return;
    const key = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    set(QUEUE, [...(get(QUEUE) || []), { ...row, id: key, at: Date.now(), grade: who.grade, cls: who.cls, num: who.num }].slice(-3000));
    clearTimeout(timer); timer = setTimeout(flush, 2500);
  }

  function start() {
    // 학생용 주소(#sheet=...)로 열면 이 기기를 선생님 시트에 연결한다.
    const m = /^#sheet=([\w-]+)$/.exec(location.hash);
    if (m && valid(m[1])) { set(ID, m[1]); history.replaceState(null, '', location.pathname + location.search); }
    addEventListener('online', flush);
    flush();
  }

  const api = { code, idOf, id, connect: v => set(ID, v), call, add, flush, start, pending: () => (get(QUEUE) || []).length };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Sheet = api;
})(typeof self === 'undefined' ? this : self);

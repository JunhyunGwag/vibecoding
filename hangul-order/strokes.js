/* 자모 획 자료와 채점.
   획은 0~1 좌표의 점 목록이며, 목록 순서가 쓰는 순서이고 점의 순서가 쓰는 방향이다.
   교과서와 다른 획순이 있으면 JAMO의 해당 자모만 고치면 앱 전체에 반영된다. */
(function (root) {
  'use strict';

  const curve = (a, c, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  });
  // 위에서 시작해 왼쪽으로 도는 동그라미
  const ring = (cx, cy, rx, ry, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
    const a = -Math.PI / 2 - (i / n) * 2 * Math.PI;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

  const JAMO = {
    'ㄱ': [[[.1, .12], [.88, .12], [.88, .92]]],
    'ㄴ': [[[.12, .08], [.12, .88], [.92, .88]]],
    'ㄷ': [[[.12, .12], [.88, .12]], [[.12, .12], [.12, .88], [.92, .88]]],
    'ㄹ': [[[.12, .08], [.88, .08], [.88, .49]], [[.12, .49], [.88, .49]], [[.12, .49], [.12, .92], [.94, .92]]],
    'ㅁ': [[[.14, .12], [.14, .88]], [[.14, .12], [.86, .12], [.86, .88]], [[.14, .88], [.86, .88]]],
    'ㅂ': [[[.14, .06], [.14, .92]], [[.86, .06], [.86, .92]], [[.14, .48], [.86, .48]], [[.14, .92], [.86, .92]]],
    'ㅅ': [curve([.5, .08], [.46, .58], [.06, .92]), curve([.47, .42], [.6, .76], [.95, .92])],
    'ㅇ': [ring(.5, .5, .42, .42)],
    'ㅈ': [[[.1, .12], [.86, .12], ...curve([.86, .12], [.62, .66], [.06, .92]).slice(1)], curve([.55, .55], [.68, .8], [.95, .92])],
    'ㅊ': [[[.5, -.06], [.5, .12]], [[.1, .27], [.86, .27], ...curve([.86, .27], [.62, .74], [.06, .96]).slice(1)], curve([.56, .64], [.68, .86], [.95, .96])],
    'ㅋ': [[[.1, .12], [.88, .12], [.88, .92]], [[.1, .5], [.88, .5]]],
    'ㅌ': [[[.12, .08], [.88, .08]], [[.12, .49], [.88, .49]], [[.12, .08], [.12, .92], [.94, .92]]],
    'ㅍ': [[[.08, .12], [.92, .12]], [[.32, .12], [.32, .88]], [[.68, .12], [.68, .88]], [[.04, .88], [.96, .88]]],
    'ㅎ': [[[.5, -.06], [.5, .1]], [[.08, .26], [.92, .26]], ring(.5, .68, .3, .28)],

    'ㅏ': [[[.3, .02], [.3, .98]], [[.3, .48], [.95, .48]]],
    'ㅑ': [[[.3, .02], [.3, .98]], [[.3, .34], [.95, .34]], [[.3, .62], [.95, .62]]],
    'ㅓ': [[[.05, .48], [.7, .48]], [[.7, .02], [.7, .98]]],
    'ㅕ': [[[.05, .34], [.7, .34]], [[.05, .62], [.7, .62]], [[.7, .02], [.7, .98]]],
    'ㅗ': [[[.5, .1], [.5, .8]], [[.03, .8], [.97, .8]]],
    'ㅛ': [[[.34, .1], [.34, .8]], [[.66, .1], [.66, .8]], [[.03, .8], [.97, .8]]],
    'ㅜ': [[[.03, .2], [.97, .2]], [[.5, .2], [.5, .95]]],
    'ㅠ': [[[.03, .2], [.97, .2]], [[.34, .2], [.34, .95]], [[.66, .2], [.66, .95]]],
    'ㅡ': [[[.03, .5], [.97, .5]]],
    'ㅣ': [[[.5, .02], [.5, .98]]],
    'ㅐ': [[[.15, .05], [.15, .95]], [[.15, .48], [.8, .48]], [[.8, .02], [.8, .98]]],
    'ㅒ': [[[.15, .05], [.15, .95]], [[.15, .34], [.8, .34]], [[.15, .62], [.8, .62]], [[.8, .02], [.8, .98]]],
    'ㅔ': [[[0, .48], [.42, .48]], [[.42, .05], [.42, .95]], [[.88, .02], [.88, .98]]],
    'ㅖ': [[[0, .34], [.42, .34]], [[0, .62], [.42, .62]], [[.42, .05], [.42, .95]], [[.88, .02], [.88, .98]]]
  };
  // 세로 모음 왼쪽에 올 때는 ㄱ의 끝이 왼쪽으로 기운다.
  const lean = [[.1, .12], [.86, .12], ...curve([.86, .12], [.8, .62], [.2, .95]).slice(1)];
  const LEAN = { 'ㄱ': [lean], 'ㅋ': [lean, [[.1, .48], [.74, .48]]] };
  // ㅝ, ㅞ에서는 ㅓ의 짧은 획이 ㅜ 아래로 내려온다.
  const LOW = {
    'ㅓ': [[[0, .74], [.7, .74]], [[.7, .02], [.7, .98]]],
    'ㅔ': [[[0, .74], [.42, .74]], [[.42, .05], [.42, .95]], [[.88, .02], [.88, .98]]]
  };

  const PAIR = {
    'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ', 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ',
    'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ'
  };
  const MIX = { 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ' };
  const FLAT = 'ㅗㅛㅜㅠㅡ';
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
  const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
  const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

  const place = (jamo, strokes, [x, y, w, h]) =>
    strokes.map(s => ({ jamo, pts: s.map(p => [x + p[0] * w, y + p[1] * h]) }));

  function consonant(j, box, leaning) {
    const pick = c => (leaning && LEAN[c]) || JAMO[c];
    if (!PAIR[j]) return place(j, pick(j), box);
    const [x, y, w, h] = box, half = w * .47;
    return [...place(j, pick(PAIR[j][0]), [x, y, half, h]), ...place(j, pick(PAIR[j][1]), [x + w - half, y, half, h])];
  }
  function mixed(j, flatBox, tallBox) {
    const [a, b] = MIX[j];
    return [...place(j, JAMO[a], flatBox), ...place(j, (a === 'ㅜ' && LOW[b]) || JAMO[b], tallBox)];
  }

  /* 자모 하나 또는 글자 하나를 0~100 칸에 쓰는 획 목록으로 바꾼다. */
  function glyph(ch) {
    if (MIX[ch]) return mixed(ch, [8, 32, 54, 44], [62, 10, 32, 80]);
    if (JAMO[ch] || PAIR[ch]) {
      if (FLAT.includes(ch)) return place(ch, JAMO[ch], [14, 24, 72, 52]);
      if (JUNG.includes(ch)) return place(ch, JAMO[ch], [28, 12, 44, 76]);
      return consonant(ch, PAIR[ch] ? [10, 24, 80, 52] : [20, 20, 60, 60], false);
    }
    const code = ch.charCodeAt(0) - 0xAC00;
    if (code < 0 || code > 11171) throw new Error('쓸 수 없는 글자: ' + ch);
    const cho = CHO[Math.floor(code / 588)], jung = JUNG[Math.floor(code % 588 / 28)], jong = JONG[code % 28];
    const out = [];
    if (MIX[jung]) {
      out.push(...consonant(cho, jong ? [12, 9, 38, 27] : [12, 14, 40, 34], false));
      out.push(...(jong ? mixed(jung, [5, 38, 52, 20], [62, 6, 30, 54]) : mixed(jung, [5, 52, 54, 32], [62, 8, 30, 84])));
    } else if (FLAT.includes(jung)) {
      out.push(...consonant(cho, jong ? [27, 8, 46, 27] : [25, 10, 50, 38], false));
      out.push(...place(jung, JAMO[jung], jong ? [8, 38, 84, 20] : [8, 52, 84, 36]));
    } else {
      out.push(...consonant(cho, jong ? [9, 11, 44, 38] : [8, 22, 46, 50], true));
      out.push(...place(jung, JAMO[jung], jong ? [59, 6, 33, 52] : [59, 8, 33, 84]));
    }
    if (jong) out.push(...consonant(jong, [25, 65, 52, 28], false));
    return out;
  }

  // ---------- 채점 ----------
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const length = p => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
  function resample(p, n = 28) {
    const total = length(p);
    if (!total) return Array.from({ length: n }, () => p[0]);
    const out = [p[0]];
    let i = 1, walked = 0;
    for (let k = 1; k < n - 1; k++) {
      const goal = total * k / (n - 1);
      while (i < p.length - 1 && walked + dist(p[i - 1], p[i]) < goal) { walked += dist(p[i - 1], p[i]); i++; }
      const seg = dist(p[i - 1], p[i]) || 1, t = (goal - walked) / seg;
      out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]);
    }
    out.push(p[p.length - 1]);
    return out;
  }
  const gap = (a, b) => a.reduce((s, q, i) => s + dist(q, b[i]), 0) / a.length;
  const near = (a, b) => a.reduce((s, q) => s + Math.min(...b.map(r => dist(q, r))), 0) / a.length;
  const chamfer = (a, b) => Math.max(near(a, b), near(b, a));

  const TOLERANCE = { easy: 14, normal: 11, strict: 8 };

  /* 방금 쓴 획을 k번째 획과 비교한다.
     결과: ok | order(다른 획을 먼저) | direction(반대로) | start(시작점) | merge(이어 씀) | split(끊어 씀) | shape */
  function judge(user, strokes, k, level = 'easy', loose = false) {
    // loose: 회색 글자 없이 쓸 때는 자리가 조금 벗어나도 받아 준다.
    const tol = (TOLERANCE[level] || TOLERANCE.easy) * (loose ? 1.5 : 1);
    const want = strokes[k].pts, wantLen = length(want), userLen = length(user);
    const u = resample(user), back = u.slice().reverse();
    // 꼭지처럼 아주 짧은 획은 위치만 본다.
    if (wantLen < 12 && userLen < 22 && gap(u, resample(want)) < tol * .8 && (userLen < 5 || gap(u, resample(want)) <= gap(back, resample(want)))) return { type: 'ok' };
    if (userLen < Math.min(6, wantLen * .4)) return { type: 'shape' };

    let best = { cost: Infinity };
    const offer = (cost, type, extra) => { if (cost < best.cost) best = { cost, type, ...extra }; };
    strokes.forEach((s, j) => {
      const r = resample(s.pts), L = length(s.pts);
      const sizeOff = Math.max(userLen / L, L / userLen);
      const extra = sizeOff > 1.9 ? 6 : 0;
      const w = j === k ? .8 : 1;
      offer((gap(u, r) + extra) * w, j === k ? 'ok' : 'order', { index: j });
      offer((gap(back, r) + extra) * (j === k ? .9 : 1.05), j === k ? 'direction' : 'order', { index: j });
    });
    let joined = want;
    for (let m = k + 1; m < Math.min(strokes.length, k + 4); m++) {
      joined = joined.concat(strokes[m].pts);
      offer(gap(u, resample(joined)) * 1.05, 'merge', { index: m });
    }
    if (userLen < wantLen * .78) {
      const dense = resample(want, 41);
      for (let f = 12; f <= 30; f += 3) offer(gap(u, resample(dense.slice(0, f + 1))) * 1.15 + .4, 'split');
    }
    if (best.cost <= tol) return best;
    // 모양은 맞지만 다른 곳에서 시작했을 때(동그라미 등)
    if (chamfer(u, resample(want)) < tol * .7) return { type: 'start' };
    return { type: 'shape' };
  }

  /* 순서나 방향이 틀린 획 목록을 만든다. '누가 맞게 썼을까' 게임에서 쓴다. */
  function mistake(strokes, random = Math.random) {
    const out = strokes.slice();
    if (out.length > 1 && random() < .7) {
      const i = Math.floor(random() * (out.length - 1));
      [out[i], out[i + 1]] = [out[i + 1], out[i]];
      return { strokes: out, type: 'order' };
    }
    const i = Math.floor(random() * out.length);
    out[i] = { ...out[i], pts: out[i].pts.slice().reverse() };
    return { strokes: out, type: 'direction' };
  }

  const api = { mistake, glyph, judge, length, resample, JAMO, PAIR, MIX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Strokes = api;
})(this);

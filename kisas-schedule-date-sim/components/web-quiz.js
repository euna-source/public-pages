/* OX 퀴즈 움직임 — 웹 코드 값 그대로 옮김(c8c-web dc4881f · 읽기만)
 *   src/pages/discovery/quiz/_constants/timing.ts      (시간 값 전부)
 *   src/pages/discovery/quiz/_constants/design.ts      (거리·크기 · 밀기 안내 비율)
 *   src/pages/discovery/quiz/_hooks/useQuizSwipe.ts    (밀어 답하기 · 확정선 · 스프링 420/38 · 여운 700ms)
 *   src/pages/discovery/quiz/_components/OXQuiz.tsx    (등장·문항 바뀜·마무리 판 순서)
 *   src/pages/discovery/quiz/_components/QuizBrackets.tsx · DoneCheckIcon.tsx
 * 곡선을 적지 않은 시간 값은 motion 라이브러리 기본값(easeInOut)을 쓴다 — OXQuiz.tsx:84 주석과 같음.
 * 쓰는 화면: discovery-web-feed-quiz.html(처음 판) · discovery-web-feed-quiz-answered.html(O를 고른 판).
 * 누르는 곳: 위 브래킷 = 등장 다시 재생(⌥ = 마무리 판) · 판 = 답하기(⌥ = X) · 판을 끌어도 답한다.
 * 동작 줄이기(prefers-reduced-motion)면 시간을 0으로 두어 끝 모습으로 바로 간다.
 */
(function () {
  if (window.__C8WebQuiz) return; window.__C8WebQuiz = 1;

  // timing.ts:23~79 (초 · ms)
  var T = { INTRO_DELAY: 0.9, SPREAD: 0.55, RECLOSE: 0.7, CLEAR: 0.2, CLEAR_OVERLAP: 0.05, FOLLOW_GAP: 0.35,
    Q_REVEAL: 0.4, Q_FADE: 0.3, Q_FADE_DELAY: 0.35, EXIT: 0.15, ENTER: 0.2, CHECK: 0.4, RISE: 0.35,
    DONE_HOLD_MS: 1500, HINT: 2.6, ANSWER_HOLD_MS: 700 };
  var RECLOSE_CLOSING = 0.4;                       // OXQuiz.tsx:80
  var CLOSE = T.RECLOSE * RECLOSE_CLOSING;         // OXQuiz.tsx:111~113 = 0.28
  var RISE_PX = 16;                                // OXQuiz.tsx:152
  var DRAG = { reveal: 0.22, full: 0.62 };         // useQuizSwipe.ts:15
  var SPRING = { k: 420, c: 38 };                  // useQuizSwipe.ts:17 (mass 1)
  var HINT_TIMES = [0, 0.15, 0.3, 0.42, 0.56, 0.71, 0.86, 1]; // useQuizSwipe.ts:31
  // design.ts
  var MOD = { w: 362, h: 432 }, PAD = { x: 15, y: 36 }, BR = { h: 64, t: 30, closedGap: 32 }, PUSH = 125;
  var CIRCLE = { size: 178, overhang: 50 }, CROSS = { bar: 180, t: 30, overhang: 26 };
  var CROSS_SIZE = (CROSS.bar + CROSS.t) / Math.SQRT2;
  var HINT_RATIO = { O: CIRCLE.size * 0.7 / (CIRCLE.size - CIRCLE.overhang), X: CROSS_SIZE * 0.7 / (CROSS_SIZE - CROSS.overhang) };
  var CHECK_PATH = 'M10.61 31.94 L55.19 76.52 L121.09 10.61';  // DoneCheckIcon.tsx:8
  var DONE_MESSAGE = '응답 완료!\n꼭 맞는 제안과\n돌아올게요';     // OXQuiz.tsx:62
  // 다음 문항 예시 = index.test.tsx:164~165
  var QUESTIONS = ['협업할 때 역할을 먼저 정하는 편이다', '마감보다 완성도가 더 중요하다'];
  var DRAG_SLOP = 6; // 누르기와 끌기를 가르는 거리 — 웹 코드에는 없음(포인터 이벤트가 곧바로 끈다). 화면에서 누르기를 살리려고 둠

  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}

  function bezier(x1, y1, x2, y2) {
    function a(p1, p2) { return 1 - 3 * p2 + 3 * p1 } function b(p1, p2) { return 3 * p2 - 6 * p1 } function c(p1) { return 3 * p1 }
    function f(t, p1, p2) { return ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t }
    function d(t, p1, p2) { return 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1) }
    return function (x) { if (x <= 0) return 0; if (x >= 1) return 1; var t = x;
      for (var i = 0; i < 8; i++) { var s = d(t, x1, x2); if (Math.abs(s) < 1e-6) break; t -= (f(t, x1, x2) - x) / s }
      return f(Math.max(0, Math.min(1, t)), y1, y2) };
  }
  var EASE_IO = bezier(0.42, 0, 0.58, 1);          // motion 기본 easeInOut
  var EASE_SPREAD = bezier(0.22, 1, 0.36, 1);      // OXQuiz.tsx:68

  var STYLE = '.oxq>.oxq__frame{z-index:2;pointer-events:none}.oxq>.oxq__frame>.oxq__br{pointer-events:auto}' +
    '.oxq__icon{position:absolute;top:50%;left:0;padding:0;background:none;border:none}' +
    '.oxq__icon--o{width:178px;height:178px;margin-top:-89px;box-sizing:border-box;border-radius:50%;border:30px solid #00B7E4}' +
    '.oxq__icon--x{width:148.49px;height:148.49px;margin-top:-74.25px}' +
    '.oxq__bar{position:absolute;top:50%;left:50%;width:180px;height:30px;margin-top:-15px;margin-left:-90px;background:#E45F4E}' +
    '.oxq__done{position:absolute;inset:0 45px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center}' +
    '.oxq__done-in{display:flex;flex-direction:column;align-items:center;gap:36px}';

  function lerpMap(v, xs, ys) {
    if (v <= xs[0]) return ys[0]; var n = xs.length - 1; if (v >= xs[n]) return ys[n];
    for (var i = 0; i < n; i++) if (v <= xs[i + 1]) { var p = (v - xs[i]) / (xs[i + 1] - xs[i]); return ys[i] + (ys[i + 1] - ys[i]) * p }
    return ys[n];
  }

  function setup(mod) {
    if (mod.__c8quiz) return; mod.__c8quiz = 1;
    var brFrame = mod.querySelector(':scope>.oxq__frame');
    var brTop = brFrame && brFrame.querySelector('.oxq__br--top'), brBot = brFrame && brFrame.querySelector('.oxq__br--bottom');
    var surf = mod.querySelector('.oxq__surface'); if (!brTop || !brBot || !surf) return;
    var qFrame = surf.querySelector('.oxq__frame'), qEl = qFrame.querySelector('.oxq__q');
    var icO = surf.querySelector('.oxq__icon--o'), icX = surf.querySelector('.oxq__icon--x');
    var startsAnswered = !!icO; // 고른 판(answered)은 아이콘이 이미 그려져 있다
    if (!icO) {
      icO = document.createElement('button'); icO.type = 'button'; icO.className = 'oxq__icon oxq__icon--o'; icO.setAttribute('aria-label', '그렇다'); surf.appendChild(icO);
      icX = document.createElement('button'); icX.type = 'button'; icX.className = 'oxq__icon oxq__icon--x'; icX.setAttribute('aria-label', '아니다');
      icX.innerHTML = '<span class="oxq__bar" style="transform:rotate(45deg)"></span><span class="oxq__bar" style="transform:rotate(-45deg)"></span>'; surf.appendChild(icX);
    }
    [brTop, brBot, surf].forEach(function (el) { el.style.cursor = 'pointer' });

    var st = { off: 0, p: 1, gen: 0, offGen: 0, accepts: false, answered: false, qi: 0, done: null };
    function W() { return mod.offsetWidth || 390 }
    function dist() { var w = W(); return { reveal: w * DRAG.reveal, full: w * DRAG.full } }

    function render() {
      var w = W(), d = dist(), o = st.off, push = w - PAD.x - BR.t; // design.ts:139
      var cx = lerpMap(o, [-d.full, -d.reveal, 0], [(w - CIRCLE.size) / 2, w - (CIRCLE.size - CIRCLE.overhang), w]); // OXQuiz.tsx:289
      var xx = lerpMap(o, [0, d.reveal, d.full], [-CROSS_SIZE, -CROSS.overhang, (w - CROSS_SIZE) / 2]);               // :295
      var qx = lerpMap(o, [-d.full, -d.reveal, 0, d.reveal, d.full], [-push, -PUSH, 0, PUSH, push]);                // :302
      icO.style.transform = 'translateX(' + cx + 'px)'; icX.style.transform = 'translateX(' + xx + 'px)'; qEl.style.transform = 'translateX(' + qx + 'px)';
    }
    function setBracket(p) { // QuizBrackets.tsx:26~28
      st.p = p; var fh = W() * MOD.h / MOD.w - PAD.y * 2, co = fh / 2 - BR.h - BR.closedGap / 2;
      brTop.style.transform = 'translateY(' + co * (1 - p) + 'px)'; brBot.style.transform = 'translateY(' + (-co * (1 - p)) + 'px)';
    }

    // 시간 한 줄. gen 이 바뀌면(다시 재생) 멈춘다
    function tween(o) { // {d, delay, ease, step(p)}
      var g = o.off ? st.offGen : st.gen, key = o.off ? 'offGen' : 'gen';
      return new Promise(function (res) {
        var d = RM ? 0 : (o.d || 0) * 1000, dl = RM ? 0 : (o.delay || 0) * 1000, t0 = performance.now();
        function fr(now) {
          if (st[key] !== g || (o.off && st.gen !== o.g0)) return;
          var t = now - t0 - dl; if (t < 0) { requestAnimationFrame(fr); return }
          var p = d ? Math.min(1, t / d) : 1; o.step((o.ease || EASE_IO)(p));
          if (p < 1) requestAnimationFrame(fr); else res();
        }
        if (d === 0 && dl === 0) { o.step(1); res() } else requestAnimationFrame(fr);
      });
    }
    function wait(ms) { var g = st.gen; return new Promise(function (res) { setTimeout(function () { if (st.gen === g) res() }, ms) }) }
    function fade(el, a, b, d, delay) { el.style.opacity = a; return tween({ d: d, delay: delay, step: function (p) { el.style.opacity = a + (b - a) * p } }) }
    function bracketTo(keys, times, d, ease, delay) {
      return tween({ d: d, delay: delay, ease: function (x) { return x }, step: function (x) {
        var i = 0; while (i < times.length - 2 && x > times[i + 1]) i++;
        var p = (x - times[i]) / (times[i + 1] - times[i]); setBracket(keys[i] + (keys[i + 1] - keys[i]) * (ease || EASE_IO)(Math.max(0, Math.min(1, p))));
      } });
    }
    // 스프링 — motion 기본 멈춤 기준(속도 2 · 거리 0.5)
    function springOff(target) {
      st.offGen++; var g = st.offGen, g0 = st.gen;
      return new Promise(function (res) {
        if (RM) { st.off = target; render(); res(); return }
        var v = 0, last = performance.now();
        function fr(now) {
          if (st.offGen !== g || st.gen !== g0) return;
          var dt = Math.min(0.064, (now - last) / 1000); last = now;
          for (var s = 0, n = Math.ceil(dt / 0.001); s < n; s++) { var h = dt / n, a = -SPRING.k * (st.off - target) - SPRING.c * v; v += a * h; st.off += v * h }
          if (Math.abs(v) < 2 && Math.abs(st.off - target) < 0.5) { st.off = target; render(); res(); return }
          render(); requestAnimationFrame(fr);
        }
        requestAnimationFrame(fr);
      });
    }

    function clearDone() { if (st.done) { st.done.remove(); st.done = null } }
    function resetBoard(answered, side) {
      clearDone(); surf.style.display = ''; surf.style.opacity = 1; brFrame.style.opacity = 1;
      st.answered = !!answered; st.off = answered ? (side === 'X' ? 1 : -1) * dist().full : 0; render();
    }

    // 등장 — OXQuiz.tsx:65~69 · :89~92 · :310~313 · useQuizSwipe.ts:105~111
    function intro() {
      st.gen++; st.offGen++; st.accepts = false; resetBoard(false); setBracket(0); qFrame.style.opacity = 0;
      fade(qFrame, 0, 1, T.Q_REVEAL, T.INTRO_DELAY + T.FOLLOW_GAP);
      tween({ d: T.SPREAD, delay: T.INTRO_DELAY, ease: EASE_SPREAD, step: setBracket }).then(function () {
        var d = dist(), cs = -d.reveal * HINT_RATIO.O, xs = d.reveal * HINT_RATIO.X, keys = [0, cs, cs, 0, 0, xs, xs, 0], g0 = st.gen;
        return tween({ off: true, g0: g0, d: T.HINT, ease: function (x) { return x }, step: function (x) {
          var i = 0; while (i < HINT_TIMES.length - 2 && x > HINT_TIMES[i + 1]) i++;
          var p = (x - HINT_TIMES[i]) / (HINT_TIMES[i + 1] - HINT_TIMES[i]); st.off = keys[i] + (keys[i + 1] - keys[i]) * EASE_IO(p); render();
        } });
      }).then(function () { st.accepts = true });
    }

    // 답 확정 — useQuizSwipe.ts:79~97
    function answer(side) {
      if (st.answered) return; st.answered = true; st.accepts = false; var g = st.gen;
      springOff((side === 'O' ? -1 : 1) * dist().full).then(function () { return wait(T.ANSWER_HOLD_MS) }).then(function () { if (st.gen === g) nextBoard(false) });
    }

    // 다음 문항 — OXQuiz.tsx:219~236 · :321~324 · :132
    function nextBoard(toDone) {
      var g = ++st.gen; st.offGen++; st.accepts = false;
      if (toDone) return doneBoard(g);
      bracketTo([st.p, 0, 1], [0, RECLOSE_CLOSING, 1], T.RECLOSE).then(function () { if (st.gen === g) st.accepts = true });
      fade(surf, 1, 0, T.EXIT).then(function () {
        st.qi = (st.qi + 1) % QUESTIONS.length; qEl.textContent = QUESTIONS[st.qi];
        st.answered = false; st.off = 0; render(); qFrame.style.opacity = 0;
        fade(surf, 0, 1, T.ENTER); fade(qFrame, 0, 1, T.Q_FADE, T.Q_FADE_DELAY);
      });
    }

    // 마무리 판 — OXQuiz.tsx:111~124 · :140~158 · :354~401
    function doneBoard(g) {
      var fromOpen = st.p > 0.001;
      bracketTo([st.p, 0], [0, 1], CLOSE);
      fade(brFrame, 1, 0, T.CLEAR, CLOSE - T.CLEAR_OVERLAP);
      fade(surf, 1, 0, T.EXIT).then(function () {
        surf.style.display = 'none'; clearDone();
        var box = document.createElement('div'); box.className = 'oxq__done'; box.style.cursor = 'pointer';
        box.setAttribute('data-press', '다시 재생: OX 퀴즈 등장(브래킷 벌어짐 → 질문 → 밀기 안내)');
        box.innerHTML = '<div class="oxq__done-in"><svg aria-hidden="true" width="131.7" height="97.73" viewBox="0 0 131.7 97.73"><path d="' + CHECK_PATH +
          '" fill="none" stroke="#07ED21" stroke-width="30" stroke-linejoin="miter" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></svg><p class="oxq__q"></p></div>';
        var path = box.querySelector('path'), msg = box.querySelector('p'); msg.textContent = DONE_MESSAGE;
        msg.style.opacity = 0; msg.style.transform = 'translateY(' + RISE_PX + 'px)';
        box.addEventListener('click', function (e) { e.stopPropagation(); intro() });
        mod.appendChild(box); st.done = box;
        var checkDelay = fromOpen ? CLOSE - T.EXIT : 0;   // :140~143
        fade(box, 0, 1, T.ENTER);
        tween({ d: T.CHECK, delay: checkDelay, step: function (p) { path.setAttribute('stroke-dashoffset', 1 - p) } });
        tween({ d: T.RISE, delay: checkDelay + T.CHECK, step: function (p) { msg.style.opacity = p; msg.style.transform = 'translateY(' + RISE_PX * (1 - p) + 'px)' } })
          .then(function () { return wait(T.DONE_HOLD_MS) }); // 여운 뒤 슬롯 걷기(onFinish)는 앱 몫이라 화면은 그대로 둔다
      });
    }

    // 누르기 — 브래킷 = 등장(⌥ 마무리 판) · 판 = 답하기(⌥ X)
    var drag = null, suppressClick = false;
    function onBracket(e) { e.stopPropagation(); if (suppressClick) { suppressClick = false; return } if (e.altKey) nextBoard(true); else intro() }
    brTop.addEventListener('click', onBracket); brBot.addEventListener('click', onBracket);
    surf.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; return }
      var side = e.altKey ? 'X' : 'O';
      // 아이콘을 키보드로 고르는 길(AnswerIcon.tsx:34~36)과 같다 — 0에서 곧장 스프링으로 가운데까지
      st.gen++; st.offGen++; setBracket(1); qFrame.style.opacity = 1; resetBoard(false);
      if (startsAnswered) { st.off = (side === 'O' ? -1 : 1) * dist().reveal; render() } // 고른 판: 확정선(폭×0.22)에서 다시 재생
      answer(side);
    });
    // 끌기 — useQuizSwipe.ts:117~166
    mod.addEventListener('pointerdown', function (e) {
      if (!st.accepts || st.answered || st.done) return;
      st.offGen++; drag = { id: e.pointerId, x: e.clientX, base: st.off, moved: false };
    });
    mod.addEventListener('pointermove', function (e) {
      if (!drag || drag.id !== e.pointerId) return; var dx = e.clientX - drag.x;
      if (!drag.moved) { if (Math.abs(dx) < DRAG_SLOP) return; drag.moved = true; try { mod.setPointerCapture(e.pointerId) } catch (er) {} }
      var d = dist(); st.off = Math.max(-d.full, Math.min(d.full, drag.base + dx)); render();
    });
    function end(e, cancel) {
      if (!drag || drag.id !== e.pointerId) return; var moved = drag.moved; drag = null; if (!moved) return;
      suppressClick = true; setTimeout(function () { suppressClick = false }, 0);
      if (!cancel && Math.abs(st.off) >= dist().reveal) { answer(st.off > 0 ? 'X' : 'O'); return }
      springOff(0); // 확정선에 못 미침 — 도로 밀어 넣기(:152~153)
    }
    mod.addEventListener('pointerup', function (e) { end(e, false) });
    mod.addEventListener('pointercancel', function (e) { end(e, true) });

    // 첫 모습
    if (startsAnswered) { setBracket(1); resetBoard(true, 'O'); st.accepts = false }
    else { setBracket(1); resetBoard(false); st.accepts = true; intro() } // 처음 판은 들어올 때 등장을 한 번 탄다
  }

  function boot() {
    if (!document.querySelector('style[data-web-quiz]')) { var s = document.createElement('style'); s.setAttribute('data-web-quiz', ''); s.textContent = STYLE; document.head.appendChild(s) }
    [].forEach.call(document.querySelectorAll('.oxq'), setup);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

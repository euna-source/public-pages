/* 피드 카드 넘기기·넘김 안내 — 카드를 왼쪽으로 끌면 앞장이 아래 가운데를 축으로 기울며 빠지고 뒷장이 앞으로 나옴. 오른쪽으로 끌면 되돌아옴. 마지막 장은 버티며 조금만 밀림
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Home/Sources/Discovery/Feed/CardStack/HomeFeedCardStackTransitionController.swift:13~29 (Metrics: 0.42초 · 가로 우세 1.15 · 안내 0.08 · 끝단 저항 0.32·최대 0.18·0.6° · 빠질 때 11° · 뒷장 (7,6) · 뒷장 막 0.45 · 보이는 뒷장 2)
 *     :172~187 (남은 진행만큼 시간 = 0.42 × 남은 비율 · 끝단 되돌림 0.16 + 0.06 × 끌린 비율)
 *     :559~590 (넘김 안내 = 0.08까지 갔다가 되돌아옴) · :640~683 (끝단 끌기) · :976~1013 (뒷장 배치·막) · :1106~1115 (아래 가운데 축 회전)
 *     :1175~1195 (UIView 스프링 감쇠 0.88 · 처음 속도 0.35) · :1197~1252 (끌기 → 진행)
 *   Features/Home/Sources/Discovery/Feed/CardStack/HomeFeedCardStackState.swift:9·28~46 (진행 = 끈 거리 ÷ 폭 · 0.10 넘으면 넘어감 · 속도는 안 봄)
 *   Features/Home/Sources/Discovery/Feed/Table/Controller/HomeFeedTableViewController.swift:32·1731~1770 (안내는 첫 묶음에서 0.28초 뒤 · 처음 한 번만)
 * 근사(앱 코드에 없거나 브라우저에 없는 것):
 *   · UIKit 스프링(감쇠 0.88·처음 속도 0.35·시간 d)의 내부 강성은 공개되지 않음 → 감쇠비 0.88로 시간 d 안에 0.1%까지 가라앉는 강성으로 풂
 *   · 끌기 시작 판정은 UIPanGestureRecognizer 속도 대신 처음 8px 이동의 가로·세로 비(1.15)로 봄
 *   · 정본 뒷장 두 장은 사진만 있어서, 넘긴 뒤 앞에 오는 카드는 그 사진 카드로 보임
 * 동작 줄이기: 앱은 이 넘김·안내를 끄지 않음 → 그대로 둠
 * 쓰는 법: C8CardStack.attach(.c8-disc-stack) → {hint(), demo()}
 */
(function () {
  if (window.C8CardStack) return;
  var M = { dur: 0.42, dom: 1.15, hint: 0.08, tRes: 0.32, tMax: 0.18, tRot: 0.6, exitRot: 11, rear: [7, 6], dim: 0.45, dim2: 0.7, depth: 2, done: 0.10, damp: 0.88, vel: 0.35, suppress: 0.8 };
  // UIView.animate(usingSpringWithDamping:initialSpringVelocity:) — 정규 거리 0→1, 시간 d 안에 0.1%로 가라앉게 강성을 잡음(근사)
  function uiSpring(d, z, v0) {
    var w = Math.log(1000) / (z * d), wd = w * Math.sqrt(1 - z * z), B = (v0 - z * w) / wd;
    return function (t) { if (t >= 1) return 1; var s = t * d; return 1 + Math.exp(-z * w * s) * (-Math.cos(wd * s) + B * Math.sin(wd * s)) };
  }
  function attach(stack, opt) {
    if (!stack || stack.__c8cs) return stack && stack.__c8cs; opt = opt || {};
    var front = stack.querySelector(':scope > .c8-disc-card'); if (!front) return null;
    var rears = [].slice.call(stack.querySelectorAll(':scope > .c8-disc-stack__rear'));
    rears.sort(function (a, b) { return (a.classList.contains('c8-disc-stack__rear--1') ? 0 : 1) - (b.classList.contains('c8-disc-stack__rear--1') ? 0 : 1) });
    var badges = [].slice.call(stack.querySelectorAll(':scope > .c8-disc-badge'));
    var cards = [front].concat(rears), W = stack.clientWidth || 350, H = stack.clientHeight || 466.67;
    var gutter = Math.max(stack.offsetLeft || 0, 0), exitD = W + gutter + M.rear[0];
    badges.forEach(function (b) { b.__c8t = b.style.transform || ''; b.__c8o = b.style.transformOrigin || '' });
    // 뒷장 막: CSS ::after(0.45 고정) 대신 칸마다 막을 하나 두고 깊이에 따라 옅게
    var st = document.createElement('style'); st.textContent = '.c8-disc-stack[data-c8cs]>.c8-disc-stack__rear::after{display:none}.c8-disc-stack[data-c8cs] img{-webkit-user-drag:none;user-select:none}.c8-disc-stack[data-c8cs]{touch-action:pan-y}'; document.head.appendChild(st);
    stack.setAttribute('data-c8cs', '');
    var dims = cards.map(function (c) { var i = document.createElement('i'); i.setAttribute('data-c8cs-dim', ''); i.style.cssText = 'position:absolute;inset:0;border-radius:inherit;background:var(--bgBase,#fff);pointer-events:none;z-index:9;opacity:0'; c.appendChild(i); return i });
    var sel = 0, pos = 0, raf = 0, busy = false, suppressUntil = 0, gen = 0;
    function badgeT(b, tx, deg) {
      if (!tx && !deg) { b.style.transformOrigin = b.__c8o; b.style.transform = b.__c8t; return }
      var px = W / 2 - b.offsetLeft, py = H - b.offsetTop, cx = b.offsetWidth / 2, cy = b.offsetHeight / 2;
      b.style.transformOrigin = '0 0';
      b.style.transform = 'translate(' + px + 'px,' + py + 'px) translateX(' + tx + 'px) rotate(' + deg + 'deg) translate(' + (-px) + 'px,' + (-py) + 'px) translate(' + cx + 'px,' + cy + 'px) ' + b.__c8t + ' translate(' + (-cx) + 'px,' + (-cy) + 'px)';
    }
    function layout(p) {
      pos = p;
      cards.forEach(function (c, i) {
        var rel = i - p; c.style.zIndex = String(20 - i); c.style.transformOrigin = '50% 100%';
        c.style.visibility = (rel > -1 && rel < M.depth + 1) ? 'visible' : 'hidden';
        var tx = 0, deg = 0, x = 0, y = 0;
        if (rel < 0) { var e = Math.min(-rel, 1); tx = -exitD * e; deg = -M.exitRot * e; c.style.transform = 'translateX(' + tx + 'px) rotate(' + deg + 'deg)' }
        else { var d = Math.min(rel, M.depth); x = M.rear[0] * d; y = M.rear[1] * d; c.style.transform = 'translate(' + x + 'px,' + y + 'px)' }
        var r = Math.max(rel, 0); dims[i].style.opacity = String(r <= 1 ? M.dim * r : M.dim + (M.dim2 - M.dim) * Math.min(r - 1, 1)); // 밝은 판: 흰 막이 깊이 1에서 0.45, 2에서 0.7(앱은 검은 막 0.45 고정)
        if (i === 0) badges.forEach(function (b) { b.style.zIndex = String(21); b.style.visibility = c.style.visibility; if (rel < 0) badgeT(b, tx, deg); else if (x || y) { b.style.transformOrigin = b.__c8o; b.style.transform = 'translate(' + x + 'px,' + y + 'px) ' + b.__c8t } else badgeT(b, 0, 0) });
      });
    }
    function terminal(px) { // 마지막 장: 끈 거리 × 0.32, 최대 폭 × 0.18, 0.6°까지
      var c = cards[sel], max = W * M.tMax, r = Math.min(Math.max(-px, 0) * M.tRes, max), n = max > 0 ? r / max : 0;
      c.style.transformOrigin = '50% 100%'; c.style.transform = 'translateX(' + (-r) + 'px) rotate(' + (-M.tRot * n) + 'deg)'; return r / W;
    }
    function tween(fn, from, to, d, done) {
      cancelAnimationFrame(raf); var my = ++gen, ease = uiSpring(Math.max(d, 0.001), M.damp, M.vel), t0 = null;
      if (d <= 0) { fn(to); done && done(); return }
      function f(now) { if (my !== gen) return; if (t0 == null) t0 = now; var k = Math.min((now - t0) / 1000 / d, 1), e = ease(k); fn(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(f); else { fn(to); done && done() } }
      raf = requestAnimationFrame(f);
    }
    function settle(p, dir, done) { // HomeFeedCardStackState.shouldComplete: 진행 > 0.10 · 시간 = 0.42 × 남은 비율
      var ok = p > M.done, rem = ok ? 1 - p : p, base = sel;
      suppressUntil = performance.now() + M.suppress * 1000;
      tween(function (k) { layout(base + dir * k) }, p, ok ? 1 : 0, M.dur * rem, function () { if (ok) sel = base + dir; layout(sel); busy = false; done && done(ok) });
    }
    // 끌기
    var st0 = null;
    stack.addEventListener('dragstart', function (e) { e.preventDefault() }); // 사진(img)을 끌면 브라우저가 그림 끌기로 가로채 끌기가 끊김
    stack.addEventListener('pointerdown', function (e) { if (e.button !== 0 || busy) return; st0 = { x: e.clientX, y: e.clientY, id: e.pointerId, mode: null } }, true);
    window.addEventListener('pointermove', function (e) {
      if (!st0 || e.pointerId !== st0.id) return; var dx = e.clientX - st0.x, dy = e.clientY - st0.y;
      if (!st0.mode) {
        if (Math.hypot(dx, dy) < 8) return;
        if (Math.abs(dx) <= Math.abs(dy) * M.dom) { st0 = null; return }
        var dir = dx < 0 ? 1 : -1, tgt = sel + dir;
        if (tgt >= 0 && tgt < cards.length) st0.mode = dir; else if (dir === 1) st0.mode = 'end'; else st0.mode = 'eat'; // 첫 장 오른쪽 끌기는 받아서 버림(상세가 안 열리게)
        stack.__c8dragging = true; cancelAnimationFrame(raf); gen++; busy = true;
        try { stack.setPointerCapture(e.pointerId) } catch (_) {}
      }
      e.preventDefault();
      if (st0.mode === 'end') st0.p = terminal(dx);
      else if (st0.mode !== 'eat') { st0.p = Math.min(Math.max((st0.mode === 1 ? -dx : dx) / W, 0), 1); layout(sel + st0.mode * st0.p) }
    }, { passive: false });
    function up(e) {
      if (!st0 || e.pointerId !== st0.id) return; var s = st0; st0 = null; if (!s.mode) return;
      setTimeout(function () { stack.__c8dragging = false }, 0);
      suppressUntil = performance.now() + M.suppress * 1000;
      if (s.mode === 'eat') { busy = false; return }
      if (s.mode === 'end') { var c = cards[sel], n = Math.min(Math.max((s.p || 0) / M.tMax, 0), 1), m = /translateX\((-?[\d.]+)px\) rotate\((-?[\d.]+)deg\)/.exec(c.style.transform) || [0, 0, 0], x0 = +m[1], r0 = +m[2];
        tween(function (k) { c.style.transform = 'translateX(' + x0 * (1 - k) + 'px) rotate(' + r0 * (1 - k) + 'deg)' }, 0, 1, 0.16 + 0.06 * n, function () { layout(sel); busy = false }); return }
      settle(s.p || 0, s.mode);
    }
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    // 끈 뒤 0.8초는 눌림으로 상세가 열리지 않게(앱 selectionSuppressionDuration) · 창 단계에서 잡음 — 정본 앱이 문서 단계에서 data-go 눌림을 화면 이동으로 바꾸기 때문
    window.addEventListener('click', function (e) { if (!stack.contains(e.target)) return; var rp = e.target.closest && e.target.closest('[data-press]'); if (stack.__c8dragging || (!rp && performance.now() < suppressUntil)) { e.preventDefault(); e.stopPropagation() } }, true);
    function hint() { // 0.08까지 스프링 0.42초 → 되돌림 0.42초
      if (busy) return false; var target = sel + 1; if (target >= cards.length) return false; busy = true;
      tween(function (k) { layout(sel + k) }, 0, M.hint, M.dur, function () { suppressUntil = performance.now() + M.suppress * 1000; tween(function (k) { layout(sel + k) }, M.hint, 0, M.dur, function () { layout(sel); busy = false }) });
      return true;
    }
    function demo() { // 끌어 넘기기 시연: 다음 장으로 넘김, 끝이면 처음으로 되감음
      if (busy) return; busy = true; var dir = sel + 1 < cards.length ? 1 : -1;
      if (dir === -1) { var b0 = sel; tween(function (k) { layout(b0 - k * b0) }, 0, 1, M.dur, function () { sel = 0; layout(0); busy = false }); return }
      var b1 = sel; tween(function (k) { layout(b1 + k) }, 0, 1, M.dur, function () { sel = b1 + 1; layout(sel); busy = false });
    }
    layout(0);
    var api = { hint: hint, demo: demo, reset: function () { cancelAnimationFrame(raf); gen++; sel = 0; busy = false; layout(0) } };
    stack.__c8cs = api; return api;
  }
  window.C8CardStack = { attach: attach, hintDelay: 0.28 };
})();

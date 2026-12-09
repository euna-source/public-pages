/* 편집 흐름(올리기 · 첫 프로필 커버 · 프로필 표현) 공통 움직임
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   UIComponents/Sources/ViewModifier/View+PresentationEffectsAndEditingFlow.swift
 *     :41~113 EditingFlowMotion(곡선·시간) · :224~292 단추 차례로 내려앉음(chrome·menu·action)
 *   Features/ContentUpload/Sources/ContentUpload/Overlay/Support/Constants/ContentUploadMotion.swift:11·35 (올리기 단계 넘어감 0.42초)
 *   Features/ConfigureProfile/Sources/Cover/Support/Layout/ConfigureProfileCoverStepMotion.swift:6~8 (커버 단계 넘어감 0.42초)
 *   Features/ConfigureProfile/Sources/ProfileExpression/ProfileExpressionView.swift:22~24 (프로필 표현 단계 넘어감 0.37초)
 *   Features/ContentUpload/.../PresentationValues/ContentUploadOverlayView+OverlayDerivedValues.swift:58·65 (공개 범위 펼침·닫힘 easeOut 0.2초)
 *   Features/ContentUpload/.../Components/Chrome/ContentUploadVisibilityScopeDropdownButton.swift:57~62 (펼친 메뉴 치수)
 *   Features/ContentUpload/.../Components/Attachment/ContentUploadAttachmentViewerViews.swift:49~51·73~75·116·157·189·243 (썸네일 순서 바꾸기)
 * 근사: 단계 넘어감 거리(120px)와 초점 스크롤 거리(40px)는 화면 높이에 따라 앱이 계산하므로 고정값으로 대신함.
 * 쓰는 법: C8EditFlow.init(화면 .c8-phone, 내용 상자, 단계 내용 자리잡기 함수(지연초))
 */
(function () {
  if (window.C8EditFlow) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var FR = false; try { FR = window.self !== window.top } catch (e) { FR = true }
  var FLOW = 'cubic-bezier(.3,0,.12,1)', EASE_OUT = 'cubic-bezier(0,0,.58,1)';
  var LIN = false; try { LIN = CSS.supports('transition-timing-function', 'linear(0, 1)') } catch (e) {}

  // SwiftUI spring(response, dampingFraction) → CSS linear() 곡선과 끝나는 시간
  function spring(resp, z) {
    var w = 2 * Math.PI / resp, pts = [], dt = 1 / 120, T = 0, t, x;
    function f(t) { if (z < 1) { var wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)) } return 1 - Math.exp(-w * t) * (1 + w * t) }
    for (t = 0; t < 4; t += dt) { x = f(t); if (Math.abs(1 - x) > 0.001) T = t + dt }
    T = Math.max(T, resp * .5);
    for (var i = 0; i <= 48; i++) pts.push(+f(T * i / 48).toFixed(4)); pts[48] = 1;
    return { e: LIN ? 'linear(' + pts.join(',') + ')' : EASE_OUT, d: T };
  }
  function anim(el, kf, o) {
    if (!el) return null; o = o || {};
    if (RM) { try { return el.animate([kf[kf.length - 1]], { duration: 1, fill: 'forwards' }) } catch (e) { return null } }
    try { return el.animate(kf, { duration: (o.d || .3) * 1000, easing: o.e || FLOW, delay: (o.delay || 0) * 1000, fill: o.fill || 'forwards' }) } catch (e) { return null }
  }
  function press(el, label, fn) {
    if (!el) return;
    el.style.cursor = 'pointer';
    el.setAttribute('data-press', label);
    el.addEventListener('click', fn);
  }

  // 화면 종류별 단계 넘어감 값
  function profile(P) {
    var id = P.getAttribute('data-screen') || '';
    if (/^my-expression/.test(id)) return { step: .37, settle: /^my-expression$/.test(id) ? .45 : .06 };
    return { step: .42, settle: .06 }; // 올리기 · 커버(첫 설정 · 커버 수정)
  }

  // A14 단추 차례로 내려앉음 — chrome(닫기) · menu(올리기 종류) · action(아래 단추 줄)
  var PARTS = [
    { sel: '.c8-glass-close', delay: .06, off: 4, sc: .996 },
    { sel: '.c8-upload-type-menu', delay: .10, off: 6, sc: .994 },
    { sel: '.c8-action-bar', delay: .16, off: 10, sc: .990 }
  ];
  function chrome(P) {
    var s = spring(.44, .88);
    PARTS.forEach(function (p) {
      var el = P.querySelector(p.sel); if (!el) return;
      anim(el, [{ opacity: 0, transform: 'translateY(' + p.off + 'px) scale(' + p.sc + ')' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { d: s.d, e: s.e, delay: p.delay, fill: 'both' });
    });
  }

  // A15 단계 넘어감 — 다음 단계가 아래에서 올라오고 끝나면 내용 자리잡기
  function step(P, bd, run) {
    var pr = profile(P), D = 120;
    var moving = [bd].concat([].slice.call(P.querySelectorAll('[data-view*="위로 밀려"]')));
    moving.forEach(function (el) { anim(el, [{ transform: 'translateY(' + D + 'px)' }, { transform: 'translateY(0)' }], { d: pr.step, e: FLOW, fill: 'none' }) });
    if (run) run(RM ? 0 : pr.step + pr.settle);
  }
  // A15 초점 스크롤 — 글 칸을 누르면 0.14초 뒤 0.68초 동안 칸이 제자리로 당겨짐
  function focus(bd) {
    anim(bd, [{ transform: 'translateY(40px)' }, { transform: 'translateY(0)' }], { d: .68, e: FLOW, delay: .14, fill: 'none' });
  }

  // A16 공개 범위 드롭다운 — 펼침·닫힘 easeOut 0.2초(기본 나타남 = 투명도)
  var SCOPES = ['모두 공개', '친구 공개', '나만 보기'];
  function dropdown(P, btn) {
    var open = null;
    function label() { for (var n = btn.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.textContent.trim()) return n; return null }
    function close() {
      if (!open) return; var o = open; open = null;
      var a = anim(o.firstChild, [{ opacity: 1 }, { opacity: 0 }], { d: .2, e: EASE_OUT });
      if (a) a.onfinish = function () { o.remove() }; else o.remove();
    }
    press(btn, '공개 범위 → 목록 펼침', function (e) {
      e.stopPropagation();
      if (open) { close(); return }
      var pr = P.getBoundingClientRect(), br = btn.getBoundingClientRect(), cur = (label() || {}).textContent;
      var wrap = document.createElement('div');
      wrap.className = 'c8-scope-menu-layer';
      wrap.style.cssText = 'position:absolute;inset:0;z-index:20';
      var menu = document.createElement('div');
      menu.className = 'c8-scope-menu';
      menu.setAttribute('data-view', 'ContentUploadVisibilityScopeExpandedMenuView');
      menu.style.cssText = 'position:absolute;left:' + (br.left - pr.left) + 'px;bottom:' + (pr.bottom - br.bottom) + 'px;width:165px;border-radius:30px;overflow:hidden;' +
        'background:var(--bgElevated72);border:1px solid var(--lineOverlaySubtle);box-sizing:border-box;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(30px)'; // 코드의 유리 아래 대체 표면(bgElevated72 + 테두리 lineOverlaySubtle) — 단추 글이 비치지 않게
      SCOPES.forEach(function (t, i) {
        if (i) { var d = document.createElement('div'); d.style.cssText = 'height:1px;background:var(--lineOverlaySubtle)'; menu.appendChild(d) }
        var r = document.createElement('div');
        r.textContent = t;
        r.style.cssText = 'height:59px;display:flex;align-items:center;justify-content:center;cursor:pointer;font:var(--font-bodyLgBold);letter-spacing:var(--tracking-bodyLgBold);color:' + (t === cur ? 'var(--textBrand)' : 'var(--contentOnMediaSecondary)');
        r.addEventListener('click', function (ev) { ev.stopPropagation(); var l = label(); if (l) l.textContent = t; close() });
        menu.appendChild(r);
      });
      wrap.addEventListener('click', function (ev) { ev.stopPropagation(); close() });
      wrap.appendChild(menu); P.appendChild(wrap); open = wrap;
      // 투명도는 메뉴 자체에 건다 — 덮개(wrap)에 걸면 뒤 흐림(backdrop-filter)이 꺼져 단추 글이 비친다
      anim(menu, [{ opacity: 0 }, { opacity: 1 }], { d: .2, e: EASE_OUT });
    });
  }

  // A17 첨부 썸네일 순서 바꾸기 — 0.3초 길게 눌러 들어 올림 → 끌면 옆 칸이 비킴 → 놓으면 자리잡음
  function reorder(strip) {
    var SLOT = 90 + 16, LIFT = 1.1, S20 = spring(.2, 1), S25 = spring(.25, 1);
    function thumbs() { return [].slice.call(strip.querySelectorAll(':scope > .c8-attach-thumb')) }
    var st = null;
    function tr(el, x, lifted, s, follow) {
      el.style.transition = RM ? 'none' : (follow ? 'box-shadow ' + s.d + 's ' + s.e : 'transform ' + s.d + 's ' + s.e + ',box-shadow ' + s.d + 's ' + s.e);
      el.style.transform = 'translateX(' + x + 'px) scale(' + (lifted ? LIFT : 1) + ')';
      el.style.boxShadow = lifted ? '0 6px 10px rgba(27,34,56,.3)' : '0 6px 10px rgba(27,34,56,0)';
    }
    function offset(i) {
      if (i === st.from) return st.translation;
      if (st.from < st.to && i > st.from && i <= st.to) return -SLOT;
      if (st.to < st.from && i >= st.to && i < st.from) return SLOT;
      return 0;
    }
    function layout(s, follow) { thumbs().forEach(function (el, i) { tr(el, offset(i), i === st.from && st.lifted, s, follow && i === st.from) }) }
    function lift(i) { st = { from: i, to: i, translation: 0, lifted: true }; thumbs()[i].style.zIndex = 1; layout(S20) }
    function move(tx, follow) {
      var n = thumbs().length; st.translation = tx;
      var to = Math.min(Math.max(st.from + Math.round(tx / SLOT), 0), n - 1);
      if (to !== st.to) { st.to = to; layout(S25, follow) } else layout(S25, follow);
    }
    function drop() {
      if (!st) return; var s = st;
      s.lifted = false; s.translation = (s.to - s.from) * SLOT; layout(S25);
      setTimeout(function () {
        var list = thumbs(), el = list[s.from];
        list.forEach(function (t) { t.style.transition = 'none'; t.style.transform = ''; t.style.boxShadow = ''; t.style.zIndex = '' });
        if (s.to !== s.from) { var ref = list[s.to]; if (s.to > s.from) ref.after(el); else ref.before(el) }
        st = null;
      }, RM ? 0 : S25.d * 1000);
    }
    // 손으로 끌기
    var timer = 0, x0 = 0, dragged = false;
    strip.addEventListener('pointerdown', function (e) {
      var el = e.target.closest('.c8-attach-thumb'); if (!el || st) return;
      x0 = e.clientX; dragged = false;
      timer = setTimeout(function () { timer = 0; dragged = true; lift(thumbs().indexOf(el)); try { strip.setPointerCapture(e.pointerId) } catch (er) {} }, 300);
    });
    strip.addEventListener('pointermove', function (e) {
      if (timer && Math.abs(e.clientX - x0) > 8) { clearTimeout(timer); timer = 0 }
      if (st && dragged) move(e.clientX - x0, true);
    });
    function up() { if (timer) { clearTimeout(timer); timer = 0 } if (st && dragged) drop() }
    strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
    strip.addEventListener('click', function (e) { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false } }, true);
    // 눌러 보기(재생 단추) — 첫 썸네일을 들어 옆 칸으로 옮김
    var first = thumbs().filter(function (t) { return !t.hasAttribute('data-go') })[0];
    press(first, '썸네일 길게 누르고 끌기 → 순서 바뀜', function (e) {
      if (dragged || st) return;
      var list = thumbs(), i = list.indexOf(first), dir = i < list.length - 1 ? 1 : -1;
      lift(i);
      setTimeout(function () { move(dir * SLOT) }, 300);
      setTimeout(drop, 900);
    });
  }

  function init(P, bd, run) {
    if (!P || P.__c8ef) return; P.__c8ef = 1;
    // 단추 차례로 내려앉음: 화면이 열릴 때(결과창 안) 재생 · 아래 단추 줄(없으면 제목)을 눌러 다시 재생
    if (FR) chrome(P);
    var bar = P.querySelector('.c8-action-bar');
    var trig = bar || P.querySelector('.c8-upload-type-menu') || P.querySelector('.c8-editflow-title');
    if (trig) press(trig, '다시 재생: 단추 차례로 내려앉음', function (e) {
      if (e.target.closest('.c8-cta,.c8-scope-dropdown,[data-go],[data-back]')) return;
      chrome(P);
    });
    // 단계 넘어감 · 내용 자리잡기
    [].slice.call(P.querySelectorAll('.c8-cta')).forEach(function (b) {
      var t = (b.textContent || '').trim(), isStep = /완료/.test(t);
      if (isStep && bd) press(b, t + ' → 다음 단계로 넘어감', function () { step(P, bd, run) });
      else if (run) press(b, '다시 재생: 단계 내용 자리잡기', function () { run(0) });
    });
    // 초점 스크롤
    if (bd) [].slice.call(bd.querySelectorAll('.c8-upload-text')).forEach(function (el) {
      if (el.closest('[data-go]')) return;
      press(el, '글 칸 → 초점 맞춰 당겨짐', function () { focus(bd) });
    });
    // 공개 범위 드롭다운
    [].slice.call(P.querySelectorAll('.c8-scope-dropdown')).forEach(function (b) { dropdown(P, b) });
    // 썸네일 순서 바꾸기
    [].slice.call(P.querySelectorAll('.c8-attach-strip')).forEach(reorder);
  }

  window.C8EditFlow = { init: init, chrome: chrome, step: step, focus: focus };
})();

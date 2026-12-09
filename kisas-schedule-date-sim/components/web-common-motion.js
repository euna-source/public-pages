/* 웹 공통 움직임 — 웹 코드 값 그대로 옮김(c8c-web dc4881f · c8c-swift ff53e20 · 읽기만)
 *   팝업(웹)      lib/components/Popup/index.tsx:22~36 — 창과 뒤 딤이 함께 0.2초 불투명도 0↔1, 닫은 뒤 300ms에 걷음(useConfirmPopup.tsx:22 · useAlertPopup.tsx:22)
 *   아래 시트(웹)  lib/components/BottomSheet/index.tsx:40~61 — 딤 불투명도 0↔1 · 시트 y 100%↔0 모두 0.3초
 *   알림창(앱 창)  c8c-swift UIComponents/Sources/Utility/OverWindowPresenter.swift:769~774·793~795 — 창 전체 불투명도 0↔1 0.5초
 *                 (웹뷰에서 앱이 띄우는 알림창은 웹 팝업이 아니라 이 앱 창이라 0.2초가 아니라 0.5초다)
 *   당겨서 새로고침 components/PullToRefresh/index.tsx:37~154 · lib/components/TickSpinner.tsx:10~71
 * 곡선을 적지 않은 시간 값은 motion 라이브러리 기본값(easeInOut)이고, UIView.animate 기본 곡선도 easeInOut이다.
 * 화면 이름(data-screen)을 보고 그 화면에 맞는 것만 붙인다.
 * 동작 줄이기(prefers-reduced-motion)면 시간을 0으로 두어 끝 모습으로 바로 간다.
 */
(function () {
  var P = document.currentScript && document.currentScript.ownerDocument.querySelector('.c8-phone[data-screen],[data-screen]');
  if (!P || P.__c8wc) return; P.__c8wc = 1;
  var screen = P.getAttribute('data-screen') || '';

  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var FR = false; try { FR = window.self !== window.top; } catch (e) { FR = true; }
  var EIO = 'cubic-bezier(.42,0,.58,1)';      // motion 기본 tween · UIView.animate 기본 곡선
  var POPUP_S = 0.2, POPUP_UNMOUNT_MS = 300;   // Popup/index.tsx:28 · useConfirmPopup.tsx:22
  var SHEET_S = 0.3;                           // BottomSheet/index.tsx:44·56
  var APP_ALERT_S = 0.5;                       // OverWindowPresenter.swift:771·793

  function q(s, r) { return (r || P).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || P).querySelectorAll(s)); }
  function press(el, text, alt) {
    if (!el) return;
    el.style.cursor = 'pointer';
    el.setAttribute('data-press', text);
    if (alt) el.setAttribute('data-press-alt', alt);
  }
  function fade(el, a, b, sec, cb) {
    if (!el) return;
    var an = null;
    try {
      an = el.animate([{ opacity: a }, { opacity: b }], { duration: RM ? 1 : sec * 1000, easing: EIO, fill: 'forwards' });
    } catch (e) { el.style.opacity = b; }
    if (cb) { if (an) an.onfinish = cb; else cb(); }
    return an;
  }

  /* ---------- 팝업(웹 Popup) — 창과 뒤 딤 함께 0.2초 ---------- */
  function popupBox(pu) {
    var st = { open: true };
    st.show = function () { pu.style.pointerEvents = ''; st.open = true; fade(pu, 0, 1, POPUP_S); };
    st.hide = function (after) {
      if (!st.open) return; st.open = false;
      fade(pu, 1, 0, POPUP_S);
      // 닫힘 움직임이 끝난 뒤 300ms에 걷는다(overlay unmount)
      setTimeout(function () { if (!st.open) pu.style.pointerEvents = 'none'; if (after) after(); }, RM ? 0 : POPUP_UNMOUNT_MS);
    };
    return st;
  }

  function wireExistingPopup(dimCloses) {
    var pu = q('.pu'); if (!pu) return;
    var st = popupBox(pu);
    qa('.pu__bt span', pu).forEach(function (b) {
      press(b, '«' + b.textContent.trim() + '» 누름 → 확인 창이 0.2초에 흐려지며 닫힘');
      b.addEventListener('click', function (e) { e.stopPropagation(); st.hide(); });
    });
    var dim = q('.pu__dim', pu);
    if (dim && dimCloses) {
      press(dim, '뒤 어두운 곳 누름 → 확인 창이 0.2초에 닫힘');
      dim.addEventListener('click', function (e) { e.stopPropagation(); st.hide(); });
    }
    // 들어오자마자 뜨는 창 — 페이지 바탕을 누르면 다시 재생
    var page = q('.c8-web-page'), bg = page && page.firstElementChild !== pu ? page.firstElementChild : page;
    if (bg) {
      press(bg, '다시 재생: 확인 창 나타남(0.2초)');
      bg.addEventListener('click', function () { st.show(); });
    }
    if (FR) st.show();
  }

  var PU_CSS = '.c8wc-pu{position:absolute;inset:0;display:flex;justify-content:center;align-items:center;z-index:1001;opacity:0}' +
    '.c8wc-pu__dim{position:absolute;inset:0;background:rgba(0,0,0,.7)}' +
    '.c8wc-pu__box{position:relative;z-index:1;display:flex;flex-direction:column;background:#1b1b1b;border-radius:20px;width:295px}' +
    '.c8wc-pu__in{padding:26px 0;min-height:133px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:center}' +
    '.c8wc-pu__t{margin:0;font-family:inherit;font-size:16px;font-weight:700;line-height:150%;letter-spacing:-.03em;color:#fff;text-align:center;white-space:pre}' +
    '.c8wc-pu__x{margin:4px 0 0;font-family:inherit;font-size:13px;font-weight:400;line-height:160%;letter-spacing:-.03em;color:#c8c8c8;text-align:center;white-space:pre}' +
    '.c8wc-pu__bt{border-top:1px solid rgba(255,255,255,.05);height:48px;display:flex;align-items:center}' +
    '.c8wc-pu__bt span{flex:1;height:100%;display:grid;place-items:center;font-size:14px;font-weight:700;line-height:140%;letter-spacing:-.02em;cursor:pointer}' +
    '.c8wc-pu__bt i{display:block;align-self:stretch;width:0;border-left:2px solid rgba(255,255,255,.05)}';

  /* 신고 «직접입력»: 뒤로(‹) → «다음에 다시 작성할까요?» 확인 창(pages/report/index.tsx:56~67 · useConfirmPopup) */
  function wireReportBack() {
    var hd = q('.rp__hd'), back = hd && hd.firstElementChild, page = q('.c8-web-page');
    if (!back || !page) return;
    var css = document.createElement('style'); css.setAttribute('data-c8wc', ''); css.textContent = PU_CSS; document.head.appendChild(css);
    var pu = null, st = null;
    function build() {
      pu = document.createElement('div');
      pu.className = 'c8wc-pu';
      pu.setAttribute('data-view', 'lib/components/Popup · TwoButton (useConfirmPopup) · 0.2초');
      pu.innerHTML = '<div class="c8wc-pu__dim"></div><div class="c8wc-pu__box"><div class="c8wc-pu__in">' +
        '<pre class="c8wc-pu__t">다음에 다시 작성할까요?</pre><pre class="c8wc-pu__x">현재 입력하신 정보는 모두 초기화 돼요.</pre></div>' +
        '<div class="c8wc-pu__bt"><span style="color:#888">계속작성</span><i></i><span style="color:#fff">나가기</span></div></div>';
      page.appendChild(pu);
      st = popupBox(pu);
      qa('.c8wc-pu__bt span', pu).forEach(function (b) {
        press(b, '«' + b.textContent + '» 누름 → 확인 창이 0.2초에 닫힘');
        b.addEventListener('click', function (e) { e.stopPropagation(); st.hide(function () { if (pu && !st.open) { pu.remove(); pu = null; } }); });
      });
    }
    press(back, '뒤로(‹) 누름 → «다음에 다시 작성할까요?» 확인 창이 0.2초에 나타남');
    back.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!pu) build();
      st.show();
    });
  }

  /* ---------- 알림창(앱 OverWindowPresenter 창) — 0.5초 ---------- */
  function wireAppAlert() {
    var wrap = q('.c8-alert-dim'), btn = q('.c8-walert__btn'), page = q('.c8-web-page');
    if (!wrap) return;
    var open = true;
    function show() { open = true; wrap.style.pointerEvents = ''; fade(wrap, 0, 1, APP_ALERT_S); }
    function hide() { if (!open) return; open = false; fade(wrap, 1, 0, APP_ALERT_S, function () { if (!open) wrap.style.pointerEvents = 'none'; }); }
    press(btn, '«확인» 누름 → 알림창이 0.5초에 흐려지며 닫힘');
    if (btn) btn.addEventListener('click', function (e) { e.stopPropagation(); hide(); });
    // 딤을 눌러도 닫히지 않는다(AlertContainerModifier onTapDim 없음) — 대신 «다시 재생» 자리로 쓴다
    press(page, '다시 재생: 알림창 나타남(0.5초)');
    if (page) page.addEventListener('click', show);
    wrap.addEventListener('click', function (e) { if (e.target === wrap && !open) show(); });
    if (FR) show();
  }

  function wireAppAlertList() {
    qa('.c8n-item .stage').forEach(function (stg) {
      var busy = false;
      press(stg, '다시 재생: 알림창 나타남(0.5초)');
      stg.addEventListener('click', function () { if (busy) return; fade(stg, 0, 1, APP_ALERT_S); });
      qa('.c8-alert__btns span', stg).forEach(function (b) {
        press(b, '«' + b.textContent.trim() + '» 누름 → 알림창이 0.5초에 닫힘(0.6초 뒤 다시 뜸)');
        b.addEventListener('click', function (e) {
          e.stopPropagation(); if (busy) return; busy = true;
          fade(stg, 1, 0, APP_ALERT_S, function () {
            setTimeout(function () { fade(stg, 0, 1, APP_ALERT_S, function () { busy = false; }); }, RM ? 0 : 600);
          });
        });
      });
    });
  }

  /* ---------- 아래 시트(웹 BottomSheet) — ⌥ 변형 ----------
   * 멤버 특권 화면의 기본 시트는 앱 시트(router.presentSheet)라 원래 c8-motion 스크립트가 맡는다.
   * 같은 내용을 공유 프로필(웹)에서 열면 웹 BottomSheet로 뜬다(useMemberPrivilegesBottomSheet.tsx:11~18) — 그 0.3초를 ⌥로 보인다. */
  function wireWebSheetAlt() {
    var sh = q('.c8-web-sheet'), dm = q('.c8-web-sheet-dim');
    if (!sh || !dm) return;
    press(dm, '뒤 흐림 누름 → 시트 내려감(다시 누르면 올라옴)', '웹 시트 0.3초 내려감·올라옴(공유 프로필에서 열 때)');
    var busy = false;
    function isOpen() { var a = sh.getBoundingClientRect(), b = P.getBoundingClientRect(); return a.top < b.bottom - 20; }
    function sheet(v, cb) {
      var o = { duration: RM ? 1 : SHEET_S * 1000, easing: EIO, fill: 'forwards' };
      try {
        sh.animate([{ transform: v ? 'translateY(100%)' : 'translateY(0)' }, { transform: v ? 'translateY(0)' : 'translateY(100%)' }], o);
        var an = dm.animate([{ opacity: v ? 0 : 1 }, { opacity: v ? 1 : 0 }], o);
        if (cb) an.onfinish = cb;
      } catch (e) { if (cb) cb(); }
    }
    // 원래 스크립트의 누름 처리보다 먼저 잡아야 해서 phone 의 capture 단계에서 받는다
    P.addEventListener('click', function (e) {
      if (!e.altKey || e.target !== dm) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (busy || !isOpen()) return; busy = true;
      sheet(false, function () {
        setTimeout(function () { sheet(true, function () { busy = false; }); }, RM ? 0 : POPUP_UNMOUNT_MS + 200);
      });
    }, true);
  }

  /* ---------- 당겨서 새로고침(PullToRefresh) ---------- */
  var PTR = { RESIST: 0.5, MAX: 96, THRESHOLD: 56, INDICATOR: 56,            // PullToRefresh/index.tsx:38~47
    K: 180, C: 26, M: 0.8,                                                    // :93~98 spring
    DEMO_FINGER_PX: 140, DEMO_FINGER_S: 0.35, DEMO_REFRESH_S: 0.8 };          // 시연용 근사(코드 값 없음)

  function tickSpinnerSvg() {
    // TickSpinner.tsx:10~35 — 눈금 8개 · 34px · 안쪽 반지름 15 · 길이 29 · 두께 11 · 뒤로 갈수록 진함
    var s = '<svg width="34" height="34" viewBox="0 0 100 100" role="img" aria-label="로딩중" class="c8wc-tick">';
    for (var i = 0; i < 8; i++) {
      s += '<rect x="65" y="44.5" width="29" height="11" rx="5.5" ry="5.5" opacity="' + (i / 8) + '" transform="rotate(' + (-90 + i * 45) + ' 50 50)" fill="var(--textSecondary,#9a9a9a)"/>';
    }
    return s + '</svg>';
  }

  function wirePullToRefresh() {
    var sc = q('.c8-web-page'); if (!sc) return;
    var bar = q('[data-view="web: NotificationFilterBar"]', sc);
    var first = bar ? bar.nextElementSibling : sc.firstElementChild;
    if (!first) return;
    var css = document.createElement('style'); css.setAttribute('data-c8wc', '');
    css.textContent = '@keyframes c8wc-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}' +
      '.c8wc-tick{animation:c8wc-spin 1.2s steps(8) infinite}' +             // TickSpinner.tsx:64~71
      '@media (prefers-reduced-motion:reduce){.c8wc-tick{animation:none}}' +
      '.c8wc-ptr-clip{position:relative;overflow:hidden}' +
      '.c8wc-ptr{position:relative;will-change:transform;touch-action:pan-y}' +
      '.c8wc-ptr__ind{position:absolute;left:0;right:0;top:-56px;height:56px;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none}';
    document.head.appendChild(css);
    // 당김 대상은 목록만 — 칩 바는 밖에 둔다(notification/index.tsx:83)
    var clip = document.createElement('div'); clip.className = 'c8wc-ptr-clip';
    var puller = document.createElement('div'); puller.className = 'c8wc-ptr';
    puller.setAttribute('data-view', 'web: PullToRefresh(목록만 · 칩 바 제외)');
    var ind = document.createElement('div'); ind.className = 'c8wc-ptr__ind'; ind.setAttribute('role', 'status'); ind.innerHTML = tickSpinnerSvg();
    sc.insertBefore(clip, first);
    clip.appendChild(puller);
    puller.appendChild(ind);
    var n = clip.nextSibling, nx;
    while (n) { nx = n.nextSibling; puller.appendChild(n); n = nx; }

    var dist = 0, vel = 0, raf = 0, refreshing = false, dragging = false;
    function move(d) {
      dist = d;
      puller.style.transform = 'translate3d(0,' + Math.round(d) + 'px,0)';
      ind.style.opacity = String(Math.min(d / PTR.THRESHOLD, 1));
    }
    function settle(to, cb) {
      cancelAnimationFrame(raf);
      if (RM) { move(to); vel = 0; if (cb) cb(); return; }
      var last = performance.now();
      (function step(now) {
        var dt = Math.min(0.064, (now - last) / 1000); last = now;
        var sub = 8, h = dt / sub;
        for (var i = 0; i < sub; i++) { var a = (-PTR.K * (dist - to) - PTR.C * vel) / PTR.M; vel += a * h; dist += vel * h; }
        move(dist);
        if (Math.abs(vel) < 2 && Math.abs(dist - to) < 0.5) { move(to); vel = 0; if (cb) cb(); return; }
        raf = requestAnimationFrame(step);
      })(last);
    }
    function release() {
      if (dist < PTR.THRESHOLD) { settle(0); return; }
      refreshing = true;
      settle(PTR.INDICATOR, function () {
        setTimeout(function () { settle(0, function () { refreshing = false; }); }, RM ? 300 : PTR.DEMO_REFRESH_S * 1000);
      });
    }
    function resist(dragged) { return Math.min(dragged * PTR.RESIST, PTR.MAX); }

    // 마우스로 끌기(손가락 대신) — 최상단일 때만 당김으로 본다
    var y0 = 0, moved = false;
    puller.addEventListener('pointerdown', function (e) {
      if (refreshing || sc.scrollTop > 0 || e.button !== 0) return;
      dragging = true; moved = false; y0 = e.clientY; cancelAnimationFrame(raf); vel = 0;
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var d = e.clientY - y0;
      if (d <= 0) { if (moved) move(0); return; }
      if (d > 4) moved = true;
      if (moved) { e.preventDefault(); move(resist(d)); }
    });
    window.addEventListener('pointerup', function () { if (!dragging) return; dragging = false; if (moved) release(); });
    puller.addEventListener('click', function (e) {
      if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); return; }
      if (refreshing || dist > 0) return;
      // 누름 = 시연: 손가락이 140px 끌고(화면은 0.5배 = 70px) 놓는다
      sc.scrollTop = 0; refreshing = true;
      var t0 = performance.now(), target = resist(PTR.DEMO_FINGER_PX);
      if (RM) { move(target); refreshing = false; release(); return; }
      (function pull(now) {
        var t = Math.min(1, (now - t0) / (PTR.DEMO_FINGER_S * 1000)), k = 1 - Math.pow(1 - t, 3);
        move(target * k);
        if (t < 1) raf = requestAnimationFrame(pull); else { refreshing = false; release(); }
      })(t0);
    });
    press(puller, '목록 누름(또는 아래로 끌기) → 당겨서 새로고침: 0.5배로 내려옴 · 56px 넘으면 스피너가 돌며 붙잡힘 · 끝나면 스프링으로 제자리');
  }

  if (screen === 'setting-web-unsubscribe-marketing') wireExistingPopup(false);
  else if (screen === 'setting-web-unsubscribe-marketing-done') wireExistingPopup(true);
  else if (screen === 'common-web-report') wireReportBack();
  else if (screen === 'common-web-alert') wireAppAlert();
  else if (screen === 'notice-alert-web') wireAppAlertList();
  else if (screen === 'my-web-member-privileges') wireWebSheetAlt();
  else if (/^notice-web-alarm/.test(screen)) wirePullToRefresh();
})();

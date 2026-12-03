/* 토스트 등장·퇴장 — 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   UIComponents/Sources/Utility/OverWindowPresenter.swift:60~85   ToastMotion 값
 *   UIComponents/Sources/Utility/OverWindowPresenter.swift:288~327 등장(올라옴 0.26 easeOut → 되튐 spring 0.45/0.5 · 불투명도 0.2 easeOut)
 *   UIComponents/Sources/Utility/OverWindowPresenter.swift:98~114  화면 밖 자리(창 바닥까지 · 늘어난 만큼 더 내림)
 *   UIComponents/Sources/Utility/OverWindowPresenter.swift:580~628 퇴장(0.3 easeIn · 0.9배로 오므라들며 내려감 · 불투명도 0)
 *   UIComponents/Sources/Component/Feed/GlobalToastManager.swift:18·20 떠 있는 시간(글만 3초 · 단추 있으면 6초)
 * 창 바닥 = 폰 틀(.c8-phone)이 있으면 그 바닥, 목록 화면이면 토스트가 놓인 칸(.stage) 바닥.
 * 동작 줄이기: 앱처럼 모양 바뀜 없이 이동만(0.3초 easeOut).
 * 쓰는 법: <div class="c8n-toast" data-press="…" data-press-alt="…"> 를 누르면 등장 다시 재생 · ⌥ 누른 채 누르면 퇴장 뒤 다시 등장.
 */
(function () {
  if (window.C8Toast) return;
  var M = { riseDuration: .26, risingScaleX: .96, risingScaleY: 1.04, landingScaleX: 1.05, landingScaleY: .95,
    settleSpringDuration: .45, settleBounce: .5, exitScale: .9, entranceFadeDuration: .2, standardDuration: .3 };
  var EASE_OUT = 'cubic-bezier(0,0,.58,1)', EASE_IN = 'cubic-bezier(.42,0,1,1)';
  function RM() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } }

  // UIKit spring(duration, bounce) — 감쇠비 = 1 − bounce · 고유 주기 = duration. 0→1 진행값을 표본으로 뽑는다.
  function springSamples(duration, bounce) {
    var w = 2 * Math.PI / duration, z = 1 - bounce, wd = w * Math.sqrt(1 - z * z);
    var T = Math.min(3, 6.9 / (z * w)), n = Math.max(30, Math.round(T * 60)), out = [];
    for (var i = 0; i <= n; i++) {
      var t = T * i / n, e = Math.exp(-z * w * t);
      out.push({ t: i / n, p: 1 - e * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)) });
    }
    return { T: T, s: out };
  }

  function windowOf(el) { return el.closest('.c8-phone') || el.closest('.stage') || el.parentElement }
  function offscreenY(el, sy) {
    var win = windowOf(el), r = el.getBoundingClientRect(), wr = win.getBoundingClientRect();
    var tr = Math.max(0, wr.bottom - (r.top - currentTy(el)));
    return tr + Math.max(0, sy - 1) * el.offsetHeight / 2; // 늘어난 모양은 위쪽 변이 걸리지 않게 더 내림
  }
  function currentTy(el) { var m = new DOMMatrix(getComputedStyle(el).transform); return m.m42 || 0 }
  function clip(el, on) {
    var win = windowOf(el); if (!win || win.classList.contains('c8-phone')) return;
    if (on) { win.__c8tc = (win.__c8tc || 0) + 1; win.style.clipPath = 'inset(-60px -60px 0 -60px)' }
    else if (--win.__c8tc <= 0) { win.__c8tc = 0; win.style.clipPath = '' }
  }
  function stop(el) { (el.__c8ta || []).forEach(function (a) { a.cancel() }); el.__c8ta = []; clearTimeout(el.__c8tt) }
  function keep(el, a) { (el.__c8ta = el.__c8ta || []).push(a); return a }
  function tf(y, sx, sy) { return 'translate(0px,' + y + 'px) scale(' + sx + ',' + sy + ')' }

  function enter(el) {
    stop(el); el.style.transform = ''; el.style.opacity = '';
    var reduced = RM(), y;
    clip(el, true);
    keep(el, el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: M.entranceFadeDuration * 1000, easing: EASE_OUT, fill: 'both' }));
    if (reduced) {
      y = offscreenY(el, 1);
      var a = keep(el, el.animate([{ transform: tf(y, 1, 1) }, { transform: tf(0, 1, 1) }], { duration: M.standardDuration * 1000, easing: EASE_OUT, fill: 'both' }));
      a.onfinish = function () { clip(el, false) };
      return;
    }
    y = offscreenY(el, M.risingScaleY);
    var rise = keep(el, el.animate([{ transform: tf(y, M.risingScaleX, M.risingScaleY) }, { transform: tf(0, M.landingScaleX, M.landingScaleY) }],
      { duration: M.riseDuration * 1000, easing: EASE_OUT, fill: 'both' }));
    rise.onfinish = function () {
      clip(el, false);
      var sp = springSamples(M.settleSpringDuration, M.settleBounce);
      var kf = sp.s.map(function (k) {
        return { offset: k.t, transform: tf(0, M.landingScaleX + (1 - M.landingScaleX) * k.p, M.landingScaleY + (1 - M.landingScaleY) * k.p) };
      });
      keep(el, el.animate(kf, { duration: sp.T * 1000, easing: 'linear', fill: 'both' }));
    };
  }

  function exit(el, then) {
    stop(el);
    var reduced = RM(), y = offscreenY(el, 1), s = reduced ? 1 : M.exitScale;
    clip(el, true);
    var a = keep(el, el.animate([{ transform: tf(0, 1, 1), opacity: 1 }, { transform: tf(y, s, s), opacity: 0 }],
      { duration: M.standardDuration * 1000, easing: EASE_IN, fill: 'both' }));
    a.onfinish = function () { clip(el, false); if (then) el.__c8tt = setTimeout(then, 500) };
  }

  function bind(root) {
    [].forEach.call((root || document).querySelectorAll('.c8n-toast[data-press]'), function (el) {
      if (el.__c8tb) return; el.__c8tb = 1;
      el.style.cursor = 'pointer';
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        if (e.altKey) exit(el, function () { enter(el) }); else enter(el);
      });
    });
  }

  window.C8Toast = { enter: enter, exit: exit, bind: bind, M: M };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bind() }); else bind();
})();

/* 웹 API 상태 화면 움직임 — 불러오는 중 스피너 · 창 뜸 · 갤러리 셔터 커버
 * 왜: API 응답에 따라 갈리는 웹 상태 화면(common-web-page-loading 등)에 웹 코드의 움직임을 그대로 붙이고, 눌러서 다시 재생하게 한다
 *     (카드 work-20261103-specapp-ops · 2026-11-11).
 * 값은 c8c-web fc07828 코드 그대로(읽기만 · c8c-web/src/…):
 *   lib/components/Spinner.tsx:21~28·46~50                 스피너 1초에 한 바퀴 linear · 26×26 · 붙을 때마다 0°부터
 *   pages/share/profileV2/_components/UnknownUserPopup.tsx:25~45  딤·창 불투명도 0→1 0.2초 · 창 크기 0.9→1 0.2초
 *   lib/components/Popup/index.tsx:22~36                   딤·창 불투명도 0→1 0.2초
 *   pages/gallery/_components/GalleryCover.tsx:294~303   배경 그림 불투명도 0→1 0.35초 ease
 *   pages/gallery/_components/CoverBlendVideo.tsx:24·51~64·82~93 합성 영상 반복 재생 · screen 합성 · 불투명도 0.7
 * 곡선을 적지 않은 motion 값은 motion 라이브러리 기본 곡선(easeInOut)으로 둔다(web-common-motion.js와 같음).
 * 동작 줄이기(prefers-reduced-motion)면 움직이지 않고 끝 모습으로 둔다 — 합성 영상은 첫 장면에 멈춘다(웹과 같음).
 * 표시: 움직이는 요소에 data-c8-spin · data-c8-popup · data-c8-shutter 를 단다. 누르면 다시 재생한다.
 */
(function () {
  if (window.C8WebApiState) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var EIO = 'cubic-bezier(.42,0,.58,1)';

  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)) }
  function play(el, kf, o) {
    if (!el || RM || !el.animate) return null;
    return el.animate(kf, { duration: o.d, delay: o.delay || 0, easing: o.e || EIO, fill: o.fill || 'both', iterations: o.n || 1 });
  }
  function onPress(el, fn) {
    if (!el) return;
    el.style.cursor = 'pointer';
    el.addEventListener('click', function (e) { e.stopPropagation(); fn(e) });
  }

  /* 스피너 — Spinner.tsx: 마운트될 때 0°에서 시작해 1초에 한 바퀴 */
  function spin(el) {
    if (el.__spin) el.__spin.cancel();
    el.__spin = play(el, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { d: 1000, e: 'linear', fill: 'none', n: Infinity });
  }

  /* 창 — 딤과 창 불투명도 0.2초(+ 크기 0.9→1 은 data-c8-popup="scale") */
  function popup(box) {
    var card = box.querySelector('[data-c8-popup-card]');
    play(box, [{ opacity: 0 }, { opacity: 1 }], { d: 200 });
    if (card && box.getAttribute('data-c8-popup') === 'scale') play(card, [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], { d: 200 });
  }

  /* 갤러리 셔터 커버 — 배경 그림 흐려 들어옴 0.35초 ease · 합성 영상 반복 */
  function shutter(cover, restart) {
    var img = cover.querySelector('[data-c8-shutter-bg]');
    var vid = cover.querySelector('video');
    play(img, [{ opacity: 0 }, { opacity: 1 }], { d: 350, e: 'ease' });
    if (!vid) return;
    if (RM) { try { vid.pause(); vid.currentTime = 0 } catch (e) {} return }
    if (restart) { try { vid.currentTime = 0 } catch (e) {} }
    var p = vid.play && vid.play(); if (p && p.catch) p.catch(function () {});
  }

  function init() {
    qa('[data-c8-spin]').forEach(function (el) { spin(el); onPress(el, function () { spin(el) }) });
    qa('[data-c8-popup]').forEach(function (box) {
      popup(box);
      onPress(box.querySelector('[data-c8-popup-card]') || box, function () { popup(box) });
    });
    qa('[data-c8-shutter]').forEach(function (cover) { shutter(cover, false); onPress(cover, function () { shutter(cover, true) }) });
    // 아래로 내린 모습으로 보여 줄 화면(data-c8-scroll-end) — 상태가 목록 끝에 있어 처음부터 끝으로 내려 둔다
    qa('[data-c8-scroll-end]').forEach(function (sc) { sc.scrollTop = sc.scrollHeight });
  }
  window.C8WebApiState = { spin: spin, popup: popup, shutter: shutter };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

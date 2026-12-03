/* 웹 화면 머리 배경 채움 — 본문(.c8-web-page)을 내리면 상태 막대와 머리(.c8-nav) 뒤를 앱 배경(--bgBase)으로 채워
 * 글이 머리 아래로 비치지 않게 한다. 맨 위(scrollTop 0)에서는 채우지 않는다.
 * 새 화면 — 웹 코드 없음(기획 시안 2026-11-19 · 자주 묻는 질문). 바뀔 때 움직임 값이 코드에 없어 바로 바꾼다.
 */
(function () {
  var P = document.querySelector('.c8-phone[data-screen]');
  var page = P && P.querySelector('.c8-web-page');
  if (!page || P.__c8hf) return; P.__c8hf = 1;
  var head = [P.querySelector(':scope>.c8-statusbar'), P.querySelector('.c8-nav')].filter(Boolean);
  function sync() {
    var on = page.scrollTop > 0;
    head.forEach(function (e) { e.style.background = on ? 'var(--bgBase)' : ''; });
  }
  page.addEventListener('scroll', sync, { passive: true });
  sync();
})();

/* 채팅방 공지 띠 펼침·접힘 — 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Chatty/Sources/Chat/Components/ChatNoticeBannerView.swift:208~210 withAnimation(.easeInOut(duration: 0.2))
 *   :121~132 펼치면 본문·«공지 내리기» 줄이 붙음(SwiftUI 기본 삽입 = 불투명도) · :153~157 접힌 줄 글은 펼치면 불투명도 0
 *   :203~206 화살표 chevron.down ↔ chevron.up
 * 동작 줄이기: 앱도 이 애니메이션을 끄지 않음 — 그대로 둔다.
 * 쓰는 법: .c8-notice-banner 안의 svg.chev 를 누르면 펼침·접힘. 접힌 화면은 펼칠 본문을 display:none 으로 미리 둔다.
 */
(function () {
  if (window.C8NoticeBanner) return;
  var D = 200, E = 'cubic-bezier(.42,0,.58,1)', DOWN = 'M3 5.5l5 5 5-5', UP = 'M3 10.5 8 5.5l5 5';

  function parts(b) { return [].filter.call(b.children, function (c) { return !c.classList.contains('c8-notice-banner__head') }) }
  function toggle(b) {
    if (b.__c8nb) return; b.__c8nb = 1;
    var open = !b.classList.contains('is-open'), h0 = b.offsetHeight, ps = parts(b);
    var span = b.querySelector('.c8-notice-banner__head span'), path = b.querySelector('svg.chev path');
    if (open) { ps.forEach(function (p) { p.style.display = '' }); b.classList.add('is-open') }
    if (path) path.setAttribute('d', open ? UP : DOWN);
    var h1 = open ? b.offsetHeight : 50;
    var o = { duration: D, easing: E };
    b.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], o);
    ps.forEach(function (p) { p.animate([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], o) });
    if (span) span.animate([{ opacity: open ? 1 : 0, visibility: 'visible' }, { opacity: open ? 0 : 1, visibility: 'visible' }], o);
    setTimeout(function () {
      if (!open) { b.classList.remove('is-open'); ps.forEach(function (p) { p.style.display = 'none' }) }
      b.__c8nb = 0;
    }, D);
  }
  function bind(root) {
    [].forEach.call((root || document).querySelectorAll('.c8-notice-banner svg.chev[data-press]'), function (c) {
      if (c.__c8b) return; c.__c8b = 1;
      c.style.cursor = 'pointer';
      c.addEventListener('click', function (e) { e.stopPropagation(); toggle(c.closest('.c8-notice-banner')) });
    });
  }
  window.C8NoticeBanner = { toggle: toggle, bind: bind };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { bind() }); else bind();
})();

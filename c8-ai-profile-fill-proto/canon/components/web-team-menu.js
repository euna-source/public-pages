/* 팀 공유 웹 · 팀 메뉴 펼침·닫힘 — 메뉴가 오른쪽 위 단추 쪽에서 커져 나오고(0.85→1) 단추 아이콘이 ≡ → × 로 바뀜
 * 값은 c8c-web 코드 그대로 옮김(읽기만 · src/ 기준):
 *   pages/team/_components/TeamMenu.tsx:35 (MENU_TOGGLE_MS 200) · :38 (HIDDEN_SCALE 0.85) · :56~66 (opacity 0→1 · easeOut) · :113 (transformOrigin top right)
 *   pages/team/_components/TeamShareLayout.tsx:139~147 (아이콘 겹침 · opacity · scale 0.6↔1 · 200ms ease-out)
 * motion 의 'easeOut' = cubic-bezier(0,0,0.58,1). 동작 줄이기면 코드처럼 크기 변화 없이(scale 1) 끔.
 * 쓰는 법: <script src="../components/web-team-menu.js"></script> — .c8-sys-menu(메뉴)와 .c8-glass-btn(× 단추)을 찾는다.
 */
(function () {
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var MS = 200, EASE_OUT = 'cubic-bezier(0,0,0.58,1)', HIDDEN = 'scale(0.85)';
  function init(P) {
    if (!P || P.__c8teamMenu) return; P.__c8teamMenu = 1;
    var panel = P.querySelector('.c8-sys-menu'), btn = P.querySelector('.c8-glass-btn');
    if (!panel) return;
    panel.style.transformOrigin = 'top right';
    var close = btn && btn.querySelector('svg'), ham = null;
    if (btn && close) {
      if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
      ham = document.createElement('img');
      ham.src = '../assets/icons/tinted/line.3.horizontal_iconPrimary.svg'; ham.alt = '';
      ham.style.cssText = 'position:absolute;inset:0;margin:auto;width:24px;height:24px;opacity:0;pointer-events:none';
      btn.appendChild(ham);
    }
    function icons(open) { // 보이는 쪽 opacity 1·scale 1 · 숨는 쪽 opacity 0·scale 0.6
      if (!ham || RM || !ham.animate) return;
      var o = { duration: MS, easing: 'ease-out', fill: 'forwards' };
      var show = [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1)' }], hide = [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.6)' }];
      close.animate(open ? show : hide, o); ham.animate(open ? hide : show, o);
    }
    function play(open) {
      icons(open);
      if (RM || !panel.animate) return;
      var hidden = { opacity: 0, transform: HIDDEN }, shown = { opacity: 1, transform: 'scale(1)' };
      return panel.animate(open ? [hidden, shown] : [shown, hidden], { duration: MS, easing: EASE_OUT, fill: 'forwards' });
    }
    panel.style.cursor = 'pointer';
    panel.setAttribute('data-press', '다시 재생: 팀 메뉴 펼침(단추 쪽에서 커져 나옴 · ≡ → ×)');
    panel.setAttribute('data-press-alt', '⌥ 누르기 → 팀 메뉴 닫힘(단추 쪽으로 줄어 들어감 · × → ≡) 뒤 다시 펼침');
    panel.addEventListener('click', function (e) {
      if (e.target !== panel) return; // 줄을 누르면 원래대로 그 화면으로 감
      if (e.altKey) { var a = play(false); setTimeout(function () { play(true) }, MS + 500); return a }
      play(true);
    });
    play(true); // 이 화면 = 메뉴를 막 연 상태
  }
  function boot() { [].forEach.call(document.querySelectorAll('.c8-phone'), init) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* 혜택 안내 · 기능 상자 아래 그림자 — 상자 안이 스크롤되고 맨 위일 때만 보이고, 내리면 0.2초 동안 흐려져 사라짐
 * 값은 c8c-web 코드 그대로 옮김(읽기만 · src/ 기준):
 *   hooks/useScrollBottomShadow.ts:21~26 (스크롤할 게 있고 맨 위일 때만 보임)
 *   components/privileges/PrivilegesContent.tsx:28·364~378 (opacity 0.2s ease · 높이 112)
 * 화면 CSS(web.css .c8-web-feature__scroll)는 overflow:hidden 이라 코드처럼 overflow:auto 로 바꿔 상자 안을 밀 수 있게 한다(스크롤 막대는 숨김).
 * 동작 줄이기면 흐려짐 없이 바로 바뀜. 아래 시트 올라옴·내려감은 이 파일 몫이 아님.
 */
(function () {
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  function init(P) {
    if (!P || P.__c8privShade) return; P.__c8privShade = 1;
    [].forEach.call(P.querySelectorAll('.c8-web-feature'), function (box) {
      var sc = box.querySelector('.c8-web-feature__scroll'), sh = box.querySelector('.c8-web-feature__shade');
      if (!sc || !sh) return;
      sc.style.overflowY = 'auto'; sc.style.scrollbarWidth = 'none'; sc.style.boxSizing = 'border-box';
      sh.style.pointerEvents = 'none';
      sh.style.transition = RM ? 'none' : 'opacity 0.2s ease';
      function check() { sh.style.opacity = (sc.scrollHeight > sc.clientHeight && sc.scrollTop <= 0) ? 1 : 0 }
      sc.addEventListener('scroll', function () { requestAnimationFrame(check) }, { passive: true });
      check();
      box.style.cursor = 'pointer';
      box.setAttribute('data-press', '상자 안을 내리기 → 아래 그림자 0.2초 사라짐(누르면 조금 내렸다 맨 위로)');
      box.addEventListener('click', function () {
        sc.scrollTo({ top: 80, behavior: RM ? 'auto' : 'smooth' });
        setTimeout(function () { sc.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }) }, 1000);
      });
    });
  }
  function boot() { [].forEach.call(document.querySelectorAll('.c8-phone'), init) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

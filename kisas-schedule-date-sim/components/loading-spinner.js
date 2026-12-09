/* 로딩 스피너 — 1초에 한 바퀴, 끊김 없이 (B8)
 * 값은 앱 코드 그대로(c8c-swift · 읽기만):
 *   UIComponents/Sources/Component/LoadingSpinnerView.swift:17   secondsPerTurn = 1
 *   UIComponents/Sources/Component/LoadingSpinnerView.swift:27~31 TimelineView(.animation) · rotationEffect(turnProgress * 360)
 *   UIComponents/Sources/Component/LoadingSpinnerView.swift:41~44 turnProgress = 시계 시각 % 1초 — 시작점이 없어 다시 그려도 각도가 이어진다
 * 곡선 없음(linear). 앱은 동작 줄이기를 보지 않고 계속 돈다 — 여기도 돈다.
 * 화면의 CSS 회전(@keyframes)은 끄고 이 파일이 시계 기준으로 돌린다. 같은 화면의 스피너는 모두 같은 각도.
 * 스피너를 누르면 0.3초 숨겼다가 다시 보인다 — 다시 보여도 처음(0°)부터가 아니라 시계 각도에서 이어 돈다.
 */
(function () {
  if (window.C8Spinner) return;
  var SEL = 'img[src*="spinner@3x"]';
  var els = [];
  function angle() { return (Date.now() % 1000) / 1000 * 360 }
  function frame() {
    var a = 'rotate(' + angle().toFixed(2) + 'deg)';
    for (var i = 0; i < els.length; i++) els[i].style.transform = a;
    requestAnimationFrame(frame);
  }
  function attach(root) {
    [].forEach.call((root || document).querySelectorAll(SEL), function (el) {
      if (el.__c8spin) return; el.__c8spin = 1;
      el.style.animation = 'none';
      el.style.cursor = 'pointer';
      el.setAttribute('data-press', '스피너 → 숨겼다 다시 보여도 이어 돎(1초 한 바퀴)');
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        el.style.visibility = 'hidden';
        setTimeout(function () { el.style.visibility = '' }, 300);
      });
      els.push(el);
    });
  }
  window.C8Spinner = { attach: attach, angle: angle };
  function go() { attach(document); if (els.length) requestAnimationFrame(frame) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

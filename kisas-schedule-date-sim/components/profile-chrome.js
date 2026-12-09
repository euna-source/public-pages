/* 프로필 상세 — 머리·아래 단추 숨음/나타남(A21) · 이력↔작업물 크로스페이드(A22)
 * 값은 앱 코드 그대로(c8c-swift · 읽기만)
 *   A21 Features/My/Sources/CommonMy/ProfileList/Components/ProfileListVisitorActionBarReveal.swift:16~23
 *         (hideDuration 0.1 · revealDuration 0.3 · easeInOut — 머리와 아래 단추가 같은 곡선)
 *       Features/My/Sources/CommonMy/ProfileDetailView.swift:133~143 (머리는 0.02까지만 흐려지고, 다 흐려진 뒤 머리 높이만큼 위로 순간 이동)
 *       Features/My/Sources/CommonMy/ProfileDetailView.swift:468~487 · :1296~1299 · :1604~1615
 *       Features/My/Sources/CommonMy/ProfileList/Components/ProfileListActionBarView.swift:96~105 (아래는 단추만 흐려지고 그라디언트는 남음)
 *       언제: 남의 프로필은 웹 준비 신호(없으면 3초 뒤)에 처음 나타나고, 그 뒤엔 상세 넘겨보기로 좌우 넘기는 동안만 숨는다.
 *       스크롤로 숨지 않는다(코드에 스크롤 조건 없음).
 *   A22 Features/My/Sources/CommonMy/ProfileDetailView.swift:100~117 (ProfileSegmentCrossfadePolicy duration 0.15)
 *       Features/My/Sources/CommonMy/ProfileDetailView.swift:1032~1035 (위 층 작업물 easeInOut 0.15 · 아래 층 이력 웹은 0.15 미뤘다가 0.15)
 *       화면에는 한 층만 있어서, 지금 층이 0.15초에 걷혔다가 0.15초에 돌아오는 것으로 보인다.
 * 동작 줄이기면 움직이지 않는다.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8ProfileChrome) return;
  P.__c8ProfileChrome = 1;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var IO = 'cubic-bezier(.42,0,.58,1)';
  var HIDE = 100, REVEAL = 300, RESIDUAL = 0.02, XFADE = 150;

  function anim(el, kf, d, delay) {
    try { return el.animate(kf, { duration: d, easing: IO, delay: delay || 0, fill: 'forwards' }) } catch (e) { return null }
  }

  /* A21 — 머리·아래 단추 */
  var bar = P.querySelector('.c8d-actions'), head = P.querySelector('.c8-nav');
  if (bar && head && !RM) {
    var btns = [].slice.call(bar.children), busy = false;
    var lift = function () { return -(head.offsetHeight || 64) + 'px' };
    bar.style.cursor = 'pointer';
    bar.setAttribute('data-press', '다시 재생: 머리·아래 단추 숨음(0.1초) → 나타남(0.3초)');
    bar.addEventListener('click', function (e) {
      e.stopPropagation();
      if (busy) return; busy = true;
      var a = anim(head, [{ opacity: 1 }, { opacity: RESIDUAL }], HIDE);
      btns.forEach(function (b) { anim(b, [{ opacity: 1 }, { opacity: 0 }], HIDE) });
      setTimeout(function () {
        if (a) a.cancel();
        head.style.opacity = RESIDUAL; head.style.transform = 'translateY(' + lift() + ')';
        setTimeout(function () {
          head.style.transform = ''; head.style.opacity = '';
          anim(head, [{ opacity: RESIDUAL }, { opacity: 1 }], REVEAL);
          btns.forEach(function (b) { anim(b, [{ opacity: 0 }, { opacity: 1 }], REVEAL) });
          setTimeout(function () { busy = false }, REVEAL);
        }, 450);
      }, HIDE);
    });
  }

  /* A22 — 이력↔작업물 크로스페이드 */
  var seg = P.querySelector('.c8-seg'), layer = P.querySelector('.c8-qa-scroll');
  if (seg && layer && !RM) {
    var other = seg.querySelector('.c8-seg__item:not(.is-selected)');
    if (other) {
      var toWorks = /작업물/.test(other.getAttribute('title') || '');
      var running = false;
      other.style.cursor = 'pointer';
      other.setAttribute('data-press', (toWorks ? '작업물' : '이력') + ' 누름 → 화면 층 0.15초 크로스페이드(한 층뿐이라 걷혔다 돌아옴)');
      other.addEventListener('click', function (e) {
        e.stopPropagation();
        if (running) return; running = true;
        /* 앱: 위 층(작업물)이 0.15초에 드러나거나 걷히고, 아래 층(이력 웹)은 그동안 불투명하게 버팀 → 눈에는 0.15초 한 번의 크로스페이드 */
        var out = anim(layer, [{ opacity: 1 }, { opacity: 0 }], XFADE);
        setTimeout(function () {
          if (out) out.cancel();
          var back = anim(layer, [{ opacity: 0 }, { opacity: 1 }], XFADE);
          if (back) back.onfinish = function () { back.cancel(); running = false }; else running = false;
        }, XFADE + 400);
      });
    }
  }
})();

/* 프로젝트 공지 캐러셀 — 옆으로 넘기기 · 쪽 점 옮겨감 (A28)
 * 앱 값 그대로(c8c-swift · 읽기만):
 *   UIComponents/Sources/Component/Project/ProjectNoticeCarouselView.swift
 *   :57  .scrollTargetBehavior(.viewAligned) — 한 장씩 멈춤(멈추는 속도·곡선은 iOS가 정함 → 브라우저 부드러운 스크롤로 근사)
 *   :78  점 .animation(.easeInOut(duration: 0.2), value: currentId) — 지금 점 폭 6 → 14 · 색 lineOverlayDefault → iconBrand
 *   :17·:19·:20 다음 카드 걸침 40 · 점 6 · 지금 점 14
 * 쓰는 곳: ProjectHubHomeView.swift:260 · ProjectRecruitContentView.swift:219
 * 점 줄을 누르면 다음 공지로 넘어감(마지막이면 첫 장). 손으로 넘겨도 점이 따라감. 동작 줄이기면 바로 바뀜.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8notice) return; P.__c8notice = 1;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var EIO = 'cubic-bezier(.42,0,.58,1)';

  [].slice.call(P.querySelectorAll('div')).forEach(function (row) {
    if (!/scroll-snap-type:\s*x/.test(row.getAttribute('style') || '')) return;
    var cards = [].slice.call(row.children).filter(function (c) { return c.classList.contains('c8-notice-banner') });
    if (cards.length < 2) return;
    var dotsBox = row.nextElementSibling;
    var dots = dotsBox ? [].slice.call(dotsBox.children).filter(function (d) { return d.tagName === 'I' }) : [];
    if (dots.length !== cards.length) return;

    var on = { w: '14px', bg: 'var(--iconBrand)' }, off = { w: '6px', bg: 'var(--lineOverlayDefault)' };
    dots.forEach(function (d) { if (!RM) d.style.transition = 'width .2s ' + EIO + ',background-color .2s ' + EIO });
    var cur = 0;
    function mark(i) {
      if (i === cur) return; cur = i;
      dots.forEach(function (d, k) { var v = k === i ? on : off; d.style.width = v.w; d.style.background = v.bg });
    }
    function nearest() {
      var x = row.scrollLeft, best = 0, bd = 1e9;
      cards.forEach(function (c, k) { var dd = Math.abs(c.offsetLeft - row.firstElementChild.offsetLeft - x); if (dd < bd) { bd = dd; best = k } });
      return best;
    }
    var t = 0;
    row.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { mark(nearest()) }, 60) }, { passive: true });

    dotsBox.style.cursor = 'pointer';
    dotsBox.setAttribute('data-press', '쪽 점 → 다음 공지로 넘어가고 점이 옮겨감');
    dotsBox.addEventListener('click', function (e) {
      e.stopPropagation();
      var n = (cur + 1) % cards.length;
      row.scrollTo({ left: cards[n].offsetLeft - row.firstElementChild.offsetLeft, behavior: RM ? 'auto' : 'smooth' });
      mark(n);
    });
  });
})();

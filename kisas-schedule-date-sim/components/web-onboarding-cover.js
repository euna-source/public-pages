/* 온보딩 커버 고르기 — 스크롤에 따라 커버 크기·진하기가 바뀜. 웹 코드 값 그대로 옮김(c8c-web dc4881f · 읽기만)
 *   src/pages/onboarding/intro/_components/CoverCarousel.tsx:18~22  (SCROLL_GAP 0 · LERP 0.08 · SCALE 0.2)
 *   src/pages/onboarding/intro/_components/CoverCarousel.tsx:39~103 (매 프레임 목표 진행도로 8%씩 · 0.005 아래면 멈춤 · 보이는 폭으로 거리 나눔)
 *   src/pages/onboarding/intro/_components/CoverCard.tsx:12~13·36~52 (크기 1−0.2p · 불투명도 1−0.8p · brand 테두리 (1−p)×100%)
 *   src/pages/onboarding/intro/_components/CoverCarousel.tsx:206~219 · CoverCard.tsx:39~40 (가로 스크롤 · 가운데 스냅 · 한 장씩 멈춤)
 * 넘어가는 시간은 코드에 없다(손가락과 웹뷰 스냅이 정함) — 누르면 0.35초 ease-out으로 근사해 옮긴다.
 * 쓰는 화면: my-web-onboarding-intro.html · 누르는 곳: 커버 = 옆으로 넘김 · 끌거나 가로 스크롤해도 넘어간다.
 * 동작 줄이기(prefers-reduced-motion)면 따라오는 움직임 없이 끝 모습으로 바로 간다.
 */
(function () {
  var P = document.querySelector('.c8-phone[data-screen="my-web-onboarding-intro"]');
  if (!P || P.__c8wob) return; P.__c8wob = 1;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var LERP_FACTOR = 0.08, SCALE_FACTOR = 0.2, INACTIVE_OPACITY = 0.2, STOP = 0.005, SCROLL_GAP = 0;
  var SNAP_S = 0.35; // 근사(미확인)

  var box = P.querySelector('[data-view="web: CoverCarousel"]');
  if (!box) return;
  var cards = [].slice.call(box.querySelectorAll('[data-view^="web: CoverCard"]'));
  if (cards.length < 2) return;

  // 가운데 정렬 여백(getCenterPadding) — 첫 카드의 left 가 왼쪽 여백이고, 오른쪽에도 같은 만큼 둔다
  var padL = cards[0].offsetLeft, last = cards[cards.length - 1];
  var spacer = document.createElement('div');
  spacer.style.cssText = 'position:absolute;top:0;height:1px;width:' + padL + 'px;left:' + (last.offsetLeft + last.offsetWidth) + 'px;pointer-events:none';
  box.appendChild(spacer);
  var css = document.createElement('style');
  css.textContent = '.c8wob-scroll{overflow-x:scroll;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}.c8wob-scroll::-webkit-scrollbar{display:none}' +
    '.c8wob-scroll.is-free{scroll-snap-type:none}.c8wob-card{scroll-snap-align:center;scroll-snap-stop:always}';
  document.head.appendChild(css);
  box.classList.add('c8wob-scroll');
  cards.forEach(function (c) { c.classList.add('c8wob-card'); });

  var smooth = cards.map(function (_, i) { return i === 0 ? 0 : 1; });   // createInitialProgresses
  var target = smooth.slice(), raf = 0, scrollRaf = 0;

  function paint() {
    cards.forEach(function (c, i) {
      var p = smooth[i];
      c.style.transform = 'scale(' + (1 - p * SCALE_FACTOR) + ')';
      c.style.opacity = String(1 - p * (1 - INACTIVE_OPACITY));
      c.style.borderColor = 'color-mix(in srgb, var(--borderBrand) ' + ((1 - p) * 100) + '%, transparent)';
    });
  }
  function animate() {
    var changed = false;
    smooth = smooth.map(function (v, i) {
      var t = target[i] == null ? 1 : target[i];
      if (RM || Math.abs(t - v) < STOP) return t;
      changed = true;
      return v + (t - v) * LERP_FACTOR;
    });
    paint();
    raf = changed ? requestAnimationFrame(animate) : 0;
  }
  function centered() {
    var cc = box.scrollLeft + box.clientWidth / 2, best = 0, bd = Infinity;
    cards.forEach(function (c, i) { var d = Math.abs(cc - (c.offsetLeft + c.offsetWidth / 2)); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function sync() {
    var cc = box.scrollLeft + box.clientWidth / 2;
    target = cards.map(function (c, i) {
      var d = Math.abs(cc - (c.offsetLeft + c.offsetWidth / 2));
      // transform 의 scale 은 offsetWidth 에 반영되지 않아 지금 보이는 폭으로 나눈다
      var eff = c.offsetWidth * (1 - smooth[i] * SCALE_FACTOR);
      return Math.min(d / (eff + SCROLL_GAP), 1);
    });
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(animate);
  }
  box.addEventListener('scroll', function () {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(function () { scrollRaf = 0; sync(); });
  }, { passive: true });

  var moving = 0;
  function scrollToCard(i) {
    var c = cards[i], to = c.offsetLeft + c.offsetWidth / 2 - box.clientWidth / 2, from = box.scrollLeft;
    cancelAnimationFrame(moving);
    if (RM) { box.scrollLeft = to; sync(); return; }
    box.classList.add('is-free');
    var t0 = performance.now();
    (function step(now) {
      var t = Math.min(1, (now - t0) / (SNAP_S * 1000)), k = 1 - Math.pow(1 - t, 3);
      box.scrollLeft = from + (to - from) * k;
      if (t < 1) moving = requestAnimationFrame(step);
      else { moving = 0; box.classList.remove('is-free'); }
    })(t0);
  }

  // 마우스로 끌기(손가락 대신) — 놓으면 가까운 커버로 붙는다
  var drag = null, dragged = false;
  box.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    cancelAnimationFrame(moving);
    drag = { x: e.clientX, s: box.scrollLeft }; dragged = false;
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) > 4) { dragged = true; box.classList.add('is-free'); }
    if (dragged) box.scrollLeft = drag.s - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!drag) return; drag = null;
    if (dragged) scrollToCard(centered());
  });

  cards.forEach(function (c, i) {
    c.style.cursor = 'pointer';
    c.setAttribute('data-press', '커버 누름 → 옆 커버로 넘어감 · 가운데 커버는 커지고(1배) 진해지며 brand 테두리 · 옆 커버는 0.8배로 작아지고 흐려짐(0.2)');
    c.addEventListener('click', function (e) {
      if (dragged) { dragged = false; e.preventDefault(); return; }
      var cur = centered();
      var to = i !== cur ? i : (cur + 1 < cards.length ? cur + 1 : cur - 1);
      scrollToCard(to);
    });
  });

  box.scrollLeft = 0;
  paint();
  sync();
})();

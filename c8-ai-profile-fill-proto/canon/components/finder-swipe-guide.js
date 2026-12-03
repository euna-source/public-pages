/* Finder 크리에이터 넘김 안내 — 좌우 화살표가 나타나 다섯 번 벌어졌다 모이고, 위의 안내 쪽지는 3초 뒤 위로 걷힘
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Finder/Sources/View/FinderSearchViews/SearchedCreatorDetail/SearchedCreatorDetailView.swift
 *     :114~134 들어온 지 1.2초 뒤 화살표 불투명도 0→1 easeIn 0.3 · 쪽지 나타남(애니메이션 없음) · 그 2.4초 뒤 화살표 1→0 easeInOut 0.8
 *     :137~148 화살표 좌우 ±64 · easeInOut 0.6 · repeatCount(5)(되돌아오며 5번 → 벌어진 채 끝남) · 둘 사이 60
 *     :180~191 쪽지 = .transition(.move(edge: .top)) · 나타난 지 3초 뒤 withAnimation(기본)으로 걷힘 · 누르면 바로 걷힘
 *   SearchedCreatorDetailViewModel.swift:32 이 안내는 finderGuideToastShowingCount < 3 일 때만(처음 세 번)
 * 기본 withAnimation 곡선은 코드에 없음(iOS 17+ 기본 = 부드러운 spring 0.5초로 근사 · 미확인).
 * 앱처럼 화면이 열리면 한 번 저절로 재생한다(앱은 처음 세 번만 · 정본은 열 때마다 한 번). 화살표를 누르면 처음부터 다시 재생하고, 끝나면 그림 상태로 돌아온다.
 * 쓰는 법: 화면 끝에 <script src="../components/finder-swipe-guide.js"></script> — .c8-fx-arrows · .c8-fx-guide 가 있는 화면.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8fxguide) return; P.__c8fxguide = 1;
  var arrows = P.querySelector('.c8-fx-arrows'), card = P.querySelector('.c8-fx-guide');
  if (!arrows || !card) return;
  var imgs = arrows.querySelectorAll('img'), L = imgs[0], R = imgs[1];
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var E = { io: 'cubic-bezier(.42,0,.58,1)', i: 'cubic-bezier(.42,0,1,1)' };
  // 부드러운 spring(감쇠 1 · 0.5초)을 linear() 점으로
  var SMOOTH = (function () {
    var w = 2 * Math.PI / 0.5, pts = []; for (var i = 0; i <= 40; i++) { var t = 0.5 * 1.6 * i / 40; pts.push(+(1 - Math.exp(-w * t) * (1 + w * t)).toFixed(4)) } pts[40] = 1;
    try { if (CSS.supports('transition-timing-function', 'linear(0, 1)')) return { e: 'linear(' + pts.join(',') + ')', d: 0.8 } } catch (e) {}
    return { e: 'cubic-bezier(.2,.8,.2,1)', d: 0.5 };
  })();
  var timers = [], anims = [];
  function later(s, fn) { timers.push(setTimeout(fn, s * 1000)) }
  function an(el, kf, o) { var a = el.animate(kf, o); anims.push(a); return a }
  function stop() { timers.forEach(clearTimeout); timers = []; anims.forEach(function (a) { try { a.cancel() } catch (e) {} }); anims = [] }
  function cardOut() { // 위로 걷힘 — 자기 아래 끝이 화면 위로 나갈 때까지
    var r = card.getBoundingClientRect(), pr = P.getBoundingClientRect(), dy = -(r.bottom - pr.top);
    an(card, [{ transform: 'translateY(0)' }, { transform: 'translateY(' + dy + 'px)' }], { duration: SMOOTH.d * 1000, easing: SMOOTH.e, fill: 'forwards' });
  }
  function restore(s) { later(s, stop) }  // 그림 상태로 돌아옴

  function play() {
    stop(); if (RM) return;
    an(arrows, [{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' });
    an(card, [{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' });
    later(1.2, function () {
      an(arrows, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: E.i, fill: 'forwards' });
      [[L, -64], [R, 64]].forEach(function (p) {
        an(p[0], [{ transform: 'translateX(0)' }, { transform: 'translateX(' + p[1] + 'px)' }],
          { duration: 600, easing: E.io, iterations: 5, direction: 'alternate', delay: 1, fill: 'forwards' });
      });
      an(card, [{ opacity: 1 }, { opacity: 1 }], { duration: 1, fill: 'forwards' });
      later(3.0, cardOut);
      later(2.4, function () { an(arrows, [{ opacity: 1 }, { opacity: 0 }], { duration: 800, easing: E.io, fill: 'forwards' }) });
      restore(4.4);
    });
  }

  arrows.style.pointerEvents = 'auto';
  arrows.style.cursor = 'pointer';
  arrows.setAttribute('data-press', '다시 재생: 넘기기 안내');
  arrows.addEventListener('click', play);
  card.style.cursor = 'pointer';
  card.setAttribute('data-press', '안내 쪽지 → 위로 걷힘');
  card.addEventListener('click', function () {
    if (RM) return;
    stop(); cardOut(); restore(SMOOTH.d + 0.8);
  });
  play();  // 앱 startAnimation()처럼 들어오면 바로 시작(1.2초 뒤 나타남)
})();

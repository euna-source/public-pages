/* 일촌·팔로워·팔로잉 세그먼트 바꿈 (B7) — c8c-swift(읽기만)
 *   SharedFeature/Surface/SharedRelation/Sources/Relation/CommonRelationSegmentView.swift:85~87 (탭 누름 → selectedSegment 바꿈 · 글자색은 바로 바뀜)
 *   같은 파일 :96~104 (밑줄 = 탭 폭 · offset x = 탭 폭 × 순서 · .animation(.default))
 *   같은 파일 :109~132 (아래 목록 = TabView page 넘김 · .animation(.default))
 * .default 는 코드에 시간·곡선이 없다(iOS가 정함). iOS 17부터 기본 애니메이션은 감쇠 1 스프링(.smooth) 계열이라
 * 0.5초 감쇠 1 스프링으로 근사한다 — 미확인.
 * 화면에는 목록이 한 장뿐이라 밑줄만 움직인다. 동작 줄이기면 바로 바뀐다.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8RelSeg) return;
  P.__c8RelSeg = 1;
  var box = P.querySelector('.c8-hc-rtabs'), line = P.querySelector('.c8-hc-rline i');
  if (!box || !line) return;
  var tabs = [].slice.call(box.querySelectorAll('.c8-hc-rtab'));
  if (tabs.length < 2) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}

  /* 감쇠 1 스프링(응답 0.5초) → CSS linear() 점들 */
  var RESP = 0.5, w = 2 * Math.PI / RESP, pts = [], T = 0;
  function f(t) { return 1 - Math.exp(-w * t) * (1 + w * t) }
  for (var t = 0; t < 3; t += 1 / 120) { if (Math.abs(1 - f(t)) > 0.001) T = t + 1 / 120 }
  for (var i = 0; i <= 40; i++) pts.push(+f(T * i / 40).toFixed(4));
  pts[40] = 1;
  var EASE = 'cubic-bezier(.42,0,.58,1)';
  try { if (CSS.supports('transition-timing-function', 'linear(0, 1)')) EASE = 'linear(' + pts.join(',') + ')' } catch (e) {}
  var DUR = Math.round(T * 1000);

  var pct = 100 / tabs.length, cur = null;
  tabs.forEach(function (tab, k) {
    tab.style.cursor = 'pointer';
    tab.setAttribute('data-press', '탭 누름 → 밑줄이 그 탭으로 미끄러짐(고른 탭이면 옆에서 다시 미끄러짐)');
    tab.addEventListener('click', function (e) {
      e.stopPropagation();
      var old = box.querySelector('.c8-hc-rtab.is-selected');
      /* 이미 고른 탭을 누르면 앱은 그대로지만, 정본에서는 옆 탭에서 미끄러져 오는 것을 다시 재생함(크리스 152619 «움직임이 없는 버튼») */
      var from = old === tab ? ((k > 0 ? k - 1 : 1) * pct).toFixed(4) + '%' : (line.style.left || (tabs.indexOf(old) * pct + '%')), to = (k * pct).toFixed(4) + '%';
      if (old) old.classList.remove('is-selected');
      tab.classList.add('is-selected');
      if (cur) { try { cur.cancel() } catch (er) {} cur = null }
      line.style.left = to;
      if (RM) return;
      try { cur = line.animate([{ left: from }, { left: to }], { duration: DUR, easing: EASE }) } catch (er) {}
    });
  });
})();

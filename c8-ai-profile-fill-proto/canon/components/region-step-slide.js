/* 지역 고르기 시트 — 도시 ↔ 시·군·구 단계 밀기 (A26)
 * 앱 값 그대로(c8c-swift · 읽기만):
 *   UIComponents/Sources/Component/RegionBottomSheet/SelectKoreaCityBottomSheetView.swift:73~96
 *   두 단계를 가로로 나란히 두고 시트 폭만큼 옆으로 민다 — .offset(x: -폭) + .animation(.snappy(duration: 0.3), value: step)
 *   .snappy(duration: 0.3) = spring(duration 0.3, bounce 0.15) → 감쇠 0.85로 풀어 CSS linear()로 만든다.
 *   «선택 완료»(도시) → 시·군·구 단계 · 시·군·구 머리(뒤로) → 도시 단계(:83 back: { step = .city }).
 * 화면에는 지금 단계만 그려져 있으므로, 누르면 다른 단계를 옆에 잠깐 만들어 같이 민다. 다시 누르면 되돌아감.
 * 동작 줄이기면 밀지 않고 바로 바꾼다.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8region) return; P.__c8region = 1;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var LIN = false; try { LIN = CSS.supports('transition-timing-function', 'linear(0, 1)') } catch (e) {}

  function spring(resp, z) {
    var w = 2 * Math.PI / resp, pts = [], dt = 1 / 120, t, T = 0, x;
    function f(t) { if (z < 1) { var wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)) } return 1 - Math.exp(-w * t) * (1 + w * t) }
    for (t = 0; t < 4; t += dt) { x = f(t); if (Math.abs(1 - x) > 0.001) T = t + dt }
    T = Math.max(T, resp * .5);
    for (var i = 0; i <= 48; i++) pts.push(+f(T * i / 48).toFixed(4)); pts[48] = 1;
    return { e: LIN ? 'linear(' + pts.join(',') + ')' : 'cubic-bezier(0,0,.58,1)', d: T };
  }
  var SNAPPY = spring(0.3, 1 - 0.15); // .snappy(duration: 0.3)

  var STEPS = {
    city: { title: '도시', items: ['서울특별시', '부산광역시', '대구광역시'] },
    county: { title: '지역', items: ['강남구', '강동구', '강북구'] }
  };

  var sheet = P.querySelector('.c8-sheet');
  var orig = sheet && sheet.querySelector('.c8-bi-kstep');
  if (!orig) return;
  var here = /SelectKoreaCounty/.test(orig.getAttribute('data-view') || '') ? 'county' : 'city';
  var other = here === 'city' ? 'county' : 'city';

  function build(kind) {
    var c = orig.cloneNode(true);
    [c].concat([].slice.call(c.querySelectorAll('*'))).forEach(function (n) {
      ['data-go', 'data-go-screen', 'data-view', 'data-src', 'data-press'].forEach(function (a) { n.removeAttribute(a) });
    });
    c.setAttribute('aria-hidden', 'true');
    var t = c.querySelector('.c8-bi-kstep__head span'); if (t) t.textContent = STEPS[kind].title;
    var sp = c.querySelectorAll('.c8-bi-wheel span'), it = STEPS[kind].items;
    if (sp.length >= 5) { sp[2].textContent = it[0]; sp[3].textContent = it[1]; sp[4].textContent = it[2] }
    c.style.pointerEvents = 'none';
    return c;
  }

  var away = null, busy = false; // away = 옆에 만든 다른 단계(보이는 중이면)
  function slide(toOther) {
    if (busy) return;
    var W = sheet.clientWidth, a, b, fromA, toA, fromB, toB;
    // 도시가 왼쪽, 시·군·구가 오른쪽(앱의 HStack 순서)
    var sign = here === 'city' ? -1 : 1; // 원래 단계가 다른 단계로 갈 때 움직이는 방향
    if (toOther) {
      away = build(other); sheet.appendChild(away);
      a = orig; fromA = 0; toA = sign * W;
      b = away; fromB = -sign * W; toB = 0;
    } else {
      if (!away) return;
      a = away; fromA = 0; toA = -sign * W;
      b = orig; fromB = sign * W; toB = 0;
    }
    if (RM) {
      orig.style.visibility = toOther ? 'hidden' : '';
      if (!toOther && away) { away.remove(); away = null }
      return;
    }
    busy = true;
    orig.style.visibility = '';
    var clip = sheet.style.clipPath; sheet.style.clipPath = 'inset(0 round 38px)';
    var o = { duration: SNAPPY.d * 1000, easing: SNAPPY.e, fill: 'forwards' };
    var an = a.animate([{ transform: 'translateX(' + fromA + 'px)' }, { transform: 'translateX(' + toA + 'px)' }], o);
    b.animate([{ transform: 'translateX(' + fromB + 'px)' }, { transform: 'translateX(' + toB + 'px)' }], o);
    an.onfinish = function () {
      busy = false; sheet.style.clipPath = clip;
      if (toOther) { orig.getAnimations().forEach(function (x) { x.cancel() }); orig.style.visibility = 'hidden' }
      else { orig.getAnimations().forEach(function (x) { x.cancel() }); if (away) away.remove(); away = null }
    };
  }

  // 원래 단계에서 옆 단계로 가는 손잡이 · 옆 단계에서 돌아오는 손잡이
  var fwd = here === 'city' ? orig.querySelector('.c8-btn') : orig.querySelector('.c8-bi-kstep__head');
  if (!fwd) return;
  fwd.style.cursor = 'pointer';
  fwd.setAttribute('data-press', here === 'city' ? '선택 완료 → 시·군·구 단계로 옆으로 밀림' : '도시(뒤로) → 도시 단계로 옆으로 밀림');
  fwd.addEventListener('click', function () { slide(true) });
  // 옆 단계가 보이는 동안에는 시트 안 아무 곳이나 누르면 되돌아감(만든 단계는 누르기를 받지 않음)
  sheet.addEventListener('click', function (e) { if (away && !busy && !fwd.contains(e.target)) slide(false) });
  window.C8RegionStep = { slide: slide };
})();

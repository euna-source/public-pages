/* 팀 깃발 고르기 캐러셀 넘김 (A18) — 값은 앱 코드 그대로(c8c-swift · 읽기만)
 *   Features/Team/Sources/Form/TeamFormView.swift:257~275  (가로 ScrollView · viewAligned · scrollPosition anchor center)
 *   Features/Team/Sources/Form/TeamFormView.swift:271       (.animation(.easeOut(duration: 0.2), value: selectedId))
 *   Features/Team/Sources/Form/TeamFormView.swift:285~305   (고른 깃발 108×176 · 옆 70×114 · 위 여백 30 · 옆 0.5 ·먼 것 0.35 · 누르면 고름)
 *   Features/Team/Sources/Form/TeamFormView.swift:316~329   (Layout 값 · 점은 애니메이션 없이 바로 바뀜)
 * 움직임: 고른 깃발이 바뀌면 줄이 밀려 그 깃발이 가운데로 오고, 크기·흐림이 0.2초 easeOut으로 바뀐다.
 * 누르기: 옆 깃발 누름 → 그 깃발이 가운데로 · 줄을 좌우로 끌거나 가로 휠 → 한 칸씩. 동작 줄이기면 바로 바뀜.
 * 칸 사이 간격 20은 정본 화면 배치 그대로 둔다(앱은 칸 폭 108 안에 그림) — 모양은 바꾸지 않음.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8FlagCarousel) return;
  P.__c8FlagCarousel = 1;
  var box = P.querySelector('[data-view^="깃발 고르기"]');
  if (!box) return;
  var row = box.firstElementChild, dotBox = box.querySelector('[data-view^="깃발 쪽 점"]');
  if (!row) return;
  var flags = [].slice.call(row.children), dots = dotBox ? [].slice.call(dotBox.children) : [];
  var n = flags.length;
  if (n < 2) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var SEL_W = 108, SEL_H = 176, SIDE_W = 70, SIDE_H = 114, SIDE_TOP = 30, NEAR = 0.5, FAR = 0.35, GAP = 20;
  var T = RM ? 'none' : '0.2s cubic-bezier(0,0,.58,1)';
  var sel = 0;
  flags.forEach(function (f, i) { if (parseFloat(f.style.width) === SEL_W) sel = i });

  function tr(props) { return RM ? 'none' : props.map(function (p) { return p + ' ' + T }).join(',') }
  row.style.transition = tr(['transform']);
  flags.forEach(function (f) { f.style.transition = tr(['width', 'height', 'margin-top', 'opacity']) });

  function offsetFor(s) {
    var w = SEL_W + (n - 1) * (SIDE_W + GAP);
    return w / 2 - (s * (SIDE_W + GAP) + SEL_W / 2);
  }
  function select(s) {
    s = Math.max(0, Math.min(n - 1, s));
    row.scrollLeft = 0; /* 브라우저가 눌린 칸을 보이게 하려고 줄을 몰래 밀어 둔 것을 되돌림 */
    if (s === sel) return;
    sel = s;
    flags.forEach(function (f, i) {
      var d = Math.abs(i - s);
      f.style.width = (d ? SIDE_W : SEL_W) + 'px';
      f.style.height = (d ? SIDE_H : SEL_H) + 'px';
      f.style.marginTop = (d ? SIDE_TOP : 0) + 'px';
      f.style.opacity = d === 0 ? 1 : d === 1 ? NEAR : FAR;
    });
    row.style.transform = 'translateX(' + offsetFor(s) + 'px)';
    dots.forEach(function (dt, i) { dt.style.background = i === s ? 'var(--textPrimary)' : 'var(--textTertiary)' });
  }
  row.style.transform = 'translateX(' + offsetFor(sel) + 'px)';

  flags.forEach(function (f, i) {
    f.style.cursor = 'pointer';
    f.setAttribute('data-press', '옆 깃발 누름 → 그 깃발이 가운데로 넘어옴(0.2초 easeOut)');
    f.addEventListener('click', function () { if (dragged) { dragged = false; return } select(i) });
  });

  var x0 = null, wheelAt = 0, dragged = false;
  row.addEventListener('pointerdown', function (e) { x0 = e.clientX });
  window.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 30) { dragged = true; setTimeout(function () { dragged = false }, 0); select(sel + (dx < 0 ? 1 : -1)) }
  });
  row.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return;
    e.preventDefault();
    var now = Date.now(); if (now - wheelAt < 250) return; wheelAt = now;
    select(sel + (e.deltaX > 0 ? 1 : -1));
  }, { passive: false });
})();

/* 오버레이 시트(시트 안에서 위에 얹는 판) 올라옴·내려감·끌어 닫기 — 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   UIComponents/Sources/Component/Modal/ModalOverlaySheet.swift:266~275 Metric(올라옴 0.3 · 내려감 0.25 · 끌기 시작 8 · 닫힘 80 · 던짐 예상 200 · 끌개 36×5 위 5 · 테두리 1.5)
 *   :277~322 올라옴 = easeOut 0.3초(판 위치 · 어둡기 불투명도 같이) · :357~360 숨은 자리 = 판 높이 + 아래 안전 여백
 *   :375~391 끌기(아래로만 따라옴 · 80 넘게 끌거나 예상 200 넘으면 닫힘 · 아니면 .snappy로 제자리) · :399~405 내려감 = easeIn 0.25초
 *   :325~354 판 = 위 모서리 30(ModalStyle 기본) · 바탕 bgSurface · 테두리 bgRaised 1.5 · 끌개 lineOverlayStrong · 어둡기 overlayDimSoft
 * .snappy 는 시스템 값(duration 0.5 · bounce 0.15)이라 코드 숫자가 아님. 끌기를 놓을 때 손 속도는 이어받지 않음(근사).
 * 동작 줄이기: 앱도 이 애니메이션을 끄지 않음 — 그대로 둔다.
 * 쓰는 법: C8OverlaySheet.open(시트 요소, 판 안에 넣을 요소)
 */
(function () {
  if (window.C8OverlaySheet) return;
  var M = { appear: .3, exit: .25, dragStart: 8, dismissDrag: 80, dismissPredicted: 200, radius: 30, border: 1.5 };
  var EASE_OUT = 'cubic-bezier(0,0,.58,1)', EASE_IN = 'cubic-bezier(.42,0,1,1)';

  function spring(duration, bounce) {
    var w = 2 * Math.PI / duration, z = 1 - bounce, wd = w * Math.sqrt(1 - z * z);
    var T = Math.min(2, 6.9 / (z * w)), n = Math.round(T * 60), out = [];
    for (var i = 0; i <= n; i++) { var t = T * i / n, e = Math.exp(-z * w * t); out.push({ o: i / n, p: 1 - e * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)) }) }
    return { T: T, s: out };
  }

  function open(host, content) {
    if (host.__c8ovs) return;
    var dim = document.createElement('div'), panel = document.createElement('div'), grab = document.createElement('span');
    dim.className = 'c8-ovs-dim';
    dim.style.cssText = 'position:absolute;inset:0;background:var(--overlayDimSoft);z-index:40;opacity:0';
    panel.className = 'c8-ovs-panel';
    panel.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:41;background:var(--bgSurface);border-radius:' + M.radius + 'px ' + M.radius + 'px 0 0;' +
      'box-shadow:inset 0 0 0 ' + M.border + 'px var(--bgRaised);touch-action:none;will-change:transform';
    grab.style.cssText = 'display:block;width:36px;height:5px;margin:5px auto 0;border-radius:3px;background:var(--lineOverlayStrong)';
    panel.appendChild(grab); panel.appendChild(content);
    host.appendChild(dim); host.appendChild(panel);
    var st = { dim: dim, panel: panel, shown: true, y: 0 };
    host.__c8ovs = st;
    var h = panel.offsetHeight;
    var o = { duration: M.appear * 1000, easing: EASE_OUT, fill: 'both' };
    st.pa = panel.animate([{ transform: 'translateY(' + h + 'px)' }, { transform: 'translateY(0px)' }], o);
    dim.animate([{ opacity: 0 }, { opacity: 1 }], o);

    dim.addEventListener('click', function (e) { e.stopPropagation(); close(host) });
    [].forEach.call(content.querySelectorAll('.c8-disc-actmenu__row'), function (r) {
      r.style.cursor = 'pointer';
      r.addEventListener('click', function (e) { e.stopPropagation(); close(host) });
    });
    // 끌기
    var y0 = null, t0 = 0, lastY = 0, lastT = 0, vy = 0, dragging = false;
    panel.addEventListener('pointerdown', function (e) { e.stopPropagation(); y0 = e.clientY; t0 = lastT = e.timeStamp; lastY = e.clientY; dragging = false; panel.setPointerCapture(e.pointerId) });
    panel.addEventListener('pointermove', function (e) {
      if (y0 == null || !st.shown) return;
      var dy = e.clientY - y0;
      if (!dragging && Math.abs(dy) < M.dragStart) return;
      if (!dragging) { dragging = true; if (st.pa) { st.pa.cancel(); st.pa = null } }
      var dt = e.timeStamp - lastT; if (dt > 0) vy = (e.clientY - lastY) / dt * 1000;
      lastY = e.clientY; lastT = e.timeStamp;
      st.y = Math.max(0, dy); panel.style.transform = 'translateY(' + st.y + 'px)';
    });
    panel.addEventListener('pointerup', function (e) {
      if (y0 == null) return; var dy = e.clientY - y0; y0 = null;
      if (!dragging) return;
      // SwiftUI predictedEndTranslation 근사: 지금 끈 거리 + 속도 × 0.2초
      var predicted = dy + vy * 0.2;
      if (dy > M.dismissDrag || predicted > M.dismissPredicted) { close(host); return }
      var from = st.y, sp = spring(.5, .15);
      panel.style.transform = '';
      st.pa = panel.animate(sp.s.map(function (k) { return { offset: k.o, transform: 'translateY(' + (from * (1 - k.p)) + 'px)' } }), { duration: sp.T * 1000, easing: 'linear', fill: 'both' });
      st.y = 0;
    });
    panel.addEventListener('click', function (e) { e.stopPropagation() });
  }

  function close(host) {
    var st = host.__c8ovs; if (!st || !st.shown) return; st.shown = false;
    var cur = st.y || 0, h = st.panel.offsetHeight;
    if (st.pa) { st.pa.cancel(); st.pa = null }
    st.panel.style.transform = '';
    var o = { duration: M.exit * 1000, easing: EASE_IN, fill: 'both' };
    var a = st.panel.animate([{ transform: 'translateY(' + cur + 'px)' }, { transform: 'translateY(' + h + 'px)' }], o);
    st.dim.animate([{ opacity: 1 }, { opacity: 0 }], o);
    a.onfinish = function () { st.panel.remove(); st.dim.remove(); host.__c8ovs = null };
  }

  window.C8OverlaySheet = { open: open, close: close, M: M };
})();

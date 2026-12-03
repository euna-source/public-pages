/* 사진 크게 보기 움직임 — 단추 줄 숨김/나타남 · 두 번 눌러 확대/복귀 · 끌어내려 닫기
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   UIComponents/Sources/Component/Media/ImageViewerView.swift:162·168·226 (머리띠·썸네일 줄 opacity + 자기 높이만큼 밀림 · easeInOut 0.3초)
 *   UIComponents/Sources/Component/Media/ImageViewerView.swift:487~509·531 (누르면 토글 · 나타난 뒤 3초면 저절로 숨음)
 *   UIComponents/Sources/Component/Media/ImageViewerView.swift:182~195 (iOS 26 유리 머리는 숨지 않음 — 썸네일 줄만 숨음)
 *   UIComponents/Sources/Component/Media/ZoomableImageView.swift:153~167 (두 번 누르기 → 2.5배 · 확대 중이면 원래 크기 · UIScrollView animated:true)
 *   Features/Chatty/Sources/ChatMediaViewer/ChatMediaViewerView.swift:37~39·175~186·524~566 (끌어내려 닫기)
 * 근사: 두 번 눌러 확대의 시간·곡선은 UIScrollView 시스템 값이라 코드에 없음 → easeInOut 0.3초로 근사.
 *       «던진 거리»(predictedEndTranslation)는 SwiftUI 내부 계산 → 놓을 때 속도 × 0.2초로 근사.
 * 쓰는 법: C8Viewer.chrome(phone, {img, up:[요소], upBy, down:[요소], downBy, zoomOnTap})
 *          C8Viewer.drag(phone, {media, move:[요소]})
 */
(function () {
  if (window.C8Viewer) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var IO = 'cubic-bezier(.42,0,.58,1)';
  var LIN = false; try { LIN = CSS.supports('transition-timing-function', 'linear(0, 1)') } catch (e) {}

  // SwiftUI spring(response, dampingFraction) → CSS linear() 곡선
  function spring(resp, z) {
    var w = 2 * Math.PI / resp, pts = [], T = 0, t;
    function f(t) { if (z < 1) { var wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)) } return 1 - Math.exp(-w * t) * (1 + w * t) }
    for (t = 0; t < 4; t += 1 / 120) { if (Math.abs(1 - f(t)) > 0.001) T = t + 1 / 120 }
    T = Math.max(T, resp * 0.5);
    for (var i = 0; i <= 48; i++) pts.push(+f(T * i / 48).toFixed(4)); pts[48] = 1;
    return { e: LIN ? 'linear(' + pts.join(',') + ')' : 'cubic-bezier(0,0,.58,1)', d: T };
  }

  function setT(el, d, e, props) {
    el.style.transition = RM ? 'none' : (props || ['transform', 'opacity']).map(function (p) { return p + ' ' + d + 's ' + e }).join(',');
  }

  // ── 단추 줄 숨김/나타남(A23) + 두 번 눌러 확대(A24) ──
  function chrome(P, o) {
    var img = o.img; if (!img) return;
    var shown = true, timer = 0, zoomed = false;
    var base = getComputedStyle(img).transform; if (!base || base === 'none') base = '';
    var all = (o.up || []).map(function (el) { return { el: el, by: -(o.upBy || el.offsetHeight) } })
      .concat((o.down || []).map(function (el) { return { el: el, by: o.downBy || el.offsetHeight } }));
    function apply() {
      all.forEach(function (x) {
        setT(x.el, 0.3, IO);
        x.el.style.opacity = shown ? '' : '0';
        x.el.style.transform = shown ? '' : 'translateY(' + x.by + 'px)';
        x.el.style.pointerEvents = shown ? '' : 'none';
      });
    }
    function toggle() {
      shown = !shown; apply(); clearTimeout(timer);
      if (shown) timer = setTimeout(function () { shown = false; apply() }, 3000);
    }
    function zoom(e) {
      var r = img.getBoundingClientRect();
      img.style.transformOrigin = zoomed ? img.style.transformOrigin : ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
      zoomed = !zoomed;
      setT(img, 0.3, IO, ['transform']);
      img.style.transform = zoomed ? (base + ' scale(2.5)') : '';
    }
    img.addEventListener('click', function (e) {
      if (o.zoomOnTap || e.altKey) zoom(e); else if (all.length) toggle();
    });
  }

  // ── 끌어내려 닫기(B5) ──
  var DISMISS = 120, PREDICTED = 320, FADE = 0.25, BACK = spring(0.25, 1); // spring(duration: 0.25) = bounce 0
  function drag(P, o) {
    var media = o.media; if (!media) return;
    var els = o.move || [media], y0 = null, dy = 0, lastY = 0, lastT = 0, v = 0, moved = false;
    var bg0 = getComputedStyle(P).backgroundColor;
    function progress(d) { return Math.min(Math.max(d / (DISMISS * 3), 0), 0.5) }
    function paint(d, anim) {
      var p = progress(d);
      els.forEach(function (el) {
        if (anim) setT(el, anim.d, anim.e); else el.style.transition = 'none';
        el.style.transform = d ? 'translateY(' + d + 'px)' : '';
        el.style.opacity = d ? String(1 - p) : '';
      });
      P.style.transition = anim && !RM ? 'background-color ' + anim.d + 's ' + anim.e : 'none';
      P.style.backgroundColor = d ? 'color-mix(in srgb,' + bg0 + ' ' + Math.round((1 - p) * 100) + '%,transparent)' : '';
    }
    function back() { paint(0, BACK) }
    function close() {
      // 창 전체 크로스디졸브 0.25초 — 정본에는 아래 화면이 없으므로 잠깐 뒤 다시 나타나게 함(보기용)
      P.style.transition = RM ? 'none' : 'opacity ' + FADE + 's ' + IO;
      P.style.opacity = '0';
      setTimeout(function () { paint(0); P.style.opacity = '' }, RM ? 400 : 900);
    }
    media.style.touchAction = 'none';
    media.addEventListener('pointerdown', function (e) { y0 = e.clientY; dy = 0; v = 0; moved = false; lastY = e.clientY; lastT = performance.now(); try { media.setPointerCapture(e.pointerId) } catch (x) {} });
    media.addEventListener('pointermove', function (e) {
      if (y0 == null) return;
      var d = e.clientY - y0; if (Math.abs(d) > 20 || moved) moved = true; else return; // DragGesture(minimumDistance: 20)
      dy = Math.max(d, 0);
      var now = performance.now(); if (now > lastT) v = (e.clientY - lastY) / (now - lastT) * 1000; lastY = e.clientY; lastT = now;
      paint(dy);
    });
    media.addEventListener('pointerup', function () {
      if (y0 == null) return; y0 = null;
      if (!moved || dy <= 0) return;
      if (dy > DISMISS || dy + v * 0.2 > PREDICTED) close(); else back();
    });
    media.addEventListener('click', function (e) {
      if (moved) return;
      // 누르면 보기용 재생: 끌어내림(손 움직임 대신 0.3초) → 놓음
      var to = e.altKey ? 170 : 80;
      paint(to, { d: RM ? 0 : 0.3, e: IO });
      setTimeout(function () { if (e.altKey) close(); else back() }, RM ? 0 : 450);
    });
  }

  window.C8Viewer = { chrome: chrome, drag: drag, spring: spring };
})();

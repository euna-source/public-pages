/* 피드 카드 길게 누르기 — 0.35초 누르면 화면이 어두워지고 카드 사본이 위 «???» 라벨과 아래 빈 자리 사이로 떠오름. 누른 자리 쪽이 앞으로 기울고, 끌면 따라오며, 위로 40pt 넘게 밀면 «???»가 초록으로 켜짐. «???»는 제자리에서 계속 떨림
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Home/Sources/Discovery/Feed/LongPress/HomeFeedCardLongPressOverlayView.swift:20~71 (덮개 0.95 · 최대 배율 0.955 · 밀었을 때 0.923/0.955 · 라벨 간격 80 · 끌기 감쇠 0.5·최대 63 · 켜짐 40 · 세우기 0.2 · 기울기 8° · 돌기 6° · 원근 1/700 · 라벨 중심 안전영역+69 · 그림자 10/(8,8)/0.5 · 떠오름 0.28 스프링 0.82/0.4 · 닫힘 0.2 · 덮개 걷힘 0.16)
 *     :144 (덮개 색 bgBase) · :200~260 (라벨 자리 → 카드 배율·가운데) · :320~331 (떠오름) · :488~515 (끌기·자세: 이동 → X기울기 → Y기울기 → 돌기 → 배율) · :531~544 (세우기) · :617~640 (닫힘) · :660~669 (감쇠 뒤 원 안에 가둠) · :684~694 (원래 자리로 되돌리는 변환)
 *   Features/Home/Sources/Discovery/Feed/LongPress/HomeFeedCardLongPressActionLabelView.swift:18~35·83~89 («???» 높이 48 · 떨림 9점 0.5초 직선 반복 · 글자만 떪) · :94~102 (켜지면 textBrand, 아니면 textPrimary · displayXlg)
 *   Features/Home/Sources/Discovery/Feed/LongPress/HomeFeedCardLongPressController.swift:17·20·135~141 (누름 0.35초 · 허용 이동 12pt · 누른 자리 = 카드 안 -1~1)
 * 근사: UIKit 스프링(0.28초·감쇠 0.82·처음 속도 0.4)의 강성은 0.28초 안에 0.1%로 가라앉게 풂 · 닫힘 0.2초 곡선은 UIView 기본(easeInOut)
 *       · 앱은 카드 그림을 떠서 쓰지만 정본은 카드 요소를 복제해 씀(밖으로 걸친 GOAT·MUSE 뱃지는 사본에 없음)
 *       · 켜진 채 놓으면 앱은 카드를 0.2초에 세운 뒤 블록깨기로 넘어감 → 정본은 세운 뒤 닫힘(게임은 discovery-card-game 화면 몫)
 * 동작 줄이기: 앱은 이 덮개·떨림을 끄지 않음 → 그대로 둠
 * 쓰는 법: C8CardLongPress.attach(카드 요소, 무대 .c8-phone) → {demo()}
 */
(function () {
  if (window.C8CardLongPress) return;
  var M = { dim: 0.95, maxScale: 0.955, activeRatio: 0.923 / 0.955, gap: 80, damp: 0.5, maxOff: 63, hi: 40, upright: 0.2, tilt: 8, roll: 6, persp: 700,
    topInset: 69, botInset: 69, labelH: 48, present: 0.28, dismiss: 0.2, dimOut: 0.16, sDamp: 0.82, sVel: 0.4, press: 0.35, slop: 12, safeTop: 47, safeBot: 34 };
  var TREMBLE = [[-2, 1], [2, -1.5], [-1.5, -2], [2.5, 1], [-2, 2], [1, -2.5], [-2.5, -1], [2, 2], [-2, 1]];
  function uiSpring(d, z, v0) { var w = Math.log(1000) / (z * d), wd = w * Math.sqrt(1 - z * z), B = (v0 - z * w) / wd; return function (t) { if (t >= 1) return 1; var s = t * d; return 1 + Math.exp(-z * w * s) * (-Math.cos(wd * s) + B * Math.sin(wd * s)) } }
  function easeInOut(t) { var x1 = .42, x2 = .58, cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, u = t, i; for (i = 0; i < 8; i++) { var e = ((ax * u + bx) * u + cx) * u - t, d = (3 * ax * u + 2 * bx) * u + cx; if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break; u -= e / d } var cy = 0, by = 3, ay = -2; return ((ay * u + by) * u + cy) * u }
  var css = false;
  function addCss() { if (css) return; css = true; var st = document.createElement('style'); var k = TREMBLE.map(function (p, i) { return (i * 100 / (TREMBLE.length - 1)).toFixed(2) + '%{transform:translate(' + p[0] + 'px,' + p[1] + 'px)}' }).join('');
    st.textContent = '@keyframes c8lpTremble{' + k + '}.c8lp-label span{display:inline-block;animation:c8lpTremble .5s linear infinite}'; document.head.appendChild(st) }
  function attach(card, P, opt) {
    if (!card || card.__c8lp) return card && card.__c8lp; opt = opt || {}; addCss();
    var stack = card.closest('.c8-disc-stack') || card, ov = null;
    function open(anchor) {
      if (ov) return ov; P = P || card.closest('.c8-phone');
      var pr = P.getBoundingClientRect(), cr = card.getBoundingClientRect(), W = card.offsetWidth, H = card.offsetHeight, ph = P.clientHeight || 844, pw = P.clientWidth || 390;
      var topC = M.safeTop + M.topInset, botC = ph - M.safeBot - M.botInset, avail = (botC - M.labelH / 2) - (topC + M.labelH / 2) - M.gap * 2;
      var s = Math.max(0, Math.min(M.maxScale, avail / cr.height)), cy = ((topC + M.labelH / 2) + (botC - M.labelH / 2)) / 2, cx = pw / 2;
      var dim = document.createElement('div'); dim.style.cssText = 'position:absolute;left:0;top:' + P.scrollTop + 'px;width:100%;height:' + ph + 'px;background:var(--bgBase,#121212);opacity:0;z-index:60;pointer-events:none';
      var stage = document.createElement('div'); stage.style.cssText = 'position:absolute;left:0;top:' + P.scrollTop + 'px;width:100%;height:' + ph + 'px;z-index:61;pointer-events:none;perspective:' + M.persp + 'px;perspective-origin:50% 50%';
      var copy = card.cloneNode(true); [].forEach.call(copy.querySelectorAll('[data-go],[data-press],[style*="cursor"]'), function (n) { n.removeAttribute('data-go'); n.removeAttribute('data-press'); n.removeAttribute('data-press-alt'); n.style.cursor = '' }); copy.removeAttribute('data-go');
      [].forEach.call(copy.querySelectorAll('[data-c8cs-dim]'), function (n) { n.remove() });
      copy.style.inset = 'auto'; copy.style.position = 'absolute'; copy.style.left = (cx - W / 2) + 'px'; copy.style.top = (cy - H / 2) + 'px'; copy.style.width = W + 'px'; copy.style.height = H + 'px'; copy.style.margin = '0'; copy.style.visibility = 'visible'; copy.style.zIndex = '';
      copy.style.transformOrigin = '50% 50%'; copy.style.boxShadow = '8px 8px 10px rgba(27,34,56,.5)'; copy.style.willChange = 'transform';
      var lab = document.createElement('div'); lab.className = 'c8lp-label'; lab.style.cssText = 'position:absolute;left:0;right:0;top:' + (P.scrollTop + topC - M.labelH / 2) + 'px;height:' + M.labelH + 'px;text-align:center;font:var(--font-displayXlg,700 40px/48px Pretendard,sans-serif);letter-spacing:var(--tracking-displayXlg,-0.8px);color:var(--textPrimary,#F5F5F5);z-index:62;opacity:0;pointer-events:none';
      lab.innerHTML = '<span>???</span>';
      stage.appendChild(copy); P.appendChild(dim); P.appendChild(stage); P.appendChild(lab);
      var src = { x: (cr.left + cr.width / 2) - pr.left - cx, y: (cr.top + cr.height / 2) - (pr.top) - cy, k: cr.width / (W * s) };
      ov = { dim: dim, stage: stage, copy: copy, lab: lab, s: s, src: src, anchor: anchor || { x: 0, y: 0 }, off: { x: 0, y: 0 }, sel: false, raf: 0, gen: 0, u: 0 };
      return ov;
    }
    function pose(o, off, anchor, u) { // u: 0 = 원래 자리, 1 = 떠오른 자리
      var px = off.x / M.maxOff, py = off.y / M.maxOff, dist = Math.min(1, Math.hypot(px, py)), k = 1 - (1 - M.activeRatio) * dist;
      var tx = anchor.y * M.tilt * u, ty = -anchor.x * M.tilt * u, rl = anchor.x * M.roll * u, sc = (o.s * k) * u + (o.s * o.src.k) * (1 - u);
      o.copy.style.transform = 'translate(' + (off.x * u + o.src.x * (1 - u)) + 'px,' + (off.y * u + o.src.y * (1 - u)) + 'px) rotateX(' + tx + 'deg) rotateY(' + ty + 'deg) rotateZ(' + rl + 'deg) scale(' + sc + ')';
    }
    function run(o, d, ease, fn, done) { cancelAnimationFrame(o.raf); var my = ++o.gen, t0 = null; function f(now) { if (my !== o.gen) return; if (t0 == null) t0 = now; var k = Math.min((now - t0) / 1000 / d, 1); fn(ease(k)); if (k < 1) o.raf = requestAnimationFrame(f); else done && done() } o.raf = requestAnimationFrame(f) }
    function lift(anchor) {
      var o = open(anchor); pose(o, o.off, o.anchor, 0); var e = uiSpring(M.present, M.sDamp, M.sVel);
      run(o, M.present, e, function (k) { o.u = k; o.dim.style.opacity = M.dim * Math.min(Math.max(k, 0), 1); o.lab.style.opacity = Math.min(Math.max(k, 0), 1); pose(o, o.off, o.anchor, k) });
      return o;
    }
    function drag(tr, anchor) {
      var o = ov; if (!o) return; o.anchor = anchor; var d = { x: tr.x * M.damp, y: tr.y * M.damp }, L = Math.hypot(d.x, d.y); if (L > M.maxOff) { d.x *= M.maxOff / L; d.y *= M.maxOff / L } o.off = d;
      var on = tr.y <= -M.hi; if (on !== o.sel) { o.sel = on; o.lab.style.color = on ? 'var(--textBrand,#20EF35)' : 'var(--textPrimary,#F5F5F5)' }
      if (o.gen && o.u >= 1) pose(o, o.off, o.anchor, 1); else { o.u = 1; cancelAnimationFrame(o.raf); o.gen++; o.dim.style.opacity = M.dim; o.lab.style.opacity = 1; pose(o, o.off, o.anchor, 1) }
    }
    function close(done) {
      var o = ov; if (!o) return; ov = null; var off0 = o.off, a0 = o.anchor;
      function shut() {
        run(o, M.dismiss, easeInOut, function (k) { o.lab.style.opacity = 1 - k; pose(o, { x: off0.x * (1 - k), y: off0.y * (1 - k) }, { x: a0.x * (1 - k), y: a0.y * (1 - k) }, 1 - k) }, function () {
          run(o, M.dimOut, easeInOut, function (k) { o.dim.style.opacity = M.dim * (1 - k) }, function () { o.dim.remove(); o.stage.remove(); o.lab.remove(); done && done() })
        });
      }
      if (o.sel) { // 켜진 채 놓음: 0.2초에 정면으로 세움(앱은 여기서 블록깨기로 넘어감)
        run(o, M.upright, easeInOut, function (k) { o.lab.style.opacity = 1 - k; pose(o, off0, { x: a0.x * (1 - k), y: a0.y * (1 - k) }, 1); o.copy.style.boxShadow = '8px 8px 10px rgba(27,34,56,' + (0.5 * (1 - k)) + ')' }, function () { a0 = { x: 0, y: 0 }; o.copy.style.boxShadow = '8px 8px 10px rgba(27,34,56,.5)'; shut() });
      } else shut();
    }
    // 실제 누름
    var tm = 0, p0 = null, active = false, eatClick = false;
    function anchorAt(e) { var r = stack.getBoundingClientRect(); return { x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)) } }
    card.addEventListener('pointerdown', function (e) { if (e.button !== 0 || !e.isTrusted) return; p0 = { x: e.clientX, y: e.clientY, id: e.pointerId, e: e }; clearTimeout(tm);
      tm = setTimeout(function () { if (!p0 || stack.__c8dragging) return; active = true; eatClick = true; lift(anchorAt(p0.e)); try { card.setPointerCapture(p0.id) } catch (_) {} }, M.press * 1000) });
    window.addEventListener('pointermove', function (e) { if (!p0 || e.pointerId !== p0.id) return; var dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      if (!active) { if (Math.hypot(dx, dy) > M.slop || stack.__c8dragging) { clearTimeout(tm); p0 = null } return }
      e.preventDefault(); drag({ x: dx, y: dy }, anchorAt(e)) }, { passive: false });
    function up(e) { if (!p0 || e.pointerId !== p0.id) return; clearTimeout(tm); p0 = null; if (active) { active = false; close() } }
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    window.addEventListener('click', function (e) { if (!card.contains(e.target)) return; if (eatClick) { eatClick = false; e.preventDefault(); e.stopPropagation() } }, true);
    function demo() { // 시연(시간은 내가 얹은 값): 왼쪽 아래를 짚고 떠오름 → 0.6초 동안 위로 100pt 끌어 «???» 켜짐 → 0.5초 머묾 → 놓음
      if (ov) return; var a = { x: -0.6, y: 0.6 }, o = lift(a);
      setTimeout(function () { run(o, 0.6, easeInOut, function (k) { o.u = 1; drag({ x: 10 * k, y: -100 * k }, { x: a.x, y: a.y - 0.4 * k }) }, function () { setTimeout(function () { close() }, 500) }) }, M.present * 1000 + 100);
    }
    card.__c8lp = { demo: demo }; return card.__c8lp;
  }
  window.C8CardLongPress = { attach: attach };
})();

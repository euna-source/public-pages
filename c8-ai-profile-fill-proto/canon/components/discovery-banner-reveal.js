/* 카드 사이 배너 벌어짐 — 위아래가 벌어지고(먼저 살짝 눌림) → 그 사이에 원이 뜨고 → 원이 좌우로 늘어나 알약이 됨. 위아래가 0.8 열리면 좌우가 속도를 이어받음
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryBannerRevealMotion.swift:21~192 (스프링 두 개 · 1/240초 적분 · 한 프레임 최대 0.05초 · 이어받기 · 출력 식)
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryBannerRevealCoordinator.swift:54~59 (행 높이 = max(0, gap − 12)) · :112~124 (프레임마다 진행 · 다 열리면 끝)
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryBannerRowView.swift:116~118 (벌어지는 중 모서리 = 짧은 변 ÷ 2) · :139~163 (그림·글자는 다 열린 치수로 고정, 칸만 벌어짐) · :357~366 (그림 배율 = max(연출 배율, 폭 비, 높이 비, 1) · 글자 투명도)
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryInterstitialRevealPolicy.swift:16·29~38 (행 자리가 보이는 구간 바닥에서 120 올라오면 벌어짐 · 이미 위로 지나갔으면 움직임 없이 열림)
 *   Features/Home/Sources/Discovery/Feed/Table/Controller/HomeFeedTableViewController.swift:1544~1552 (배경 그림이 올 때까지 기다렸다 벌어짐)
 *   Features/Home/Sources/Discovery/Feed/Cards/DiscoveryCardSpacing.swift:15 (카드 사이 12)
 * 이징 곡선 없음 — 스프링 미분방정식(앱과 같은 식)을 프레임마다 돌림.
 * 동작 줄이기: 앱 코드가 이 벌어짐에는 동작 줄이기를 보지 않는다(HomeFeedTableViewController.swift 1932·1974줄의 판정은 GOAT 연출 몫) → 여기서도 그대로 재생.
 * 근사: 보이는 구간 바닥에서 빼는 탭바·안전영역 몫(adjustedContentInset.bottom)은 34로 둠(코드는 시스템이 정한 값을 읽음).
 * 쓰는 법: C8BannerReveal.play(행 .c8-disc-banner) · C8BannerReveal.watch(행, 스크롤 상자) — 행 아래 카드들은 data-c8-closed-top(닫혔을 때 top)을 달아 둠
 */
(function () {
  if (window.C8BannerReveal) return;
  var S = { omegaV: 13.5, omegaH: 9.2, bounce: 0.62, anticipation: 0.55, handoff: 0.8, impulse: 0.35, roomRamp: 0.35, pressMax: 6, pressCoefficient: 0.35, depth: 0.5, textStart: 0.15, textSpan: 0.5, settleX: 0.004, settleV: 0.05 };
  var GAP = 12, TRIGGER = 120, BOTTOM_INSET = 34, MAX_STEP = 0.05;
  function overshoot(z) { return z >= 1 ? 0 : Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)) }
  function zetaFrom(o) { if (!(o > 1e-4)) return 1; var l = Math.log(o); return -l / Math.sqrt(Math.PI * Math.PI + l * l) }
  function stepSpring(s, z, w, dt) { var a = -2 * z * w * s.dx - w * w * (s.x - s.t); s.dx += a * dt; s.x += s.dx * dt }
  function Motion(W, H) {
    this.W = W; this.H = H; this.travelV = H; this.circle = Math.min(W, H); this.travelH = W - this.circle;
    this.zV = 0.92 - 0.50 * S.bounce;
    var ratio = this.travelH > 0 ? this.travelV / this.travelH : 1;
    this.zH = zetaFrom(overshoot(this.zV) * ratio);
    // play(): 음수 = 먼저 살짝 눌린다(예비동작)
    this.v = { x: 0, dx: -3.2 * S.anticipation, t: 1 }; this.h = { x: 0, dx: 0, t: 0 }; this.handed = false;
  }
  Motion.prototype.step = function (dt) {
    var c = Math.min(MAX_STEP, Math.max(0, dt)), n = Math.max(1, Math.ceil(c * 240)), h = c / n;
    for (var i = 0; i < n; i++) {
      stepSpring(this.v, this.zV, S.omegaV, h); stepSpring(this.h, this.zH, S.omegaH, h);
      if (!this.handed && this.v.x >= S.handoff) {
        this.handed = true; this.h.t = 1;
        if (this.travelH > Number.EPSILON) this.h.dx += S.impulse * this.v.dx * (this.travelV / this.travelH);
      }
    }
    return this.output();
  };
  Motion.prototype.output = function () {
    var vx = Math.max(0, this.v.x), hx = Math.min(1, Math.max(0, this.h.x)), bh = vx * this.H, gd = Math.min(bh, this.circle);
    var room = GAP * Math.min(1, vx / S.roomRamp), press = Math.min(S.pressMax, Math.max(0, -this.v.x) * this.H * S.pressCoefficient);
    return { gap: GAP + room + bh - press, w: gd + Math.max(0, this.h.x) * this.travelH, h: bh, bg: 1 + 0.13 * S.depth * (1 - hx), text: Math.min(1, Math.max(0, (this.h.x - S.textStart) / S.textSpan)) };
  };
  Motion.prototype.settled = function () {
    return Math.abs(this.v.x - this.v.t) < S.settleX && Math.abs(this.h.x - this.h.t) < S.settleX && Math.abs(this.v.dx) < S.settleV && Math.abs(this.h.dx) < S.settleV;
  };
  function parts(row) {
    var q = function (s) { return row.querySelector(s) };
    var W = +row.getAttribute('data-plate-w'), H = +row.getAttribute('data-plate-h');
    var box = row.parentNode, fol = [].slice.call(box.querySelectorAll('[data-c8-closed-top]'));
    return { plate: q('.c8-disc-banner__plate'), bg: q('.c8-disc-banner__bg'), text: q('.c8-disc-banner__content'), W: W, H: H, followers: fol };
  }
  function apply(row, p, o) {
    var rowH = o ? Math.max(0, o.gap - GAP) : GAP + p.H;
    row.style.height = rowH + 'px';
    p.followers.forEach(function (f) { f.style.top = (+f.getAttribute('data-c8-closed-top') + rowH) + 'px' });
    var w = o ? o.w : p.W, h = o ? o.h : p.H;
    p.plate.style.width = w + 'px'; p.plate.style.height = h + 'px';
    p.plate.style.borderRadius = (Math.min(w, h) / 2) + 'px'; // 벌어지는 중 = 알약. 다 열린 뒤의 서버 반경 273(원본 1086 폭 기준)도 배율을 거치면 알약 한계와 같음
    var s = o ? Math.max(o.bg, p.W > 0 ? w / p.W : 1, p.H > 0 ? h / p.H : 1, 1) : 1;
    p.bg.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
    p.text.style.opacity = o ? o.text : 1;
  }
  function whenBackgroundReady(row, fn) {
    var url = row.getAttribute('data-bg');
    if (!url) return fn();
    var im = new Image(), done = false; function go() { if (!done) { done = true; fn() } }
    im.onload = go; im.onerror = go; im.src = url; if (im.complete) go();
  }
  function play(row) {
    var p = parts(row); if (!p.plate) return;
    if (row.__brRaf) cancelAnimationFrame(row.__brRaf);
    var m = new Motion(p.W, p.H), last = null;
    apply(row, p, m.output());
    function frame(now) {
      var dt = last == null ? 1 / 60 : (now - last) / 1000; last = now;
      var o = m.step(dt); apply(row, p, o);
      if (m.settled()) { apply(row, p, null); row.__brRaf = 0; if (row.__onSettled) row.__onSettled(); return }
      row.__brRaf = requestAnimationFrame(frame);
    }
    row.__brRaf = requestAnimationFrame(frame);
  }
  function close(row) { var p = parts(row); if (row.__brRaf) cancelAnimationFrame(row.__brRaf); row.__brRaf = 0; apply(row, p, { gap: GAP, w: 0, h: 0, bg: 1, text: 0 }) }
  // 피드에서처럼: 닫힌 채로 두었다가 행 자리가 보이는 구간 바닥에서 120 올라오면 벌어짐(그림이 오면). 이미 위로 지나갔으면 움직임 없이 열림.
  function watch(row, scroller) {
    close(row);
    var opened = false;
    function check() {
      if (opened) return;
      var top = parseFloat(row.style.top) || row.offsetTop, vTop = scroller.scrollTop, vBot = vTop + scroller.clientHeight - BOTTOM_INSET;
      if (top < vTop) { opened = true; apply(row, parts(row), null); return }
      if (top <= vBot - TRIGGER) { opened = true; whenBackgroundReady(row, function () { play(row) }) }
    }
    scroller.addEventListener('scroll', check, { passive: true });
    check();
  }
  window.C8BannerReveal = { play: play, watch: watch, close: close, spec: S };
})();

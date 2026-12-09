/* GOAT 뱃지 착지 — 뱃지가 앞에서 날아와 카드에 붙고, 카드가 Y축으로 얕게 흔들리며 뒤로 밀렸다 돌아옴
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Home/Sources/Discovery/Feed/Cards/Portfolio/DiscoveryCardBadgeLandingMotion.swift:12~180 (스프링 3개 · 보정 배율)
 *   Features/Home/Sources/Discovery/Feed/Cards/Portfolio/HomeFeedDiscoveryPortfolioCardSurfaceView.swift:74·478~571 (적용 · 원근 1500/400 · 한 프레임 최대 0.05초)
 *   Features/Home/Sources/Discovery/Feed/Table/Controller/HomeFeedTableViewController.swift:114·1958~2013 (착지 뒤 꽃가루 → 0.62초 뒤 이모지 쏟아짐)
 * 이징 곡선 없음 — 스프링 미분방정식을 1/240초로 적분(앱과 같음).
 * 근사: 뱃지 바닥 그림자(shadowScale·shadowOpacity)는 drop-shadow로 대신함.
 * 쓰는 법: C8Goat.land(카드 요소, 뱃지 img, {onLanded}) · C8Goat.celebrate(무대 .c8-phone, 카드, 뱃지, 이모지 목록)
 */
(function () {
  if (window.C8Goat) return;
  var P = { hit: 1.0, amp: 5.0, ring: 0.45, speed: 1.0, far: 2.0, push: 36.0 }, REF_W = 400, MAX_STEP = 0.05;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  function spring(pos, vel, target) { return { p: pos, v: vel, t: target } }
  function step(s, zeta, omega, dt) { var a = -2 * zeta * omega * s.v - omega * omega * (s.p - s.t); s.v += a * dt; s.p += s.v * dt }
  function Motion() {
    this.pin = spring(0, -1.3, 1); this.shake = spring(0, 0, 0); this.depth = spring(0, 0, 0);
    this.landed = false; this.peak = 0;
  }
  Motion.prototype.advance = function (dt) {
    var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (var i = 0; i < n; i++) {
      step(this.pin, 0.62, 26.0 * P.speed, h);
      this.peak = Math.max(this.peak, this.pin.v);
      if (!this.landed && this.pin.p >= 0.985) { this.landed = true; var imp = 0.70 * this.peak * P.hit; this.shake.v += imp; this.depth.v += imp }
      step(this.shake, 0.34 - 0.20 * P.ring, 11.0 * P.speed, h);
      step(this.depth, 0.72, 15.0 * P.speed, h);
    }
  };
  Motion.prototype.settled = function () {
    return this.landed && Math.abs(this.pin.p - 1) < 0.004 && Math.abs(this.pin.v) < 0.05 && Math.abs(this.shake.p) < 0.0015 && Math.abs(this.shake.v) < 0.02 && Math.abs(this.depth.p) < 0.0015 && Math.abs(this.depth.v) < 0.02;
  };
  /* 보정 배율 — 앱처럼 한 번 끝까지 돌려 최고점의 역수를 건다(«흔들리는 폭 5°»가 실제 최대 5°가 되게) */
  var G = (function () {
    var m = new Motion(), dt = 1 / 240, el = 0, land = null, sp = 0, dp = 0;
    while (el < 8) { m.advance(dt); el += dt; if (land == null && m.landed) land = el; if (land != null) { sp = Math.max(sp, Math.abs(m.shake.p)); dp = Math.max(dp, Math.abs(m.depth.p)) } if (m.settled()) break }
    return { gain: sp > 1e-4 ? 1 / sp : 1, pgain: dp > 1e-4 ? 1 / dp : 1, land: land || 0, calm: el };
  })();

  function land(card, badge, opt) {
    opt = opt || {};
    var base = badge.dataset.baseTransform || (badge.dataset.baseTransform = badge.style.transform || 'translate(-50%,-50%)');
    function done() { badge.style.transform = base; badge.style.filter = ''; badge.style.opacity = ''; card.style.transform = ''; card.style.transformStyle = ''; if (opt.onLanded) opt.onLanded() }
    if (RM) return done();
    var m = new Motion(), last = null, called = false, W = card.clientWidth || 360;
    (function frame(now) {
      now /= 1000; var dt = last == null ? 0 : Math.min(MAX_STEP, now - last); last = now;
      if (dt > 0) m.advance(dt);
      var away = Math.max(0, 1 - m.pin.p), squash = Math.min(0.07, Math.max(0, -m.pin.v) * 0.012);
      var sc = 1 + (P.far - 1) * away - squash, blur = 2.6 * away * W / REF_W, op = Math.min(1, m.pin.p * 3.2 + 0.15);
      var oy = -10 * away * W / REF_W, rot = -9 * away, shO = 0.38 * away, shS = 1 + 1.15 * away;
      badge.style.transform = base + ' translateY(' + oy + 'px) rotate(' + rot + 'deg) scale(' + sc + ')';
      badge.style.filter = 'blur(' + blur + 'px) drop-shadow(0 ' + (6 * shS) + 'px ' + (8 * shS) + 'px rgba(0,0,0,' + shO + '))';
      badge.style.opacity = op;
      var ang = m.shake.p * P.amp * G.gain, dep = -P.push * G.pgain * m.depth.p * W / REF_W, sx = m.shake.p * 7 * W / REF_W;
      card.style.transform = 'perspective(' + (W * 1500 / REF_W) + 'px) translateX(' + sx + 'px) translateZ(' + dep + 'px) rotateY(' + ang + 'deg)';
      if (m.landed && !called && opt.onImpact) { called = true; opt.onImpact() }
      if (m.settled()) return done();
      requestAnimationFrame(frame);
    })(performance.now());
  }

  window.C8Goat = {
    gains: G,
    land: land,
    /* GOAT 달성 — 뱃지 착지 → 착지 순간 뱃지 자리에서 꽃가루 → 0.62초 뒤 이모지가 화면 위에서 쏟아짐(C8Respect 필요) */
    celebrate: function (stage, card, badge, list) {
      land(card, badge, {
        onImpact: function () {
          if (!window.C8Respect) return;
          var s = stage.getBoundingClientRect(), b = badge.getBoundingClientRect(), k = stage.clientWidth / (s.width || 1);
          C8Respect.goat(stage, list || [], (b.left + b.width / 2 - s.left) * k, (b.top + b.height / 2 - s.top) * k);
        }
      });
    }
  };
})();

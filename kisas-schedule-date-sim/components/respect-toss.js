/* 좋아요 연출 — 고른 이모지 날아오름(s69 크리스 161252 «말풍선대신 토스 이모지» · GOAT·꽃가루 없앰)
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Home/Sources/Discovery/Feed/Respect/Toss/RespectPhraseTossPhysics.swift  (궤적·배치)
 *   Features/Home/Sources/Discovery/Feed/Respect/Toss/RespectConfettiPhysics.swift    (꽃가루 56조각)
 *   Features/Home/Sources/Discovery/Feed/Respect/Toss/RespectPhraseTossStageView.swift (재생 순서·걷기)
 *   Features/Home/Sources/Discovery/Feed/Respect/Toss/RespectPhrasePillView.swift     (알약 모양)
 *   Features/Home/Sources/Discovery/Feed/Table/Controller/HomeFeedTableViewController.swift:111·114 (덮개 0.2초 · GOAT 쏟기 전 0.62초)
 * 이징 곡선 없음 — 전부 중력 포물선(앱과 같음). 기준 화면 402×835 → 무대 크기 비율로 환산.
 * 쓰는 법: C8Respect.throwUp(무대, [{text,color}]) · C8Respect.burst(무대, x, y) · C8Respect.goat(무대, 목록, x, y)
 */
(function () {
  if (window.C8Respect) return;
  var REF_W = 402, REF_H = 835, G = 2200, EDGE = 6, POUR_COUNT = 56, CONFETTI = 56;
  var CONFETTI_COLORS = ['var(--subBlue,#5B74DA)', 'var(--subPink,#C969A9)', 'var(--subCoral,#E45F4E)', 'var(--subGreen,#248F63)', 'var(--subYellow,#BFC536)'];
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}

  function metrics(stage) {
    var w = stage.clientWidth, h = stage.clientHeight, hs = w / REF_W, vs = h / REF_H;
    return { w: w, h: h, hs: hs, vs: vs, g: G * vs, throwStartY: h + 45 * vs, apexY: 160 * vs, ceilY: 62 * vs, burstY: h / 2 };
  }
  function rnd(a, b) { return a + Math.random() * (b - a) }
  function signed(b) { return rnd(-b, b) }
  function clampX(cx, pw, w) { var lo = pw / 2 + EDGE, hi = w - pw / 2 - EDGE; return lo > hi ? w / 2 : Math.min(hi, Math.max(lo, cx)) }
  function pillScale(n) { return Math.max(0.84, 1 - Math.max(0, n - 2) * 0.027) }
  function shuffled(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); for (var j = n - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[k]; a[k] = t } return a }
  function slotX(slot, n, pw, m) { var r = (slot + 0.5) / Math.max(1, n); return clampX(m.w * (0.07 + 0.86 * r) + signed(20) * m.hs, pw, m.w) }

  function layer(stage) {
    var L = stage.querySelector(':scope > .c8-toss');
    if (!L) {
      L = document.createElement('div'); L.className = 'c8-toss';
      L.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:60;overflow:visible';
      stage.appendChild(L);
    }
    return L;
  }
  function makePill(L, p, scale, maxW) {
    var el = document.createElement('div');
    if (p.emoji) {   // s69 이모지 — 알약 바탕 없이 토스페이스 글자만(크기 = 알약 높이 62의 1.5배)
      el.textContent = p.emoji;
      el.style.cssText = 'position:absolute;left:0;top:0;font:' + (92 * scale) + 'px/1 TossFace;filter:drop-shadow(0 ' + (6 * scale) + 'px ' + (10 * scale) + 'px rgba(27,34,56,.25));opacity:0;will-change:transform';
      L.appendChild(el);
      return el;
    }
    var h = 62 * scale, pad = 20 * scale;
    el.textContent = p.text;
    el.style.cssText = 'position:absolute;left:0;top:0;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:clip;color:#fff;' +
      'font:700 ' + (28 * scale) + 'px/' + h + 'px Pretendard,-apple-system,sans-serif;letter-spacing:' + (-0.56 * scale) + 'px;' +
      'height:' + h + 'px;padding:0 ' + pad + 'px;border-radius:' + (h / 2) + 'px;background:' + p.color + ';' +
      'border:1px solid rgba(255,255,255,.2);box-shadow:' + (3 * scale) + 'px ' + (3 * scale) + 'px ' + (3 * scale) + 'px rgba(27,34,56,.5);' +
      'max-width:' + maxW + 'px;opacity:0;will-change:transform';
    L.appendChild(el);
    return el;
  }

  var runs = new WeakMap();
  function state(stage) { var s = runs.get(stage); if (!s) { s = { pills: [], conf: [], raf: 0, pEpoch: null, cEpoch: null, burstOnRise: false, burst: false }; runs.set(stage, s) } return s }

  function clearPills(s) { s.pills.forEach(function (p) { p.el.remove() }); s.pills = []; s.pEpoch = null }
  function clearConf(s) { s.conf.forEach(function (c) { c.el.remove() }); s.conf = []; s.cEpoch = null }

  function loop(stage) {
    var s = state(stage); if (s.raf) return;
    function step(now) {
      now /= 1000; var m = metrics(stage), alive = false, calive = false;
      if (s.pills.length) {
        if (s.pEpoch == null) s.pEpoch = now; var el = now - s.pEpoch;
        s.pills.forEach(function (p) {
          var t = el - p.b.delay; if (t < 0) { p.el.style.opacity = 0; alive = true; return }
          p.el.style.opacity = 1;
          var cy = p.b.startY - (p.b.v0 * t - 0.5 * m.g * p.b.weight * t * t);
          var cx = clampX(p.b.cx + p.b.vx * t, p.w, m.w), rot = p.b.rot0 + p.b.vrot * t;
          p.el.style.transform = 'translate(' + (cx - p.w / 2) + 'px,' + (cy - p.h / 2) + 'px) rotate(' + rot + 'deg)';
          if (cy < m.h + 160 * m.vs) alive = true;
          if (s.burstOnRise && !s.burst && p.b.v0 > 0 && t <= p.b.v0 / m.g && cy <= m.burstY) { s.burst = true; burst(stage, m.w / 2, m.burstY) }
        });
        if (!alive && !s.tear) { s.tear = setTimeout(function () { clearPills(s); s.tear = 0 }, 700) }
      }
      if (s.conf.length) {
        if (s.cEpoch == null) s.cEpoch = now; var ce = now - s.cEpoch;
        s.conf.forEach(function (c) {
          var t = ce - c.b.delay; if (t < 0) { c.el.style.opacity = 0; calive = true; return }
          c.el.style.opacity = 1;
          var x = c.b.ox + c.b.vx * t, y = c.b.oy - (c.b.v0 * t - 0.5 * m.g * t * t);
          c.el.style.transform = 'translate(' + (x - c.b.w / 2) + 'px,' + (y - c.b.h / 2) + 'px) rotate(' + (c.b.rot0 + c.b.vrot * t) + 'deg)';
          if (y < m.h + 80 * m.vs) calive = true;
        });
        if (!calive) clearConf(s);
      }
      if (s.pills.length || s.conf.length) s.raf = requestAnimationFrame(step); else s.raf = 0;
    }
    s.raf = requestAnimationFrame(step);
  }

  function start(stage, list, plan, burstOnRise) {
    var s = state(stage), m = metrics(stage), L = layer(stage);
    if (s.tear) { clearTimeout(s.tear); s.tear = 0 }
    clearPills(s);
    var scale = pillScale(list.length), els = list.map(function (p) { return makePill(L, p, scale, m.w - EDGE * 2) });
    var widths = els.map(function (e) { return e.offsetWidth }), bodies = plan(widths, m);
    s.pills = els.map(function (e, i) { return { el: e, w: widths[i], h: e.offsetHeight, b: bodies[i] } });
    s.burstOnRise = burstOnRise; s.burst = !burstOnRise;
    loop(stage);
  }

  function throwPlan(widths, m) {
    var n = widths.length;
    return widths.map(function (pw, i) {
      var spread = (30 + n * 16) * m.vs, half = Math.max(1, (n - 1) / 2);
      var apex = Math.max(m.ceilY, m.apexY + (i - (n - 1) / 2) / half * spread + signed(14) * m.vs);
      var rise = Math.max(0, m.throwStartY - apex);
      return { delay: i * 0.045, startY: m.throwStartY, v0: Math.sqrt(2 * m.g * rise), weight: 1, cx: slotX(i, n, pw, m), vx: signed(92) * m.hs, rot0: signed(13), vrot: signed(140) };
    });
  }
  function pourPlan(widths, m) {
    var n = widths.length, order = shuffled(n), delays = [], slots = shuffled(n);
    for (var i = 0; i < n; i++) delays[order[i]] = n > 1 ? Math.pow(i / (n - 1), 2.1) * 1.5 : 0;
    var lo = Math.min.apply(null, widths), hi = Math.max.apply(null, widths), span = hi - lo;
    return widths.map(function (pw, i) {
      return { delay: delays[i], startY: (-54 - rnd(0, 150)) * m.vs, v0: 0, weight: 0.55 + 0.90 * (span > 0.5 ? (pw - lo) / span : 0.5), cx: slotX(slots[i], n, pw, m), vx: signed(92) * m.hs, rot0: signed(13), vrot: signed(140) };
    });
  }

  function burst(stage, x, y) {
    if (RM) return;
    var s = state(stage), m = metrics(stage), L = layer(stage);
    clearConf(s);
    for (var i = 0; i < CONFETTI; i++) {
      var a = rnd(0, 2 * Math.PI), sp = (190 + rnd(0, 430)) * m.vs, w = (5 + rnd(0, 7)) * m.vs, h = w * (0.5 + rnd(0, 1));
      var el = document.createElement('div');
      el.style.cssText = 'position:absolute;left:0;top:0;width:' + w + 'px;height:' + h + 'px;border-radius:2px;opacity:0;background:' + CONFETTI_COLORS[i % CONFETTI_COLORS.length] + ';will-change:transform';
      L.appendChild(el);
      s.conf.push({ el: el, b: { delay: rnd(0, 0.04), w: w, h: h, ox: x + Math.cos(a) * 10 * m.hs, oy: y + Math.sin(a) * 10 * m.vs, vx: Math.cos(a) * sp, v0: -Math.sin(a) * sp + (240 + rnd(0, 260)) * m.vs, rot0: rnd(0, 360), vrot: rnd(-640, 640) } });
    }
    s.cEpoch = null; loop(stage);
  }

  window.C8Respect = {
    /* 고른 이모지를 화면 아래에서 던져 올림 · 올라가며 화면 가운데를 지나면 꽃가루 */
    throwUp: function (stage, list) { if (RM || !list.length) return; start(stage, list, throwPlan, false) },   // s69 꽃가루 없음
    burst: burst
    /* s69 GOAT 없앰(크리스 161252) — goat()는 지움 */
  };
})();

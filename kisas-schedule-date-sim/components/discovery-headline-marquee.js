/* 카드 사이 큰 문구 흐름 — 90pt 문구 두 벌을 96pt 띄워 이어 붙이고 초당 90pt로 왼쪽으로 끝없이 흐름. 처음 보일 때는 문장 맨 앞이 행 폭 60% 자리에서 흘러 들어오고, 첫 바퀴 동안 앞 벌은 숨김
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryHeadlineMetrics.swift:17~38 (displayXxlg · 인셋 20 · 틈 96 · 90pt/s · 줄여도 3줄 · 위아래 46 · 양끝 흐림 40 · 첫 자리 0.6) · :69~87 (흐를지 · 첫 진행도 · 한 바퀴 시간)
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryHeadlineMarqueeView.swift:31~35 (진행도) · :167~197 (두 벌 배치 · 양끝 흐림 마스크) · :201~270 (linear 무한 반복 · 첫 바퀴 앞 벌 숨김) · :284~297 (화면에 걸칠 때만 흐름, 멈춘 자리에서 이음)
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryHeadlineCell.swift:16~26·74~ (행 높이 = 108 + 46×2 + 12 · 조금이라도 보이면 흐름)
 *   DesignSystem/Sources/Tokens/Typography.swift:87 (displayXxlg = Pretendard Bold 90 · 줄높이 120% = 108 · 자간 −2% = −1.8)
 * 곡선 = linear(코드 CAMediaTimingFunction .linear).
 * 동작 줄이기: 앱처럼 흐르지 않고 문구를 인셋 안에서 최대 3줄로 접어 다 보여 줌(행 높이도 줄 수만큼).
 * 쓰는 법: C8HeadlineMarquee.mount(행 .c8-disc-headline, 스크롤 상자) · C8HeadlineMarquee.replay(행)
 */
(function () {
  if (window.C8HeadlineMarquee) return;
  var M = { inset: 20, gap: 96, pps: 90, rmLines: 3, vpad: 46, fade: 40, leadIn: 0.6, line: 108, cellPad: 12 };
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  function phase(t, L) { if (!(L > 0) || !isFinite(t)) return 0; var w = (t / L) % 1; return w < 0 ? w + 1 : w }
  function setup(row) {
    var q = function (s) { return row.querySelector(s) };
    var st = { row: row, track: q('.c8-disc-headline__track'), lead: q('.c8-disc-headline__lead'), trail: q('.c8-disc-headline__trail'), rest: q('.c8-disc-headline__rest') };
    st.textWidth = st.lead.getBoundingClientRect().width;
    st.width = row.clientWidth;
    st.travel = st.textWidth + M.gap;
    st.loop = st.travel / M.pps;
    st.scrolls = !RM && st.textWidth > Math.max(0, st.width - M.inset * 2);
    return st;
  }
  function layoutResting(st) {
    st.track.style.display = 'none'; st.rest.style.display = 'block';
    st.row.style.webkitMaskImage = st.row.style.maskImage = 'none';
    var lines = Math.min(M.rmLines, Math.max(1, Math.ceil(st.rest.scrollHeight / M.line - 0.01)));
    st.rest.style.height = (lines * M.line) + 'px';
    var rowH = lines * M.line + M.vpad * 2 + M.cellPad;
    st.row.style.height = rowH + 'px';
    [].slice.call(st.row.parentNode.querySelectorAll('[data-c8-closed-top]')).forEach(function (f) { f.style.top = (+f.getAttribute('data-c8-closed-top') + rowH) + 'px' });
  }
  function start(st, firstAppearance, initialPhase) {
    var L = st.loop;
    var p0 = initialPhase != null ? initialPhase : (function () { var lead = Math.min(Math.max(0, st.width * M.leadIn), st.travel); return 1 - lead / st.travel })();
    st.t = p0 * L; st.hideUntil = firstAppearance ? L : -1; st.last = null;
    st.lead.style.opacity = firstAppearance ? 0 : 1;
    render(st);
  }
  function render(st) {
    var x = -st.travel * phase(st.t, st.loop);
    st.track.style.transform = 'translateX(' + x + 'px)';
    st.lead.style.opacity = st.t < st.hideUntil ? 0 : 1;
  }
  function loop(st) {
    function frame(now) {
      if (st.running) { if (st.last != null) st.t += (now - st.last) / 1000; st.last = now; render(st) } else st.last = null;
      st.raf = requestAnimationFrame(frame);
    }
    st.raf = requestAnimationFrame(frame);
  }
  function mount(row, scroller) {
    var st = setup(row); row.__hm = st;
    if (!st.scrolls) { layoutResting(st); return st }
    st.track.style.display = 'block'; st.rest.style.display = 'none';
    st.track.style.width = (st.textWidth * 2 + M.gap) + 'px';
    st.trail.style.left = (st.textWidth + M.gap) + 'px';
    var r = M.fade / st.width * 100;
    row.style.webkitMaskImage = row.style.maskImage = 'linear-gradient(90deg,transparent 0,#000 ' + r + '%,#000 ' + (100 - r) + '%,transparent 100%)';
    start(st, true, null);
    // 화면에 조금이라도 걸쳐 있으면 흐름 · 완전히 나가면 멈추고 그 자리를 기억해 다시 보일 때 이음
    st.running = true;
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { st.running = e.isIntersecting }) }, { root: scroller || null, threshold: 0 }).observe(row);
    }
    loop(st);
    return st;
  }
  function replay(row) { var st = row.__hm; if (!st || !st.scrolls) return; start(st, true, null) }
  window.C8HeadlineMarquee = { mount: mount, replay: replay, metrics: M, phase: phase };
})();

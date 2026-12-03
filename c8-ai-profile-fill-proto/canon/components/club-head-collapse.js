/* Club 홈 머리 접힘 — 목록을 위로 밀면 «Club» 제목 줄(높이 58)이 사라지고, 아래로 밀거나 맨 위에 닿으면 다시 나타남
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Club/Sources/Home/ClubHomeView.swift:59~63   collapseAmount = LayoutMetrics.headerHeight(58) · animation = .easeOut(duration: 0.22)
 *   Features/Club/Sources/Home/ClubHomeView.swift:187~223 접힐 때 바 높이는 애니메이션 없이 0 · 펼칠 때는 같은 곡선 · 제목·아이콘은 불투명도로 함께 사라짐
 *   UIComponents/Sources/Utility/CollapsingHeader.swift:33·36·52~54·75~87  최상단 판정 0.5pt · 접는 거리 max(64, 58+2) = 64pt · 한 화면 이상 스크롤 여유가 있어야 접힘
 * 앱은 탭바가 접히는 순간을 따라 접는다(탭바 상태를 못 읽을 때만 숫자 판정). 정본은 숫자 판정(64pt · 한 화면 여유)으로 근사.
 * 쓰는 법: 화면 끝에 <script src="../components/club-head-collapse.js"></script> — .cb-head · .cb-scroll 이 있는 Club 홈 화면.
 * 누르기: «Club» 제목을 누르면 접힘 ↔ 펼침을 한 번씩 보여 줌(스크롤 대신).
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8clubhead) return; P.__c8clubhead = 1;
  var head = P.querySelector('.cb-head'), bar = head && head.querySelector('.c8-nav'), sc = P.querySelector('.cb-scroll');
  var title = bar && bar.querySelector('.c8-header__title');
  if (!head || !bar || !sc || !title) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var H = 58, HIDE = Math.max(64, H + 2), SHOW = 0.5, D = 0.22, EASE_OUT = 'cubic-bezier(0,0,.58,1)';
  var top0 = parseFloat(getComputedStyle(sc).top) || 105;
  var collapsed = false, last = sc.scrollTop;

  function tr(on) { return on && !RM ? 'opacity ' + D + 's ' + EASE_OUT : 'none' }
  function set(v) {
    if (v === collapsed) return; collapsed = v;
    bar.style.transition = tr(true);
    bar.style.opacity = v ? '0' : '1';
    if (v) {
      // 접힘: 바 높이는 애니메이션 없이 줄인다(앱 isHeaderShrunk) — 목록이 그만큼 올라오되 글은 제자리
      var y = sc.scrollTop;
      sc.style.transition = 'none'; sc.style.top = (top0 - H) + 'px'; sc.scrollTop = Math.max(0, y - H);
    } else {
      // 펼침: 같은 곡선(easeOut 0.22)으로 바 높이가 돌아온다
      sc.style.transition = RM ? 'none' : 'top ' + D + 's ' + EASE_OUT; sc.style.top = top0 + 'px';
    }
    last = sc.scrollTop;
  }
  function scrollable() { return Math.max(0, sc.scrollHeight - sc.clientHeight) }
  sc.addEventListener('scroll', function () {
    var y = sc.scrollTop, dy = y - last; last = y;
    if (y <= SHOW || scrollable() <= SHOW) { set(false); return }          // 쉬는 자리(최상단·여유 없음)면 펼침
    if (dy > 0 && !collapsed && y >= HIDE && scrollable() >= sc.clientHeight) set(true);   // 위로 미는 중 · 64pt 지남 · 한 화면 여유
    else if (dy < -1 && collapsed) set(false);                               // 아래로 밀면 곧바로 펼침
  }, { passive: true });

  title.style.cursor = 'pointer';
  title.setAttribute('data-press', 'Club 제목 → 머리 접힘·펼침(스크롤하면 접힘)');
  title.addEventListener('click', function (e) {
    if (e.target.closest('[data-go],[data-go-screen]') && e.target !== title) return;
    if (collapsed) { set(false); return }
    set(true);
    setTimeout(function () { set(false) }, 900);
  });
})();

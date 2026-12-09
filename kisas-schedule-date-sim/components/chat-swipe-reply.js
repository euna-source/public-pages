/* 채팅 말풍선 밀어 답장 — 말풍선 줄을 왼쪽으로 밀면 손을 따라가고, 오른쪽에 답장 화살표가 드러남 · 놓으면 제자리로
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Chatty/Sources/Chat/Components/ChatSwipeReply.swift
 *     :25 답장 문턱 48pt(넘긴 채 놓으면 답장 시작 · 넘는 순간 가벼운 진동) · :27 최대 72pt
 *     :79 거리 = 왼쪽으로 민 만큼(0~72) · :109 왼쪽 가로 움직임이 세로의 1.5배를 넘을 때만 시작
 *     :172~173 줄 전체를 -거리만큼 옮김 · 0으로 돌아올 때 spring(duration 0.25)
 *     :174~184 오른쪽 끝 16 안쪽에 42 원(bgRaised) · arrow.turn.down.right 18 semibold(textSecondary) · 불투명도 = min(거리/48, 1)
 *   Features/Chatty/Sources/Chat/ChatRoomView.swift:1514 답장할 수 있는 말에만(canStartReply) · :239~242 문턱 넘겨 놓으면 startReply
 * 정본: 줄을 끌어 보거나, 말풍선을 ⌥(Option) 누른 채 누르면 72까지 밀었다 놓는 모습을 한 번 보여 줌(끄는 속도는 근사 0.25초).
 * 동작 줄이기면 손 따라가기만 하고 되돌아갈 때 애니메이션 없음.
 * 쓰는 법: 화면 끝에 <script src="../components/chat-swipe-reply.js"></script> — .c8-bubble-row 가 있는 대화 화면.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8swipereply) return; P.__c8swipereply = 1;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var TRIGGER = 48, MAX = 72, W = 2 * Math.PI / 0.25;   // spring(duration 0.25 · bounce 0) = 감쇠 1
  var ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4v7a4 4 0 0 0 4 4h10"/><path d="M15 11l4 4-4 4"/></svg>';

  function rows() {
    return [].slice.call(P.querySelectorAll('.c8-bubble-row')).filter(function (r) {
      return r.querySelector('.c8-bubble:not(.is-deleted)');
    });
  }
  function ensureIcon(row) {
    var ic = row.querySelector(':scope > .c8-swipe-reply-icon');
    if (!ic) {
      if (getComputedStyle(row).position === 'static') row.style.position = 'relative';
      ic = document.createElement('i');
      ic.className = 'c8-swipe-reply-icon';
      ic.innerHTML = ICON;
      ic.style.cssText = 'position:absolute;right:16px;top:50%;width:42px;height:42px;margin-top:-21px;border-radius:50%;' +
        'display:flex;align-items:center;justify-content:center;background:var(--bgRaised,#2c2c2e);color:var(--textSecondary,#9a9a9f);' +
        'opacity:0;pointer-events:none;z-index:3';
      row.appendChild(ic);
    }
    return ic;
  }
  function setOff(row, off) {
    var ic = ensureIcon(row);
    row.style.transform = off ? 'translateX(' + (-off) + 'px)' : '';
    ic.style.transform = off ? 'translateX(' + off + 'px)' : '';   // 화살표는 줄을 따라가지 않고 오른쪽에 머묾(앱 overlay)
    ic.style.opacity = Math.min(off / TRIGGER, 1);
    row.__off = off;
  }
  function release(row) {
    var from = row.__off || 0;
    if (row.__raf) cancelAnimationFrame(row.__raf);
    if (RM || !from) { setOff(row, 0); return }
    var t0 = null;
    function step(now) {
      if (t0 == null) t0 = now; var t = (now - t0) / 1000, x = from * (1 + W * t) * Math.exp(-W * t);
      if (x < 0.2) { setOff(row, 0); row.__raf = 0; return }
      setOff(row, x); row.__raf = requestAnimationFrame(step);
    }
    row.__raf = requestAnimationFrame(step);
  }
  function flash(row) { // 문턱을 넘겨 놓음 = 답장 시작(정본에서는 말풍선 테두리를 잠깐 밝혀 표시만)
    var b = row.querySelector('.c8-bubble'); if (!b || RM) return;
    b.animate([{ boxShadow: '0 0 0 2px var(--borderBrand,#3ddc84)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 500 });
  }
  function demo(row) {
    if (RM) return;
    if (row.__raf) cancelAnimationFrame(row.__raf);
    var t0 = null, DRAG = 0.25, HOLD = 0.15;
    function step(now) {
      if (t0 == null) t0 = now; var t = (now - t0) / 1000;
      if (t < DRAG) { setOff(row, MAX * t / DRAG); row.__raf = requestAnimationFrame(step); return }
      setOff(row, MAX);
      if (t < DRAG + HOLD) { row.__raf = requestAnimationFrame(step); return }
      flash(row); release(row);
    }
    row.__raf = requestAnimationFrame(step);
  }

  rows().forEach(function (row) {
    var b = row.querySelector('.c8-bubble:not(.is-deleted)');
    b.style.cursor = 'pointer';
    if (!b.hasAttribute('data-press')) b.setAttribute('data-press', '말풍선 → 튐(찾은 말 알림)');
    b.setAttribute('data-press-alt', '왼쪽으로 밀어 답장');
    // ⌥ 누름은 기존 말풍선 튐보다 먼저 받아 밀어 답장만 보여 줌
    row.addEventListener('click', function (e) {
      if (!e.altKey) return;
      e.stopPropagation(); e.preventDefault(); demo(row);
    }, true);
    // 끌기: 왼쪽 가로 움직임이 세로의 1.5배를 넘을 때만
    var x0 = null, y0 = 0, on = false, dragged = false;
    row.addEventListener('pointerdown', function (e) { if (e.button) return; x0 = e.clientX; y0 = e.clientY; on = false; dragged = false });
    row.addEventListener('pointermove', function (e) {
      if (x0 == null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (!on) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        if (dx < 0 && Math.abs(dx) > Math.abs(dy) * 1.5) { on = true; try { row.setPointerCapture(e.pointerId) } catch (_) {} if (row.__raf) cancelAnimationFrame(row.__raf) }
        else { x0 = null; return }
      }
      dragged = true;
      setOff(row, Math.min(Math.max(-dx, 0), MAX));
    });
    function end() {
      if (x0 == null) return; x0 = null;
      if (on) { if ((row.__off || 0) >= TRIGGER) flash(row); release(row) }
      on = false;
    }
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    // 끈 뒤 손을 떼며 생기는 누름은 말풍선 튐으로 넘기지 않음
    row.addEventListener('click', function (e) { if (dragged) { e.stopPropagation(); dragged = false } }, true);
  });
})();

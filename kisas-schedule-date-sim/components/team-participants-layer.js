/* 팀 참여자 층 펼침·접힘 (A8) — 값은 앱 코드 그대로(c8c-swift · 읽기만)
 *   Features/Home/Sources/TeamParticipants/TeamParticipantsLayerView.swift:194~195  (duration 0.2 · appearScale 0.94)
 *   Features/Home/Sources/Discovery/Feed/Cards/Portfolio/DiscoveryCardTeamParticipantsPresenter.swift:83·93·179  (디스커버리 카드)
 *   Features/Home/Sources/FeedDetail/FeedDetailView.swift:877·926  (작업 상세)
 * 움직임: withAnimation(.easeOut(duration: 0.2)) + transition(.opacity + .scale(0.94, anchor: .top)).
 *   펼침 = 투명·0.94배 → 불투명·1배, 접힘 = 그 반대. 기준점은 층의 위 가운데.
 * 누르기: 목록 자체 → 접혔다 다시 펼침 · 층 바깥 투명 판 → 접힘 · 접힌 뒤 참여자 단추(⊕) → 펼침. 동작 줄이기면 움직임 없이 바로 바뀜.
 */
(function () {
  var P = document.querySelector('.c8-phone');
  if (!P || P.__c8TeamLayer) return;
  P.__c8TeamLayer = 1;
  var layer = P.querySelector('.c8-dtm-layer');
  if (!layer) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var DUR = 200, EASE_OUT = 'cubic-bezier(0,0,.58,1)', SCALE = 0.94;
  var dim = layer.previousElementSibling;
  if (!dim || !/inset:\s*0/.test(dim.getAttribute('style') || '')) dim = null;
  var btn = P.querySelector('.c8-dcs-plus') || P.querySelector('.c8-dtm-line__who');
  var open = true, cur = null;
  layer.style.transformOrigin = 'top center';

  function set(v) {
    if (v === open) return;
    open = v;
    if (cur) { try { cur.cancel() } catch (e) {} cur = null }
    if (dim) dim.style.display = v ? '' : 'none';
    layer.style.visibility = '';
    if (RM) { layer.style.opacity = v ? '' : '0'; if (!v) layer.style.visibility = 'hidden'; return }
    layer.style.opacity = '';
    var a = layer.animate([
      { opacity: v ? 0 : 1, transform: 'scale(' + (v ? SCALE : 1) + ')' },
      { opacity: v ? 1 : 0, transform: 'scale(' + (v ? 1 : SCALE) + ')' }
    ], { duration: DUR, easing: EASE_OUT, fill: 'forwards' });
    cur = a;
    a.onfinish = function () { if (!open) layer.style.visibility = 'hidden' };
  }

  if (btn) {
    btn.style.cursor = 'pointer';
    btn.setAttribute('data-press', '참여자 단추 누름 → 참여자 목록 펼침(0.2초 · 0.94배에서 커짐)');
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!open) });
  }
  /* 펼친 동안 바깥 판이 카드 전체를 덮어 ⊕ 단추가 가려지므로, 목록 자체를 누르면 접혔다 다시 펼쳐 보여 준다 */
  layer.style.cursor = 'pointer';
  layer.setAttribute('data-press', '다시 재생: 참여자 목록 접힘 → 펼침(각 0.2초)');
  layer.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!open) return;
    set(false);
    setTimeout(function () { set(true) }, DUR + 250);
  });
  if (dim) {
    dim.style.cursor = 'pointer';
    dim.setAttribute('data-press', '바깥 누름 → 참여자 목록 접힘(0.2초)');
    dim.addEventListener('click', function (e) { e.stopPropagation(); set(false) });
  }
})();

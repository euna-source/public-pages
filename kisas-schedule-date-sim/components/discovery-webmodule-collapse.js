/* 피드 웹 모듈 칸 접힘 — 웹이 «닫아 줘»를 보내면(판을 다 마침) 그 칸이 0.4초에 아래부터 잘려 접히고 웹 그림은 옅어지며, 아래 행들이 그만큼 올라옴
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   Features/Home/Sources/Discovery/Feed/Table/Controller/HomeFeedTableViewController.swift:104~109 (webModuleCollapseDuration 0.4 — 여느 행 접힘보다 길게) · :2565~2598 (화면에 보일 때만 애니메이션 · UIView.animate 기본 곡선 · 행·이웃 웹뷰 같은 애니메이션)
 *   Features/Home/Sources/Discovery/Feed/Cards/Interstitial/DiscoveryWebModuleHostStore.swift:109~115 (틀 높이 0 · 웹뷰 알파 0 · 웹뷰 크기는 그대로 = 아래부터 잘림)
 * 근사: UIView.animate(withDuration:) 기본 곡선 = easeInOut(0.42,0,0.58,1)로 둠
 * 동작 줄이기: 앱은 이 접힘을 끄지 않음 → 그대로 둠
 * 쓰는 법: C8WebModuleCollapse.collapse(행 요소, 웹 그림 요소) · C8WebModuleCollapse.restore(행 요소)
 */
(function () {
  if (window.C8WebModuleCollapse) return;
  var D = 0.4, E = 'cubic-bezier(.42,0,.58,1)';
  function below(row) { var t = row.offsetTop, p = row.parentNode; return [].filter.call(p.children, function (n) { return n !== row && n.offsetTop > t && getComputedStyle(n).position !== 'fixed' }) }
  function collapse(row, web) {
    if (!row || row.__c8wmc) return; var h = row.offsetHeight; row.__c8wmc = { h: row.style.height, o: row.style.overflow }; web = web || row.firstElementChild;
    row.style.overflow = 'hidden'; var opt = { duration: D * 1000, easing: E, fill: 'forwards' };
    row.__c8a = [row.animate([{ height: h + 'px' }, { height: '0px' }], opt)];
    if (web) row.__c8a.push(web.animate([{ opacity: 1 }, { opacity: 0 }], opt));
    below(row).forEach(function (n) { row.__c8a.push(n.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + (-h) + 'px)' }], opt)) });
  }
  function restore(row) { if (!row || !row.__c8wmc) return; (row.__c8a || []).forEach(function (a) { a.cancel() }); row.style.overflow = row.__c8wmc.o; row.__c8wmc = null }
  window.C8WebModuleCollapse = { collapse: collapse, restore: restore, duration: D };
})();

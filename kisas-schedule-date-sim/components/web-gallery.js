/* 갤러리(웹 /gallery) · 여러 장 사진 — 진행 막대가 5초 동안 차고, 다 차면 다음 사진이 0.5초 겹쳐 바뀜 · 누르고 있으면 멈춤
 * 값은 c8c-web 코드 그대로 옮김(읽기만 · src/ 기준):
 *   pages/gallery/_hooks/useGalleryImageTimer.ts:3·52~63 (장마다 5000ms · 끝나면 다음 장 · 마지막 뒤 처음)
 *   pages/gallery/_components/GalleryProgressBar.tsx:6~9·36~39 (막대 폭 0→100% · linear · 장이 바뀌면 0부터)
 *   pages/gallery/_components/MediaSection.tsx:243~250 (겹쳐 둔 장 · 지금 장만 opacity 1 · 0.5s ease)
 *   pages/gallery/_hooks/usePointerGesture.ts:43~61 (누르는 동안 타이머·막대 멈춤 · 떼면 이어감)
 * 2장째부터 사진은 예시(정본 화면에 한 장만 그려져 있음). 동작 줄이기면 넘기지 않음(막대는 discovery-web-gallery.html CSS가 38%로 멈춰 둠).
 */
(function () {
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var IMAGE_MS = 5000, FADE = 'opacity 0.5s ease', EX = ['work_06', 'work_02'];
  function init(P) {
    if (!P || P.__c8gallery) return; P.__c8gallery = 1;
    var gl = P.querySelector('.gl'), fill = P.querySelector('.gl__fill'), bar = P.querySelector('.gl__pb'), wrap = P.querySelector('.gl__wrap'), first = wrap && wrap.querySelector('img');
    if (!gl || !fill || !wrap || !first) return;
    var imgs = [first];
    EX.forEach(function (n) { var im = first.cloneNode(false); im.src = '../assets/sample/' + n + '.webp'; im.removeAttribute('data-view'); wrap.appendChild(im); imgs.push(im) });
    imgs.forEach(function (im, k) { im.style.transition = RM ? 'none' : FADE; im.style.opacity = k === 0 ? 1 : 0; im.style.zIndex = k === 0 ? 1 : 0 });
    var idx = 0;
    function show(n) { idx = n; imgs.forEach(function (im, k) { im.style.opacity = k === n ? 1 : 0; im.style.zIndex = k === n ? 1 : 0 }) }
    function restartBar() { fill.style.animation = 'none'; void fill.offsetWidth; fill.style.animation = ''; fill.style.animationPlayState = 'running' }
    if (!RM) fill.addEventListener('animationend', function () { show((idx + 1) % imgs.length); restartBar() });
    function pause(v) { fill.style.animationPlayState = v ? 'paused' : 'running' }
    var down = false;
    gl.addEventListener('pointerdown', function () { down = true; pause(true) });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { gl.addEventListener(t, function () { if (down) { down = false; pause(false) } }) });
    if (bar) {
      bar.style.cursor = 'pointer'; bar.style.pointerEvents = 'auto';
      bar.setAttribute('data-press', '다시 재생: 진행 막대 5초(다 차면 다음 사진으로 0.5초 겹쳐 바뀜)');
      bar.addEventListener('click', function (e) { e.stopPropagation(); show(0); restartBar() });
    }
    wrap.style.cursor = 'pointer';
    wrap.setAttribute('data-press', '누르고 있기 → 막대·넘김 멈춤(떼면 이어감 · 단추로 누르면 1.5초 멈춤)');
    wrap.addEventListener('click', function (e) {
      if (e.detail !== 0) return; // 손으로 누른 건 pointerdown/up 이 이미 멈춤·이어감을 함
      pause(true); setTimeout(function () { pause(false) }, 1500);
    });
  }
  function boot() { [].forEach.call(document.querySelectorAll('.c8-phone'), init) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

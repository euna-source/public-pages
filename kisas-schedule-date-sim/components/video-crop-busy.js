/* 동영상 자르기 «편집 중» 덮개 나타남/사라짐 — easeInOut 0.18초
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만):
 *   SharedFeature/Surface/SharedProfileEdit/Sources/ProfileDataEditFlow/Video/ProfileCardBackgroundVideoCropView.swift:68~72 (.animation(.easeInOut(duration: 0.18), value: isCropping))
 *   같은 파일 :113~150 (덮개 = overlayDimStrong + 스피너 32 + «동영상을 편집 중이에요» + % + 취소) · :88~98 (머리 오른쪽 «다음» → 스피너 + «편집 중»)
 * 쓰는 법: C8CropBusy.bind(phone) — 머리 «다음»을 누르면 덮개가 나타나고 1.6초 뒤 «취소»한 것처럼 사라짐(보기용).
 *          이미 덮개가 있는 화면(편집 중)은 덮개를 누르면 다시 나타남, «취소»를 누르면 사라졌다 다시 나타남.
 */
(function () {
  if (window.C8CropBusy) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var D = 0.18, IO = 'cubic-bezier(.42,0,.58,1)';

  function fade(el, to) {
    if (RM) { el.style.transition = 'none'; el.style.opacity = String(to); return }
    el.style.transition = 'opacity ' + D + 's ' + IO;
    el.style.opacity = String(to);
  }
  function makeBusy(P) {
    var b = document.createElement('div');
    b.className = 'c8-vcrop-busy';
    b.innerHTML = '<img class="c8-spinner" src="../assets/icons/spinner@3x.png" alt=""><b>동영상을 편집 중이에요</b><span>0%</span><em>취소</em>';
    b.style.opacity = '0';
    P.appendChild(b);
    return b;
  }
  function bind(P) {
    if (!P) return;
    var busy = P.querySelector('.c8-vcrop-busy');
    if (busy) {
      // 편집 중 화면: 덮개 다시 재생
      busy.addEventListener('click', function (e) {
        var cancel = e.target.closest('em');
        busy.style.transition = 'none'; busy.style.opacity = cancel ? '1' : '0'; void busy.offsetWidth;
        fade(busy, cancel ? 0 : 1);
        if (cancel) setTimeout(function () { fade(busy, 1) }, RM ? 300 : 700);
      });
      return;
    }
    var btn = P.querySelector('.c8-vcrop-head > em'); if (!btn) return;
    var label = btn.innerHTML, running = false;
    btn.addEventListener('click', function () {
      if (running) return; running = true;
      var b = makeBusy(P); void b.offsetWidth;
      btn.classList.add('is-off');
      btn.innerHTML = '<img src="../assets/icons/spinner@3x.png" alt="" class="c8-spinner">편집 중';
      fade(b, 1);
      setTimeout(function () {
        fade(b, 0);
        btn.classList.remove('is-off'); btn.innerHTML = label;
        setTimeout(function () { b.remove(); running = false }, RM ? 0 : D * 1000 + 30);
      }, 1600);
    });
  }
  window.C8CropBusy = { bind: bind };
})();

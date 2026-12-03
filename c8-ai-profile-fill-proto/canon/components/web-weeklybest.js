/* 위클리 베스트 웹 움직임 — 단상 솟음·조명·떠오름·넘김 시계·탭·쇼케이스·배경 흐려 들어옴·설치 버튼 누름
 * 왜: 웹 화면(c8c-web)에 있는 움직임을 정본 화면에서 눌러 볼 수 있게 한다(카드 work-20261103-specapp-ops · 맥스 2026-11-11).
 * 값은 c8c-web 코드 그대로(읽기만 · c8c-web/src/…):
 *   pages/weekly-best/_utils/riseIn.ts:3~11            떠오름 220ms ease-out · 8px · 지연 20/40/80ms
 *   pages/weekly-best/_components/Podium.tsx:18~25·111~184  단상 400ms ease-in-out · 100ms 간격 · 170px · 조명 700ms cubic-bezier(.22,1,.36,1) 지연 700ms
 *   pages/weekly-best/_components/FlipCountdown.tsx:89~133  넘김 접힘 0.25s easeIn · 착지 0.55s 반동 · 그늘 0.75/0.9
 *   pages/weekly-best/index.tsx:168·196 · hall-of-fame/index.tsx:180·191  탭 글자색 200ms · 밑줄 250ms ease-out
 *   pages/weekly-best/event/_constants/event.ts:7 · _components/Showcase.tsx:76~86  쇼케이스 3초마다 · 400ms ease-out
 *   lib/styles/animation.ts:44~50                       배경 영상 fadeIn 0.35s ease-out
 *   pages/share/event/weekly-best/index.tsx:402~407    설치 버튼 누름 scale(0.96) 150ms ease-out
 * 동작 줄이기(prefers-reduced-motion)면 웹처럼 움직임 없이 값만 바뀐다.
 * 화면이 이 파일을 부르면 있는 요소만 찾아 붙는다: <script src="../components/web-weeklybest.js"></script>
 */
(function () {
  if (window.C8WeeklyBest) return;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  var SPOT_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var EASE_IN = 'cubic-bezier(0.42, 0, 1, 1)', EASE_OUT = 'cubic-bezier(0, 0, 0.58, 1)';

  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)) }
  function play(el, kf, o) {
    if (!el || RM || !el.animate) return null;
    return el.animate(kf, { duration: o.d, delay: o.delay || 0, easing: o.e || 'linear', fill: o.fill || 'backwards' });
  }
  // 누르면 움직임이 나는 요소 표시 — 링크·버튼(화면 이동)을 누른 것은 건드리지 않는다
  function press(el, label, fn, alt) {
    if (!el) return;
    el.style.cursor = 'pointer';
    el.setAttribute('data-press', label);
    if (alt) el.setAttribute('data-press-alt', alt);
    el.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-go-screen],a,button');
      if (t && t !== el && el.contains(t)) return;
      fn(e);
      el.setAttribute('data-c8-played', String(Date.now())); // 재생했다는 표시 — 짧은 움직임(220~350ms)은 끝나면 남는 흔적이 없어 검사기가 못 봄
    });
  }

  /* 떠오름 — riseIn.ts:3~11 */
  function riseIn(el, delayMs) {
    return play(el, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { d: 220, e: 'ease-out', delay: delayMs });
  }

  /* 단상 — Podium.tsx */
  var RISE_MS = 400, STAGGER_MS = 100, FLOOR_H = 170;
  var DELAY = { 1: 0, 2: STAGGER_MS, 3: STAGGER_MS * 2 };
  var SPOT_DELAY = DELAY[3] + RISE_MS + STAGGER_MS; // 700ms — 3위 단상까지 솟은 뒤 조명
  var BLOCKS = [
    { rank: 3, clip: 'inset(67.5px 0 0 231px)' },
    { rank: 2, clip: 'inset(36px 231.5px 0 0)' },
    { rank: 1, clip: 'inset(0 108px 0 107.5px)' }
  ];
  function setupPodium(stage) {
    var floor = stage.querySelector('.c8-web-podium__floor');
    if (!floor || stage.querySelector('.wb-floor')) return;
    // 한 장짜리 단상 그림을 웹처럼 세 덩어리(clip-path)로 나눠 따로 솟게 한다 — 모습은 그대로
    var box = document.createElement('div');
    box.className = 'wb-floor';
    box.style.cssText = 'position:absolute;left:0;bottom:0;width:339px;height:' + FLOOR_H + 'px;overflow:hidden;pointer-events:none';
    BLOCKS.forEach(function (b) {
      var im = document.createElement('img');
      im.src = floor.getAttribute('src'); im.alt = ''; im.dataset.rank = b.rank;
      im.style.cssText = 'position:absolute;inset:0;width:339px;height:' + FLOOR_H + 'px;clip-path:' + b.clip;
      box.appendChild(im);
    });
    floor.parentNode.insertBefore(box, floor);
    floor.style.display = 'none';
  }
  function playPodium(pod) {
    var stage = pod.querySelector('.c8-web-podium__stage');
    if (!stage) return;
    setupPodium(stage);
    var T = RISE_MS, E = 'ease-in-out';
    qa('.wb-floor img', stage).forEach(function (im) {
      play(im, [{ transform: 'translateY(' + FLOOR_H + 'px)' }, { transform: 'none' }], { d: T, e: E, delay: DELAY[im.dataset.rank] });
    });
    [1, 2, 3].forEach(function (r) {
      play(stage.querySelector('.c8-web-podium__card--' + r),
        [{ opacity: 0, transform: 'translateY(' + FLOOR_H + 'px)' }, { opacity: 1, transform: 'none' }], { d: T, e: E, delay: DELAY[r] });
    });
    play(pod.querySelector('.c8-web-podium__light'),
      [{ opacity: 0, clipPath: 'polygon(50% 0, 50% 0, 50% 100%, 50% 100%)' }, { opacity: 1, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }],
      { d: 700, e: SPOT_EASE, delay: SPOT_DELAY });
  }

  /* 넘김 시계 — FlipCountdown.tsx:89~133 */
  var FOLD_MS = 250, LAND_MS = 550, SHADE_MAX = 0.75, CAST_MAX = 0.9;
  function mk(cls, html) { var s = document.createElement('span'); if (cls) s.className = cls; if (html != null) s.innerHTML = html; return s }
  function shade(cast) {
    var s = mk('wb-shade');
    s.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:' +
      (cast ? 'linear-gradient(to ' + (cast === 'top' ? 'bottom' : 'top') + ',#000,transparent 70%)' : '#000');
    return s;
  }
  function flipCard(card, next) {
    var top = card.querySelector('.c8-web-flip__half--top .c8-web-flip__glyph');
    var bot = card.querySelector('.c8-web-flip__half--bottom .c8-web-flip__glyph');
    if (!top || !bot) return;
    var prev = top.textContent;
    if (prev === next) return;
    qa('.wb-flap,.wb-shade', card).forEach(function (n) { n.remove() });
    if (RM) { top.textContent = next; bot.textContent = next; return }
    card.style.perspective = 'calc(120 * var(--u))';
    top.textContent = next; bot.textContent = prev;
    var reveal = shade('bottom'), cover = shade('top');
    top.parentNode.appendChild(reveal); bot.parentNode.appendChild(cover);
    var fT = mk('c8-web-flip__half c8-web-flip__half--top wb-flap'), fB = mk('c8-web-flip__half c8-web-flip__half--bottom wb-flap');
    fT.appendChild(mk('c8-web-flip__glyph', prev)); fB.appendChild(mk('c8-web-flip__glyph', next));
    var foldShade = shade(), landShade = shade();
    fT.appendChild(foldShade); fB.appendChild(landShade);
    [fT, fB].forEach(function (f) { f.style.backfaceVisibility = 'hidden'; f.style.willChange = 'transform'; f.style.zIndex = 1; card.appendChild(f) });
    fT.style.transformOrigin = 'bottom'; fB.style.transformOrigin = 'top';
    var o = function (d, e, delay) { return { duration: d, easing: e, delay: delay || 0, fill: 'both' } };
    fT.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }], o(FOLD_MS, EASE_IN));
    foldShade.animate([{ opacity: 0 }, { opacity: SHADE_MAX }], o(FOLD_MS, EASE_IN));
    // 바닥에 닿은 뒤 점점 작게 튕김 — 90→0→14→0→5→0 · times 0/.4/.58/.74/.87/1 · 구간마다 easeIn
    var land = fB.animate([90, 0, 14, 0, 5, 0].map(function (a, i) {
      return { transform: 'rotateX(' + a + 'deg)', offset: [0, 0.4, 0.58, 0.74, 0.87, 1][i], easing: EASE_IN };
    }), o(LAND_MS, 'linear', FOLD_MS));
    landShade.animate([{ opacity: SHADE_MAX }, { opacity: 0 }], o(LAND_MS * 0.4, EASE_OUT, FOLD_MS));
    reveal.animate([{ opacity: CAST_MAX }, { opacity: 0 }], o(FOLD_MS + LAND_MS * 0.4, EASE_IN));
    cover.animate([{ opacity: 0 }, { opacity: CAST_MAX }], o(LAND_MS * 0.4, EASE_IN, FOLD_MS));
    land.onfinish = function () { bot.textContent = next; [fT, fB, reveal, cover].forEach(function (n) { n.remove() }) };
  }
  function setupFlip(flip) {
    var cards = qa('.c8-web-flip__card', flip);
    if (cards.length !== 8) return;
    function read() {
      var d = cards.map(function (c) { var g = c.querySelector('.c8-web-flip__glyph'); return parseInt(g.textContent, 10) || 0 });
      return ((d[0] * 10 + d[1]) * 86400) + ((d[2] * 10 + d[3]) * 3600) + ((d[4] * 10 + d[5]) * 60) + (d[6] * 10 + d[7]);
    }
    function p2(n) { return (n < 10 ? '0' : '') + n }
    function write(t) {
      var s = p2(Math.floor(t / 86400) % 100) + p2(Math.floor(t / 3600) % 24) + p2(Math.floor(t / 60) % 60) + p2(t % 60);
      cards.forEach(function (c, i) { flipCard(c, s[i]) });
    }
    // 웹처럼 1초마다 줄어든다(useCountdown) — 바뀐 자리만 넘긴다
    setInterval(function () { var t = read(); if (t > 0) write(t - 1) }, 1000);
  }

  /* 탭 — weekly-best/index.tsx:168·196 · hall-of-fame/index.tsx:180·191 */
  function playTabs(tabs) {
    var all = qa('.c8-web-tabs__tab', tabs), cur = tabs.querySelector('.c8-web-tabs__tab.is-selected'), bar = tabs.querySelector('.c8-web-tabs__bar');
    if (!cur || !bar || all.length < 2) return;
    var i = all.indexOf(cur), other = all[i === 0 ? 1 : 0], j = all.indexOf(other);
    var on = getComputedStyle(cur).color, off = getComputedStyle(other).color;
    play(bar, [{ transform: 'translateX(' + (j * 100) + '%)' }, { transform: 'translateX(' + (i * 100) + '%)' }], { d: 250, e: 'ease-out' });
    play(cur, [{ color: off }, { color: on }], { d: 200, e: 'ease-out' });
    play(other, [{ color: on }, { color: off }], { d: 200, e: 'ease-out' });
  }

  /* 쇼케이스 — event.ts:7 · Showcase.tsx:76~86 (사진은 예시) */
  var SAMPLES = {
    pf: ['work_03', 'work_05', 'work_08', 'work_11'],
    cr: ['face_studio', 'face_arum', 'face_sound', 'face_insider']
  };
  function setupShowcase(frame) {
    var first = frame.querySelector('img');
    if (!first || frame.__wb) return; frame.__wb = 1;
    var kind = /--cr\b/.test(frame.className) ? 'cr' : 'pf';
    var base = first.getAttribute('src').replace(/[^/]+$/, '');
    var have = first.getAttribute('src').replace(/^.*\/|\.webp$/g, '');
    var slides = [first];
    SAMPLES[kind].forEach(function (n) {
      if (n === have) return;
      var im = document.createElement('img'); im.src = base + n + '.webp'; im.alt = ''; im.setAttribute('aria-hidden', 'true');
      im.style.opacity = 0; frame.appendChild(im); slides.push(im);
    });
    slides.forEach(function (im) { im.style.transition = RM ? 'none' : 'opacity 400ms ease-out' });
    var idx = 0, timer;
    function go() { slides[idx].style.opacity = 0; idx = (idx + 1) % slides.length; slides[idx].style.opacity = 1 }
    function start() { clearInterval(timer); timer = setInterval(go, 3000) }
    start();
    press(frame, '쇼케이스 → 다음 장으로 넘어감(400ms 흐려 바뀜 · 3초마다 저절로)', function () { go(); start() });
  }

  /* 배경 영상 흐려 들어옴 — lib/styles/animation.ts:44~50 */
  function fadeIn(el) { return play(el, [{ opacity: 0 }, { opacity: 1 }], { d: 350, e: 'ease-out' }) }

  /* 설치 버튼 누름 — share/event/weekly-best/index.tsx:402~407 */
  function setupInstall(btn) {
    if (!RM) btn.style.transition = 'transform 150ms ease-out';
    function down() { btn.style.transform = 'scale(0.96)' }
    function up() { btn.style.transform = '' }
    btn.addEventListener('pointerdown', down);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { btn.addEventListener(ev, up) });
    press(btn, '앱 설치 버튼 → 누르는 동안 0.96배로 줄었다가 떼면 돌아옴(150ms)', function () {
      if (RM) return; down(); setTimeout(up, 150);
    });
  }

  function init() {
    qa('.c8-phone').forEach(function (P) {
      var pod = P.querySelector('.c8-web-podium'), flip = P.querySelector('.c8-web-flip');
      var ranks = P.querySelector('.c8-web-ranks'), crit = P.querySelector('.c8-web-criteria');
      var tabs = P.querySelector('.c8-web-tabs');
      function entry() {
        if (pod) playPodium(pod);
        if (flip) riseIn(flip, 20);
        if (ranks) riseIn(ranks, 40);
        if (crit) riseIn(crit, 80);
      }
      if (pod || flip || ranks || crit) {
        entry();
        if (pod) press(pod.querySelector('.c8-web-podium__stage'), '다시 재생: 단상 솟음(400ms · 100ms 간격) → 조명 켜짐(700ms)', function () { playPodium(pod) });
        if (flip) { setupFlip(flip); press(flip, '다시 재생: 넘김 시계 떠오름(220ms) · 숫자는 1초마다 넘어감', function () { riseIn(flip, 20) }) }
        if (ranks) press(ranks, '다시 재생: 순위 표 떠오름(220ms)', function () { riseIn(ranks, 40) });
        if (crit) press(crit, '다시 재생: 선정 기준 떠오름(220ms)', function () { riseIn(crit, 80) });
      }
      if (tabs) {
        var cur = tabs.querySelector('.c8-web-tabs__tab.is-selected');
        // 웹은 탭을 바꾸면 단상·목록을 다시 마운트해 등장을 다시 재생한다(index.tsx:45 key)
        press(cur, '다시 재생: 탭 들어옴(밑줄 250ms · 글자색 200ms' + (pod ? ' · 단상·목록 다시 솟음)' : ')'), function () { playTabs(tabs); entry() });
      }
      qa('.wbe-frame,.swb-frame', P).forEach(setupShowcase);
      var hero = P.querySelector('.c8-web-event__hero'), poster = hero && hero.querySelector('.c8-web-event__poster');
      if (poster) { fadeIn(poster); press(hero, '다시 재생: 배경 영상 흐려 들어옴(350ms)', function () { fadeIn(poster) }) }
      var dcard = P.querySelector('.dwb-card'), dbg = dcard && dcard.querySelector('.dwb-bg');
      if (dbg) { fadeIn(dbg); press(dcard, '다시 재생: 배경 영상 흐려 들어옴(350ms)', function () { fadeIn(dbg) }) }
      var inst = P.querySelector('.swb-install__btn');
      if (inst) setupInstall(inst);
    });
  }
  window.C8WeeklyBest = { riseIn: riseIn, playPodium: playPodium, flipCard: flipCard, playTabs: playTabs, fadeIn: fadeIn };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

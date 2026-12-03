/* 카드 게임 — 피드 카드가 벽돌 벽으로 갈라져 블록깨기가 되고, 유닛 맨 끝 프로필 카드에서는 그 사람 얼굴이 보스가 되는 판
 * 값은 앱 코드 그대로 옮김(c8c-swift · 읽기만 · 앱은 SpriteKit, 여기는 canvas 2D):
 *   Features/CardBreakout/Sources/CardBreakoutScene.swift:18~98 (공 24 · 340pt/s · 판마다 +34 · 최대 480 · 변신 0.5 · 배경 1.6 easeIn · 재조립 0.45 · 카드 덮기 0.12 · 카운트다운 1초×3 · 조각 1.2초 180pt/s · 마지막 벽돌 6×6 320pt/s 위로 140 · 1초)
 *     :281(중력 -9.8) · :405~432(변신) · :434~489(벽돌 자르기) · :606~653(카운트다운·발사 각 ±15°) · :668~692(속력 되돌림·떨어짐) · :768~782(눕는 공 세우기 0.25→0.4)
 *     :784~937(벽돌 깨짐·조각·마지막 벽돌 산산조각) · :1194~1290(완료 0.45 뒤 문구·재조립·카드 덮기) · :1504~1515(패들 반사 최대 60°)
 *   Features/CardBreakout/Sources/CardBreakoutBoard.swift (벽 = 카드 비율 그대로 · 여백 40 · 패들 위 공 왕복 125 이상) · CardBreakoutWallGeometry.swift (격자 6×14 · 틈 3 · 카드 가운데 띠를 자름)
 *   Features/CardBreakout/Sources/CardBreakoutMetrics.swift (패들 88×12 · 안전영역 바닥 위 72) · CardBreakoutConfiguration.swift:51~58 (격자 · 목숨 3 · 윗띠 40)
 *   Features/CardBreakout/Sources/CardGameMetrics.swift (나가기 단추 44) · CardBreakoutGameView.swift:17~21·240 (완료 문구 0.2 · 고를 것 없으면 1.2초 뒤 스스로 · 나가기 0.2)
 *   Features/CardBreakout/Sources/CardGameStageClearView.swift:19~32·60~92 (단추 132×48 · 간격 12 · 문구 아래 28 · «그만하기» / «다음 스테이지» · 다음이 보스면 «????» 빨강 + 1.9초마다 몸서리)
 *   Features/CardBreakout/Sources/CardGameLifeIndicator.swift (목숨 아이콘 35 · 간격 2 · 잃은 것 0.22) · CardGameTextureFactory.swift:193~200 (배경 흐림 = 폭 240으로 줄여 반경 8% · 채도 1.35 · 밝기 +0.06 · 무대색 0.34 덮음)
 *   Features/CardBreakout/Sources/CardBossShooterScene.swift:24~210 (보스 체력 100 · 금 8단계 · 탄자 780pt/s 0.12초마다 · 탄막 210→330pt/s · 간격 1.15→0.5 · 부채 9발 ±46° · 조준 3발 9° · 링 18발 · 예고 0.25 · 등장 0.55배에서 0.5초
 *     · 경고 3번 0.34초 0.85↔0.15 → 0.3 · 무적 1.2 · 깜빡 0.12 · 맞으면 흔들림 9/0.32 · 붉은 가장자리 0.7 · 둘레 120 탄 걷음 · 죽음 금 2.2초 0.22마다 · 떨림 0→7 · 하얗게 0.8 · 섬광 0.75 0.06/0.34 · 6×6 조각 320 위로 140 · 1초 · 잔광 0.5)
 *     :644~667(등장) · :797~832(8자 3초 · 체력 45% 아래 불규칙 1.7초 · 세로 52) · :993~1020(탄막 간격) · :1378~1424(부채·조준·링) · :1537~1563(탄 속도·맞음 판정 기체 지름×0.22+7) · :1643~1760(죽음) · :1934~1969(되돌림)
 *   Features/CardBreakout/Sources/CardBossShooterBoard.swift · CardBossShooterMetrics.swift (보스 지름 = min(폭×0.42, 높이×0.3) · 체력 띠 6 · 좌우 12 · 기체 36 · 보스 아래 150 · 바닥 위 48)
 *   Features/Home/Sources/Discovery/Feed/LongPress/HomeFeedCardLongPressOverlayView.swift:41·344~372·517~585 (카드를 정면으로 세움 0.2 → 그 자리에서 게임이 이어받음 · 보스전은 사본 없이 딤만)
 *   Features/Home/Sources/Discovery/Feed/Table/Controller/HomeFeedTableViewController.swift:1306~1342 (포트폴리오 카드와 유닛 맨 끝 프로필 카드만 · 다음이 프로필이면 그 판 뒤가 보스전)
 * 근사(코드에 값이 없거나 웹에서 못 하는 것):
 *   SpriteKit 물리 엔진 대신 직접 계산(원-사각형 반사) · 중력 -9.8m/s² = SpriteKit 150pt/m 환산 1470pt/s² · SKAction easeInEaseOut/easeIn/easeOut = CSS 같은 이름 3차 곡선
 *   카드 사본 = 카드 바탕색 + 사진 + 제목 글자를 다시 그린 것(앱은 카드 화면을 그대로 찍음) · 길게 눌러 위로 올리는 단계(덮개)는 건너뛰고 누르면 바로 시작
 *   아이템(늘이기·공 나눔·대포 등)·보스의 나선·연사·쌍링·회오리·돌진·격노 멈춤, 기체 죽음 2초 연출, 햅틱은 넣지 않음
 * 동작 줄이기: 앱 게임 코드에 동작 줄이기 처리가 없어 여기서도 그대로 돈다(사람이 눌러 시작하는 놀이).
 * 쓰는 법: C8CardGame.start(무대 .c8-phone, 카드 요소, {mode:'breakout'|'boss', face, ball, nextStage:'boss'|'none'})
 */
(function () {
  if (window.C8CardGame) return;
  var B = { ball: 24, speed: 340, step: 34, maxSpeed: 480, tol: 4, minV: 0.25, restV: 0.4, maxBounce: 60 * Math.PI / 180,
    transform: 0.5, backdropAlpha: 0.34, backdropIn: 1.6, reassemble: 0.45, restore: 0.12, count: 1, reload: 1, clearDelay: 0.45,
    fragLife: 1.2, fragSpeed: 180, finalGrid: 6, finalSpeed: 320, finalLift: 140, finalLife: 1, lifeInset: 16,
    paddleW: 88, paddleH: 12, paddleBottom: 72, travel: 125, edge: 40, cols: 6, rows: 14, gap: 3, lives: 3, exit: 44 };
  var S = { transform: 0.5, reassemble: 0.45, alertN: 3, alertDur: 0.34, alertPeak: 0.85, alertTrough: 0.15, alertOut: 0.3, arrival: 0.55,
    hp: 100, cracks: 8, crackW: 2, crackFade: 0.12, crackSeg: 5, crackJit: 0.34, crackOuter: 0.94, hitFlash: 0.05, fig8: 3, fast: 1.7, vSway: 52, erratic: 0.45,
    shotW: 5, shotH: 16, shotSpeed: 780, shotEvery: 0.12, bulletR: 7, glow: 6, slow: 210, fast2: 330, every: 1.15, minEvery: 0.5,
    spreadN: 9, spreadHalf: 46 * Math.PI / 180, aimedN: 3, aimedSpread: 9 * Math.PI / 180, ringN: 18, tele: 0.25, teleCrouch: 0.9, teleSwell: 1.08, teleSettle: 0.1,
    shake: 9, shakeDur: 0.32, vig: 0.7, vigUp: 0.05, vigDown: 0.4, invuln: 1.2, blink: 0.12, clearR: 120, hitRatio: 0.22,
    deathDur: 2.2, deathEvery: 0.22, deathShake: 7, deathGlow: 0.8, flash: 0.75, flashUp: 0.06, flashDown: 0.34, afterglow: 0.5,
    grid: 6, fragSpeed: 320, fragLift: 140, fragLife: 1, wRatio: 0.42, hRatio: 0.3, bossEdge: 12, border: 3, player: 36, clearance: 150, playerBottom: 48, maxDt: 1 / 30 };
  var VIEW = { clearFade: 0.2, clearHold: 1.2, exitFade: 0.2, btnW: 132, btnH: 48, btnGap: 12, titleGap: 28, tease: 1.9,
    teaseA: [0, -0.07, 0.07, -0.055, 0.055, -0.03, 0.03, 0, 0], teaseT: [0, 0.03, 0.07, 0.11, 0.15, 0.19, 0.23, 0.27, 1] };
  var G = 9.8 * 150, SAFE_TOP = 47, SAFE_BOTTOM = 34;
  function css(v, d) { try { var s = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return s || d } catch (e) { return d } }
  function bez(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return function (x) { if (x <= 0) return 0; if (x >= 1) return 1; var t = x; for (var i = 0; i < 8; i++) { var e = ((ax * t + bx) * t + cx) * t - x, d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break; t -= e / d } return ((ay * t + by) * t + cy) * t };
  }
  var EIO = bez(.42, 0, .58, 1), EI = bez(.42, 0, 1, 1), EO = bez(0, 0, .58, 1), LIN = function (x) { return x };
  function rnd(a, b) { return a + Math.random() * (b - a) }
  function loadImg(src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); i.onload = function () { res(i) }; i.onerror = function () { res(null) }; i.src = src }) }

  /* 카드 사본 — 카드 요소를 canvas에 다시 그림(앱: HomeFeedCardLongPressCardRenderer가 화면을 찍음 → 근사) */
  function snapshot(card) {
    var r = card.getBoundingClientRect(), k = 2, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); g.scale(k, k);
    g.fillStyle = getComputedStyle(card).backgroundColor || '#333'; g.fillRect(0, 0, r.width, r.height);
    [].slice.call(card.querySelectorAll('img')).forEach(function (im) {
      if (!im.complete || !im.naturalWidth) return; var b = im.getBoundingClientRect(), x = b.left - r.left, y = b.top - r.top;
      if (b.width < 2 || b.height < 2) return;
      var fit = getComputedStyle(im).objectFit, iw = im.naturalWidth, ih = im.naturalHeight;
      if (fit === 'cover') { var s = Math.max(b.width / iw, b.height / ih), sw = b.width / s, sh = b.height / s; g.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, b.width, b.height) }
      else g.drawImage(im, x, y, b.width, b.height);
    });
    [].slice.call(card.querySelectorAll('.c8-disc-pcard__title,.c8-disc-abar__name,.c8-disc-abar__job,.c8-disc-icard__body')).forEach(function (t) {
      var b = t.getBoundingClientRect(), cs = getComputedStyle(t); if (!b.width) return;
      g.fillStyle = cs.color; g.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; g.textBaseline = 'top';
      var lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3, words = (t.textContent || '').trim().split(/\s+/), line = '', y = b.top - r.top;
      words.forEach(function (w) { var test = line ? line + ' ' + w : w; if (g.measureText(test).width > b.width && line) { g.fillText(line, b.left - r.left, y); line = w; y += lh } else line = test });
      if (line) g.fillText(line, b.left - r.left, y);
    });
    return c;
  }
  /* 흐린 배경 — 폭 240으로 줄여 반경 8% 가우시안 · 채도 1.35 · 밝기 +0.06 · 무대색 0.34 */
  function backdrop(src, W, H, dim) {
    var sw = 240, sh = Math.round(src.height * sw / src.width), small = document.createElement('canvas'); small.width = sw; small.height = sh;
    var sg = small.getContext('2d'); sg.filter = 'blur(' + (sw * 0.08).toFixed(1) + 'px) saturate(1.35) brightness(1.06)';
    sg.drawImage(src, -sw * 0.1, -sh * 0.1, sw * 1.2, sh * 1.2);
    var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
    g.fillStyle = dim; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
    var s = Math.max(W / sw, H / sh); g.drawImage(small, (W - sw * s) / 2, (H - sh * s) / 2, sw * s, sh * s);
    g.globalAlpha = B.backdropAlpha; g.fillStyle = dim; g.fillRect(0, 0, W, H); return c;
  }
  function circleImg(img, d, fallback) {
    var c = document.createElement('canvas'), k = 2; c.width = c.height = Math.ceil(d * k); var g = c.getContext('2d'); g.scale(k, k);
    g.beginPath(); g.arc(d / 2, d / 2, d / 2, 0, Math.PI * 2); g.closePath(); g.save(); g.clip();
    if (img) { var s = Math.max(d / img.naturalWidth, d / img.naturalHeight); g.drawImage(img, (d - img.naturalWidth * s) / 2, (d - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s) }
    else { g.fillStyle = fallback; g.fillRect(0, 0, d, d) }
    g.restore(); return c;
  }

  function Game(P, card, opt) {
    var self = this; this.P = P; this.card = card; this.opt = opt;
    this.W = P.clientWidth || 390; this.H = P.clientHeight || 844;
    this.dim = css('--bgBase', '#121212'); this.brand = css('--bgBrand', '#07ED21'); this.danger = css('--bgDanger', '#F87171');
    this.textP = css('--textPrimary', '#F5F5F5'); this.textB = css('--textBrand', '#20EF35');
    var pr = P.getBoundingClientRect(), cr = card.getBoundingClientRect();
    this.cardFrame = { x: cr.left - pr.left, y: cr.top - pr.top, w: cr.width, h: cr.height };
    this.play = { x: 0, y: SAFE_TOP, w: this.W, h: this.H - SAFE_BOTTOM - SAFE_TOP };
    this.tweens = []; this.timers = []; this.frags = []; this.t = 0; this.stage = 'transforming';
    var cv = this.cv = document.createElement('canvas'), k = this.k = Math.min(2, window.devicePixelRatio || 1);
    cv.width = this.W * k; cv.height = this.H * k;
    cv.style.cssText = 'position:absolute;left:0;top:0;width:' + this.W + 'px;height:' + this.H + 'px;z-index:60;touch-action:none;opacity:0;cursor:none';
    cv.setAttribute('data-c8-cardgame', ''); P.appendChild(cv); this.g = cv.getContext('2d');
    this.ui = document.createElement('div'); this.ui.style.cssText = 'position:absolute;inset:0;z-index:61;pointer-events:none;font-family:Pretendard,-apple-system,sans-serif'; P.appendChild(this.ui);
    var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', '나가기'); x.setAttribute('data-press', '나가기 → 카드로 재조립');
    x.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M7 7l12 12M19 7L7 19" stroke="' + this.textP + '" stroke-width="2" stroke-linecap="round"/></svg>';
    x.style.cssText = 'position:absolute;right:0;top:' + SAFE_TOP + 'px;width:' + B.exit + 'px;height:' + B.exit + 'px;border:0;background:none;padding:0;display:flex;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;opacity:0;transition:opacity ' + VIEW.exitFade + 's';
    x.addEventListener('click', function (e) { e.stopPropagation(); self.quit() }); this.ui.appendChild(x); this.exitBtn = x;
    function px(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * self.W / r.width, y: (e.clientY - r.top) * self.H / r.height } }
    this.pointer = null;
    cv.addEventListener('pointerdown', function (e) { e.stopPropagation(); self.pointer = px(e); self.grab = self.player ? { x: self.player.x, y: self.player.y, px: self.pointer.x, py: self.pointer.y } : null; self.onPointer() });
    cv.addEventListener('pointermove', function (e) { self.pointer = px(e); self.onPointer() });
    cv.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault() });
    this.loop = function (now) { if (self.dead) return; var dt = self.last == null ? 0 : Math.min((now - self.last) / 1000, S.maxDt); self.last = now; self.tick(dt); self.draw(); self.raf = requestAnimationFrame(self.loop) };
  }
  Game.prototype.tween = function (o, p, to, dur, ease, delay) { var tw = { o: o, p: p, from: null, to: to, dur: dur, e: ease || LIN, t: -(delay || 0) }; this.tweens.push(tw); return tw };
  Game.prototype.after = function (d, fn) { this.timers.push({ t: d, fn: fn }) };
  Game.prototype.tick = function (dt) {
    this.t += dt; var i;
    for (i = this.timers.length - 1; i >= 0; i--) { var tm = this.timers[i]; tm.t -= dt; if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn() } }
    for (i = this.tweens.length - 1; i >= 0; i--) { var w = this.tweens[i]; w.t += dt; if (w.t < 0) continue; if (w.from == null) w.from = w.o[w.p]; var p = w.dur ? Math.min(1, w.t / w.dur) : 1; w.o[w.p] = w.from + (w.to - w.from) * w.e(p); if (p >= 1) this.tweens.splice(i, 1) }
    for (i = this.frags.length - 1; i >= 0; i--) { var f = this.frags[i]; f.age += dt; f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.av * dt; f.a = f.age < f.life / 2 ? 1 : Math.max(0, 1 - (f.age - f.life / 2) / (f.life / 2)); if (f.age >= f.life) this.frags.splice(i, 1) }
    if (this.mode === 'breakout') this.tickBreakout(dt); else if (this.mode === 'boss') this.tickBoss(dt);
  };
  Game.prototype.onPointer = function () {
    if (!this.pointer) return;
    if (this.paddle) { var hw = this.paddle.w / 2; this.paddle.x = Math.max(hw, Math.min(this.W - hw, this.pointer.x)) }
    if (this.player && this.grab) { var a = this.playerArea; this.player.x = Math.max(a.x, Math.min(a.x + a.w, this.grab.x + this.pointer.x - this.grab.px)); this.player.y = Math.max(a.y, Math.min(a.y + a.h, this.grab.y + this.pointer.y - this.grab.py)) }
  };
  Game.prototype.begin = function () { var self = this; this.cv.style.transition = 'opacity .2s'; requestAnimationFrame(function () { self.cv.style.opacity = 1; self.exitBtn.style.opacity = 1 }); this.raf = requestAnimationFrame(this.loop) };
  Game.prototype.end = function (cb) { var self = this; this.cv.style.opacity = 0; this.exitBtn.style.opacity = 0; setTimeout(function () { self.dead = true; cancelAnimationFrame(self.raf); self.cv.remove(); self.ui.remove(); if (cb) cb() }, 200) };

  /* ───── 블록깨기 ───── */
  Game.prototype.startBreakout = function (stageIndex) {
    var self = this; this.mode = 'breakout'; this.stage = 'transforming'; this.stageIndex = stageIndex || 0;
    this.lives = this.lives == null ? B.lives : this.lives;
    this.speed = Math.min(B.speed + B.step * this.stageIndex, B.maxSpeed);
    var src = this.cardImg = snapshot(this.card), cf = this.cardFrame;
    this.back = { c: backdrop(src, this.W, this.H, this.dim), a: 0 }; this.tween(this.back, 'a', 1, B.backdropIn, EI);
    var paddleY = this.H - SAFE_BOTTOM - B.paddleBottom - B.paddleH / 2, aspect = cf.h / cf.w;
    var w = Math.min(Math.max(0, this.W - B.edge * 2), Math.max(0, paddleY - B.travel - this.play.y - B.edge) / aspect);
    var wall = this.wall = { x: (this.W - w) / 2, y: this.play.y + B.edge, w: w, h: w * aspect };
    this.paddleY = paddleY;
    var cw = src.width, ch = src.height, fill = Math.max(wall.w / cf.w, wall.h / cf.h), bw = Math.min(cf.w, wall.w / fill), bh = Math.min(cf.h, wall.h / fill), band = { x: (cf.w - bw) / 2, y: (cf.h - bh) / 2, w: bw, h: bh };
    var cellW = wall.w / B.cols, cellH = wall.h / B.rows; this.bricks = [];
    for (var r = 0; r < B.rows; r++) for (var c = 0; c < B.cols; c++) {
      var br = { x: cellW * c + B.gap / 2, y: cellH * r + B.gap / 2, w: cellW - B.gap, h: cellH - B.gap };
      var sr = { x: band.x + band.w * br.x / wall.w, y: band.y + band.h * br.y / wall.h, w: band.w * br.w / wall.w, h: band.h * br.h / wall.h };
      var home = { x: cf.x + sr.x, y: cf.y + sr.y, w: sr.w, h: sr.h };
      var b = { sr: sr, home: home, wx: wall.x + br.x + br.w / 2, wy: wall.y + br.y + br.h / 2, w: br.w, h: br.h, homeScale: home.w / br.w, x: home.x + home.w / 2, y: home.y + home.h / 2, s: home.w / br.w, a: 1, alive: true };
      this.tween(b, 'x', b.wx, B.transform, EIO); this.tween(b, 'y', b.wy, B.transform, EIO); this.tween(b, 's', 1, B.transform, EIO);
      this.bricks.push(b);
    }
    this.srcScale = { x: cw / cf.w, y: ch / cf.h }; this.remaining = this.bricks.length; this.cardOver = null;
    this.after(B.transform, function () { self.paddle = { x: self.W / 2, w: B.paddleW }; self.balls = [self.newBall()]; self.lifeA = 1; self.countdown(3, function () { self.launch() }) });
  };
  Game.prototype.newBall = function () { return { x: this.paddle.x, y: this.paddleY - B.paddleH / 2 - B.ball / 2, vx: 0, vy: 0, held: true } };
  Game.prototype.countdown = function (n, done) {
    var self = this; this.stage = 'countdown'; this.labels = this.labels || [];
    for (var i = 0; i < n; i++) (function (num, d) { self.after(d, function () { var L = { text: String(num), a: 1, s: 1 }; self.labels.push(L); self.tween(L, 'a', 0, B.count); self.tween(L, 's', 1.4, B.count); self.after(B.count, function () { self.labels.splice(self.labels.indexOf(L), 1) }) }) })(n - i, i * B.count);
    this.after(n * B.count, done);
  };
  Game.prototype.launch = function () { var b = this.balls[0]; if (!b) return; this.stage = 'playing'; var ang = B.maxBounce / 4 * (Math.random() < 0.5 ? 1 : -1); b.held = false; b.vx = Math.sin(ang) * this.speed; b.vy = -Math.cos(ang) * this.speed };
  Game.prototype.tickBreakout = function (dt) {
    var self = this; if (!this.balls) return;
    this.balls.forEach(function (b) { if (b.held) { b.x = self.paddle.x } });
    if (this.stage !== 'playing') return;
    var R = B.ball / 2, top = this.play.y, floor = this.play.y + this.play.h;
    this.balls.forEach(function (b) {
      var n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4)), h = dt / n;
      for (var k = 0; k < n; k++) {
        b.x += b.vx * h; b.y += b.vy * h;
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) } if (b.x > self.W - R) { b.x = self.W - R; b.vx = -Math.abs(b.vx) } if (b.y < top + R) { b.y = top + R; b.vy = Math.abs(b.vy) }
        var p = self.paddle, pl = p.x - p.w / 2, pt = self.paddleY - B.paddleH / 2;
        if (b.vy > 0 && b.y + R >= pt && b.y - R <= pt + B.paddleH && b.x >= pl - R && b.x <= pl + p.w + R) {
          var off = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2))), ang = off * B.maxBounce; b.vx = Math.sin(ang) * self.speed; b.vy = -Math.cos(ang) * self.speed; b.y = pt - R;
        }
        for (var i = 0; i < self.bricks.length; i++) {
          var br = self.bricks[i]; if (!br.alive) continue;
          var l = br.wx - br.w / 2, t = br.wy - br.h / 2, cx = Math.max(l, Math.min(b.x, l + br.w)), cy = Math.max(t, Math.min(b.y, t + br.h)), dx = b.x - cx, dy = b.y - cy;
          if (dx * dx + dy * dy > R * R) continue;
          var ox = Math.min(b.x + R - l, l + br.w - (b.x - R)), oy = Math.min(b.y + R - t, t + br.h - (b.y - R));
          if (ox < oy) { b.vx = b.x < br.wx ? -Math.abs(b.vx) : Math.abs(b.vx) } else { b.vy = b.y < br.wy ? -Math.abs(b.vy) : Math.abs(b.vy) }
          self.breakBrick(br); break;
        }
      }
      var sp = Math.hypot(b.vx, b.vy); if (sp > 0 && Math.abs(sp - self.speed) > B.tol) { b.vx *= self.speed / sp; b.vy *= self.speed / sp }
      sp = Math.hypot(b.vx, b.vy); if (sp > 0 && Math.abs(b.vy) / sp < B.minV) { var vy = B.restV * (b.vy < 0 ? -1 : 1), vx = Math.sqrt(Math.max(0, 1 - vy * vy)) * (b.vx < 0 ? -1 : 1); b.vx = vx * sp; b.vy = vy * sp }
    });
    if (this.stage !== 'playing') return;
    var alive = this.balls.filter(function (b) { return b.y <= floor + B.ball });
    if (alive.length !== this.balls.length) { this.balls = alive; if (!alive.length) this.loseLife() }
  };
  Game.prototype.breakBrick = function (br) {
    br.alive = false; this.remaining--;
    if (this.remaining > 0) { br.a = 0; this.frags.push({ img: this.cardImg, sr: br.sr, x: br.wx, y: br.wy, w: br.w, h: br.h, vx: rnd(-B.fragSpeed, B.fragSpeed), vy: -rnd(0, B.fragSpeed), rot: 0, av: rnd(-4, 4), age: 0, life: B.fragLife, a: 1 }); return }
    br.a = 0; var n = B.finalGrid, pw = br.w / n, ph = br.h / n;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var x = br.wx - br.w / 2 + pw * (c + .5), y = br.wy - br.h / 2 + ph * (r + .5), dx = x - br.wx, dy = -(y - br.wy), d = Math.hypot(dx, dy), sp = rnd(B.finalSpeed * .6, B.finalSpeed), vx, vy;
      if (d > 1) { vx = dx / d * sp; vy = dy / d * sp + B.finalLift } else { var a = rnd(0, Math.PI * 2); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp + B.finalLift }
      this.frags.push({ img: this.cardImg, sr: { x: br.sr.x + br.sr.w / n * c, y: br.sr.y + br.sr.h / n * r, w: br.sr.w / n, h: br.sr.h / n }, x: x, y: y, w: pw, h: ph, vx: vx, vy: -vy, rot: 0, av: rnd(-8, 8), age: 0, life: B.finalLife, a: 1 });
    }
    this.clearWall();
  };
  Game.prototype.clearWall = function () { var self = this; this.stage = 'finishing'; this.balls = []; this.paddle = null; this.after(B.clearDelay, function () { self.showClear(self.stageTitle()) }) };
  Game.prototype.loseLife = function () {
    var self = this; this.lives--; if (this.lives <= 0) return this.finish('failed');
    this.stage = 'reloading'; this.balls = [this.newBall()]; var L = { text: '1', a: 1, s: 1 }; this.labels.push(L);
    this.after(B.reload, function () { self.labels.splice(self.labels.indexOf(L), 1); self.launch() });
  };
  Game.prototype.stageTitle = function () { return this.mode === 'boss' ? (this.lives >= B.lives ? '퍼펙트 클리어!' : '보스전 클리어!') : '스테이지 ' + (this.stageIndex + 1) + ' 완료!' };
  Game.prototype.showClear = function (title) {
    var self = this, next = this.mode === 'breakout' ? (this.opt.nextStage || 'none') : 'none', box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;opacity:0;transition:opacity ' + VIEW.clearFade + 's;pointer-events:auto';
    box.innerHTML = '<div style="font:var(--font-displayXlg,700 40px/48px Pretendard,sans-serif);color:' + this.textB + ';margin-bottom:' + VIEW.titleGap + 'px">' + title + '</div>';
    if (next !== 'none') {
      var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:' + VIEW.btnGap + 'px';
      function btn(t, bg, fg, border) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'width:' + VIEW.btnW + 'px;height:' + VIEW.btnH + 'px;border-radius:' + VIEW.btnH / 2 + 'px;font:600 16px Pretendard,sans-serif;cursor:pointer;background:' + bg + ';color:' + fg + ';border:' + (border ? '1.5px solid ' + fg : '0'); return b }
      var stop = btn('그만하기', 'transparent', this.textP, true), go = btn(next === 'boss' ? '????' : '다음 스테이지', next === 'boss' ? this.danger : this.brand, this.dim);
      stop.setAttribute('data-press', '그만하기 → 카드로 재조립'); go.setAttribute('data-press', next === 'boss' ? '???? → 보스전' : '다음 스테이지');
      row.appendChild(stop); row.appendChild(go); box.appendChild(row);
      if (next === 'boss') try { go.animate(VIEW.teaseA.map(function (a, i) { return { transform: 'rotate(' + a + 'rad)', offset: VIEW.teaseT[i] } }), { duration: VIEW.tease * 1000, iterations: Infinity }) } catch (e) {}
      function choose(w) { stop.disabled = go.disabled = true; box.style.opacity = 0; setTimeout(function () { box.remove() }, VIEW.clearFade * 1000); self.reassemble('cleared', w) }
      stop.addEventListener('click', function (e) { e.stopPropagation(); choose(false) }); go.addEventListener('click', function (e) { e.stopPropagation(); choose(true) });
    }
    this.ui.appendChild(box); requestAnimationFrame(function () { box.style.opacity = 1 });
    if (next === 'none') setTimeout(function () { box.style.opacity = 0; setTimeout(function () { box.remove() }, VIEW.clearFade * 1000); self.mode === 'boss' ? self.bossReturn('cleared') : self.reassemble('cleared', false) }, VIEW.clearHold * 1000);
  };
  Game.prototype.quit = function () { if (this.stage === 'finishing' || this.quitting) return; this.quitting = true; this.finish('quit') };
  Game.prototype.finish = function (verdict) { this.stage = 'finishing'; this.timers = []; this.labels = []; if (this.mode === 'boss') return this.bossReturn(verdict); this.balls = []; this.paddle = null; this.reassemble(verdict, false) };
  Game.prototype.reassemble = function (verdict, next) {
    var self = this; this.exitBtn.style.opacity = 0; this.tween(this, 'lifeA', 0, 0.2);
    this.bricks.forEach(function (b) { self.tweens = self.tweens.filter(function (w) { return w.o !== b }); var hx = b.home.x + b.home.w / 2, hy = b.home.y + b.home.h / 2; self.tween(b, 'x', hx, B.reassemble, EIO); self.tween(b, 'y', hy, B.reassemble, EIO); self.tween(b, 's', b.homeScale, B.reassemble, EIO); self.tween(b, 'a', 1, B.reassemble / 2) });
    this.after(B.reassemble, function () { self.cardOver = { a: 0 }; self.tween(self.cardOver, 'a', 1, B.restore); self.after(B.restore, function () {
      self.bricks = []; if (next) { self.mode = 'boss-wait'; self.back = null; self.frags = []; self.startBoss() } else self.end(self.opt.onFinished) }) });
  };

  /* ───── 보스전 ───── */
  Game.prototype.startBoss = function () {
    var self = this; this.mode = 'boss'; this.stage = 'transforming'; this.lives = this.lives == null ? B.lives : this.lives; this.cardOver = null;
    var top = this.play.y, bottom = this.H - SAFE_BOTTOM, d = Math.max(0, Math.min(this.play.w * S.wRatio, this.play.h * S.hRatio));
    this.bossFrame = { x: (this.W - d) / 2, y: top + B.edge, w: d, h: d }; this.sway = Math.max(0, (this.W - d) / 2 - S.bossEdge);
    this.hpBar = { x: S.bossEdge, y: top + (B.edge - 6) / 2, w: Math.max(0, this.W - S.bossEdge - B.exit), h: 6 };
    var pt = this.bossFrame.y + d + S.clearance + S.player / 2, pb = bottom - S.playerBottom - S.player / 2;
    this.playerArea = { x: S.player / 2, y: Math.min(pt, pb), w: this.W - S.player, h: Math.max(0, pb - pt) };
    this.hp = S.hp; this.elapsed = 0; this.shots = []; this.bullets = []; this.nextShot = 0; this.nextBarrage = 1e9;
    var cf = this.cardFrame, bossSrc = this.opt.faceImg ? null : snapshot(this.card);
    this.bossImg = circleImg(this.opt.faceImg || null, d, this.danger); if (bossSrc) { var g = this.bossImg.getContext('2d'); g.save(); g.globalCompositeOperation = 'source-atop'; g.drawImage(bossSrc, 0, 0, this.bossImg.width / 2, this.bossImg.height / 2); g.restore() }
    this.ballImg = circleImg(this.opt.ballImg || null, S.player, this.brand);
    this.back = { c: backdrop(this.opt.faceImg || snapshot(this.card), this.W, this.H, this.dim), a: 0 }; this.tween(this.back, 'a', 1, B.backdropIn, EI);
    this.boss = { x: cf.x + cf.w / 2, y: cf.y + cf.h / 2, s: S.arrival, a: 0, glow: 0, flash: 0, rot: 0 };
    this.tween(this.boss, 'x', this.bossFrame.x + d / 2, S.transform, EIO); this.tween(this.boss, 'y', this.bossFrame.y + d / 2, S.transform, EIO); this.tween(this.boss, 's', 1, S.transform, EO); this.tween(this.boss, 'a', 1, S.transform);
    this.crackPaths = []; for (var i = 0; i < S.cracks; i++) this.crackPaths.push({ pts: this.crackPath(rnd(0, Math.PI * 2)), a: 0 }); this.deathCracks = [];
    this.alert = { a: 0 }; for (var j = 0; j < S.alertN; j++) { this.tween(this.alert, 'a', S.alertPeak, S.alertDur / 2, LIN, j * S.alertDur); this.tween(this.alert, 'a', S.alertTrough, S.alertDur / 2, LIN, j * S.alertDur + S.alertDur / 2) }
    this.tween(this.alert, 'a', 0, S.alertOut, LIN, S.alertN * S.alertDur);
    this.vig = { a: 0 }; this.flashL = { a: 0 }; this.cam = { amp: 0, until: 0 };
    this.after(S.transform, function () { self.player = { x: self.W / 2, y: self.playerArea.y + self.playerArea.h, inv: 0 }; self.lifeA = 1; self.hudA = 0; self.tween(self, 'hudA', 1, 0.2); self.countdown(3, function () { self.stage = 'playing'; self.nextBarrage = self.elapsed + S.every }) });
    if (this.cv.style.opacity !== '1') this.begin(); this.exitBtn.style.opacity = 1;
  };
  Game.prototype.crackPath = function (ang) { var r = this.bossFrame.w / 2, pts = [[0, 0]], a = ang; for (var i = 1; i <= S.crackSeg; i++) { a += rnd(-S.crackJit, S.crackJit); var rr = r * S.crackOuter * i / S.crackSeg; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]) } return pts };
  Game.prototype.ratio = function () { return Math.max(0, this.hp) / S.hp };
  Game.prototype.tickBoss = function (dt) {
    var self = this; if (this.stage !== 'playing') return; this.elapsed += dt;
    var bf = this.bossFrame, cx = bf.x + bf.w / 2, by = bf.y + bf.h / 2, ph, x, y;
    if (this.ratio() > S.erratic) { ph = this.elapsed / S.fig8 * 2 * Math.PI; x = cx + Math.sin(ph) * this.sway; y = by + Math.abs(Math.sin(ph * 2)) * S.vSway }
    else { ph = this.elapsed / S.fast * 2 * Math.PI; x = cx + (Math.sin(ph) * .7 + Math.sin(ph * 2.3 + 1.1) * .3) * this.sway; y = by + Math.abs(Math.sin(ph * 1.7)) * S.vSway }
    this.boss.x = x; this.boss.y = y;
    var R = bf.w / 2;
    this.shots = this.shots.filter(function (s) { s.y -= S.shotSpeed * dt; if (Math.hypot(s.x - self.boss.x, s.y - self.boss.y) <= R + S.shotH / 2) { self.damage(); return false } return s.y > self.play.y - 48 });
    if (this.stage !== 'playing') return;
    this.bullets = this.bullets.filter(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; return b.x > -48 && b.x < self.W + 48 && b.y > self.play.y - 48 && b.y < self.H + 48 });
    if (this.elapsed >= this.nextShot && this.player) { this.nextShot = this.elapsed + S.shotEvery; this.shots.push({ x: this.player.x, y: this.player.y - S.player / 2 }) }
    if (this.elapsed >= this.nextBarrage && !this.tele) {
      this.nextBarrage = this.elapsed + S.minEvery + (S.every - S.minEvery) * this.ratio();
      var kinds = ['spread', 'aimed', 'ring'].filter(function (k) { return k !== self.lastKind }), kind = kinds[Math.floor(Math.random() * kinds.length)]; this.lastKind = kind;
      this.tele = true; this.tween(this.boss, 's', S.teleCrouch, S.tele / 2, EIO); this.tween(this.boss, 's', S.teleSwell, S.tele / 2, EIO, S.tele / 2);
      this.after(S.tele, function () { self.tele = false; if (self.stage !== 'playing') return; self.fire(kind); self.tween(self.boss, 's', 1, S.teleSettle, EIO) });
    }
    if (this.player) {
      var pl = this.player, hitR = S.player * S.hitRatio + S.bulletR;
      if (this.elapsed >= pl.inv && this.bullets.some(function (b) { return Math.hypot(b.x - pl.x, b.y - pl.y) <= hitR })) this.playerHit();
    }
  };
  Game.prototype.fire = function (kind) {
    var self = this, o = { x: this.boss.x, y: this.boss.y }, sp = S.fast2 - (S.fast2 - S.slow) * this.ratio(), i;
    function shoot(a) { self.bullets.push({ x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: -Math.sin(a) * sp }) }
    if (kind === 'spread') for (i = 0; i < S.spreadN; i++) shoot(-Math.PI / 2 + (i / (S.spreadN - 1) * 2 - 1) * S.spreadHalf);
    else if (kind === 'aimed') { var base = Math.atan2(-(this.player.y - o.y), this.player.x - o.x); for (i = 0; i < S.aimedN; i++) shoot(base + (i - (S.aimedN - 1) / 2) * S.aimedSpread) }
    else { var st = rnd(0, Math.PI * 2); for (i = 0; i < S.ringN; i++) shoot(st + 2 * Math.PI * i / S.ringN) }
  };
  Game.prototype.damage = function () {
    if (this.stage !== 'playing') return; this.hp--; this.boss.flash = 1; this.tween(this.boss, 'flash', 0, S.hitFlash);
    var lost = Math.floor((1 - this.ratio()) * S.cracks), self = this; this.crackPaths.forEach(function (c, i) { if (i < lost && c.a === 0) self.tween(c, 'a', 1, S.crackFade) });
    if (this.hp <= 0) this.bossDeath();
  };
  Game.prototype.playerHit = function () {
    var self = this, pl = this.player; this.lives--; pl.inv = this.elapsed + S.invuln;
    this.bullets = this.bullets.filter(function (b) { return Math.hypot(b.x - pl.x, b.y - pl.y) > S.clearR });
    this.cam = { amp: S.shake, start: this.t, dur: S.shakeDur }; this.tween(this.vig, 'a', S.vig, S.vigUp); this.tween(this.vig, 'a', 0, S.vigDown, LIN, S.vigUp);
    if (this.lives <= 0) { this.player = null; this.finish('failed') }
  };
  Game.prototype.bossDeath = function () {
    var self = this; this.stage = 'finishing'; this.shots = []; this.bullets = []; this.player = null; this.boss.s = 1; this.timers = [];
    this.crackPaths.forEach(function (c) { c.a = 1 });
    var n = Math.max(1, Math.floor(S.deathDur / S.deathEvery)); for (var i = 0; i < n; i++) this.after(S.deathEvery * i, function () { self.deathCracks.push(self.crackPath(rnd(0, Math.PI * 2))) });
    this.dying = { start: this.t, bx: this.boss.x, by: this.boss.y }; this.tween(this.boss, 'glow', S.deathGlow, S.deathDur);
    this.after(S.deathDur, function () {
      self.dying = null; var b = self.boss, d = self.bossFrame.w, n2 = S.grid, pw = d / n2, src = self.bossImg; b.a = 0;
      for (var r = 0; r < n2; r++) for (var c = 0; c < n2; c++) {
        var x = b.x - d / 2 + pw * (c + .5), y = b.y - d / 2 + pw * (r + .5), dx = x - b.x, dy = -(y - b.y), dd = Math.hypot(dx, dy), sp = rnd(S.fragSpeed * .6, S.fragSpeed), vx, vy;
        if (dd > 1) { vx = dx / dd * sp; vy = dy / dd * sp + S.fragLift } else { var a = rnd(0, Math.PI * 2); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp + S.fragLift }
        self.frags.push({ img: src, sr: { x: src.width / n2 * c / 2, y: src.height / n2 * r / 2, w: src.width / n2 / 2, h: src.height / n2 / 2 }, scale: 2, x: x, y: y, w: pw, h: pw, vx: vx, vy: -vy, rot: 0, av: rnd(-8, 8), age: 0, life: S.fragLife, a: 1 });
      }
      self.tween(self.flashL, 'a', S.flash, S.flashUp); self.tween(self.flashL, 'a', 0, S.flashDown, LIN, S.flashUp);
      self.after(S.afterglow, function () { self.showClear(self.stageTitle()) });
    });
  };
  Game.prototype.bossReturn = function (verdict) {
    var self = this, cf = this.cardFrame; this.exitBtn.style.opacity = 0; this.tween(this, 'hudA', 0, 0.2); this.tween(this, 'lifeA', 0, 0.2); this.shots = []; this.bullets = []; this.player = null; this.dying = null;
    if (this.boss.a > 0) { this.tweens = this.tweens.filter(function (w) { return w.o !== self.boss }); this.boss.rot = 0; this.tween(this.boss, 'x', cf.x + cf.w / 2, S.reassemble, EIO); this.tween(this.boss, 'y', cf.y + cf.h / 2, S.reassemble, EIO); this.tween(this.boss, 's', S.arrival, S.reassemble, EI); this.tween(this.boss, 'a', 0, S.reassemble) }
    this.after(S.reassemble, function () { self.end(self.opt.onFinished) });
  };

  /* ───── 그리기 ───── */
  Game.prototype.draw = function () {
    var g = this.g, k = this.k, self = this; g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.fillStyle = this.dim; g.fillRect(0, 0, this.W, this.H);
    var sx = 0, sy = 0; if (this.cam && this.cam.amp && this.t - this.cam.start < this.cam.dur) { var m = this.cam.amp * (1 - (this.t - this.cam.start) / this.cam.dur); sx = rnd(-m, m); sy = rnd(-m, m) }
    g.translate(sx, sy);
    if (this.back && this.back.a > 0) { g.globalAlpha = this.back.a; g.drawImage(this.back.c, 0, 0, this.W, this.H); g.globalAlpha = 1 }
    if (this.bricks) this.bricks.forEach(function (b) { if (b.a <= 0) return; var w = b.w * b.s, h = b.h * b.s; g.globalAlpha = b.a; g.drawImage(self.cardImg, b.sr.x * self.srcScale.x, b.sr.y * self.srcScale.y, b.sr.w * self.srcScale.x, b.sr.h * self.srcScale.y, b.x - w / 2, b.y - h / 2, w, h) });
    g.globalAlpha = 1;
    this.frags.forEach(function (f) { g.save(); g.globalAlpha = f.a; g.translate(f.x, f.y); g.rotate(f.rot);
      if (f.scale) g.drawImage(f.img, f.sr.x * f.scale, f.sr.y * f.scale, f.sr.w * f.scale, f.sr.h * f.scale, -f.w / 2, -f.h / 2, f.w, f.h);
      else g.drawImage(f.img, f.sr.x * self.srcScale.x, f.sr.y * self.srcScale.y, f.sr.w * self.srcScale.x, f.sr.h * self.srcScale.y, -f.w / 2, -f.h / 2, f.w, f.h); g.restore() });
    if (this.cardOver) { var cf = this.cardFrame; g.globalAlpha = this.cardOver.a; g.drawImage(this.cardImg, cf.x, cf.y, cf.w, cf.h); g.globalAlpha = 1 }
    if (this.paddle) { var p = this.paddle, y = this.paddleY - B.paddleH / 2; g.fillStyle = this.brand; g.beginPath(); g.roundRect ? g.roundRect(p.x - p.w / 2, y, p.w, B.paddleH, B.paddleH / 2) : g.rect(p.x - p.w / 2, y, p.w, B.paddleH); g.fill() }
    if (this.balls) { var bi = this.ballC || (this.ballC = circleImg(this.opt.ballImg || null, B.ball, this.brand)); this.balls.forEach(function (b) { g.drawImage(bi, b.x - B.ball / 2, b.y - B.ball / 2, B.ball, B.ball); g.strokeStyle = self.textP; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, B.ball / 2 - 1, 0, Math.PI * 2); g.stroke() }) }
    if (this.mode === 'boss' && this.boss) this.drawBoss(g);
    if (this.lifeA > 0) { var li = this.lifeC || (this.lifeC = circleImg(this.opt.ballImg || null, 35, this.brand)); for (var i = 0; i < B.lives; i++) { g.globalAlpha = this.lifeA * (i < this.lives ? 1 : 0.22); g.drawImage(li, B.lifeInset + (35 + 2) * i, this.play.y + this.play.h - B.lifeInset - 35, 35, 35) } g.globalAlpha = 1 }
    g.setTransform(k, 0, 0, k, 0, 0);
    if (this.alert && this.alert.a > 0) { var gr = g.createRadialGradient(this.W / 2, this.H / 2, this.H * .25, this.W / 2, this.H / 2, this.H * .72); gr.addColorStop(0, 'rgba(248,113,113,0)'); gr.addColorStop(1, this.danger); g.globalAlpha = this.alert.a; g.fillStyle = gr; g.fillRect(0, 0, this.W, this.H) }
    if (this.vig && this.vig.a > 0) { var gv = g.createRadialGradient(this.W / 2, this.H / 2, this.H * .3, this.W / 2, this.H / 2, this.H * .72); gv.addColorStop(0, 'rgba(248,113,113,0)'); gv.addColorStop(1, this.danger); g.globalAlpha = this.vig.a; g.fillStyle = gv; g.fillRect(0, 0, this.W, this.H) }
    if (this.flashL && this.flashL.a > 0) { g.globalAlpha = this.flashL.a; g.fillStyle = this.textP; g.fillRect(0, 0, this.W, this.H) }
    g.globalAlpha = 1;
    (this.labels || []).forEach(function (L) { g.save(); g.globalAlpha = L.a; g.translate(self.W / 2, self.H / 2); g.scale(L.s, L.s); g.fillStyle = self.textP; g.font = '700 90px Pretendard,-apple-system,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.text, 0, 0); g.restore() });
  };
  Game.prototype.drawBoss = function (g) {
    var self = this, b = this.boss, d = this.bossFrame.w, x = b.x, y = b.y;
    if (this.dying) { var pr = Math.min(1, (this.t - this.dying.start) / S.deathDur), a = S.deathShake * pr; x = this.dying.bx + rnd(-a, a); y = this.dying.by + rnd(-a, a) }
    if (b.a > 0) {
      g.save(); g.globalAlpha = b.a; g.translate(x, y); g.scale(b.s, b.s);
      g.drawImage(this.bossImg, -d / 2, -d / 2, d, d);
      g.lineWidth = S.border; g.strokeStyle = this.textP; g.beginPath(); g.arc(0, 0, d / 2 - S.border / 2, 0, Math.PI * 2); g.stroke();
      if (b.glow > 0 || b.flash > 0) { g.globalAlpha = b.a * Math.max(b.glow, b.flash); g.fillStyle = this.textP; g.beginPath(); g.arc(0, 0, d / 2, 0, Math.PI * 2); g.fill(); g.globalAlpha = b.a }
      g.strokeStyle = this.textP; g.lineWidth = S.crackW; g.lineCap = g.lineJoin = 'round';
      this.crackPaths.concat((this.deathCracks || []).map(function (p) { return { pts: p, a: 1 } })).forEach(function (c) { if (c.a <= 0) return; g.globalAlpha = b.a * c.a; g.beginPath(); c.pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]) }); g.stroke() });
      g.restore();
    }
    if (this.hudA > 0) { var h = this.hpBar; g.globalAlpha = this.hudA; g.fillStyle = 'rgba(245,245,245,.2)'; g.fillRect(h.x, h.y, h.w, h.h); g.fillStyle = this.danger; g.fillRect(h.x, h.y, h.w * this.ratio(), h.h); g.globalAlpha = 1 }
    g.fillStyle = this.textB; this.shots.forEach(function (s) { g.fillRect(s.x - S.shotW / 2, s.y - S.shotH / 2, S.shotW, S.shotH) });
    this.bullets.forEach(function (bl) { var gr = g.createRadialGradient(bl.x, bl.y, S.bulletR, bl.x, bl.y, S.bulletR + S.glow); gr.addColorStop(0, 'rgba(248,113,113,.7)'); gr.addColorStop(1, 'rgba(248,113,113,0)'); g.fillStyle = gr; g.beginPath(); g.arc(bl.x, bl.y, S.bulletR + S.glow, 0, Math.PI * 2); g.fill();
      g.fillStyle = self.dim; g.beginPath(); g.arc(bl.x, bl.y, S.bulletR, 0, Math.PI * 2); g.fill(); g.fillStyle = self.danger; g.beginPath(); g.arc(bl.x, bl.y, S.bulletR - 1.5, 0, Math.PI * 2); g.fill() });
    if (this.player) { var pl = this.player, blinking = this.elapsed < pl.inv && Math.floor((pl.inv - this.elapsed) / S.blink) % 2 === 0; if (!blinking) g.drawImage(this.ballImg, pl.x - S.player / 2, pl.y - S.player / 2, S.player, S.player) }
  };

  function start(P, card, opt) {
    opt = opt || {}; if (P.__c8game) return P.__c8game; var game = new Game(P, card, opt); P.__c8game = game;
    var done = opt.onFinished; opt.onFinished = function () { P.__c8game = null; if (done) done() };
    Promise.all([loadImg(opt.face), loadImg(opt.ball)]).then(function (im) {
      opt.faceImg = im[0]; opt.ballImg = im[1];
      if (opt.mode === 'boss') { game.startBoss() } else { game.startBreakout(0); game.begin() }
    });
    return game;
  }
  window.C8CardGame = { start: start, _game: function (P) { return P.__c8game } };
})();

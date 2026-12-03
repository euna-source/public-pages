/* 키워드 떨어짐(Shuffle!) 움직임 — 웹 코드를 그대로 옮김(c8c-web fc07828 · 읽기만)
 *   src/components/FallingKeywords/physics.ts           (물리 전부: 1/240초 × 4 = 1/60초 고정 간격 · 중력 2900 · 반발 0.3 · 마찰 0.42 …)
 *   src/components/FallingKeywords/board.ts             (칩·쉐입 크기 · 쉐입 수 · 색 순서 · 섞기 · 눌림(스쿼시) 4.5Hz/τ0.22)
 *   src/components/FallingKeywords/shapes.ts            (쉐입 8종 + 정원 — 윤곽 점·충돌 원 다발 값 그대로 · 아래 SHAPES)
 *   src/components/FallingKeywords/useFallingKeywords.ts (주사율과 무관한 고정 간격 루프 · 한 번에 최대 3프레임 · 칩은 멎은 뒤부터 눌림)
 *   src/components/FallingKeywords/refreshButton.ts      (다시 추천받기 버튼 74px · #20ef35)
 *   src/components/FallingKeywords/FallingKeywords.tsx   (팔레트 7색)
 *   src/pages/discovery/keywords/index.tsx               (버튼 누름 → 터짐 → 끝나면 새 판 · 칩 누름 → 딥링크)
 * 쓰는 화면: web-discovery-keywords.html. 화면에 그려 둔 칩·쉐입은 «다 쌓여 멎은 모습» 예시라, 이 부품이 그 글자들로 판을 새로 깔고 떨어뜨린다.
 * 누르는 곳: 판 빈 자리 = 다시 재생(⌥ = 버튼 누른 것과 같은 터짐) · 다시 추천받기 버튼 = 터짐 → 새 판 · 칩 = 다 쌓인 뒤 딥링크 이동(웹 코드에 눌림 모양 없음).
 * 동작 줄이기(prefers-reduced-motion)면 판을 깔지 않고 화면에 그려 둔 멎은 모습 그대로 둔다.
 */
(function () {
  if (window.__C8WebKeywordsFall) return; window.__C8WebKeywordsFall = 1;
  var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  if (RM) return;

  var NS = 'http://www.w3.org/2000/svg';
  // physics.ts:30~68
  var SUBSTEP = 1 / 240, SUBSTEPS = 4, FRAME = SUBSTEP * SUBSTEPS;
  var STILL_MOVE = 0.55, STILL_FRAMES = 26, QUIET_MOVE = 3, QUIET_FRAMES = 6, FORCE_SLEEP_AFTER_SPAWN = 240;
  var WAKE_SPEED = 200, WAKE_PEN = 1.5, SPAWN_CLEAR = 6, IMPACT_GAP = 7, IMPACT_FULL = 620, MAX_IMPACTS = 8;
  var BURST_MARGIN = 340, BURST_MAX = 150;
  // physics.ts:93~102 DEFAULT_PHYSICS_CONFIG
  var CFG = { gravity: 2900, restitution: 0.3, friction: 0.42, slop: 0.6, restitutionCutoff: 70, impactThreshold: 170, solverIterations: 14, spawnGapFrames: 5 };
  // board.ts:22~61
  var FONT = "Pretendard, 'Apple SD Gothic Neo', sans-serif", CHIP_FS = 15.5, CHIP_FW = 700, CHIP_PAD = 24, CHIP_H = 38, CHIP_BASE_Y = 5.6;
  var SHAPE_RATIO = 0.7, MIN_SHAPES = 8, SCALE_MIN = 0.6, SCALE_MAX = 1.02;
  var SQ_HZ = 4.5, SQ_TAU = 0.22, SQ_WINDOW = 0.9, SQ_SHAPE = 0.18, SQ_CHIP = 0.14;
  // useFallingKeywords.ts:17~19
  var MAX_FRAMES_PER_PAINT = 3, MAX_ELAPSED = 0.1;
  // refreshButton.ts:9~15
  var BTN_SIZE = 74, BTN_COLOR = '#20ef35', BTN_ICON_COLOR = '#181818';
  // FallingKeywords.tsx:13~21
  var PALETTE = [['#e86554', '#000000'], ['#748ceb', '#000000'], ['#25d579', '#000000'], ['#de91b5', '#000000'], ['#f9854c', '#000000'], ['#eaf224', '#000000'], ['#97ccf5', '#000000']];
  // shapes.ts:38~962 — p = 윤곽 [x,y…] · c = 충돌 원 [x,y,r…] · r = 세로/가로 비 (100×100 정규화)
  var SHAPES = {"squircle":{"p":[50,0,49.98,6.58,49.77,13.34,49.1,20.34,47.58,27.47,44.73,34.32,40.26,40.26,34.32,44.73,27.47,47.58,20.34,49.1,13.34,49.77,6.58,49.98,0,50,-6.58,49.98,-13.34,49.77,-20.34,49.1,-27.47,47.58,-34.32,44.73,-40.26,40.26,-44.73,34.32,-47.58,27.47,-49.1,20.34,-49.77,13.34,-49.98,6.58,-50,0,-49.98,-6.58,-49.77,-13.34,-49.1,-20.34,-47.58,-27.47,-44.73,-34.32,-40.26,-40.26,-34.32,-44.73,-27.47,-47.58,-20.34,-49.1,-13.34,-49.77,-6.58,-49.98,0,-50,6.58,-49.98,13.34,-49.77,20.34,-49.1,27.47,-47.58,34.32,-44.73,40.26,-40.26,44.73,-34.32,47.58,-27.47,49.1,-20.34,49.77,-13.34,49.98,-6.58],"c":[0,0,50.01,-33,-33,11.31,33,-33,10.82,-34,32,10.82,34,31,10.63,-17,-42,9,16,-42,9,-42,-18,9,-42,16,9,41,-18,8.94,20,40,8.94,-18,41,8.94],"r":1.0},"wobble":{"p":[50,0,49.59,4.88,48.36,9.62,46.39,14.07,43.83,18.15,40.89,21.85,37.76,25.23,34.61,28.4,31.5,31.5,28.4,34.61,25.23,37.76,21.85,40.89,18.15,43.83,14.07,46.39,9.62,48.36,4.88,49.59,0,50,-4.88,49.59,-9.62,48.36,-14.07,46.39,-18.15,43.83,-21.85,40.89,-25.23,37.76,-28.4,34.61,-31.5,31.5,-34.61,28.4,-37.76,25.23,-40.89,21.85,-43.83,18.15,-46.39,14.07,-48.36,9.62,-49.59,4.88,-50,0,-49.59,-4.88,-48.36,-9.62,-46.39,-14.07,-43.83,-18.15,-40.89,-21.85,-37.76,-25.23,-34.61,-28.4,-31.5,-31.5,-28.4,-34.61,-25.23,-37.76,-21.85,-40.89,-18.15,-43.83,-14.07,-46.39,-9.62,-48.36,-4.88,-49.59,0,-50,4.88,-49.59,9.62,-48.36,14.07,-46.39,18.15,-43.83,21.85,-40.89,25.23,-37.76,28.4,-34.61,31.5,-31.5,34.61,-28.4,37.76,-25.23,40.89,-21.85,43.83,-18.15,46.39,-14.07,48.36,-9.62,49.59,-4.88],"c":[-1,-1,44.55,40,4,9.49,3,40,9.22,-1,-42,9,-42,-3,9,38,-12,8.54,-12,38,8.54,-39,11,8.06,14,-38,7.81,-15,-38,7.62,34,17,7.62,17,34,7.62],"r":1.0},"scallop":{"p":[50,0,49.43,2.59,47.93,5.04,46.01,7.29,44.29,9.42,43.26,11.59,43.07,13.99,43.49,16.7,44.03,19.6,44.11,22.47,43.3,25,41.52,26.96,38.99,28.33,36.21,29.32,33.65,30.3,31.67,31.67,30.3,33.65,29.32,36.21,28.33,38.99,26.96,41.52,25,43.3,22.47,44.11,19.6,44.03,16.7,43.49,13.99,43.07,11.59,43.26,9.42,44.29,7.29,46.01,5.04,47.93,2.59,49.43,0,50,-2.59,49.43,-5.04,47.93,-7.29,46.01,-9.42,44.29,-11.59,43.26,-13.99,43.07,-16.7,43.49,-19.6,44.03,-22.47,44.11,-25,43.3,-26.96,41.52,-28.33,38.99,-29.32,36.21,-30.3,33.65,-31.67,31.67,-33.65,30.3,-36.21,29.32,-38.99,28.33,-41.52,26.96,-43.3,25,-44.11,22.47,-44.03,19.6,-43.49,16.7,-43.07,13.99,-43.26,11.59,-44.29,9.42,-46.01,7.29,-47.93,5.04,-49.43,2.59,-50,0,-49.43,-2.59,-47.93,-5.04,-46.01,-7.29,-44.29,-9.42,-43.26,-11.59,-43.07,-13.99,-43.49,-16.7,-44.03,-19.6,-44.11,-22.47,-43.3,-25,-41.52,-26.96,-38.99,-28.33,-36.21,-29.32,-33.65,-30.3,-31.67,-31.67,-30.3,-33.65,-29.32,-36.21,-28.33,-38.99,-26.96,-41.52,-25,-43.3,-22.47,-44.11,-19.6,-44.03,-16.7,-43.49,-13.99,-43.07,-11.59,-43.26,-9.42,-44.29,-7.29,-46.01,-5.04,-47.93,-2.59,-49.43,0,-50,2.59,-49.43,5.04,-47.93,7.29,-46.01,9.42,-44.29,11.59,-43.26,13.99,-43.07,16.7,-43.49,19.6,-44.03,22.47,-44.11,25,-43.3,26.96,-41.52,28.33,-38.99,29.32,-36.21,30.3,-33.65,31.67,-31.67,33.65,-30.3,36.21,-29.32,38.99,-28.33,41.52,-26.96,43.3,-25,44.11,-22.47,44.03,-19.6,43.49,-16.7,43.07,-13.99,43.26,-11.59,44.29,-9.42,46.01,-7.29,47.93,-5.04,49.43,-2.59],"c":[-1,-1,44.55,35,19,9.22,19,35,9.06,40,-1,9,20,-36,8.94,35,-20,8.94,-21,35,8.94,-1,40,8.94,-36,20,8.6,-21,-36,8.54,-36,-21,8.54,-42,-1,8.49],"r":1.0},"clover":{"p":[50,0,49.8,2.61,49.2,5.17,48.22,7.64,46.9,9.97,45.27,12.13,43.38,14.1,41.29,15.85,39.07,17.39,36.77,18.73,34.45,19.89,32.17,20.89,29.99,21.79,27.96,22.64,26.13,23.52,24.57,24.57,23.52,26.13,22.64,27.96,21.79,29.99,20.89,32.17,19.89,34.45,18.73,36.77,17.39,39.07,15.85,41.29,14.1,43.38,12.13,45.27,9.97,46.9,7.64,48.22,5.17,49.2,2.61,49.8,0,50,-2.61,49.8,-5.17,49.2,-7.64,48.22,-9.97,46.9,-12.13,45.27,-14.1,43.38,-15.85,41.29,-17.39,39.07,-18.73,36.77,-19.89,34.45,-20.89,32.17,-21.79,29.99,-22.64,27.96,-23.52,26.13,-24.57,24.57,-26.13,23.52,-27.96,22.64,-29.99,21.79,-32.17,20.89,-34.45,19.89,-36.77,18.73,-39.07,17.39,-41.29,15.85,-43.38,14.1,-45.27,12.13,-46.9,9.97,-48.22,7.64,-49.2,5.17,-49.8,2.61,-50,0,-49.8,-2.61,-49.2,-5.17,-48.22,-7.64,-46.9,-9.97,-45.27,-12.13,-43.38,-14.1,-41.29,-15.85,-39.07,-17.39,-36.77,-18.73,-34.45,-19.89,-32.17,-20.89,-29.99,-21.79,-27.96,-22.64,-26.13,-23.52,-24.57,-24.57,-23.52,-26.13,-22.64,-27.96,-21.79,-29.99,-20.89,-32.17,-19.89,-34.45,-18.73,-36.77,-17.39,-39.07,-15.85,-41.29,-14.1,-43.38,-12.13,-45.27,-9.97,-46.9,-7.64,-48.22,-5.17,-49.2,-2.61,-49.8,0,-50,2.61,-49.8,5.17,-49.2,7.64,-48.22,9.97,-46.9,12.13,-45.27,14.1,-43.38,15.85,-41.29,17.39,-39.07,18.73,-36.77,19.89,-34.45,20.89,-32.17,21.79,-29.99,22.64,-27.96,23.52,-26.13,24.57,-24.57,26.13,-23.52,27.96,-22.64,29.99,-21.79,32.17,-20.89,34.45,-19.89,36.77,-18.73,39.07,-17.39,41.29,-15.85,43.38,-14.1,45.27,-12.13,46.9,-9.97,48.22,-7.64,49.2,-5.17,49.8,-2.61],"c":[-1,-1,34.66,37,-1,13.04,0,37,13.04,-1,-38,13,-38,-1,13,28,13,7.62,-15,28,7.62,14,28,7.62,28,-15,7.28,-15,-30,7.21,13,-30,7.21,-30,13,7.21],"r":1.0},"blob":{"p":[49.31,-0.66,47.55,4.76,44.94,9.72,41.83,14.17,38.56,18.18,35.38,21.92,32.38,25.61,29.48,29.38,26.45,33.22,23.06,36.94,19.14,40.26,14.67,42.87,9.75,44.53,4.6,45.18,-0.57,44.94,-5.6,44.06,-10.49,42.8,-15.27,41.37,-20.06,39.82,-24.91,38.08,-29.76,35.94,-34.44,33.21,-38.74,29.78,-42.42,25.63,-45.33,20.89,-47.44,15.74,-48.85,10.36,-49.67,4.87,-50,-0.66,-49.86,-6.22,-49.13,-11.75,-47.66,-17.14,-45.27,-22.19,-41.91,-26.64,-37.68,-30.26,-32.85,-32.94,-27.74,-34.74,-22.7,-35.89,-17.94,-36.75,-13.51,-37.67,-9.29,-38.9,-5.05,-40.48,-0.57,-42.25,4.3,-43.86,9.54,-44.95,15.01,-45.18,20.49,-44.38,25.75,-42.55,30.65,-39.8,35.1,-36.33,39.11,-32.3,42.66,-27.82,45.69,-22.94,48.05,-17.68,49.55,-12.1,50,-6.36],"c":[-1,0.82,41.23,29,-27.18,12.04,39,-8.18,11.18,-37,-17.18,10.77,-38,14.82,10.2,12,-36.18,9.85,-41,-1.18,9.06,-28,26.82,8.49,36,7.82,8.06,-25,-28.18,8,11,35.82,7.62,-3,-35.18,7],"r":1.0},"roundsq":{"p":[18,-48,22.69,-47.63,27.27,-46.53,31.62,-44.73,35.63,-42.27,39.21,-39.21,42.27,-35.63,44.73,-31.62,46.53,-27.27,47.63,-22.69,48,-18,48,18,47.63,22.69,46.53,27.27,44.73,31.62,42.27,35.63,39.21,39.21,35.63,42.27,31.62,44.73,27.27,46.53,22.69,47.63,18,48,-18,48,-22.69,47.63,-27.27,46.53,-31.62,44.73,-35.63,42.27,-39.21,39.21,-42.27,35.63,-44.73,31.62,-46.53,27.27,-47.63,22.69,-48,18,-48,-18,-47.63,-22.69,-46.53,-27.27,-44.73,-31.62,-42.27,-35.63,-39.21,-39.21,-35.63,-42.27,-31.62,-44.73,-27.27,-46.53,-22.69,-47.63,-18,-48],"c":[0,0,49,-32,-33,10.82,30,-34,10.63,-34,30,10.63,32,32,10.3,39,-20,8.94,-40,-18,8.94,-20,39,8.94,-17,-40,8.54,40,17,8.54,17,40,8.25,13,-41,8],"r":1.0},"heart":{"p":[0,-23.56,0.01,-23.83,0.11,-24.64,0.37,-25.94,0.87,-27.66,1.66,-29.73,2.8,-32.03,4.33,-34.45,6.25,-36.87,8.57,-39.16,11.28,-41.22,14.33,-42.93,17.68,-44.21,21.25,-44.98,24.97,-45.19,28.74,-44.82,32.48,-43.87,36.07,-42.35,39.43,-40.3,42.45,-37.78,45.06,-34.84,47.17,-31.56,48.73,-28.02,49.68,-24.28,50,-20.43,49.68,-16.53,48.73,-12.63,47.17,-8.76,45.06,-4.97,42.45,-1.27,39.43,2.34,36.07,5.84,32.48,9.25,28.74,12.58,24.97,15.82,21.25,18.99,17.68,22.09,14.33,25.1,11.28,28.02,8.57,30.83,6.25,33.5,4.33,35.98,2.8,38.25,1.66,40.27,0.87,41.98,0.37,43.36,0.11,44.37,0.01,44.98,0,45.19,-0.01,44.98,-0.11,44.37,-0.37,43.36,-0.87,41.98,-1.66,40.27,-2.8,38.25,-4.33,35.98,-6.25,33.5,-8.57,30.83,-11.28,28.02,-14.33,25.1,-17.68,22.09,-21.25,18.99,-24.97,15.82,-28.74,12.58,-32.48,9.25,-36.07,5.84,-39.43,2.34,-42.45,-1.27,-45.06,-4.97,-47.17,-8.76,-48.73,-12.63,-49.68,-16.53,-50,-20.43,-49.68,-24.28,-48.73,-28.02,-47.17,-31.56,-45.06,-34.84,-42.45,-37.78,-39.43,-40.3,-36.07,-42.35,-32.48,-43.87,-28.74,-44.82,-24.97,-45.19,-21.25,-44.98,-17.68,-44.21,-14.33,-42.93,-11.28,-41.22,-8.57,-39.16,-6.25,-36.87,-4.33,-34.45,-2.8,-32.03,-1.66,-29.73,-0.87,-27.66,-0.37,-25.94,-0.11,-24.64,-0.01,-23.83],"c":[-1,-0.19,28.32,29,-25.19,19.1,-29,-26.19,18.38,-31,-3.19,10,29,-2.19,10,8,-27.19,8,-1,27.81,8,-8,-27.19,7.21,-42,-11.19,6.71,40,-9.19,5.83,-14,-37.19,5.66,13,-37.19,5.66],"r":0.96},"bumpcol":{"p":[48,-36,47.8,-34,47.2,-32,46.24,-30,45,-28,43.55,-26,42,-24,40.45,-22,39,-20,37.76,-18,36.8,-16,36.2,-14,36,-12,36.2,-10,36.8,-8,37.76,-6,39,-4,40.45,-2,42,0,43.55,2,45,4,46.24,6,47.2,8,47.8,10,48,12,47.8,14,47.2,16,46.24,18,45,20,43.55,22,42,24,40.45,26,39,28,37.76,30,36.8,32,36.2,34,36,36,36,36,35.77,38.34,35.09,40.59,33.98,42.67,32.49,44.49,30.67,45.98,28.59,47.09,26.34,47.77,24,48,-24,48,-24,48,-26.34,47.77,-28.59,47.09,-30.67,45.98,-32.49,44.49,-33.98,42.67,-35.09,40.59,-35.77,38.34,-36,36,-36,36,-36.2,34,-36.8,32,-37.76,30,-39,28,-40.45,26,-42,24,-43.55,22,-45,20,-46.24,18,-47.2,16,-47.8,14,-48,12,-47.8,10,-47.2,8,-46.24,6,-45,4,-43.55,2,-42,0,-40.45,-2,-39,-4,-37.76,-6,-36.8,-8,-36.2,-10,-36,-12,-36.2,-14,-36.8,-16,-37.76,-18,-39,-20,-40.45,-22,-42,-24,-43.55,-26,-45,-28,-46.24,-30,-47.2,-32,-47.8,-34,-48,-36,-48,-36,-47.77,-38.34,-47.09,-40.59,-45.98,-42.67,-44.49,-44.49,-42.67,-45.98,-40.59,-47.09,-38.34,-47.77,-36,-48,36,-48,36,-48,38.34,-47.77,40.59,-47.09,42.67,-45.98,44.49,-44.49,45.98,-42.67,47.09,-40.59,47.77,-38.34,48,-36],"c":[-1,9,40,-25,-31,18,23,-31,18,-1,-36,12.04,38,12,10.05,-39,12,10,26,36,9.9,-27,36,9.22,29,-11,7.62,-30,-12,7,-15,42,7,13,42,7],"r":1.08},"circle":{"p":[50,0,49.76,4.9,49.04,9.75,47.85,14.51,46.19,19.13,44.1,23.57,41.57,27.78,38.65,31.72,35.36,35.36,31.72,38.65,27.78,41.57,23.57,44.1,19.13,46.19,14.51,47.85,9.75,49.04,4.9,49.76,0,50,-4.9,49.76,-9.75,49.04,-14.51,47.85,-19.13,46.19,-23.57,44.1,-27.78,41.57,-31.72,38.65,-35.36,35.36,-38.65,31.72,-41.57,27.78,-44.1,23.57,-46.19,19.13,-47.85,14.51,-49.04,9.75,-49.76,4.9,-50,0,-49.76,-4.9,-49.04,-9.75,-47.85,-14.51,-46.19,-19.13,-44.1,-23.57,-41.57,-27.78,-38.65,-31.72,-35.36,-35.36,-31.72,-38.65,-27.78,-41.57,-23.57,-44.1,-19.13,-46.19,-14.51,-47.85,-9.75,-49.04,-4.9,-49.76,0,-50,4.9,-49.76,9.75,-49.04,14.51,-47.85,19.13,-46.19,23.57,-44.1,27.78,-41.57,31.72,-38.65,35.36,-35.36,38.65,-31.72,41.57,-27.78,44.1,-23.57,46.19,-19.13,47.85,-14.51,49.04,-9.75,49.76,-4.9],"c":[-1,-1,49.34,39,16,8.06,18,38,8.06,42,-8,8,-7,42,8,31,28,7.81,17,-40,7.62,30,-31,7.62,-43,8,7.62,-31,30,7.62,-20,38,7.62,38,-20,7.28],"r":1.0}};
  var RANDOM_KINDS = ['squircle', 'wobble', 'scallop', 'clover', 'blob', 'roundsq', 'heart', 'bumpcol']; // shapes.ts:950~959
  var BUTTON_KIND = 'circle'; // shapes.ts:962

  function rnd(a, b) { return a + Math.random() * (b - a) }
  function sgn(v) { return v < 0 ? -1 : 1 }
  function normA(a) { return ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI }
  function triples(flat) { var o = []; for (var i = 0; i < flat.length; i += 3) o.push([flat[i], flat[i + 1], flat[i + 2]]); return o }

  // ── physics.ts ──
  function createBody(circles, upright, wallMargin) { // :224~276
    var area = 0, i; for (i = 0; i < circles.length; i++) area += Math.PI * circles[i][2] * circles[i][2] * 0.62;
    var mass = area * 0.0012, inertia = 0, maxR = 0;
    for (i = 0; i < circles.length; i++) { var c = circles[i]; inertia += (mass / circles.length) * (c[0] * c[0] + c[1] * c[1] + 0.5 * c[2] * c[2]); if (c[2] > maxR) maxR = c[2] }
    return { circles: circles, mass: mass, maxRadius: maxR, inertia: Math.max(inertia, 1e-3), keepsUpright: upright, wallMargin: wallMargin || 0,
      x: 0, y: 0, angle: 0, vx: 0, vy: 0, spin: 0, live: false, asleep: false, touching: false, stillFrames: 0,
      sPX: 0, sPY: 0, sPA: 0, qPX: 0, qPY: 0, qPA: 0, impacts: [], wf: new Float64Array(circles.length * 3), dirty: true, minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }
  function wc(b) { // :310~339
    if (!b.dirty) return b.wf;
    var cos = Math.cos(b.angle), sin = Math.sin(b.angle), mnX = Infinity, mxX = -Infinity, mnY = Infinity, mxY = -Infinity, f = b.wf;
    for (var i = 0; i < b.circles.length; i++) { var c = b.circles[i], x = b.x + c[0] * cos - c[1] * sin, y = b.y + c[0] * sin + c[1] * cos, r = c[2];
      f[i * 3] = x; f[i * 3 + 1] = y; f[i * 3 + 2] = r;
      if (x - r < mnX) mnX = x - r; if (x + r > mxX) mxX = x + r; if (y - r < mnY) mnY = y - r; if (y + r > mxY) mxY = y + r }
    b.minX = mnX; b.maxX = mxX; b.minY = mnY; b.maxY = mxY; b.dirty = false; return f;
  }
  function recordImpact(w, b, deg, s) { // :345~365
    var last = b.impacts[b.impacts.length - 1]; if (last && w.frame - last.frame <= IMPACT_GAP) return;
    b.impacts.push({ frame: w.frame, deg: deg, s: s }); if (b.impacts.length > MAX_IMPACTS) b.impacts.shift();
    w.impact = Math.max(w.impact, s);
  }
  function clearSpawnY(w, b, py) { // :379~403
    var cos = Math.cos(b.angle), sin = Math.sin(b.angle), y = py;
    for (var j = 0; j < w.bodies.length; j++) { var o = w.bodies[j]; if (!o.live || o === b) continue; var oc = wc(o);
      for (var i = 0; i < b.circles.length; i++) { var l = b.circles[i], ox = l[0] * cos - l[1] * sin, oy = l[0] * sin + l[1] * cos;
        for (var k = 0; k < oc.length; k += 3) { var reach = l[2] + oc[k + 2] + SPAWN_CLEAR, dx = b.x + ox - oc[k]; if (Math.abs(dx) >= reach) continue;
          y = Math.min(y, oc[k + 1] - Math.sqrt(reach * reach - dx * dx) - oy) } } }
    return y;
  }
  function spawnNext(w) { // :406~420
    var b = w.bodies[w.spawnIndex]; w.spawnIndex += 1;
    var m = Math.min(70, Math.max(1, w.width / 2 - 1));
    b.x = rnd(m, w.width - m); b.angle = b.keepsUpright ? rnd(-0.55, 0.55) : rnd(-0.9, 0.9);
    b.y = clearSpawnY(w, b, -90 - rnd(0, 60)); b.vx = rnd(-40, 40); b.vy = rnd(60, 160);
    b.spin = b.keepsUpright ? rnd(-1.1, 1.1) : rnd(-2.2, 2.2); b.live = true; b.dirty = true;
  }
  function integrate(b, g) { // :423~464
    if (b.asleep) { b.touching = false; return }
    b.vy += g * SUBSTEP;
    var slow = b.vx * b.vx + b.vy * b.vy < 120 * 120;
    if (b.touching && slow) { b.vx *= 0.905; b.vy *= 0.905; b.spin *= 0.9 } else { b.vx *= 0.999; b.vy *= 0.999; b.spin *= 0.995 }
    b.touching = false;
    if (b.keepsUpright) { var a = normA(b.angle), soft = 55 * Math.PI / 180, hard = 72 * Math.PI / 180;
      if (Math.abs(a) > soft) { b.spin -= sgn(a) * Math.min(26, (Math.abs(a) - soft) * 46) * SUBSTEP; b.spin *= 0.8 }
      if (Math.abs(a) > hard) { b.angle = sgn(a) * hard; b.spin = 0 } }
    b.x += b.vx * SUBSTEP; b.y += b.vy * SUBSTEP; b.angle += b.spin * SUBSTEP; b.dirty = true;
  }
  function solveWalls(w, b) { // :467~559
    var f = wc(b), inset = b.wallMargin;
    if (b.minX >= inset && b.maxX <= w.width - inset && b.maxY <= w.height - inset) return;
    for (var ci = 0; ci < f.length; ci += 3) { var wx = f[ci], wy = f[ci + 1], r = f[ci + 2];
      for (var wall = 0; wall < 3; wall++) { var nx = 0, ny = 0, pen;
        if (wall === 0) { nx = 1; pen = inset + r - wx } else if (wall === 1) { nx = -1; pen = wx - (w.width - inset - r) } else { ny = -1; pen = wy - (w.height - inset - r) }
        if (pen <= 0) continue; b.touching = true;
        var rx = wx - b.x, ry = wy - b.y, nv = (b.vx - b.spin * ry) * nx + (b.vy + b.spin * rx) * ny;
        if (nv < 0) { var sp = -nv; if (sp > WAKE_SPEED && b.asleep) { b.asleep = false; b.stillFrames = 0 }
          var e = sp > CFG.restitutionCutoff ? CFG.restitution : 0, ln = rx * ny - ry * nx;
          var imp = (-(1 + e) * nv) / (1 / b.mass + (ln * ln) / b.inertia);
          if (ny < -0.5 && sp > CFG.impactThreshold) recordImpact(w, b, 90, Math.min(1, sp / IMPACT_FULL));
          b.vx += imp * nx / b.mass; b.vy += imp * ny / b.mass; b.spin += ln * imp / b.inertia;
          var tx = -ny, ty = nx, tv = (b.vx - b.spin * ry) * tx + (b.vy + b.spin * rx) * ty, lt = rx * ty - ry * tx;
          var fi = Math.max(-Math.abs(imp) * CFG.friction, Math.min(Math.abs(imp) * CFG.friction, -tv / (1 / b.mass + (lt * lt) / b.inertia)));
          b.vx += fi * tx / b.mass; b.vy += fi * ty / b.mass; b.spin += lt * fi / b.inertia }
        var cor = Math.max(0, pen - CFG.slop);
        if (cor > 0) { b.x += nx * cor * 0.22; b.y += ny * cor * 0.22; b.dirty = true } } }
  }
  function wake(b) { if (b.asleep) { b.asleep = false; b.stillFrames = 0 } }
  function solvePair(w, a, b, A, B) { // :562~721
    var mrB = b.maxRadius;
    for (var ai = 0; ai < A.length; ai += 3) { var ax = A[ai], ay = A[ai + 1], ar = A[ai + 2], reach = ar + mrB;
      if (ax + reach < b.minX || ax - reach > b.maxX || ay + reach < b.minY || ay - reach > b.maxY) continue;
      for (var bi = 0; bi < B.length; bi += 3) { var bx = B[bi], by = B[bi + 1], br = B[bi + 2], dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy, rs = ar + br;
        if (d2 >= rs * rs || d2 < 1e-9) continue;
        var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = rs - d; a.touching = true; b.touching = true;
        var rax = ax + nx * ar - a.x, ray = ay + ny * ar - a.y, rbx = bx - nx * br - b.x, rby = by - ny * br - b.y;
        var rvx = b.vx - b.spin * rby - (a.vx - a.spin * ray), rvy = b.vy + b.spin * rbx - (a.vy + a.spin * rax), nv = rvx * nx + rvy * ny;
        if (nv < 0) { var sp = -nv; if (sp > WAKE_SPEED) { wake(a); wake(b) }
          var e = sp > CFG.restitutionCutoff ? CFG.restitution : 0, lnA = rax * ny - ray * nx, lnB = rbx * ny - rby * nx;
          var inv = 1 / a.mass + 1 / b.mass + lnA * lnA / a.inertia + lnB * lnB / b.inertia, imp = (-(1 + e) * nv) / inv, s = Math.min(1, sp / IMPACT_FULL);
          if (sp > CFG.impactThreshold) { if (ny > 0.45) recordImpact(w, a, Math.atan2(ny, nx) * 180 / Math.PI, s); if (-ny > 0.45) recordImpact(w, b, Math.atan2(-ny, -nx) * 180 / Math.PI, s) }
          a.vx -= imp * nx / a.mass; a.vy -= imp * ny / a.mass; a.spin -= lnA * imp / a.inertia;
          b.vx += imp * nx / b.mass; b.vy += imp * ny / b.mass; b.spin += lnB * imp / b.inertia;
          var tx = -ny, ty = nx, tv = rvx * tx + rvy * ty, ltA = rax * ty - ray * tx, ltB = rbx * ty - rby * tx;
          var invT = 1 / a.mass + 1 / b.mass + ltA * ltA / a.inertia + ltB * ltB / b.inertia;
          var fi = Math.max(-Math.abs(imp) * CFG.friction, Math.min(Math.abs(imp) * CFG.friction, -tv / invT));
          a.vx -= fi * tx / a.mass; a.vy -= fi * ty / a.mass; a.spin -= ltA * fi / a.inertia;
          b.vx += fi * tx / b.mass; b.vy += fi * ty / b.mass; b.spin += ltB * fi / b.inertia }
        var cor = Math.max(0, pen - CFG.slop);
        if (cor > 0) { if (pen > WAKE_PEN) { wake(a); wake(b) }
          var iA = a.asleep ? 0 : 1 / a.mass, iB = b.asleep ? 0 : 1 / b.mass, tot = iA + iB;
          if (tot > 0) { a.x -= nx * cor * 0.2 * iA / tot; a.y -= ny * cor * 0.2 * iA / tot; b.x += nx * cor * 0.2 * iB / tot; b.y += ny * cor * 0.2 * iB / tot;
            if (iA > 0) a.dirty = true; if (iB > 0) b.dirty = true } } } }
  }
  function sleepBody(b) { b.asleep = true; b.vx = 0; b.vy = 0; b.spin = 0 }
  function sleepSettled(w) { // :724~741
    w.bodies.forEach(function (b) { if (!b.live || b.asleep) return;
      var mv = Math.abs(b.x - b.sPX) + Math.abs(b.y - b.sPY) + Math.abs(b.angle - b.sPA) * 30; b.sPX = b.x; b.sPY = b.y; b.sPA = b.angle;
      if (b.touching && mv < STILL_MOVE) b.stillFrames += 1; else b.stillFrames = 0;
      if (b.stillFrames >= STILL_FRAMES) sleepBody(b) });
  }
  function sleepWhole(w) { w.bodies.forEach(function (b) { if (!b.live) return; sleepBody(b); b.impacts.length = 0 }) } // :750~762
  function sleepQuiet(w) { // :770~793
    var tot = 0; w.bodies.forEach(function (b) { if (!b.live) return; tot += Math.abs(b.x - b.qPX) + Math.abs(b.y - b.qPY) + Math.abs(b.angle - b.qPA) * 30; b.qPX = b.x; b.qPY = b.y; b.qPA = b.angle });
    if (w.spawnIndex >= w.bodies.length && tot < QUIET_MOVE) { w.quiet += 1; if (w.quiet >= QUIET_FRAMES) sleepWhole(w) } else w.quiet = 0;
    if (w.frame > w.bodies.length * CFG.spawnGapFrames + FORCE_SLEEP_AFTER_SPAWN) sleepWhole(w);
  }
  function stepWorld(w) { // :800~868
    w.impact = 0;
    if (w.spawnIndex < w.bodies.length && w.frame % CFG.spawnGapFrames === 0) spawnNext(w);
    var live = w.bodies.filter(function (b) { return b.live });
    for (var s = 0; s < SUBSTEPS; s++) {
      for (var i = 0; i < live.length; i++) integrate(live[i], CFG.gravity);
      for (var it = 0; it < CFG.solverIterations; it++) {
        if (!w.blown) for (i = 0; i < live.length; i++) solveWalls(w, live[i]);
        for (i = 0; i < live.length; i++) { var a = live[i], A = wc(a);
          for (var j = i + 1; j < live.length; j++) { var b = live[j]; if (a.asleep && b.asleep) continue; var B = wc(b);
            if (a.minX > b.maxX || b.minX > a.maxX || a.minY > b.maxY || b.minY > a.maxY) continue; solvePair(w, a, b, A, B) } } } }
    if (w.blown) { w.frame += 1;
      var gone = w.bodies.every(function (b) { return !b.live || b.y > w.height + BURST_MARGIN || b.x < -BURST_MARGIN || b.x > w.width + BURST_MARGIN });
      return gone || w.frame - w.blownAt > BURST_MAX ? 'burst-finished' : 'bursting' }
    sleepSettled(w); sleepQuiet(w); w.frame += 1;
    if (w.spawnIndex >= w.bodies.length && w.bodies.every(function (b) { return !b.live || b.asleep })) { w.running = false; return 'settled' }
    return 'falling';
  }
  function burstFrom(w, src) { // :875~910
    if (w.blown) return; w.blown = true; w.blownAt = w.frame; w.running = true;
    w.bodies.forEach(function (b) {
      if (!b.live) { b.live = true; b.x = rnd(80, Math.max(81, w.width - 80)); b.y = -60; b.dirty = true }
      b.asleep = false; b.stillFrames = 0;
      if (b === src) { b.vx = 0; b.vy = 520; b.spin = rnd(-1, 1); return }
      var dx = b.x - src.x, dy = b.y - src.y, d = Math.max(24, Math.hypot(dx, dy)), pw = 1500 / (1 + d / 110);
      b.vx = dx / d * pw; b.vy = dy / d * pw - 160; b.spin = rnd(-9, 9) });
  }

  // ── board.ts ──
  function stadium(w, h) { // :342~348
    var r = h / 2, span = Math.max(0, w - h), n = Math.max(2, Math.round(span / (r * 0.85)) + 1), o = [];
    for (var i = 0; i < n; i++) o.push([-span / 2 + span * i / (n - 1), 0, r]); return o;
  }
  var overhangCache = {};
  function overhang(kind) { // :385~404
    if (kind in overhangCache) return overhangCache[kind];
    var S = SHAPES[kind], oh = 0;
    for (var deg = 0; deg < 360; deg += 5) { var dx = Math.sin(deg * Math.PI / 180), dy = Math.cos(deg * Math.PI / 180), pr = -Infinity, cr = -Infinity, i;
      for (i = 0; i < S.p.length; i += 2) pr = Math.max(pr, S.p[i] * dx + S.p[i + 1] * dy);
      for (i = 0; i < S.c.length; i += 3) cr = Math.max(cr, S.c[i] * dx + S.c[i + 1] * dy + S.c[i + 2]);
      oh = Math.max(oh, pr - cr) }
    return (overhangCache[kind] = Math.max(0, oh));
  }
  function el(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e }
  function chipPath(w, h) { var r = h / 2, l = -w / 2, t = -h / 2; return 'M' + (l + r) + ' ' + t + 'H' + (l + w - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (l + w - r) + ' ' + (t + h) + 'H' + (l + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (l + r) + ' ' + t + 'Z' }
  function polyPath(kind, sc) { var p = SHAPES[kind].p, o = []; for (var i = 0; i < p.length; i += 2) o.push((p[i] * sc).toFixed(1) + ' ' + (p[i + 1] * sc).toFixed(1)); return 'M' + o.join('L') + 'Z' }

  function squashOf(pc, frame) { // :1064~1107
    var b = pc.body, v = pc.view, peak = 0, deg = 90;
    for (var i = b.impacts.length - 1; i >= 0; i--) { var im = b.impacts[i], t = (frame - im.frame) * FRAME; if (t < 0) continue; if (t > SQ_WINDOW) break;
      var val = im.s * Math.exp(-t / SQ_TAU) * Math.sin(2 * Math.PI * SQ_HZ * t); if (Math.abs(val) > Math.abs(peak)) { peak = val; deg = im.deg } }
    if (peak === 0) return '';
    var px = v.sq * 2 * Math.min(v.hw, v.hh) * peak, loc = deg - b.angle * 180 / Math.PI, rad = loc * Math.PI / 180, c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
    var sn = 1 - px / (2 * (v.hw * c + v.hh * s)), st = 1 + px / (2 * (v.hw * s + v.hh * c));
    return 'rotate(' + (loc - 90).toFixed(1) + ') scale(' + st.toFixed(4) + ', ' + sn.toFixed(4) + ') rotate(' + (90 - loc).toFixed(1) + ')';
  }

  function mount(box) {
    var labels = [].slice.call(box.querySelectorAll('.c8-web-kw__chip')).map(function (c) { return c.textContent.trim() });
    var iconEl = box.querySelector('.c8-web-kw__refresh path'), iconD = iconEl ? iconEl.getAttribute('d') : '';
    if (!labels.length) return;
    var statics = [].slice.call(box.children);
    var board = null, raf = null, last = null, left = 0, finalPaint = false;

    function build() {
      if (board) board.svg.remove();
      statics.forEach(function (s) { s.style.visibility = 'hidden' });
      var W = box.clientWidth, H = box.clientHeight;
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'data-view': 'web: FallingKeywords 판(SVG · board.ts:1016~1057)' });
      svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none';
      box.appendChild(svg); var layer = el('g', {}); svg.appendChild(layer);
      var maxW = Math.max(W - 16, CHIP_H), plans = [];
      labels.forEach(function (label, i) { // board.ts:350~375 · 451~458
        var st = PALETTE[i % PALETTE.length], probe = el('text', { 'font-size': CHIP_FS, 'font-weight': CHIP_FW, 'font-family': FONT, visibility: 'hidden' });
        probe.textContent = label; svg.appendChild(probe); var tw = probe.getComputedTextLength(); svg.removeChild(probe);
        var w = Math.min(tw + CHIP_PAD, maxW);
        plans.push({ body: createBody(stadium(w, CHIP_H), true), view: { hw: w / 2, hh: CHIP_H / 2, sq: SQ_CHIP, label: label, btn: false }, chip: { w: w, h: CHIP_H, bg: st[0], fg: st[1] } });
      });
      var n = Math.max(MIN_SHAPES, Math.round(labels.length * SHAPE_RATIO)); // board.ts:461
      for (var k = 0; k < n; k++) { var isBtn = k === 0, kind = isBtn ? BUTTON_KIND : RANDOM_KINDS[Math.floor(Math.random() * RANDOM_KINDS.length)];
        var sc = isBtn ? BTN_SIZE / 100 : rnd(SCALE_MIN, SCALE_MAX), col = isBtn ? BTN_COLOR : PALETTE[(k * 5 + 2) % PALETTE.length][0];
        plans.push({ body: createBody(triples(SHAPES[kind].c).map(function (c) { return [c[0] * sc, c[1] * sc, c[2] * sc] }), isBtn, overhang(kind) * sc),
          view: { hw: 50 * sc, hh: 50 * sc * SHAPES[kind].r, sq: SQ_SHAPE, btn: isBtn }, shape: { kind: kind, sc: sc, col: col } }) }
      for (k = plans.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = plans[k]; plans[k] = plans[j]; plans[j] = t } // board.ts:331~336
      var pieces = plans.map(function (p) { // board.ts:971~1013
        var g = el('g', { visibility: 'hidden' }), sg = el('g', {}), path = el('path', {}); sg.appendChild(path);
        if (p.chip) { path.setAttribute('d', chipPath(p.chip.w, p.chip.h)); path.setAttribute('fill', p.chip.bg);
          var tx = el('text', { y: CHIP_BASE_Y, 'text-anchor': 'middle', fill: p.chip.fg, 'font-size': CHIP_FS, 'font-weight': CHIP_FW, 'font-family': FONT }); tx.textContent = p.view.label; sg.appendChild(tx);
          g.setAttribute('class', 'c8-web-kw-chip'); g.setAttribute('data-view', 'web: 칩 «' + p.view.label + '»');
        } else { path.setAttribute('d', polyPath(p.shape.kind, p.shape.sc)); path.setAttribute('fill', p.shape.col);
          if (p.view.btn) { sg.appendChild(el('path', { d: iconD, fill: BTN_ICON_COLOR, transform: 'translate(' + (-BTN_SIZE / 2) + ', ' + (-BTN_SIZE / 2) + ')' })); g.setAttribute('class', 'c8-web-kw-refresh'); g.setAttribute('data-view', 'web: 다시 추천받기(circle 74)') }
          else g.setAttribute('data-view', 'web: 쉐입 ' + p.shape.kind + ' · scale ' + p.shape.sc.toFixed(2)) }
        g.appendChild(sg); layer.appendChild(g);
        return { body: p.body, view: p.view, g: g, sg: sg, lt: '', ls: '' };
      });
      var w = { bodies: pieces.map(function (p) { return p.body }), width: W, height: H, frame: 0, spawnIndex: 0, quiet: 0, blown: false, blownAt: 0, running: true, impact: 0 };
      board = { svg: svg, pieces: pieces, world: w };
      pieces.forEach(function (pc) { // useFallingKeywords.ts:90~109
        if (pc.view.btn) {
          pc.g.style.cursor = 'pointer'; pc.g.style.pointerEvents = 'auto';
          pc.g.setAttribute('data-press', '다시 추천받기 → 누른 자리에서 판이 터져 흩어지고, 끝나면 새 판이 떨어짐');
          pc.g.addEventListener('click', function (e) { e.stopPropagation(); if (w.blown) return; burstFrom(w, pc.body); kick() });
        } else if (pc.view.label) {
          pc.g.style.pointerEvents = 'none'; // 떨어지는 중엔 못 누름 — 멎은 뒤 켬
          pc.g.setAttribute('data-press', '키워드 누름 → 그 키워드 화면으로 이동(딥링크) · 다 쌓여 멎은 뒤에만 눌림 · 웹 코드에 눌림 모양 없음');
          pc.g.addEventListener('click', function (e) { e.stopPropagation() });
        }
      });
      left = 0; finalPaint = true; kick();
    }
    function enableChips() { board.pieces.forEach(function (pc) { if (pc.view.label) { pc.g.style.pointerEvents = 'auto'; pc.g.style.cursor = 'pointer' } }) } // :82~88
    function paint() { // board.ts:1110~1134
      var f = board.world.frame;
      board.pieces.forEach(function (pc) { var b = pc.body;
        if (!b.live) { pc.g.setAttribute('visibility', 'hidden'); return } pc.g.setAttribute('visibility', 'visible');
        var tr = 'translate(' + b.x.toFixed(1) + ', ' + b.y.toFixed(1) + ') rotate(' + (b.angle * 180 / Math.PI).toFixed(2) + ')';
        if (tr !== pc.lt) { pc.g.setAttribute('transform', tr); pc.lt = tr }
        var sq = squashOf(pc, f); if (sq !== pc.ls) { pc.sg.setAttribute('transform', sq); pc.ls = sq } });
    }
    function advance(el) { // useFallingKeywords.ts:123~150
      left += el;
      for (var fr = 0; fr < MAX_FRAMES_PER_PAINT && left >= FRAME; fr++) { left -= FRAME; var st = stepWorld(board.world);
        if (st === 'settled') { enableChips(); break }
        if (st === 'burst-finished') { build(); return } }
      if (left > FRAME) left = FRAME;
    }
    function loop(now) { // :152~175
      raf = null; if (!board) return;
      var el = last === null ? 0 : Math.min((now - last) / 1000, MAX_ELAPSED); last = now;
      if (board.world.running) { advance(el); finalPaint = true }
      else if (!finalPaint) { last = null; return }
      else { finalPaint = false; left = 0 }
      paint(); raf = requestAnimationFrame(loop);
    }
    function kick() { if (raf === null) { last = null; raf = requestAnimationFrame(loop) } }

    box.style.cursor = 'pointer';
    box.setAttribute('data-press', '다시 재생: 키워드 떨어짐');
    box.setAttribute('data-press-alt', '판 터뜨리기(다시 추천받기와 같은 터짐 → 새 판)');
    box.addEventListener('click', function (e) {
      if (e.altKey && board) { var bt = board.pieces.filter(function (p) { return p.view.btn })[0]; if (bt && !board.world.blown) { burstFrom(board.world, bt.body); kick() } return }
      build();
    });
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(build); else build(); // :184~185
  }

  function init() { [].slice.call(document.querySelectorAll('.c8-web-kw')).forEach(mount) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

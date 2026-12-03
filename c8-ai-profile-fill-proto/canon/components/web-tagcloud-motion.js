/* 웹 태그 클라우드(키워드 고르기) 움직임 — 값은 c8c-web/src/pages/discovery/tag-cloud 코드 그대로(맥스 2026-11-11 · 카드 work-20261103-specapp-ops).
 * ① 들어오면 목록이 오른쪽 끝에서 처음으로 흐름(400ms 기다림 · 2000ms · easeOutCubic) — _hooks/useIntroScroll.ts
 * ② 아무것도 안 골랐을 때 칩 색을 1800ms마다 다시 뿌림(넘어가는 시간 600ms ease · 켜지는 비율 0.5) — _hooks/useChipColors.ts · TagChip.tsx
 * ③ 칩을 누르면 고름(브랜드 초록) · 셋째를 고르면 완료 화면(500ms 머묾 → 500ms 덮음 → 칩이 900ms에 날아와 앉음 · 300ms 간격) — _constants/index.ts · KeywordSelectionComplete.tsx
 * 동작 줄이기면 ①은 멎을 자리에 바로 놓고, ②는 돌리지 않고, ③의 칩은 날지 않는다(코드와 같음). */
(function(){
var web=document.querySelector('.tc-web');if(!web||web.__tcm)return;web.__tcm=1;
var RM=false;try{RM=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
var board=web.querySelector('.tc-board'),guide=web.querySelector('.tc-guide'),scroll=web.querySelector('.tc-scroll');
if(!board||!scroll)return;
var chips=[].slice.call(scroll.querySelectorAll('.tc-chip'));
/* _constants/index.ts */
var REQUIRED=3,TICK=1800,LIT_RATIO=0.5,INTRO_DELAY=400,INTRO_DUR=2000,HOLD=500,FADE_IN=500,COVERED_AT=HOLD+FADE_IN,FLY=900,STAGGER=300,FLY_EASE='cubic-bezier(0.34, 1.4, 0.6, 1)',SIDES=['left','right','left'];
var PALETTE=['var(--subGreen)','var(--subPink)','var(--subCoral)','var(--subBlue)'];
var GUIDE=['내 작업을 설명하는 키워드는 무엇인가요?','스타일 키워드는 3개까지 고를 수 있어요','프로필에 스타일을 하나 더해 보세요','선택 완료! 스타일 키워드를 저장했어요'];
function pr(s){var v=Math.sin(s)*10000;return v-Math.floor(v)}
function pick(round,i){return {color:PALETTE[Math.floor(pr(round*2003+i*7)*PALETTE.length)],lit:pr(round*3001+i*13+0.5)<LIT_RATIO}}
var round=0,selected=[],timer=null,done=false,cover=null,coverTimers=[];
function idx(c){return +c.getAttribute('data-color-index')||0}
function paint(){var has=selected.length>0;chips.forEach(function(c){var on=selected.indexOf(c)>=0;c.setAttribute('aria-pressed',on?'true':'false');
 if(on){c.style.background='var(--actionPrimaryBg)';c.style.color='var(--actionPrimaryText)';c.classList.remove('is-lit');return}
 c.style.color='';var a=pick(round,idx(c));if(!has&&a.lit){c.style.background=a.color;c.classList.add('is-lit')}else{c.style.background='';c.classList.remove('is-lit')}});
 if(guide)guide.textContent=GUIDE[Math.min(selected.length,REQUIRED)]}
function tick(){if(timer||RM||selected.length)return;timer=setInterval(function(){round++;paint()},TICK)}
function stopTick(){if(timer){clearInterval(timer);timer=null}}
/* ① 인트로 흐름 */
var raf=0;
function range(){var max=scroll.scrollWidth-scroll.clientWidth,sel=chips.filter(function(c){return selected.indexOf(c)>=0});if(!sel.length)return {o:max,d:0};
 var cl=scroll.getBoundingClientRect().left,lx=function(c){return c.getBoundingClientRect().left-cl+scroll.scrollLeft};
 var lm=sel.reduce(function(a,b){return lx(a)<=lx(b)?a:b}),ce=lx(lm)+lm.getBoundingClientRect().width/2-scroll.clientWidth/2;return {o:max,d:Math.min(Math.max(ce,0),max)}}
function intro(){cancelAnimationFrame(raf);if(RM){scroll.scrollLeft=range().d;return}scroll.scrollLeft=range().o;var t0=0;
 function step(now){if(!t0)t0=now;var el=now-t0-INTRO_DELAY;if(el<0){raf=requestAnimationFrame(step);return}
  var r=range(),p=Math.min(el/INTRO_DUR,1);scroll.scrollLeft=r.o+(r.d-r.o)*(1-Math.pow(1-p,3));if(p<1)raf=requestAnimationFrame(step)}
 raf=requestAnimationFrame(step)}
/* ③ 완료 화면 */
function later(ms,fn){coverTimers.push(setTimeout(fn,ms))}
function complete(){done=true;stopTick();
 cover=document.createElement('div');cover.className='tc-complete';cover.setAttribute('data-view','KeywordSelectionComplete · 판 위를 덮음 · 500ms 머문 뒤 500ms ease로 나타남(_constants:97·105) · 실제 앱은 4000ms 뒤 웹뷰를 걷음(MODULE_FINISHED_AT_MS)');
 cover.setAttribute('data-press','처음으로: 고른 것 비우고 고르기 판 되돌림');
 cover.style.cssText='cursor:pointer;position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:var(--bgBase);overflow:hidden;animation:tcFadeIn '+FADE_IN+'ms ease '+HOLD+'ms both';
 var col='<div style="display:flex;flex-direction:column;align-items:center;gap:calc(24 * var(--tag-cloud-unit,1px))"><h1 style="margin:0;font-family:\'Pretendard Variable\',Pretendard,sans-serif;font-size:calc(40 * var(--tag-cloud-unit,1px));font-weight:900;line-height:120%;letter-spacing:-.02em;text-align:center;color:var(--textBrand)">선택완료!</h1><ul style="display:flex;flex-direction:column;align-items:center;gap:calc(10 * var(--tag-cloud-unit,1px));margin:0;padding:0;list-style:none">';
 selected.forEach(function(c,i){var d=COVERED_AT+i*STAGGER;col+='<li class="tc-chip" style="cursor:inherit;background:var(--actionPrimaryBg);color:var(--actionPrimaryText);'+(RM?'':'animation:tcFly'+(SIDES[i]==='left'?'L':'R')+' '+FLY+'ms '+FLY_EASE+' '+d+'ms both')+'">'+c.textContent+'</li>'});
 col+='</ul><p style="margin:0;font-family:\'Pretendard Variable\',Pretendard,sans-serif;font-size:calc(20 * var(--tag-cloud-unit,1px));font-weight:600;line-height:140%;letter-spacing:-.02em;text-align:center;color:var(--textSecondary)">이제 키워드로 매칭이 돼요</p></div>';
 cover.innerHTML=col;cover.style.cursor='pointer';web.appendChild(cover);
 later(COVERED_AT,function(){board.style.visibility='hidden'});
 cover.addEventListener('click',reset)}
function reset(){coverTimers.forEach(clearTimeout);coverTimers=[];if(cover){cover.remove();cover=null}board.style.visibility='';done=false;selected=[];round=0;paint();tick();intro()}
/* CHIP_FLY_IN_TRAVEL = 100vw = 웹뷰 폭 → 이 화면에서는 웹 칸 폭(390) */
var st=document.createElement('style'),W=web.clientWidth||390;st.textContent='@keyframes tcFadeIn{from{opacity:0}to{opacity:1}}@keyframes tcFlyL{from{transform:translateX(-'+W+'px)}to{transform:translateX(0)}}@keyframes tcFlyR{from{transform:translateX('+W+'px)}to{transform:translateX(0)}}';
document.head.appendChild(st);
chips.forEach(function(c){c.style.cursor='pointer';c.addEventListener('click',function(){if(done)return;var i=selected.indexOf(c);
 if(i>=0)selected.splice(i,1);else{if(selected.length>=REQUIRED)return;selected.push(c)}
 if(selected.length)stopTick();else tick();paint();if(selected.length===REQUIRED)complete()})});
if(guide){guide.style.cursor='pointer';guide.addEventListener('click',function(){if(!done)intro()})}
paint();tick();
if(document.readyState==='complete')intro();else window.addEventListener('load',intro);
})();

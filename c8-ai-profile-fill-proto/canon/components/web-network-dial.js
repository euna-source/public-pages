/* 웹 다이얼(인맥 둘러보기) 움직임 — 물리·박자 값은 c8c-web/src/pages/discovery/network 코드 그대로 옮김(맥스 2026-11-11 · 카드 work-20261103-specapp-ops).
 * 물리는 코드처럼 60fps 프레임 적분 감쇠 스프링: v += (목표−현재)·K − v·C; 현재 += v (orbitPhysics.ts:13~16).
 * - 판 들어옴(진입·파고들기): 큰 원 크기 K0.085/C0.385 · 위치 K0.016/C0.167 · 궤도 반지름 K0.04/C0.19 · 발사 7.5px/프레임 · 알파 1/14·1/21 · 이름표 1/18
 * - 돌리기: 끌기 = 손가락 각을 그대로(한 번에 ±20° 상한 · 판 중심 44px 안쪽은 무시) · 휠 = 0.05°/px 바로 + 0.2°/프레임/px 속도 누적 · 최고 20°/프레임 · 손 뗀 뒤 프레임마다 ×0.93
 * - 파장: 1818ms 한 바퀴 · 5겹 · 알파 (1−u)²×0.42 · 선 1px(굵기 안 변함) · 판이 선 뒤 프레임마다 +0.03로 차오름
 * - 되돌아가기: 모임 → 줄어듦 → 혼자 6프레임 → 전 판 0.2초에 떠오름(BACK_TUNE)
 * - 쇼케이스(권유 화면): 딤 240ms → 한 칸 굴리며 한 줄(320ms 간격 · 줄 640ms ease-in-out 8px 떠오름) → 쉼 1500ms 끝 900ms에 좌석 반짝 → 그 사람으로 파고듦 · 세 마디
 * 동작 줄이기면 판을 곧바로 앉히고 파장은 멈춘 모습(정본 원래 그림)으로 둔다. */
(function(){
var PHONE=document.querySelector('[data-screen="web-discovery-network"]');if(!PHONE||PHONE.__wnd)return;PHONE.__wnd=1;
var P=PHONE.querySelector('.c8-web-page'),BIG=P&&P.querySelector('.c8-web-dial__big');if(!BIG)return;
/* 웹 칸 안에서만 층을 매긴다(DialShowcasePage Stage isolation:isolate) — 앱 머리 막대·상태 막대 위로 올라가지 않게 */
P.style.isolation='isolate';
var RM=false;try{RM=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
var D2R=Math.PI/180,R2D=180/Math.PI;
function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
/* ── orbitPhysics.ts 상수 ── */
var K_SHRINK=.085,C_SHRINK=.385,K_MOVE=.016,C_MOVE=.167,K_ORB=.04,C_ORB=.19,K_BACK=.02,C_BACK=.187;
var BT={gS:{k:.95,c:.8},gBP:{k:.55,c:.68},gBD:{k:.55,c:1.3},sBP:{k:1,c:.88},sBD:{k:1,c:1.9}};
var LAUNCH=7.5,NEAR=.76,MOVE_LEAST=.9,GHOST_FADE=.24,SAT_FADE=1/21,CENTER_FADE=1/14,LABEL_FADE=1/18,APPEAR_FADE=1/12,HOLD_FRAMES=6;
var SETTLE_PX=.05,SETTLE_V=.02,SETTLE_DEG=.01,SETTLE_A=.005,WAVE_SPAN=.6,WAVE_RISE=.03,WAVE_DECAY=.045;
var STRETCH_MAX=22,STRETCH_MIN_DIA=24,SAT_STRETCH=.35,SAT_STRETCH_MAX=.035,BIG_FWD=1.4,BIG_BACK=.35,STILL_DEG=.09;
var LABEL_RIGHT_MIN_COS=.4,LABEL_LEAD=.45,LABEL_SEAT_START=.55,LABEL_SEAT_SPAN=.4,ARRIVE_PX=2,ARRIVE_V=.6,SEAT_ARRIVE_PX=2,SEAT_ARRIVE_DIA=3,OFF_R=2,NEIGHBOR=.98,R2DIA=.9;
/* ── constants.ts · useDetailSpinner.ts · orbitRotation.ts ── */
var N=12,DECAY=.93,WHEEL_DEG=.05,WHEEL_VDEG=.2,V_MAX=20,ROT_MIN_R=44,ROT_MAX_STEP=20,TAP_MAX=6,LONG_PRESS=500,PRESS_SCALE=.93,PRESS_MS=130;
var SC_FADE=240,SC_STEP=320,SC_REST=1500,SC_FLASH=900,SC_FRAMES=Math.round(SC_STEP/1000*60),ONE_SLOT=(-(360/N)*(1-DECAY))/(1-Math.pow(DECAY,SC_FRAMES));
var WAVE_MS=1818,WAVE_RINGS=5,WAVE_STEPS=10,WAVE_ALPHA=.42,GUIDE_FADE=400;
/* ── 화면 눈금(정본 그림에서 읽음 · responsiveMetrics.ts 결과값) ── */
var W=P.clientWidth||390,U=W/375;
var CX=parseFloat(BIG.style.left),CY=parseFloat(BIG.style.top),CDIA=BIG.offsetWidth||137.28;
var satEls=[].slice.call(P.querySelectorAll('.c8-web-dial__sat')),SDIA=(satEls[0]&&satEls[0].offsetWidth)||81.12;
var OR=satEls.length?Math.hypot(parseFloat(satEls[0].style.left)-CX,parseFloat(satEls[0].style.top)-CY):212.16;
var WMIN=CDIA,WMAX=CDIA+OR*WAVE_SPAN*2;
function slotRad(s){return ((360/N)*s-90)*D2R}
/* ── 사람(예시) — 정본에 그려진 일곱 + 화면 밖 다섯 ── */
function bgOf(el){var m=/url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage||'');return m?m[1]:''}
var seatPeople=new Array(N),seatDom=new Array(N);
satEls.forEach(function(el){var a=Math.atan2(parseFloat(el.style.top)-CY,parseFloat(el.style.left)-CX)*R2D,s=((Math.round((a+90)/30)%N)+N)%N;
 var m=el.nextElementSibling&&el.nextElementSibling.classList.contains('c8-web-dial__meta')?el.nextElementSibling:null;
 seatDom[s]={el:el,meta:m};seatPeople[s]={img:bgOf(el),name:m?m.querySelector('.c8-web-dial__name').textContent:'',job:m?m.querySelector('.c8-web-dial__job').textContent:''}});
var EX=[['김도윤','일러스트레이터','person_05'],['이서준','브랜드 디자이너','face_arum'],['오하린','에디터','face_insider'],['문지호','포토그래퍼','face_recruiter'],['강유나','3D 아티스트','person_02'],['서예린','카피라이터','face_studio'],['배시우','작곡가','person_03']];
var ei=0;for(var s=0;s<N;s++){var ex=EX[ei%EX.length];if(!seatPeople[s]){seatPeople[s]={img:'../assets/sample/'+ex[2]+'.webp',name:ex[0],job:ex[1]};ei++}else if(!seatPeople[s].name){seatPeople[s].name=ex[0];seatPeople[s].job=ex[1];ei++}}
var bigImg=BIG.querySelector('img'),ME={img:bigImg?bigImg.getAttribute('src'):'',name:'나',job:''};
var POOL=[ME].concat(seatPeople);
function boardAround(center,round){var o=POOL.filter(function(p){return p!==center}),k=(round*5)%o.length;return o.slice(k).concat(o.slice(0,k)).slice(0,N)}
/* ── 좌석 DOM 12개(없는 자리는 만들어 둠) ── */
var tmpl=satEls[0];
for(s=0;s<N;s++){if(seatDom[s]){if(!seatDom[s].meta){var mm=document.createElement('div');mm.className='c8-web-dial__meta';mm.innerHTML='<span class="c8-web-dial__name"></span><span class="c8-web-dial__job"></span>';seatDom[s].el.after(mm);seatDom[s].meta=mm;mm.style.opacity=0}continue}
 var el=tmpl.cloneNode(false),m2=document.createElement('div');m2.className='c8-web-dial__meta';m2.innerHTML='<span class="c8-web-dial__name"></span><span class="c8-web-dial__job"></span>';
 el.setAttribute('data-view','web: SatelliteAvatar(화면 밖 자리 · 돌리면 들어옴 · 예시)');P.insertBefore(el,BIG);P.insertBefore(m2,BIG);seatDom[s]={el:el,meta:m2};el.style.visibility='hidden';m2.style.opacity=0}
seatDom.forEach(function(d){d.el.style.cursor='pointer';d.el.setAttribute('data-press','인맥 원 누름 → 그 사람으로 파고듦(판이 다시 들어옴)');d.el.style.transition='scale '+PRESS_MS+'ms ease-out';d.meta.style.pointerEvents='none'});
function dress(s,p){var d=seatDom[s];d.el.style.backgroundImage='url('+p.img+')';d.el.style.backgroundSize='cover';d.el.style.backgroundPosition='center 30%';
 d.meta.querySelector('.c8-web-dial__name').textContent=p.name;d.meta.querySelector('.c8-web-dial__job').textContent=p.job}
/* ── 파장(SVG · DetailSpinnerView.tsx:56~58·156~200·377~385) ── */
var waveSpans=[].slice.call(P.querySelectorAll('.c8-web-dial__wave')),waveLayer=null;
if(!RM){var kf='',mn=WMIN/WMAX;for(var st=0;st<=WAVE_STEPS;st++){var u=st/WAVE_STEPS;kf+=(st*100/WAVE_STEPS)+'%{transform:scale('+(mn+(1-mn)*u).toFixed(4)+');opacity:'+((1-u)*(1-u)*WAVE_ALPHA).toFixed(4)+'}'}
 var css=document.createElement('style');css.textContent='@keyframes wndWave{'+kf+'}.wnd-ring{fill:none;stroke:rgba(255,255,255,.42);stroke-width:1;transform-origin:0 0;animation:wndWave '+WAVE_MS+'ms linear infinite}'+
 '@keyframes wndFlash{0%,100%{box-shadow:0 8px 18px rgba(0,0,0,.28);filter:brightness(1)}50%{box-shadow:0 8px 18px rgba(0,0,0,.28),0 0 30px 9px rgba(255,255,255,.8);filter:brightness(1.35)}}';document.head.appendChild(css);
 waveLayer=document.createElement('div');waveLayer.setAttribute('data-view','web: WaveRings(1818ms · 5겹 · DetailSpinnerView.tsx:56)');waveLayer.style.cssText='position:absolute;left:0;top:0;pointer-events:none;z-index:250;will-change:transform,opacity';
 var r=WMAX/2,svg='<svg width="'+WMAX+'" height="'+WMAX+'" viewBox="'+(-r)+' '+(-r)+' '+WMAX+' '+WMAX+'" style="position:absolute;left:0;top:0;transform:translate(-50%,-50%);overflow:visible" aria-hidden="true">';
 for(var k=0;k<WAVE_RINGS;k++)svg+='<circle class="wnd-ring" cx="0" cy="0" r="'+r+'" vector-effect="non-scaling-stroke" style="animation-delay:'+(-k*WAVE_MS/WAVE_RINGS)+'ms"/>';
 waveLayer.innerHTML=svg+'</svg>';P.insertBefore(waveLayer,waveSpans[0]||P.firstChild);waveSpans.forEach(function(w){w.style.display='none'})}
BIG.style.zIndex=600;
/* ── 판 상태 ── */
var sim={mode:'idle',phase:3,big:null,sats:[],ghosts:[],orb:0,v:0,drag:false,wave:1,appear:1,keep:-1,hold:0,seatX:0,seatY:0,pending:null,center:ME,people:seatPeople.slice(),labels:true};
function mkSats(people,seated){return people.map(function(p,s){dress(s,p);return {p:p,slot:s,r:seated?OR:0,vr:seated?0:LAUNCH*U,a:seated?1:0,la:0,lt:0,on:true}})}
function setBigImg(p){if(bigImg)bigImg.src=p.img}
function settle(){sim.mode='detail';sim.phase=3;sim.big={x:CX,y:CY,dia:CDIA,vx:0,vy:0,vd:0,a:1};sim.sats=mkSats(sim.people,true);sim.orb=0;sim.v=0;sim.wave=1;sim.appear=1;sim.keep=-1}
function startDrill(center,people,seatAng,ratio){var ox=sim.big?sim.big.x:CX,oy=sim.big?sim.big.y:CY,orr=sim.orb*D2R;
 clearGhosts();sim.sats.forEach(function(st){if(!st.on||st.p===center)return;var ang=slotRad(st.slot)+orr,x=ox+Math.cos(ang)*st.r,y=oy+Math.sin(ang)*st.r,d=seatDom[st.slot];
  var g=d.el.cloneNode(false);g.removeAttribute('data-press');g.style.cursor='';g.style.pointerEvents='none';g.style.zIndex=290;g.style.left=x+'px';g.style.top=y+'px';g.style.transform='scale('+(Math.min(SDIA,st.r*R2DIA)/SDIA)+')';g.style.opacity=st.a;g.style.animation='';
  var gm=d.meta.cloneNode(true);gm.style.zIndex=290;P.insertBefore(g,BIG);P.insertBefore(gm,BIG);sim.ghosts.push({el:g,meta:gm,a:st.a,la:st.la})});
 var sr=ratio*OR;sim.mode='enter';sim.phase=1;sim.center=center;sim.people=people;setBigImg(center);
 sim.big={x:ox+Math.cos(seatAng)*sr,y:oy+Math.sin(seatAng)*sr,dia:SDIA,vx:0,vy:0,vd:0,a:1};
 sim.sats=mkSats(people,false);sim.orb=0;sim.v=0;sim.wave=0;sim.appear=1;sim.keep=-1;sim.pending=null;
 if(RM){settle();clearGhosts()}ensureLoop()}
function clearGhosts(){sim.ghosts.forEach(function(g){g.el.remove();g.meta.remove()});sim.ghosts=[]}
function startBack(e){sim.mode='gather';clearGhosts();var sr=e.ratio*OR;sim.seatX=CX+Math.cos(e.ang)*sr;sim.seatY=CY+Math.sin(e.ang)*sr;sim.pending=e;sim.sats.forEach(function(st){st.la=0});
 if(RM){applyPending()}ensureLoop()}
function applyPending(){var e=sim.pending;if(!e){sim.phase=3;sim.mode='detail';return}
 sim.center=e.center;sim.people=e.people;setBigImg(e.center);sim.big={x:CX,y:CY,dia:CDIA,vx:0,vy:0,vd:0,a:1};sim.sats=mkSats(e.people,true);sim.keep=e.slot;sim.orb=e.orb;sim.v=0;sim.wave=1;sim.appear=RM?1:0;sim.phase=3;sim.pending=null;sim.mode=RM?'detail':'appear'}
/* ── 한 프레임(stepSim) ── */
function stepForward(){var b=sim.big;b.a=Math.min(1,b.a+CENTER_FADE);b.vd+=(CDIA-b.dia)*K_SHRINK-b.vd*C_SHRINK;b.dia+=b.vd;
 if(sim.phase>=2){b.vx+=(CX-b.x)*K_MOVE-b.vx*C_MOVE;b.x+=b.vx;b.vy+=(CY-b.y)*K_MOVE-b.vy*C_MOVE;b.y+=b.vy;if(sim.phase===2&&Math.abs(b.x-CX)<ARRIVE_PX&&Math.abs(b.vx)<ARRIVE_V)sim.phase=3}
 else{var least=sim.sats.reduce(function(l,st){return Math.min(l,st.on?st.r:0)},Infinity);if(least>OR*NEAR*MOVE_LEAST)sim.phase=2}
 var tgt=sim.phase<2?OR*NEAR:OR;sim.sats.forEach(function(st){if(!st.on)return;st.a=Math.min(1,st.a+SAT_FADE);st.vr+=(tgt-st.r)*K_ORB-st.vr*C_ORB;st.r+=st.vr});
 if(sim.phase>=3)sim.wave=Math.min(1,sim.wave+WAVE_RISE)}
function stepLabels(){var still=Math.abs(sim.v)<STILL_DEG,orr=sim.orb*D2R;
 var q=sim.sats.map(function(st){return {st:st,ang:slotRad(st.slot)+orr}}).filter(function(o){return Math.cos(o.ang)>LABEL_RIGHT_MIN_COS}).sort(function(a,b){return Math.sin(a.ang)-Math.sin(b.ang)});
 sim.sats.forEach(function(st){var seated=clamp((st.r-OR*LABEL_SEAT_START)/(OR*LABEL_SEAT_SPAN),0,1),o=-1;for(var i=0;i<q.length;i++)if(q[i].st===st){o=i;break}
  var turn=o<0?false:(o===0||st.la>0||q[o-1].st.la>=LABEL_LEAD),t=(still&&turn&&sim.phase>=3?seated:0)*sim.appear*st.a;st.lt=t;st.la=t<st.la?t:Math.min(t,st.la+LABEL_FADE)})}
function settled(){if(sim.mode==='idle')return true;if(sim.mode!=='detail'||sim.drag)return false;if(Math.abs(sim.v)>SETTLE_DEG||sim.ghosts.length||sim.appear<1||sim.wave<1)return false;
 var b=sim.big;if(b.a<1||Math.abs(b.dia-CDIA)>SETTLE_PX||Math.abs(b.vd)>SETTLE_V||Math.abs(b.x-CX)>SETTLE_PX||Math.abs(b.vx)>SETTLE_V||Math.abs(b.y-CY)>SETTLE_PX||Math.abs(b.vy)>SETTLE_V)return false;
 return sim.sats.every(function(st){return !st.on||(st.a>=1&&Math.abs(st.r-OR)<=SETTLE_PX&&Math.abs(st.vr)<=SETTLE_V&&Math.abs(st.la-st.lt)<=SETTLE_A)})}
function spring(o,key,vkey,target,k,c){o[vkey]+=(target-o[key])*k-o[vkey]*c;o[key]+=o[vkey]}
function step(){if(!sim.big)return true;var b=sim.big,fwd=sim.mode==='enter'||sim.mode==='detail'||sim.mode==='appear';
 if(fwd){sim.ghosts=sim.ghosts.filter(function(g){g.a-=GHOST_FADE;if(g.a<=0){g.el.remove();g.meta.remove();return false}return true});if(!sim.drag)sim.orb+=sim.v;sim.v*=DECAY;if(Math.abs(sim.v)<1e-3)sim.v=0}
 switch(sim.mode){
 case 'enter':stepForward();if(sim.phase>=3)sim.mode='detail';break;
 case 'detail':stepForward();stepLabels();break;
 case 'appear':sim.appear=Math.min(1,sim.appear+APPEAR_FADE);stepForward();stepLabels();if(sim.appear>=1){sim.mode='detail';sim.keep=-1}break;
 case 'gather':sim.sats.forEach(function(st){if(!st.on)return;st.vr+=(0-st.r)*(K_BACK*BT.gS.k)-st.vr*(C_BACK*BT.gS.c);st.r+=st.vr;if(st.r<OFF_R){st.on=false;st.r=0;st.vr=0}});
  spring(b,'x','vx',sim.seatX,K_BACK*BT.gBP.k,C_BACK*BT.gBP.c);spring(b,'y','vy',sim.seatY,K_BACK*BT.gBP.k,C_BACK*BT.gBP.c);spring(b,'dia','vd',SDIA,K_BACK*BT.gBD.k,C_BACK*BT.gBD.c);
  sim.wave=Math.max(0,sim.wave-WAVE_DECAY);if(sim.sats.every(function(st){return !st.on}))sim.mode='shrink';break;
 case 'shrink':spring(b,'x','vx',sim.seatX,K_BACK*BT.sBP.k,C_BACK*BT.sBP.c);spring(b,'y','vy',sim.seatY,K_BACK*BT.sBP.k,C_BACK*BT.sBP.c);spring(b,'dia','vd',SDIA,K_BACK*BT.sBD.k,C_BACK*BT.sBD.c);
  sim.wave=Math.max(0,sim.wave-WAVE_DECAY);if(Math.abs(b.x-sim.seatX)<SEAT_ARRIVE_PX&&Math.abs(b.dia-SDIA)<SEAT_ARRIVE_DIA){b.x=sim.seatX;b.y=sim.seatY;b.dia=SDIA;b.vx=b.vy=b.vd=0;sim.hold=HOLD_FRAMES;sim.mode='hold'}break;
 case 'hold':sim.hold--;if(sim.hold<=0)applyPending();break}
 return settled()}
/* ── 그리기(buildSnapshot · DetailSpinnerView) ── */
function stretchOf(vx,vy,dia,strength,ratioMax){var sp=Math.hypot(vx,vy),px=Math.min(STRETCH_MAX*U,sp*strength),ra=px/Math.max(STRETCH_MIN_DIA*U,dia);if(ratioMax!==undefined)ra=Math.min(ratioMax,ra);
 var a=Math.atan2(vy,vx)*R2D;return 'rotate('+a.toFixed(1)+'deg) scale('+(1+ra).toFixed(3)+','+(1/(1+ra)).toFixed(3)+') rotate('+(-a).toFixed(1)+'deg)'}
function render(){var b=sim.big;if(!b)return;var back=sim.mode==='gather'||sim.mode==='shrink'||sim.mode==='hold',orr=sim.orb*D2R;
 BIG.style.left=b.x.toFixed(1)+'px';BIG.style.top=b.y.toFixed(1)+'px';BIG.style.opacity=(sim.mode==='appear'?sim.appear:b.a).toFixed(3);
 BIG.style.transform=stretchOf(b.vx,b.vy,b.dia,back?BIG_BACK:BIG_FWD)+' scale('+(b.dia/CDIA).toFixed(4)+')';
 var pos=sim.sats.map(function(st){if(!st.on||st.r<=.5)return null;var ang=slotRad(st.slot)+orr;return {ang:ang,x:b.x+Math.cos(ang)*st.r,y:b.y+Math.sin(ang)*st.r}});
 sim.sats.forEach(function(st,i){var d=seatDom[st.slot],p=pos[i];if(!p){d.el.style.visibility='hidden';d.meta.style.opacity=0;return}
  var near=Infinity;pos.forEach(function(o,j){if(o&&j!==i)near=Math.min(near,Math.hypot(p.x-o.x,p.y-o.y))});var lim=near===Infinity?SDIA:near*NEIGHBOR,dia=Math.min(SDIA,lim,st.r*R2DIA);
  var am=sim.mode==='appear'&&st.slot!==sim.keep?sim.appear:1,z=Math.round(300+Math.cos(slotRad(st.slot)+orr)*12);
  d.el.style.visibility='';d.el.style.left=p.x.toFixed(1)+'px';d.el.style.top=p.y.toFixed(1)+'px';d.el.style.zIndex=z;d.el.style.opacity=(st.a*am).toFixed(3);
  d.el.style.transform='scale('+(dia/SDIA).toFixed(4)+') '+stretchOf(Math.cos(p.ang)*st.vr,Math.sin(p.ang)*st.vr,dia,SAT_STRETCH,SAT_STRETCH_MAX);
  var lx=p.x+dia/2;d.meta.style.left=lx.toFixed(1)+'px';d.meta.style.top=p.y.toFixed(1)+'px';d.meta.style.maxWidth=Math.max(0,W-20-lx).toFixed(0)+'px';d.meta.style.zIndex=z;d.meta.style.opacity=sim.labels?st.la.toFixed(3):0});
 sim.ghosts.forEach(function(g){g.el.style.opacity=Math.max(0,g.a).toFixed(3);g.meta.style.opacity=sim.labels?Math.max(0,g.a*g.la).toFixed(3):0});
 if(waveLayer){var gate=back?1:clamp((sim.appear-.55)/.45,0,1);waveLayer.style.transform='translate('+b.x.toFixed(1)+'px,'+b.y.toFixed(1)+'px)';waveLayer.style.opacity=(sim.wave*gate).toFixed(3)}}
/* ── 고정 타임스텝 루프(useFixedStepLoop) ── */
var raf=0,last=0,acc=0,onFrameEnd=null;
function loop(now){var dt=last?Math.min(100,now-last):1000/60;last=now;acc+=dt;var done=false;while(acc>=1000/60){done=step();acc-=1000/60}render();if(onFrameEnd)onFrameEnd();if(done){raf=0;last=0;acc=0;return}raf=requestAnimationFrame(loop)}
function ensureLoop(){if(RM){render();if(onFrameEnd)onFrameEnd();return}if(!raf){last=0;raf=requestAnimationFrame(loop)}}
/* ── 손짓(useDetailSpinner) ── */
var history=[],down=null,round=0;
function stageCenterClient(){var r=P.getBoundingClientRect(),sx=r.width/(P.offsetWidth||r.width);return {x:r.left+CX*sx,y:r.top+CY*sx,s:sx}}
function rotStep(from,to){var c=stageCenterClient(),rad=Math.hypot(to.x-c.x,to.y-c.y);if(rad<ROT_MIN_R*U*c.s)return 0;
 var d=Math.atan2(to.y-c.y,to.x-c.x)-Math.atan2(from.y-c.y,from.x-c.x),w=((d+Math.PI)%(2*Math.PI))-Math.PI;if(w<-Math.PI)w+=2*Math.PI;return clamp(w*R2D,-ROT_MAX_STEP,ROT_MAX_STEP)}
var showcase=null;
P.addEventListener('pointerdown',function(e){if(showcase||e.button>0)return;var se=e.target.closest&&e.target.closest('.c8-web-dial__sat');
 down={x:e.clientX,y:e.clientY,t:performance.now(),lt:performance.now(),total:0,sat:se};if(se)se.style.scale=PRESS_SCALE;sim.drag=true;sim.v=0;ensureLoop()});
window.addEventListener('pointermove',function(e){if(!down)return;var now=performance.now(),to={x:e.clientX,y:e.clientY},dt=Math.max(1,now-down.lt);
 down.total+=Math.hypot(to.x-down.x,to.y-down.y);var dd=rotStep({x:down.x,y:down.y},to);down.x=to.x;down.y=to.y;down.lt=now;
 if(down.total>TAP_MAX&&down.sat){down.sat.style.scale='';}sim.orb+=dd;sim.v=clamp(dd/dt*(1000/60),-V_MAX,V_MAX);ensureLoop()});
function up(){if(!down)return;if(down.sat)down.sat.style.scale='';down.wasTap=down.total<=TAP_MAX&&performance.now()-down.t<LONG_PRESS;lastDown=down;down=null;setTimeout(function(){lastDown=null},0);sim.drag=false;ensureLoop()}
var lastDown=null;window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
P.addEventListener('wheel',function(e){if(showcase)return;e.preventDefault();sim.orb+=e.deltaY*WHEEL_DEG;sim.v=clamp(sim.v+e.deltaY*WHEEL_VDEG,-V_MAX,V_MAX);ensureLoop()},{passive:false});
function isTapClick(){var d=lastDown;lastDown=null;return !d||d.wasTap}
function drillTo(slot){var st=sim.sats.filter(function(x){return x.slot===slot})[0];if(!st||!st.on||sim.mode==='gather'||sim.mode==='shrink'||sim.mode==='hold')return;
 var ang=slotRad(slot)+sim.orb*D2R;history.push({center:sim.center,people:sim.people,slot:slot,ang:ang,ratio:st.r/OR,orb:sim.orb});round++;
 startDrill(st.p,boardAround(st.p,round),ang,st.r/OR)}
seatDom.forEach(function(d,s){d.el.addEventListener('click',function(e){e.stopPropagation();if(showcase||!isTapClick())return;drillTo(s)})});
BIG.addEventListener('click',function(e){e.stopPropagation();if(showcase||!isTapClick())return;
 if(e.altKey){var h=history.pop();if(!h){var prev=POOL[3]===sim.center?POOL[4]:POOL[3],pp=boardAround(prev,7).filter(function(x){return x!==sim.center}).slice(0,N-1);pp.splice(2,0,sim.center);h={center:prev,people:pp,slot:2,ang:slotRad(2),ratio:1,orb:0}}startBack(h);return}
 startDrill(sim.center,sim.people,0,1)});
P.addEventListener('click',function(e){if(showcase||e.target.closest('.c8-web-dial__guide'))return;if(!isTapClick())return;
 /* 빈 곳 클릭 = 시연용 한 번 튕김(코드에는 빈 곳 탭 동작 없음 · 움직임 단추가 끌기를 못 하므로 둠) */
 sim.v=-V_MAX;ensureLoop()});
/* ── 아래 안내 글(DialBottomBar.tsx:39·158) ── */
var GUIDE=P.querySelector('.c8-web-dial__guide');
function guideIn(){if(!GUIDE)return;if(RM){GUIDE.style.opacity=1;return}GUIDE.style.transition='none';GUIDE.style.opacity=0;void GUIDE.offsetWidth;GUIDE.style.transition='opacity '+GUIDE_FADE+'ms ease-out';GUIDE.style.opacity=1}
if(GUIDE){GUIDE.style.zIndex=1000;GUIDE.addEventListener('click',function(e){e.stopPropagation();if(showcase)return;if(e.altKey)runShowcase();else guideIn()})}
/* ── 쇼케이스(useDialShowcase · DialShowcaseOverlay) ── */
var STAGES=[[[['다이얼',1],['을']],[['돌리면서']],[['팔로잉',1],['을']],[['만나보세요']]],[[['8명',1],['의']],[['팔로잉',1],['을']],[['만들면']],[['시작돼요']]],[[['8명',1],['을']],[['팔로우해']],[['다이얼',1],['을']],[['돌려봐요']]]];
var FOLLOWING=3,BTN_LABEL=FOLLOWING<=0?'첫 팔로우 시작':(8-FOLLOWING)+'명 더 팔로우 하기';
function lineEm(line){return line.reduce(function(w,sg){return w+[].slice.call(sg[0]).reduce(function(a,ch){return a+(ch===' '?.3:/[0-9A-Za-z]/.test(ch)?.6:1)-.02},0)},0)}
function runShowcase(){var panelW=W*339/375,padX=20*U,gap=24*U,timer=null,flashEl=null;
 var ov=document.createElement('div');ov.setAttribute('data-view','DialShowcaseOverlay · 딤 rgba(18,18,18,.5) 240ms ease-out · 패널 339/375 폭');ov.setAttribute('data-press','쇼케이스 닫기 → 원래 다이얼');
 ov.style.cssText='position:absolute;inset:0;z-index:1001;cursor:pointer;background:rgba(18,18,18,.5);opacity:0;transition:opacity '+SC_FADE+'ms ease-out';
 ov.innerHTML='<div style="position:absolute;right:0;top:0;bottom:0;width:'+panelW+'px;background-image:linear-gradient(269.3deg,var(--bgBase) 34.2%,rgba(18,18,18,0) 98.6%)"><div class="wnd-copy" style="position:absolute;left:0;right:0;top:'+CY+'px;transform:translateY(-50%);display:flex;flex-direction:column;align-items:flex-end;gap:'+gap+'px;padding-inline:'+padX+'px"></div></div>';
 P.appendChild(ov);var copy=ov.querySelector('.wnd-copy');if(GUIDE)GUIDE.style.visibility='hidden';sim.labels=false;
 function later(ms,fn){clearTimeout(timer);timer=setTimeout(fn,ms)}
 var stage=0,lines=[],btn=null;
 function drawStage(i){var L=STAGES[i],fs=Math.min(52*U,(panelW-padX*2)/Math.max.apply(null,L.map(lineEm)));
  copy.innerHTML='<div style="width:100%;font-family:Pretendard,sans-serif;font-size:'+fs.toFixed(2)+'px;font-weight:700;line-height:1.2;letter-spacing:-.02em;text-align:right;color:#fff">'+L.map(function(l){return '<div class="wnd-line" style="opacity:0;transform:translateY(8px);transition:'+(RM?'none':'opacity '+(SC_STEP*2)+'ms ease-in-out,transform '+(SC_STEP*2)+'ms ease-in-out')+'">'+l.map(function(sg){return '<span style="display:inline;color:'+(sg[1]?'var(--textBrand)':'inherit')+'">'+sg[0]+'</span>'}).join('')+'</div>'}).join('')+'</div>'+
  (i===STAGES.length-1?'<button type="button" class="wnd-follow" style="height:'+(60*U)+'px;padding-inline:'+(24*U)+'px;border:none;border-radius:9999px;background:var(--actionPrimaryBg);color:var(--actionPrimaryText);font:700 18px/1.5 Pretendard,sans-serif;letter-spacing:-.03em;white-space:nowrap;opacity:0;transform:translateY(8px);transition:opacity 260ms ease-out,transform 260ms ease-out">'+BTN_LABEL+'</button>':'');
  lines=[].slice.call(copy.querySelectorAll('.wnd-line'));btn=copy.querySelector('.wnd-follow')}
 function show(el){if(el){el.style.opacity=1;el.style.transform='translateY(0)'}}
 function enterStage(i,center,ang,ratio){stage=i;if(flashEl){flashEl.style.animation='';flashEl=null}drawStage(i);startDrill(center,boardAround(center,10+i),ang,ratio);onFrameEnd=function(){if(sim.mode==='detail'){onFrameEnd=null;standing()}};ensureLoop()}
 function standing(){ov.style.opacity=1;later(SC_FADE,function(){reveal(0)})}
 function reveal(n){sim.v=ONE_SLOT;ensureLoop();show(lines[n]);if(n+1<lines.length){later(SC_STEP,function(){reveal(n+1)});return}
  if(stage>=STAGES.length-1){show(btn);return}later(SC_REST-SC_FLASH,press)}
 function press(){var side=stage%2===0?'below':'above',orr=sim.orb*D2R;
  var pl=sim.sats.filter(function(st){return st.on}).map(function(st){var a=slotRad(st.slot)+orr;return {st:st,a:a,v:st.r*Math.sin(a),x:CX+st.r*Math.cos(a)}});
  var on=pl.filter(function(p){return p.x-SDIA/2>=0}),pick;
  if(!on.length)pick=pl.reduce(function(b,p){return p.x>b.x?p:b});else{var sd=on.filter(function(p){return side==='below'?p.v>0:p.v<0}),f=(sd.length?sd:on).sort(function(a,b){return Math.abs(b.v)-Math.abs(a.v)});pick=f[1]||f[0]}
  flashEl=seatDom[pick.st.slot].el;flashEl.style.animation=RM?'':'wndFlash '+SC_FLASH+'ms ease-in-out';
  later(SC_FLASH,function(){enterStage(stage+1,pick.st.p,pick.a,pick.st.r/OR)})}
 showcase={close:function(){clearTimeout(timer);onFrameEnd=null;if(flashEl)flashEl.style.animation='';ov.remove();showcase=null;sim.labels=true;if(GUIDE)GUIDE.style.visibility='';history=[];sim.people=seatPeople.slice();startDrill(ME,sim.people,0,1);guideIn()}};
 ov.addEventListener('click',function(e){e.stopPropagation();showcase.close()});
 enterStage(0,POOL[5],0,1)}
/* ── 첫 모습: 화면에 들어오면 판이 오른쪽 궤도 끝에서 들어옴(DIAL_ENTRY_SEAT_ANGLE_RAD 0 · RADIUS_RATIO 1) ── */
seatPeople.forEach(function(p,s){dress(s,p)});
if(RM){settle();render()}else{startDrill(ME,seatPeople.slice(),0,1);guideIn()}
})();

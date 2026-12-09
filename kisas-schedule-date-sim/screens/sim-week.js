(function(){
  const Q=new URLSearchParams(location.search);
  const D=(s)=>{const [y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d));};
  const K=(d)=>d.toISOString().slice(0,10);
  const add=(d,n)=>new Date(d.getTime()+n*864e5);
  const WD='일월화수목금토';
  const range=(a,b)=>{const r=[];for(let d=D(a);d<=D(b);d=add(d,1))r.push(K(d));return r;};
  const camp=range('2027-01-11','2027-01-20');
  const C1=[['오전','10:00','AI 작곡','팀곡 키워드 고르기','오프라인 · 키사스 캠프 본관 2층 미디실','김태윤 강사, 송나라 보컬 강사'],['오후','2:00','인문학 토론','이카루스 읽고 질문 만들기','오프라인 · 세미나실 B','James Miller']];
  const POST={'2027-02-12':[['오후','4:00','보컬 레슨','포스트캠프 1회차 · 녹음 점검','온라인 · 줌','송나라 보컬 강사']],'2027-03-06':[['오전','11:00','AI 작곡','포스트캠프 2회차 · 편곡','온라인 · 줌','김태윤 강사']]};
  const S={
    1:{today:'2026-12-09',sched:{}},
    2:{today:'2026-12-09',sched:Object.fromEntries(camp.map(d=>[d,C1]))},
    3:{today:'2027-01-14',sched:Object.fromEntries(camp.map(d=>[d,C1]))},
    4:{today:'2027-02-08',sched:Object.assign(Object.fromEntries(camp.map(d=>[d,C1])),POST)}
  };
  const sc=S[Q.get('s')||'1'];
  const START=+(Q.get('ws')||1);        // 주 시작 = 월요일(1)
  const UI=Q.get('ui')||'a';            // a = 원형 선택 · b = B-1 정본 칸 그대로 · b2 = B-2 정본 칸을 7칸 폭에 맞춤
  const TODAY_BTN=Q.get('tb')||'always'; // 오늘 단추 늘 보임
  const weekStart=(k)=>{const d=D(k);return K(add(d,-((d.getUTCDay()-START+7)%7)));};
  const tWeek=D(weekStart(sc.today));
  const SPAN=60;                       // 시뮬레이션은 앞뒤 60주만 그림(실제 앱은 제한 없음)
  const weeks=[];for(let i=-SPAN;i<=SPAN;i++)weeks.push(K(add(tWeek,i*7)));
  let sel=Q.get('at')||sc.today;

  // 정본 날짜 줄 자리를 비우고 주간 뷰로 다시 짠다
  const strip=document.getElementById('v2b-strip');
  const wrap=strip.parentElement;
  const card=document.querySelector('.cbm-meet').cloneNode(true);
  const host=document.createElement('div'); host.id='sim-body';
  let n=wrap.nextElementSibling;
  while(n && !(n.getAttribute('style')||'').includes('height:140px')){const x=n.nextElementSibling;n.remove();n=x;}
  wrap.after(host);
  wrap.setAttribute('data-view','날짜 영역 · 주간 뷰(제안) · 첫 진입 = 오늘이 든 주 · 오늘 선택');
  wrap.style.padding='12px 0 0';
  wrap.innerHTML=`
  <div style="position:relative;display:flex;align-items:center;justify-content:center;height:44px;padding:0 16px" data-view="년/월 · 선택한 날짜의 년/월">
    <span id="prevW" role="button" aria-label="이전 달" data-view="이전 달 화살표 · 그 달 1일 선택" style="width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;color:var(--textTertiary);cursor:pointer"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <span id="ym" style="min-width:150px;text-align:center;font:var(--font-headingLg);font-weight:700;letter-spacing:var(--tracking-headingLg);color:var(--textPrimary)"></span>
    <span id="nextW" role="button" aria-label="다음 달" data-view="다음 달 화살표 · 그 달 1일 선택" style="width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;color:var(--textTertiary);cursor:pointer"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <span id="todayBtn" role="button" data-view="오늘 단추 · 누르면 오늘이 든 주로 가서 오늘 선택" style="position:absolute;right:16px;top:50%;transform:translateY(-50%);height:32px;padding:0 12px;border-radius:var(--radius-pill);background:var(--bgSurface);color:var(--textPrimary);display:inline-flex;align-items:center;font:var(--font-labelMdBold);letter-spacing:var(--tracking-labelMdBold);cursor:pointer">오늘</span>
  </div>
  <div style="display:${UI==='a'?'grid':'none'};grid-template-columns:repeat(7,1fr);padding:8px 12px 4px" data-view="요일 머리(월~일)">${[0,1,2,3,4,5,6].map(i=>WD[(i+START)%7]).map(w=>`<span style="text-align:center;font:var(--font-labelMd);letter-spacing:var(--tracking-labelMd);color:var(--textTertiary)">${w}</span>`).join('')}</div>
  <div id="pager" class="c8-qa-scroll" style="display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none" data-view="주 넘김 · 좌우로 밀면 지난주/다음주"></div>`;
  const pager=wrap.querySelector('#pager'), ym=wrap.querySelector('#ym'), tb=wrap.querySelector('#todayBtn');
  if(UI==='b2')pager.style.marginTop='12px';
  if(UI==='b'){pager.style.marginTop='12px';pager.style.gap='8px';pager.style.padding='0 16px';pager.style.scrollSnapType='none';}

  function cellB(k){
    const d=D(k), isSel=k===sel, isToday=k===sc.today, has=!!sc.sched[k];
    const bg=isSel?'var(--bgBrand)':'var(--bgSurface)';
    const wd=isSel?'var(--textInverse)':'var(--textTertiary)';
    const num=isSel?'var(--textInverse)':isToday?'var(--textBrand)':'var(--textPrimary)';
    return `<span data-k="${k}" data-view="날짜 칸(정본 모양)${isToday?' · 오늘':''}" style="position:relative;${UI==='b'?'flex:none;width:60px;':''}height:80px;border-radius:var(--radius-20);background:${bg};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;cursor:pointer;${isToday&&!isSel?'box-shadow:inset 0 0 0 1.5px var(--bgBrand);':''}">
      <span style="font:var(--font-labelLg);letter-spacing:var(--tracking-labelLg);color:${wd}">${WD[d.getUTCDay()]}</span>
      <i style="width:${UI==='b'?16:14}px;height:1.5px;background:${wd};opacity:.5"></i>
      <b style="font:var(--font-headingLg);font-weight:700;letter-spacing:var(--tracking-headingLg);color:${num}">${d.getUTCDate()}</b>
      ${has?`<em data-view="일정 있는 날 점" style="position:absolute;bottom:5px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:${isSel?'var(--textInverse)':'var(--bgBrand)'}"></em>`:''}</span>`;
  }
  function cell(k){
    if(UI==='b'||UI==='b2') return cellB(k);
    const d=D(k), isSel=k===sel, isToday=k===sc.today, has=!!sc.sched[k];
    const fg=isSel?'var(--textInverse)':isToday?'var(--textBrand)':'var(--textPrimary)';
    return `<span data-k="${k}" style="position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;height:56px;cursor:pointer">
      <b style="width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:${isSel?'var(--bgBrand)':'transparent'};color:${fg};font:var(--font-headingMd);font-weight:${isSel||isToday?700:500}">${d.getUTCDate()}</b>
      <em style="position:absolute;bottom:0;width:5px;height:5px;border-radius:50%;background:${has?'var(--bgBrand)':'transparent'}" ${has?'data-view="일정 있는 날 점"':''}></em></span>`;
  }
  function drawPager(){
    if(UI==='b'){
      const all=[];weeks.forEach(w=>all.push(...range(w,K(add(D(w),6)))));
      pager.innerHTML=all.map(cell).join('');
      pager.querySelectorAll('[data-k]').forEach(c=>c.onclick=()=>{sel=c.dataset.k;update();});
      return;
    }
    pager.innerHTML=weeks.map(w=>`<div data-w="${w}" style="flex:none;width:100%;scroll-snap-align:start;display:grid;grid-template-columns:repeat(7,1fr);${UI==='b2'?'gap:6px;padding:0 16px':'padding:0 12px'};box-sizing:border-box">${range(w,K(add(D(w),6))).map(cell).join('')}</div>`).join('');
    pager.querySelectorAll('[data-k]').forEach(c=>c.onclick=()=>{sel=c.dataset.k;update();});
  }
  function goWeek(k,smooth){
    if(UI==='b'){const el=pager.querySelector(`[data-k="${weekStart(k)}"]`),se=pager.querySelector(`[data-k="${k}"]`);let x=el.offsetLeft-pager.offsetLeft-16;const xs=se.offsetLeft-pager.offsetLeft;if(xs+60>x+pager.clientWidth-16)x=xs+60+16-pager.clientWidth;pager.scrollTo({left:x,behavior:smooth?'smooth':'auto'});return;}
    const i=weeks.indexOf(weekStart(k));
    pager.scrollTo({left:i*pager.clientWidth,behavior:smooth?'smooth':'auto'});
  }
  function update(){
    const d=D(sel);
    ym.innerHTML=`<span style="color:var(--textTertiary)">${d.getUTCFullYear()}년</span> ${d.getUTCMonth()+1}월`;
    tb.style.visibility=(TODAY_BTN==='always'||sel!==sc.today)?'visible':'hidden';
    document.body.dataset.sel=sel;
    const left=pager.scrollLeft; drawPager(); pager.scrollLeft=left;
    drawBody();
  }
  // 주를 넘기면 선택은 넘긴 주의 같은 요일로 옮긴다
  let tmr;
  pager.addEventListener('scroll',()=>{if(UI==='b')return;clearTimeout(tmr);tmr=setTimeout(()=>{
    const w=weeks[Math.round(pager.scrollLeft/pager.clientWidth)];
    if(w && w!==weekStart(sel)){const off=(D(sel).getUTCDay()-START+7)%7; sel=K(add(D(w),off)); update();}
  },120);});
  tb.onclick=()=>{sel=sc.today;update();goWeek(sel,true);};
  // 화살표 = 달 이동 · 그 달 1일을 고르고 1일이 든 주를 보여 줌
  const stepM=(n)=>{const d=D(sel);sel=K(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1)));update();goWeek(sel,true);};
  wrap.querySelector('#prevW').onclick=()=>stepM(-1);
  wrap.querySelector('#nextW').onclick=()=>stepM(1);

  function drawBody(){
    const list=sc.sched[sel]||[];
    host.innerHTML='<div style="height:20px"></div>';
    if(list.length){
      list.forEach(r=>{const c=card.cloneNode(true);
        c.querySelector('.cbm-meet__date small').textContent=r[0];c.querySelector('.cbm-meet__date b').textContent=r[1];
        const tag=c.querySelector('.cbm-meet__main span span');if(tag)tag.textContent=r[2];
        const tw=document.createTreeWalker(c.querySelector('.cbm-meet__main'),NodeFilter.SHOW_TEXT);let tn;
        while((tn=tw.nextNode())){const v=tn.nodeValue.trim(); if(!v||v===r[2])continue;
          if(/키워드|이카루스/.test(v))tn.nodeValue=r[3]; else if(/^(오프라인|온라인)/.test(v))tn.nodeValue=r[4]; else if(/강사|Miller/.test(v))tn.nodeValue=r[5];}
        c.style.marginBottom='12px';
        host.appendChild(c);});
    } else {
      host.insertAdjacentHTML('beforeend','<div style="margin:0 16px;padding:32px 24px;border-radius:var(--radius-20);background:var(--bgSurface);display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px"><b style="font:var(--font-headingMdBold);letter-spacing:var(--tracking-headingMdBold);color:var(--textPrimary)">이날은 일정이 없어요</b><span style="font:var(--font-bodyMd);letter-spacing:var(--tracking-bodyMd);color:var(--textSecondary);word-break:keep-all">다른 클래스도 둘러보고 더 골라 보세요.</span><span style="margin-top:12px;height:48px;padding:0 24px;border-radius:var(--radius-pill);background:var(--bgBrand);color:var(--textInverse);display:inline-flex;align-items:center;font:var(--font-bodyMdBold)">클래스 둘러보기</span></div>');
    }
    const next=Object.keys(sc.sched).sort().find(k=>k>sel);
    if(next){
      const d=D(next);
      const row=document.createElement('div');
      row.setAttribute('data-view','다음 일정 줄 · 누르면 그 날짜가 든 주로 가서 그 날짜 선택');
      row.style.cssText='margin:12px 16px 0;min-height:56px;padding:0 16px;border-radius:12px;background:var(--bgSurface);display:flex;align-items:center;justify-content:space-between;font:var(--font-bodyMd);letter-spacing:var(--tracking-bodyMd);color:var(--textSecondary);cursor:pointer';
      row.innerHTML=`<span>다음 일정 · ${d.getUTCMonth()+1}월 ${d.getUTCDate()}일(${WD[d.getUTCDay()]}) ${sc.sched[next].length}개</span><b style="color:var(--textBrand)">보기</b>`;
      row.onclick=()=>{sel=next;update();goWeek(sel,true);};
      host.appendChild(row);
    }
  }
  drawPager(); update(); goWeek(sel,false);
})();

(function(){
  const D=(s)=>{const [y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d));};
  const K=(d)=>d.toISOString().slice(0,10);
  const add=(d,n)=>new Date(d.getTime()+n*864e5);
  const WD='일월화수목금토';
  const range=(a,b)=>{const r=[];for(let d=D(a);d<=D(b);d=add(d,1))r.push(K(d));return r;};
  const camp=range('2027-01-11','2027-01-20');
  const C1=[['오전','10:00','AI 작곡','팀곡 키워드 고르기','오프라인 · 키사스 캠프 본관 2층 미디실','김태윤 강사, 송나라 보컬 강사'],['오후','2:00','인문학 토론','이카루스 읽고 질문 만들기','오프라인 · 세미나실 B','James Miller']];
  const POST={'2027-02-12':[['오후','4:00','보컬 레슨','포스트캠프 1회차 · 녹음 점검','온라인 · 줌','송나라 보컬 강사']],'2027-03-06':[['오전','11:00','AI 작곡','포스트캠프 2회차 · 편곡','온라인 · 줌','김태윤 강사']],'2027-04-10':[['오후','3:00','인문학 토론','포스트캠프 3회차 · 가사 발표','오프라인 · 한양대 ERICA','James Miller']]};
  const S={
    1:{today:'2026-12-09',sched:{}},
    2:{today:'2026-12-09',sched:Object.fromEntries(camp.map(d=>[d,C1]))},
    3:{today:'2027-01-14',sched:Object.fromEntries(camp.map(d=>[d,C1]))},
    4:{today:'2027-02-08',sched:Object.assign(Object.fromEntries(camp.map(d=>[d,C1])),POST)},
    5:{today:'2027-06-09',sched:Object.assign(Object.fromEntries(camp.map(d=>[d,C1])),POST)}
  };
  const sc=S[new URLSearchParams(location.search).get('s')||'1'];
  // 정책: 오늘이 든 주(월~일) 기준 지난주~다음주 3주는 모든 날짜 · 그 밖은 내 일정이 있는 날짜만
  const t=D(sc.today), mon=add(t,-((t.getUTCDay()+6)%7));
  const base=range(K(add(mon,-7)),K(add(mon,13)));
  const days=[...new Set([...base,...Object.keys(sc.sched)])].sort();
  let sel=sc.today;
  const strip=document.getElementById('v2b-strip');
  const wrap=strip.parentElement;
  const label=wrap.querySelector('[data-view^="고른 날짜"]');
  const cellOn=strip.querySelector('[data-view="날짜 칸 · 고른 날"]').cloneNode(true);
  const cellOff=strip.querySelector('[data-view="날짜 칸"]').cloneNode(true);
  const card=document.querySelector('.cbm-meet').cloneNode(true);
  // 날짜 줄 뒤 내용 영역(정본 일정 카드·다음 일정 줄)을 비우고 다시 그린다
  const host=document.createElement('div'); host.id='sim-body';
  let n=wrap.nextElementSibling;
  while(n && !(n.getAttribute('style')||'').includes('height:140px')){const x=n.nextElementSibling;n.remove();n=x;}
  wrap.after(host);
  const md=(k)=>{const d=D(k);return `${d.getUTCMonth()+1}월 ${d.getUTCDate()}일`;};
  function drawStrip(){
    strip.innerHTML='';
    days.forEach((k,i)=>{
      const prev=days[i-1];
      if(prev && K(add(D(prev),1))!==k){
        const g=document.createElement('span');
        const newMonth=D(prev).getUTCMonth()!==D(k).getUTCMonth();
        g.setAttribute('data-view','날짜 건너뜀 표시 · 새 부품(디자인 확인 필요)');
        g.style.cssText='flex:none;width:34px;height:80px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--textTertiary);font:var(--font-labelMd);letter-spacing:var(--tracking-labelMd)';
        const newYear=D(prev).getUTCFullYear()!==D(k).getUTCFullYear();
        g.innerHTML=newMonth?`<span style="white-space:nowrap;font-weight:700;text-align:center;line-height:1.3">${newYear?String(D(k).getUTCFullYear()).slice(2)+'년<br>':''}${D(k).getUTCMonth()+1}월</span>`:'<span style="font-size:18px;line-height:1">⋮</span>';
        strip.appendChild(g);
      }
      const c=(k===sel?cellOn:cellOff).cloneNode(true);
      c.querySelector('span').textContent=WD[D(k).getUTCDay()];
      c.querySelector('b').textContent=D(k).getUTCDate();
      c.dataset.k=k;
      c.style.position='relative';
      if(sc.sched[k]){const dot=document.createElement('em');dot.setAttribute('data-view','일정 있는 날 점 · 제안');
        dot.style.cssText='position:absolute;bottom:10px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:'+(k===sel?'var(--textInverse)':'var(--bgBrand)');c.appendChild(dot);}
      c.onclick=()=>{sel=k;render(false);};
      strip.appendChild(c);
    });
  }
  function drawBody(){
    label.textContent=`${md(sel)} ${WD[D(sel).getUTCDay()]}요일`;
    const list=sc.sched[sel]||[];
    let h='<div style="height:24px"></div>';
    host.innerHTML=h;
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
      row.style.cssText='margin:12px 16px 0;min-height:56px;padding:0 16px;border-radius:12px;background:var(--bgSurface);display:flex;align-items:center;justify-content:space-between;font:var(--font-bodyMd);letter-spacing:var(--tracking-bodyMd);color:var(--textSecondary);cursor:pointer';
      row.innerHTML=`<span>다음 일정 · ${d.getUTCMonth()+1}월 ${d.getUTCDate()}일(${WD[d.getUTCDay()]}) ${sc.sched[next].length}개</span><b style="color:var(--textBrand)">보기</b>`;
      row.onclick=()=>{sel=next;render(true);};
      host.appendChild(row);
    }
  }
  function render(scroll){
    const keep=strip.scrollLeft; drawStrip(); drawBody();
    const el=strip.querySelector(`[data-k="${sel}"]`);
    strip.scrollLeft = scroll? el.offsetLeft-strip.clientWidth/2+30 : keep;
  }
  render(true);
  const look=new URLSearchParams(location.search).get('look');
  if(look==='end'){strip.scrollLeft=strip.scrollWidth;} else if(look){const el=strip.querySelector(`[data-k="${look}"]`); if(el) strip.scrollLeft=el.offsetLeft-16;}
})();

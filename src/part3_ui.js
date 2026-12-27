/* ================= UI-хелперы и экраны ================= */
const SLOTS=[['b','Завтрак'],['l','Обед'],['d','Ужин'],['s','Перекус']];
const STL={new:'Ждёт повара',taken:'Повар принял',cook:'Готовится',ready:'Готово — забирай!',done:'Выполнен'};

function roll(b,t,up=1){if(!b)return;clearTimeout(b._t);const c=b.lastElementChild,prev=c?c.textContent.trim():'';if(prev===String(t))return;b.classList.toggle('dn',!up);b.innerHTML=`${prev?`<span class="no">${prev}</span>`:''}<span class="ni">${t}</span>`;b._t=setTimeout(()=>{b.innerHTML=`<span>${t}</span>`},450)}

function ctl(d,f,b2){const n=S.cart[d.id]||0;return n?`<div class="st v"><button class="rp" data-a="add" data-id="${d.id}" aria-label="Добавить">${ic('add',18)}</button>${rb(n)}<button class="rp" data-a="sub" data-id="${d.id}" aria-label="Убрать">${ic('rem',18)}</button></div>`:`<button class="plus rp ${b2?'in2':''}" data-a="add" data-id="${d.id}" aria-label="В корзину">${ic('add')}</button>`}
function card(d,index=0){const servings=Math.max(1,+d.b||1);return`<div class="card rp" style="--card-index:${Math.min(12,index)}" data-a="open" data-id="${d.id}">${pic(d,icOf(d),'',mOf(d),'data-icon')}<div class="ci"><b class="title">${esc(d.n)}</b><div class="meta"><span class="mi">${ic('clock',13)}${Number.isFinite(+d.t)?+d.t:0} мин</span><span class="mi">${ic('fire',13)}${Number.isFinite(+d.k)?+d.k:0} ккал</span><span>${servings} ${pl(servings,'порция','порции','порций')}</span></div><div class="tags">${tags(d)}</div></div><div class="ctlw" data-cid="${d.id}">${ctl(d)}</div></div>`}

let randOrder=new Map();
function filteredDishes(){
  const qq=q.trim().toLowerCase();
  let l=DL().filter(d=>(flt=='Все'||dishCategoryKey(d)===categoryKey(flt))&&(!qq||(d.n+d.tg+d.ing).toLowerCase().includes(qq)));
  const dir=sortDir<0?-1:1;
  if(sortBy=='def'){l.forEach(d=>{if(!randOrder.has(d.id))randOrder.set(d.id,Math.random())});l=l.map(d=>({d,k:randOrder.get(d.id)})).sort((a,b)=>a.k-b.k).map(x=>x.d)}
  else if(sortBy=='name')l=[...l].sort((a,b)=>dir*a.n.localeCompare(b.n,'ru'));
  else if(sortBy=='kcal')l=[...l].sort((a,b)=>dir*(a.k-b.k));
  else if(sortBy=='time')l=[...l].sort((a,b)=>dir*(a.t-b.t));
  return l;
}
function list(){
  const allCount=DL().length,l=filteredDishes();
  return`<div class="count-line">${l.length} ${pl(l.length,'блюдо','блюда','блюд')} из ${allCount}</div>`+(l.length?`<div class="grid">${l.map((d,i)=>card(d,i)).join('')}</div>`:empty('search','Ничего не найдено.<br>Измените запрос или категорию.'));
}
const chips=()=>{ensureDishCategories();const all=DL();return chip('Все',all.length)+S.cats.map(c=>chip(c,all.filter(x=>dishCategoryKey(x)===categoryKey(c)).length)).join('')};
const chip=(c,count)=>{const ci=c=='Все'?ic('grid',16):fs(catIc(c),16);return`<button class="chip rp ${categoryKey(c)===categoryKey(flt)?'on':''}" data-a="flt" data-id="${esc(c)}">${ci}${esc(c)}<b class="cnt">${count}</b></button>`};

const tmR=ids=>{const t=ids.map(id=>recipeMinutes(dish(id),recipePortions(dish(id),S.cart[id])));return[Math.max(...t),t.reduce((a,b)=>a+b,0)]};
const timeRangeContent=(a,b)=>a===b?`<span>${a}</span>`:`<span>${a}</span><i aria-hidden="true">–</i><span>${b}</span>`;
const timeRangeMetric=(a,b)=>`<b class="cart-time-range" role="text" aria-label="${a===b?a:`${a}–${b}`} минут">${timeRangeContent(a,b)}</b>`;
function cartTot(){const ids=cids(),kc=ids.reduce((a,id)=>a+S.cart[id]*dish(id).k*Math.max(1,+dish(id).b||1),0),[a,b]=tmR(ids),n=portionCnt();return`<div class="sumb">${nb(n)}<span class="lbl">${pl(n,'порция','порции','порций')}</span></div><div class="sumb b2">${nb(kc)}<span class="lbl">ккал на весь заказ</span></div><div class="sumb">${timeRangeMetric(a,b)}<span class="lbl">минут на готовку</span>${a==b?'':`<small>вместе ${a}, по очереди ${b}</small>`}</div><div class="sumb b2">${nb(ids.length)}<span class="lbl">${pl(ids.length,'блюдо','блюда','блюд')}</span></div>`}
function updTot(up){
  const h=$('#ctot');if(!h||!cids().length)return;
  const ids=cids(),kc=ids.reduce((a,id)=>a+S.cart[id]*dish(id).k*Math.max(1,+dish(id).b||1),0),[a,b]=tmR(ids),n=portionCnt();
  if(!!h.querySelector('small')!==(a!=b)){h.innerHTML=cartTot();return}
  const box=h.querySelectorAll('.sumb');
  nfSet(box[0].querySelector('.nf'),n);nfSet(box[1].querySelector('.nf'),kc);nfSet(box[3].querySelector('.nf'),ids.length);
  const range=box[2].querySelector('.cart-time-range');if(range){range.innerHTML=timeRangeContent(a,b);range.setAttribute('aria-label',`${a===b?a:`${a}–${b}`} минут`)}
  box[0].querySelector('.lbl').textContent=pl(n,'порция','порции','порций');
  box[3].querySelector('.lbl').textContent=pl(ids.length,'блюдо','блюда','блюд');
  const sm=h.querySelector('small');if(sm)sm.textContent=`вместе ${a}, по очереди ${b}`;
}
function cartNeed(){const n=need(),miss=n.filter(i=>have(i.n,i.u)<i.q),active=!!(CK?.active&&!CK.orderId),label=active?(CK.done?'Завершить готовку':'Продолжить готовку'):'Начать готовить',action=active?'cookResume':'cook';return`<div class="sec"><h3>${ic('bag',20)}Продукты на заказ</h3><table class="tb"><tr><th>Продукт</th><th>Нужно</th><th>В наличии</th></tr>${n.map(i=>{const hv=have(i.n,i.u),ok=hv>=i.q;return`<tr><td>${esc(cap(i.n))}</td><td>${fm(i.q)} ${esc(i.u)}</td><td><span class="pl ${ok?'':'er'}">${ok?'хватает':'не хватает '+fm(i.q-hv)+' '+esc(i.u)}</span></td></tr>`}).join('')}</table></div><div class="row" style="margin-top:12px;justify-content:center">${miss.length?`<button class="btn2 rp" style="flex:1;min-width:180px" data-a="tobuy">В список покупок (${miss.length})</button>`:''}<button class="btn rp" style="flex:1;min-width:180px" data-a="${action}">${ic(active?'play':'play',20)}${label}</button></div>`}
const rowMeta=(d,n)=>`${n} ${pl(n,'блюдо','блюда','блюд')}`;

/* ---------- карточка заказа ---------- */
function ordName(o){return o.by||'Гость'}
function ordItems(o){return Object.entries(o.c||{}).map(([id,n])=>(dish(id)?.n||'?')+' ×'+n).join(', ')}
// Маска вращается в собственной системе координат. Фото не трансформируется.
const cookFlower=(()=>{
  const point=(i,r)=>{const a=i*Math.PI/12;return [.5+r*Math.cos(a),.5+r*Math.sin(a)]};
  const points=Array.from({length:24},(_,i)=>point(i,i%2 ? .418 : .525));
  const mid=(a,b)=>a.map((x,i)=>(x+b[i])/2);
  return 'M'+mid(points[23],points[0])+points.map((pt,i)=>`Q${pt} ${mid(pt,points[(i+1)%24])}`).join('')+'Z';
})();
function cookPhotoArt(d,orderId){
  const id='cook-photo-'+String(orderId).replace(/[^a-zA-Z0-9_-]/g,'');
  const spin=matchMedia('(prefers-reduced-motion: reduce)').matches?'':'<animateTransform attributeName="transform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="64s" repeatCount="indefinite"/>';
  return `<div class="cook-art" aria-hidden="true">
    <svg viewBox="0 0 1 1" class="cd-outline"><defs><clipPath id="${id}" clipPathUnits="objectBoundingBox"><path d="${cookFlower}">${spin}</path></clipPath></defs>
    <path d="${cookFlower}" stroke="currentColor" stroke-width=".006" fill="none">${spin}</path></svg>
    <div class="cd-photo" style="clip-path:url(#${id})">${d?pic(d,icOf(d),'big',mOf(d)):ic('pot',32)}</div>
  </div>`;
}
function digestStart(o){
  const raw=o.cookTs;
  const stamp=Number(raw)||Date.parse(raw||'');
  if(stamp>0)return stamp<1e11?stamp*1000:stamp;
  // Старые заказы без отметки начала: не вычитать время ожидания заказа.
  const key='edulka:cook-start:'+o.id;
  try{const start=Number(localStorage.getItem(key))||Date.now();localStorage.setItem(key,String(start));return start}catch{return Date.now()}
}
const digestNumber=n=>{const s=String(n);return`<span class="nf cd-nf" data-nf="${s}" role="text" aria-label="${s}">${nfHTML(s)}</span>`};
function digestClock(end){
  if(!end)return{shape:'unknown',values:[],html:'<div class="cd-time">—</div><span class="cd-left">время не указано</span>'};
  const delta=end-Date.now(),minutes=Math.max(1,delta>0?Math.ceil(delta/60000):Math.floor(-delta/60000));
  if(delta<=0&&delta>-60000)return{shape:'due',values:[],html:'<div class="cd-time cd-hours">Пора!</div><span class="cd-left">время вышло</span>'};
  const h=Math.floor(minutes/60),m=minutes%60,label=delta>0?'осталось':'сверх плана',values=[];
  const hours=h?(values.push(h),`<span class="cd-unit cd-hour-unit">${digestNumber(h)}<small>ч</small></span>`):'';
  const mins=m?(values.push(m),`<span class="cd-unit cd-minute-unit">${digestNumber(m)}<small>мин</small></span>`):'';
  const timeClass=h?'cd-hours':m?'cd-minutes-only':'';
  return{shape:`${label}:${h?1:0}:${m?1:0}`,minutesOnly:!h&&!!m,values,html:`<div class="cd-time ${timeClass}">${hours}${mins}</div><span class="cd-left">${label}</span>`};
}
function tickDigests(){
  document.querySelectorAll('[data-cook-end]').forEach(clock=>{
    const state=digestClock(+clock.dataset.cookEnd),nums=[...clock.querySelectorAll('.cd-nf')];
    if(clock.dataset.clockShape===state.shape&&nums.length===state.values.length){
      nums.forEach((num,i)=>nfSet(num,state.values[i]));
      return;
    }
    if(clock.innerHTML!==state.html){
      const next=document.createElement('div');next.innerHTML=state.html;
      const currentTime=clock.querySelector('.cd-time'),nextTime=next.querySelector('.cd-time');
      const oldHour=currentTime?.querySelector('.cd-hour-unit'),oldMinute=currentTime?.querySelector('.cd-minute-unit'),nextMinute=nextTime?.querySelector('.cd-minute-unit');
      const minuteUnit=oldMinute||oldHour;
      if(state.minutesOnly&&currentTime?.classList.contains('cd-hours')&&minuteUnit&&nextMinute){
        currentTime.classList.remove('cd-hours');currentTime.classList.add('cd-minutes-only');
        minuteUnit.classList.remove('cd-hour-unit');minuteUnit.classList.add('cd-minute-unit');
        const unit=minuteUnit.querySelector('small');if(unit)unit.textContent='мин';
        nfSet(minuteUnit.querySelector('.cd-nf'),nextMinute.querySelector('.cd-nf')?.dataset.nf||'1');
        currentTime.querySelectorAll('.cd-unit').forEach(item=>{if(item!==minuteUnit)item.remove()});
        const oldLeft=clock.querySelector('.cd-left'),newLeft=next.querySelector('.cd-left');if(oldLeft&&newLeft)oldLeft.textContent=newLeft.textContent;
        clock.dataset.clockShape=state.shape;return;
      }
      clock.innerHTML=state.html;clock.dataset.clockShape=state.shape;
      clock.querySelectorAll('.cd-nf').forEach(num=>{
        const value=num.dataset.nf;num.innerHTML=nfHTML(value,1);
        requestAnimationFrame(()=>requestAnimationFrame(()=>nfApply(num,value)));
      });
    }
  });
}
setInterval(tickDigests,1000);
document.addEventListener('visibilitychange',tickDigests);
function ordSteps(st,o={}){
  const cook=o.cookStep,base={new:.04,taken:.1,cook:.12,ready:.94,done:1};let pct=base[st]??0;
  if(st==='cook'&&cook){
    const ids=Object.keys(o.c||{}).filter(id=>dish(id)),counts=ids.map(id=>stp(dish(id)).length),total=Math.max(1,counts.reduce((sum,n)=>sum+n,0));
    let at=ids.indexOf(cook.dishId);if(at<0&&cook.dish)at=ids.findIndex(id=>dish(id)?.n===cook.dish);
    if(at>=0){const before=counts.slice(0,at).reduce((sum,n)=>sum+n,0),current=Math.max(0,Math.min(counts[at],(+cook.step||1)-1));pct=Math.min(.92,.12+.8*((before+current)/total))}
  }
  const value=Math.round(pct*100);
  return`<div class="ord-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" aria-label="Этап заказа: ${esc(STL[st]||st)} · ${value}%"><div class="ord-track"><div class="wbp-live" data-wave-key="${o.id}:progress" data-mode="determinate" data-progress="${pct}" data-h="14" data-sw="8" data-wl="22"></div></div><div class="ord-progress-foot"><span>Заказ оформлен</span><span>Готово</span></div></div>`;
}
function ordCard(o,cook){
  const st=o.st||'new',items=ordItems(o);
  let btns='';
  if(cook){
    if(st=='new')btns=`<button class="btn rp" data-a="oaccept" data-id="${o.id}">Принять</button>`;
    else if(st=='taken')btns=`<button class="btn rp" data-a="ocookit" data-id="${o.id}">${ic('play',18)}Готовить</button>`;
    else if(st=='cook')btns='';
    else if(st=='ready')btns=`<button class="btn2 rp" data-a="odone" data-id="${o.id}">Отдать заказ</button>`;
    else btns=`<button class="btn2 rp" data-a="orepeat" data-id="${o.id}">${ic('replay',18)}Повторить</button><button class="btn3 rp" data-a="odel" data-id="${o.id}">Удалить</button>`;
  }else{
    if(st=='ready')btns=`<button class="btn rp" data-a="opicked" data-id="${o.id}">${ic('check',18)}Забрал</button><button class="btn2 rp" data-a="orepeat" data-id="${o.id}">${ic('replay',18)}Повторить</button>`;
    else if(st=='done')btns=`<button class="btn2 rp" data-a="orepeat" data-id="${o.id}">${ic('replay',18)}Повторить</button><button class="btn3 rp" data-a="odel" data-id="${o.id}">Удалить</button>`;
    else btns=`<button class="btn3 rp" data-a="ocancel" data-id="${o.id}">Отменить</button>`;
  }
  const eta=(()=>{if(cook||st=='done'||st=='ready'||!o.cookTs&&st!='cook'&&!o.cookTs)return'';const ids=Object.keys(o.c||{}).filter(id=>dish(id));const total=ids.reduce((a,id)=>a+recipeMinutes(dish(id),recipePortions(dish(id),o.c[id])),0);if(!total)return'';const start=o.cookTs||o.ts||0;const left=Math.max(0,total*60000-(Date.now()-start));if(!start||!left)return'';const m=Math.ceil(left/60000);return`<span class="eta">${ic('clock',13)}<span data-eta="${o.id}" data-start="${start}" data-total="${total}">~${m} ${pl(m,'минута','минуты','минут')}</span></span>`})();
  const cooking=st==='cook'&&cook?(()=>{
    const p=o.cookStep||{},ids=Object.keys(o.c||{}).filter(x=>dish(x)),dishId=p.dishId||ids.find(x=>dish(x)?.n===p.dish)||ids[0],d0=dish(dishId),stepNo=Math.max(1,+p.step||1),stepTotal=Math.max(1,+p.total||(d0?stp(d0).length:1));
    const dishIndex=ids.indexOf(dishId),dishComplete=stepNo>=stepTotal,finishOrder=dishComplete&&ids.length>0&&dishIndex===ids.length-1,advanceDish=dishComplete&&dishIndex>=0&&dishIndex<ids.length-1;
    const ctaAction=finishOrder?'oready':'ocontinue',ctaLabel=finishOrder?'Завершить готовку':advanceDish?'Следующее блюдо':'Продолжить готовку';
    const total=ids.reduce((sum,id)=>sum+recipeMinutes(dish(id),recipePortions(dish(id),o.c[id])),0)||recipeMinutes(d0);
    const savedMs=Math.max(0,+o.cookSavedMs||0),end=total?digestStart(o)+Math.max(0,total*60000-savedMs):0,timer=digestClock(end);
    const stepProgress=Math.min(1,stepNo/stepTotal),title=esc(p.dish||d0?.n||'Ваш заказ');
    return `<div class="cd-shell"><div class="cook-digest">
      ${cookPhotoArt(d0,o.id)}
      <div class="cd-copy">
        <b class="cook-eyebrow">${ic('pot',22)}Сейчас готовится</b>
        <div class="cd-clock-row"><div data-cook-end="${end}" data-clock-shape="${timer.shape}">${timer.html}</div></div>
        <strong class="cd-title">${title}</strong>
        <div class="cd-progress"><span class="cook-step-meta">Шаг ${stepNo} из ${stepTotal}</span>
        <div class="cook-step-wave wbp-live" data-wave-key="${o.id}:cook-step" data-mode="determinate" data-progress="${stepProgress.toFixed(4)}" data-h="15" data-sw="6" data-wl="24" data-end-inset="5" role="progressbar" aria-valuemin="0" aria-valuemax="${stepTotal}" aria-valuenow="${stepNo}" aria-label="Шаг ${stepNo} из ${stepTotal}"></div></div>
      </div>
      <div class="cd-acts">
        <button class="btn rp cd-main" data-a="${ctaAction}" data-id="${o.id}">${finishOrder?ic('check',20,2):advanceDish?ic('r',20):ic('play',20,2)}<span>${ctaLabel}</span></button>
        <button class="btn2 rp cd-arrow" data-a="open" data-id="${dishId||''}" aria-label="Открыть рецепт"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
      </div>
    </div></div>`})():'';
  const progress=!cook&&st!='done'?`<div class="ord-guest-progress">${ordSteps(st,o)}${st=='cook'&&o.cookStep?`<div class="ord-cook-step"><b>Сейчас готовит</b><span>${esc(o.cookStep.dish||'Блюдо')} · шаг ${o.cookStep.step}/${o.cookStep.total}</span><small>${esc(o.cookStep.text||'')}</small></div>`:''}</div>`:'';
  return`<div class="ord"><div class="ord-h"><b>${esc(ordName(o))}${o.at?' · '+esc(o.at):''}</b><span class="ost o-${st}">${esc(STL[st]||st)}</span></div><div class="ord-b">${esc(items)}</div>${eta?`<div style="margin-top:6px">${eta}</div>`:''}${cooking||progress}${btns?`<div class="row ord-actions" style="margin-top:8px;gap:8px">${btns}</div>`:''}</div>`;
}

function personalCookCard(){
  const c=CK;if(!c?.active||c.orderId||!c.ids?.length)return'';
  const ids=c.ids.filter(id=>dish(id)),index=Math.max(0,ids.indexOf(c.ids[c.i])),id=ids[index],d=dish(id);if(!d)return'';
  const counts=ids.map(x=>stp(dish(x)).length),totalSteps=Math.max(1,counts.reduce((sum,n)=>sum+n,0)),before=counts.slice(0,index).reduce((sum,n)=>sum+n,0),stepNo=c.done?totalSteps:before+Math.min(counts[index],Math.max(1,(+c.s||0)+1)),pct=Math.min(1,stepNo/totalSteps),total=ids.reduce((sum,x)=>sum+recipeMinutes(dish(x),recipePortions(dish(x),S.cart[x]||1)),0),saved=Math.max(0,+c.savedMs||0),start=+c.startedAt||Date.now(),end=total?start+Math.max(0,total*60000-saved):0,timer=digestClock(end),finished=!!c.done;
  return`<div class="cd-shell"><div class="cook-digest">
    ${cookPhotoArt(d,`personal-${start}`)}
    <div class="cd-copy"><b class="cook-eyebrow">${ic('pot',22)}${finished?'Готовка завершена':'Сейчас готовится'}</b>
      <div class="cd-clock-row"><div data-cook-end="${end}" data-clock-shape="${timer.shape}">${timer.html}</div></div>
      <strong class="cd-title">${esc(d.n)}</strong>
      <div class="cd-progress"><span class="cook-step-meta">Шаг ${stepNo} из ${totalSteps}</span><div class="cook-step-wave wbp-live" data-wave-key="personal:${start}:cook-step" data-mode="determinate" data-progress="${pct.toFixed(4)}" data-h="15" data-sw="6" data-wl="24" data-end-inset="5" role="progressbar" aria-valuemin="0" aria-valuemax="${totalSteps}" aria-valuenow="${stepNo}" aria-label="Шаг ${stepNo} из ${totalSteps}"></div></div>
    </div><div class="cd-acts"><button class="btn rp cd-main" data-a="cookResume">${finished?ic('check',20,2):ic('play',20,2)}<span>${finished?'Завершить готовку':'Продолжить готовку'}</span></button><button class="btn2 rp cd-arrow" data-a="open" data-id="${id}" aria-label="Открыть рецепт"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button></div>
  </div></div>`;
}
function fridgeRows(items,loc){return items.map(i=>{const d=dl(i.x),c=d<0?'er':d<=2?'wr':'ok',s=d<0?`просрочено ${-d} дн.`:d==0?'последний день':`${d} дн. · до ${fS(i.x)}`,lv=d<0?0:d<=1?1:d<=3?2:d<=7?3:d<=14?4:5;return`<div class="fi" data-a="fopen" data-id="${i.id}" style="cursor:pointer">${pic(i,'box','sm',1)}<div class="fmid"><b class="nm">${esc(cap(i.n))}</b><div class="${c} fs">${s}</div><div class="fl"><div class="lv l${lv}">${[1,2,3,4,5].map(k=>`<i class="${k<=lv?'on':''}"></i>`).join('')}</div>${d<0?`<button type="button" class="f-expired-trash" data-a="ftrash" data-id="${esc(i.id)}" aria-label="Выбросить ${esc(i.n)}" title="В помойку"><svg class="trash-anim" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="trash-body" d="M6 7l1 13h10l1-13M10 11v6m4-6v6"/><path class="trash-lid" d="M4 7h16M9 4h6"/></svg></button>`:''}<span class="fq">${fm(i.q)} ${esc(i.u)}${isLowStock(i)?'<em class="lowt">мало</em>':''}</span></div></div></div>`}).join('')||empty(loc=='fz'?'snow':'fridge','Здесь пока пусто')}

const sortRow=()=>{
  const btn=(k,icn,lbl)=>{
    const on=sortBy==k;
    const arrow=on&&k!='def'?`<span class="sort-dir show" aria-hidden="true">${ic(sortDir>0?'arrow_up':'arrow_down',15,2.2)}</span>`:'';
    return`<button class="sort-btn rp ${on?'on':''}" data-a="sort" data-id="${k}" aria-pressed="${on}">${ic(icn,15)}<span class="sort-label">${lbl}</span>${arrow}</button>`;
  };
  return`<div class="sort-row" data-fade-scroll>${btn('def','spark','Случайно')}${btn('name','list','Имя')}${btn('kcal','fire','Ккал')}${btn('time','clock','Время')}</div>`;
};
/* ---------- экраны ---------- */
const V=[
/* 0: Меню */
()=>{
  const all=DL();
  const h1=adm()?'Что <span class="yap-pill">приготовим</span>':'Что <span class="yap-pill">поедим</span>';
  return`<div class="yap-hero">
    <div class="hero-row">
      <div class="hero-l">
        <h2 class="yap-h1">${h1}</h2>
        <p class="yap-sub">Домашние блюда, умный холодильник и список покупок — готовятся в одно касание.</p>
      </div>
      <div class="yap-seal-wrap" data-a="tab" data-id="2" role="button" tabindex="0" aria-label="Холодильник">
        <div class="yap-seal-bg"></div>
        <div class="yap-seal-txt"><b>${all.length}</b><span>${pl(all.length,'блюдо','блюда','блюд')}</span></div>
        <div class="yap-badge-dark"><span class="role-dot" aria-hidden="true"></span>${adm()?'повар':'гость'}</div>
      </div>
    </div>
    <div class="yap-code-tag" style="margin-top:10px">В корзине: ${cnt()} ${pl(cnt(),'блюдо','блюда','блюд')}</div>
  </div>
  <div class="row stock-action" style="margin:0 0 10px"><button class="btn2 rp" style="width:100%;height:42px" data-a="stock">${ic('pot',20)}Что приготовить из того, что есть</button></div>
  <div class="sbar">${ic('search',20)}<input id="qs" data-in="q" placeholder="Поиск по имени, вкусу и составу" value="${esc(q)}" enterkeyhint="search">${q?`<button class="ib rp" style="width:34px;height:34px" data-a="sclose" aria-label="Очистить">${ic('close',18)}</button>`:''}</div>
  <div id="stk" class="stick">
    <div class="chips" id="chips" data-fade-scroll>${chips()}</div>
    ${sortRow()}
  </div>
  <div id="lst">${list()}</div>`;
},
/* 1: Корзина / Заказы */
()=>{
  const ids=cids();let h='';
  const cook=adm();
  const act=OR().filter(o=>o.st!='done').sort((a,b)=>(b.ts||0)-(a.ts||0));
  const hist=OR().filter(o=>o.st=='done').sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,6);
  if(cook){
    const nw=act.filter(o=>o.st=='new');
    if(nw.length)h+=`<div class="sec"><h3>${ic('mail',20)}Новые заказы</h3>${nw.map(o=>ordCard(o,1)).join('')}</div>`;
    if(act.some(o=>o.st!='new'))h+=`<div class="sec"><h3>${ic('pot',20)}В работе</h3>${act.filter(o=>o.st!='new').map(o=>ordCard(o,1)).join('')}</div>`;
  }else{
    if(act.length)h+=`<div class="sec"><h3>${ic('mail',20)}Мои заказы</h3>${act.map(o=>ordCard(o,0)).join('')}</div>`;
  }
  if(cook&&CK?.active&&!CK.orderId)h+=personalCookCard();
  if(!ids.length){if(!act.length)h+=empty('cart','Корзина пуста.<br>Выберите блюда в меню.')}
  else h+=`<div class="sec">${ids.map(id=>{const d=dish(id),n=S.cart[id];return`<div class="fi">${pic(d,icOf(d),'sm',mOf(d))}<div data-a="open" data-id="${id}" style="cursor:pointer"><b>${esc(d.n)}</b><div class="meta" style="margin:2px 0 0" data-cm="${id}">${rowMeta(d,n)}</div></div><div class="st"><button class="rp" data-a="sub" data-id="${id}" aria-label="Убрать">${ic('rem',18)}</button>${rb(n,'data-cr="'+id+'"')}<button class="rp" data-a="add" data-id="${id}" aria-label="Добавить">${ic('add',18)}</button></div></div>`}).join('')}</div><div class="sum" id="ctot">${cartTot()}</div>`;
  h+=cook?(ids.length?`<div id="cneed">${cartNeed()}</div>`:''):(ids.length?`<div class="row center" style="margin-top:16px"><button class="btn rp" style="width:100%;max-width:440px;height:52px" data-a="order">${ic('mail',20)}<span>Отправить заказ повару</span></button></div>`:'');
  if(hist.length)h+=`<div class="sec"><h3>${ic('hist',20)}История заказов</h3>${hist.map(o=>ordCard(o,cook?1:0)).join('')}</div>`;
  return h;
},
/* 2: Холодильник */
()=>{
  const all=FR(),ex=all.filter(i=>dl(i.x)<=2).length,lo=all.filter(isLowStock).length,n1=all.filter(i=>i.loc!='fz').length,n2=all.length-n1;
  const byLoc=loc=>all.filter(i=>(i.loc||'fr')==loc).sort((a,b)=>dl(a.x)-dl(b.x));
  const k=fl=='fz'?'fz':'fr';
  return`<div class="sum"><button class="sumb rp" data-a="sumd" data-id="ex"><span class="lbl">скоро испортятся${ic('r',20)}</span><b>${ex}</b></button><button class="sumb b2 rp" data-a="sumd" data-id="lo"><span class="lbl">нужно докупить${ic('r',20)}</span><b>${lo}</b></button></div>
  <div class="sec fridge-card ${k}"><div class="seg fridge-switch ${k}"><button class="rp ${fl=='fr'?'on':''}" data-a="floc" data-id="fr">${ic('fridge',20)}Холодильник<span class="n">${n1}</span></button><button class="rp ${fl=='fz'?'on':''}" data-a="floc" data-id="fz">${ic('snow',20)}Морозилка<span class="n">${n2}</span></button></div>
  <div class="fridge-body"><div class="fridge-items"><div class="fridge-track"><div class="fridge-pane" data-loc="fr"${k=='fz'?' inert':''}><div class="fridge-content">${fridgeRows(byLoc('fr'),'fr')}</div></div><div class="fridge-pane" data-loc="fz"${k=='fr'?' inert':''}><div class="fridge-content">${fridgeRows(byLoc('fz'),'fz')}</div></div></div></div><div class="row" style="margin-top:12px"><button class="btn rp" style="width:100%" data-a="fadd">${ic('add',20)}<span>Добавить продукт</span></button></div></div></div>
  <div class="sec"><h3>${ic('bag',20)}Список покупок</h3>${SH().map(s=>`<div class="sl"><span class="sl-name">${esc(cap(s.n))}</span><span class="sl-actions"><button class="chip rp" style="height:34px;padding:0 12px" data-a="bought" data-id="${s.id}">${ic('check',15)}Купил</button><button class="ib rp" style="width:36px;height:36px" data-a="sdel" data-id="${s.id}" aria-label="Убрать">${ic('close',18)}</button></span></div>`).join('')||'<div class="hint">Список пуст — всё есть.</div>'}<div class="row" style="margin-top:12px;flex-wrap:nowrap"><input class="in" id="sn" placeholder="Что нужно купить?" style="flex:1" enterkeyhint="done"><button class="btn2 rp" data-a="sadd2">Добавить</button></div></div>`;
},
/* 3: План на неделю */
()=>{
  const days=planDays();
  const fd=days[0],ld=days[6];
  const total=days.reduce((a,d)=>a+SLOTS.reduce((b,[k])=>b+((S.plan[d]?.[k]||[]).length),0),0);
  return`<div class="sec"><h3>${ic('cal',20)}Меню на неделю</h3><div class="hint" style="margin:-4px 0 10px">${fS(fd)} – ${fS(ld)} · ${total?`запланировано ${total} ${pl(total,'приём','приёма','приёмов')} пищи`:'пока пусто — нажмите «Заполнить»'}</div>
  <div class="row" style="gap:8px"><button class="btn rp" data-a="planAuto">${ic('pot',18)}Заполнить</button><button class="btn2 rp" data-a="planShop">${ic('bag',18)}В список покупок</button><button class="btn3 rp" data-a="planClear">Очистить</button></div></div>
  ${days.map((d,di)=>{const P=S.plan[d]||{},lab=di==0?'Сегодня':di==1?'Завтра':cap(new Date(d+'T00:00').toLocaleDateString('ru',{weekday:'long'}));return`<div class="plan-day ${di==0?'tod':''}"><div class="plan-head"><b>${lab}</b><span class="hint" style="margin:0">${fS(d)}</span></div>${SLOTS.map(([k,nm])=>{const ids=(P[k]||[]).filter(id=>dish(id));return`<div class="pslot"><span class="psl">${nm}</span><div class="pchips">${ids.map(id=>`<span class="pchip"><button data-a="open" data-id="${id}">${esc(dish(id).n)}</button><button class="pc-x" data-a="pldel" data-id="${d}|${k}|${id}" aria-label="Убрать">${ic('close',13)}</button></span>`).join('')}<button class="padd rp" data-a="pladd" data-id="${d}|${k}" aria-label="Добавить блюдо">${ic('add',16)}</button></div></div>`}).join('')}</div>`}).join('')}`;
},
/* 4: Аккаунт */
()=>{
  const cook=adm(),mk=effMode(),HUES=THEME_ACC[mk]||THEME_ACC.yapkg,avatarRole=cook?'admin':'guest',avatarImage=S[avatarRoleField(avatarRole)],avatarCrop=avatarCropSettings(avatarRole);
  const sw=HUES.map(([h,nm])=>{const p=PAL(h,mk),on=accHue(mk)==h&&S.accSat==null;return`<button class="sw ${on?'on':''}" data-a="hue" data-id="${h}" aria-label="${nm}" title="${nm}"><span class="swi" style="background:${p.p}"><span class="swi2" style="background:${p.pc};color:${p.opc}">${on?ic('check',22,2.4):''}</span></span></button>`}).join('');
  const MODES=[['yapkg','Фиалковая YapKG'],['cream','Кремовая тёплая'],['indigo','Синяя Индиго (Тёмная)'],['violet','Фиолетовая (Тёмная)'],['auto','Как в системе']];
  const modes=MODES.map(([k,lbl])=>{const km=k==='auto'?(sysDark()?'indigo':'yapkg'):k,p=PAL(accHue(km),km);return`<button class="tbtn ${S.tmode==k?'on':''}" data-a="tmode" data-id="${k}" aria-pressed="${S.tmode==k}"><i class="theme-sample" style="--sample-bg:${p.s};--sample-accent:${p.p}"><b></b></i><span>${lbl}${k=='auto'?' · '+(sysDark()?'тёмная':'светлая'):''}</span></button>`}).join('');
  const tg=(a,on,label)=>`<button type="button" class="tg ${on?'on':''}" data-a="${a}" role="switch" aria-label="${esc(label||(a==='auto'?'Автосинхронизация':'Мгновенные пуши на этом устройстве'))}" aria-checked="${on?'true':'false'}"><span class="tg-thumb" aria-hidden="true"><span class="tg-icon tg-icon-on">${ic('check',13,3)}</span><span class="tg-icon tg-icon-off">${ic('close',16,2.4)}</span></span></button>`,row=(i,t,s)=>`<span style="display:flex;align-items:center;gap:12px">${ic(i)}<span>${t}${s?`<small class="hint" style="display:block;margin:0">${s}</small>`:''}</span></span>`;
  const catsBlock=cook?`<div class="sec"><h3>${ic('tag',20)}Категории</h3><div class="cat-edit">${S.cats.map(c=>`<div class="cat-row"><span class="cat-ic" data-a="caticon" data-id="${esc(c)}" title="Сменить иконку">${fs(catIc(c),22)}</span><input class="in cat-nm" data-in="catname" data-id="${esc(c)}" value="${esc(c)}" aria-label="Название категории"><input class="in cat-ln" data-in="caturl" data-id="${esc(c)}" placeholder="ссылка на иконку" aria-label="Ссылка на иконку для ${esc(c)}" value="${/^https?:|^data:/.test(S.catIc[c]||'')?esc(S.catIc[c]):''}"><button class="ib rp" data-a="cdel" data-id="${esc(c)}" aria-label="Удалить категорию">${ic('close',18)}</button></div>`).join('')}</div>
  <div class="row" style="flex-wrap:nowrap;margin-top:8px"><input class="in" id="nc" placeholder="Новая категория" aria-label="Название новой категории" style="flex:1"><input class="in" id="ncu" placeholder="Ссылка на иконку" aria-label="Ссылка на иконку" style="flex:1"><button class="ib rp cat-add" data-a="cadd" aria-label="Добавить категорию">${ic('add',20)}</button></div><div class="hint">Иконка: нажмите слева, выберите в наборе <a href="https://tabler.io/icons" target="_blank" rel="noopener">tabler.io/icons</a> или вставьте ссылку.</div></div>`:'';
  const syncStatus=(err,last)=>`<div class="sync-status ${err?'bad':last?'ok':''}"><i></i><span id="sync-status-text">${err?esc(err):last?`Обновлено сегодня в ${esc(last)}`:'Синхронизация ещё не запускалась'}</span></div>`;
  const syncButton=`<button class="btn rp" data-a="syncnow"><span class="sync-icon">${ic('sync',20)}</span><span class="sync-label">Синхронизировать</span><span class="sync-ellipsis" aria-hidden="true">...</span></button>`;
  const syncBlock=IS_NATIVE?`<div class="sec"><h3>${ic('cloud',20)}Синхронизация (Яндекс Диск)</h3><div class="hint" style="margin:0 0 8px">Для APK используется текущая синхронизация Яндекс.Диска. В веб-браузере временные ссылки скачивания блокируются CORS.</div><button class="btn2 rp" style="width:100%;margin-bottom:8px" data-a="yguide">${ic('info',18)}<span>Как получить токен Яндекс.Диска</span></button><label class="l">OAuth-токен</label><input class="in" id="yt" type="password" placeholder="y0_AgAA..." value="${esc(S.yt)}"><label class="l">Файл синхронизации</label><input class="in" id="yf" value="${esc(S.yf)}"><div class="sl">${row('sync','Автосинхронизация','каждую минуту и после изменений')}${tg('auto',S.auto)}</div><div class="row" style="margin-top:8px">${syncButton}<button class="btn2 rp" data-a="code">${ic('copy',20)}<span>Код вручную</span></button></div>${syncStatus(S.err,S.last)}</div>`:`<div class="sec"><h3>${ic('cloud',20)}Синхронизация (Google Drive)</h3><div class="hint" style="margin:0 0 8px">Веб-синхронизация хранит отдельные файлы Едульки в закрытой папке приложения Google Drive. Данные Яндекс.Диска не удаляются и автоматически сюда не переносятся.</div><label class="l" for="gcid">Google OAuth Web Client ID</label><button type="button" id="googleDriveGuideButton" class="btn2 rp" style="width:100%;margin-bottom:8px">${ic('info',18)}<span>Пошаговая инструкция Google</span></button><input class="in" id="gcid" inputmode="url" autocomplete="off" placeholder="123456789-....apps.googleusercontent.com" value="${esc(S.gcid||'')}"><div class="hint">В Google Cloud включите Drive API, создайте OAuth Client ID типа «Web application» и добавьте origin сайта в «Authorized JavaScript origins» (для GitHub Pages: https://m1rden.github.io). Токен доступа хранится только в памяти вкладки.</div><div class="row" style="margin-top:8px"><button class="btn2 rp" data-a="gconnect">${ic('user',18)}<span>Подключить Google Drive</span></button>${syncButton}</div><div class="sl">${row('sync','Автосинхронизация','пока приложение открыто и есть действующая сессия Google')}${tg('auto',S.auto)}</div>${syncStatus(S.gErr,S.gLast)}<div class="hint">Для переноса прежних данных из Яндекс.Диска сначала экспортируйте их в JSON на устройстве, где они доступны, затем импортируйте файл здесь. Старое облако останется нетронутым.</div></div>`;
  const sbSpinElapsed=SB.animAction==='sbSync'&&Number.isFinite(SB.animStartedAt)?Math.max(0,performance.now()-SB.animStartedAt):0,sbSpinBusy=SB.animAction==='sbSync'&&sbSpinElapsed<1550,sbSpinClass=sbSpinBusy?'is-busy sb-anim-write':SB.animAction==='sbSyncDone'||SB.animAction==='sbSync'?'sb-sync-done':'',sbSpinStyle=sbSpinBusy?`--sb-sync-delay:-${Math.floor(sbSpinElapsed)}ms`:'';
  const sbStatusTitle=S.sbErr?'Нужно проверить подключение':S.sbPilot?'Облако подключено':SB.user?'Можно запускать':'Supabase не подключён';
  const sbStatusText=SB.statusMsg||S.sbErr||(S.sbPilot?`Realtime активен · последнее обновление ${S.sbLast||'только что'}`:SB.user?'Вход выполнен. Запустите пилот для синхронизации.':'Нажмите «Настроить Supabase», чтобы пройти короткие шаги.'),sbStatusLoading=/(?:…|\.{3})\s*$/.test(sbStatusText);
  const sbRealtimeIcon=S.sbPilot?`<svg class="animateicon-stop" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12C4 8.72077 4 7.08116 4.81382 5.91891C5.1149 5.48891 5.48891 5.1149 5.91891 4.81382C7.08116 4 8.72077 4 12 4C15.2792 4 16.9188 4 18.0811 4.81382C18.5111 5.1149 18.8851 5.48891 19.1862 5.91891C20 7.08116 20 8.72077 20 12C20 15.2792 20 16.9188 19.1862 18.0811C18.8851 18.5111 18.5111 18.8851 18.0811 19.1862C16.9188 20 15.2792 20 12 20C8.72077 20 7.08116 20 5.91891 19.1862C5.48891 18.8851 5.1149 18.5111 4.81382 18.0811C4 16.9188 4 15.2792 4 12Z"/></svg>`:`<svg class="animateicon-play" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z"/></svg>`;
  const avatarEditor=`<div class="profile-avatar-editor">${profileAvatarMarkup(avatarRole,'account-avatar')}<div class="profile-avatar-copy"><b>Аватар профиля</b><span>Фото и кадрирование для ${cook?'повара':'клиента'}.</span></div><input type="file" id="profile_avatar_file" accept="image/jpeg,image/png,image/webp" hidden><div class="profile-avatar-actions"><button type="button" class="profile-avatar-upload rp" data-a="avatarPick">${ic(avatarImage?'edit':'add',18)}<span>${avatarImage?'Изменить фото':'Добавить фото'}</span></button>${avatarImage?`<button type="button" class="profile-avatar-remove rp" data-a="avatarRemove" aria-label="Удалить аватарку" title="Удалить аватарку">${ic('close',17)}</button>`:''}</div>${avatarImage?`<div class="avatar-crop-controls"><label class="avatar-crop-control"><span>Масштаб <b data-avatar-value="zoom">${avatarCrop.zoom.toFixed(1)}×</b></span><input type="range" min="1" max="3" step="0.05" value="${avatarCrop.zoom}" data-avatar-crop="zoom" aria-label="Масштаб аватарки"></label><label class="avatar-crop-control"><span>Кадр по горизонтали <b data-avatar-value="x">${Math.round(avatarCrop.x)}%</b></span><input type="range" min="0" max="100" step="1" value="${avatarCrop.x}" data-avatar-crop="x" aria-label="Кадрирование по горизонтали"></label><label class="avatar-crop-control"><span>Кадр по вертикали <b data-avatar-value="y">${Math.round(avatarCrop.y)}%</b></span><input type="range" min="0" max="100" step="1" value="${avatarCrop.y}" data-avatar-crop="y" aria-label="Кадрирование по вертикали"></label><button type="button" class="avatar-crop-reset rp" data-a="avatarCropReset">Сбросить кадр</button></div>`:''}</div>`;
  const sbPilotBlock=`<div class="sec sb-wizard"><button type="button" class="sb-guide-toggle" data-a="sbGuideToggle" aria-haspopup="dialog"><span class="sb-guide-icon">${ic('tools',20)}</span><span><b>Настроить Supabase</b><small>Пошаговая настройка проекта и фото</small></span><i class="sb-guide-chevron">${ic('r',18)}</i></button>
    <div class="sb-status-panel ${SB.orbitStopping?'is-stopping ':''}${S.sbErr?'has-error':S.sbPilot?'is-on':''}"><div class="sb-status-main"><div class="sb-orbit" aria-hidden="true"><i>${ic(S.sbErr?'warn':S.sbPilot?'sync':'cube',25)}</i><b></b><em></em></div><div class="sb-status-copy"><div class="sb-status-kicker">SUPABASE · ${S.sbPilot?'REALTIME':'СОСТОЯНИЕ'}</div><h4>${esc(sbStatusTitle)}</h4><p class="sb-status-message" aria-live="polite" ${sbStatusLoading?'aria-busy="true"':''}>${sbStatusLoading?m3LoadingIndicator('sm','uncontained'):''}${esc(sbStatusText)}</p></div><span class="sb-live-dot" aria-hidden="true"></span></div><div class="sb-service-grid"><div><span class="sb-service-icon">${ic('chart',16)}</span><b>Данные</b><small>${SB.user?'доступ есть':'ждут настройки'}</small></div><div><span class="sb-service-icon">${ic('bowl',16)}</span><b>Фото</b><small>${S.sbPilot?'передача включена':'ожидает запуска'}</small></div><div><span class="sb-service-icon">${ic('spark',16)}</span><b>Realtime</b><small>${S.sbPilot?'слушает изменения':'ожидает запуска'}</small></div></div><div class="sb-actions sb-status-actions"><button class="btn rp sb-action-${S.sbPilot?'stop':'play'}" data-a="${S.sbPilot?'sbPause':'sbStart'}" ${!SB.user?'disabled':''}><span class="sb-action-icon">${sbRealtimeIcon}</span><span>${S.sbPilot?'Остановить':'Запустить'}</span></button><button class="btn2 rp ${sbSpinClass}" style="${sbSpinStyle}" data-a="sbSync" ${!SB.user||!S.sbPilot?'disabled':''}><span class="sb-action-icon">${ic('reconcile',17)}</span><span>Сверить</span></button><button class="btn3 rp ${SB.animAction==='sbRepair'?'is-busy sb-anim-wrench':''}" data-a="sbRepair" ${!SB.user?'disabled':''}><span class="sb-action-icon">${ic('wrench',17)}</span><span>Починить связь</span></button></div></div></div>`;

  return`<div class="sec"><h3>${ic('user',20)}Профиль</h3><div class="role-switch ${cook?'cook':'client'}" role="group" aria-label="Режим приложения"><span class="role-indicator" aria-hidden="true"></span><button class="rp ${!cook?'on':''}" data-a="role" data-id="guest" aria-pressed="${!cook}">${ic('user',19)}<span>Клиент</span></button><button class="rp ${cook?'on':''}" data-a="role" data-id="admin" aria-pressed="${cook}">${ic('pot',19)}<span>Повар</span></button></div><div class="hint">${cook?'Рецепты, калькулятор порций, редактирование меню и холодильника, статусы заказов.':'Просмотр меню, вкуса, состава и калорий, заказ повару, продукты в холодильнике и список покупок.'}</div><label class="l" for="profile_name">Имя профиля</label><input class="in" id="profile_name" data-profile-role="${cook?'admin':'guest'}" autocomplete="name" placeholder="Введите имя" value="${esc(cook?(S.cookName||''):(S.guest||''))}">${avatarEditor}<button class="btn rp intro-replay-button" style="width:100%;margin-top:12px" data-a="introReplay"><span class="intro-replay-icon" aria-hidden="true"></span>Пройти знакомство заново</button></div>
  <div class="sec"><h3>${ic('palette',20)}Оформление</h3><div class="row sw-row">${sw}</div><label class="l">Тема фона</label><div class="theme-grid">${modes}</div><label class="l" style="display:flex;align-items:center;justify-content:space-between">Закругления <b class="rngv" id="radv">${S.rad} px</b></label><input class="rng md-slider" type="range" min="6" max="40" step="1" value="${S.rad}" data-in="rad" aria-label="Закругления" style="--v:${((S.rad-6)/34*100).toFixed(1)}%"></div>
  <div class="sec"><h3>${ic('bell',20)}Уведомления</h3><div class="sl">${row('bell','Мгновенные пуши на этом устройстве','заказы, статусы готовки, таймер и сроки годности')}${tg('notif',S.notif)}</div><div class="sl notif-time-row">${row('clock','Время напоминаний о сроках')}${pickMenu('nh',String(S.nh||9),[7,8,9,10,12,18,20].map(h=>[String(h),`${p2(h)}:00`]),'compact')}</div><div class="row" style="margin-top:8px"><button class="btn2 rp" data-a="ntest">Проверить пуш</button>${Object.keys(S.dis).length?`<button class="btn3 rp" data-a="nshow">Вернуть скрытые</button>`:''}</div>
  <details class="dt"><summary>${ic('share',18)} Пуши между телефонами (Telegram)</summary><div class="hint" style="margin:0 0 8px">Необязательно. Своего сервера не нужно: запросы идут напрямую в Bot API по токену бота от @BotFather. Данечка получает «Анечка добавила в корзину / сделала заказ», Анечка — «Повар принял / Готовится / Готово».</div><label class="l">Токен бота от @BotFather</label><input class="in" id="tgt" placeholder="123456:ABC-DEF…" value="${esc(S.tg?.token||'')}"><label class="l">Chat ID (ваш или общий чат)</label><input class="in" id="tgc" placeholder="123456789" value="${esc(S.tg?.chat||'')}"><div class="row" style="margin-top:8px"><button class="btn2 rp" data-a="tgsave">Сохранить</button><button class="btn3 rp" data-a="tgtest">Проверить</button><button class="btn2 rp" data-a="tgsend">Отправить статус</button></div></details>
  <details class="dt digest-config"><summary>${ic('send',18,2)} Сводка в Telegram</summary><div class="hint">Можно выбрать содержимое и время. Автоотправка работает, пока Едулька открыта на этом устройстве.</div>
  <div class="sl"><span>План на завтра</span><button class="tg ${S.digest?.plan!==false?'on':''}" data-a="digestToggle" data-id="plan" role="switch" aria-label="План на завтра" aria-checked="${S.digest?.plan!==false}"></button></div>
  <div class="sl"><span>Список покупок</span><button class="tg ${S.digest?.shop!==false?'on':''}" data-a="digestToggle" data-id="shop" role="switch" aria-label="Список покупок" aria-checked="${S.digest?.shop!==false}"></button></div>
  <div class="sl"><span>Скоро испортятся</span><button class="tg ${S.digest?.expiry!==false?'on':''}" data-a="digestToggle" data-id="expiry" role="switch" aria-label="Скоро испортятся" aria-checked="${S.digest?.expiry!==false}"></button></div>
  <div class="sl"><span>Ежедневно в</span>${pickMenu('digestTime',S.digest?.time||'08:00',['07:00','08:00','09:00','10:00','12:00','18:00','20:00'].map(x=>[x,x]),'compact')}</div>
  <div class="row"><button class="tg ${S.digest?.enabled?'on':''}" data-a="digestEnabled" role="switch" aria-label="Автоотправка" aria-checked="${!!S.digest?.enabled}"></button><span>Автоотправка</span><button class="btn2 rp" data-a="digestSend">Отправить сейчас</button></div></details></div>
  ${syncBlock}
  ${sbPilotBlock}
  <div class="sec"><h3>${ic('cube',20)}Данные</h3><div class="row"><button class="btn2 rp" data-a="export">${ic('share',18)}Экспорт в файл</button><label class="btn2 rp" for="impf" style="margin:0">${ic('cloud',18)}Импорт из файла</label><button class="btn2 rp" data-a="legacyRecipeImport">${ic('link',18)}Импорт HTML-рецепта</button><input type="file" id="impf" accept="application/json,.json" hidden></div><div class="hint">Файл включает блюда, холодильник, заказы и фото. Секретные токены Яндекса и Telegram в JSON не попадают — настройте их отдельно на каждом устройстве.</div><div class="sl" style="margin-top:8px">${row('del','Сбросить данные','вернёт меню и холодильник к начальным')}<button class="chip rp" data-a="reset">Сбросить</button></div></div>
  ${catsBlock}
  ${cook?`<div class="sec"><h3>${ic('pin',20)}Защита</h3><div class="sl">${row('pin','Пин-код повара')}<button class="chip rp" data-a="pin">Сменить</button></div></div>`:''}`;
}];

const TT=['Меню','Корзина','Холодильник','План','Аккаунт'];
const pendingOrderCount=()=>OR().filter(o=>!o.d&&(o.st||'new')==='new').length;
const cartBadgeCount=()=>adm()?pendingOrderCount():cnt();
let fabScrollY=window.scrollY||0,fabScrollFrame=0,fabScrollTravel=0;
function setFabCollapsed(fab,collapsed){
  if(!fab||fab.classList.contains('is-collapsed')===collapsed)return;
  const current=fab.offsetWidth,expanded=Number(fab.dataset.expandedWidth)||current;
  fab.dataset.expandedWidth=String(expanded);fab.style.width=`${current}px`;
  fab.classList.toggle('is-collapsed',collapsed);
  requestAnimationFrame(()=>{if(fab.isConnected)fab.style.width=`${collapsed?54:expanded}px`});
}
function updateFabOnScroll(){
  fabScrollFrame=0;
  const y=window.scrollY||0,delta=y-fabScrollY,fab=$('#fabw .fab');
  if(y<40){fabScrollTravel=0;setFabCollapsed(fab,false)}
  else if(delta){fabScrollTravel=(delta>0?Math.max(0,fabScrollTravel):Math.min(0,fabScrollTravel))+delta;if(fabScrollTravel>10){setFabCollapsed(fab,true);fabScrollTravel=0}else if(fabScrollTravel<-10){setFabCollapsed(fab,false);fabScrollTravel=0}}
  fabScrollY=y;
}
window.addEventListener('scroll',()=>{if(!fabScrollFrame)fabScrollFrame=requestAnimationFrame(updateFabOnScroll)},{passive:true});
const badgeNumber=n=>Math.max(0,Math.trunc(Number(n)||0));
const badgeText=n=>n>999?'999+':String(n);
const badgeCountPhrase=(n,one,few,many)=>`${n>999?'более 999':n} ${pl(n,one,few,many)}`;
const navBadgeLabel=(i,n)=>i===1
  ?(adm()?badgeCountPhrase(n,'новый заказ','новых заказа','новых заказов'):badgeCountPhrase(n,'блюдо','блюда','блюд'))
  :badgeCountPhrase(n,'новое уведомление','новых уведомления','новых уведомлений');
function syncBadge(el,value,baseLabel,countLabel){
  if(!el)return;
  const n=badgeNumber(value),owner=el.closest('button');
  el.textContent=n?badgeText(n):'';el.hidden=!n;el.classList.toggle('bd-wide',n>99);
  if(owner)owner.setAttribute('aria-label',n?`${baseLabel}, ${countLabel(n)}`:baseLabel);
}
const NAV_SOLID=[
  '<path d="M5 3h2v5h2V3h2v6a3 3 0 0 1-3 3v9H6v-9a3 3 0 0 1-3-3V3h2v5h2z"/><path d="M17 3c-2.2 2.2-2.5 5.1-2.5 8.2v1.3H17v8.5h3V3z"/>',
  '<path d="M4 5h17l-1.8 11.5H6.2z"/><path d="M3 3H1v2h2l2.2 13.5h14v-2H6.9z"/><circle cx="8" cy="21" r="1.8"/><circle cx="17" cy="21" r="1.8"/>',
  '<path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M4 11h16" fill="none" stroke="var(--s)" stroke-width="1.5"/><path d="M7 6v3m0 5v4" fill="none" stroke="var(--s)" stroke-width="1.7" stroke-linecap="round"/>',
  '<path d="M6 3h12a2 2 0 0 1 2 2v16H4V5a2 2 0 0 1 2-2z"/><path d="M4 8h16" fill="none" stroke="var(--s)" stroke-width="1.7"/><path d="M8 2v4m8-4v4" fill="none" stroke="var(--s)" stroke-width="2" stroke-linecap="round"/><path d="M7 11h3v3H7zm7 0h3v3h-3zm-7 5h3v3H7zm7 0h3v3h-3z" fill="var(--s)"/>',
  '<circle cx="12" cy="8" r="4.2"/><path d="M3 21a9 9 0 0 1 18 0z"/>'
];
const navGlyph=i=>`<svg class="nav-glyph ${i===1?'animateicon-cart-nav':''}" viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true">${NAV_SOLID[i]}</svg>`;
$('#nav').innerHTML=TT.map((t,i)=>`<button class="rp" data-a="tab" data-id="${i}" aria-label="${t}"><span class="nav-clip"><i>${navGlyph(i)}</i><span class="nav-label">${t}</span><em class="bd" aria-hidden="true" hidden></em></span></button>`).join('')+'<span class="nav-pill" aria-hidden="true"></span>';
/* фигура в шапке: своя форма и иконка для каждой страницы */
const BRANDC=[{k:'m2',i:'list'},{k:'m0',i:'cart'},{k:'m1',i:'fridge'},{k:'m3',i:'cal'},{k:'m4',i:'user'}];
let headerShapeTab=-1,navPositionReady=false,navInitScheduled=false,lastBellHot=0;
function animateBell(){const b=$('#bell');if(!b)return;b.classList.remove('bell-animate');void b.offsetWidth;b.classList.add('bell-animate');clearTimeout(b._notificationAnimationTimer);b._notificationAnimationTimer=setTimeout(()=>b.classList.remove('bell-animate'),2400)}
$('#bell').innerHTML=ic('bell',24,2)+'<em class="bd" id="bb" aria-hidden="true" hidden></em>';

/* MaterialShapes-style polar paths: Cookie · stable m0 Clover · Pentagon · Flower · Sunny */
const BSH=[[9,.06],[4,.18],[5,.09],[8,.2],[12,.12]],BN=120,
BR=BSH.map(([k,a])=>Array.from({length:BN},(_,i)=>{const th=2*Math.PI*i/BN-Math.PI/2;return(1+a*Math.cos(k*th))/(1+a)}));
const brandD=(f,t,p)=>{let d='';for(let i=0;i<BN;i++){const th=2*Math.PI*i/BN-Math.PI/2,r=BR[f][i]+(BR[t][i]-BR[f][i])*p;d+=(i?'L':'M')+(r*Math.cos(th)).toFixed(3)+' '+(r*Math.sin(th)).toFixed(3)}return d+'Z'};
function brandShape(i,animate){
  const el=$('#brandIc');if(!el)return;
  let svg=el.querySelector('svg.brand-shape');
  if(!svg){el.innerHTML='<svg class="brand-shape" viewBox="-1.04 -1.04 2.08 2.08" aria-hidden="true"><path/></svg><span class="brand-icon-in"></span>';svg=el.querySelector('svg.brand-shape')}
  const path=svg.firstChild,from=el._shape==null?i:el._shape;el._shape=i;cancelAnimationFrame(el._raf||0);
  if(!animate||from===i||matchMedia('(prefers-reduced-motion: reduce)').matches){path.setAttribute('d',brandD(i,i,1));svg.style.transform='';return}
  const t0=performance.now(),dur=640;
  const step=now=>{const t=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-t,3),ov=e+Math.sin(e*Math.PI)*.07;path.setAttribute('d',brandD(from,i,ov));svg.style.transform=`rotate(${((1-e)*-50).toFixed(1)}deg)`;if(t<1)el._raf=requestAnimationFrame(step);else svg.style.transform=''};
  el._raf=requestAnimationFrame(step);
}
function chrome(){
  theme();
  $('#ttl').textContent=TT[tab];
  const vv=$('#ver');if(vv)vv.textContent='ЕДУЛЬКА '+APP_VER;
  const bi=$('#brandIc');
  if(bi&&headerShapeTab!==tab){
    const b=BRANDC[tab]||BRANDC[0],animate=headerShapeTab>=0;
    headerShapeTab=tab;brandShape(tab,animate);
    const ii=bi.querySelector('.brand-icon-in');if(ii){ii.innerHTML=ic(b.i,22,2);ii.classList.remove('go');void ii.offsetWidth;ii.classList.add('go')}
  }

  const nick=$('#rl'),activeProfile=adm()?'admin':'guest',activeName=profileName(activeProfile);if(nick){nick.innerHTML=profileAvatarMarkup(activeProfile);nick.classList.add('profile-avatar-button');nick.setAttribute('aria-label',`${activeName}, ${activeProfile==='admin'?'режим повара':'режим клиента'}. Нажмите для переключения режима`);nick.title=`${activeName} · ${activeProfile==='admin'?'Повар':'Клиент'}`;}
  const hh=$('header');if(hh)document.documentElement.style.setProperty('--hh',hh.offsetHeight+'px');
  const hot=hotN(),bb=$('#bb');syncBadge(bb,hot,'Уведомления',n=>badgeCountPhrase(n,'новое уведомление','новых уведомления','новых уведомлений'));
  if(hot>lastBellHot)animateBell();lastBellHot=hot;
  $('#bell').classList.toggle('ring',!!hot);
  const fw=$('#fabw'),wantFab=tab==0&&adm(),cur=fw.querySelector('.fab');
  if(wantFab&&!cur){fw.innerHTML=`<button class="fab rp" data-a="newdish" aria-label="Новое блюдо">${ic('add')}<span class="fab-label">Блюдо</span></button>`;requestAnimationFrame(()=>{const f=$('#fabw .fab'),y=window.scrollY||0;if(f){const w=f.offsetWidth;f.dataset.expandedWidth=String(w);f.style.width=`${w}px`;setFabCollapsed(f,y>40)}fabScrollY=y;fabScrollTravel=0})}
  else if(!wantFab&&cur&&!cur.classList.contains('out')){cur.classList.add('out');setTimeout(()=>{if(tab!=0||!adm())fw.innerHTML=''},220)}
  $$('#nav button').forEach((b,i)=>{b.classList.toggle('on',i==tab);const e=b.querySelector('.bd'),n=i==1?cartBadgeCount():i==2?hot:0;syncBadge(e,n,TT[i],value=>navBadgeLabel(i,value))});
  const nav=$('#nav');
  if(nav){
    nav.style.setProperty('--i',tab);
    if(!navPositionReady&&!navInitScheduled){
      navInitScheduled=true;void nav.offsetWidth;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{navInitScheduled=false;if(!nav.isConnected)return;nav.classList.add('nav-ready');navPositionReady=true}));
    }
  }
}

function pulseNickname(el){if(!el)return;el.classList.remove('nickname-updated');void el.offsetWidth;el.classList.add('nickname-updated');setTimeout(()=>el.classList.remove('nickname-updated'),520)}
function updateFadeEdges(root=document){
  const nodes=root.matches?.('[data-fade-scroll]')?[root,...root.querySelectorAll('[data-fade-scroll]')]:[...root.querySelectorAll?.('[data-fade-scroll]')||[]];
  nodes.forEach(el=>{const max=el.scrollWidth-el.clientWidth;el.classList.toggle('fade-left',max>1&&el.scrollLeft>1);el.classList.toggle('fade-right',max>1&&el.scrollLeft<max-1)});
}
document.addEventListener('scroll',e=>{if(e.target?.matches?.('[data-fade-scroll]'))updateFadeEdges(e.target);if(e.target?.matches?.('#fi,#fs'))e.target.closest('.md-field')?.classList.toggle('has-top-fade',e.target.scrollTop>1)},true);
window.addEventListener('resize',()=>updateFadeEdges());
function enterAnim(m){
  if(!m.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(tab===0){
    const targets=m.querySelectorAll('.yap-hero,.stock-action,.sbar,#chips .chip,.sort-row .sort-btn,#lst .count-line,#lst .grid .card,#lst>.empty');
    targets.forEach((el,i)=>{
      if(el.classList.contains('card'))el.style.animation='none';
      el.animate(
        [{opacity:0,transform:'translateY(14px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],
        {duration:560,delay:i*48,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'});
    });
    return;
  }
  if(tab===1){
    const blocks=[...m.querySelectorAll(':scope>.sec,:scope>.sum,:scope>#cneed,:scope>.row.center')].slice(0,5);
    blocks.forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,delay:i*28,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'}));
    return;
  }
  const nodes=[];
  [...m.children].forEach(e=>{
    if(e.id==='lst'||e.id==='stk')return;
    if(e.classList.contains('sum')&&e.children.length>1)nodes.push(...e.children);else nodes.push(e);
  });
  nodes.slice(0,18).forEach((el,i)=>el.animate(
    [{opacity:0,transform:'translateY(14px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],
    {duration:520,delay:i*55,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'}));
}
function render(first){
  try{sessionStorage.setItem('edulka-tab',String(tab))}catch{}
  chrome();const m=$('#v'),oldFridge=m.querySelector('.fridge-items');
  oldFridge?._fridgeRO?.disconnect();oldFridge?._fridgeMO?.disconnect();
  m.innerHTML=V[tab]();
  if(first)enterAnim(m);
  else m.querySelectorAll('.wbp-live[data-mode="determinate"]').forEach(w=>w.dataset.noEntry='1');
  hydrateImgs(m);hydrateIcons(m);wavyInit&&wavyInit(m);updateFadeEdges(m);
  if(tab===2){const box=m.querySelector('.fridge-items'),active=m.querySelector('.fridge-pane:not([inert])');if(box&&active)resizeFridge(box,active,false)}
}

function patch(id,first,up){
  chrome();const d=dish(id),n=S.cart[id]||0;
  if(tab==0){
    const tag=$('.yap-code-tag');if(tag)tag.textContent=`В корзине: ${cnt()} ${pl(cnt(),'блюдо','блюда','блюд')}`;
    $$(`[data-cid="${id}"]`).forEach(w=>{const st=w.querySelector('.st');clearTimeout(w._t);if(n){if(st){st.getAnimations?.().forEach(a=>a.cancel());st.classList.remove('out');roll(st.querySelector('.rb'),n,up)}else{w.innerHTML=ctl(d,0);const incoming=w.querySelector('.st');incoming?.animate?.([{opacity:0,transform:'scale(.62) translateY(8px)'},{opacity:1,transform:'scale(1) translateY(0)'}],{duration:290,easing:'cubic-bezier(.2,.85,.25,1)'})}}else if(st){st.getAnimations?.().forEach(a=>a.cancel());const collapse=st.animate?.([{opacity:1,transform:'scale(1)',clipPath:'inset(0 0 0 0 round 24px)'},{opacity:0,transform:'scale(.72) translateY(-7px)',clipPath:'inset(35% 0 35% 0 round 24px)'}],{duration:220,easing:'cubic-bezier(.4,0,.8,.3)'});if(collapse)collapse.onfinish=()=>{if(w.isConnected&&!S.cart[id]){w.innerHTML=ctl(d,0,1);const plus=w.querySelector('.plus');plus?.animate?.([{opacity:0,transform:'scale(.55) rotate(-35deg)'},{opacity:1,transform:'scale(1) rotate(0)'}],{duration:260,easing:'cubic-bezier(.2,.85,.25,1)'})}};else w._t=setTimeout(()=>{if(w.isConnected&&!S.cart[id])w.innerHTML=ctl(d,0,1)},220)}});
    /* счётчик в навигации: сразу показываем правильное число, без промежуточного «пустого» кадра */
    const navC=$('#nav button[data-id="1"] .bd');
    if(navC)syncBadge(navC,cartBadgeCount(),TT[1],n=>navBadgeLabel(1,n));
    const seal=$('.yap-seal-txt b');if(seal)seal.textContent=DL().length;
  }else if(tab==1){
    if(!n){
      const row=$(`[data-cm="${id}"]`)?.closest('.fi');if(!row){render();return}
      const last=!cids().length,blocks=last?[row.closest('.sec'),$('#ctot'),$('#cneed'),$('.row.center')].filter(Boolean):[row];
      clearTimeout(row._removeT);
      const animations=blocks.map((el,i)=>{const h=el.getBoundingClientRect().height;if(h<1)return null;el.style.overflow='hidden';return el.animate?.([{height:h+'px',opacity:1,transform:'translateY(0) scale(1)',paddingBlock:getComputedStyle(el).paddingBlock,marginBlock:getComputedStyle(el).marginBlock,borderWidth:getComputedStyle(el).borderWidth,clipPath:'inset(0 0 0 0 round 22px)'},{height:'0px',opacity:0,transform:'translateY(-4px) scale(.99)',paddingBlock:'0px',marginBlock:'0px',borderWidth:'0px',clipPath:'inset(0 0 50% 0 round 22px)'}],{duration:last?420:380,delay:last?i*18:0,easing:'cubic-bezier(.2,.78,.25,1)',fill:'forwards'})}).filter(Boolean);
      const finish=()=>{clearTimeout(row._removeT);if(row.isConnected)render()};
      if(animations.length)Promise.all(animations.map(a=>a.finished.catch(()=>{}))).then(finish);else row._removeT=setTimeout(finish,last?460:390);
      return
    }
    const b=$(`[data-cr="${id}"]`);if(b){roll(b,n,up);const row=b.closest('.fi');if(row?._removeT){clearTimeout(row._removeT);row._removeT=0;row.getAnimations?.().forEach(a=>a.cancel());row.style.overflow=''}}
    const m=$(`[data-cm="${id}"]`);if(m)m.innerHTML=rowMeta(d,n);
    updTot(up);
    const cn=$('#cneed');if(cn&&cids().length)cn.innerHTML=cartNeed();
  }
}

function fly(t){
  if(tab!=0||!t||!t.getBoundingClientRect)return;
  const nav=$$('#nav button')[1];if(!nav||typeof nav.animate!=='function')return;
  const r=t.getBoundingClientRect(),n=nav,e=n.querySelector('i').getBoundingClientRect(),d=document.createElement('div');
  if(typeof d.animate!=='function')return;
  d.className='fly';d.style.left=r.left+r.width/2-13+'px';d.style.top=r.top+r.height/2-13+'px';document.body.appendChild(d);
  const dx=e.left+e.width/2-r.left-r.width/2,dy=e.top+e.height/2-r.top-r.height/2;
  d.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx*.4}px,${dy*.4-65}px) scale(.9)`,opacity:1,offset:.45},{transform:`translate(${dx}px,${dy}px) scale(.3)`,opacity:.4}],{duration:620,easing:'cubic-bezier(.22,1,.36,1)'}).onfinish=()=>{d.remove();n.classList.remove('bump');void n.offsetWidth;n.classList.add('bump')};
}

/* ---------- планировщик: 7 дней от сегодня ---------- */
const planRecentEdits=new Map();
function planDays(){const a=[],t=new Date();t.setHours(0,0,0,0);for(let i=0;i<7;i++){const d=new Date(t);d.setDate(d.getDate()+i);a.push(isoD(d))}return a}
function planSet(d,k,ids){const P=S.plan[d]||(S.plan[d]={}),ts=Math.max(now(),(+P.ts||0)+1);P.ts=ts;P.stamps=P.stamps||{};P.stamps[k]=ts;P[k]=[...(ids||[])];P.empty=!SLOTS.some(([kk])=>(P[kk]||[]).length);const guard=planRecentEdits.get(d)||{slots:{}};guard.slots=guard.slots||{};guard.slots[k]=ts;guard.ts=Math.max(guard.ts||0,ts);guard.until=now()+30000;planRecentEdits.set(d,guard);}
function planAuto(){
  const days=planDays(),used=new Set();
  const byCat=c=>DL().filter(d=>d.c==c);
  const pick=(pool,day)=>{const l=pool.filter(d=>!used.has(d.id));if(!l.length)return null;const d=l[(day*7+used.size*3+l.length)%l.length];used.add(d.id);return d.id};
  days.forEach((d,i)=>{
    const P=S.plan[d]||{};
    const soup=byCat('Супы'),kot=byCat('Котлеты'),gar=byCat('Гарниры'),dish=byCat('Блюда'),dr=byCat('Напитки'),dop=byCat('Допинг');
    if(!(P.b||[]).length){const x=pick([...dish.filter(x=>x.t<=20),...dr],i);if(x)planSet(d,'b',[x])}
    if(!(P.l||[]).length){const x=pick(soup,i+1);if(x)planSet(d,'l',[x])}
    if(!(P.d||[]).length){const x=pick(kot.length?kot:dish,i+2);const y=pick(gar,i+3);if(x||y)planSet(d,'d',[x,y].filter(Boolean))}
    if(!(P.s||[]).length){const x=pick([...dr,...dop],i+4);if(x)planSet(d,'s',[x])}
  });
  save();
}
function planShop(){
  const ids=new Set();Object.values(S.plan).forEach(P=>SLOTS.forEach(([k])=>(P[k]||[]).forEach(id=>ids.add(id))));
  if(!ids.size)return T('Сначала заполните или добавьте блюда в план');
  const m={};
  ids.forEach(id=>{const d=dish(id);if(!d)return;P(d).forEach(i=>{if(!i.q)return;const kk=foodKey(i.n)+'|'+i.u;(m[kk]=m[kk]||{n:foodCanonicalName(i.n),u:i.u,q:0}).q+=i.q/d.b})});
  let added=0;
  Object.values(m).forEach(i=>{if(have(i.n,i.u)<i.q){const before=SH().length;addShop(i.n);if(SH().length>before)added++}});
  save();T(added?`В список покупок добавлено: ${added}`:'Всё уже есть в холодильнике или в списке');
}

/* ---------- «Что приготовить из того, что есть» ---------- */
function stock(){
  const rows=DL().map(d=>{
    const ing=P(d),needQ=ing.filter(i=>i.q);
    let ok=0,miss=[];
    needQ.forEach(i=>{const q=i.q/d.b,hv=have(i.n,i.u);if(hv>=q)ok++;else miss.push(`${i.n}${hv?` (есть ${fm(hv)} из ${fm(q)} ${i.u})`:''}`)});
    const pct=needQ.length?ok/needQ.length:0;
    return{d,ok,tot:needQ.length,pct,miss:miss.slice(0,4),missAll:miss.length};
  }).filter(r=>r.tot>0);
  rows.sort((a,b)=>b.pct-a.pct||a.d.t-b.d.t);
  const full=rows.filter(r=>r.pct==1),part=rows.filter(r=>r.pct<1&&r.pct>=.5);
  let idx=0;
  const row=r=>`<div class="stk-row" style="--i:${Math.min(idx++,10)}"><span class="wring ${r.pct==1?'ring-full':''}">${cpRing(r.pct,'cp-mini-stk')}<b>${Math.round(r.pct*100)}%</b></span><div style="flex:1;min-width:0"><b>${esc(r.d.n)}</b><div class="hint" style="margin:2px 0 0">${r.d.t} мин · ${r.d.k} ккал · ${esc(r.d.c)}</div>${r.miss.length?`<div class="stk-miss">не хватает: ${esc(r.miss.join(', '))}${r.missAll>r.miss.length?' …':''}</div>`:''}</div><button class="plus rp" data-a="open" data-id="${r.d.id}" aria-label="Открыть">${ic('r')}</button></div>`;
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Что приготовить из того, что есть</h2><div class="hint" style="margin:4px 0 2px">Одна порция · по холодильнику и морозилке</div>
  ${full.length?`<h3 style="margin:14px 0 4px">${ic('circle_check',18)}Можно готовить сейчас</h3>${full.map(row).join('')}`:''}
  ${part.length?`<h3 style="margin:16px 0 4px">${ic('pot',18)}Почти всё есть</h3>${part.map(row).join('')}`:''}
  ${!full.length&&!part.length?'<div class="hint" style="margin-top:14px">Пока не хватает продуктов ни на одно блюдо — загляните в список покупок.</div>':''}
  <div class="row end"><button class="btn2 rp" data-a="close">Закрыть</button></div></div>`;
  dlg.dataset.k='stock';openD(dlg);wavyInit&&wavyInit(dlg);
}

/* ---------- пикер блюда для плана ---------- */
function picker(dk){
  const [d,k]=String(dk||'').split('|');if(!d||!k)return;
  const cur=S.plan[d]?.[k]||[];
  const list=DL().map(x=>`<button class="chip rp ${cur.includes(x.id)?'on':''}" data-a="plpick" data-id="${d}|${k}|${x.id}">${cur.includes(x.id)?ic('check',14):''}<span class="picker-name">${esc(x.n)}</span></button>`).join('');
  dlg2.dataset.k='picker';dlg2.dataset.dk=`${d}|${k}`;
  dlg2.innerHTML=`<div class="dc"><div class="hd"></div><h2>${SLOTS.find(s=>s[0]==k)?.[1]||''} · ${fS(d)}</h2><div class="hint">Нажмите на блюдо, чтобы добавить или убрать</div><div class="chips plan-picker-list">${list}</div><div class="row end"><button class="btn rp" data-a="cclose">Готово</button></div></div>`;
  openD(dlg2);
}

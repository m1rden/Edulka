/* ================= Диалоги ================= */
const dlg=$('#dlg'),dlg2=$('#dlg2');let xArm=0;
function openD(d){
  if(d.classList.contains('closing')){clearTimeout(d._ct);d.classList.remove('closing')}
  if(!d.open){if(document.activeElement)document.activeElement.blur();d.showModal();history.pushState({modal:d.id},'');document.documentElement.classList.add('lock');hap(6)}
}
[dlg,dlg2].forEach(d=>{
  const oc=d.close.bind(d);d._oc=oc;
  d.close=()=>{
    if(!d.open||d.classList.contains('closing'))return;
    if(document.activeElement)document.activeElement.blur();
    if(S.lite){oc();if(![dlg,dlg2].some(x=>x.open))document.documentElement.classList.remove('lock');return}
    d.classList.add('closing');
    d._ct=setTimeout(()=>{d.classList.remove('closing');oc();if(![dlg,dlg2].some(x=>x.open))document.documentElement.classList.remove('lock')},250);
  };
  d.addEventListener('cancel',e=>{e.preventDefault();d.close()});
  d.addEventListener('click',e=>{if(e.target==d)d.close()});
});
history.replaceState({root:true},'');history.pushState({app:true},'');
window.addEventListener('popstate',()=>{
  const openModal=dlg2.open?dlg2:dlg.open?dlg:null;
  if(openModal){openModal.close();history.pushState({app:true},'');return}
  if(q){q='';render();history.pushState({app:true},'');return}
  if(tab!=0){tab=0;render(1,-1);history.pushState({app:true},'');return}
  if(xArm){return}
  T('Нажмите «назад» ещё раз, чтобы выйти');xArm=1;setTimeout(()=>xArm=0,2200);
  history.pushState({app:true},'');
});
/* Capacitor Android: системная «назад» — закрываем модалки/возвращаемся на вкладку «Меню», не вылетаем */
(function(){try{const App=window.Capacitor?.Plugins?.App;if(!App?.addListener)return;App.addListener('backButton',()=>{
  const openModal=dlg2.open?dlg2:dlg.open?dlg:null;
  if(openModal){openModal.close();return}
  if(tab!=0){tab=0;render(1,-1);return}
  App.exitApp&&App.exitApp();
})}catch(e){}})();

function showDish(){
  const d=dish(cur);if(!d)return;const a=adm(),k=sv/d.b;
  dlg.dataset.k='dish';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div>${pic(d,icOf(d),'big')}<h2>${esc(d.n)}</h2><div class="meta"><span class="mi">${ic('clock',14)}${d.t} мин</span><span class="mi">${ic('fire',14)}${d.k} ккал</span><span>порция: ${esc(psOf(d))}</span><span>${esc(d.c)}</span></div><div class="tags">${tags(d)}</div>
  ${a?`<div class="calc"><b>Состав на ${sv} ${pl(sv,'порцию','порции','порций')}${sv>1?` · ${d.k*sv} ккал`:''}</b><div class="st"><button class="rp" data-a="sv" data-id="-1" aria-label="Меньше">${ic('rem',18)}</button><b class="rb"><span>${sv}</span></b><button class="rp" data-a="sv" data-id="1" aria-label="Больше">${ic('add',18)}</button></div></div>`:''}<h3 style="margin:16px 0 8px">Состав</h3>${a?ingT(P(d),k):`<div class="tags">${P(d).map(i=>`<span>${esc(i.n)}</span>`).join('')}</div>`}
  ${a?`<h3 style="margin:16px 0 8px">Рецепт</h3><ol class="steps">${d.st.split('|').map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}<div class="row end">${a?`<button class="btn2 rp" data-a="edit" data-id="${d.id}" aria-label="Изменить">${ic('edit',20)}</button><button class="btn2 rp" data-a="del" data-id="${d.id}" aria-label="Удалить">${ic('del',20)}</button><button class="btn2 rp" data-a="plquick" data-id="${d.id}">${ic('cal',18)}В план</button>`:''}<button class="btn rp" data-a="tocart" data-id="${d.id}">${ic('cart',20)}<span>В корзину</span></button></div></div>`;
  openD(dlg);hydrateImgs(dlg);
}

/* Двойной предпросмотр: в фигуре + в карточке */
const BG_OPTS=[['','Тема'],['#FFFFFF','Белый'],['#FFF8E7','Кремовый'],['#D9F250','Лайм'],['#FFD8E4','Розовый'],['#E8DEF8','Лавандовый'],['#1E2238','Индиго'],['#212121','Графит']];
const imgBlock=(lbl)=>`<label class="l">${lbl}</label>
<div class="pv-wrap">
  <div class="pv-col"><div class="pv-fig" id="prev_fig"></div><span class="pv-cap">В фигуре (меню)</span></div>
  <div class="pv-col wide"><div class="pv-rect" id="prev_rect"></div><span class="pv-cap">В карточке блюда</span></div>
</div>
<input class="in" id="iu" data-in="iu" placeholder="Ссылка на фото https://…">
<label class="btn2 rp" for="ffile" style="margin-top:8px;width:100%">${ic('photo',18)}<span>Выбрать из галереи</span></label>
<input type="file" id="ffile" accept="image/*" hidden>
<div id="ied"></div>`;

const ied=()=>{
  const bgRow=`<label class="l">Фон за прозрачной иконкой или фото</label><div class="row" style="gap:8px;align-items:center">${BG_OPTS.map(([c,n])=>`<button type="button" class="bg-sw ${IM.bg==c?'on':''}" data-a="ibg" data-id="${c}" title="${n}" style="background:${c||'var(--pc)'}" aria-label="${n}">${IM.bg==c?ic('check',14):''}</button>`).join('')}<input type="color" id="ibg_custom" value="${IM.bg&&IM.bg.startsWith('#')?IM.bg:'#ffffff'}" style="width:30px;height:30px;border:0;padding:0;background:none;cursor:pointer" title="Свой цвет" aria-label="Свой цвет"></div>`;
  return bgRow+(IM.u?`<div class="ed" style="margin-top:10px;background:var(--s);padding:12px;border-radius:18px"><label class="l" style="margin-top:0">Масштаб <b id="vz">${fm(IM.z)}×</b></label><input type="range" data-in="iz" min=".5" max="3" step=".05" value="${IM.z}"><label class="l">Сдвиг по горизонтали</label><input type="range" data-in="ix" min="-60" max="60" step="1" value="${IM.x}"><label class="l">Сдвиг по вертикали</label><input type="range" data-in="iy" min="-60" max="60" step="1" value="${IM.y}"><div class="row" style="margin-top:10px"><button type="button" class="chip rp ${IM.f=='cover'?'on':''}" data-a="ifit" data-id="cover">Заполнить</button><button type="button" class="chip rp ${IM.f=='contain'?'on':''}" data-a="ifit" data-id="contain">Вписать целиком</button><button type="button" class="btn3 rp" data-a="ireset">Сбросить</button></div></div>`:'<div class="hint">Вставьте ссылку или выберите фото — появятся ползунки масштаба и положения.</div>');
};
function prev(){
  const pf=$('#prev_fig'),pr=$('#prev_rect');
  const k=$('#fic')?.value||(cur&&dish(cur)?icOf(dish(cur)):'bowl');
  const src=isRef(IM.u)?(IMGC[IM.u.slice(5)]||'') : IM.u;
  [pf,pr].forEach((p,idx)=>{
    if(!p)return;
    p.style.background=IM.bg||'var(--pc)';
    if(IM.u){
      const st=idx==0?imgSt(IM):`object-fit:${IM.f=='cover'?'contain':IM.f};transform:translate(${IM.x||0}%,${IM.y||0}%) scale(${IM.z||1})`;
      p.innerHTML=`<img src="${esc(src)}" alt="" style="${st}" onerror="this.parentNode.innerHTML='<small>не удалось загрузить</small>'">`;
    }else p.innerHTML=`<div style="width:62%;height:62%">${fs(k)}</div>`;
  });
  const e=$('#ied');if(e)e.innerHTML=ied();
}
/* Фото → JPEG 0.72, не больше 720px, с поворотом по EXIF-ориентации (createImageBitmap), в IDB */
function readImg(f,cb){
  const done=async(canvas)=>{let url=canvas.toDataURL('image/jpeg',.72);if(url.length>350000)url=canvas.toDataURL('image/jpeg',.6);
    const ref=storeImg(url);IMGC[ref.slice(5)]=url;await PH.set(ref.slice(5),url);cb(ref)};
  const draw=(src,w,h)=>{const k=Math.min(1,720/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);done(c)};
  if(window.createImageBitmap){createImageBitmap(f,{imageOrientation:'from-image'}).then(b=>{draw(b,b.width,b.height);b.close?.()}).catch(()=>{const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>draw(i,i.width,i.height);i.src=r.result};r.readAsDataURL(f)});return}
  const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>draw(i,i.width,i.height);i.src=r.result};r.readAsDataURL(f);
}

function form(d){
  d=d||{n:'',c:S.cats[0],t:30,k:300,tg:'',ing:'',st:'',b:2,ic:'',img:'',ps:'',ibg:''};IM=imgOf(d);cur=cur||null;
  dlg.dataset.k='form';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>${d.id?'Изменить блюдо':'Новое блюдо'}</h2><label class="l">Название</label><input class="in" id="fn" value="${esc(d.n)}">${imgBlock('Фото блюда')}<div class="row" style="margin:0;flex-wrap:nowrap"><div style="flex:1;min-width:0"><label class="l">Категория</label><select class="in" id="fc">${S.cats.map(c=>`<option ${c==d.c?'selected':''}>${esc(c)}</option>`).join('')}</select></div><div style="flex:1;min-width:0"><label class="l">Иконка</label><select class="in" id="fic">${Object.entries(LB).map(([k,v])=>`<option value="${k}" ${k==d.ic?'selected':''}>${v}</option>`).join('')}</select></div></div><div class="row" style="margin:0;flex-wrap:nowrap"><div style="flex:1;min-width:0"><label class="l">Минут</label><input class="in" type="number" id="ft" value="${d.t}" inputmode="numeric"></div><div style="flex:1;min-width:0"><label class="l">Ккал</label><input class="in" type="number" id="fk" value="${d.k}" inputmode="numeric"></div><div style="flex:1;min-width:0"><label class="l">Порций</label><input class="in" type="number" id="fb" value="${d.b}" inputmode="numeric"></div></div><label class="l">Размер одной порции (например, 2 шт или 150 г)</label><input class="in" id="fp" placeholder="${CPS[d.c]||'1 порция'}" value="${esc(d.ps||'')}"><label class="l">Вкус через запятую (сладкое, острое…)</label><input class="in" id="fg" value="${esc(d.tg)}">
  <label class="l">Состав на указанное число порций: продукт, количество, единица</label><textarea class="in" id="fi" data-in="ing" placeholder="мука – 300 г&#10;яйца – 1–2 шт">${esc(d.ing.replace(/,(?!\d) ?/g,'\n'))}</textarea><div id="ingp" style="margin-top:8px">${ingT(P(d))}</div><label class="l">Шаги рецепта, каждый с новой строки</label><textarea class="in" id="fs">${esc(d.st.replace(/\|/g,'\n'))}</textarea><div class="row end"><button class="btn3 rp" data-a="close">Отмена</button><button class="btn rp" data-a="save" data-id="${d.id||''}">Сохранить</button></div></div>`;
  prev();hydrateImgs(dlg).then(()=>{if($('#iu')&&!isRef(IM.u))$('#iu').value=IM.u});openD(dlg);
}

const dbtn=x=>`<button type="button" class="in dtb rp" id="pxb" data-a="pickdate">${ic('cal',20)}<span>${fD(x)}</span></button><input type="hidden" id="px" value="${x}">`;
function fform(id,nm){
  const f=id?FR().find(x=>x.id==id):{n:cap(nm||''),q:0,u:'г',mn:0,x:iso(7),loc:fl,img:'',ibg:''};IM=imgOf(f);
  dlg.dataset.k='fform';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>${id?'Продукт':'Новый продукт'}</h2><label class="l">Название</label><input class="in" id="pn" value="${esc(cap(f.n))}">${imgBlock('Фото продукта')}<div class="row" style="margin:0;flex-wrap:nowrap"><div style="flex:2;min-width:0"><label class="l">Количество</label><input class="in" type="number" id="pq" value="${f.q}" inputmode="decimal"></div><div style="flex:1;min-width:0"><label class="l">Ед.</label><select class="in" id="pu">${['г','мл','шт'].map(u=>`<option ${u==f.u?'selected':''}>${u}</option>`).join('')}</select></div></div><label class="l">Где хранится</label><select class="in" id="pl"><option value="fr" ${f.loc!='fz'?'selected':''}>Холодильник</option><option value="fz" ${f.loc=='fz'?'selected':''}>Морозилка</option></select><label class="l">Годен до</label>${dbtn(f.x)}<label class="l">Докупать, когда останется меньше</label><input class="in" type="number" id="pm" value="${f.mn}" inputmode="decimal"><div class="row end">${id?`<button class="btn2 rp" data-a="fdel" data-id="${id}" aria-label="Удалить">${ic('del',20)}</button>`:''}<button class="btn rp" data-a="fsave" data-id="${id||''}">Сохранить</button></div></div>`;
  prev();hydrateImgs(dlg).then(()=>{if($('#iu')&&!isRef(IM.u))$('#iu').value=IM.u});openD(dlg);
}

function cal(){
  const{y,m,sel}=PD,off=(new Date(y,m,1).getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),td=iso(0),qk=[['Сегодня',0],['+3 дня',3],['+1 нед.',7],['+1 мес.',30],['+3 мес.',90]];
  dlg2.dataset.k='cal';
  dlg2.innerHTML=`<div class="dc"><div class="meta" style="margin:0">Годен до</div><h2>${fL(sel)}</h2><div class="cal-h"><button class="ib rp" data-a="cm" data-id="-1" aria-label="Предыдущий месяц">${ic('l')}</button><b>${MN[m]} ${y}</b><button class="ib rp" data-a="cm" data-id="1" aria-label="Следующий месяц">${ic('r')}</button></div><div class="cg">${'Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(d=>`<i>${d}</i>`).join('')}${'<span></span>'.repeat(off)}${[...Array(dim)].map((_,i)=>{const dd=`${y}-${p2(m+1)}-${p2(i+1)}`;return`<button class="cd ${dd==sel?'on':''} ${dd==td?'td':''}" data-a="cpick" data-id="${dd}">${i+1}</button>`}).join('')}</div><div class="chips" style="margin-top:8px">${qk.map(([t,d])=>`<button class="chip rp" data-a="cq" data-id="${d}">${t}</button>`).join('')}</div><div class="row end" style="margin-top:6px"><button class="btn3 rp" data-a="cclose">Отмена</button><button class="btn rp" data-a="cok">Готово</button></div></div>`;
  openD(dlg2);
}

function bform(sid){
  const s=S.shop.find(x=>x.id==sid);if(!s)return;
  const f=FR().find(x=>key(x.n)==key(s.n));if(!f)return;
  dlg.dataset.k='';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Купил: ${esc(cap(f.n))}</h2><div class="hint">Сейчас в запасе: ${fm(f.q)} ${f.u}</div><div class="row" style="margin:0;flex-wrap:nowrap"><div style="flex:2;min-width:0"><label class="l">Сколько добавить</label><input class="in" type="number" id="bq" value="${fm(Math.max(1,f.mx-f.q))}" inputmode="decimal"></div><div style="flex:1;min-width:0"><label class="l">Ед.</label><select class="in" id="bu">${['г','мл','шт'].map(u=>`<option ${u==f.u?'selected':''}>${u}</option>`).join('')}</select></div></div><label class="l">Новый срок годности</label>${dbtn(iso(7))}<div class="row end"><button class="btn3 rp" data-a="close">Отмена</button><button class="btn rp" data-a="bsave" data-id="${s.id}">Пополнить</button></div></div>`;
  openD(dlg);
}

function showSum(k){
  const L=FR().filter(i=>k=='ex'?dl(i.x)<=2:i.q<=i.mn&&dl(i.x)>=0).sort((a,b)=>dl(a.x)-dl(b.x));
  dlg.dataset.k=k;
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>${k=='ex'?'Скоро испортятся':'Нужно докупить'}</h2><div style="margin-top:14px">${L.map(i=>{const d=dl(i.x),w=SH().some(s=>key(s.n)==key(i.n));return`<div class="li-wrap" style="background:var(--sch)"><div class="li" style="background:var(--s)"><div class="ci2">${ic(i.loc=='fz'?'snow':'fridge',20)}</div><div><b>${esc(cap(i.n))}</b><small>${k=='ex'?(d<0?`просрочено ${-d} дн.`:d==0?'последний день':`ещё ${d} дн.`):`осталось ${fm(i.q)} ${esc(i.u)}`} · ${i.loc=='fz'?'морозилка':'холодильник'}</small></div>${k=='lo'?(w?`<span class="hint">в списке</span>`:`<button class="chip rp" style="height:34px" data-a="sadd" data-id="${esc(cap(i.n))}">${ic('add',16)}В список</button>`):`<button class="ib rp" data-a="fopen" data-id="${i.id}" aria-label="Изменить">${ic('edit',20)}</button>`}</div></div>`}).join('')||empty('check','Всё в порядке')}</div></div>`;
  openD(dlg);hydrateImgs(dlg);
}

function showBell(){
  const all=notes(),L=all.filter(n=>!S.dis[n.k]),hid=all.length-L.length;dlg.dataset.k='';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><div class="rh"><h2>Уведомления</h2>${L.length?`<button class="btn3 rp" data-a="ndelall">Очистить</button>`:''}</div>${L.length?`<div class="hint" style="margin:2px 0 10px">Смахните влево или нажмите ×, чтобы скрыть</div>`:''}<div id="bell_list" style="margin-top:10px">${L.map(n=>`<div class="li-wrap" data-nk="${esc(n.k)}"><div class="li rp ${n.hot?'hot':''}" data-a="tab" data-id="${n.tab}" data-nk="${esc(n.k)}"><div class="ci2">${ic(n.ic,20)}</div><div><b>${esc(n.t)}</b><small>${esc(n.s)}</small></div><button class="ib" style="width:36px;height:36px" data-a="ndel" data-id="${esc(n.k)}" aria-label="Скрыть">${ic('close',18)}</button></div></div>`).join('')||empty('bell','Новых уведомлений нет')}</div>${hid?`<div class="row center" style="margin-top:8px"><button class="btn3 rp" data-a="nshow">Показать скрытые (${hid})</button></div>`:''}</div>`;
  openD(dlg);
}
function removeNoteAnimated(k,wrapEl){
  S.dis[k]=1;save(1);chrome();
  if(wrapEl){wrapEl.classList.add('rm');setTimeout(()=>{wrapEl.remove();if(!$('#bell_list .li-wrap')||!$('#bell_list .li-wrap:not(.rm)'))showBell()},S.lite?0:300)}
  else showBell();
}

/* ================= Готовка и таймеры ================= */
const stp=d=>String(d.st||'').split('|').filter(Boolean);
const TMRK='edulka_tmr';
function tmrSave(){try{localStorage.setItem(TMRK,JSON.stringify(S.tmr||null))}catch(e){};saveNow()}
function tmrLoad(){try{const v=localStorage.getItem(TMRK);S.tmr=v!==null?JSON.parse(v||'null'):(S.tmr||null);if(S.tmr&&!Array.isArray(S.tmr.ids))S.tmr=null}catch(e){S.tmr=(S.tmr&&Array.isArray(S.tmr.ids))?S.tmr:null}}
function tmrActive(){return !!(S.tmr&&S.tmr.end>0)}
function tmrFmt(ms){const r=Math.max(0,Math.round(ms/1000));return`${p2(Math.floor(r/60))}:${p2(r%60)}`}
function tmrBar(){
  let b=$('#tmrbar');
  if(!tmrActive()){if(b)b.hidden=true;return}
  if(!b){b=document.createElement('button');b.id='tmrbar';b.className='rp';b.dataset.a='tmropen';document.body.appendChild(b)}
  b.hidden=false;b.innerHTML=`${ic('timer',16)}<span>${tmrFmt(S.tmr.end-Date.now())}</span><span style="opacity:.85;max-width:42vw;overflow:hidden;text-overflow:ellipsis">${esc(S.tmr.name||'Таймер')}</span>`;
}
function ensureTicker(){if(TI)return;TI=setInterval(tmrTick,500)}
function stopTicker(){if(TI){clearInterval(TI);TI=0}}
function tmrTick(){
  if(!tmrActive()){stopTicker();tmrBar();return}
  tmrBar();
  if(S.tmr.end-Date.now()<=0){
    const name=S.tmr.name||'Блюдо';S.tmr.end=0;tmrSave();stopTicker();tmrBar();
    T(`Таймер: ${name} — время вышло!`);pushNow('Едулька · таймер',`${name}: время вышло! Проверьте блюдо.`);try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}
    if(dlg.open&&dlg.dataset.k=='cook')showCook();
  }
}
function showCook(){
  const c=CK,id=c.ids[c.i];if(!id||!dish(id)){dlg.close&&dlg.close();return}
  const d=dish(id),L=stp(d),n=S.cart[id]||1,tot=c.ids.reduce((a,x)=>a+stp(dish(x)).length,0),dn=c.ids.reduce((a,x,j)=>a+(j<c.i?stp(dish(x)).length:j==c.i?c.s:0),0),m=(L[c.s]||'').match(/(\d+)(?:[–-]\d+)?\s*мин/),last=c.i==c.ids.length-1&&c.s==L.length-1;
  const act=tmrActive();
  dlg.dataset.k='cook';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><div class="chips">${c.ids.map((x,j)=>`<button class="chip rp ${j==c.i?'on':''}" data-a="cj" data-id="${j}">${j<c.i?ic('check',16):''}${esc(dish(x)?.n||'?')}</button>`).join('')}</div><div class="prog"><u style="width:${tot?dn/tot*100:0}%"></u></div>
  <div class="meta" style="margin:0">${esc(d.n)} · ${n} ${pl(n,'порция','порции','порций')} · шаг ${c.s+1} из ${L.length}</div><div class="stepc"><small>Шаг ${c.s+1}</small>${esc(L[c.s]||'')}</div>
  <div>${act?`<button class="tmr rp" data-a="tmstop">${ic('timer',18)}<span id="tmr">${tmrFmt(S.tmr.end-Date.now())}</span>${ic('stop',16)}</button>`:''}${m?`<button class="tmr rp" data-a="tm" data-id="${m[1]}">${ic('timer',18)}Таймер на ${m[1]} мин</button>`:''}</div>
  <details class="dt" style="background:var(--s);border-radius:18px;padding:4px 14px;margin:12px 0"><summary style="padding:10px 0;font-weight:700;cursor:pointer">Продукты на ${n} ${pl(n,'порцию','порции','порций')}</summary>${ingT(P(d),n/d.b)}</details>
  <div class="row end"><button class="btn2 rp" data-a="cp" ${c.i==0&&c.s==0?'disabled':''}>${ic('l',20)}<span>Назад</span></button><button class="btn rp" data-a="cn"><span>${last?'Всё готово':c.s==L.length-1?'Следующее блюдо':'Далее'}</span>${ic('r',20)}</button></div></div>`;
  openD(dlg);
  if(act){ensureTicker();tmrBar()}
}
function cookStart(ids){if(!ids||!ids.length){T('Сначала добавьте блюда в корзину');return}CK={ids:[...ids],i:0,s:0};showCook()}

/* ================= Пуш-уведомления (единый канал «Едулька») ================= */
const CH={id:'edulka_main',name:'Едулька'};
async function pushNow(title,body){
  const LN=window.Capacitor?.Plugins?.LocalNotifications;
  try{
    if(LN){
      await LN.createChannel?.({id:CH.id,name:CH.name,importance:5,visibility:1,vibration:true});
      await LN.schedule({notifications:[{id:Math.floor(Math.random()*80000)+1000,title,body,channelId:CH.id,schedule:{at:new Date(Date.now()+150)}}]});
    }else if('Notification' in window){
      if(Notification.permission=='granted')new Notification(title,{body,vibrate:[200,100,200]});
    }
  }catch(e){}
}
async function schedSys(){
  const LN=window.Capacitor?.Plugins?.LocalNotifications;if(!LN||!S.notif)return;
  try{
    await LN.createChannel?.({id:CH.id,name:CH.name,importance:5,visibility:1,vibration:true});
    const pr=await LN.getPending();if(pr.notifications.length)await LN.cancel({notifications:pr.notifications});
    const L=[];
    FR().forEach(f=>[2,0].forEach(b=>{const t=new Date(f.x+'T00:00');t.setDate(t.getDate()-b);t.setHours(S.nh||9,0,0,0);if(t>Date.now()&&L.length<60)L.push({id:L.length+1,title:b?'Скоро срок годности':'Сегодня последний день',body:`${f.n}: ${b?'осталось 2 дня':'используйте сегодня'}`,channelId:CH.id,schedule:{at:t}})}));
    if(L.length)await LN.schedule({notifications:L});
  }catch(e){}
}

/* ================= Telegram-пуши между двумя телефонами ================= */
function tgOK(){return !!(S.tg&&S.tg.token&&S.tg.chat)}
async function tgSend(text){
  if(!tgOK())return false;
  try{
    const r=await fetch(`https://api.telegram.org/bot${S.tg.token}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:S.tg.chat,text:'🍳 Едулька · '+text,disable_notification:false})});
    return r.ok;
  }catch(e){return false}
}
const who=()=>adm()?'Данечка':'Анечка';

/* ================= Яндекс Диск: синхронизация данных ================= */
function cleanTok(raw){
  let s=String(raw||'').trim().replace(/^["']|["']$/g,'');
  const m=s.match(/access_token=([^&#\s]+)/i);if(m)s=decodeURIComponent(m[1]);
  return s.replace(/^(OAuth|Bearer)\s+/i,'').trim();
}
const pack=()=>({v:1,dishes:S.dishes,fridge:S.fridge,shop:S.shop,orders:S.orders,cats:S.cats,cu:S.cu,plan:S.plan});
const mc=(a,b)=>{const m=new Map(a.map(x=>[x.id,x]));b.forEach(x=>{const o=m.get(x.id);if(!o||(x.ts||0)>(o.ts||0))m.set(x.id,x)});return[...m.values()]};
/* merge: LWW по ts + уведомления о смене статусов заказов */
function merge(r){
  if(!r||!r.dishes)throw 0;
  const before=new Map(S.orders.map(o=>[o.id,o.st]));
  ['dishes','fridge','shop','orders'].forEach(k=>S[k]=mc(S[k],r[k]||[]));
  S.shop.forEach(s=>s.n=cap(s.n));
  if((r.cu||0)>S.cu){S.cats=r.cats;S.cu=r.cu}
  if(r.plan)Object.entries(r.plan).forEach(([d,P])=>{if(!S.plan[d]||(P.ts||0)>(S.plan[d].ts||0))S.plan[d]=P});
  /* уведомления о новых/изменённых заказах */
  const after=S.orders.map(o=>[o.id,o]);
  after.forEach(([id,o])=>{
    if(o.d||!o.by)return;
    if(adm()){if(!before.has(id))pushNow('Едулька · новый заказ',`${o.by}: ${ordItems(o).slice(0,120)}`)}
    else if(before.has(id)&&before.get(id)!=o.st&&o.st!='new'){
      const txt=o.st=='ready'?'Готово! Забирай заказ':o.st=='done'?'Заказ выдан':'Повар '+(o.st=='cook'?'готовит':'принял заказ');
      pushNow('Едулька · заказ',txt+': '+ordItems(o).slice(0,100));
    }
  });
}
let busy=0;
async function trySyncPath(tok,pStr){
  const H={Authorization:'OAuth '+tok,Accept:'application/json'},B='https://cloud-api.yandex.net/v1/disk/resources/';
  const p=encodeURIComponent(pStr);
  const d=await fetch(`${B}download?path=${p}`,{headers:H});
  if(d.status==401)throw Error('401: Недействительный токен. Получите свежий токен по гайду');
  if(d.status==403)return{retryFallback:true};
  if(d.ok){const{href}=await d.json();const r=await fetch(href);if(r.ok)merge(await r.json())}else if(d.status!=404)throw Error('Диск ответил '+d.status);
  const u=await fetch(`${B}upload?path=${p}&overwrite=true`,{headers:H});
  if(u.status==403)return{retryFallback:true};
  if(!u.ok)throw Error('Диск ответил '+u.status);
  const{href}=await u.json();
  const w=await fetch(href,{method:'PUT',body:JSON.stringify(pack())});
  if(!w.ok)throw Error('Не удалось записать файл');
  return{ok:true,usedPath:pStr};
}
async function sync(man){
  S.yt=cleanTok(S.yt);if(!S.yt){man&&T('Укажите токен Яндекс Диска');return}
  if(busy)return;busy=1;
  const path=(S.yf||'app:/kitchen-sync.json').trim();
  try{
    let res=await trySyncPath(S.yt,path);
    if(res.retryFallback){
      const alt=path.startsWith('app:/')?path.replace(/^app:\//,'disk:/'):'app:/'+path.replace(/^disk:\//,'').replace(/^\//,'');
      res=await trySyncPath(S.yt,alt);
      if(res.retryFallback)throw Error('Нет прав доступа к папке Диска (проверьте права cloud_api:disk.app_folder)');
      if(res.usedPath)S.yf=res.usedPath;
    }
    S.last=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});S.err='';save(1);
    if(!dlg.open&&tab==4)render();else chrome();
    man&&T('Синхронизировано с Яндекс Диском');
  }catch(e){
    S.err=e.message=='Failed to fetch'?'нет доступа к сети':e.message;save(1);if(!dlg.open&&tab==4)render();
    man&&T('Ошибка синхронизации');
  }
  busy=0;
}

/* ================= QR: без зависимостей ================= */
function syncPayload(){return`edulka://sync?t=${encodeURIComponent(S.yt||'')}&p=${encodeURIComponent(S.yf||'app:/kitchen-sync.json')}`}
function showQR(){
  dlg.dataset.k='qr';
  const cfg=syncPayload();
  let body=`<h2>Синхронизация по QR</h2><div class="hint">Наведите камеру второго телефона (или нажмите «Сканировать» в Едульке) — токен и файл перейдут автоматически.</div><div class="qrwrap"><div class="qrbox">${QR.svg(cfg)}</div><button class="btn2 rp" data-a="qrscan">${ic('photo',18)}<span>Сканировать QR</span></button></div>`;
  const packStr=JSON.stringify(pack());
  if(packStr.length<=2200){
    body+=`<div class="hint" style="margin-top:10px">Данные тоже помещаются в QR (${packStr.length} байт):</div><div class="qrbox">${QR.svg('EDULKA1:'+packStr)}</div>`;
  }else{
    body+=`<div class="hint" style="margin-top:10px">Данных ${Math.round(packStr.length/1024)} КБ — в QR не поместятся (лимит ≈2,2 КБ). Для обмена используйте «Код вручную», файл или автосинхронизацию через Диск.</div>`;
  }
  body+=`<div class="row end"><button class="btn rp" data-a="close">Готово</button></div>`;
  dlg.innerHTML=`<div class="dc"><div class="hd"></div>${body}</div>`;
  openD(dlg);
}
async function scanQR(){
  const BD=window.BarcodeDetector;
  if(!BD||!navigator.mediaDevices?.getUserMedia){T('Сканер QR не поддерживается — скопируйте код вручную');return}
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}catch(e){T('Нет доступа к камере');return}
  dlg.dataset.k='qrscan';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Сканирование QR</h2><video id="camv" playsinline muted></video><div class="row end"><button class="btn3 rp" data-a="qrstop">Отмена</button></div></div>`;
  const v=$('#camv');v.srcObject=stream;try{await v.play()}catch(e){}
  openD(dlg);
  let det;try{det=new BD({formats:['qr_code']})}catch(e){det=new BD()}
  const stop=()=>{try{stream.getTracks().forEach(t=>t.stop())}catch(e){};clearInterval(scanQR.t)};
  scanQR.stop=stop;
  scanQR.t=setInterval(async()=>{
    if(!v||!v.videoWidth)return;
    try{
      const codes=await det.detect(v);const c=codes&&codes[0];if(!c)return;
      const txt=c.rawValue||'';stop();
      if(txt.startsWith('edulka://sync')){
        const u=new URL(txt);S.yt=cleanTok(decodeURIComponent(u.searchParams.get('t')||''));S.yf=u.searchParams.get('p')||'app:/kitchen-sync.json';save(1);
        dlg.close();render();T('Токен и файл синхронизации получены!');
      }else if(txt.startsWith('EDULKA1:')){
        merge(JSON.parse(txt.slice(8)));save(1);dlg.close();render();T('Данные из QR объединены');
      }else T('QR не от Едульки');
    }catch(e){}
  },400);
}

/* ================= Экспорт / импорт файла ================= */
async function exportJSON(){
  const out=JSON.parse(JSON.stringify({...S,exportedAt:new Date().toISOString()}));
  /* подставляем фото из IDB, чтобы файл был самодостаточным */
  const photos={};
  const inline=async(arr)=>{if(!Array.isArray(arr))return;for(const x of arr){if(isRef(x.img)){const k=x.img.slice(5);const d=await resolveImg(x.img);if(d)photos[k]=d}}};
  await inline(out.dishes);await inline(out.fridge);
  out._photos=photos;
  const txt=JSON.stringify(out);
  try{
    const blob=new Blob([txt],{type:'application/json'});
    if(!URL.createObjectURL)throw 0;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='edulka-'+iso(0)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    T('Файл экспорта сохраняется…');
  }catch(e){
    /* фолбэк: скачивание через data:-ссылку */
    const a=document.createElement('a');a.href='data:application/json;charset=utf-8,'+encodeURIComponent(txt);a.download='edulka-'+iso(0)+'.json';a.click();
  }
}
async function importJSON(file){
  try{
    const r=JSON.parse(await file.text());
    if(r._photos)for(const[k,v]of Object.entries(r._photos)){await PH.set(k,v);IMGC[k]=v}
    merge(r);
    if(r.tmode)S.tmode=r.tmode;if(r.hue)S.hue=r.hue;if(r.pin&&/^\d{3,8}$/.test(r.pin))S.pin=r.pin;
    save(1);render();T('Данные загружены из файла');
  }catch(e){T('Файл не распознан')}
}

/* ================= Действия ================= */
const A={
  ibg:id=>{if(document.activeElement)document.activeElement.blur();IM.bg=id;prev()},
  ifit:id=>{if(document.activeElement)document.activeElement.blur();IM.f=id;prev()},
  ireset:()=>{if(document.activeElement)document.activeElement.blur();IM.z=1;IM.x=0;IM.y=0;IM.f='cover';IM.bg='';prev()},
  top:()=>scrollTo({top:0,behavior:S.lite?'auto':'smooth'}),
  tab:id=>{dlg.open&&dlg.close();dlg2.open&&dlg2.close();const dx=+id>tab?1:+id<tab?-1:0;tab=+id;hap(6);render(1,dx);scrollTo({top:0})},
  close:()=>dlg.close(),cclose:()=>dlg2.close(),bell:showBell,yguide:showYGuide,stock,
  flt:id=>{flt=id;render()},
  sort:id=>{sortBy=id;$('#stk .sort-row').querySelectorAll('.sort-btn').forEach(b=>b.classList.toggle('on',b.dataset.id==id));$('#lst').innerHTML=list();hydrateImgs($('#lst'))},
  sclose:()=>{q='';if($('#qs'))$('#qs').value='';$('#lst').innerHTML=list();hydrateImgs($('#lst'));render()},
  open:id=>{if(!dish(id))return;cur=id;sv=dish(id).b||2;showDish()},
  sv:id=>{sv=Math.max(1,sv+ +id);showDish()},
  add:(id,t)=>{fly(t);setQty(id,1);if(tab==0)fireCartEvt()},
  sub:id=>setQty(id,-1),
  tocart:(id,t)=>{fly(t);const p=S.cart[id]||0;S.cart[id]=Math.max(1,Math.round(p+(adm()?sv/dish(id).b:1)));save();dlg.close();patch(id,p==0,true);if(tab==0)fireCartEvt();T('Добавлено в корзину')},
  newdish:()=>form(),edit:id=>form(dish(id)),
  plquick:id=>{const days=planDays();const d=days[0];const k=adm()?'d':'d';planSet(d,k,[...(S.plan[d]?.[k]||[]),id]);save();T('Добавлено в план на сегодня');dlg.close()},
  del:id=>{if(confirm('Удалить блюдо?')){const d=dish(id);d.d=1;d.ts=now();delete S.cart[id];save();dlg.close();render()}},
  save:id=>{const v=x=>$('#'+x).value.trim(),n=cap(v('fn'));if(!n)return T('Введите название');const o={n,c:v('fc'),t:+v('ft')||0,k:+v('fk')||0,b:Math.max(1,+v('fb')||2),ps:v('fp'),tg:v('fg'),ing:normIng($('#fi').value),st:v('fs').split('\n').map(s=>s.trim()).filter(Boolean).join('|')||'Приготовить по вкусу',...imO(),ic:v('fic'),ts:now()};if(id)Object.assign(dish(id),o);else S.dishes.unshift({id:'d'+uid(),...o});save();dlg.close();render();T('Сохранено')},
  order:()=>{
    if(!cids().length)return T('Корзина пуста — добавьте блюда');
    const o={id:uid(),c:{...S.cart},at:new Date().toLocaleString('ru',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}),by:($('#gn')?.value||S.guest||'Анечка').trim()||'Анечка',st:'new',ts:now()};
    S.orders.push(o);S.guest=o.by;S.cart={};save();
    const sum=ordItems(o);render();
    T('Заказ отправлен Данечке');pushNow('Заказ отправлен',sum);
    tgSend(`Новый заказ от ${o.by}: ${sum}`);
    if(S.auto&&S.yt)setTimeout(()=>sync(),1200);
  },
  oaccept:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='taken';o.ts=now();save();render();T('Заказ принят');pushNow('Заказ принят','Можно начинать готовить');tgSend(`Данечка принял заказ ${o.by}: ${ordItems(o)}`);if(S.auto&&S.yt)setTimeout(()=>sync(),900)},
  oload:id=>{const o=OR().find(x=>x.id==id);if(!o)return;for(const k in o.c)S.cart[k]=(S.cart[k]||0)+o.c[k];o.st='taken';o.ts=now();save();tab=1;render();T('Заказ в корзине')},
  ocookit:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='cook';o.ts=now();S.cart={...o.c};save();tab=1;render();T('Готовим!');tgSend(`Данечка готовит заказ ${o.by}: ${ordItems(o)}`);if(S.auto&&S.yt)setTimeout(()=>sync(),900);cookStart(cids())},
  oready:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='ready';o.ts=now();save();render();T('Отмечено: готово');pushNow('Заказ готов','Ждём Анечку');tgSend(`Готово! Заказ ${o.by} готов — забирай 🎉`);if(S.auto&&S.yt)setTimeout(()=>sync(),900)},
  odone:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='done';o.ts=now();save();render();T('Заказ выполнен')},
  opicked:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='done';o.ts=now();save();render();T('Приятного аппетита!')},
  ocancel:id=>{const o=OR().find(x=>x.id==id);if(!o)return;const sum=ordItems(o);o.st='canceled';o.d=1;o.ts=now();save();render();T('Заказ отменён');tgSend(`Анечка отменила заказ: ${sum}`)},
  orepeat:id=>{const o=OR().find(x=>x.id==id);if(!o)return;for(const k in o.c){if(dish(k))S.cart[k]=(S.cart[k]||0)+o.c[k]}save();tab=1;render();T('Заказ добавлен в корзину')},
  tobuy:()=>{need().filter(i=>have(i.n,i.u)<i.q).forEach(i=>addShop(i.n));save();tab=2;render(1);T('Добавлено в список покупок')},
  cook:()=>cookStart(cids()),
  tmropen:()=>{if(!S.tmr||!S.tmr.ids)return;CK={ids:S.tmr.ids,i:S.tmr.i,s:S.tmr.s};showCook()},
  cn:()=>{const cd=dish(CK.ids[CK.i]);if(!cd){showEnd();return}const L=stp(cd);if(CK.s<L.length-1)CK.s++;else if(CK.i<CK.ids.length-1){CK.i++;CK.s=0}else return showEnd();showCook()},
  cp:()=>{if(!dish(CK.ids[CK.i]))return;if(CK.s>0)CK.s--;else if(CK.i>0){CK.i--;CK.s=stp(dish(CK.ids[CK.i])).length-1}showCook()},
  cj:id=>{CK.i=+id;CK.s=0;showCook()},
  tm:m=>{const d=dish(CK.ids[CK.i]);S.tmr={ids:[...CK.ids],i:CK.i,s:CK.s,end:Date.now()+ +m*6e4,name:d?d.n:'Блюдо',ts:now()};tmrSave();ensureTicker();tmrBar();showCook();hap(12);T(`Таймер на ${m} мин — работает даже если закрыть экран`);pushNow('Едулька · таймер',`Поставлен на ${m} мин: ${d?.n||''}`)},
  tmstop:()=>{S.tmr=null;tmrSave();stopTicker();tmrBar();if(dlg.open&&dlg.dataset.k=='cook')showCook()},
  cfin:id=>{if(id=='1')deduct();S.cart={};S.tmr=null;tmrSave();stopTicker();tmrBar();save();dlg.close();render();T(id=='1'?'Приятного аппетита! Продукты списаны':'Приятного аппетита!')},
  /* план */
  planAuto:()=>{planAuto();render();T('Неделя заполнена — можно править')},
  planShop:()=>planShop(),
  planClear:()=>{if(confirm('Очистить план на неделю?')){S.plan={};S.cu=now();save();render();T('План очищен')}},
  pladd:d=>{dlg2.dataset.pick=d;picker(d)},
  plpick:dkid=>{const [d,k,id]=dkid.split('|');const cur=[...(S.plan[d]?.[k]||[])];const i=cur.indexOf(id);if(i>=0)cur.splice(i,1);else cur.push(id);planSet(d,k,cur);save();picker(d);if(tab==3)render()},
  pldel:dkid=>{const [d,k,id]=dkid.split('|');planSet(d,k,(S.plan[d]?.[k]||[]).filter(x=>x!=id));save();render();T('Убрано из плана')},
  /* холодильник */
  floc:id=>{fl=id;render()},sumd:id=>showSum(id),fadd:()=>fform(),fopen:id=>fform(id),
  fsave:id=>{const g=x=>$('#'+x).value,n=cap(g('pn'));if(!n)return T('Введите название');const q=+g('pq')||0,o={n,q,u:g('pu'),x:g('px'),mn:+g('pm')||0,loc:g('pl'),...imO(),ts:now()};if(id){const f=FR().find(x=>x.id==id);Object.assign(f,o);f.mx=Math.max(f.mx||0,q,1)}else S.fridge.push({id:'f'+uid(),mx:Math.max(q,1),...o});fl=o.loc;save();dlg.close();render()},
  fdel:id=>{const f=S.fridge.find(x=>x.id==id);f.d=1;f.ts=now();save();dlg.close();render()},
  pickdate:()=>{const x=$('#px').value,d=new Date(x+'T00:00');PD={y:d.getFullYear(),m:d.getMonth(),sel:x};cal()},
  cm:id=>{PD.m+=+id;if(PD.m<0){PD.m=11;PD.y--}if(PD.m>11){PD.m=0;PD.y++}cal()},cpick:id=>{PD.sel=id;cal()},
  cq:id=>{PD.sel=iso(+id);const d=new Date(PD.sel+'T00:00');PD.y=d.getFullYear();PD.m=d.getMonth();cal()},
  cok:()=>{$('#px').value=PD.sel;$('#pxb span').textContent=fD(PD.sel);dlg2.close()},
  sadd:n=>{addShop(n);save();if(dlg.open&&['ex','lo'].includes(dlg.dataset.k))showSum(dlg.dataset.k);if(tab==2)render()},
  sadd2:()=>{const el=$('#sn');const v=cap(el?.value||'');if(v){addShop(v);save();render()}},
  sdel:(id,t)=>{const s=S.shop.find(x=>x.id==id),r=t.closest('.sl'),go=()=>{s.d=1;s.ts=now();save();render()};if(r&&!S.lite){r.style.transition='opacity .25s,transform .25s';r.style.opacity='0';r.style.transform='translateX(50px)';setTimeout(go,250)}else go()},
  bought:id=>{const s=S.shop.find(x=>x.id==id);if(!s)return;const f=FR().find(x=>key(x.n)==key(s.n));if(f)bform(id);else{s.d=1;s.ts=now();save();render();fform(null,cap(s.n))}},
  bsave:id=>{const s=S.shop.find(x=>x.id==id);if(!s)return;const f=FR().find(x=>key(x.n)==key(s.n)),a=+$('#bq').value||0,u=$('#bu').value;if(!f)return dlg.close();if(a<=0)return T('Укажите, сколько купили');if(u==f.u)f.q=fm(f.q+a);else{f.u=u;f.q=a}f.mx=Math.max(f.mx||0,f.q);f.x=$('#px').value;f.ts=now();s.d=1;s.ts=now();save();dlg.close();render();T(`Добавлено: ${a} ${u} — ${f.n}`)},
  /* уведомления */
  ndel:(id,t)=>{const w=t.closest('.li-wrap');if(w&&!S.lite){w.classList.add('rm');setTimeout(()=>removeNoteAnimated(id,w),300)}else removeNoteAnimated(id,w)},
  ndelall:()=>{const wraps=$$('#bell_list .li-wrap');if(S.lite){notes().forEach(n=>S.dis[n.k]=1);save(1);chrome();showBell();return}wraps.forEach((w,i)=>{w.classList.add('rm');w.style.transitionDelay=i*25+'ms'});setTimeout(()=>{notes().forEach(n=>S.dis[n.k]=1);save(1);chrome();showBell()},wraps.length*25+300)},
  nshow:()=>{S.dis={};save(1);render();dlg.open&&showBell()},
  /* профиль */
  role:id=>{if(id=='admin'&&S.role!='admin'){showPinModal('login');return}if(id=='guest')S.guest=($('#gn')?.value||S.guest);S.role=id;save();render()},
  pin:()=>showPinModal('change'),
  pin_ok:()=>{const p=($('#pin_inp')?.value||'').trim();if(p===S.pin){S.role='admin';save();dlg2.close();render();T('Режим повара включён')}else{T('Неверный пин-код');const i=$('#pin_inp');if(i){i.value='';i.focus()}}},
  pin_save:()=>{const p=($('#pin_inp')?.value||'').trim();if(/^\d{3,8}$/.test(p)){S.pin=p;save();dlg2.close();T('Пин-код повара изменён')}else T('Введите от 3 до 8 цифр')},
  hue:id=>{S.hue=+id;save(1);render()},
  tmode:id=>{hap(8);S.tmode=id;save(1);render()},
  lite:(_,t)=>{S.lite=!S.lite;t.classList.toggle('on',S.lite);save(1);theme();render()},
  notif:async(_,t)=>{
    const LN=window.Capacitor?.Plugins?.LocalNotifications;
    if(!S.notif){
      let ok=false;
      try{if(LN){await LN.createChannel?.({id:CH.id,name:CH.name,importance:5,visibility:1,vibration:true});ok=(await LN.requestPermissions()).display=='granted'}else if('Notification' in window){ok=(await Notification.requestPermission())=='granted'}}catch(e){}
      if(!ok){T('Системные пуши доступны в APK. Здесь работает колокольчик.');return}
    }
    t.classList.toggle('on',!S.notif);S.notif=!S.notif;save(1);schedSys();setTimeout(render,200);
  },
  ntest:async()=>{await pushNow('Едулька','Пуш-уведомление работает отлично!');T('Пуш-уведомление отправлено')},
  /* telegram */
  tgsave:()=>{const tk=($('#tgt')?.value||'').trim();const ch=($('#tgc')?.value||'').trim();if(!/^\d+:[\w-]+$/.test(tk))return T('Токен бота выглядит иначе: 123456:ABC-DEF');if(!/^-?\d+$/.test(ch))return T('Chat ID — это число (или -100… для канала)');S.tg={token:tk,chat:ch};save(1);T('Telegram-пуши включены')},
  tgtest:async()=>{if(!tgOK())return T('Сначала сохраните токен и Chat ID');const ok=await tgSend('Проверка связи — пуши работают!');T(ok?'Тестовое сообщение отправлено':'Не удалось отправить — проверьте токен и Chat ID')},
  tgsend:async()=>{if(!tgOK())return T('Сначала сохраните токен и Chat ID');const o=OR().slice(-1)[0];const ok=await tgSend(`${who()} на связи${o?`: заказ «${ordItems(o)}» — ${STL[o.st]||o.st}`:' 👋'}`);T(ok?'Статус отправлен':'Не удалось отправить')},
  /* синхронизация */
  auto:(_,t)=>{t.classList.toggle('on');S.auto=!S.auto;S.yt=cleanTok($('#yt').value);S.yf=$('#yf').value.trim();save(1);S.auto&&sync(1)},
  syncnow:()=>{S.yt=cleanTok($('#yt').value);if($('#yt'))$('#yt').value=S.yt;S.yf=($('#yf')?.value.trim())||'app:/kitchen-sync.json';save(1);sync(1)},
  qr:showQR,
  qrscan:scanQR,
  qrstop:()=>{scanQR.stop&&scanQR.stop();dlg.close()},
  code:()=>{dlg.dataset.k='';dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Код синхронизации</h2><div class="hint">Скопируйте код на другом устройстве, вставьте сюда и нажмите «Объединить».</div><textarea class="in code" id="sc">${esc(JSON.stringify(pack()))}</textarea><div class="row end"><button class="btn2 rp" data-a="ccopy">${ic('copy',20)}<span>Копировать</span></button><button class="btn rp" data-a="cmerge"><span>Объединить</span></button></div></div>`;openD(dlg)},
  ccopy:()=>{$('#sc').select();try{navigator.clipboard.writeText($('#sc').value)}catch(e){document.execCommand('copy')}T('Скопировано')},
  cmerge:()=>{try{merge(JSON.parse($('#sc').value));save(1);dlg.close();render();T('Данные объединены')}catch(e){T('Код не распознан')}},
  export:exportJSON,
  /* категории */
  cadd:()=>{const v=cap($('#nc').value);if(v&&!S.cats.includes(v)){S.cats.push(v);S.cu=now();save();render()}},
  cdel:id=>{if(DL().some(d=>d.c==id))return T('В категории есть блюда');S.cats=S.cats.filter(c=>c!=id);S.cu=now();save();render()},
  reset:()=>{if(confirm('Вернуть меню и холодильник к начальным?')){localStorage.removeItem(KEY);try{localStorage.removeItem('dom3')}catch(e){}S=DEF();render();T('Сброшено')}}
};

/* ================= События / ввод ================= */
let cartEvtT=0;
function fireCartEvt(){ /* «Анечка добавила в корзину» повару: телеграм (если настроен) + в колокольчик через заметку заказа */
  if(adm()||!tgOK())return;
  clearTimeout(cartEvtT);
  cartEvtT=setTimeout(()=>{const it=cids().map(id=>`${dish(id)?.n} ×${S.cart[id]}`).join(', ');if(it)tgSend(`Анечка добавила в корзину: ${it}`)},3500);
}
function setQty(id,dv){const p=S.cart[id]||0,n=p+dv;if(n>0)S.cart[id]=n;else delete S.cart[id];save();hap(8);patch(id,p==0,dv>0)}

function showPinModal(mode='login'){
  const isLogin=mode=='login';
  dlg2.dataset.k='pin';
  dlg2.innerHTML=`<div class="dc"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><div style="width:40px;height:40px;background:var(--pc);color:var(--opc);display:grid;place-items:center;-webkit-mask:var(--m0) center/100% no-repeat;mask:var(--m0) center/100% no-repeat">${ic('pin',20)}</div><div><h2 style="font-size:18px">${isLogin?'Вход для повара':'Новый пин-код'}</h2><div class="hint" style="margin:0">${isLogin?'Введите пин-код Данечки':'Придумайте новый код (3–8 цифр)'}</div></div></div>
  <input class="in pin-in" id="pin_inp" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autocomplete="off">
  ${isLogin?`<div class="hint" style="text-align:center">По умолчанию: <b>1234</b></div>`:''}
  <div class="row end" style="margin-top:16px"><button type="button" class="btn3 rp" data-a="cclose">Отмена</button><button type="button" class="btn rp" data-a="${isLogin?'pin_ok':'pin_save'}">${isLogin?'Войти':'Сохранить'}</button></div></div>`;
  openD(dlg2);setTimeout(()=>$('#pin_inp')?.focus(),80);
}

function showYGuide(){
  dlg.dataset.k='';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Как настроить Яндекс Диск без ошибки 401</h2><div class="hint" style="margin-bottom:12px">Ошибка 401 возникает, если токен скопирован не полностью или у приложения нет прав к Диску:</div>
  <div class="guide-step"><b>1. Создайте приложение</b>Откройте <u>oauth.yandex.ru</u> → «Создать» → «Для доступа к API или отладки».</div>
  <div class="guide-step"><b>2. Включите права Яндекс Диска</b>В поле «Доступ к данным» отметьте:<br>• <code>cloud_api:disk.app_folder</code><br>• <code>cloud_api:disk.read</code> и <code>cloud_api:disk.write</code></div>
  <div class="guide-step"><b>3. Получите токен</b>Откройте в браузере:<br><code>https://oauth.yandex.ru/authorize?response_type=token&client_id=ВАШ_CLIENT_ID</code></div>
  <div class="guide-step"><b>4. Вставьте токен или всю ссылку</b>Скопируйте токен <code>y0_AgAAA...</code> или всю адресную строку браузера целиком — Едулька сама выделит чистый токен и проверит папки <code>app:/</code> и <code>disk:/</code>.</div>
  <div class="guide-step"><b>5. Поделитесь со вторым телефоном</b>Нажмите «QR-код» — второй телефон отсканирует его и получит токен и файл автоматически.</div>
  <div class="row center" style="margin-top:14px"><button class="btn rp" style="width:100%" data-a="close">Понятно, спасибо!</button></div></div>`;
  openD(dlg);
}

function showEnd(){
  dlg.dataset.k='end';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div>${empty('check','<b style="font:800 22px/1.2 var(--fd);color:var(--os);display:block;margin-bottom:4px">Всё приготовлено!</b>Списать использованные продукты из холодильника?')}<div class="row center" style="margin-top:16px"><button class="btn2 rp" data-a="cfin" data-id="0">Не списывать</button><button class="btn rp" data-a="cfin" data-id="1">Списать продукты</button></div></div>`;
  openD(dlg);
}
function deduct(){need().forEach(i=>{let r=i.q;FR().filter(f=>key(f.n)==key(i.n)&&f.u==i.u&&dl(f.x)>=0).sort((a,b)=>dl(a.x)-dl(b.x)).forEach(f=>{const t=Math.min(f.q,r);f.q=fm(f.q-t);f.ts=now();r-=t})})}

/* клики */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-a]');if(!t)return;
  const fn=A[t.dataset.a];if(!fn)return;
  e.stopPropagation();fn(t.dataset.id,t);
});
/* клавиатура: Enter в списке покупок, пин-коде, поле поиска */
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  if(e.target.id==='sn'){e.preventDefault();A.sadd2()}
  else if(e.target.id==='pin_inp'){e.preventDefault();const b=dlg2.querySelector('[data-a="pin_ok"],[data-a="pin_save"]');if(b)A[b.dataset.a]()}
  else if(e.target.id==='nc'){e.preventDefault();A.cadd()}
  else if(e.target.dataset.a==='pladd'){}
});
/* pointerdown: блик на кнопках + не поднимать клавиатуру при ползунках */
document.addEventListener('pointerdown',e=>{
  if(e.target.type=='range'&&document.activeElement&&document.activeElement!==e.target&&['INPUT','TEXTAREA'].includes(document.activeElement.tagName))document.activeElement.blur();
  if(S.lite)return;
  const t=e.target.closest('.rp');if(!t)return;
  const b=t.getBoundingClientRect(),s=Math.max(b.width,b.height)*2,r=document.createElement('span');
  r.className='rip';r.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-b.left-s/2}px;top:${e.clientY-b.top-s/2}px`;
  t.appendChild(r);setTimeout(()=>r.remove(),600);
},{passive:true});
/* поиск с дебаунсом — чтобы не тормозило на ПК */
let qT=0;
document.addEventListener('input',e=>{
  const k=e.target.dataset.in;
  if(k=='q'){q=e.target.value;clearTimeout(qT);qT=setTimeout(()=>{const l=$('#lst');if(l){l.innerHTML=list();hydrateImgs(l)}const sb=e.target.closest('.sbar');if(sb){const x=sb.querySelector('[data-a="sclose"]');if(!!x!==!!q){render()}}},120)}
  if(k=='iu'){IM.u=e.target.value.trim();prev()}
  if(k=='iz'||k=='ix'||k=='iy'){
    if(document.activeElement&&document.activeElement!==e.target&&document.activeElement.tagName=='INPUT'&&document.activeElement.type!='range')document.activeElement.blur();
    IM[k[1]]=+e.target.value;
    const f=$('#prev_fig img'),r=$('#prev_rect img');
    if(f)f.style.cssText=imgSt(IM);
    if(r)r.style.cssText=`object-fit:${IM.f=='cover'?'contain':IM.f};transform:translate(${IM.x||0}%,${IM.y||0}%) scale(${IM.z||1})`;
    if(k=='iz')$('#vz').textContent=fm(IM.z)+'×';
  }
  if(e.target.id=='ibg_custom'){IM.bg=e.target.value;const pf=$('#prev_fig'),pr=$('#prev_rect');if(pf)pf.style.background=IM.bg;if(pr)pr.style.background=IM.bg}
  if(k=='ing'){$('#ingp').innerHTML=ingT(splitIng(e.target.value).map(s=>(P({ing:s})[0])))}
});
document.addEventListener('change',e=>{
  if(e.target.id=='ffile'&&e.target.files[0]){if(document.activeElement)document.activeElement.blur();const inp=e.target;readImg(inp.files[0],ref=>{IM.u=ref;IM.z=1;IM.x=0;IM.y=0;const iu=$('#iu');if(iu)iu.value='';prev()});inp.value=''}
  if(e.target.id=='fc'){const pf=$('#prev_fig');if(pf){const m=Math.max(0,S.cats.indexOf(e.target.value))%4;pf.className=`pv-fig m${m}`}}
  if(e.target.id=='fic')prev();
  if(e.target.id=='nh'){S.nh=+e.target.value;save(1);schedSys()}
  if(e.target.id=='impf'&&e.target.files[0]){importJSON(e.target.files[0]);e.target.value=''}
});
/* свайп влево по уведомлению */
let swN=null;
document.addEventListener('pointerdown',e=>{
  const li=e.target.closest('#bell_list .li');if(!li||e.target.closest('button'))return;
  swN={li,wrap:li.closest('.li-wrap'),k:li.dataset.nk,x:e.clientX,y:e.clientY,dx:0,lock:false};
},{passive:true});
document.addEventListener('pointermove',e=>{
  if(!swN)return;const dx=e.clientX-swN.x,dy=e.clientY-swN.y;
  if(!swN.lock){if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>10){swN=null;return}if(dx<-10){swN.lock=true;swN.li.style.transition='none'}}
  if(swN&&swN.lock){swN.dx=Math.min(0,dx);swN.li.style.transform=`translateX(${swN.dx}px)`;swN.li.style.opacity=String(Math.max(.2,1+swN.dx/180))}
},{passive:true});
document.addEventListener('pointerup',()=>{
  if(!swN)return;const{li,wrap,k,dx,lock}=swN;swN=null;if(!lock)return;
  li.style.transition='transform .22s var(--e), opacity .22s var(--e)';
  if(dx<-72)removeNoteAnimated(k,wrap);else{li.style.transform='';li.style.opacity=''}
});
/* свайп ручки модалки вниз */
let dg=null;
document.addEventListener('pointerdown',e=>{
  const h=e.target.closest('.hd');if(!h)return;const d=h.closest('dialog');dg={d,y:e.clientY,dy:0};d.style.transition='none';
},{passive:true});
document.addEventListener('pointermove',e=>{if(!dg)return;dg.dy=Math.max(0,e.clientY-dg.y);dg.d.style.transform=`translateY(${dg.dy}px)`},{passive:true});
document.addEventListener('pointerup',()=>{
  if(!dg)return;const{d,dy}=dg;dg=null;d.style.transition='transform .25s var(--e)';
  if(dy>90){d.style.transform='';d.style.transition='';d.close()}else{d.style.transform='';setTimeout(()=>d.style.transition='',260)}
});

/* ================= Бутстрап ================= */
(async function init(){
  await PH.open();
  await migratePhotos();
  tmrLoad();
  render(1);
  /* предзагрузка видимых фото из IDB */
  hydrateImgs(document);
  if(tmrActive()){ensureTicker();tmrBar()}
  schedSys();
  if(S.auto&&S.yt)sync();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{/* после шрифтов пересчитать --hh */try{chrome()}catch(e){}});
  setTimeout(()=>{const v=vis().filter(n=>n.hot);if(v.length){T(v.length==1?v[0].t:`${v.length} ${pl(v.length,'уведомление','уведомления','уведомлений')}: ${v[0].t}`,'Открыть','bell');if(S.notif)pushNow('Едулька',v.slice(0,3).map(x=>x.t).join('\n'))}},900);
})();
setInterval(()=>{S.auto&&S.yt&&!document.hidden&&sync();if(S.tmr&&S.tmr.end>0&&!TI){ensureTicker()}},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){S.auto&&S.yt&&sync();try{chrome()}catch(e){}if(tmrActive()){ensureTicker();tmrBar()}}});

/* PWA: офлайн-кэш и установка на домашний экран (если сайт открыт по http/https) */
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}

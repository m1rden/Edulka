const F=(n,q,u,mx,mn,d,loc='fr')=>({n:cap(n),q,u,mx,mn,x:iso(d),loc});
const DEF=()=>({
  role:'guest',hue:262,tmode:'yapkg',rad:26,notif:false,nh:9,dis:{},pin:'1234',cu:0,auto:false,yt:'',yf:'app:/kitchen-sync.json',
  last:'',err:'',guest:'Анечка',me:'guest',tg:null,
  cats:['Котлеты','Гарниры','Супы','Блюда','Допинг','Напитки'],
  catIc:{},
  dishes:R.map((r,i)=>({id:'d'+i,n:r[0],c:r[1],t:r[2],k:r[3],tg:r[4],ing:r[5],st:r[6],b:2,ibg:'',ts:0})),
  cart:{},orders:[],shop:[],history:[],plan:{},stockUse:{},tmr:null,seen:{},
  fridge:[F('Куриное филе',800,'г',1000,300,3),F('Фарш говяжий',500,'г',800,300,2),F('Яйца',8,'шт',10,3,12),F('Молоко',1000,'мл',1000,300,1),F('Картофель',2500,'г',3000,800,20),F('Лук',5,'шт',6,2,25),F('Макароны',400,'г',900,200,300),F('Сыр',150,'г',400,100,5),F('Сливки',100,'мл',300,100,-1),F('Гречка',300,'г',900,200,300),F('Креветки',400,'г',600,200,90,'fz'),F('Стейк форели',2,'шт',4,1,60,'fz'),F('Фарш куриный',600,'г',800,250,45,'fz')].map((f,i)=>({id:'f'+i,ibg:'',ts:0,...f}))
});

/* миграция: старые ключи dom1/dom2/dom3 + tmode/tm + новые поля */
function mig(o){
  if(!o||typeof o!=='object')return DEF();
  if(!o.tmode){o.tmode=o.tm||(o.dark?'indigo':'yapkg')}
  if(o.tmode=='dark')o.tmode='indigo';if(o.tmode=='light')o.tmode='yapkg';
  if(!o.hue)o.hue=262;
  (o.fridge||[]).forEach((f,i)=>{f.id=f.id||'f'+i;f.n=cap(f.n);f.loc=f.loc||'fr';f.ibg=f.ibg||'';f.ts=f.ts||0;f.u=f.u||'г';f.q=+f.q||0;f.mn=+f.mn||0;f.mx=Math.max(+f.mx||0,f.q,1);f.x=f.x||iso(7)});
  (o.dishes||[]).forEach(d=>{d.ibg=d.ibg||'';d.ts=d.ts||0;d.b=Math.max(1,+d.b||2);d.t=+d.t||0;d.k=+d.k||0});
  o.shop=(o.shop||[]).map(s=>typeof s=='string'?{id:uid(),n:cap(s),ts:0}:{id:s.id||uid(),n:cap(s.n),ts:s.ts||0,...(s.d?{d:1}:{})});
  (Array.isArray(o.orders)?o.orders:[]).forEach(x=>{x.id=x.id||uid();x.ts=x.ts||0;x.st=x.st||'new';x.c=x.c||{}});
  if(!Array.isArray(o.orders))o.orders=[];
  if(!Array.isArray(o.history))o.history=[];
  if(!o.plan||typeof o.plan!=='object')o.plan={};
  if(!o.stockUse||typeof o.stockUse!=='object')o.stockUse={};
  if(!o.seen||typeof o.seen!=='object')o.seen={};
  o.cu=o.cu||0;o.dis=o.dis||{};o.cats=Array.isArray(o.cats)&&o.cats.length?o.cats:DEF().cats;
  o.cart=o.cart||{};
  o.rad=Math.max(6,Math.min(40,+o.rad||26));
  if(!o.catIc||typeof o.catIc!=='object')o.catIc={};
  o.cats.forEach(c=>{if(!o.catIc[c])o.catIc[c]=(typeof CI!=='undefined'&&CI[c])||'bowl-spoon'});
  (o.dishes||[]).forEach(d=>{if(d.c&&!o.catIc[d.c])o.catIc[d.c]=(typeof CI!=='undefined'&&CI[d.c])||'bowl-spoon'});
  return Object.assign(DEF(),o);
}

/* ---------- хранилище ---------- */
/* Фото: значения вида "@idb:<key>" лежат в IndexedDB; старые data:-URL переносим туда же при старте. */
const PH={db:null,mem:new Map(),
  open(){return new Promise(res=>{try{if(!('indexedDB' in window))return res(null);const r=indexedDB.open('edulka-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>{PH.db=r.result;res(r.result)};r.onerror=()=>res(null)}catch(e){res(null)}})},
  async get(k){if(!PH.db)return PH.mem.get(k)||'';return new Promise(res=>{try{const t=PH.db.transaction('p').objectStore('p').get(k);t.onsuccess=()=>res(t.result||'');t.onerror=()=>res('')}catch(e){res('')}})},
  async set(k,v){PH.mem.set(k,v);if(!PH.db)return;return new Promise(res=>{try{const t=PH.db.transaction('p','readwrite');t.objectStore('p').put(v,k);t.oncomplete=()=>res();t.onerror=()=>res()}catch(e){res()}})},
  async del(k){PH.mem.delete(k);if(!PH.db)return;return new Promise(res=>{const t=PH.db.transaction('p','readwrite');t.objectStore('p').delete(k);t.oncomplete=()=>res();t.onerror=()=>res()})}
};
const IMGC={}; /* кэш разрешённых data-URL: ключ -> src */
const isRef=s=>typeof s=='string'&&s.startsWith('@idb:');
async function resolveImg(ref){if(!isRef(ref))return ref||'';const k=ref.slice(5);if(IMGC[k]!==undefined)return IMGC[k];const v=await PH.get(k);IMGC[k]=v||'';return IMGC[k]}
function storeImg(dataUrl){const k=uid();PH.set(k,dataUrl);return '@idb:'+k}
async function migratePhotos(){ /* перенос data:URL из любых мест в IDB */
  let n=0,o;
  for(const d of S.dishes)if(o=d.img,d&&o&&o.startsWith('data:')&&o.length>20000){d.img=storeImg(o);d.ts=now();n++}
  for(const f of S.fridge)if(o=f.img,o&&o.startsWith('data:')&&o.length>20000){f.img=storeImg(o);f.ts=now();n++}
  if(n)save(1);
}

const KEY='edulka';
let S;try{S=mig(JSON.parse(localStorage.getItem(KEY)||localStorage.getItem('dom3')||localStorage.getItem('dom2')||localStorage.getItem('dom1')))}catch(e){S=DEF()}
S=S||DEF();
/* cleanTok на старте: чистим токен от мусора (пробелы/кавычки/OAuth) */
try{S.yt=(typeof cleanTok==='function'?cleanTok(S.yt):S.yt)||''}catch(e){}

/* переносимый формат для файла/облака: понятные англ. ключи, без потери данных */
const FM={
  dishes:{id:'id',n:'n',cat:'c',min:'t',kcal:'k',taste:'tg',ing:'ing',steps:'st',serv:'b',size:'ps',icon:'ic',photo:'img',zoom:'iz',px:'ix',py:'iy',fit:'ifit',bg:'ibg',ts:'ts',del:'d'},
  fridge:{id:'id',name:'n',qty:'q',unit:'u',max:'mx',min:'mn',until:'x',where:'loc',photo:'img',zoom:'iz',px:'ix',py:'iy',fit:'ifit',bg:'ibg',ts:'ts',del:'d'},
  shop:{id:'id',name:'n',ts:'ts',del:'d'},
  orders:{id:'id',items:'c',at:'at',by:'by',st:'st',ts:'ts',del:'d'}
};
const inv=o=>Object.fromEntries(Object.entries(o).map(([a,b])=>[b,a]));
function cv(kind,obj,to){
  if(!obj||typeof obj!=='object')return obj;
  const m=to==='en'?FM[kind]:inv(FM[kind]),o={};
  for(const k in obj)o[m[k]||k]=obj[k];
  return o;
}
const toEn=(k,o)=>cv(k,o,'en'),toRu=(k,o)=>cv(k,o,'ru');
function normSync(r){
  if(!r||typeof r!=='object')return null;
  const g=(a,kind)=>(Array.isArray(a)?a:[]).filter(x=>x&&typeof x==='object').map(x=>toRu(kind,{...x}));
  const d=g(r.dishes||r.d, 'dishes'), f=g(r.fridge||r.f,'fridge'), sh=g(r.shop||r.s,'shop'), o=g(r.orders||r.o,'orders');
  if(!d.length&&!f.length&&!sh.length&&!o.length&&!r.cats)return null;
  const pl=r.plan||r.p||{};
  return {dishes:d,fridge:f,shop:sh,orders:o,cats:Array.isArray(r.cats)?r.cats:null,catIc:r.catIc||null,cu:+(r.cu||0),plan:pl,rad:r.rad,tmode:r.tmode,hue:r.hue,photos:r._photos||null};
}
/* глубокое равенство JSON-значений (для выбора свежей записи) */
const jeq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let saveT=0,syncT=0,sysT=0;
function save(now_){
  if(saveT){clearTimeout(saveT);saveT=0}
  const doIt=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){T('Не хватает места — уменьшите фото или экспортируйте данные')}if(!now_&&S.auto&&S.yt){clearTimeout(syncT);syncT=setTimeout(()=>sync(),2500)}clearTimeout(sysT);sysT=setTimeout(schedSys,3000)};
  saveT=setTimeout(doIt,now_?0:180);
}
function saveNow(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

let tab=0,flt='Все',q='',sortBy='def',sortDir=1,cur=null,sv=2,fl='fr',IM={u:'',z:1,x:0,y:0,f:'cover',bg:''},PD={},CK={ids:[],i:0,s:0,end:0},ET,TI,tmrT;
const adm=()=>S.role=='admin',dish=id=>S.dishes.find(d=>d.id==id),DL=()=>S.dishes.filter(x=>!x.d),FR=()=>S.fridge.filter(x=>!x.d),SH=()=>S.shop.filter(x=>!x.d),OR=()=>S.orders.filter(x=>!x.d);

/* ---------- парсеры (исправлены диапазоны «1–2 шт», ключи продуктов без коллизий) ---------- */
const DS=/[\s]*[–—-][\s]*(?=\d)|\s+[–—-]\s+|\s*[–—-]\s*(?=\d)|(?<=\d)\s*[–—-]\s*/g;
/* «яйца 1–2 шт» -> яйца, 2, шт (берём верхнюю границу диапазона) */
const splitIng=s=>String(s||'').split(/\n|;|,(?!\d)/).map(x=>x.replace(DS,' ').replace(/\s+/g,' ').trim()).filter(Boolean);
const normIng=s=>splitIng(s).join(', ');
const P=d=>splitIng(d.ing).map(s=>{const m=s.match(/^(.+?)\s+(\d+(?:[.,]\d+)?(?:\s*[–—-]\s*\d+(?:[.,]\d+)?)?)\s*(.*)$/);if(!m)return{n:cap(s),q:0,u:''};const rng=m[2].split(/[–—-]/);const q=+rng[rng.length-1].replace(',','.');return{n:cap(m[1]),q,u:m[3]}});
const ingT=(L,k=1)=>L.length?`<table class=tb><tr><th>Продукт</th><th>Количество</th></tr>${L.map(i=>`<tr><td>${esc(i.n)}</td><td>${i.q?fm(i.q*k)+' '+esc(i.u):'по вкусу'}</td></tr>`).join('')}</table>`:'<div class=hint>Добавьте продукты — таблица появится здесь</div>';
/* ключ продукта: полное нормализованное имя (никаких «первых 5 букв») */
const key=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
const pl=(n,a,b,c)=>{const m=Math.abs(n)%100,k=m%10;return m>10&&m<20?c:k==1?a:k>1&&k<5?b:c};
const CPS={Котлеты:'2 шт',Гарниры:'150 г',Супы:'300 мл',Блюда:'1 тарелка',Допинг:'30 г',Напитки:'250 мл'},psOf=d=>d.ps||CPS[d.c]||'1 порция',mOf=d=>{const k=['m0','m1','m2','m3','m4'].indexOf(d.ifig);return k>=0?k:Math.max(0,S.cats.indexOf(d.c))%4};
const tags=d=>String(d.tg||'').split(',').filter(x=>x.trim()).map(t=>`<span>#${esc(t.trim())}</span>`).join('');
const imgSt=o=>{const f=o.f||'cover';return`object-fit:${f};transform:translate(${o.x||0}%,${o.y||0}%) scale(${o.z||1})`},imgOf=o=>({u:o.img||'',z:o.iz||1,x:o.ix||0,y:o.iy||0,f:o.ifit||'cover',bg:o.ibg||'',fig:o.ifig||'m2',ic:o.ic||''}),imO=()=>({img:IM.u,iz:IM.z,ix:IM.x,iy:IM.y,ifit:IM.f,ibg:IM.bg,ifig:IM.fig||'',ic:IM.ic||''});
/* картинка: фото из IDB подставляется асинхронно; иконка — Tabler SVG или ссылка на свою картинку */
const pic=(o,k,c='',m=0)=>{
  const ref=o.img||'';const cached=isRef(ref)?IMGC[ref.slice(5)]:'';
  const imgTag=ref?(isRef(ref)?(cached?`<img src="${esc(cached)}" alt="" style="${imgSt(o)}" onload="this.parentNode.classList.add('hasimg')" onerror="this.remove()">`:`<img data-ref="${ref.slice(5)}" alt="" style="${imgSt(o)}" onload="this.parentNode.classList.add('hasimg')" onerror="this.remove()">`):`<img src="${esc(ref)}" alt="" style="${imgSt(o)}" onload="this.parentNode.classList.add('hasimg')" onerror="this.remove()">`):'';
  return`<div class="pic m${m} ${c}"${o.ibg?` style="--ibg:${esc(o.ibg)}"`:''}>${fs(richIcon(k))}${imgTag}</div>`};
/* если у иконки задан цвет-ссылка, но нужно поддержать кастомные эмодзи/ссылки: richIcon отдаёт ключ/url как есть */
const richIcon=k=>k||'bowl-spoon';
function hydrateIcons(){/* иконки рисуются сразу — ленивая подстановка больше не нужна */}

/* подстановка картинок из IDB для всех data-ref в контейнере */
async function hydrateImgs(root=document){
  const imgs=[...root.querySelectorAll('img[data-ref]')];
  for(const im of imgs){const k=im.dataset.ref;const v=await resolveImg('@idb:'+k);if(v){im.src=v;if(!im.dataset.fit){} } }
}

/* ---------- палитры: официальные роли Material 3 (material-web tokens) ----------
   Схема строится из тонов палитры, как в Material Theme Builder:
   primary 40/80, контейнеры 90/30, нейтральные поверхности 98/94/92/90 и 6/12/17/22. */
function m3hsl(h,sl,shift=0){return`hsl(${(h+shift+360)%360} ${sl[0]}% ${sl[1]}%)`}
function PAL(h,mode){
  const dark=mode==='indigo'||mode==='violet';
  /* базовые baseline-значения M3 для фиалковой темы (hue 262) */
  const baseL={primary:'#6750A4',onPrimary:'#FFFFFF',primaryContainer:'#EADDFF',onPrimaryContainer:'#21005D',secondary:'#625B71',onSecondary:'#FFFFFF',secondaryContainer:'#E8DEF8',onSecondaryContainer:'#1D192B',tertiary:'#7D5260',onTertiary:'#FFFFFF',tertiaryContainer:'#FFD8E4',onTertiaryContainer:'#31111D',error:'#B3261E',onError:'#FFFFFF',errorContainer:'#F9DEDC',onErrorContainer:'#410E0B',background:'#FFFBFE',onBackground:'#1C1B1F',surface:'#FFFBFE',onSurface:'#1C1B1F',surfaceVariant:'#E7E0EC',onSurfaceVariant:'#49454F',surfaceContainerLowest:'#FFFFFF',surfaceContainerLow:'#F7F2FA',surfaceContainer:'#F3EDF7',surfaceContainerHigh:'#ECE6F0',surfaceContainerHighest:'#E6E0E9',surfaceDim:'#DED8E1',surfaceBright:'#FFFBFE',outline:'#79747E',outlineVariant:'#CAC4D0',inverseSurface:'#313033',inverseOnSurface:'#F4EFF4',inversePrimary:'#D0BCFF',surfaceTint:'#6750A4',shadow:'#000000',scrim:'#000000'};
  const baseD={primary:'#D0BCFF',onPrimary:'#381E72',primaryContainer:'#4F378B',onPrimaryContainer:'#EADDFF',secondary:'#CCC2DC',onSecondary:'#332D41',secondaryContainer:'#4A4458',onSecondaryContainer:'#E8DEF8',tertiary:'#EFB8C8',onTertiary:'#492532',tertiaryContainer:'#633B48',onTertiaryContainer:'#FFD8E4',error:'#F2B8B5',onError:'#601410',errorContainer:'#8C1D18',onErrorContainer:'#F9DEDC',background:'#1C1B1F',onBackground:'#E6E1E5',surface:'#1C1B1F',onSurface:'#E6E1E5',surfaceVariant:'#49454F',onSurfaceVariant:'#CAC4D0',surfaceContainerLowest:'#0F0D13',surfaceContainerLow:'#1D1B20',surfaceContainer:'#211F26',surfaceContainerHigh:'#2B2930',surfaceContainerHighest:'#36343B',surfaceDim:'#141218',surfaceBright:'#3B383E',outline:'#938F99',outlineVariant:'#49454F',inverseSurface:'#E6E1E5',inverseOnSurface:'#313033',inversePrimary:'#6750A4',surfaceTint:'#D0BCFF',shadow:'#000000',scrim:'#000000'};
  if(h===262&&mode==='yapkg')return Object.fromEntries(Object.entries(baseL).map(([k,v])=>['--md-sys-color-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v]));
  if(h===262&&mode==='violet')return Object.fromEntries(Object.entries(baseD).map(([k,v])=>['--md-sys-color-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v]));
  const c=(tone)=>dark
    ? (tone>=80?'hsl('+h+' 45% 82%)':tone>=40?'hsl('+h+' 40% 45%)':tone>=30?'hsl('+h+' 40% 32%)':tone>=20?'hsl('+h+' 38% 22%)':'hsl('+h+' 35% 12%)')
    : (tone>=98?'hsl('+h+' 40% 99%)':tone>=95?'hsl('+h+' 45% 97%)':tone>=92?'hsl('+h+' 40% 95%)':tone>=90?'hsl('+h+' 55% 91%)':tone>=80?'hsl('+h+' 35% 82%)':tone>=50?'hsl('+h+' 30% 52%)':tone>=40?'hsl('+h+' 52% 45%)':tone>=30?'hsl('+h+' 30% 30%)':tone>=20?'hsl('+h+' 35% 22%)':'hsl('+h+' 45% 12%)');
  const neutral=(l)=>`hsl(${h} 8% ${l}%)`, nv=(l)=>`hsl(${h} 12% ${l}%)`;
  const R={
    primary:dark?c(80):c(40), onPrimary:dark?c(20):'#fff', primaryContainer:dark?c(30):c(90), onPrimaryContainer:dark?c(90):c(10),
    secondary:dark?`hsl(${h} 18% 78%)`:`hsl(${h} 18% 42%)`, onSecondary:dark?`hsl(${h} 18% 22%)`:'#fff',
    secondaryContainer:dark?`hsl(${h} 16% 30%)`:`hsl(${h} 26% 90%)`, onSecondaryContainer:dark?`hsl(${h} 26% 90%)`:`hsl(${h} 30% 16%)`,
    tertiary:dark?`hsl(${(h+60)%360} 30% 78%)`:`hsl(${(h+60)%360} 32% 42%)`, onTertiary:dark?`hsl(${(h+60)%360} 30% 22%)`:'#fff',
    tertiaryContainer:dark?`hsl(${(h+60)%360} 26% 30%)`:`hsl(${(h+60)%360} 40% 90%)`, onTertiaryContainer:dark?`hsl(${(h+60)%360} 40% 90%)`:`hsl(${(h+60)%360} 36% 16%)`,
    error:dark?'#F2B8B5':'#B3261E', onError:dark?'#601410':'#FFFFFF', errorContainer:dark?'#8C1D18':'#F9DEDC', onErrorContainer:dark?'#F9DEDC':'#410E0B',
    background:dark?neutral(8):neutral(99), onBackground:dark?neutral(92):neutral(12),
    surface:dark?neutral(8):neutral(99), onSurface:dark?neutral(92):neutral(12),
    surfaceVariant:dark?nv(30):nv(90), onSurfaceVariant:dark?nv(82):nv(30),
    surfaceContainerLowest:dark?neutral(4):'#fff', surfaceContainerLow:dark?neutral(11):neutral(96),
    surfaceContainer:dark?neutral(13):neutral(94), surfaceContainerHigh:dark?neutral(17):neutral(92), surfaceContainerHighest:dark?neutral(22):neutral(90),
    surfaceDim:dark?neutral(6):neutral(87), surfaceBright:dark?neutral(24):neutral(98),
    outline:dark?nv(60):nv(50), outlineVariant:dark?nv(30):nv(80),
    inverseSurface:dark?neutral(90):neutral(20), inverseOnSurface:dark?neutral(20):neutral(95), inversePrimary:dark?c(40):c(80),
    surfaceTint:dark?c(80):c(40), shadow:'#000000', scrim:'#000000'
  };
  const out={};
  for(const k in R)out['--md-sys-color-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())]=R[k];
  return out;
}
const sysDark=()=>{try{return matchMedia('(prefers-color-scheme: dark)').matches}catch(e){return false}};
function effMode(){return S.tmode==='auto'?(sysDark()?'indigo':'yapkg'):S.tmode}
function theme(){
  const mode=effMode(),dark=mode==='indigo'||mode==='violet',v=PAL(S.hue,mode),r=document.documentElement.style;
  for(const k in v)r.setProperty(k,v[k]);
  document.documentElement.dataset.theme=dark?'dark':'light';
  const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-surface').trim()||'#FFFBFE');
  document.documentElement.style.colorScheme=dark?'dark':'light';
  /* масштаб углов: 26 = официальные значения shape-токенов M3, ползунок умножает их */
  r.setProperty('--cs',(Math.max(6,Math.min(40,+S.rad||26))/26).toFixed(3));
}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.tmode==='auto'){theme()}})}catch(e){}

/* ---------- тосты ---------- */
const T=(m,lab,act)=>{const t=$('#toast');if(!t)return;const bad=/^(Ошибка|Не |Неверн|Укажите|Введите|В категории|Системные|Код не)/.test(m),i=bad?'warn':/корзин/i.test(m)?'cart':/заказ/i.test(m)?'mail':/уведомл|таймер/i.test(m)?'bell':/синхрон|объединен/i.test(m)?'sync':/скопир/i.test(m)?'copy':/продукт|холодильник|добавлено:/i.test(m)?'fridge':'check';t.innerHTML=`<span class="ti">${ic(i,20)}</span><span class="tt">${esc(m)}</span>`+(lab?`<button class="ta" data-a="${act}">${lab}</button>`:'');t.classList.toggle('bad',bad);t.classList.toggle('act',!!lab);t.classList.add('on');clearTimeout(T.i);T.i=setTimeout(()=>t.classList.remove('on'),lab?5000:2600)};

/* ---------- уведомления (единый канал «Едулька») ---------- */
function notes(){
  const L=[],add=o=>L.push(o);
  FR().forEach(i=>{const d=dl(i.x),w=i.loc=='fz'?'морозилка':'холодильник';
    if(d<0)add({k:'x'+i.id,ic:'warn',t:`${i.n}: срок истёк`,s:`${-d} дн. назад · ${w}`,tab:2,hot:1});
    else if(d<=2)add({k:'e'+i.id,ic:'clock',t:`${i.n}: ${d==0?'сегодня последний день':d==1?'истекает завтра':'истекает через 2 дня'}`,s:w,tab:2,hot:1});
    if(i.q<=i.mn&&d>=0)add({k:'l'+i.id+i.q,ic:'cart',t:`${i.n}: пора докупить`,s:`осталось ${fm(i.q)} ${i.u}`,tab:2,hot:1});
  });
  const ot=o=>Object.entries(o.c||{}).map(([id,n])=>(dish(id)?.n||'?')+' ×'+n).join(', ');
  const stL={new:'ждёт повара',taken:'повар принял',cook:'готовится',ready:'готово — забирай!',done:'выполнен'};
  OR().slice(-5).reverse().forEach(o=>{
    if(adm()){if(o.st=='new')add({k:'o'+o.id,ic:'mail',t:'Новый заказ'+(o.by?' от '+o.by:''),s:ot(o),tab:4,hot:1});
      else if(o.st=='ready')add({k:'r'+o.id+o.ts,ic:'check',t:'Заказ готов: '+(o.by||'гость'),s:ot(o),tab:4});}
    else if(o.st!='new')add({k:'s'+o.id+o.st+o.ts,ic:o.st=='ready'?'check':o.st=='done'?'cube':'clock',t:o.st=='ready'?'Готово! Забирай заказ':o.st=='done'?'Заказ выполнен':'Повар '+(o.st=='taken'?'принял заказ':'готовит'),s:ot(o),tab:3,hot:o.st=='ready'?1:0});
  });
  return L;
}
const vis=()=>notes().filter(n=>!S.dis[n.k]),hotN=()=>vis().filter(n=>n.hot).length;

/* ---------- корзина / потребности ---------- */
function need(){const m={};for(const id in S.cart){const d=dish(id);if(!d)continue;P(d).forEach(i=>{if(!i.q)return;const k=key(i.n)+'|'+i.u;(m[k]=m[k]||{n:cap(i.n),u:i.u,q:0}).q+=i.q*S.cart[id]/d.b})}return Object.values(m)}
const have=(n,u)=>FR().filter(f=>key(f.n)==key(n)&&f.u==u&&dl(f.x)>=0).reduce((a,f)=>a+f.q,0);
const cnt=()=>Object.values(S.cart).reduce((a,b)=>a+b,0),cids=()=>Object.keys(S.cart).filter(id=>dish(id)&&!dish(id).d);
const addShop=n=>{const cn=cap(n),k=key(n);if(cn&&!SH().some(x=>key(x.n)==k))S.shop.push({id:uid(),n:cn,ts:now()})};
const empty=(i,t)=>`<div class="empty"><div>${ic(i,38)}</div>${t}</div>`;
const rb=(t,a='')=>`<b class="rb ${a}"><span>${t}</span></b>`;

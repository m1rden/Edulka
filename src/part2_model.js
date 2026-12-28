const APP_CHANNEL=window.__EDULKA_CHANNEL__||(location.pathname.split('/').includes('beta')?'beta':'stable');
const F=(n,q,u,mx,mn,d,loc='fr')=>({n:cap(n),q,u,mx,mn,x:iso(d),loc});
const DEF=()=>({
  role:'guest',hue:225,hueBy:{},accSatBy:{},tmode:'yapkg',avatarGuest:'',avatarCook:'',avatarCropGuest:{zoom:1.2,x:50,y:50},avatarCropCook:{zoom:1.2,x:50,y:50},rad:26,notif:false,nh:9,dis:{},pin:'1234',cu:0,auto:false,yt:'',yf:APP_CHANNEL==='beta'?'app:/kitchen-sync-beta.json':'app:/kitchen-sync.json',gcid:'',gConsent:false,
  sbUrl:'',sbKey:'',sbPilot:false,sbLast:'',sbErr:'',
  last:'',err:'',gLast:'',gErr:'',guest:'',cookName:'',me:'guest',tg:null,digest:{plan:true,shop:true,expiry:true,enabled:false,time:'08:00',last:''},
  cats:['Блюда','Гарниры','Котлеты','Супы','Топпинг','Напитки'],
  catIc:{},
  dishes:R.map((r,i)=>({id:'d'+i,n:r[0],c:r[1],t:r[2],k:r[3],tg:r[4],ing:r[5],st:r[6],b:2,ibg:'',ts:0})),
  cart:{},orders:[],shop:[],foodCatalog:[],history:[],plan:{},stockUse:{},tmr:null,seen:{},
  fridge:[F('Куриное филе',800,'г',1000,300,3),F('Фарш говяжий',500,'г',800,300,2),F('Яйца',8,'шт',10,3,12),F('Молоко',1000,'мл',1000,300,1),F('Картофель',2500,'г',3000,800,20),F('Лук',5,'шт',6,2,25),F('Макароны',400,'г',900,200,300),F('Сыр',150,'г',400,100,5),F('Сливки',100,'мл',300,100,-1),F('Гречневая крупа',300,'г',900,200,300),F('Креветки',400,'г',600,200,90,'fz'),F('Стейк форели',2,'шт',4,1,60,'fz'),F('Фарш куриный',600,'г',800,250,45,'fz')].map((f,i)=>({id:'f'+i,ibg:'',ts:0,...f}))
});

/* миграция: старые ключи dom1/dom2/dom3 + tmode/tm + новые поля */
function normalizeRecords(o){
  if(!o||typeof o!=='object')return o;
  o.dishes=(Array.isArray(o.dishes)?o.dishes:[]).map(d=>{
    d={...d};d.id=d.id||uid();if(!d.n&&d.name!=null)d.n=d.name;
    if((d.t==null||d.t==='')&&d.min!=null)d.t=d.min;if((d.k==null||d.k==='')&&d.kcal!=null)d.k=d.kcal;
    d.n=cap(d.n);d.t=Number.isFinite(+d.t)?+d.t:0;d.k=Number.isFinite(+d.k)?+d.k:0;d.b=Math.max(1,+d.b||+d.serv||2);
    delete d.name;delete d.min;delete d.kcal;delete d.serv;return d;
  });
  o.fridge=(Array.isArray(o.fridge)?o.fridge:[]).map(f=>{
    f={...f};f.id=f.id||uid();if(!f.n&&f.name!=null)f.n=f.name;
    if(f.q==null&&f.qty!=null)f.q=f.qty;if(f.u==null&&f.unit!=null)f.u=f.unit;
    if(f.mx==null&&f.max!=null)f.mx=f.max;if(f.mn==null&&f.min!=null)f.mn=f.min;
    if(f.loc==null&&f.where!=null)f.loc=f.where;if(f.x==null&&f.until!=null)f.x=f.until;
    f.n=cap(f.n);f.q=Number.isFinite(+f.q)?+f.q:0;if(f.q<=0)f.d=1;f.u=f.u||'г';f.mx=Math.max(+f.mx||0,f.q,1);f.mn=+f.mn||0;f.loc=f.loc||'fr';f.x=f.x||iso(7);delete f.name;delete f.qty;delete f.unit;delete f.max;delete f.min;delete f.where;delete f.until;return f;
  }).filter(f=>f.n||f.d);
  o.shop=(Array.isArray(o.shop)?o.shop:[]).map(x=>{
    x=typeof x==='string'?{n:x}:{...x};x.id=x.id||uid();if(!x.n&&x.name!=null)x.n=x.name;x.n=cap(x.n);delete x.name;return x;
  }).filter(x=>x.n||x.d); // remove blank active rows but retain tombstones
  return o;
}
const avatarDataOk=value=>typeof value==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/i.test(value)?value:'';
const cleanAvatarCrop=value=>{const z=Number(value?.zoom);return{zoom:Math.max(1,Math.min(3,Number.isFinite(z)?z:1.2)),x:Math.max(0,Math.min(100,Number.isFinite(+value?.x)?+value.x:50)),y:Math.max(0,Math.min(100,Number.isFinite(+value?.y)?+value.y:50))}};
function mig(o){
  if(!o||typeof o!=='object')return DEF();
  normalizeRecords(o);
  /* Keep explicitly saved profile names, even if they happen to match a former placeholder. */
  o.guest=String(o.guest??'').trim();o.cookName=String(o.cookName??'').trim();
  const legacyAvatar=avatarDataOk(o.avatar);o.avatarGuest=avatarDataOk(o.avatarGuest);o.avatarCook=avatarDataOk(o.avatarCook);
  if(legacyAvatar){const target=o.role==='admin'?'avatarCook':'avatarGuest';if(!o[target])o[target]=legacyAvatar}
  o.avatarCropGuest=cleanAvatarCrop(o.avatarCropGuest);o.avatarCropCook=cleanAvatarCrop(o.avatarCropCook);delete o.avatar;delete o.avatarCrop;
  if(!o.tmode){o.tmode=o.tm||(o.dark?'indigo':'yapkg')}
  if(o.tmode=='dark')o.tmode='indigo';if(o.tmode=='light')o.tmode='yapkg';
  /* Existing choices stay intact; the light-blue palette is only the fresh-install default. */
  delete o.themeVioletMigrated;
  /* Partial/empty profiles without an accent choice start light blue, matching DEF(). */
  if(!Number.isFinite(+o.hue)||+o.hue===0)o.hue=225;
  (o.fridge||[]).forEach((f,i)=>{f.id=f.id||'f'+i;f.n=cap(f.n);f.loc=f.loc||'fr';f.ibg=f.ibg||'';f.ts=f.ts||0;f.u=f.u||'г';f.q=+f.q||0;f.mn=+f.mn||0;f.mx=Math.max(+f.mx||0,f.q,1);f.x=f.x||iso(7)});
  (o.dishes||[]).forEach(d=>{d.ibg=d.ibg||'';d.ts=d.ts||0;d.b=Math.max(1,+d.b||2);d.t=+d.t||0;d.k=+d.k||0});
  o.shop=(o.shop||[]).map(s=>typeof s=='string'?{id:uid(),n:cap(s),ts:0}:{id:s.id||uid(),n:cap(s.n),ts:s.ts||0,...(s.d?{d:1}:{})});
  o.foodCatalog=Array.isArray(o.foodCatalog)?o.foodCatalog.filter(x=>typeof x==='string'&&x.trim()).map(cap):[];
  const wholeRecipes=c=>Object.fromEntries(Object.entries(c&&typeof c==='object'?c:{}).filter(([,n])=>Number.isFinite(+n)&&+n>0).map(([id,n])=>[id,Math.max(1,Math.round(+n))]));
  (Array.isArray(o.orders)?o.orders:[]).forEach(x=>{x.id=x.id||uid();x.ts=x.ts||0;x.st=x.st||'new';x.c=wholeRecipes(x.c)});
  if(!Array.isArray(o.orders))o.orders=[];
  if(!Array.isArray(o.history))o.history=[];
  if(!o.plan||typeof o.plan!=='object')o.plan={};
  if(!o.stockUse||typeof o.stockUse!=='object')o.stockUse={};
  if(!o.seen||typeof o.seen!=='object')o.seen={};
  o.cu=o.cu||0;o.dis=o.dis||{};o.cats=Array.isArray(o.cats)&&o.cats.length?o.cats:DEF().cats;
  o.digest={plan:true,shop:true,expiry:true,enabled:false,time:'08:00',last:'',...(o.digest||{})};
  o.cart=wholeRecipes(o.cart);
  o.rad=Math.max(6,Math.min(40,+o.rad||26));
  if(!o.catIc||typeof o.catIc!=='object')o.catIc={};
  o.cats.forEach(c=>{if(!o.catIc[c])o.catIc[c]=(typeof CI!=='undefined'&&CI[c])||'bowl-spoon'});
  (o.dishes||[]).forEach(d=>{if(d.c&&!o.catIc[d.c])o.catIc[d.c]=(typeof CI!=='undefined'&&CI[d.c])||'bowl-spoon'});
  if(!o.hueBy||typeof o.hueBy!=='object'||Array.isArray(o.hueBy))o.hueBy={};
  else o.hueBy=Object.fromEntries(['cream','indigo','violet'].filter(m=>Number.isFinite(+o.hueBy[m])).map(m=>[m,Math.max(0,Math.min(359,+o.hueBy[m]))]));
  if(!o.accSatBy||typeof o.accSatBy!=='object'||Array.isArray(o.accSatBy))o.accSatBy={};
  else o.accSatBy=Object.fromEntries(['yapkg','cream','indigo','violet'].filter(m=>Number.isFinite(+o.accSatBy[m])).map(m=>[m,Math.max(0,Math.min(200,+o.accSatBy[m]))]));
  return Object.assign(DEF(),o);
}

/* ---------- хранилище ---------- */
/* Фото: значения вида "@idb:<key>" лежат в IndexedDB; старые data:-URL переносим туда же при старте. */
const PH={db:null,mem:new Map(),opening:null,
  open(){
    if(PH.db)return Promise.resolve(PH.db);if(PH.opening)return PH.opening;
    PH.opening=new Promise(res=>{try{
      if(!('indexedDB' in window)){PH.opening=null;return res(null)}
      const r=indexedDB.open(APP_CHANNEL==='beta'?'edulka-beta-photos':'edulka-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');
      r.onsuccess=()=>{PH.db=r.result;const pending=[...PH.mem.entries()];if(!pending.length){PH.opening=null;return res(PH.db)}let done=false;const finish=()=>{if(done)return;done=true;PH.opening=null;res(PH.db)};try{const t=PH.db.transaction('p','readwrite'),store=t.objectStore('p');pending.forEach(([k,v])=>store.put(v,k));t.oncomplete=finish;t.onerror=finish;t.onabort=finish}catch(e){finish()}};
      r.onerror=()=>{PH.opening=null;res(null)}
    }catch(e){PH.opening=null;res(null)}});return PH.opening;
  },
  async get(k){if(!PH.db)await PH.open();if(!PH.db)return PH.mem.get(k)||'';return new Promise(res=>{try{const t=PH.db.transaction('p').objectStore('p').get(k);t.onsuccess=()=>res(t.result||PH.mem.get(k)||'');t.onerror=()=>res(PH.mem.get(k)||'')}catch(e){res(PH.mem.get(k)||'')}})},
  async set(k,v){PH.mem.set(k,v);if(!PH.db)await PH.open();if(!PH.db)return;return new Promise(res=>{try{const t=PH.db.transaction('p','readwrite');t.objectStore('p').put(v,k);t.oncomplete=()=>res();t.onerror=()=>res()}catch(e){res()}})},
  async del(k){PH.mem.delete(k);if(!PH.db)await PH.open();if(!PH.db)return;return new Promise(res=>{try{const t=PH.db.transaction('p','readwrite');t.objectStore('p').delete(k);t.oncomplete=()=>res();t.onerror=()=>res()}catch(e){res()}})}
};
const IMGC={}; /* кэш локальных src (Blob URL или legacy data URL) по ключу IDB */
const isRef=s=>typeof s=='string'&&s.startsWith('@idb:');
async function resolveImg(ref){if(!isRef(ref))return ref||'';const k=ref.slice(5);if(IMGC[k])return IMGC[k];const v=await PH.get(k),url=v instanceof Blob?URL.createObjectURL(v):v||'';if(url)IMGC[k]=url;return url}
function storeImg(dataUrl){const k=uid();PH.set(k,dataUrl);return '@idb:'+k}
async function migratePhotos(){ /* перенос data:URL из любых мест в IDB */
  let n=0,o;
  for(const d of S.dishes)if(o=d.img,d&&o&&o.startsWith('data:')&&o.length>20000){d.img=storeImg(o);d.ts=now();n++}
  for(const f of S.fridge)if(o=f.img,o&&o.startsWith('data:')&&o.length>20000){f.img=storeImg(o);f.ts=now();n++}
  if(n)save(1);
}

const KEY=APP_CHANNEL==='beta'?'edulka-beta':'edulka';
const WELCOME_SEEN_KEY=APP_CHANNEL==='beta'?'edulka-beta-welcome-seen':'edulka-welcome-seen';
const SHOW_WELCOME_ON_FIRST_RUN=(()=>{try{return !localStorage.getItem(KEY)&&!localStorage.getItem(WELCOME_SEEN_KEY)}catch(e){return false}})();
let S;try{const saved=localStorage.getItem(KEY)||(APP_CHANNEL==='beta'?'':localStorage.getItem('dom3')||localStorage.getItem('dom2')||localStorage.getItem('dom1'));S=mig(JSON.parse(saved||'null'))}catch(e){S=DEF()}
S=S||DEF();
const PROFILE_KEY=`${KEY}-profile-names`;
try{const profile=JSON.parse(localStorage.getItem(PROFILE_KEY)||'null');if(profile&&typeof profile==='object'){if(typeof profile.guest==='string')S.guest=profile.guest;if(typeof profile.cookName==='string')S.cookName=profile.cookName}}catch{}
function persistProfileNames(){try{localStorage.setItem(PROFILE_KEY,JSON.stringify({guest:String(S.guest||''),cookName:String(S.cookName||'')}));return true}catch{return false}}
persistProfileNames();
const categoryLabel=v=>{if(v&&typeof v==='object')v=v.name??v.label??v.title??v.value??v.id??'';return String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ')};
const categoryKey=v=>categoryLabel(v).toLocaleLowerCase('ru').replace(/ё/g,'е');
const BASE_CATS=['Блюда','Гарниры','Котлеты','Супы','Топпинг','Напитки'];
const normalizeCategoryName=v=>{const name=categoryLabel(v),key=categoryKey(name);return ['допинг','топинг','топпинг'].includes(key)?'Топпинг':name};
const dishCategoryLabel=d=>{let raw=d?.c;if(raw==null||raw==='')raw=d?.cat??d?.category??d?.categoryName??'';if(raw&&typeof raw==='object')raw=raw.name??raw.label??raw.title??raw.value??raw.id??'';if((typeof raw==='number'||/^\d+$/.test(String(raw)))&&S.cats?.[+raw]!=null)raw=S.cats[+raw];return normalizeCategoryName(raw)};
const dishCategoryKey=d=>categoryKey(dishCategoryLabel(d));
function ensureDishCategories(){
  let changed=false;const source=Array.isArray(S.cats)?S.cats:[],unique=[],seen=new Map(),aliases=new Map();
  for(const raw of source){const name=normalizeCategoryName(raw),key=categoryKey(name);if(name&&!seen.has(key)){seen.set(key,name);unique.push(name);if(raw&&typeof raw==='object'&&raw.id!=null)aliases.set(String(raw.id),name)}else if(name)changed=true}
  for(const name of BASE_CATS){const key=categoryKey(name);if(!seen.has(key)){seen.set(key,name);unique.push(name);changed=true}}
  for(const d of S.dishes||[]){let raw=d.c;if(raw==null||raw==='')raw=d.cat??d.category??d.categoryName??'';if(raw&&typeof raw==='object')raw=raw.name??raw.label??raw.title??raw.value??raw.id??'';const id=String(raw??'');if(aliases.has(id))raw=aliases.get(id);else if((typeof raw==='number'||/^\d+$/.test(id))&&source[+raw]!=null)raw=normalizeCategoryName(source[+raw]);raw=normalizeCategoryName(raw);if(!raw)raw=BASE_CATS[0];let match=seen.get(categoryKey(raw));if(!match){match=raw;seen.set(categoryKey(raw),raw);unique.push(raw);changed=true}if(d.c!==match){d.c=match;changed=true}}
  const ordered=[...BASE_CATS,...unique.filter(c=>!BASE_CATS.some(base=>categoryKey(base)===categoryKey(c)))];
  if(JSON.stringify(S.cats)!==JSON.stringify(ordered)){S.cats=ordered;changed=true}
  if(S.catIc){if(S.catIc['Допинг']){if(!S.catIc['Топпинг'])S.catIc['Топпинг']=S.catIc['Допинг'];delete S.catIc['Допинг'];changed=true}if(S.catIc['Топинг']){if(!S.catIc['Топпинг'])S.catIc['Топпинг']=S.catIc['Топинг'];delete S.catIc['Топинг'];changed=true}}
  if(changed){S.cu=Math.max(now(),(+S.cu||0)+1);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  return changed;
}
ensureDishCategories();
const profileName=(role=S.role)=>String((role==='admin'?S.cookName:S.guest)||'').trim()||'Некто';
const avatarRoleField=role=>role==='admin'?'avatarCook':'avatarGuest';
const avatarCropSettings=role=>cleanAvatarCrop(role==='admin'?S.avatarCropCook:S.avatarCropGuest);
const profileAvatarMarkup=(role=S.role,variant='header-avatar')=>{const rawName=String((role==='admin'?S.cookName:S.guest)||'').trim(),name=profileName(role),initial=Array.from(name)[0]?.toLocaleUpperCase('ru')||'Е',image=S[avatarRoleField(role)],crop=avatarCropSettings(role),tx=((50-crop.x)/50)*Math.max(0,crop.zoom-1)*50,ty=((50-crop.y)/50)*Math.max(0,crop.zoom-1)*50;return image?`<span class="${variant}-frame"><img src="${esc(image)}" alt="" style="--av-zoom:${crop.zoom};--av-x:${crop.x}%;--av-y:${crop.y}%;--av-tx:${tx}%;--av-ty:${ty}%"></span>`:`<span class="${variant}-frame"><span class="${variant}-initial ${rawName?'':'is-placeholder'}">${rawName?esc(initial):ic('user',variant==='account-avatar'?28:20,1.8)}</span></span>`};
/* cleanTok на старте: чистим токен от мусора (пробелы/кавычки/OAuth) */
try{S.yt=(typeof cleanTok==='function'?cleanTok(S.yt):S.yt)||''}catch(e){}

/* переносимый формат для файла/облака: понятные англ. ключи, без потери данных */
const FM={
  dishes:{id:'id',n:'n',cat:'c',min:'t',kcal:'k',taste:'tg',ing:'ing',steps:'st',serv:'b',size:'ps',timeByPortions:'timeByPortions',timeMultiplier:'timeMultiplier',icon:'ic',photo:'img',zoom:'iz',px:'ix',py:'iy',fit:'ifit',bg:'ibg',ts:'ts',del:'d'},
  fridge:{id:'id',name:'n',qty:'q',unit:'u',max:'mx',min:'mn',until:'x',where:'loc',photo:'img',zoom:'iz',px:'ix',py:'iy',fit:'ifit',bg:'ibg',ts:'ts',del:'d'},
  shop:{id:'id',name:'n',ts:'ts',del:'d'},
  orders:{id:'id',items:'c',at:'at',by:'by',st:'st',ts:'ts',del:'d'}
};
const inv=o=>Object.fromEntries(Object.entries(o).map(([a,b])=>[b,a]));
function cv(kind,obj,to){
  if(!obj||typeof obj!=='object')return obj;
  const m=to==='en'?inv(FM[kind]):FM[kind],o={};
  for(const k in obj)o[m[k]||k]=obj[k];
  return o;
}
const toEn=(k,o)=>cv(k,o,'en'),toRu=(k,o)=>cv(k,o,'ru');
function normSync(r){
  if(!r||typeof r!=='object')return null;
  const g=(a,kind)=>(Array.isArray(a)?a:[]).filter(x=>x&&typeof x==='object').map(x=>{
    const out={...x};for(const [en,ru] of Object.entries(FM[kind]||{}))if(en!==ru&&Object.prototype.hasOwnProperty.call(x,en))out[ru]=x[en];
    for(const [en,ru] of Object.entries(FM[kind]||{}))if(en!==ru)delete out[en];
    out.id=out.id||uid();
    return out;
  });
  const d=g(r.dishes||r.d, 'dishes').filter(x=>x.n||x.d), f=g(r.fridge||r.f,'fridge').filter(x=>x.n||x.d), sh=g(r.shop||r.s,'shop').filter(x=>x.n||x.d), o=g(r.orders||r.o,'orders');
  const foodCatalog=Array.isArray(r.foodCatalog)?r.foodCatalog.filter(x=>typeof x==='string'&&x.trim()).map(cap):[];
  if(!d.length&&!f.length&&!sh.length&&!o.length&&!foodCatalog.length&&!r.cats&&!r.plan&&!r.p)return null;
  const pl=r.plan||r.p||{};
  return {dishes:d,fridge:f,shop:sh,orders:o,foodCatalog,cats:Array.isArray(r.cats)?r.cats.filter(x=>typeof x==='string'&&x):null,catIc:r.catIc||null,cu:+(r.cu||0),plan:pl,rad:r.rad,tmode:r.tmode,hue:r.hue,hueBy:r.hueBy&&typeof r.hueBy==='object'?r.hueBy:null,accSatBy:r.accSatBy&&typeof r.accSatBy==='object'?r.accSatBy:null,photos:r._photos||null};
}
/* глубокое равенство JSON-значений (для выбора свежей записи) */
const jeq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let saveT=0,syncT=0,sysT=0,foodCatalogReady=false;
function save(now_){
  if(foodCatalogReady)rememberFoodNames();
  if(saveT){clearTimeout(saveT);saveT=0}
  const doIt=()=>{persistProfileNames();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){T('Не хватает места — уменьшите фото или экспортируйте данные')}if(!now_&&S.auto&&syncConfigured()){clearTimeout(syncT);syncT=setTimeout(()=>sync(),2500)}if(!now_&&S.sbPilot&&typeof SB!=='undefined')SB.scheduleWrite();clearTimeout(sysT);sysT=setTimeout(schedSys,3000)};
  saveT=setTimeout(doIt,now_?0:180);
}
function saveNow(){const profileSaved=persistProfileNames();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){T(profileSaved?'Хранилище приложения заполнено; имя профиля сохранено отдельно':'Не удалось сохранить данные: хранилище заполнено')}}
window.addEventListener('pagehide',()=>{if(saveT){clearTimeout(saveT);saveT=0}persistProfileNames();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}});

let tab=(()=>{try{return Math.max(0,Math.min(4,+sessionStorage.getItem('edulka-tab')||0))}catch{return 0}})(),flt='Все',q='',sortBy='def',sortDir=1,cur=null,sv=2,fl='fr',IM={u:'',z:1,x:0,y:0,f:'cover',bg:''},PD={},CK={ids:[],i:0,s:0,end:0},TI,tmrT;
const adm=()=>S.role=='admin',dish=id=>S.dishes.find(d=>d.id==id),DL=()=>S.dishes.filter(x=>!x.d),FR=()=>S.fridge.filter(x=>!x.d),SH=()=>S.shop.filter(x=>!x.d),OR=()=>S.orders.filter(x=>!x.d);
const defaultTimeByPortions=category=>/(котлет|фрикадел|тефтел)/i.test(String(category||''));
const recipeMinutes=(d,portions=1)=>{const t=Math.max(0,+d?.t||0);if(!d||!(d.timeByPortions??defaultTimeByPortions(d.c)))return t;const base=Math.max(1,+d.b||1),count=Math.max(1,+portions||1),extra=Math.max(0,count/base-1),factor=[1,1.5,2].includes(+d.timeMultiplier)?+d.timeMultiplier:1;return Math.ceil(t*(1+extra*factor))},recipePortions=(d,recipes=1)=>Math.max(1,+d?.b||1)*(+recipes||0);
const syncConfigured=()=>IS_NATIVE?!!S.yt:!!S.gcid;

/* ---------- парсеры (исправлены диапазоны «1–2 шт», ключи продуктов без коллизий) ---------- */
const DS=/\s*[–—-]\s*(?=\d)|(?<=\d)\s*[–—-]\s*/g;
/* «яйца 1–2 шт» -> яйца, 2, шт (берём верхнюю границу диапазона) */
const splitIng=s=>String(s||'').split(/\n|;|,(?!\d)/).map(x=>x.replace(DS,' ').replace(/\s+/g,' ').trim()).filter(Boolean);
const normIng=s=>splitIng(s).join(', ');
const P=d=>splitIng(d.ing).map(s=>{
  const dash=s.match(/^(.+?)\s+[–—-]\s+(.+)$/);
  if(dash){
    const amount=dash[2].match(/^(\d+(?:[.,]\d+)?(?:\s*[–—-]\s*\d+(?:[.,]\d+)?)?)\s*(.*)$/);
    if(!amount)return{n:foodCanonicalName(cap(dash[1])),q:0,u:'',quantity:dash[2].trim()};
    const rng=amount[1].split(/[–—-]/),q=+rng[rng.length-1].replace(',','.');
    return{n:foodCanonicalName(cap(dash[1])),q,u:amount[2]||'',quantity:dash[2].trim()};
  }
  const m=s.match(/^(.+?)\s+(\d+(?:[.,]\d+)?(?:\s*[–—-]\s*\d+(?:[.,]\d+)?)?)\s*(.*)$/);
  if(!m)return{n:foodCanonicalName(cap(s)),q:0,u:''};
  const rng=m[2].split(/[–—-]/),q=+rng[rng.length-1].replace(',','.');
  return{n:foodCanonicalName(cap(m[1])),q,u:m[3]};
});
const ingT=(L,k=1)=>L.length?`<table class=tb><tr><th>Продукт</th><th>Количество</th></tr>${L.map(i=>`<tr><td>${esc(i.n)}</td><td>${i.q?fm(i.q*k)+' '+esc(i.u):esc(i.quantity||'по вкусу')}</td></tr>`).join('')}</table>`:'<div class=hint>Добавьте продукты — таблица появится здесь</div>';
/* Короткий словарь частых синонимов: алиасы компактны, пользовательские названия хранятся отдельно. */
const key=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
const FOOD_ALIAS_GROUPS=[
  ['Гречневая крупа',['гречка','гречки','гречке','гречку','гречкой','греча','гречи','грече','гречу','гречей','гречневой крупы','гречневой крупе','гречневую крупу','гречневой крупой','крупа гречневая','крупы гречневой','крупе гречневой','крупу гречневую','крупой гречневой']],
  ['Картофель',['картошка','картошки','картошке','картошку','картошкой','картошек','картофеля','картофелю','картофелем','картофеле']],
  ['Растительное масло',['масло растительное','растительного масла','растительному маслу','растительным маслом','растительном масле']],
  ['Подсолнечное масло',['масло подсолнечное','подсолнечного масла','подсолнечному маслу','подсолнечным маслом','подсолнечном масле','масла подсолнечного','маслу подсолнечному','маслом подсолнечным','масле подсолнечном']]
];
const FOOD_ALIAS_BY_KEY=new Map(),FOOD_ALIASES_BY_KEY=new Map();
FOOD_ALIAS_GROUPS.forEach(([canonical,aliases])=>{const ck=key(canonical),all=[canonical,...aliases];FOOD_ALIASES_BY_KEY.set(ck,all);all.forEach(name=>FOOD_ALIAS_BY_KEY.set(key(name),canonical))});
const foodCanonicalName=s=>FOOD_ALIAS_BY_KEY.get(key(s))||cap(s),foodKey=s=>key(foodCanonicalName(s));
const FOOD_COMPATIBLE_STOCK=new Map([[foodKey('Растительное масло'),new Set([foodKey('Подсолнечное масло')])]]);
const foodCanSatisfy=(available,requested)=>{const a=foodKey(available),r=foodKey(requested);return a===r||FOOD_COMPATIBLE_STOCK.get(r)?.has(a)||false};
const foodSuggestMatches=(name,qk)=>foodKey(name).startsWith(qk)||(FOOD_ALIASES_BY_KEY.get(foodKey(name))||[]).some(alias=>key(alias).startsWith(qk));
const rememberFoodNames=()=>{
  let changed=false;const catalog=[],seen=new Set(),add=name=>{const canonical=foodCanonicalName(name),k=foodKey(canonical);if(!canonical||!k||seen.has(k))return;seen.add(k);catalog.push(canonical)};
  (Array.isArray(S.foodCatalog)?S.foodCatalog:[]).forEach(n=>{const v=foodCanonicalName(n);if(v!==n)changed=true;add(v)});
  (S.fridge||[]).forEach(f=>{if(!f?.n)return;const v=foodCanonicalName(f.n);if(v!==f.n){f.n=v;changed=true}add(v)});
  (S.shop||[]).forEach(x=>{if(!x?.n)return;const v=foodCanonicalName(x.n);if(v!==x.n){x.n=v;changed=true}add(v)});
  (S.dishes||[]).forEach(d=>{if(!d?.ing)return;const v=canonicalIngredients(d.ing);if(v!==d.ing){d.ing=v;changed=true}P(d).forEach(i=>add(i.n))});
  if(catalog.length!==(S.foodCatalog||[]).length||catalog.some((n,i)=>n!==S.foodCatalog?.[i]))changed=true;
  S.foodCatalog=catalog;return changed;
};
foodCatalogReady=true;
const foodNames=()=>[...(S.foodCatalog||[])];
const foodName=s=>foodCanonicalName(s);
const canonicalIngredients=s=>splitIng(s).map(line=>{const m=line.match(/^(.+?)(?=\s+\d|$)/),n=m?.[1]?.trim();return n?foodName(n)+line.slice(n.length):line}).join(', ');
if(rememberFoodNames())save();
const pl=(n,a,b,c)=>{const m=Math.abs(n)%100,k=m%10;return m>10&&m<20?c:k==1?a:k>1&&k<5?b:c};
const CPS={Котлеты:'2 шт',Гарниры:'150 г',Супы:'300 мл',Блюда:'1 порция',Допинг:'30 г',Напитки:'250 мл'},psOf=d=>d.ps||CPS[d.c]||'1 порция',mOf=d=>{if(d.ifig==='m0')return'round';const k=['m0','m1','m2','m3','m4'].indexOf(d.ifig);return k>=0?k:Math.max(0,S.cats.indexOf(d.c))%4};
const tags=d=>String(d.tg||'').split(',').filter(x=>x.trim()).map(t=>`<span>#${esc(t.trim())}</span>`).join('');
/* Сдвиг и масштаб применяются в редакторе и рецепте; карточка меню показывает фото целиком в своём контейнере. */
const imgSt=o=>{const z=Math.max(.5,Math.min(4,+(o?.z??o?.iz)||1)),x=Math.max(-50,Math.min(50,+(o?.x??o?.ix)||0)),y=Math.max(-50,Math.min(50,+(o?.y??o?.iy)||0));return`object-fit:contain;object-position:center;transform:translate(${x}%,${y}%) scale(${z})`},
imgOf=o=>({u:o.img||'',z:Math.max(.5,Math.min(4,+o.iz||1)),x:Math.max(-50,Math.min(50,+o.ix||0)),y:Math.max(-50,Math.min(50,+o.iy||0)),f:'contain',bg:o.ibg==='transparent'?'#FFFFFF':o.ibg||'#FFFFFF',fig:o.ifig||'m2',ic:o.ic||''}),
imO=()=>({img:IM.u,iz:+IM.z||1,ix:+IM.x||0,iy:+IM.y||0,ifit:IM.f||'cover',ibg:IM.bg,ifig:IM.fig||'',ic:IM.ic||''});
/* картинка: фото из IDB подставляется асинхронно; иконка — Tabler SVG или ссылка на свою картинку */
const pic=(o,k,c='',m=0,attrs='')=>{
  const ref=o.img||'',cardPhoto=/\bdata-icon\b/.test(attrs),big=/\bbig\b/.test(c),photoStyle=big?'object-fit:contain;object-position:center;transform:none':imgSt(o),photoAlt=cardPhoto?esc(o.n||'Фото блюда'):'';const cached=isRef(ref)?IMGC[ref.slice(5)]:'';
  const imgTag=ref?(isRef(ref)?(cached?`<img class="${cardPhoto?'dish-card-photo':''}" src="${esc(cached)}" alt="${photoAlt}" style="${photoStyle}" onload="this.parentNode.classList.add('hasimg');this.parentNode.classList.remove('img-pending')" onerror="this.remove();this.parentNode.classList.remove('img-pending')">`:`<img class="${cardPhoto?'dish-card-photo':''}" data-ref="${ref.slice(5)}" alt="${photoAlt}" style="${photoStyle}" onload="this.parentNode.classList.add('hasimg');this.parentNode.classList.remove('img-pending')" onerror="this.remove();this.parentNode.classList.remove('img-pending')">`):`<img class="${cardPhoto?'dish-card-photo':''}" src="${esc(ref)}" alt="${photoAlt}" style="${photoStyle}" onload="this.parentNode.classList.add('hasimg');this.parentNode.classList.remove('img-pending')" onerror="this.remove();this.parentNode.classList.remove('img-pending')">`):'';
  return`<div class="pic m${m} ${c}${ref?' img-pending':''}"${attrs?' '+attrs:''}${o.ibg?` style="--ibg:${esc(o.ibg)}"`:''}>${fs(richIcon(k))}${imgTag}</div>`};
/* если у иконки задан цвет-ссылка, но нужно поддержать кастомные эмодзи/ссылки: richIcon отдаёт ключ/url как есть */
const richIcon=k=>k||'bowl-spoon';
function hydrateIcons(){/* иконки рисуются сразу — ленивая подстановка больше не нужна */}

/* подстановка картинок из IDB для всех data-ref в контейнере */
async function hydrateImgs(root=document){
  const imgs=[...root.querySelectorAll('img[data-ref]')];
  for(const im of imgs){
    const k=im.dataset.ref,v=await resolveImg('@idb:'+k);
    if(v)im.src=v;
    else{const p=im.parentNode;im.remove();p&&p.classList.remove('img-pending')}
  }
}

/* ---------- палитры: официальные роли Material 3 (material-web tokens) ----------
   Схема строится из тонов палитры, как в Material Theme Builder:
   primary 40/80, контейнеры 90/30, нейтральные поверхности 98/94/92/90 и 6/12/17/22. */
function m3hsl(h,sl,shift=0){return`hsl(${(h+shift+360)%360} ${sl[0]}% ${sl[1]}%)`}
function PAL(h,mode){
  const t=(h+38)%360;
  if(mode==='cream'){const a=h===262?32:h;return{p:`hsl(${a},52%,34%)`,op:'#fff',pc:`hsl(${a},54%,87%)`,opc:`hsl(${a},52%,15%)`,t:`hsl(${(a+24)%360},42%,38%)`,tc:`hsl(${(a+24)%360},48%,88%)`,otc:`hsl(${(a+24)%360},50%,15%)`,s:'#FBF8F1',sc:'#F3EDE1',sch:'#E8DFCF',os:'#28241D',osv:'#62594C',ol:'#B4A995',sec:'#E8DDCA',pink:'#F6DDE0',opink:'#48242A',er:'#A63832',wr:'#8A5A14'}}
  if(mode==='indigo'||mode==='violet'){
    const ind=mode==='indigo';
    /* indigo: синий + приглушённый сине-серый вторичный + розово-коралловый третичный; violet: фиалка + пурпур + золото */
    const a=ind?(h===262?228:h):(h===262?276:h),b=(a+(ind?-22:38)+360)%360,c=(a+(ind?122:150))%360;
    const H=(x,s,l)=>`hsl(${(x+360)%360} ${s}% ${l}%)`,surfaceH=ind?222:282;
    const p=H(a,ind?88:72,ind?78:80),op=H(a,58,20),pc=H(a,ind?56:48,ind?30:32),opc=H(a,72,90);
    const tt=H(b,ind?30:48,80),tc=H(b,ind?24:38,ind?30:34),otc=H(b,68,90);
    const srf=H(surfaceH,ind?30:44,ind?7:10),sc=H(surfaceH,ind?32:46,ind?12:16),sch=H(surfaceH,ind?34:48,ind?20:25),sec=H(a,ind?30:40,ind?24:28);
    return{p,op,pc,opc,t:tt,tc,otc,s:srf,sc,sch,os:H(surfaceH,12,90),osv:H(surfaceH,16,80),ol:H(surfaceH,18,62),sec,pink:H(c,34,26),opink:H(c,65,90),er:'#F2B8B5',wr:'#F1C879',
      primary:p,onPrimary:op,primaryContainer:pc,onPrimaryContainer:opc,secondary:tt,onSecondary:H(b,55,20),secondaryContainer:tc,onSecondaryContainer:otc,tertiary:H(c,55,80),tertiaryContainer:H(c,35,30),onTertiaryContainer:H(c,65,90),surface:srf,surfaceContainerLow:sc,surfaceContainer:H(surfaceH,20,12),surfaceContainerHigh:sch,surfaceContainerHighest:H(surfaceH,22,22),onSurface:H(surfaceH,12,90),onSurfaceVariant:H(surfaceH,16,80),outline:H(surfaceH,18,62),outlineVariant:H(surfaceH,18,30),error:'#F2B8B5',errorContainer:'#8C1D18',onErrorContainer:'#F9DEDC',inverseSurface:H(surfaceH,12,90),onInverseSurface:H(surfaceH,14,20),inversePrimary:H(a,62,40)}
  }
  /* светлая: для исходной фиалковой схемы сохраняем фиолетовый primary и розовый герой. */
  const a=h,b=(a+30)%360,c=h===262?327:(a+175)%360;
  return{p:`hsl(${a} 54% 31%)`,op:'#fff',pc:`hsl(${a} 62% 88%)`,opc:`hsl(${a} 70% 10%)`,t:`hsl(${b} 30% 36%)`,tc:`hsl(${b} 40% 88%)`,otc:`hsl(${b} 50% 12%)`,s:`hsl(${a} 30% 98%)`,sc:`hsl(${a} 24% 94%)`,sch:`hsl(${a} 20% 90%)`,os:`hsl(${a} 16% 10%)`,osv:`hsl(${a} 10% 30%)`,ol:`hsl(${a} 8% 56%)`,sec:`hsl(${a} 38% 85%)`,pink:`hsl(${c} 78% 91%)`,opink:`hsl(${c} 62% 18%)`,er:'#ba1a1a',wr:'#b36a00'};
}
const sysDark=()=>{try{return matchMedia('(prefers-color-scheme: dark)').matches}catch(e){return false}};
function effMode(){return S.tmode==='auto'?(sysDark()?'indigo':'yapkg'):S.tmode}
const THEME_ACC={
  yapkg:[[262,'Фиалковый'],[225,'Синий'],[150,'Зелёный'],[24,'Терракотовый'],[340,'Малиновый'],[45,'Золотой']],
  cream:[[32,'Карамель'],[14,'Терракота'],[52,'Мёд'],[92,'Оливка'],[350,'Ягодный'],[196,'Дымчатый синий']],
  indigo:[[228,'Индиго'],[205,'Лазурь'],[176,'Бирюза'],[262,'Аметист'],[324,'Фуксия'],[18,'Коралл']],
  violet:[[276,'Фиалка'],[300,'Орхидея'],[332,'Малина'],[252,'Лаванда'],[196,'Циан'],[44,'Янтарь']]
};
const accHue=m=>m==='yapkg'||!THEME_ACC[m]?S.hue:((S.hueBy&&S.hueBy[m]!=null)?S.hueBy[m]:THEME_ACC[m][0][0]);
const setAccHue=h=>{const m=effMode();if(m==='yapkg'||!THEME_ACC[m])S.hue=h;else(S.hueBy=S.hueBy||{})[m]=h};
/* Store the original 0–100 setting for backwards compatibility; slider 0 is the theme's native color. */
const accSaturation=m=>Math.max(-100,Math.min(100,(Number.isFinite(+S.accSatBy?.[m])?+S.accSatBy[m]:100)-100));
function withAccentSaturation(palette,saturation){
  const offset=Math.max(-100,Math.min(100,saturation));
  if(offset===0)return palette;
  const out={...palette};
  for(const key of ['p','pc','primary','primaryContainer']){
    const match=String(out[key]||'').match(/^hsl\(\s*([+-]?[\d.]+)(?:deg)?(?:\s*,\s*|\s+)([\d.]+)%\s*,?\s*([\d.]+)%\s*\)$/i);
    if(match){const base=+match[2],sat=offset<0?base*(1+offset/100):base+(100-base)*offset/100;out[key]=`hsl(${match[1]} ${sat.toFixed(1)}% ${match[3]}%)`}
  }
  return out;
}
function theme(){
  const mm=effMode(),v=withAccentSaturation(PAL(accHue(mm),mm),accSaturation(mm)),r=document.documentElement.style;
  for(const k in v)r.setProperty('--'+k,v[k]);
  const blueTheme=mm==='indigo'||(mm==='yapkg'&&accHue(mm)===225);
  const lightBlueTheme=mm==='yapkg'&&accHue(mm)===225;
  r.setProperty('--guide-primary',blueTheme?'#0060c1':v.p);
  r.setProperty('--guide-on-primary',blueTheme?'#fff':v.op);
  r.setProperty('--guide-back-bg',lightBlueTheme?'#e7eff8':`color-mix(in srgb,${v.sc} 88%,${v.p} 12%)`);
  r.setProperty('--guide-back-fg',lightBlueTheme?'#19324b':v.os);
  r.setProperty('--guide-solo-hero-start',lightBlueTheme?'#c8e0ff':`color-mix(in srgb,${v.p} 19%,${v.s})`);
  r.setProperty('--guide-solo-hero-mid',lightBlueTheme?'#dcecff':`color-mix(in srgb,${v.p} 11%,${v.sc})`);
  r.setProperty('--guide-solo-hero-end',lightBlueTheme?'#eef6ff':`color-mix(in srgb,${v.p} 5%,${v.s})`);
  r.setProperty('--guide-solo-glow-a',lightBlueTheme?'rgba(127,182,255,.6)':`color-mix(in srgb,${v.p} 26%,transparent)`);
  r.setProperty('--guide-solo-glow-b',lightBlueTheme?'rgba(185,215,255,.8)':`color-mix(in srgb,${v.p} 32%,transparent)`);
  r.setProperty('--guide-solo-panel',lightBlueTheme?'#edf4fc':`color-mix(in srgb,${v.p} 7%,${v.sc})`);
  r.setProperty('--guide-solo-tile',lightBlueTheme?'#cfe5fe':`color-mix(in srgb,${v.p} 15%,${v.sc})`);
  r.setProperty('--guide-storage-tint',lightBlueTheme?'#cfe5fe':`color-mix(in srgb,${v.p} 15%,${v.sc})`);
  r.setProperty('--guide-storage-panel',lightBlueTheme?'#edf4fc':`color-mix(in srgb,${v.p} 7%,${v.sc})`);
  r.setProperty('--guide-check-surface',lightBlueTheme?'#edf4fc':`color-mix(in srgb,${v.p} 8%,${v.sc})`);
  r.setProperty('--guide-check-surface-done',lightBlueTheme?'#dcecff':`color-mix(in srgb,${v.p} 18%,${v.sc})`);
  r.setProperty('--guide-sql-panel',lightBlueTheme?'#edf4fc':`color-mix(in srgb,${v.p} 7%,${v.sc})`);
  r.setProperty('--guide-sql-head',lightBlueTheme?'#dcecff':`color-mix(in srgb,${v.p} 15%,${v.sc})`);
  r.setProperty('--guide-sql-tint',lightBlueTheme?'#cfe5fe':`color-mix(in srgb,${v.p} 18%,${v.sc})`);
  r.setProperty('--guide-sql-button',lightBlueTheme?'#fff':`color-mix(in srgb,${v.s} 93%,${v.p} 7%)`);
  r.setProperty('--guide-sql-keyword',lightBlueTheme?'#0060c1':v.p);
  r.setProperty('--guide-sql-type',lightBlueTheme?'#8552d6':`color-mix(in srgb,${v.p} 76%,#b34fd3)`);
  r.setProperty('--guide-sql-string',lightBlueTheme?'#16824a':`color-mix(in srgb,${v.p} 42%,#16824a)`);
  const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',v.s);
  const dark=effMode()==='indigo'||effMode()==='violet',status=capPlugin('StatusBar');
  if(status){try{const c=document.createElement('canvas').getContext('2d');c.fillStyle=v.s;const color=c.fillStyle;status.setOverlaysWebView({overlay:false});status.setBackgroundColor({color});status.setStyle({style:dark?'DARK':'LIGHT'})}catch(e){}}
  document.documentElement.style.colorScheme=dark?'dark':'light';
  document.documentElement.style.setProperty('--r',(Math.max(6,Math.min(40,+S.rad||26)))+'px');
}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.tmode==='auto')themeSwap(()=>theme())})}catch(e){}

/* ---------- Простые тосты: появляются снизу и исчезают без изменения размера ---------- */
function dismissToast(t){
  clearTimeout(T.close);
  t.classList.remove('on');
  T.close=setTimeout(()=>{if(t.hidePopover){try{if(t.matches(':popover-open'))t.hidePopover()}catch(e){}}},350);
}
const T=(m,lab,act)=>{
  const t=$('#toast');if(!t)return;
  clearTimeout(T.i);clearTimeout(T.close);
  const bad=/^(Ошибка|Не |Неверн|Укажите|Введите|В категории|Системные|Код не)/.test(m),i=bad?'warn':/корзин/i.test(m)?'cart':/заказ/i.test(m)?'mail':/уведомл|таймер/i.test(m)?'bell':/синхрон|объединен/i.test(m)?'sync':/скопир/i.test(m)?'copy':/продукт|холодильник|добавлено:/i.test(m)?'fridge':'check';
  const waiting=/(?:…|\.\.\.)\s*$/.test(String(m)),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  t.classList.remove('on');
  t.innerHTML=`<span class="ti">${ic(i,20)}</span><span class="tt ${waiting?'is-loading':''}" ${waiting?'aria-busy="true"':''}>${waiting?m3LoadingIndicator('sm'):''}${esc(m)}</span>`+(lab?`<button class="ta" data-a="${act}">${lab}</button>`:'');
  t.classList.toggle('bad',bad);t.classList.toggle('act',!!lab);
  if(t.showPopover){try{if(!t.matches(':popover-open'))t.showPopover()}catch(e){}}
  if(reduced)t.classList.add('on');else{void t.offsetWidth;requestAnimationFrame(()=>t.classList.add('on'))}
  T.i=setTimeout(()=>dismissToast(t),lab?5000:2600);
};
/* ---------- уведомления (единый канал «Едулька») ---------- */
function notes(){
  const L=[],add=o=>L.push(o);
  FR().forEach(i=>{const d=dl(i.x),w=i.loc=='fz'?'морозилка':'холодильник';
    if(d<0)add({k:'x'+i.id,ic:'warn',t:`${i.n}: срок истёк`,s:`${-d} дн. назад · ${w}`,tab:2,hot:1});
    else if(d<=2)add({k:'e'+i.id,ic:'clock',t:`${i.n}: ${d==0?'сегодня последний день':d==1?'истекает завтра':'истекает через 2 дня'}`,s:w,tab:2,hot:1});
    if(isLowStock(i))add({k:'l'+i.id+i.q,ic:'cart',t:`${i.n}: пора докупить`,s:`осталось ${fm(i.q)} ${i.u}`,tab:2,hot:1});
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
function need(c=S.cart){const m={};for(const id in c){const d=dish(id);if(!d)continue;P(d).forEach(i=>{if(!i.q)return;const k=foodKey(i.n)+'|'+i.u;(m[k]=m[k]||{n:foodCanonicalName(i.n),u:i.u,q:0}).q+=i.q*c[id]})}return Object.values(m)}
const have=(n,u)=>FR().filter(f=>foodCanSatisfy(f.n,n)&&f.u==u&&dl(f.x)>=0).reduce((a,f)=>a+f.q,0);
function minStock(f){
  const saved=+f.mn||0;if(saved>0)return saved;
  const usages=[];
  for(const d of DL())for(const p of P(d))if(p.q>0&&p.u===f.u&&foodCanSatisfy(f.n,p.n))usages.push(+p.q);
  if(usages.length){usages.sort((a,b)=>a-b);const m=Math.floor(usages.length/2);return usages.length%2?usages[m]:(usages[m-1]+usages[m])/2}
  const full=Math.max(+f.mx||0,+f.q||0);if(!full)return 0;
  if(f.u==='шт')return full>=2?1:full*.2;
  return Math.min(full*.8,Math.max(50,full*.2));
}
const isLowStock=f=>dl(f.x)>=0&&+f.q<=minStock(f);
const cnt=()=>Object.values(S.cart).reduce((a,b)=>a+b,0),cids=()=>Object.keys(S.cart).filter(id=>dish(id)&&!dish(id).d),portionCnt=()=>cids().reduce((sum,id)=>sum+(+S.cart[id]||0)*Math.max(1,+dish(id)?.b||1),0);
const addShop=n=>{const cn=foodName(cap(n));if(cn&&!SH().some(x=>foodCanSatisfy(x.n,cn)))S.shop.push({id:uid(),n:cn,ts:now()})};
const empty=(i,t)=>`<div class="empty"><div>${ic(i,38)}</div>${t}</div>`;
const rb=(t,a='')=>{const isAttr=/^[a-z-]+=/i.test(a||'');return`<b class="rb${isAttr?'':' '+a}"${isAttr?' '+a:''}><span>${t}</span></b>`};
const NF_REEL=[...'0123456789'].map(d=>`<i>${d}</i>`).join('');
const nfHTML=(t,z)=>[...String(t)].map((c,i)=>/\d/.test(c)?`<span class="nf-d" aria-hidden="true" style="--i:${i}"><span class="nf-r" style="--d:${z?0:c}">${NF_REEL}</span></span>`:`<span class="nf-s" aria-hidden="true">${c}</span>`).join('');
const nb=t=>`<b class="nf" data-nf="${t}" role="text" aria-label="${t}">${nfHTML(t)}</b>`;
function nfApply(el,s){const ds=[...String(s)].filter(c=>/\d/.test(c));el.querySelectorAll('.nf-r').forEach((r,i)=>r.style.setProperty('--d',ds[i]))}
function nfSet(el,t){
  const s=String(t),old=String(el.dataset.nf);if(old===s)return;
  el.dataset.nf=s;el.setAttribute('aria-label',s);
  if(old.replace(/\d/g,'0')===s.replace(/\d/g,'0')){nfApply(el,s);return}
  el.innerHTML=nfHTML(s,1);
  requestAnimationFrame(()=>requestAnimationFrame(()=>nfApply(el,s)));
}

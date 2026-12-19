// ==UserScript==
// @name         КУХНЯ.РФ → Едулька
// @namespace    https://m1rden.github.io/Edulka/
// @version      1.3.0
// @description  Очередь рецептов КУХНЯ.РФ в Едульку с проверяемым предпросмотром
// @match        https://xn--j1agri5c.xn--p1ai/*
// @match        https://*.xn--j1agri5c.xn--p1ai/*
// @match        https://m1rden.github.io/Edulka/*
// @match        https://m1rden.github.io/Edulka
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @run-at       document-idle
// ==/UserScript==
(()=>{
  'use strict';
  const STORE='edulka_recipe_import_queue_v1', SEEN='edulka_recipe_import_seen_v1', TYPE='EDULKA_RECIPE_IMPORT_V1', ACK='EDULKA_RECIPE_IMPORT_ACK';
  const APP_HOST='m1rden.github.io', APP_PATH='/Edulka';
  const isApp=location.hostname===APP_HOST&&location.pathname.toLowerCase().startsWith(APP_PATH.toLowerCase());
  const APP_CHANNEL=/\/beta(?:\/|$)/i.test(location.pathname)?'beta':'stable';
  const isKitchen=!isApp;
  const safeUrl=v=>{try{const u=new URL(v,location.href);if(!/^https?:$/.test(u.protocol))return '';u.hash='';return u.href}catch(_){return ''}};
  const cleanText=v=>String(v??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const cleanRecipeName=v=>cleanText(v).replace(/\s*[—–-]\s*классический рецепт в домашних условиях с фото\s*$/i,'').trim();
  const mins=v=>{if(typeof v==='number'&&Number.isFinite(v))return v;const s=String(v||'');const iso=s.match(/^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i);if(iso)return Math.round((+(iso[1]||0)*1440)+ (+(iso[2]||0)*60)+ +(iso[3]||0)+ +(iso[4]||0)/60);const n=s.match(/\d+(?:[.,]\d+)?/);return n?Number(n[0].replace(',','.')):null};
  const list=v=>Array.isArray(v)?v:(v==null?[]:[v]);
  const schemaTypes=x=>list(x?.['@type']).some(t=>String(t).toLowerCase().split(/[\/#]/).pop()==='recipe');
  function parseIngredient(raw){
    if(raw&&typeof raw==='object')return {name:cleanText(raw.name||raw.text||''),amount:cleanText(raw.amount||raw.quantity||''),unit:cleanText(raw.unit||''),image:safeUrl(typeof raw.image==='string'?raw.image:raw.image?.url||'')};
    const s=cleanText(raw);const m=s.match(/^([\d½¼¾⅓⅔.,/–-]+)\s*([\p{L}]+)?\s+(.+)$/u);
    return {name:m?m[3]:s,amount:m?m[1]:'',unit:m?(m[2]||''):'',image:''};
  }
  function parseSteps(value){
    const flat=[];const visit=x=>{if(typeof x==='string'){const t=cleanText(x);if(t)flat.push({text:t,durationMinutes:null,ingredientRefs:[]});return}if(Array.isArray(x)){x.forEach(visit);return}if(x&&typeof x==='object'){if(x['@type']==='HowToSection'){list(x.itemListElement).forEach(visit);return}const t=cleanText(x.text||x.name||'');if(t)flat.push({text:t,durationMinutes:mins(x.timeRequired),ingredientRefs:[]});else if(x.itemListElement)visit(x.itemListElement)}};visit(value);return flat;
  }
  function candidate(root){
    if(!root||!schemaTypes(root))return null;
    const img=typeof root.image==='string'?root.image:(list(root.image)[0]?.url||list(root.image)[0]||'');
    const ingredients=list(root.recipeIngredient||root.ingredients).map(parseIngredient).filter(x=>x.name);
    const steps=parseSteps(root.recipeInstructions||root.instructions);
    const nutrition=root.nutrition||{};
    return {title:cleanRecipeName(root.name||root.headline||''),description:cleanText(root.description||''),image:safeUrl(img),servings:cleanText(list(root.recipeYield)[0]||root.recipeYield||root.yield||'').match(/[\d.,]+/)?.[0]||null,cookMinutes:mins(root.cookTime),calories:mins(String(nutrition.calories||'').replace(/[^\d.,]/g,'')),ingredients,steps};
  }
  function collectRecipes(value,out,depth=0){if(!value||depth>15)return;if(Array.isArray(value)){value.forEach(x=>collectRecipes(x,out,depth+1));return}if(typeof value!=='object')return;const c=candidate(value);if(c?.title)out.push(c);for(const v of Object.values(value))if(v&&typeof v==='object')collectRecipes(v,out,depth+1)}
  function srcsetUrl(value){
    return String(value||'').split(',').map(part=>{const bits=part.trim().split(/\s+/);const weight=parseFloat(bits[1])||0;return{url:bits[0],weight}}).filter(x=>x.url).sort((a,b)=>b.weight-a.weight)[0]?.url||'';
  }
  function imageUrlFromElement(el){
    if(!el)return'';
    const attrs=['data-src','data-lazy-src','data-original','data-original-src','data-image','data-lazy','data-url'];
    const direct=[el.currentSrc,el.getAttribute?.('src'),...attrs.map(a=>el.getAttribute?.(a))];
    for(const raw of direct){if(!String(raw||'').trim())continue;const url=safeUrl(raw);if(url)return url}
    const sets=[el.srcset,el.getAttribute?.('srcset'),el.getAttribute?.('data-srcset'),el.getAttribute?.('data-lazy-srcset'),el.getAttribute?.('data-original-srcset')];
    const parent=el.parentElement?.tagName==='PICTURE'?el.parentElement:null;
    if(parent)for(const source of parent.querySelectorAll('source'))sets.push(source.srcset,source.getAttribute('srcset'),source.getAttribute('data-srcset'));
    for(const set of sets){const candidate=srcsetUrl(set);if(!candidate)continue;const url=safeUrl(candidate);if(url)return url}
    return'';
  }
  const ingredientNoise=/^(?:г|гр|кг|мг|мл|л|шт|ст|ч|чайн|стол|ложк[аиуи]?|пучок|щепотка|по|вкус|вкусу|вкуса|для|свежий|свежая|свежее|молотый|молотая|молотое|тертый|тертая|тертое)$/i;
  function ingredientTokens(value){
    return cleanText(value).toLowerCase().replace(/ё/g,'е').replace(/[\d.,/]+/g,' ').replace(/\b(?:г|гр|кг|мг|мл|л|шт|ст|ч|ложк[аиуи]?)\b/gi,' ').replace(/[^a-zа-я]+/gi,' ').trim().split(/\s+/).filter(w=>w&&!ingredientNoise.test(w)).map(w=>{
      let t=w.replace(/[ьъ]$/,'');
      if(t.length>3)t=t.replace(/(?:иями|ями|ами|ого|его|ому|ему|ыми|ими|ую|юю|ая|яя|ое|ее|ые|ие|ый|ий|ой|ей|ым|им|ом|ем|ам|ям|ах|ях|ов|ев|ью|иям|иях|ами|ями|а|я|ы|и|у|ю|е|о)$/,'');
      return t;
    }).filter(Boolean);
  }
  const ingredientKey=value=>ingredientTokens(value).sort().join(' ');
  function collectIngredientPhotos(){
    const seen=new Set(),out=[];
    for(const img of document.querySelectorAll('img[alt]')){
      const name=cleanText(img.getAttribute('alt')||'');
      if(!name)continue;
      const image=imageUrlFromElement(img),key=ingredientKey(name);
      if(!image||!key)continue;
      const sig=key+'|'+image;if(seen.has(sig))continue;seen.add(sig);out.push({name,image,key,tokens:ingredientTokens(name)});
    }
    return out;
  }
  function matchIngredientPhoto(item,photos,used){
    const key=ingredientKey(item.name),tokens=ingredientTokens(item.name);
    if(!key||!tokens.length)return'';
    const available=photos.filter(x=>!used.has(x.image));
    const exact=available.filter(x=>x.key===key);
    if(exact.length===1)return exact[0].image;
    if(exact.length>1)return'';
    const own=[...new Set(tokens)],ranked=available.map(photo=>{
      const other=[...new Set(photo.tokens)],shared=own.filter(t=>other.includes(t)).length;
      const coverage=shared/Math.max(own.length,other.length),precision=shared/Math.min(own.length,other.length);
      const exactTokens=own.length===other.length&&shared===own.length;
      return{photo,score:exactTokens?1:coverage,precision,shared};
    }).filter(x=>x.shared>0&&(x.score>=.65&&x.precision>=.8)&&(own.length>1||x.score===1))
      .sort((a,b)=>b.score-a.score||b.precision-a.precision);
    if(!ranked.length)return'';
    const best=ranked[0],next=ranked[1];
    if(next&&best.score-next.score<.12&&best.precision-next.precision<.15)return'';
    return best.photo.image;
  }
  function domFallback(){
    const title=cleanRecipeName(document.querySelector('h1')?.textContent||document.querySelector('meta[property="og:title"]')?.content||document.title);
    const image=safeUrl(document.querySelector('meta[property="og:image"]')?.content||document.querySelector('article img,main img')?.src||'');
    const findSection=(terms,selectors=['li'])=>{
      const h=[...document.querySelectorAll('h1,h2,h3,h4,strong,b')].find(x=>terms.test(cleanText(x.textContent)));if(!h)return[];
      let scope=h.parentElement,depth=0;
      while(scope&&depth++<5){for(const sel of selectors){const raw=[...scope.querySelectorAll(sel)].filter(x=>cleanText(x.textContent));if(raw.length){const found=raw.filter(x=>!raw.some(y=>x!==y&&x.contains(y))||!!x.querySelector('img,picture'));return found.length?found:raw}}scope=scope.parentElement}
      return[];
    };
    const ingredientNodes=findSection(/ингредиент|состав|продукт/i,['[itemprop="recipeIngredient"]','[data-ingredient]','li','[class*="ingredient-item" i]','[class*="ingredient__item" i]','[class*="ingredient" i]']);
    const ingredients=ingredientNodes.map(node=>{
      const clone=node.cloneNode(true);clone.querySelectorAll('script,style').forEach(x=>x.remove());
      const img=node.querySelector('img[alt],picture img');
      const picture=node.querySelector('picture source');
      const bg=node.querySelector('[style*="background-image"]')?.style.backgroundImage||'';const bgUrl=bg.match(/url\(["']?(.*?)["']?\)/i)?.[1]||'';
      const src=img?imageUrlFromElement(img):picture?imageUrlFromElement(picture):safeUrl(bgUrl);
      return parseIngredient({name:cleanText(img?.getAttribute('alt'))||cleanText(clone.textContent),image:src});
    }).filter(x=>x.name);
    const stepNodes=findSection(/приготов|как готов|шаг/i,['ol li','li','[class*="step-item" i]','[class*="instruction" i]']);
    const steps=stepNodes.map(x=>({text:cleanText(x.textContent).replace(/^\d+[.)\s]+/,''),durationMinutes:null,ingredientRefs:[]})).filter(x=>x.text);
    const desc=cleanText(document.querySelector('meta[name="description"]')?.content||'');
    return {title,description:desc,image,servings:null,cookMinutes:null,calories:null,ingredients,steps};
  }
  function extract(){
    const found=[];
    document.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{try{collectRecipes(JSON.parse(s.textContent),found)}catch(_){}});
    if(!found.length){for(const el of document.querySelectorAll('[type="application/json"],[data-state],[data-page]')){try{collectRecipes(JSON.parse(el.textContent||el.dataset.state||el.dataset.page),found)}catch(_){}}}
    const r=found.sort((a,b)=>(b.ingredients.length+b.steps.length)-(a.ingredients.length+a.steps.length))[0]||domFallback();
    {
      const used=new Set(r.ingredients.map(item=>item.image).filter(Boolean));
      const photos=collectIngredientPhotos();
      r.ingredients=r.ingredients.map(item=>{
        if(item.image)return item;
        const image=matchIngredientPhoto(item,photos,used);
        if(!image)return item;
        used.add(image);
        return{...item,image};
      });
    }
    r.title=cleanRecipeName(r.title);r.source='КУХНЯ.РФ';r.url=safeUrl(location.href);
    if(!r.title||!r.ingredients.length||!r.steps.length)return null;
    return r;
  }
  const readQueue=()=>{const q=GM_getValue(STORE,[]);return Array.isArray(q)?q:[]};
  const writeQueue=q=>{if(q.length)GM_setValue(STORE,q);else GM_deleteValue(STORE)};
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
  function sendNext(){if(!isApp)return;const q=readQueue();const item=q.find(x=>!x.delivered&&(x.target==='beta'?'beta':'stable')===APP_CHANNEL);if(!item)return;item.delivered=true;writeQueue(q);window.postMessage({type:TYPE,id:item.id,recipe:item.recipe},location.origin)}
  function acknowledge(e){if(e.source!==window||e.origin!==location.origin||e.data?.type!==ACK||typeof e.data.id!=='string')return;const q=readQueue(),item=q.find(x=>x.id===e.data.id);if(!item)return;writeQueue(q.filter(x=>x.id!==item.id));if(e.data.imported){const seen=GM_getValue(SEEN,{});seen[item.url]=Date.now();GM_setValue(SEEN,seen)}setTimeout(sendNext,250)}
  const escHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const escUrl=v=>escHtml(safeUrl(v));
  function installStyles(){
    if(document.getElementById('edulka-tm-style'))return;
    const style=document.createElement('style');style.id='edulka-tm-style';style.textContent=`
      @keyframes edulkaFabIn{from{transform:scale(0) rotate(-35deg);opacity:0}to{transform:scale(1) rotate(0);opacity:1}}
      @keyframes edulkaFabHover{to{transform:translateY(-2px)}}
      #edulka-tm-tools{position:fixed;right:18px;bottom:18px;z-index:2147483646;display:flex;flex-direction:column;align-items:flex-end;gap:9px;font-family:system-ui,-apple-system,Segoe UI,sans-serif}
      .edulka-tm-btn{min-height:50px;border:0;border-radius:999px;padding:0 18px;background:#ffd8e4;color:#48242a;font:700 14px/1 system-ui;box-shadow:0 6px 20px #d88da766;cursor:pointer;animation:edulkaFabIn .45s cubic-bezier(.16,1,.3,1) both;transition:transform .2s,box-shadow .2s}
      .edulka-tm-btn:hover{transform:translateY(-2px);box-shadow:0 9px 24px #d88da788}
      .edulka-tm-btn.queue{min-height:38px;padding:0 14px;font-size:12px;animation-delay:.08s;background:#fff;color:#48242a;border:1px solid #f0b8ca}
      #edulka-tm-overlay{position:fixed;inset:0;z-index:2147483647;background:#160d15a8;backdrop-filter:blur(5px);display:grid;place-items:center;padding:14px;animation:edulkaFade .18s ease both}
      @keyframes edulkaFade{from{opacity:0}to{opacity:1}}
      .edulka-tm-panel{box-sizing:border-box;width:min(620px,100%);max-height:min(90vh,900px);overflow:auto;background:#fffafc;color:#32232a;border:1px solid #f0d9e1;border-radius:24px;padding:20px;box-shadow:0 24px 80px #0005;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}
      .edulka-tm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}.edulka-tm-head h2{font-size:20px;line-height:1.2;margin:0 0 4px}.edulka-tm-muted{color:#806e76;font-size:13px}.edulka-tm-close{width:36px;height:36px;border:0;border-radius:50%;background:#f8e9ef;color:#5a3c48;font-size:22px;cursor:pointer;flex:none}
      .edulka-tm-hero{display:grid;grid-template-columns:minmax(100px,180px) 1fr;gap:14px;align-items:center;margin:10px 0 14px}.edulka-tm-hero img{display:block;width:100%;height:130px;object-fit:cover;border-radius:15px;background:#f4edf0}.edulka-tm-hero.no-image{grid-template-columns:1fr}.edulka-tm-hero h3{font-size:18px;line-height:1.25;margin:0 0 6px}.edulka-tm-meta{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.edulka-tm-chip{background:#f8e9ef;border-radius:99px;padding:5px 9px;font-size:12px}.edulka-tm-section{border-top:1px solid #efdee4;padding-top:12px;margin-top:12px}.edulka-tm-section h3{font-size:14px;margin:0 0 8px}.edulka-tm-list{padding-left:21px;margin:0}.edulka-tm-list li{padding:3px 0}.edulka-tm-ing{display:flex;align-items:center;gap:8px}.edulka-tm-ing img{width:38px;height:38px;object-fit:cover;border-radius:9px;background:#f3e9ed}.edulka-tm-steps{list-style:none;padding:0;margin:0;display:grid;gap:8px}.edulka-tm-steps li{background:#fff;border:1px solid #f1e2e7;border-radius:13px;padding:10px}.edulka-tm-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:16px;flex-wrap:wrap}.edulka-tm-action{min-height:42px;border:0;border-radius:999px;padding:0 16px;background:#f5e9ee;color:#553a44;font:700 13px system-ui;cursor:pointer}.edulka-tm-action.primary{background:#ffd8e4;color:#48242a}.edulka-tm-target{display:flex;gap:9px;flex-wrap:wrap;margin:10px 0}.edulka-tm-target label{display:flex;align-items:center;gap:7px;border:1px solid #efd8e1;border-radius:12px;padding:9px 12px;cursor:pointer}.edulka-tm-target input{accent-color:#c75f86}.edulka-tm-queue-row{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:11px 0;border-top:1px solid #f0e2e7}.edulka-tm-queue-row b{display:block}.edulka-tm-state{font-size:12px;color:#806e76}.edulka-tm-remove{border:0;border-radius:99px;background:#f8e9ef;color:#744b5b;padding:7px 11px;cursor:pointer;white-space:nowrap}
      @media(max-width:520px){#edulka-tm-tools{right:12px;bottom:12px}.edulka-tm-panel{padding:16px;border-radius:20px}.edulka-tm-hero{grid-template-columns:100px 1fr;gap:11px}.edulka-tm-hero img{height:100px}.edulka-tm-head h2{font-size:18px}}
    `;document.head.appendChild(style);
  }
  function closeOverlay(){document.getElementById('edulka-tm-overlay')?.remove()}
  function renderLauncher(){
    if(!isKitchen)return;
    installStyles();let tools=document.getElementById('edulka-tm-tools');if(!tools){tools=document.createElement('div');tools.id='edulka-tm-tools';document.body.appendChild(tools)}
    const count=readQueue().length;
    tools.innerHTML=`<button class="edulka-tm-btn" id="edulka-import-recipe" type="button">＋ Добавить в Едульку</button><button class="edulka-tm-btn queue" id="edulka-queue-open" type="button">Очередь импорта · ${count}</button>`;
    tools.querySelector('#edulka-import-recipe').addEventListener('click',()=>showPreview(extract()));
    tools.querySelector('#edulka-queue-open').addEventListener('click',showQueue);
  }
  function showPreview(recipe){
    if(!recipe){showMessage('Не удалось найти в этой странице полный рецепт: нужны название, ингредиенты и шаги.');return}
    closeOverlay();installStyles();
    const overlay=document.createElement('div');overlay.id='edulka-tm-overlay';
    const meta=[recipe.cookMinutes!=null?`Время готовки: ${recipe.cookMinutes} мин`:null,recipe.servings?`Порций: ${recipe.servings}`:null,recipe.calories!=null?`${recipe.calories} ккал`:null].filter(Boolean);
    const ingredients=recipe.ingredients.map(x=>`<li><div class="edulka-tm-ing">${x.image?`<img src="${escUrl(x.image)}" alt="">`:''}<span>${escHtml([x.amount,x.unit,x.name].filter(Boolean).join(' '))}</span></div></li>`).join('');
    const steps=recipe.steps.map((x,i)=>`<li><b>Шаг ${i+1}</b>${x.durationMinutes!=null?` <span class="edulka-tm-muted">· ${x.durationMinutes} мин</span>`:''}<div>${escHtml(x.text)}</div></li>`).join('');
    overlay.innerHTML=`<section class="edulka-tm-panel" role="dialog" aria-modal="true" aria-labelledby="edulka-tm-title"><div class="edulka-tm-head"><div><h2 id="edulka-tm-title">Проверьте распознанный рецепт</h2><div class="edulka-tm-muted">Скрипт извлёк данные со страницы. В очередь попадут только эти поля, не HTML-код.</div></div><button class="edulka-tm-close" data-close aria-label="Закрыть">×</button></div><div class="edulka-tm-hero ${recipe.image?'':'no-image'}">${recipe.image?`<img src="${escUrl(recipe.image)}" alt="Фото блюда">`:''}<div><h3>${escHtml(recipe.title)}</h3>${recipe.description?`<div class="edulka-tm-muted">${escHtml(recipe.description)}</div>`:''}<div class="edulka-tm-meta">${meta.map(x=>`<span class="edulka-tm-chip">${escHtml(x)}</span>`).join('')}</div></div></div><section class="edulka-tm-section"><h3>Ингредиенты · ${recipe.ingredients.length}</h3><ul class="edulka-tm-list">${ingredients}</ul></section><section class="edulka-tm-section"><h3>Шаги · ${recipe.steps.length}</h3><ol class="edulka-tm-steps">${steps}</ol></section><section class="edulka-tm-section"><b>Куда отправить рецепт?</b><div class="edulka-tm-target"><label><input type="radio" name="edulka-target" value="stable" checked> Stable</label><label><input type="radio" name="edulka-target" value="beta"> Beta</label></div><b>Как работает очередь?</b><div class="edulka-tm-muted">«В очередь» передаст рецепт в Едульку. Там откроется ещё один предпросмотр; блюдо сохранится только после нажатия «Импортировать рецепт». Несколько рецептов обрабатываются по одному.</div></section><div class="edulka-tm-actions"><button class="edulka-tm-action" data-close>Отмена</button><button class="edulka-tm-action primary" id="edulka-enqueue">Добавить в очередь</button></div></section>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click',e=>{if(e.target===overlay||e.target.closest('[data-close]'))closeOverlay()});
    overlay.querySelector('#edulka-enqueue').addEventListener('click',()=>enqueueRecipe(recipe,[...overlay.querySelectorAll('input[name="edulka-target"]')].find(x=>x.checked)?.value||'stable'));
  }
  function showMessage(text){
    closeOverlay();installStyles();const overlay=document.createElement('div');overlay.id='edulka-tm-overlay';overlay.innerHTML=`<section class="edulka-tm-panel" role="dialog" aria-modal="true"><div class="edulka-tm-head"><h2>Едулька</h2><button class="edulka-tm-close" data-close>×</button></div><p>${escHtml(text)}</p><div class="edulka-tm-actions"><button class="edulka-tm-action primary" data-close>Понятно</button></div></section>`;document.body.appendChild(overlay);overlay.addEventListener('click',e=>{if(e.target===overlay||e.target.closest('[data-close]'))closeOverlay()});
  }
  function enqueueRecipe(recipe,target){
    const queue=readQueue(),seen=GM_getValue(SEEN,{});
    if(seen[recipe.url]||queue.some(x=>x.url===recipe.url)){closeOverlay();showMessage('Этот рецепт уже импортирован или ожидает подтверждения. Откройте «Очередь импорта», чтобы посмотреть его статус.');return}
    const id=hash(recipe.url+'|'+Date.now()),channel=target==='beta'?'beta':'stable';queue.push({id,url:recipe.url,target:channel,createdAt:Date.now(),delivered:false,recipe});writeQueue(queue);renderLauncher();closeOverlay();showMessage(`Рецепт добавлен в очередь для ${channel==='beta'?'Beta':'Stable'}. В Едульке подтверди импорт, чтобы сохранить блюдо.`);window.open(`https://m1rden.github.io/Edulka/${channel==='beta'?'beta/':''}`,'_blank','noopener');
  }
  function showQueue(){
    closeOverlay();installStyles();const queue=readQueue(),overlay=document.createElement('div');overlay.id='edulka-tm-overlay';
    const rows=queue.length?queue.map(x=>`<div class="edulka-tm-queue-row"><div><b>${escHtml(x.recipe?.title||'Рецепт')}</b><div class="edulka-tm-state">${x.delivered?'Передан в Едульку · ждёт подтверждения':'Ожидает передачи'} · ${x.target==='beta'?'Beta':'Stable'}</div></div><button class="edulka-tm-remove" data-remove="${escHtml(x.id)}">Убрать</button></div>`).join(''):`<p class="edulka-tm-muted">Очередь пуста. Откройте рецепт на КУХНЯ.РФ и нажмите «Добавить в Едульку».</p>`;
    overlay.innerHTML=`<section class="edulka-tm-panel" role="dialog" aria-modal="true"><div class="edulka-tm-head"><div><h2>Очередь импорта · ${queue.length}</h2><div class="edulka-tm-muted">Она хранится в Tampermonkey и видна на страницах КУХНЯ.РФ и Едульки.</div></div><button class="edulka-tm-close" data-close>×</button></div><p class="edulka-tm-muted">Рецепты отправляются по одному. Статус «ждёт подтверждения» означает, что предпросмотр уже открыт в Едульке. Нажми там «Импортировать рецепт» — тогда блюдо сохранится и исчезнет из очереди.</p>${rows}<div class="edulka-tm-actions"><button class="edulka-tm-action" data-close>Закрыть</button>${queue.length?'<button class="edulka-tm-action" id="edulka-queue-clear">Очистить очередь</button>':''}</div></section>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click',e=>{
      if(e.target===overlay||e.target.closest('[data-close]')){closeOverlay();return}
      const remove=e.target.closest('[data-remove]');if(remove){const id=remove.dataset.remove;writeQueue(readQueue().filter(x=>x.id!==id));renderLauncher();showQueue();return}
      if(e.target.closest('#edulka-queue-clear')){writeQueue([]);renderLauncher();showQueue()}
    });
  }
  if(isApp){
    window.addEventListener('message',acknowledge);
    GM_addValueChangeListener(STORE,()=>setTimeout(sendNext,80));
    setTimeout(sendNext,900);
  }
  if(isKitchen){
    const install=()=>{if(!document.body||!document.head){setTimeout(install,250);return}renderLauncher()};
    install();
    GM_addValueChangeListener(STORE,()=>{renderLauncher();if(document.getElementById('edulka-tm-overlay')?.querySelector('#edulka-queue-clear'))showQueue()});
  }
})();

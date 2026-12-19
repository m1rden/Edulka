// ==UserScript==
// @name         КУХНЯ.РФ → Едулька
// @namespace    https://m1rden.github.io/Edulka/
// @version      1.0.0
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
  const isKitchen=!isApp;
  const safeUrl=v=>{try{const u=new URL(v,location.href);if(!/^https?:$/.test(u.protocol))return '';u.hash='';return u.href}catch(_){return ''}};
  const cleanText=v=>String(v??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const mins=v=>{if(typeof v==='number'&&Number.isFinite(v))return v;const s=String(v||'');const iso=s.match(/^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i);if(iso)return Math.round((+(iso[1]||0)*1440)+ (+(iso[2]||0)*60)+ +(iso[3]||0)+ +(iso[4]||0)/60);const n=s.match(/\d+(?:[.,]\d+)?/);return n?Number(n[0].replace(',','.')):null};
  const list=v=>Array.isArray(v)?v:(v==null?[]:[v]);
  const schemaTypes=x=>list(x?.['@type']).some(t=>String(t).toLowerCase().split(/[\/#]/).pop()==='recipe');
  function parseIngredient(raw){
    if(raw&&typeof raw==='object')return {name:cleanText(raw.name||raw.text||''),amount:cleanText(raw.amount||raw.quantity||''),unit:cleanText(raw.unit||''),image:safeUrl(typeof raw.image==='string'?raw.image:raw.image?.url||'')};
    const s=cleanText(raw);const m=s.match(/^([\d½¼¾⅓⅔.,/–-]+)\s*([\p{L}]+)?\s+(.+)$/u);
    return {name:m?m[3]:s,amount:m?m[1]:'',unit:m?(m[2]||''):'',image:''};
  }
  function parseSteps(value){
    const flat=[];const visit=x=>{if(typeof x==='string'){const t=cleanText(x);if(t)flat.push({text:t,durationMinutes:null,ingredientRefs:[],image:''});return}if(Array.isArray(x)){x.forEach(visit);return}if(x&&typeof x==='object'){if(x['@type']==='HowToSection'){list(x.itemListElement).forEach(visit);return}const t=cleanText(x.text||x.name||'');if(t)flat.push({text:t,durationMinutes:mins(x.timeRequired),ingredientRefs:[],image:safeUrl(typeof x.image==='string'?x.image:x.image?.url||'')});else if(x.itemListElement)visit(x.itemListElement)}};visit(value);return flat;
  }
  function candidate(root){
    if(!root||!schemaTypes(root))return null;
    const img=typeof root.image==='string'?root.image:(list(root.image)[0]?.url||list(root.image)[0]||'');
    const ingredients=list(root.recipeIngredient||root.ingredients).map(parseIngredient).filter(x=>x.name);
    const steps=parseSteps(root.recipeInstructions||root.instructions);
    const nutrition=root.nutrition||{};
    return {title:cleanText(root.name||root.headline||''),description:cleanText(root.description||''),image:safeUrl(img),servings:cleanText(list(root.recipeYield)[0]||root.recipeYield||root.yield||'').match(/[\d.,]+/)?.[0]||null,prepMinutes:mins(root.prepTime),cookMinutes:mins(root.cookTime),totalMinutes:mins(root.totalTime),calories:mins(String(nutrition.calories||'').replace(/[^\d.,]/g,'')),ingredients,steps,equipment:list(root.tool||root.equipment).map(x=>cleanText(typeof x==='string'?x:x?.name)).filter(Boolean)};
  }
  function collectRecipes(value,out,depth=0){if(!value||depth>15)return;if(Array.isArray(value)){value.forEach(x=>collectRecipes(x,out,depth+1));return}if(typeof value!=='object')return;const c=candidate(value);if(c?.title)out.push(c);for(const v of Object.values(value))if(v&&typeof v==='object')collectRecipes(v,out,depth+1)}
  function domFallback(){
    const title=cleanText(document.querySelector('h1')?.textContent||document.querySelector('meta[property="og:title"]')?.content||document.title);
    const image=safeUrl(document.querySelector('meta[property="og:image"]')?.content||document.querySelector('article img,main img')?.src||'');
    const findSection=terms=>{const h=[...document.querySelectorAll('h1,h2,h3,h4,strong,b')].find(x=>terms.test(cleanText(x.textContent)));if(!h)return[];let n=h.parentElement,depth=0;while(n&&depth++<5){const items=[...n.querySelectorAll('li')].map(x=>cleanText(x.textContent)).filter(Boolean);if(items.length)return items;n=n.parentElement}return[]};
    const ingredients=findSection(/ингредиент|состав|продукт/i).map(parseIngredient);
    const steps=findSection(/приготов|как готов|шаг/i).map((x,i)=>({text:x.replace(/^\d+[.)\s]+/,''),durationMinutes:null,ingredientRefs:[],image:''}));
    const desc=cleanText(document.querySelector('meta[name="description"]')?.content||'');
    return {title,description:desc,image,servings:null,prepMinutes:null,cookMinutes:null,totalMinutes:null,calories:null,ingredients,steps,equipment:[]};
  }
  function extract(){
    const found=[];
    document.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{try{collectRecipes(JSON.parse(s.textContent),found)}catch(_){}});
    if(!found.length){for(const el of document.querySelectorAll('[type="application/json"],[data-state],[data-page]')){try{collectRecipes(JSON.parse(el.textContent||el.dataset.state||el.dataset.page),found)}catch(_){}}}
    const r=found.sort((a,b)=>(b.ingredients.length+b.steps.length)-(a.ingredients.length+a.steps.length))[0]||domFallback();
    r.source='КУХНЯ.РФ';r.url=safeUrl(location.href);
    if(!r.title||!r.ingredients.length||!r.steps.length)return null;
    return r;
  }
  const readQueue=()=>{const q=GM_getValue(STORE,[]);return Array.isArray(q)?q:[]};
  const writeQueue=q=>{if(q.length)GM_setValue(STORE,q);else GM_deleteValue(STORE)};
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
  function sendNext(){if(!isApp)return;const q=readQueue();const item=q.find(x=>!x.delivered);if(!item)return;item.delivered=true;writeQueue(q);window.postMessage({type:TYPE,id:item.id,recipe:item.recipe},location.origin)}
  function acknowledge(e){if(e.source!==window||e.origin!==location.origin||e.data?.type!==ACK||typeof e.data.id!=='string')return;const q=readQueue(),item=q.find(x=>x.id===e.data.id);if(!item)return;writeQueue(q.filter(x=>x.id!==item.id));if(e.data.imported){const seen=GM_getValue(SEEN,{});seen[item.url]=Date.now();GM_setValue(SEEN,seen)}setTimeout(sendNext,250)}
  if(isApp){
    window.addEventListener('message',acknowledge);
    GM_addValueChangeListener(STORE,()=>setTimeout(sendNext,80));
    setTimeout(sendNext,900);
  }
  if(isKitchen){
    const addButton=()=>{
      if(document.getElementById('edulka-import-recipe'))return;
      const recipe=extract();if(!recipe)return;
      const b=document.createElement('button');b.id='edulka-import-recipe';b.type='button';b.textContent='Добавить в Едульку';
      b.style.cssText='position:fixed;z-index:2147483647;right:18px;bottom:18px;border:0;border-radius:999px;padding:13px 18px;background:#ffd8e4;color:#48242a;font:700 15px system-ui;box-shadow:0 6px 24px #0003;cursor:pointer';
      b.addEventListener('click',()=>{
        const queue=readQueue(),seen=GM_getValue(SEEN,{});
        if(seen[recipe.url]||queue.some(x=>x.url===recipe.url)){b.textContent='Уже в очереди';return}
        const id=hash(recipe.url+'|'+Date.now());queue.push({id,url:recipe.url,createdAt:Date.now(),delivered:false,recipe});writeQueue(queue);
        b.textContent='Добавлено в очередь';b.disabled=true;window.open('https://m1rden.github.io/Edulka/','_blank','noopener');
      });document.body.appendChild(b);
    };
    setTimeout(addButton,1200);setTimeout(addButton,3000);
  }
})();

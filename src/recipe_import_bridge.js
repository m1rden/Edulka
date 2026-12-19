/* Fixed, same-window postMessage bridge for the companion userscript. */
(()=>{
  const TYPE='EDULKA_RECIPE_IMPORT_V1';
  const text=(v,max=2000)=>typeof v==='string'?v.slice(0,max):'';
  const imageUrl=v=>{if(typeof v!=='string'||!v.trim())return '';try{const u=new URL(v);return /^https?:$/.test(u.protocol)?u.href:''}catch(_){return ''}};
  const cleanRecipe=r=>{
    if(!r||typeof r!=='object')return null;
    const ingredients=(Array.isArray(r.ingredients)?r.ingredients:[]).slice(0,200).map(x=>({
      name:text(x?.name,250),amount:text(x?.amount,80),unit:text(x?.unit,40),image:imageUrl(x?.image)
    })).filter(x=>x.name);
    const steps=(Array.isArray(r.steps)?r.steps:[]).slice(0,100).map(x=>({
      text:text(x?.text,2000),durationMinutes:x?.durationMinutes!=null&&x.durationMinutes!==''&&Number.isFinite(+x.durationMinutes)?Math.max(0,+x.durationMinutes):null,
      ingredientRefs:(Array.isArray(x?.ingredientRefs)?x.ingredientRefs:[]).slice(0,40).map(v=>Math.max(0,Math.min(199,+v||0))),image:imageUrl(x?.image)
    })).filter(x=>x.text);
    const equipment=(Array.isArray(r.equipment)?r.equipment:[]).slice(0,50).map(x=>text(x,120)).filter(Boolean);
    const num=v=>v==null||v===''||!Number.isFinite(+v)?null:Math.max(0,+v);
    const image=imageUrl(r.image);
    if(!text(r.title,250)||!ingredients.length||!steps.length)return null;
    return {source:text(r.source,80),url:imageUrl(r.url),title:text(r.title,250),description:text(r.description,2000),image,servings:num(r.servings),prepMinutes:num(r.prepMinutes),cookMinutes:num(r.cookMinutes),totalMinutes:num(r.totalMinutes),calories:num(r.calories),ingredients,steps,equipment};
  };
  window.addEventListener('message',e=>{
    if(e.source!==window||e.origin!==location.origin)return;
    const m=e.data;if(!m||m.type!==TYPE||typeof m.id!=='string'||m.id.length>100)return;
    const recipe=cleanRecipe(m.recipe);if(!recipe)return;
    const handler=window.__EDULKA_IMPORT_HANDLER__;
    if(typeof handler==='function')handler({id:m.id,recipe});
  });
})();

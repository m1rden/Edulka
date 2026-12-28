/* ================= Диалоги ================= */
const dlg=$('#dlg'),dlg2=$('#dlg2'),introDlg=$('#introDlg');let xArm=0,bodyWidthBeforeModal=null,introReturnFocus=null,introStep=1,introRoleChoice='',introRevealTimer=0,introOriginTab=0,introHistory=[],guideLoginTimer=0,guideCopyResetTimer=0,guideMemberSqlResetTimer=0,soloDoneEntranceTimer=0,soloDoneBlobAnimation=null;
const guideData={url:'',key:'',verified:false,scanned:false,manual:false,clientLogin:'',clientPass:''},guideChecks=new Set();let guideCameraStream=null,guideCameraTimer=0,guideCameraToken=0,guideVerifyToken=0,guideFilePickerActive=false,guideFilePickerEscapeUntil=0;
function guideWifiSvg(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h.01"></path><path d="M2 8.82a15 15 0 0 1 20 0"></path><path d="M5 12.859a10 10 0 0 1 14 0"></path><path d="M8.5 16.429a5 5 0 0 1 7 0"></path></svg>'}
function resetGuideCopyButton(){clearTimeout(guideCopyResetTimer);guideCopyResetTimer=0;const button=introDlg?.querySelector('[data-a="guideCopySql"]');if(!button)return;button.classList.remove('copied');const label=button.querySelector('.guide-copy-label');if(label)label.textContent='Копировать'}
function resetGuideMemberCopyButton(){clearTimeout(guideMemberSqlResetTimer);guideMemberSqlResetTimer=0;const button=introDlg?.querySelector('[data-a="guideCopyMemberSql"]');if(button){button.classList.remove('copied','copy-failed');const label=button.querySelector('.guide-member-copy-label');if(label)label.textContent='Скопировать SQL'}introDlg?.querySelectorAll('[data-a="guideCopyConnectionValue"]').forEach(copyButton=>{clearTimeout(copyButton._guideCopyTimer);copyButton.classList.remove('copied','copy-failed');copyButton.setAttribute('aria-label',copyButton.dataset.id==='key'?'Скопировать публичный ключ':'Скопировать Project URL')})}
function paintWelcomeRoleChoices(){
  const choices=[...(introDlg?.querySelectorAll('.intro-role-choice')||[])],firstChoice=choices[0];
  choices.forEach(button=>{const selected=button.dataset.id===introRoleChoice;button.classList.toggle('selected',selected);button.setAttribute('aria-checked',String(selected));button.tabIndex=selected||(!introRoleChoice&&button===firstChoice)?0:-1});
  const solo=introDlg?.querySelector('.guide-solo-choice');if(solo)solo.setAttribute('aria-pressed',String(introRoleChoice==='solo'));
}
function setWelcomeRole(id){if(!['guest','admin','solo'].includes(id))return;introRoleChoice=id;paintWelcomeRoleChoices();updateGuideNav();if(introStep===3)updateWelcomeProgress(3,introDlg?.querySelector('.intro-progress'))}
function freezeWelcomeIntro(){clearTimeout(introRevealTimer);introRevealTimer=0;introDlg?.querySelector('.intro-card')?.classList.add('intro-sequence-complete')}
introDlg?.addEventListener('keydown',e=>{
  if(!e.target.closest('.intro-role-options')||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();const next=introRoleChoice==='admin'?'guest':'admin';setWelcomeRole(next);introDlg.querySelector(`.intro-role-choice[data-id="${next}"]`)?.focus();
});
introDlg?.addEventListener('scroll',e=>{if(e.target.matches?.('.guide-sql-scroll pre'))syncGuideSqlScrollbar(e.target)},true);
function decorateGuideIcons(page){
  const iconNames={book:'menu',dice:'refresh'};
  page?.querySelectorAll('[data-guide-icon]').forEach(node=>{if(node.dataset.iconReady)return;node.dataset.iconReady='1';node.innerHTML=ic(iconNames[node.dataset.guideIcon]||node.dataset.guideIcon||'info',+(node.dataset.size||20),1.8)});
  page?.querySelectorAll('[data-guide-qr]').forEach(node=>renderGuideQr(node));
  page?.querySelectorAll('.guide-burst').forEach(node=>{if(node.dataset.burstReady)return;node.dataset.burstReady='1';const count=node.closest('.guide-solo-hero')?24:16;for(let i=0;i<count;i++){const angle=(i/count)*Math.PI*2+(i%2)*.2,distance=(count===24?80:70)+(i*37)%(count===24?45:50),size=(count===24?8:6)+(i*7)%7,part=document.createElement('i');part.style.setProperty('--tx',`${Math.cos(angle)*distance}px`);part.style.setProperty('--ty',`${Math.sin(angle)*distance}px`);part.style.setProperty('--rot',`${(i*53)%360}deg`);part.style.setProperty('--burst-size',`${size}px`);part.style.setProperty('--burst-color',['var(--p)','#7fb6ff','#ffc766','#78d896','var(--pc)'][i%5]);part.style.animationDelay=`${.25+(i%4)*.04}s`;node.append(part)}});
}
function guideMemberSql(){return "insert into private.edulka_members (user_id)\nselect id from auth.users\nwhere lower(email) in (lower('FIRST_FAMILY_EMAIL'), lower('SECOND_FAMILY_EMAIL'))\non conflict (user_id) do nothing;"}
function guideQrPayload(){return guideData.url.trim()&&guideData.key.trim()?JSON.stringify({url:guideData.url.trim(),key:guideData.key.trim()}):''}
function makeGuideQrSvg(payload){
  const qr=window.qrcode(0,'M');qr.addData(payload);qr.make();const n=qr.getModuleCount(),quiet=4;let path='';
  for(let y=0;y<n;y++){let x=0;while(x<n){if(!qr.isDark(y,x)){x++;continue}let end=x;while(end<n&&qr.isDark(y,end))end++;path+=`M${x+quiet} ${y+quiet}h${end-x}v1h-${end-x}z`;x=end}}
  const size=n+quiet*2,qrColor=getComputedStyle(document.documentElement).getPropertyValue('--guide-primary').trim()||'#0060c1';return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR-код подключения: URL проекта и публичный ключ"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="${esc(qrColor)}"/></svg>`;
}
function renderGuideQr(node){
  const payload=guideQrPayload();
  if(!payload){node.innerHTML='<span class="guide-qr-empty">Сначала укажите URL и публичный ключ.</span>';return}
  try{node.innerHTML=makeGuideQrSvg(payload);node.setAttribute('aria-label','QR-код подключения к хранилищу')}
  catch{node.innerHTML='<span class="guide-qr-empty">Не удалось создать QR-код. Проверьте длину ключа.</span>'}
}
async function saveGuideQr(){
  const payload=guideQrPayload();if(!payload){T('Сначала укажите URL и публичный ключ');return}
  let image=null,objectUrl='';
  try{
    const svgBlob=new Blob([makeGuideQrSvg(payload)],{type:'image/svg+xml;charset=utf-8'});
    if(typeof createImageBitmap==='function'){try{image=await createImageBitmap(svgBlob)}catch{}}
    if(!image){objectUrl=URL.createObjectURL(svgBlob);image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=objectUrl})}
    const scale=10,canvas=document.createElement('canvas');canvas.width=image.width*scale;canvas.height=image.height*scale;
    const context=canvas.getContext('2d');if(!context)throw new Error('Canvas unavailable');context.imageSmoothingEnabled=false;context.drawImage(image,0,0,canvas.width,canvas.height);image.close?.();image=null;
    const png=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG encoding failed')),'image/png'));
    const url=URL.createObjectURL(png),link=document.createElement('a');link.href=url;link.download='edulka-connection-qr.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);T('QR-код сохранён в PNG')
  }catch{T('Не удалось сохранить QR-код в PNG')}
  finally{image?.close?.();if(objectUrl)URL.revokeObjectURL(objectUrl)}
}
async function shareGuideConnection(){
  const payload=guideQrPayload();if(!payload){T('Сначала укажите URL и публичный ключ');return}
  const text=`Данные для подключения к Едульке\nProject URL: ${guideData.url}\nПубличный ключ: ${guideData.key}\nEmail и пароль передаются отдельно.`;
  if(guideIsMobileDevice()&&typeof navigator.share==='function'){try{await navigator.share({title:'Подключение к Едульке',text});return}catch(error){if(error?.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text);T('Данные подключения скопированы')}
  catch{openCookShareFallback(text,'Данные для подключения')}
}
function replaySoloDoneEntrance(page){
  clearTimeout(soloDoneEntranceTimer);soloDoneEntranceTimer=0;
  if(!page)return;
  const activeStep=+page.dataset.introPage||16,isCurrent=()=>introStep===activeStep&&!page.hidden;
  page.classList.remove('guide-solo-blob-enter','guide-solo-check-enter','guide-solo-fx-enter');
  soloDoneBlobAnimation?.cancel();soloDoneBlobAnimation=null;window.stopSoloDoneCheck?.(page);
  const blob=page.querySelector('.guide-solo-blob'),check=page.querySelector('.guide-solo-check-icon'),parts=[...page.querySelectorAll('.guide-solo-hero .guide-burst i')];
  [check,...parts].filter(Boolean).forEach(node=>node.getAnimations?.().forEach(animation=>animation.cancel()));
  if(blob){blob.style.opacity='0';blob.style.transform='scale(.02)'}
  if(check){check.style.opacity='0';check.style.transform='scale(.16)'}
  if(typeof blob?.animate!=='function'||typeof check?.animate!=='function'){
    if(blob){blob.style.opacity='';blob.style.transform=''}
    void page.offsetWidth;page.classList.add('guide-solo-blob-enter');
    soloDoneEntranceTimer=setTimeout(()=>{
      if(!isCurrent()){soloDoneEntranceTimer=0;return}
      page.classList.add('guide-solo-check-enter');window.playSoloDoneCheck?.(page);
      soloDoneEntranceTimer=setTimeout(()=>{soloDoneEntranceTimer=0;if(isCurrent())page.classList.add('guide-solo-fx-enter')},650);
    },1080);
    return;
  }
  soloDoneBlobAnimation=blob.animate([{transform:'scale(.02)',opacity:0},{transform:'scale(.72)',opacity:.78,offset:.58},{transform:'scale(1.14)',opacity:1,offset:.82},{transform:'scale(1)',opacity:1}],{duration:1000,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
  soloDoneEntranceTimer=setTimeout(()=>{
    if(!isCurrent()){soloDoneEntranceTimer=0;return}
    check.animate([{transform:'scale(.16)',opacity:0},{transform:'scale(1.14)',opacity:1,offset:.62},{transform:'scale(1)',opacity:1}],{duration:620,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
    window.playSoloDoneCheck?.(page);
    soloDoneEntranceTimer=setTimeout(()=>{
      soloDoneEntranceTimer=0;if(!isCurrent())return;
      parts.forEach((part,index)=>{
        const tx=part.style.getPropertyValue('--tx')||'0px',ty=part.style.getPropertyValue('--ty')||'0px',rot=part.style.getPropertyValue('--rot')||'0deg';
        part.animate([{transform:'translate(0,0) scale(.2) rotate(0deg)',opacity:0,offset:0},{transform:'translate(0,0) scale(.45) rotate(0deg)',opacity:1,offset:.16},{transform:`translate(${tx},${ty}) scale(1) rotate(${rot})`,opacity:0}],{duration:2400,delay:(index%5)*70,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
      });
    },650);
  },1080);
}
function welcomeStepProgress(step){return Math.min(1,step/3)}
function welcomeGuidePlan(step){
  if(step===3&&introRoleChoice)return{total:introRoleChoice==='admin'?7:introRoleChoice==='solo'?1:4,done:0};
  if(step>=4&&step<=10)return{total:7,done:step-3};
  const plans={11:{total:4,done:1},12:{total:3,done:2},13:{total:4,done:2},14:{total:4,done:3},15:{total:4,done:4}};
  if(step===16)return introHistory.at(-1)===12?{total:3,done:3}:{total:1,done:1};
  return plans[step]||null;
}
function updateWelcomeProgress(step,bar){
  if(!bar)return;
  const plan=welcomeGuidePlan(step);
  if(!plan){
    bar.classList.remove('is-stepped');bar.style.removeProperty('--progress-steps');
    if(bar.children.length!==1||bar.firstElementChild?.firstElementChild)bar.innerHTML='<span></span>';
    bar.firstElementChild.style.width=(welcomeStepProgress(step)*100).toFixed(3)+'%';return;
  }
  bar.classList.add('is-stepped');bar.style.setProperty('--progress-steps',plan.total);
  if(+bar.dataset.progressSteps!==plan.total||bar.children.length!==plan.total){bar.dataset.progressSteps=plan.total;bar.innerHTML=Array.from({length:plan.total},()=>'<span><i></i></span>').join('')}
  [...bar.children].forEach((segment,index)=>segment.classList.toggle('done',index<plan.done));
}
function syncGuideSqlScrollbar(pre){
  if(!pre)return;const wrapper=pre.closest('.guide-sql-scroll'),track=wrapper?.querySelector('.guide-sql-scrollbar'),thumb=track?.querySelector('.guide-sql-scroll-thumb');if(!wrapper||!track||!thumb)return;
  if(!track.dataset.dragReady){track.dataset.dragReady='1';track.addEventListener('pointerdown',e=>{if(!e.target.closest('.guide-sql-scroll-thumb'))return;e.preventDefault();const node=e.target.closest('.guide-sql-scroll-thumb');track._guideDrag={y:e.clientY,scroll:pre.scrollTop};node.setPointerCapture?.(e.pointerId)});track.addEventListener('pointermove',e=>{const drag=track._guideDrag;if(!drag)return;const max=pre.scrollHeight-pre.clientHeight,usable=Math.max(1,wrapper.clientHeight-24),thumbHeight=thumb.getBoundingClientRect().height;pre.scrollTop=drag.scroll+(e.clientY-drag.y)*max/Math.max(1,usable-thumbHeight)});for(const event of ['pointerup','pointercancel','lostpointercapture'])track.addEventListener(event,()=>{track._guideDrag=null})}
  const max=pre.scrollHeight-pre.clientHeight,usable=Math.max(0,wrapper.clientHeight-24),height=max>0?Math.min(usable,Math.max(28,usable*pre.clientHeight/pre.scrollHeight)):usable;
  const top=12+(max>0?(usable-height)*(pre.scrollTop/max):0);thumb.style.height=`${Math.max(0,height)}px`;thumb.style.top=`${top}px`;thumb.classList.toggle('is-scrollable',max>0);
}
function setWelcomeStep(step,animate=true,replayText=true){
  const previous=introStep;introStep=Math.max(1,Math.min(16,Math.round(+step)||1));
  if(previous===13&&introStep!==13)stopGuideCamera();
  if(previous===1&&introStep>1)freezeWelcomeIntro();
  const pages=introDlg?.querySelectorAll('[data-intro-page]'),progress=introDlg?.querySelector('.intro-progress'),skip=introDlg?.querySelector('.intro-skip'),back=introDlg?.querySelector('.intro-back'),gallery=introDlg?.querySelector('.intro-gallery'),footer=introDlg?.querySelector('.intro-footer'),choiceActions=introDlg?.querySelector('.guide-choice-footer-actions'),next=introDlg?.querySelector('.intro-start'),label=next?.querySelector('.intro-start-label');
  pages?.forEach(page=>{page.hidden=+page.dataset.introPage!==introStep;page.classList.remove('intro-page-enter')});
  if(previous!==introStep){const scroll=introDlg?.querySelector('.intro-scroll');if(scroll)scroll.scrollTop=0}
  updateWelcomeProgress(introStep,progress);
  if(skip)skip.hidden=introStep!==1;
  if(back)back.hidden=introStep===1;
  if(gallery)gallery.hidden=introStep!==13||guideData.manual;
  if(choiceActions){choiceActions.hidden=introStep!==11;footer?.classList.toggle('guide-choice-footer',introStep===11)}
  if(next){next.hidden=introStep===11;next.classList.toggle('guide-step-has-qr',introStep===12);next.dataset.a=[10,15,16].includes(introStep)?'guideComplete':'introNext';if(label)label.textContent=({1:'Начать',2:'Далее',3:'Продолжить',4:'Показать как',5:'Далее',6:'Далее',7:'Далее',8:'Далее',9:'Готово',10:'Открыть меню',11:'',12:'У меня есть QR или данные',13:'Далее',14:'Войти',15:'К меню',16:'К меню'})[introStep]||'Далее'}
  const titleId=({1:'intro-title',2:'intro-how-title',3:'intro-role-title',4:'guide-cook-intro-title',5:'guide-project-title',6:'guide-sql-title',7:'guide-keys-title',8:'guide-account-title',9:'guide-qr-title',10:'guide-cook-done-title',11:'guide-client-check-title',12:'guide-client-wait-title',13:'guide-scan-title',14:'guide-login-title',15:'guide-client-done-title',16:'guide-solo-done-title'})[introStep];
  const descriptionId=introStep===1?'intro-description':introStep===2?'intro-how-description':introStep===3?'intro-role-description':null;
  if(titleId)introDlg?.setAttribute('aria-labelledby',titleId);if(descriptionId)introDlg?.setAttribute('aria-describedby',descriptionId);else introDlg?.removeAttribute('aria-describedby');
  if(introStep===3)paintWelcomeRoleChoices();
  if(introStep===6)requestAnimationFrame(()=>syncGuideSqlScrollbar(introDlg?.querySelector('.guide-sql-scroll pre')));
  const page=introDlg?.querySelector(`[data-intro-page="${introStep}"]`);decorateGuideIcons(page);if(introStep===6)page?.querySelectorAll('.guide-sql-line').forEach((line,index)=>line.style.setProperty('--guide-sql-delay',`${index*36}ms`));if(introStep===11)decorateGuideIcons(choiceActions);syncGuideFields();if(introStep===13&&previous!==13)guideScanMode(guideDefaultScanMode());
  if(animate&&page&&introStep>1){void page.offsetWidth;page.classList.add('intro-page-enter');if([15,16].includes(introStep))replaySoloDoneEntrance(page)}
  else if(animate&&page&&introStep===1&&previous>1){void page.offsetWidth;page.classList.add('intro-page-return')}
  if(animate&&introStep===1&&replayText)revealIntroText();
  updateGuideNav();
  const focusTarget=introStep===1?$('#intro-title'):page?.querySelector('h1');
  if(animate)requestAnimationFrame(()=>{if(previous!==introStep){const scroll=introDlg?.querySelector('.intro-scroll');if(scroll)scroll.scrollTop=0}focusTarget?.focus({preventScroll:true});if(introStep===2)window.playIntroGuideIcons?.();if(introStep===11)window.playGuideStorageCloud?.()});
}
function guideRouteForCurrent(){
  const routes={1:2,2:3,4:5,5:6,6:7,7:8,8:9,9:10,12:13,13:14,14:15};
  if(introStep===3)return introRoleChoice==='admin'?4:introRoleChoice==='solo'?16:11;
  return routes[introStep]||null;
}
function goGuideStep(step){if(!step)return;if(introStep===5&&+step===6&&guideChecks.size<4)return;introHistory.push(introStep);setWelcomeStep(step,true,false)}
function guideBack(){const previous=introHistory.pop();setWelcomeStep(previous||Math.max(1,introStep-1),true,false)}
function updateGuideNav(){
  const next=introDlg?.querySelector('.intro-start');if(!next)return;let disabled=false;
  if(introStep===3)disabled=!introRoleChoice;
  if(introStep===5)disabled=guideChecks.size<4;
  if(introStep===7)disabled=!guideData.verified;
  if(introStep===13)disabled=guideData.manual?!(normalizeGuideUrl(guideData.url)&&guideKeyIsPublic(guideData.key)):!guideData.scanned;
  if(introStep===14){const email=introDlg?.querySelector('[data-guide-field="clientLogin"]');disabled=!guideData.clientLogin.trim()||!email?.checkValidity()||!guideData.clientPass}
  next.disabled=disabled;
  if(introStep===11)next.hidden=true;
}
function guideSetInput(name,value){
  const keyMap={url:'url',key:'key',manualUrl:'manualUrl',manualKey:'manualKey',clientLogin:'clientLogin',clientPass:'clientPass'};
  if(!keyMap[name])return;
  guideData[name]=value;
  if(name==='manualUrl')guideData.url=value;if(name==='manualKey')guideData.key=value;
  if(name==='url'||name==='key'){guideVerifyToken++;guideData.verified=false;const status=introDlg?.querySelector('[data-guide-verify-state]');if(status){status.classList.remove('ok','pending','error');status.innerHTML=`${guideWifiSvg()}<span class="guide-verify-message">Проверьте, что всё подключилось</span><button type="button" data-a="guideVerify"><span class="guide-verify-button-label">Проверить</span></button>`}}
  updateGuideNav();
}
function syncGuideFields(){
  introDlg?.querySelectorAll('[data-guide-field]').forEach(input=>{const name=input.dataset.guideField,value=guideData[name]??(name==='manualUrl'?guideData.url:name==='manualKey'?guideData.key:undefined);if(value!=null)input.value=value});
  const host=guideData.url?guideData.url.replace(/^https?:\/\//,''):'—';introDlg?.querySelectorAll('[data-guide-host]').forEach(node=>node.textContent=host);introDlg?.querySelectorAll('[data-guide-display]').forEach(node=>{const value=guideData[node.dataset.guideDisplay];node.textContent=value||'—'});introDlg?.querySelectorAll('[data-guide-qr]').forEach(node=>renderGuideQr(node));
  updateGuideNav();
}
async function guideNext(){
  if(introStep===5&&guideChecks.size<4)return;
  if(introStep===10||introStep===15||introStep===16)return finishGuide();
  if(introStep===14){const button=introDlg?.querySelector('.intro-start'),label=button?.querySelector('.intro-start-label'),errorBox=$('#guideAuthError');if(button?.disabled)return;button.disabled=true;if(label)label.textContent='Подключаем…';if(errorBox){errorBox.hidden=true;errorBox.textContent=''}const url=String(guideData.url||'').trim(),key=String(guideData.key||'').trim(),email=String(guideData.clientLogin||'').trim(),password=String(guideData.clientPass||'');S.sbUrl=url;S.sbKey=key;save(1);try{SB.form={...SB.form,url,key,email,password};await SB.signIn(url,key,email,password);SB.form.password='';await SB.startPilot();guideData.clientPass='';const passField=introDlg?.querySelector('[data-guide-field="clientPass"]');if(passField)passField.value='';if(label)label.textContent='Готово';goGuideStep(15)}catch(e){SB.fail(e);if(errorBox){errorBox.textContent=SB.statusMsg||'Не удалось войти. Проверьте данные и попробуйте снова.';errorBox.hidden=false}if(button){button.disabled=false;if(label)label.textContent='Повторить вход'}updateGuideNav()}return}
  const next=guideRouteForCurrent();if(next)goGuideStep(next);
}
function finishGuide(){
  S.role=introRoleChoice==='admin'?'admin':'guest';saveNow();closeWelcome();tab=0;render(1,1);scrollTo({top:0});
}
function normalizeGuideUrl(value){
  try{const url=new URL(String(value||'').trim());if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return'';return `${url.origin}${url.pathname.replace(/\/+$/,'')}`}catch{return''}
}
function guideKeyIsPublic(value){
  const key=String(value||'').trim();if(!key||/^(?:sb_secret_|service_role)/i.test(key))return false;
  const parts=key.split('.');if(parts.length===3){try{const payload=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));if(payload.role==='service_role')return false}catch{}}
  return true;
}
async function waitForGuideVerifyMinimum(startedAt){const remaining=750-(Date.now()-startedAt);if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining))}
function setGuideVerifyStatus(kind,message){
  const status=introDlg?.querySelector('[data-guide-verify-state]');if(!status)return;
  status.classList.remove('ok','pending','error');status.classList.add(kind);
  if(kind==='ok'){
    status.innerHTML='<span class="guide-verify-success-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"></path></svg></span><span class="guide-verify-copy"><strong>Хранилище отвечает</strong><span>Соединение установлено</span></span>';
    return;
  }
  const icon=kind==='pending'?guideWifiSvg():ic(kind==='error'?'warn':'refresh',18);
  const button=kind==='pending'?'<button type="button" data-a="guideVerify" disabled><span class="guide-verify-spinner" aria-hidden="true"></span><span class="guide-verify-button-label">Проверяем</span></button>':'<button type="button" data-a="guideVerify"><span class="guide-verify-button-label">Проверить</span></button>';
  status.innerHTML=`${icon}<span class="guide-verify-message">${message}</span>${button}`;
}
async function guideVerify(){
  const urlInput=introDlg?.querySelector('[data-guide-field="url"]'),keyInput=introDlg?.querySelector('[data-guide-field="key"]'),url=normalizeGuideUrl(urlInput?.value),key=keyInput?.value.trim();
  if(!url||!key||!guideKeyIsPublic(key)){setGuideVerifyStatus('error',!url?'Введите корректный URL проекта.':!key?'Введите публичный ключ.':'Этот ключ нельзя использовать в приложении. Нужен публичный ключ.');return}
  guideData.url=url;guideData.key=key;guideData.verified=false;const token=++guideVerifyToken;setGuideVerifyStatus('pending','Проверяем соединение');
  const startedAt=Date.now(),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
    /* Health endpoint checks the project API key itself; no Supabase user account/session is needed. */
    const response=await fetch(`${url}/auth/v1/health`,{method:'GET',headers:{apikey:key,Accept:'application/json'},cache:'no-store',signal:controller.signal});
    await waitForGuideVerifyMinimum(startedAt);if(token!==guideVerifyToken)return;
    if(!response.ok){const failure=new Error(`HTTP ${response.status}`);failure.status=response.status;throw failure}
    guideData.verified=true;setGuideVerifyStatus('ok','Соединение с Supabase установлено.');
  }catch(error){
    if(token!==guideVerifyToken)return;await waitForGuideVerifyMinimum(startedAt);if(token!==guideVerifyToken)return;
    const message=error?.name==='AbortError'?'Сервер не ответил вовремя. Проверьте соединение и URL.':error?.status===401?'Supabase отклонил API-ключ. Для проверки аккаунт не нужен: убедитесь, что это publishable/anon ключ именно этого проекта.':error?.status===403?'Supabase запретил доступ к API проекта. Проверьте ключ и настройки API.':error?.status===404?'Проект не найден по этому URL. Проверьте адрес Supabase.':'Не удалось подключиться. Проверьте URL, ключ и соединение.';
    setGuideVerifyStatus('error',message);
  }finally{clearTimeout(timer);if(token===guideVerifyToken)syncGuideFields()}
}
function guideIsMobileDevice(){return!!navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&(navigator.maxTouchPoints||0)>1)}
function guideDefaultScanMode(){return guideIsMobileDevice()?'scan':'manual'}
function setGuideCameraStatus(message,retry=false){const status=introDlg?.querySelector('[data-guide-camera-status]'),button=introDlg?.querySelector('.guide-camera-retry');if(status)status.textContent=message;if(button)button.hidden=!retry}
function stopGuideCamera(){
  guideCameraToken++;if(guideCameraTimer)clearTimeout(guideCameraTimer);guideCameraTimer=0;
  const stream=guideCameraStream;guideCameraStream=null;stream?.getTracks().forEach(track=>track.stop());
  const video=introDlg?.querySelector('[data-guide-camera-video]');if(video){video.pause();video.srcObject=null;video.hidden=true}
}
function parseGuideQr(raw){
  try{const data=JSON.parse(String(raw||''));if(data.app&&data.app!=='edulka')return null;const url=normalizeGuideUrl(data.url||data.projectUrl),key=String(data.key||data.publicKey||data.anonKey||'').trim();return url&&guideKeyIsPublic(key)?{url,key}:null}catch{return null}
}
function guideAcceptQr(raw){
  const data=parseGuideQr(raw);if(!data)return false;
  guideData.url=data.url;guideData.key=data.key;guideData.scanned=true;syncGuideFields();
  const panel=introDlg?.querySelector('.guide-scan-panel'),found=introDlg?.querySelector('.guide-found'),host=introDlg?.querySelector('[data-guide-found-host]');
  panel?.classList.add('found');if(found)found.hidden=false;if(host)host.textContent=new URL(data.url).host;
  setGuideCameraStatus('QR-код считан. Продолжайте, чтобы войти.',false);stopGuideCamera();const again=introDlg?.querySelector('[data-a="guideScanAgain"]'),actions=introDlg?.querySelector('.guide-scan-actions');if(again)again.hidden=false;if(actions)actions.hidden=false;updateGuideNav();return true;
}
function guideScanAgain(){
  guideData.scanned=false;const panel=introDlg?.querySelector('.guide-scan-panel'),found=introDlg?.querySelector('.guide-found'),again=introDlg?.querySelector('[data-a="guideScanAgain"]'),actions=introDlg?.querySelector('.guide-scan-actions');panel?.classList.remove('found');if(found)found.hidden=true;if(again)again.hidden=true;if(actions)actions.hidden=true;setGuideCameraStatus('Наведите рамку на QR-код повара.');updateGuideNav();if(!guideData.manual)startGuideCamera();
}
function guideSelectQrImage(){
  const input=introDlg?.querySelector('[data-guide-qr-file]');if(!input)return;input.value='';guideFilePickerActive=true;guideFilePickerEscapeUntil=0;
  const pickerClosed=cancelled=>{guideFilePickerActive=false;guideFilePickerEscapeUntil=cancelled?Date.now()+1200:0};
  input.addEventListener('change',()=>pickerClosed(false),{once:true});input.addEventListener('cancel',()=>pickerClosed(true),{once:true});
  window.addEventListener('focus',()=>setTimeout(()=>{if(guideFilePickerActive)pickerClosed(!input.files?.length)},0),{once:true});
  setTimeout(()=>{guideFilePickerActive=false},15*60*1000);input.click();
}
async function guideReadQrImage(file){
  if(!file||guideData.manual)return;
  let image=null,objectUrl='';
  try{
    if(typeof createImageBitmap==='function')image=await createImageBitmap(file);
    else{objectUrl=URL.createObjectURL(file);image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=objectUrl})}
    const scale=Math.min(1,1600/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)throw new Error('Canvas unavailable');context.drawImage(image,0,0,canvas.width,canvas.height);image.close?.();image=null;
    const pixels=context.getImageData(0,0,canvas.width,canvas.height),result=window.jsQR?.(pixels.data,canvas.width,canvas.height,{inversionAttempts:'attemptBoth'});
    if(!result||!guideAcceptQr(result.data))setGuideCameraStatus('QR-код подключения не найден. Попробуйте другое изображение или введите данные вручную.');
  }catch{setGuideCameraStatus('Не удалось прочитать изображение. Попробуйте выбрать другой снимок.')}
  finally{image?.close?.();if(objectUrl)URL.revokeObjectURL(objectUrl)}
}
async function requestGuideCameraStream(){
  const constraints={audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:540}}};
  try{return await navigator.mediaDevices.getUserMedia(constraints)}
  catch(error){if(!['OverconstrainedError','NotFoundError'].includes(error?.name))throw error;return navigator.mediaDevices.getUserMedia({audio:false,video:true})}
}
async function guideCameraPermissionState(){
  try{return(await navigator.permissions?.query({name:'camera'}))?.state||'unknown'}catch{return'unknown'}
}
function guideCameraPolicyAllows(){
  try{const policy=document.permissionsPolicy||document.featurePolicy;return!policy?.allowsFeature||policy.allowsFeature('camera')}catch{return true}
}
function guideCameraErrorMessage(error,permission='unknown'){
  if(error?.name==='NotAllowedError'||error?.name==='SecurityError'){
    if(!window.isSecureContext)return'Для камеры откройте защищённый адрес сайта HTTPS. Затем нажмите «Повторить запрос».';
    if(permission==='denied')return'Доступ запрещён именно этому сайту. В Chrome нажмите значок настроек рядом с адресом → Разрешения → Камера → Разрешить, затем перезагрузите страницу.';
    if(permission==='granted')return'Браузер сообщает, что доступ разрешён, но Android или встроенный WebView блокирует камеру. Разрешите камеру браузеру в настройках Android и откройте сайт напрямую в Chrome.';
    return'Браузер не завершил запрос доступа. Нажмите «Повторить запрос» и выберите «Разрешить» во всплывающем окне камеры.';
  }
  if(error?.name==='NotFoundError'||error?.name==='DevicesNotFoundError')return'Браузер не обнаружил камеру. Проверьте системную камеру и попробуйте ещё раз.';
  if(error?.name==='NotReadableError'||error?.name==='TrackStartError')return'Камера занята другим приложением. Закройте видеозвонок или приложение камеры и повторите попытку.';
  if(error?.name==='OverconstrainedError')return'Не удалось выбрать камеру. Проверьте, что она доступна, и повторите попытку.';
  return`Не удалось запустить камеру${error?.name?` (${error.name})`:''}. Проверьте разрешения браузера и повторите попытку.`;
}
async function startGuideCamera(){
  stopGuideCamera();const token=guideCameraToken,video=introDlg?.querySelector('[data-guide-camera-video]'),panel=introDlg?.querySelector('.guide-scan-panel');
  if(!video||!panel)return;panel.hidden=false;panel.classList.remove('found');video.hidden=true;setGuideCameraStatus('Запрашиваем доступ к камере…');
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){setGuideCameraStatus('Камера требует HTTPS и поддержки getUserMedia. Откройте защищённый адрес сайта или выберите ручной ввод.',true);return}
  if(!guideCameraPolicyAllows()){setGuideCameraStatus('Встроенное окно браузера блокирует камеру. Откройте эту страницу отдельно в Chrome и повторите запрос.',true);return}
  let detector=null;try{if(typeof window.BarcodeDetector==='function')detector=new window.BarcodeDetector({formats:['qr_code']})}catch{}
  if(!detector&&typeof window.jsQR!=='function'){setGuideCameraStatus('Не загрузился сканер QR. Выберите изображение или введите данные вручную.',true);return}
  let stream;
  try{stream=await requestGuideCameraStream()}
  catch(error){const permission=await guideCameraPermissionState();if(token!==guideCameraToken)return;setGuideCameraStatus(guideCameraErrorMessage(error,permission),true);return}
  if(token!==guideCameraToken){stream.getTracks().forEach(track=>track.stop());return}
  guideCameraStream=stream;video.srcObject=stream;video.hidden=false;
  try{await video.play()}catch(error){stopGuideCamera();setGuideCameraStatus(error?.name==='NotAllowedError'?'Доступ к камере получен, но браузер не запустил видео. Нажмите «Повторить запрос».':'Камера подключена, но видеопоток не запустился. Повторите попытку.',true);return}
  setGuideCameraStatus('Наведите рамку на QR-код повара.');
  const canvas=document.createElement('canvas'),context=canvas.getContext('2d',{willReadFrequently:true});let lastInvalid='';
  const schedule=()=>{if(token===guideCameraToken&&guideCameraStream)guideCameraTimer=setTimeout(scanFrame,detector?100:260)};
  const scanFrame=async()=>{
    if(token!==guideCameraToken||!guideCameraStream)return;
    if(video.readyState>=2&&video.videoWidth){
      let raw='';
      if(detector){try{const codes=await detector.detect(video);raw=codes.find(code=>code.format==='qr_code')?.rawValue||codes[0]?.rawValue||''}catch{detector=null}}
      if(!raw&&!detector&&context&&typeof window.jsQR==='function'){
        const scale=Math.min(1,480/video.videoWidth);canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));context.drawImage(video,0,0,canvas.width,canvas.height);
        const pixels=context.getImageData(0,0,canvas.width,canvas.height),result=window.jsQR(pixels.data,canvas.width,canvas.height,{inversionAttempts:'dontInvert'});raw=result?.data||'';
      }
      if(raw){if(guideAcceptQr(raw))return;if(raw!==lastInvalid){lastInvalid=raw;setGuideCameraStatus('Это не QR-код подключения Едульки. Наведите камеру на QR-код повара.')}}
    }
    schedule();
  };
  schedule();
}
function guideScanMode(mode){
  guideData.manual=mode==='manual';introDlg?.querySelectorAll('.guide-scan-segmented button').forEach(button=>{const selected=button.dataset.id===mode;button.classList.toggle('on',selected);button.setAttribute('aria-pressed',String(selected))});
  const group=introDlg?.querySelector('.guide-scan-segmented');group?.classList.toggle('manual',guideData.manual);
  const panel=introDlg?.querySelector('.guide-scan-panel'),manual=introDlg?.querySelector('.guide-manual-fields'),description=introDlg?.querySelector('[data-guide-scan-description]'),again=introDlg?.querySelector('[data-a="guideScanAgain"]'),actions=introDlg?.querySelector('.guide-scan-actions'),gallery=introDlg?.querySelector('.intro-gallery');
  if(panel)panel.hidden=guideData.manual;if(manual)manual.hidden=!guideData.manual;if(actions)actions.hidden=guideData.manual||!guideData.scanned;if(again)again.hidden=guideData.manual||!guideData.scanned;if(gallery)gallery.hidden=guideData.manual;
  if(description)description.textContent=guideData.manual?'Введите Project URL и публичный ключ из сообщения повара.':'Наведите камеру на QR-код, который показал повар.';
  if(guideData.manual)stopGuideCamera();else if(!guideData.scanned)startGuideCamera();
  updateGuideNav();
}
function openCookShareFallback(text,title='Инструкция для повара'){
  dlg2.dataset.k='guide-share';dlg2._dirty=false;
  dlg2.innerHTML=`<div class="dc"><div class="hd"></div><h2>${esc(title)}</h2><p class="hint">Скопируйте текст и отправьте его в удобном чате.</p><textarea class="in" id="guideShareText" rows="6" readonly aria-label="Текст инструкции для повара">${esc(text)}</textarea><p class="hint" data-guide-share-copy-status role="status" aria-live="polite" hidden></p><div class="row end" style="margin-top:12px"><button type="button" class="btn3 rp" data-a="cclose">Закрыть</button><button type="button" class="btn rp" data-a="guideShareCopy">Скопировать</button></div></div>`;
  openD(dlg2);requestAnimationFrame(()=>{const field=$('#guideShareText');field?.focus();field?.select()});
}
async function shareCookInstruction(){
  const message='Привет! Подключи меню в Едульке к Supabase по инструкции для повара в приложении. Когда закончишь, пришли мне QR-код или Project URL и публичный ключ, а email и пароль передай отдельно. Секретный service_role ключ не отправляй.';
  const appUrl=/^https?:$/.test(location.protocol)?`${location.origin}${location.pathname}`:'';
  const text=[message,appUrl].filter(Boolean).join('\n\n'),payload={title:'Инструкция для повара · Едулька',text:message,...(appUrl?{url:appUrl}:{})};
  const mobile=guideIsMobileDevice();
  if(mobile&&typeof navigator.share==='function'){
    try{await navigator.share(payload);return}
    catch(error){if(error?.name==='AbortError')return}
  }
  if(!mobile){
    try{await navigator.clipboard.writeText(text);const status=introDlg?.querySelector('[data-guide-share-status]');if(status){status.hidden=false;status.textContent='Инструкция скопирована. Откройте чат с поваром и вставьте текст.'}return}catch{}
  }
  openCookShareFallback(text);
}
function openWelcome(){
  if(!introDlg||introDlg.open)return;
  resetGuideCopyButton();resetGuideMemberCopyButton();guideVerifyToken++;introReturnFocus=document.activeElement;introOriginTab=tab;introHistory=[];guideChecks.clear();guideData.verified=false;guideData.scanned=false;guideData.manual=false;
  introDlg.querySelectorAll('.guide-check-item').forEach(item=>{item.classList.remove('done');item.setAttribute('aria-pressed','false');const number=item.querySelector(':scope > span:first-child');if(number)number.textContent=String(+item.dataset.guideCheck+1)});const count=introDlg.querySelector('[data-guide-check-count]'),bar=introDlg.querySelector('.guide-check-progress span');if(count)count.textContent='0';if(bar)bar.style.width='0%';
  const status=introDlg.querySelector('[data-guide-verify-state]');if(status){status.classList.remove('ok','pending','error');status.innerHTML=`${guideWifiSvg()}<span class="guide-verify-message">Проверьте, что всё подключилось</span><button type="button" data-a="guideVerify"><span class="guide-verify-button-label">Проверить</span></button>`}
  const found=introDlg.querySelector('.guide-found'),scan=introDlg.querySelector('.guide-scan-panel'),again=introDlg.querySelector('[data-a="guideScanAgain"]');if(found)found.hidden=true;if(again)again.hidden=true;scan?.classList.remove('found');
  introRoleChoice='';syncGuideFields();setWelcomeStep(1,false);
  try{lockPage();introDlg.showModal();revealIntroText();requestAnimationFrame(()=>$('#intro-title')?.focus({preventScroll:true}))}
  catch(e){unlockPage();console.warn('[Edulka] welcome dialog could not open:',e?.message||e)}
}
function revealIntroText(){

  const targets=[$('#intro-title'),$('#intro-description')].filter(Boolean),readText=node=>node.nodeType===Node.TEXT_NODE?node.textContent:node.nodeType===Node.ELEMENT_NODE?(node.tagName==='BR'?' ':Array.from(node.childNodes,readText).join('')):'';
  const charCounts=targets.map(el=>+(el.dataset.blurRevealCount||[...readText(el)].filter(c=>!/[\s]/.test(c)).length));
  const stagger=.02,duration=.6,heroEnd=.7,eyebrowEnd=heroEnd+.34,titleStart=eyebrowEnd,titleEnd=titleStart+Math.max(0,charCounts[0]-1)*stagger+duration,descriptionStart=titleEnd+.05,descriptionEnd=descriptionStart+Math.max(0,charCounts[1]-1)*stagger+duration;
  const card=introDlg.querySelector('.intro-card'),note=$('.intro-note'),footer=$('.intro-footer');
  if(!targets.length||!card)return;
  clearTimeout(introRevealTimer);introRevealTimer=0;card.classList.remove('intro-sequence-complete');
  targets.forEach((el,targetIndex)=>{
    if(!el.dataset.blurRevealReady){
      const original=[...el.childNodes],screenText=[];let charIndex=0;
      const sr=document.createElement('span');sr.className='intro-visually-hidden';
      const visual=document.createElement('span');visual.className='intro-blur-visual';visual.setAttribute('aria-hidden','true');
      const copy=(node,parent)=>{
        if(node.nodeType===Node.TEXT_NODE){
          const chunks=node.textContent.match(/\s+|[^\s]+/g)||[];
          chunks.forEach(chunk=>{
            if(/^\s+$/.test(chunk)){parent.append(document.createTextNode(chunk));screenText.push(chunk);return}
            const word=document.createElement('span');word.className='intro-blur-word';
            [...chunk].forEach(char=>{const part=document.createElement('span');part.className='intro-blur-char';part.textContent=char;part.style.setProperty('--intro-reveal-delay',`${((targetIndex===0?titleStart:descriptionStart)+charIndex++*stagger).toFixed(3)}s`);word.append(part)});
            parent.append(word);screenText.push(chunk);
          });
        }else if(node.nodeType===Node.ELEMENT_NODE){
          const clone=node.cloneNode(false);parent.append(clone);if(node.tagName==='BR'){screenText.push(' ');return}node.childNodes.forEach(child=>copy(child,clone));
        }
      };
      original.forEach(node=>copy(node,visual));sr.textContent=screenText.join('').replace(/\s+/g,' ').trim();el.replaceChildren(sr,visual);el.dataset.blurRevealReady='1';el.dataset.blurRevealCount=String(charIndex);
    }
    el.classList.remove('intro-blur-active');
  });
  note?.style.setProperty('--intro-note-delay',`${(descriptionEnd+.06).toFixed(3)}s`);
  footer?.style.setProperty('--intro-footer-delay',`${(descriptionEnd+.42).toFixed(3)}s`);
  card.classList.remove('intro-sequence-active');void card.offsetWidth;
  requestAnimationFrame(()=>{card.classList.add('intro-sequence-active');targets.forEach(el=>el.classList.add('intro-blur-active'))});
  introRevealTimer=setTimeout(freezeWelcomeIntro,Math.ceil((descriptionEnd+.55)*1000));
}
function markWelcomeSeen(){try{localStorage.setItem(WELCOME_SEEN_KEY,'1')}catch(e){}}
function closeWelcome(){if(!introDlg?.open)return;stopGuideCamera();clearTimeout(guideLoginTimer);guideLoginTimer=0;markWelcomeSeen();freezeWelcomeIntro();introDlg.close();unlockPage();const target=introReturnFocus;introReturnFocus=null;if(target?.isConnected)requestAnimationFrame(()=>target.focus?.({preventScroll:true}))}
function openWelcomeSkipConfirm(){if(!introDlg?.open||dlg2?.open)return;dlg2.dataset.k='intro-skip-confirm';dlg2.setAttribute('aria-labelledby','intro-skip-title');dlg2.setAttribute('aria-describedby','intro-skip-description');dlg2.innerHTML=`<section class="intro-skip-confirm"><div class="intro-confirm-icon" aria-hidden="true"><i class="iconoir-book"></i></div><h2 id="intro-skip-title">Пропустить знакомство?</h2><p id="intro-skip-description">Можно будет открыть позже в настройках.</p><div class="intro-confirm-actions"><button type="button" class="intro-confirm-skip" data-a="introSkipConfirm">Пропустить</button><button type="button" class="intro-confirm-continue" data-a="introSkipCancel">Продолжить</button></div></section>`;openD(dlg2)}
dlg2?.addEventListener('close',()=>{if(dlg2.dataset.k==='intro-skip-confirm'){delete dlg2.dataset.k;dlg2.removeAttribute('aria-labelledby');dlg2.removeAttribute('aria-describedby');dlg2.setAttribute('aria-label','Небольшое окно')}});
function closeWelcomeSkipConfirm(afterClose){if(!dlg2?.open){afterClose?.();return}if(afterClose)dlg2.addEventListener('close',afterClose,{once:true});dlg2.close()}
function finishWelcomeSkip(){closeWelcomeSkipConfirm(()=>{closeWelcome();if(tab!==introOriginTab){tab=introOriginTab;render(1,0);scrollTo({top:0})}})}
introDlg?.addEventListener('cancel',e=>{e.preventDefault();if(guideFilePickerActive||Date.now()<guideFilePickerEscapeUntil){guideFilePickerActive=false;guideFilePickerEscapeUntil=0;return}openWelcomeSkipConfirm()});
introDlg?.addEventListener('close',()=>{markWelcomeSeen();unlockPage();const target=introReturnFocus;introReturnFocus=null;if(target?.isConnected)requestAnimationFrame(()=>target.focus?.({preventScroll:true}))});
function lockPage(){
  const root=document.documentElement;if(root.classList.contains('lock'))return;
  const scrollbar=Math.max(0,innerWidth-root.clientWidth);
  bodyWidthBeforeModal=document.body.style.width;
  root.style.setProperty('--modal-scrollbar-gap',`${scrollbar}px`);
  if(scrollbar)document.body.style.width=`calc(100% - ${scrollbar}px)`;
  root.classList.add('lock');
}
function unlockPage(){
  if([dlg,dlg2,introDlg].some(x=>x?.open))return;
  document.documentElement.classList.remove('lock');
  document.documentElement.style.removeProperty('--modal-scrollbar-gap');
  if(bodyWidthBeforeModal!==null){document.body.style.width=bodyWidthBeforeModal;bodyWidthBeforeModal=null}
}
/* модалки: удерживаем ширину страницы, чтобы скрытие полосы прокрутки не сдвигало фон */
function openD(d){
  if(d.classList.contains('closing')){clearTimeout(d._ct);d.classList.remove('closing')}
  if(!d.open){d.scrollTop=0;d.querySelector('.dc')?.scrollTo?.(0,0);if(document.activeElement)document.activeElement.blur();lockPage();try{d.showModal()}catch(e){unlockPage();throw e}hap(6)}
}
function dismissDialog(d){
  if(d===dlg&&d.dataset.k==='tmr'&&d._tmrReturnCook){d._tmrReturnCook=false;showCook();return}
  d.close();
}
[dlg,dlg2].forEach(d=>{
  const oc=d.close.bind(d);d._oc=oc;
  d.close=()=>{
    if(!d.open||d.classList.contains('closing'))return;
    if(document.activeElement)document.activeElement.blur();
    d.classList.add('closing');
    d._ct=setTimeout(()=>{d.classList.remove('closing');oc();unlockPage();},190);
  };
  d.addEventListener('cancel',e=>{e.preventDefault();if(d===dlg2&&d.classList.contains('ota-downloading'))return;if(d._picking||Date.now()-(d._pickAt||0)<800)return;if(d===dlg2&&d.dataset.k==='external-recipe'&&d._externalRecipe)window.postMessage({type:'EDULKA_RECIPE_IMPORT_ACK',id:d._externalRecipe.id,imported:false},location.origin);if(d._dirty){askDirty(d);return}dismissDialog(d)});
  d.addEventListener('click',e=>{if(e.target!=d||d._picking)return;if(d===dlg2&&d.classList.contains('ota-downloading'))return;if(d===dlg2&&['external-recipe','recipe-import'].includes(d.dataset.k))return;if(d._dirty){askDirty(d);return}dismissDialog(d)});
});
/* пока открыт системный выбор файла, Esc/клик по фону не должны закрывать редактор */
window.addEventListener('blur',()=>{if(dlg._picking)dlg._lostFocus=1});
window.addEventListener('focus',()=>{if(dlg._picking){clearTimeout(dlg._pt);dlg._pt=setTimeout(()=>{dlg._picking=0},650)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dlg._picking){clearTimeout(dlg._pt);dlg._pt=setTimeout(()=>{dlg._picking=0},650)}});
function closeAppOverlay(){
  const avatarDialog=$('#avatarEditorDialog'),updateDialog=$('#webUpdateDialog');
  const topDialog=dlg2.open?dlg2:dlg.open?dlg:avatarDialog?.open?avatarDialog:updateDialog?.open?updateDialog:introDlg?.open?introDlg:null;
  if(topDialog){
    const detail=[...topDialog.querySelectorAll('details[open]')].at(-1);
    if(detail){detail.open=false;return true}
    const cancelEvent=new Event('cancel',{cancelable:true});topDialog.dispatchEvent(cancelEvent);
    if(!cancelEvent.defaultPrevented&&topDialog.open)dismissDialog(topDialog);
    return true;
  }
  const detail=[...document.querySelectorAll('details[open]')].at(-1);
  if(detail){detail.open=false;return true}
  const timerPopover=document.querySelector('#tmrbar');
  if(timerPopover?.matches?.(':popover-open')){timerPopover.hidePopover?.();return true}
  return false;
}
let lastNativeBackAt=0,lastHistoryBackAt=0;
history.replaceState({root:true},'');
// Keep an in-app history entry so Android's first back gesture is handled here.
history.pushState({app:true},'');
window.addEventListener('popstate',()=>{
  const now=Date.now();if(now-lastNativeBackAt<350){history.pushState({app:true},'');return}lastHistoryBackAt=now;
  if(closeAppOverlay()){history.pushState({app:true},'');return}
  if(q){q='';render();history.pushState({app:true},'');return}
  if(tab!=0){tab=0;render(1,-1);history.pushState({app:true},'');return}
  if(xArm)return;
  T('Нажмите «назад» ещё раз, чтобы выйти');xArm=1;setTimeout(()=>xArm=0,2200);
  history.pushState({app:true},'');
});
/* Android system-back is forwarded by the bundled Capacitor App plugin. */
window.addEventListener('edulka-native-back',e=>{
  const now=Date.now();if(now-lastHistoryBackAt<350)return;lastNativeBackAt=now;
  if(closeAppOverlay())return;
  if(q){q='';render();return}
  if(tab!=0){tab=0;render(1,-1);return}
  e.detail?.exitApp?.();
});

function cleanRecipeStep(text){return String(text||'').trim().replace(/^шаг\s*\d+\s*[:.)-]?\s*/i,'').replace(/^\d+[).:]\s+/,'').trim()}
function showDish(){
  const d=dish(cur);if(!d)return;const a=adm(),k=sv/d.b,baseServings=Math.max(1,+d.b||1);
  dlg.dataset.k='dish';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div>${pic(d,icOf(d),'big')}<h2>${esc(d.n)}</h2><div class="meta"><span class="mi">${ic('clock',14)}${d.t} мин</span><span class="mi">${ic('fire',14)}${d.k} ккал</span><span>Выход: ${baseServings} ${pl(baseServings,'порция','порции','порций')}</span>${d.ps?`<span>порция: ${esc(d.ps)}</span>`:''}<span>${esc(d.c)}</span></div><div class="tags">${tags(d)}</div>
  ${a?`<div class="calc"><b>Состав на ${sv} ${pl(sv,'порцию','порции','порций')}${sv>1?` · ${d.k*sv} ккал`:''}</b><div class="st"><button class="rp" data-a="sv" data-id="-1" aria-label="Меньше">${ic('rem',18)}</button><b class="rb"><span>${sv}</span></b><button class="rp" data-a="sv" data-id="1" aria-label="Больше">${ic('add',18)}</button></div></div>`:''}<h3 style="margin:16px 0 8px">Состав</h3>${a?ingT(P(d),k):`<div class="tags">${P(d).map(i=>`<span>${esc(i.n)}</span>`).join('')}</div>`}
  ${a?`<h3 style="margin:16px 0 8px">Рецепт</h3><ol class="steps">${d.st.split('|').map(s=>`<li>${esc(cleanRecipeStep(s))}</li>`).join('')}</ol>`:''}<div class="row end">${a?`<button class="btn2 rp" data-a="edit" data-id="${d.id}" aria-label="Изменить">${ic('edit',20)}</button><button class="btn2 rp" data-a="del" data-id="${d.id}" aria-label="Удалить">${ic('del',20)}</button><button class="btn2 rp" data-a="plquick" data-id="${d.id}">${ic('cal',18)}В план</button>`:''}<button class="btn rp" data-a="tocart" data-id="${d.id}">${ic('cart',20)}<span>В корзину</span></button></div></div>`;
  openD(dlg);hydrateImgs(dlg);
}

/* умная система: таймеры из шагов и «связанные» продукты-основы для блюда */
function dishTimers(d){return (d.ing||'').split(/\n|;|,(?!\d)/).map(s=>{const m=s.match(/(\d+(?:[.,]\d+)?)\s*(г|мл|шт)\b/i);return m?{q:parseFloat(String(m[1]).replace(',','.')),u:m[2].toLowerCase()}:null}).filter(Boolean)}
function suggestBase(d){
  const all=[...new Set(P(d).filter(i=>i.q).map(i=>i.n))];
  if(!all.length)return[];
  const main=all[0];
  const have0=FR().find(f=>foodCanSatisfy(f.n,main));
  return all.slice(0,3).map(n=>({n:foodCanonicalName(n),q:have0&&foodCanSatisfy(have0.n,n)?have0.q:0,u:(P(d).find(i=>foodKey(i.n)==foodKey(n))||{}).u||''}));
}
/* ---- умная вставка рецепта: текст из заметок/интернета -> состав и шаги ----
   Отличия от прежнего парсера:
   • количество может стоять и перед продуктом («500 мл молока»), и после («Мука 500 г»)
   • единицы: г/гр/кг/мл/л/шт/ст.л./ч.л./зуб./щеп./стакан/по вкусу/долька/пучок
   • дроби (1/2, ½) и диапазоны (1–2) понимаются и превращаются в число
   • строки без количества НЕ становятся «по вкусу», если это похоже на инструкцию
   • длинные абзацы и предложения уходят в шаги, а не в таблицу продуктов
   • в одном абзаце могут быть и продукты, и инструкция — строка режется по предложениям
*/
function parseRecipe(text){
  const FRAC=/\d+\s*\/\s*\d+|½|¼|¾|⅓|⅔/g;
  const frac=s=>String(s).replace(/(\d+)\s*(\d+)\s*\/\s*(\d+)/g,(_,w,a,b)=>String(+(+w+(+a/+b)).toFixed(2))).replace(/(\d+)\s*([½¼¾⅓⅔])/g,(_,w,f)=>String(+(+w+({'½':.5,'¼':.25,'¾':.75,'⅓':.33,'⅔':.67}[f])).toFixed(2))).replace(/(\d+)\s*\/\s*(\d+)/g,(_,a,b)=>String(+(((+a)/(+b)).toFixed(2)))).replace(/½/g,'0.5').replace(/¼/g,'0.25').replace(/¾/g,'0.75').replace(/⅓/g,'0.33').replace(/⅔/g,'0.67');
  const U='(?:кг|гр|г|грамм(?:ов|а)?|мл|литр(?:а|ов)?|л|штук[иа]?|шт|ст\\.?\\s*л\\.?|столов(?:ая|ые)\\s+ложк[аи]?|ч\\.?\\s*л\\.?|чайн(?:ая|ые)\\s+ложк[аи]?|зубчик(?:а|ов)?|зуб\\.?|щепотк[аи]?|щеп\\.?|стакан(?:а|ов)?|дольк[аи]?|пуч(?:ок|ка|ков)?|банк[аи]?|упаковк[аи]?|кус(?:ок|ка|ков)?|веточк[аи]?|лист(?:а|ов|ьев)?|ломтик(?:а|ов)?)';
  const reBefore=new RegExp('^(\\d+(?:[.,]\\d+)?)(?:\\s*[-–—]\\s*(\\d+(?:[.,]\\d+)?))?\\s*('+U+')?\\.?\\s+(.+)$','i');
  const reAfter=new RegExp('^(.+?)\\s+(\\d+(?:[.,]\\d+)?)(?:\\s*[-–—]\\s*(\\d+(?:[.,]\\d+)?))?\\s*('+U+')?\\.?\\s*$','i');
  const reQty=new RegExp('(?:^|\\s)(\\d+(?:[.,]\\d+)?)(?:\\s*[-–—]\\s*(\\d+(?:[.,]\\d+)?))?\\s*'+U+'\\.?(?=[\\s.,;)]|$)','i');
  const VERB=/^(смеш|взбей|взбить|нарез|нарезать|обжар|обжарить|варить|отварить|туш|запек|запечь|добав|вылож|посол|поперч|перемеш|довед|сними|снять|подава|подать|сформ|разогрей|разогреть|просей|растоп|очист|помой|промой|закипят|вскипят|залей|налей|полож|убав|прибав|накрой|дай|остав|постав|жарь|пеки|мешай|готовь|соедин|распредел|смажь|приправ|украс|охлад|остудить|протри|раздел|раскат|заверн|слегка|затем|после|теперь|когда|пока|чтобы|если|взять|возьмите|влейте|замесите|смешайте|добавьте|выложите|обжарьте|тушите|варите|доведите|подавайте)/i;
  const ING_HEAD=/^(состав|ингредиент|продукты|нам понадоб|понадобит|для этого|что нужно|что понадобит)/i;
  const STEP_HEAD=/^(приготовлен|инструкц|шаги|способ|как готов|процесс)/i;
  const HEAD_JUNK=/^(продукт|наименование|количество|кол-во|№)$/i;
  const titleCase=s=>s&&s.split(/\s+/).every(w=>/^[А-ЯЁA-Z]/.test(w)||!w);
  const clean=s=>s.replace(/^[\s•·*\-–—]+/,'').replace(/^\(?\d+[).:]\s+/,'').replace(/^\d+\)\s+/,'').replace(/\s+/g,' ').trim();
  const normUnit=u=>{
    if(!u)return'';
    const x=u.toLowerCase().replace(/\./g,' ').replace(/\s+/g,' ').trim();
    if(/^(г|гр|грамм|грамма|граммов)$/.test(x))return'г';
    if(/^(мл|л|литр|литра|литров)$/.test(x))return /^(л|литр)/.test(x)?'л':'мл';
    if(/^кг$/.test(x))return'кг';
    if(/^(шт|штук|штуки|штука)$/.test(x))return'шт';
    if(/^(ст л|столов|столовая|столовые)/.test(x))return'ст. л.';
    if(/^(ч л|чайн)/.test(x))return'ч. л.';
    if(/^зуб/.test(x))return'зуб.';
    if(/^щеп/.test(x))return'щеп.';
    return x.replace(/\s+/g,' ');
  };
  const toNum=s=>{const parts=String(s).split(/[-–—]/),value=parts[0].replace(',','.');return value.split('+').reduce((sum,n)=>sum+(parseFloat(n)||0),0)||0};
  // «800 г» → одно число: диапазоны берём по нижней границе, чтобы не плодить лишние порции
  const asIngredient=(raw)=>{
    let L=frac(raw);
    L=L.replace(/\s+[-–—]\s+(?=\d)/g,' ');
    L=L.replace(/^.*?(?:возьмите|возьми|понадобится|понадобятся|нужно|нужны|берите|берём|берем)\s+/i,'');
    L=L.replace(/\s+(и|или|а|плюс)\s*$/i,'');
    let qty=0,unit='',name='';
    let m=L.match(reBefore);
    if(m){qty=toNum(m[1]);unit=normUnit(m[3]);name=(m[4]||'').trim()}
    else{
      m=L.match(reAfter);
      if(m){name=(m[1]||'').trim();qty=toNum(m[2]);unit=normUnit(m[4])}
    }
    // «масла плюс немного масла …» — берём вариант до «плюс/или», это продукт, а не совет
    if(/\b(плюс|немного|для смазывания|по желанию|для подачи)\b/i.test(name)&&name.split(/\s+/).length>4){
      const cut=name.split(/\s+(?:плюс|или|либо)\s+/i)[0].trim();
      if(cut&&cut.split(/\s+/).length<=4)name=cut;else return null;
    }
    if(!m||!name||!qty)return null;
    name=name.replace(/^[-–—\s]+|[-–—\s]+$/g,'').replace(/\s{2,}/g,' ');
    // «растительного или растопленного сливочного масла плюс …» → берём вариант до «или/плюс»
    name=name.split(/\s+(?:или|плюс|либо)\s+/i)[0].trim();
    if(!name||name.split(/\s+/).length>7)return null;
    let extra='';
    if(/\bпо вкусу\b/i.test(name)){name=name.replace(/\bпо вкусу\b/gi,'').trim();extra=' по вкусу'}
    if(!name)return null;
    if(!unit&&/^(яйц|яблок|лук|морков|картоф|помидор|огурец|зубчик|банан|лимон|апельсин|перц|лавров|кабач|баклажан)/i.test(name))unit='шт';
    return name+' '+qty+(unit?' '+unit:'')+extra;
  };
  // строка-продукт без количества: «соль», «перец чёрный молотый»
  const bareIng=s=>{
    const L=frac(s).replace(/\s+(и|или)\s*$/i,'').trim();
    if(!L||L.split(/\s+/).length>3||reQty.test(L)||VERB.test(L)||/[.!?]/.test(L))return null;
    if(/^(соль|перец|сахар|мука|вода|масло|специи|приправ|сода|разрыхлител|ванил|корица)/i.test(L))
      return /по вкусу/i.test(L)?L.replace(/\s+/g,' ').trim():L+' по вкусу';
    return null;
  };
  const pp=textParts=>{
    // делим по заголовкам и предложениям; продукты в строке через запятую держим вместе
    const raw=String(textParts||'').replace(/\r/g,'').split(/\n+/).flatMap(line=>line.split(/(?<!^)\s+(?=\d+[).:]\s+)/)).map(line=>({line:clean(line),numbered:/^\s*\d+[).:]\s+/.test(line)})).filter(x=>x.line);
    const out=[];
    for(const entry of raw){
      const ln=entry.line;
      if(ING_HEAD.test(ln)){out.push({head:'ing'});continue}
      if(STEP_HEAD.test(ln)){out.push({head:'st'});continue}
      if(HEAD_JUNK.test(ln)||/^(продукт|количество)\b.*(продукт|количество)/i.test(ln))continue;
      if(entry.numbered){out.push({line:ln,numbered:true});continue}
      // «… масла, соль и сахар …»: режем по запятым, если каждая часть выглядит как продукт/количество
      const commaParts=ln.split(/,(?![^()]*\))/).map(x=>x.trim()).filter(Boolean);
      if(commaParts.length>1&&commaParts.every(p=>/(?:^|\s)\d/.test(frac(p))||/по вкусу/i.test(p)||p.split(/\s+/).length<=3)){
        commaParts.forEach(p=>out.push({line:p}));continue;
      }
      const parts=ln.split(/[;,](?![^()]*\))/).map(x=>x.trim()).filter(Boolean);
      if(parts.length>1&&parts.filter(p=>/(?:^|\s)\d/.test(frac(p))).length>=Math.ceil(parts.length/2)){
        parts.forEach(p=>out.push({line:p}));continue;
      }
      if(/[.!?]\s+[А-ЯЁA-Z]/.test(ln)&&ln.length>24){
        const sents=ln.split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z])/);
        // если первая «фраза» всё ещё начинается с количества — это продукт, режем только её хвост
        const firstQ=/^\d/.test(sents[0])&&reQty.test(frac(sents[0]));
        if(firstQ){out.push({line:ln.split(/\.\s+(?=[А-ЯЁA-Z])/)[0]});ln.split(/\.\s+(?=[А-ЯЁA-Z])/).slice(1).forEach(x=>out.push({line:x}));continue}
        sents.forEach(sn=>out.push({line:sn}));continue;
      }
      out.push({line:ln,numbered:entry.numbered});
    }
    return out;
  };
  const ing=[],steps=[];let mode='';
  // «2 ст. л. масла плюс немного масла для смазывания» — это одна фраза-продукт, а не шаг
  const ingLine=/^(?:\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?)\s*(?:' + U + ')?\s+[а-яёa-z]+(?:\s+[а-яёa-z]+){0,3}/i;
  for(const u of pp(text)){
    if(u.head){mode=u.head;continue}
    let ln=u.line;
    const numbered=!!u.numbered||/^(?:\d+[).:]|шаг\s*\d+)/i.test(ln);
    const body=ln.replace(/^шаг\s*\d+[:.\s-]*/i,'');
    const verbStart=VERB.test(body);
    const longStep=body.length>64||(/[.!?]/.test(body)&&body.split(/\s+/).length>8);
    const cand=asIngredient(body);
    const bare=bareIng(body);
    const hasQty=reQty.test(frac(body));
    if(mode==='st'){steps.push((numbered?'\u0001':'')+body);continue}
    const startsQty=/^\d/.test(body);
    if(cand&&!verbStart&&(!longStep||startsQty)){ing.push(cand);continue}
    if(bare&&!verbStart){ing.push(bare);continue}
    if(mode==='ing'&&hasQty&&!verbStart&&!longStep){ing.push(body);continue}
    if(mode!=='st'&&/^\d/.test(body)&&reQty.test(frac(body))&&!numbered){ing.push(body.trim());continue}
    if(mode==='ing'&&!numbered&&!verbStart&&!longStep&&body.split(/\s+/).length<=7){ing.push(body.replace(/\s*[-–—].*$/,'').trim()||body);continue}
    // иначе это шаг
    if(verbStart||longStep||numbered||mode==='ing'){mode='st';steps.push((numbered?'\u0001':'')+body);continue}
    if(titleCase(body)&&body.split(/\s+/).length<=2)continue;   // «Блины» — заголовок
    steps.push(body);
  }
  const merged=[];
  for(let st of steps){
    const forceNew=st.charCodeAt(0)===1;if(forceNew)st=st.slice(1);
    if(!st||HEAD_JUNK.test(st))continue;
    if(merged.length&&!forceNew&&(/^[а-яё]/.test(st)||/^(чтобы|если|когда|пока|затем|потом|после|далее|и|а|но)\b/i.test(st)))merged[merged.length-1]+=' '+st;
    else merged.push(st);
  }
  const uniq=[...new Set(ing.map(x=>x.replace(/\s*[–—-]\s*по\s+вкусу\s*$/i,'').replace(/\s{2,}/g,' ').trim()).filter(Boolean))];
  return{ing:uniq.join(','),steps:merged.map(x=>x.trim()).filter(Boolean).join('|')};
}
function recipePlain(value){
  const doc=new DOMParser().parseFromString(String(value??''),'text/html');
  return(doc.body?.textContent||'').replace(/\s+/g,' ').trim();
}
function schemaRecipe(data){
  const seen=new Set(),stack=[data];
  while(stack.length){
    const item=stack.shift();if(!item||typeof item!=='object'||seen.has(item))continue;seen.add(item);
    const types=Array.isArray(item['@type'])?item['@type']:[item['@type']];
    if(types.some(x=>String(x||'').split(/[\/#]/).pop().toLowerCase()==='recipe'))return item;
    if(Array.isArray(item))stack.push(...item);else stack.push(...Object.values(item));
  }
  return null;
}
function recipeDuration(value){
  const s=String(value||'').trim();if(!s)return 0;
  const iso=s.match(/^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if(iso)return Math.round((+(iso[1]||0)*60)+ +(iso[2]||0)+(+(iso[3]||0))/60);
  const h=s.match(/(\d+(?:[.,]\d+)?)\s*(?:ч(?:ас(?:а|ов)?)?|hours?)/i),m=s.match(/(\d+(?:[.,]\d+)?)\s*(?:мин(?:ут(?:ы|у)?)?|minutes?)/i);
  return Math.round((h?+h[1].replace(',','.')*60:0)+(m?+m[1].replace(',','.'):0))||(+s.match(/\d+/)?.[0]||0);
}
function recipeStringList(value){
  const out=[];
  const walk=v=>{
    if(v==null)return;
    if(typeof v==='string'||typeof v==='number'){const s=recipePlain(v);if(s)out.push(s);return}
    if(Array.isArray(v)){v.forEach(walk);return}
    if(typeof v==='object'){
      if(v.itemListElement){walk(v.itemListElement);return}
      if(v.text||v.name){const s=recipePlain(v.text||v.name);if(s)out.push(s)}
      else if(v.description)walk(v.description);
    }
  };
  walk(value);return [...new Set(out)];
}
function recipeImageUrl(value,base){
  const first=Array.isArray(value)?value[0]:value;
  const raw=typeof first==='string'?first:first?.url||first?.contentUrl||first?.thumbnailUrl||'';if(!raw)return'';
  try{const u=new URL(raw,base||location.href);return /^https?:$/.test(u.protocol)?u.href:''}catch(e){return''}
}
function parseRecipeHtml(html,url){
  const pageUrl=(()=>{try{return new URL(url||location.href,location.href).href}catch(e){return location.href}})();
  const doc=new DOMParser().parseFromString(String(html||''),'text/html');let recipe=null;
  for(const node of doc.querySelectorAll('script[type="application/ld+json"]')){
    try{recipe=schemaRecipe(JSON.parse(node.textContent||''));if(recipe)break}catch(e){}
  }
  const meta=(q)=>{const e=doc.querySelector(q);return e?.getAttribute('content')||e?.getAttribute('datetime')||e?.textContent||''};
  const name=recipePlain(recipe?.name||meta('meta[property="og:title"]')||meta('meta[name="twitter:title"]')||doc.title||'');
  const ingredients=recipe?recipeStringList(recipe.recipeIngredient):[...doc.querySelectorAll('[itemprop="recipeIngredient"],.recipe-ingredient,li[class*="ingredient"]')].map(e=>recipePlain(e.textContent)).filter(Boolean);
  const steps=recipe?recipeStringList(recipe.recipeInstructions):[...doc.querySelectorAll('[itemprop="recipeInstructions"],.recipe-instruction,.recipe-step,li[class*="instruction"],li[class*="step"]')].map(e=>recipePlain(e.textContent)).filter(Boolean);
  const unique=x=>[...new Set(x.map(s=>s.trim()).filter(Boolean))];
  const ing=unique(ingredients.flatMap(line=>{const parsed=parseRecipe(`Состав:\n${line}`).ing;return parsed?splitIng(parsed):[line]})),st=unique(steps);
  const img=recipeImageUrl(recipe?.image,pageUrl)||recipeImageUrl(meta('meta[property="og:image"]')||meta('meta[name="twitter:image"]'),pageUrl);
  const cookTime=recipeDuration(recipe?.cookTime||meta('[itemprop="cookTime"]'));
  const prepTime=recipeDuration(recipe?.prepTime||meta('[itemprop="prepTime"]'));
  const totalTime=recipeDuration(recipe?.totalTime||meta('[itemprop="totalTime"]'))||(cookTime+prepTime);
  const yieldText=recipePlain(recipe?.recipeYield||'');
  const servings=+(yieldText.match(/\d+(?:[.,]\d+)?/)||[])[0]?.replace(',','.')||0;
  const calories=+(recipePlain(recipe?.nutrition?.calories||'').match(/\d+(?:[.,]\d+)?/)||[])[0]?.replace(',','.')||0;
  const canonicalRaw=doc.querySelector('link[rel="canonical"]')?.getAttribute('href')||'';
  let canonical=pageUrl;try{if(canonicalRaw)canonical=new URL(canonicalRaw,pageUrl).href}catch(e){}
  return{name,ingredients:ing,steps:st,image:img,minutes:totalTime,servings:servings||0,calories:calories||0,url:canonical};
}
/* ============ Редактор блюда (M3: вкладки, outlined-поля, форма-фигура, перетаскивание фото) ============ */
const BG_OPTS=[['#FFFFFF','Белый'],['#FBF8FF','Фарфор'],['#F5F0E8','Овсяный'],['#FCE4EC','Розовая пудра'],['#E3F2FD','Небо']];
const PHOTO_PALETTE=[['Поверхности',[['#FFFFFF','Белый'],['#FBF8FF','Фарфор'],['#F1ECF7','Лаванда'],['#F5F0E8','Овсяный'],['#EAE7EF','Дымка'],['#E5E1EA','Камень']]],['Тёплые',[['#FCE4EC','Розовая пудра'],['#F8BBD0','Роза'],['#FBE9E7','Персик'],['#FFCCBC','Коралл'],['#FFF3E0','Абрикос']]],['Холодные',[['#EDE7F6','Сирень'],['#D1C4E9','Аметист'],['#E3F2FD','Небо'],['#BBDEFB','Лазурь'],['#E0F2F1','Мята']]],['Природные и тёмные',[['#F1F8E9','Фисташка'],['#DCEDC8','Шалфей'],['#FFF9C4','Ваниль'],['#263238','Графит'],['#25243A','Ночь']]]];
let photoPaletteOpen=false,photoValue=100,photoHueValue=0,photoSatValue=0,photoColorFrame=0,imgPaintFrame=0;
const colorHsv=hex=>{const n=String(hex||'#FFFFFF').replace('#',''),r=parseInt(n.slice(0,2),16)/255,g=parseInt(n.slice(2,4),16)/255,b=parseInt(n.slice(4,6),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0,s=0;if(d){s=mx?d/mx:0;h=mx===r?60*(((g-b)/d)%6):mx===g?60*((b-r)/d+2):60*((r-g)/d+4);if(h<0)h+=360}return{h:Math.round(h),s:Math.round(s*100),v:Math.max(18,Math.round(mx*100))}};
const photoHex=(h,s,v=photoValue)=>{const c=v/100*s/100,x=c*(1-Math.abs((h/60)%2-1)),m=v/100-c,[r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return '#'+[r,g,b].map(q=>Math.round((q+m)*255).toString(16).padStart(2,'0')).join('').toUpperCase()};
const photoControls=()=>{const hasColor=/^#[0-9a-f]{6}$/i.test(IM.bg),seed=hasColor?IM.bg:photoHex(180,50,100),{h,s,v}=hasColor?colorHsv(seed):{h:180,s:50,v:100};photoValue=v;photoHueValue=h;photoSatValue=s;const current=seed;return `<div class="photo-inline-panel ${photoPaletteOpen?'is-open':''}" id="photoInlinePanel" aria-hidden="${!photoPaletteOpen}"><div class="photo-inline-ranges"><label><span>Оттенок</span><input id="photoHue" class="photo-inline-range photo-hue-range" type="range" min="0" max="360" value="${h}" aria-label="Оттенок" style="--thumb:${photoHex(h,100,v)}"></label><label><span>Насыщенность</span><input id="photoSat" class="photo-inline-range photo-sat-range" type="range" min="0" max="100" value="${s}" aria-label="Насыщенность" style="--thumb:${current};--sat-gradient:linear-gradient(90deg,${photoHex(h,0,v)},${photoHex(h,100,v)})"></label></div></div>`};
const FIGS=[['m0','Круг'],['m1','Цветок'],['m2','Клякса'],['m3','Волна'],['m4','Скруглённый']];
const mf=(id,lbl,inner,plain)=>`<div class="md-field"${plain?' style="margin-top:10px"':''}><label for="${id}">${lbl}</label>${inner}</div>`;
const pickMenu=(id,val,opts,cls='')=>{const rows=Array.isArray(opts)?opts.filter(o=>Array.isArray(o)&&o.length>1):[],selected=rows.find(o=>String(o[0])===String(val))||rows[0]||['','Не выбрано'];return`<input type="hidden" id="${id}" value="${esc(val)}"><details class="pick-menu ${cls}"><summary><span>${esc(selected[1]||'Не выбрано')}</span><i aria-hidden="true"></i></summary><div class="pick-options">${rows.map(([v,t])=>`<button type="button" class="pick-option ${String(v)===String(val)?'on':''}" data-a="pickOpt" data-id="${esc(id)}|${esc(v)}">${esc(t||'—')}</button>`).join('')}</div></details>`};
const pickField=(id,lbl,val,opts)=>mf(id,lbl,pickMenu(id,val,opts));
const mdTabs=()=>`<div class="md-tabs" role="tablist" aria-label="Разделы"><button type="button" role="tab" aria-selected="true" data-a="mtab" data-id="0">Основное</button><button type="button" role="tab" aria-selected="false" data-a="mtab" data-id="1">Состав</button><button type="button" role="tab" aria-selected="false" data-a="mtab" data-id="2">Фото и форма</button></div>`;
const isUrlPhoto=u=>!!u&&(isRef(u)||/^https?:|^data:image\//.test(u));
/* кружки цвета фона: M3-свотчи */
const bgRowFn=()=>`<div class="md-color">${BG_OPTS.map(([c,n])=>`<button type="button" class="bg-sw ${IM.bg==c?'on':''}" data-a="ibg" data-id="${c}" title="${n}" aria-label="${n}" style="background:${c}">${IM.bg==c?ic('check',16,2.2):''}</button>`).join('')}<button type="button" class="bg-custom" data-a="ibgMore" title="Настроить цвет" aria-label="Настроить цвет" aria-expanded="${photoPaletteOpen}" aria-controls="photoInlinePanel">${ic('palette',16)}</button><span class="bg-current-color" aria-label="Текущий цвет фона" style="background:${/^#[0-9a-f]{6}$/i.test(IM.bg)?IM.bg:photoHex(180,50,100)}"></span></div>${photoControls()}`;
const figRowFn=()=>`<div class="fig-row">${FIGS.map(([k,lbl])=>`<button type="button" class="fig-opt ${IM.fig==k?'on':''}" data-a="ifig" data-id="${k}" title="${lbl}" aria-label="${lbl}"><span class="fig-dot ${k}"></span>${lbl}</button>`).join('')}</div>`;
const imgControls=()=>!isUrlPhoto(IM.u)?'':`<div class="md-rng"><label>Масштаб <b id="vz">${fm(IM.z)}×</b></label><input class="rng md-slider" type="range" data-in="iz" min=".5" max="4" step=".05" value="${IM.z}" style="--v:${((IM.z-.5)/3.5*100).toFixed(1)}%"></div><div class="md-rng"><label>Положение по горизонтали</label><input class="rng md-slider" type="range" data-in="ix" data-centered="true" min="-50" max="50" step="1" value="${IM.x}" style="--v:${IM.x+50}%;--fill-start:${Math.min(50,IM.x+50)}%;--fill-end:${Math.max(50,IM.x+50)}%"></div><div class="md-rng"><label>Положение по вертикали</label><input class="rng md-slider" type="range" data-in="iy" data-centered="true" min="-50" max="50" step="1" value="${IM.y}" style="--v:${IM.y+50}%;--fill-start:${Math.min(50,IM.y+50)}%;--fill-end:${Math.max(50,IM.y+50)}%"></div>`;
function refreshBgPalette(syncSliders=false){const row=$('.md-color'),panel=$('#photoInlinePanel'),btn=$('.bg-custom'),dot=$('.bg-current-color');if(!panel||!row)return;panel.classList.toggle('is-open',photoPaletteOpen);panel.setAttribute('aria-hidden',String(!photoPaletteOpen));btn?.setAttribute('aria-expanded',String(photoPaletteOpen));if(dot)dot.style.background=/^#[0-9a-f]{6}$/i.test(IM.bg)?IM.bg:photoHex(180,50,100);row.querySelectorAll('.bg-sw').forEach(b=>{const on=b.dataset.id===IM.bg;b.classList.toggle('on',on);b.innerHTML=on?ic('check',16,2.2):''});const hue=$('#photoHue'),sat=$('#photoSat');if(syncSliders&&/^#[0-9a-f]{6}$/i.test(IM.bg)){const parsed=colorHsv(IM.bg);photoHueValue=parsed.h;photoSatValue=parsed.s;photoValue=parsed.v;if(hue&&sat){hue.value=photoHueValue;sat.value=photoSatValue}}else if(hue&&sat){photoHueValue=+hue.value;photoSatValue=+sat.value}if(hue&&sat){const color=/^#[0-9a-f]{6}$/i.test(IM.bg)?IM.bg:'#FFFFFF';hue.style.setProperty('--thumb',photoHex(photoHueValue,100,photoValue));sat.style.setProperty('--thumb',color);sat.style.setProperty('--sat-gradient',`linear-gradient(90deg,${photoHex(photoHueValue,0,photoValue)},${photoHex(photoHueValue,100,photoValue)})`)}}
function updatePhotoColor(){const hue=$('#photoHue'),sat=$('#photoSat');if(!hue||!sat)return;photoHueValue=+hue.value;photoSatValue=+sat.value;IM.bg=photoHex(photoHueValue,photoSatValue);dlg._dirty=true;if(photoColorFrame)return;photoColorFrame=requestAnimationFrame(()=>{photoColorFrame=0;const color=IM.bg,h=photoHueValue,s=photoSatValue;hue.style.setProperty('--thumb',photoHex(h,100,photoValue));sat.style.setProperty('--thumb',color);sat.style.setProperty('--sat-gradient',`linear-gradient(90deg,${photoHex(h,0,photoValue)},${photoHex(h,100,photoValue)})`);const dot=$('.bg-current-color');if(dot)dot.style.background=color;const fig=$('#prev_fig'),slot=$('#prev_card .pv-ic-slot');if(fig)fig.style.background=color;if(slot)slot.style.background=color;const row=$('.md-color');row?.querySelectorAll('.bg-sw').forEach(b=>{const on=b.dataset.id===color;if(b.classList.contains('on')!==on){b.classList.toggle('on',on);b.innerHTML=on?ic('check',16,2.2):''}})})}
const ied=()=>`<div class="md-pick"><div class="pv-cap">Фон за фигурой</div>${bgRowFn()}</div>`;
let previewEpoch=0;
function prev(){
  const ticket=++previewEpoch,pf=$('#prev_fig'),pk=$('#prev_card');
  const curIc=IM.ic||(cur&&dish(cur)?icOf(dish(cur)):'');
  const ref=IM.u,src=isRef(ref)?(IMGC[ref.slice(5)]||''):ref;
  const clearBtn=$('#previewPhotoRemove');if(clearBtn)clearBtn.hidden=!isUrlPhoto(IM.u)
  const pc=$('#prev_card');
  if(pc){const product=dlg.dataset.k==='fform';pc.style.background='';pc.classList.toggle('is-product',product);pc.classList.toggle('hasimg',!!isUrlPhoto(IM.u));const nm=$('#pvDishName'),meta=pc.querySelector('.pv-card-meta'),cap=$('.pv-card-label .pv-cap');if(cap)cap.textContent=product?'Карточка продукта':'Карточка блюда';if(nm)nm.textContent=product?($('#pn')?.value.trim()||'Название продукта'):($('#fn')?.value.trim()||'Название блюда');if(meta)meta.textContent=product?`${fm(+$('#pq')?.value||0)} ${$('#pu')?.value||'г'}`:`${fm(+$('#ft')?.value||30)} мин · ${fm(+$('#fk')?.value||300)} ккал`}
  [pf].forEach((p,idx)=>{
    if(!p)return;
    p.style.background=IM.bg&&IM.bg!=='transparent'?IM.bg:(isUrlPhoto(IM.u)?'transparent':'');
    p.className=p.className.replace(/\bm[0-4]\b/g,'').trim()+' '+(IM.fig||'m2');
    p.classList.toggle('hasimg',!!isUrlPhoto(IM.u));
    p.classList.toggle('alpha-preview',!!isUrlPhoto(IM.u)&&(!IM.bg||IM.bg==='transparent'));
    p.innerHTML=isUrlPhoto(IM.u)
      ?`<img src="${esc(src)}" alt="" ${src?'':'hidden'} style="${imgSt(IM)}" onload="this.hidden=false;this.closest('.md-pv-fig')?.classList.add('hasimg')" onerror="this.hidden=true;this.closest('.md-pv-fig')?.classList.add('photo-error')">`
      :`<span class="pv-ic">${fs(curIc||'bowl-spoon',idx==0?40:26)}</span>`;
    p.classList.toggle('photo-error',false);
  });
  if(pk){
    const slot=pk.querySelector('.pv-ic-slot');
    if(slot){
      slot.innerHTML=isUrlPhoto(IM.u)?`<img src="${esc(src)}" alt="" ${src?'':'hidden'} style="${imgSt(IM)}" onload="this.hidden=false" onerror="this.hidden=true">`:fs(curIc||'bowl-spoon',24);
      slot.style.background=IM.bg&&IM.bg!=='transparent'?IM.bg:(isUrlPhoto(IM.u)?'transparent':'');slot.classList.toggle('hasimg',isUrlPhoto(IM.u));slot.classList.toggle('alpha-preview',!!isUrlPhoto(IM.u)&&(!IM.bg||IM.bg==='transparent'));
    }
  }
  if(isRef(ref)&&!src){resolveImg(ref).then(url=>{if(ticket!==previewEpoch||IM.u!==ref||!dlg.isConnected)return;['#prev_fig img','#prev_card .pv-ic-slot img'].forEach(sel=>{const image=$(sel);if(image&&url){image.src=url;image.hidden=false}})})}
  const dz=$('#ied');
  if(dz){
    if(!dz.children.length)dz.innerHTML=ied();
    else{
      $$('.bg-sw',dz).forEach(b=>{const on=b.dataset.id==(IM.bg||'');b.classList.toggle('on',on);b.innerHTML=on?ic('check',16,2.2):''});
    }
  }
  const fg=$('#figRow');if(fg)fg.innerHTML=figRowFn();
  const fsl=$('#fsearch');if(fsl){const nm=photoQuery();fsl.href=photoUrl(nm)}
}
/* Сохраняем исходный Blob без перекодирования: PNG-альфа, размер и пропорции остаются нетронутыми. */
function readImg(f,cb,fail=()=>{}){
  if(!(f instanceof Blob)||!/^image\//i.test(f.type)){fail(new Error('Выберите файл изображения'));return}
  const key=uid(),ref='@idb:'+key;
  /* Paint from the File immediately; PH.set records it in memory synchronously, then persists it to IDB. */
  const persist=PH.set(key,f);IMGC[key]=URL.createObjectURL(f);cb(ref);
  persist.catch(fail);
}
/* поиск фото: Яндекс.Картинки, запрос с «белый фон» — чтобы в кадре было блюдо, а не обои */
const photoQuery=()=>{const product=dlg.dataset.k==='fform',name=product?$('#pn')?.value:$('#fn')?.value;return String(name||'').trim()||(product?'продукт':'блюдо')};
const photoUrl=nm=>'https://yandex.ru/images/search?text='+encodeURIComponent(nm+(dlg.dataset.k==='fform'?' продукт белый фон':' готовое блюдо белый фон'));
function imgTab(){
  const has=isUrlPhoto(IM.u);
  return`<div class="md-pick img-pick-top">
      <div class="md-file">
        <button type="button" class="btn2 rp" data-a="ipick">${ic('photo',18)}<span>Из галереи</span></button>
        <button type="button" class="btn2 rp" data-a="iuPaste">${ic('link',18)}<span>Вставить ссылку</span></button>
      </div>
      <a class="btn2 rp find-photo" id="fsearch" href="${photoUrl(photoQuery())}" target="_blank" rel="noopener" data-a="findphoto">${ic('search',18)}<span>Найти фото</span></a>
      <input type="file" id="ffile" accept="image/*" class="vis-file" tabindex="-1" aria-hidden="true">
      <div id="iuWrap" class="photo-url-wrap ${has&&!isRef(IM.u)?'is-open':''}" aria-hidden="${!(has&&!isRef(IM.u))}" style="margin-top:8px">${mf('iu','Ссылка на фото',`<input id="iu" data-in="iu" type="url" inputmode="url" autocomplete="off" value="${esc(!isRef(IM.u)?(IM.u||''):'')}">`,1)}</div>
    </div>
    <div id="figRow" class="md-pick"><div class="pv-cap">Форма</div>${figRowFn()}</div>
    <div id="ied"></div>
    <div id="imgControls">${imgControls()}</div>
    <div class="md-pv" aria-live="polite">
      <div class="md-pv-head"><span class="pv-cap">Предпросмотр фото и формы</span></div>
      <div class="md-pv-row"><div class="md-pv-frame"><div class="md-pv-fig m2" id="prev_fig"></div><button type="button" class="pv-remove" id="previewPhotoRemove" data-a="iclear" aria-label="Убрать фото" title="Убрать фото" hidden>${ic('close',18)}</button></div></div>
      <div class="md-pv-head pv-card-label"><span class="pv-cap">${dlg.dataset.k==='fform'?'Карточка продукта':'Карточка блюда'}</span></div>
      <div class="pv-card" id="prev_card"><span class="pv-ic-slot"></span><div class="pv-card-copy"><b id="pvDishName">${esc(dlg.dataset.k==='fform'?($('#pn')?.value||'Название продукта'):($('#fn')?.value||'Название блюда'))}</b><span class="pv-card-meta">${dlg.dataset.k==='fform'?`${fm(+$('#pq')?.value||0)} ${$('#pu')?.value||'г'}`:`${fm(+$('#ft')?.value||30)} мин · ${fm(+$('#fk')?.value||300)} ккал`}</span><span class="pv-lines"><i></i><i></i></span></div></div>
    </div>`;
}
function form(d){
  ensureDishCategories();
  d=d||{n:'',c:S.cats[0],t:30,k:300,tg:'',ing:'',st:'',b:2,ic:'',img:'',ps:'',ibg:'',recipeUrl:''};
  const formCats=(Array.isArray(S.cats)?S.cats:[]).map(categoryLabel).filter(Boolean),selectedCategory=formCats.find(c=>categoryKey(c)===categoryKey(d.c))||formCats[0]||'Блюда';
  if(!formCats.length){formCats.push('Блюда');S.cats=formCats;save(1)}
  const scaleRecipeTime=d.timeByPortions??defaultTimeByPortions(d.c),timeMultiplier=[1,1.5,2].includes(+d.timeMultiplier)?+d.timeMultiplier:1;
  IM=imgOf(d);dlg._dirty=false;
  dlg._tags=(d.tg||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);TASTE_SEL=0;
  const m=4;
  dlg.dataset.k='form';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>${d.id?'Изменить блюдо':'Новое блюдо'}</h2>${mdTabs()}
  <div class="md-ctrl" data-tab="0">
    ${mf('fn','Название',`<input id="fn" value="${esc(d.n)}" autocomplete="off">`)}
    <div class="md-grid">
      ${pickField('fc','Категория',selectedCategory,formCats.map(c=>[c,c]))}
      ${mf('fp','Вес или объём порции',`<input id="fp" value="${esc(d.ps||'')}" placeholder="Например: 150 г на порцию">`)}
    </div>
    <div class="md-grid">
      ${mf('ft','Минут',`<input type="number" id="ft" value="${d.t}" inputmode="numeric">`)}
      ${mf('fk','Ккал',`<input type="number" id="fk" value="${d.k}" inputmode="numeric">`)}
      ${mf('fb','Порций',`<input type="number" id="fb" value="${d.b}" inputmode="numeric">`)}
    </div>
    <div class="md-field time-scale-field"><label>Как учитывать время при увеличении порций?</label><input type="hidden" id="ftb" value="${scaleRecipeTime?'portion':'fixed'}"><input type="hidden" id="ftm" value="${timeMultiplier}"><div class="time-scale-options" role="radiogroup" aria-label="Влияние количества порций на время"><div class="time-scale-card ${scaleRecipeTime?'':'selected'}"><button type="button" class="time-scale-option ${scaleRecipeTime?'':'on'}" data-a="timeScalePick" data-id="fixed" role="radio" aria-checked="${!scaleRecipeTime}"><b>Не увеличивать</b><small>Одно и то же время для любой порции</small></button></div><div class="time-scale-card has-multiplier ${scaleRecipeTime?'selected':''}"><button type="button" class="time-scale-option ${scaleRecipeTime?'on':''}" data-a="timeScalePick" data-id="portion" role="radio" aria-checked="${scaleRecipeTime}"><b>Увеличивать</b><small>Больше порций — больше ручной работы</small></button><button type="button" class="time-multiplier-cycle" data-a="timeMultiplierCycle" aria-label="Кратность роста ×${String(timeMultiplier).replace('.',',')}; нажмите для следующего шага"${scaleRecipeTime?'':' hidden'}><span id="ftmLabel">×${String(timeMultiplier).replace('.',',')}</span></button></div></div><small class="hint">Кратность задаёт скорость роста только для порций сверх базового числа. Например, 30 мин на 2 порции при ×1,5 дадут 75 мин на 4 порции.</small></div>
    <button type="button" class="btn3 rp" style="margin:4px 0 0;padding:0 12px;height:36px" data-a="calcB">${ic('scale',16)}<span>Посчитать порции из состава</span></button>
    <div class="md-field tg-field" id="tgField"><label for="fg">Вкус</label>
      <div class="tg-box"><span id="tgChips" class="tg-chips"></span><span class="tg-inp"><span class="tg-mir" aria-hidden="true"><span id="tgTyped"></span><span id="tgGhost"></span></span><input id="fg" value="" autocomplete="off" spellcheck="false" placeholder="например: сытное, острое" data-ph="например: сытное, острое"><input type="hidden" id="fgTags" value="${esc(d.tg)}"></span></div>
      <div id="tgSug" class="tg-sug" hidden></div></div>
  </div>
  <div class="md-ctrl" data-tab="1" hidden>
    <button type="button" class="btn2 rp" style="margin:0 0 4px" data-a="pasteOpen">${ic('list',18)}<span>Вставить рецепт текстом</span></button>
    <div class="md-field ingredient-editor-field"><label for="fi">Состав: продукт, количество, единица</label><div class="food-auto"><textarea id="fi" data-in="ing" rows="5" aria-label="Состав: продукт, количество, единица" placeholder="Например: мука 300 г&#10;яйца 2 шт">${esc(d.ing.replace(/,(?!\d) ?/g,'\n'))}</textarea><div class="food-suggest" id="fiSug" hidden></div></div></div>
    <div id="ingp" style="margin-top:8px">${ingT(P(d))}</div>
    <div class="md-field recipe-steps-editor-field"><label for="fs">Шаги рецепта, каждый с новой строки</label><textarea id="fs" rows="4" aria-label="Шаги рецепта, каждый с новой строки" placeholder="Например: Нарежьте овощи&#10;Обжарьте до золотистого цвета">${esc(d.st.replace(/\|/g,'\n'))}</textarea></div>
  </div>
  <div class="md-ctrl" data-tab="2" hidden>${imgTab()}</div>
  <div class="md-actions"><button class="btn3 rp" data-a="close">Отмена</button><button class="btn rp grow" data-a="save" data-id="${d.id||''}">Сохранить</button></div></div>`;
  dlg.dataset.tab='0';
  tasteRender();
  prev();
  hydrateImgs(dlg).then(()=>{const iu=$('#iu');if(iu&&!isRef(IM.u))iu.value=IM.u});
  openD(dlg);
}
function showRecipeImporter(){
  const url=$('#recipe_url')?.value?.trim()||'';dlg2.dataset.k='recipe-import';dlg2._recipeDraft=null;dlg2._recipeImportUrl='';
  dlg2.innerHTML=`<div class="dc"><div class="hd"></div><h2>Импорт рецепта</h2><div class="hint recipe-import-guide">Вставьте ссылку на рецепт — попробуем загрузить страницу и распознать состав, шаги и фото.</div><label class="l" for="recipe_import_url">Ссылка на страницу</label><div class="recipe-link-row"><input id="recipe_import_url" type="url" inputmode="url" autocomplete="url" value="${esc(url)}" placeholder="https://кухня.рф/recipes/…"><button type="button" class="btn2 rp" data-a="recipeImportFetch">Загрузить</button></div><div class="recipe-import-note">Если сайт разрешает загрузку, рецепт разберётся автоматически.</div><details class="recipe-manual"><summary>Не загрузилось? Вставить HTML вручную</summary><div class="recipe-manual-body"><label class="l" for="recipe_import_html">HTML-код страницы</label><textarea class="in" id="recipe_import_html" rows="5" placeholder="Вставьте исходный код страницы целиком"></textarea><button type="button" class="btn2 rp" data-a="recipeImportParse">Разобрать HTML</button></div></details><div class="recipe-import-error" id="recipe_import_error" role="alert" hidden></div><div class="recipe-import-preview" id="recipe_import_preview" hidden></div><div class="row end recipe-import-actions"><button class="btn3 rp" data-a="cclose">Отмена</button><button class="btn rp" data-a="recipeImportApply" hidden>Заполнить форму</button></div></div>`;
  openD(dlg2);
}
function recipeDraftFromHtml(html,url){
  const r=parseRecipeHtml(html,url);
  if(!r.ingredients.length&&!r.steps.length)throw new Error('Не удалось найти в странице ингредиенты или шаги рецепта.');
  return r;
}
function showRecipeImportPreview(r){
  const preview=$('#recipe_import_preview'),apply=$('[data-a="recipeImportApply"]',dlg2);
  dlg2._recipeDraft=r;dlg2._recipeImportUrl=r.url||$('#recipe_import_url')?.value.trim()||'';
  const err=$('#recipe_import_error');if(err)err.hidden=true;
  if(preview){preview.hidden=false;preview.innerHTML=`<b>${esc(r.name||'Название не найдено')}</b>${r.image?`<img class="recipe-preview-photo" src="${esc(r.image)}" alt="Фото рецепта">`:''}<div class="recipe-preview-grid">${r.minutes?`<span>Время: ${r.minutes} мин</span>`:''}${r.servings?`<span>Порций: ${r.servings}</span>`:''}${r.calories?`<span>Ккал: ${r.calories}</span>`:''}</div><small>Ингредиенты: ${r.ingredients.length} · Шаги: ${r.steps.length}</small><ul>${r.ingredients.slice(0,4).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${r.steps.length?`<p>${esc(r.steps[0])}</p>`:''}`}
  if(apply)apply.hidden=false;
}
async function fetchRecipePage(raw){
  let url;try{url=new URL(raw)}catch(e){throw new Error('Введите корректную ссылку на рецепт.')}
  const host=url.hostname.toLowerCase(),ip=host.replace(/^\[|\]$/g,'').split('.').map(Number),ipv4=ip.length===4&&ip.every(n=>Number.isInteger(n)&&n>=0&&n<=255),privateIp=ipv4&&(ip[0]===0||ip[0]===10||ip[0]===127||ip[0]===192&&ip[1]===168||ip[0]===172&&ip[1]>=16&&ip[1]<=31||ip[0]===169&&ip[1]===254);
  if(!/^https?:$/.test(url.protocol)||host==='localhost'||host.endsWith('.localhost')||host==='[::1]'||privateIp)throw new Error('Нужна публичная ссылка http или https.');
  const cap=window.Capacitor,native=!!cap?.isNativePlatform?.(),http=cap?.Plugins?.CapacitorHttp;
  if(native&&http?.get){
    const res=await http.get({url:url.href,headers:{Accept:'text/html,application/xhtml+xml'},responseType:'text',connectTimeout:10000,readTimeout:15000});
    if(+res.status>=400)throw new Error(`Сайт ответил кодом ${res.status}.`);
    const html=typeof res.data==='string'?res.data:(typeof res.data?.html==='string'?res.data.html:'');
    if(html){if(html.length>5_000_000)throw new Error('Страница слишком большая для импорта.');return html}
  }
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
    const res=await fetch(url.href,{mode:'cors',credentials:'omit',redirect:'follow',signal:controller.signal,headers:{Accept:'text/html,application/xhtml+xml'}});
    if(!res.ok)throw new Error(`Сайт ответил кодом ${res.status}.`);
    const html=await res.text();if(html.length>5_000_000)throw new Error('Страница слишком большая для импорта.');return html;
  }catch(e){
    if(e.name==='AbortError')throw new Error('Сайт не ответил за 15 секунд.');
    if(/Failed to fetch|NetworkError|Load failed/i.test(e.message||''))throw new Error('Браузер не получил доступ к странице (обычно это CORS). В APK поможет нативный HTTP-плагин; в веб-версии нужен небольшой серверный прокси. Можно раскрыть ручной способ ниже.');
    throw e;
  }finally{clearTimeout(timer)}
}
/* ---- Вкус: теги как на YouTube (чипы + призрачное автодополнение по Enter/клику) ---- */
const TASTE_DEF=['сытное','нежное','хрустящее','солёное','сладкое','острое','кислое','свежее','сливочное','пряное','лёгкое','диетическое','мясное','рыбное','вегетарианское','быстрое','праздничное','домашнее','ароматное','сочное','мягкое','золотистое','тёплое','холодное'];
function tastePool(){
  const set=new Set(TASTE_DEF);
  (S.dishes||[]).forEach(d=>(d.tg||'').split(',').forEach(t=>{t=t.trim().toLowerCase();if(t)set.add(t)}));
  return [...set].sort((a,b)=>a.localeCompare(b,'ru'));
}
function tasteList(){return (dlg._tags||[])}
let TASTE_SEL=0;
function tasteRender(){
  const inp=$('#fg'),chips=$('#tgChips');if(!inp||!chips)return;
  const list=tasteList();
  // чипы — только если состав изменился: новая метка не перезапускает анимацию остальных
  const sig=list.join('\u0001');
  if(chips.dataset.sig!==sig){
    chips.dataset.sig=sig;
    chips.innerHTML=list.map(t=>`<button type="button" class="tg-chip" data-a="tgdel" data-id="${esc(t)}"><span>${esc(t)}</span>${ic('close',14,2)}</button>`).join('');
  }
  const sug=$('#tgSug');
  const val=(inp.value||'');
  const tail=val.trim().toLowerCase();
  // как только в поле что-то набрано — подсказка-плейсхолдер исчезает полностью
  if(inp.placeholder){if(val.length){inp.placeholder=''}else if(inp.dataset.ph){inp.placeholder=inp.dataset.ph}}
  if(!sug)return;
  const pool=tastePool().filter(t=>!list.includes(t));
  const hits=tail?pool.filter(t=>t.startsWith(tail)&&t!==tail):pool.slice(0,8);
  if(hits.length&&document.activeElement===inp){
    if(TASTE_SEL>=hits.length)TASTE_SEL=0;
    sug.hidden=false;
    sug.innerHTML=hits.slice(0,8).map((t,i)=>`<button type="button" class="tg-opt ${i===TASTE_SEL?'on':''}" data-a="tgtake" data-id="${esc(t)}">${esc(t)}</button>`).join('');
    // «призрачное» дописывание: только хвост прямо в строке ввода, а не поверх набранного
    const g=$('#tgGhost'),ty=$('#tgTyped');
    const ghost=tail&&hits[TASTE_SEL]&&hits[TASTE_SEL].startsWith(tail)?hits[TASTE_SEL].slice(tail.length):'';
    if(ty)ty.textContent=val;
    if(g)g.textContent=ghost;
  }else{
    sug.hidden=true;const g=$('#tgGhost');if(g)g.textContent='';const ty=$('#tgTyped');if(ty)ty.textContent='';
  }
}
function tasteAdd(tag){
  const inp=$('#fg');if(!inp||!tag)return;
  const t=tag.trim().toLowerCase();
  dlg._tags=dlg._tags||[];
  if(t&&!dlg._tags.includes(t))dlg._tags.push(t);
  inp.value='';TASTE_SEL=0;dlg._dirty=true;
  const g=$('#tgGhost');if(g)g.textContent='';const ty=$('#tgTyped');if(ty)ty.textContent='';
  const sug=$('#tgSug');if(sug)sug.hidden=true;
  inp.focus();tasteRender();
}
function tasteCommit(){const inp=$('#fg');if(!inp)return;const tail=(inp.value||'').trim().toLowerCase();if(tail){tasteAdd(tail);return}inp.value='';tasteRender()}
const dbtn=x=>`<button type="button" class="in dtb rp" id="pxb" data-a="pickdate" style="padding-top:12px">${ic('cal',20)}<span>${fD(x)}</span></button><input type="hidden" id="px" value="${x}">`;
function previousFridgePhoto(name){
  const nk=foodKey(name);if(!nk)return null;
  return S.fridge.filter(x=>foodKey(x.n)===nk&&x.img).sort((a,b)=>(+b.ts||0)-(+a.ts||0))[0]||null;
}
function restoreFridgePhoto(name){
  if(!name||IM.u||dlg.dataset.k!=='fform'||dlg._fridgeEditing)return;
  const previous=previousFridgePhoto(name);if(!previous)return;
  IM=imgOf(previous);refreshImgTab();
}
function fform(id,nm){
  const f=id?FR().find(x=>x.id==id):{n:cap(nm||''),q:0,u:'г',mn:0,x:iso(7),loc:fl,img:'',ibg:''};
  if(!id&&nm){const previous=previousFridgePhoto(nm);if(previous)Object.assign(f,{img:previous.img,iz:previous.iz,ix:previous.ix,iy:previous.iy,ifit:previous.ifit,ifig:previous.ifig,ibg:previous.ibg,ic:previous.ic})}
  IM=imgOf(f);dlg._dirty=false;dlg._fridgeEditing=!!id;
  dlg.dataset.k='fform';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>${id?'Продукт':'Новый продукт'}</h2><div class="md-tabs" role="tablist" aria-label="Разделы"><button type="button" role="tab" aria-selected="true" data-a="mtab" data-id="0">Основное</button><button type="button" role="tab" aria-selected="false" data-a="mtab" data-id="2">Фото и форма</button></div>
  <div class="md-ctrl" data-tab="0">
    <div class="md-field product-name-field"><label class="pn-caption" for="pn">Название</label><div class="food-auto"><input id="pn" autocomplete="off" value="${esc(cap(f.n))}"><div class="food-suggest" id="pnSug" hidden></div></div></div>
    <div class="md-grid">
      ${mf('pq','Количество',`<input type="number" id="pq" min="0.001" step="any" value="${f.q}" inputmode="decimal">`)}
      ${pickField('pu','Ед.',f.u,['г','мл','шт'].map(u=>[u,u]))}
    </div>
    <div class="md-grid">
      <div class="food-storage"><label for="pl">Где хранится</label><input type="hidden" id="pl" value="${f.loc||'fr'}"><div class="food-loc ${(f.loc||'fr')=='fz'?'fz':'fr'}"><button type="button" class="${(f.loc||'fr')=='fr'?'on':''}" data-a="fLocSelect" data-id="fr">${ic('fridge',17)}<span>Холодильник</span></button><button type="button" class="${f.loc=='fz'?'on':''}" data-a="fLocSelect" data-id="fz">${ic('snow',17)}<span>Морозилка</span></button></div></div>
    </div>
    ${mf('pxb','Годен до',dbtn(f.x))}
  </div>
  <div class="md-ctrl" data-tab="2" hidden>${imgTab()}</div>
  <div class="md-actions">${id?`<button class="btn2 rp" data-a="fdel" data-id="${id}" aria-label="Удалить">${ic('del',20)}</button>`:''}<button class="btn3 rp" data-a="close">Отмена</button><button class="btn rp grow" data-a="fsave" data-id="${id||''}">Сохранить</button></div></div>`;
  dlg.dataset.tab='0';
  tasteRender();
  prev();
  hydrateImgs(dlg).then(()=>{const iu=$('#iu');if(iu&&!isRef(IM.u))iu.value=IM.u});
  openD(dlg);
}

function cal(){
  const{y,m,sel}=PD,off=(new Date(y,m,1).getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),td=iso(0),qk=[['Сегодня',0],['+3 дня',3],['+1 нед.',7],['+1 мес.',30],['+3 мес.',90]];
  dlg2.dataset.k='cal';
  dlg2.innerHTML=`<div class="dc"><div class="meta" style="margin:0">Годен до</div><h2>${fL(sel)}</h2><div class="cal-h"><button class="ib rp" data-a="cm" data-id="-1" aria-label="Предыдущий месяц">${ic('l')}</button><b>${MN[m]} ${y}</b><button class="ib rp" data-a="cm" data-id="1" aria-label="Следующий месяц">${ic('r')}</button></div><div class="cg">${'Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(d=>`<i>${d}</i>`).join('')}${'<span></span>'.repeat(off)}${[...Array(dim)].map((_,i)=>{const dd=`${y}-${p2(m+1)}-${p2(i+1)}`;return`<button class="cd ${dd==sel?'on':''} ${dd==td?'td':''}" data-a="cpick" data-id="${dd}">${i+1}</button>`}).join('')}</div><div class="chips" style="margin-top:8px">${qk.map(([t,d])=>`<button class="chip rp" data-a="cq" data-id="${d}">${t}</button>`).join('')}</div><div class="row end" style="margin-top:6px"><button class="btn3 rp" data-a="cclose">Отмена</button><button class="btn rp" data-a="cok">Готово</button></div></div>`;
  openD(dlg2);
}

function bform(sid){
  const s=S.shop.find(x=>x.id==sid);if(!s)return;
  const f=FR().find(x=>foodCanSatisfy(x.n,s.n));if(!f)return;
  dlg.dataset.k='';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Купил: ${esc(cap(f.n))}</h2><div class="hint">Сейчас в запасе: ${fm(f.q)} ${f.u}</div><div class="row" style="margin:0;flex-wrap:nowrap"><div style="flex:2;min-width:0"><label class="l">Сколько добавить</label><input class="in" type="number" id="bq" value="${fm(Math.max(1,f.mx-f.q))}" inputmode="decimal"></div><div style="flex:1;min-width:0"><label class="l">Ед.</label>${pickMenu('bu',f.u,['г','мл','шт'].map(u=>[u,u]))}</div></div><label class="l">Новый срок годности</label>${dbtn(iso(7))}<div class="row end"><button class="btn3 rp" data-a="close">Отмена</button><button class="btn rp" data-a="bsave" data-id="${s.id}">Пополнить</button></div></div>`;
  openD(dlg);
}

function showSum(k){
  const L=FR().filter(i=>k=='ex'?dl(i.x)<=2:isLowStock(i)).sort((a,b)=>dl(a.x)-dl(b.x));
  dlg.dataset.k=k;
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>${k=='ex'?'Скоро испортятся':'Нужно докупить'}</h2><div style="margin-top:14px">${L.map(i=>{const d=dl(i.x),w=SH().some(s=>foodCanSatisfy(s.n,i.n));return`<div class="li-wrap" style="background:var(--sch)"><div class="li" style="background:var(--s)"><div class="ci2">${ic(i.loc=='fz'?'snow':'fridge',20)}</div><div><b>${esc(cap(i.n))}</b><small>${k=='ex'?(d<0?`просрочено ${-d} дн.`:d==0?'последний день':`ещё ${d} дн.`):`осталось ${fm(i.q)} ${esc(i.u)}`} · ${i.loc=='fz'?'морозилка':'холодильник'}</small></div>${k=='lo'?(w?`<span class="hint">в списке</span>`:`<button class="chip rp" style="height:34px" data-a="sadd" data-id="${esc(cap(i.n))}">${ic('add',16)}В список</button>`):`<button class="ib rp" data-a="fopen" data-id="${i.id}" aria-label="Изменить">${ic('edit',20)}</button>`}</div></div>`}).join('')||empty('check','Всё в порядке')}</div></div>`;
  openD(dlg);hydrateImgs(dlg);
}

function showBell(animateSize=false,fromRect=null,enterKeys=[]){
  const start=animateSize&&dlg.open?(fromRect||dlg.getBoundingClientRect()):null;
  if(dlg._bellAnim){dlg._bellAnim.cancel();dlg._bellAnim=null}
  dlg.style.height='';dlg.style.width='';dlg.style.overflow='';
  if(start){dlg.style.width=start.width+'px';dlg.style.height=start.height+'px';dlg.style.overflow='hidden'}
  const all=notes(),L=all.filter(n=>!S.dis[n.k]),hid=all.length-L.length;dlg.dataset.k='bell';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><div class="rh"><h2>Уведомления</h2>${L.length?`<button class="btn3 rp" data-a="ndelall">Очистить</button>`:''}</div>${L.length?`<div class="hint" style="margin:2px 0 10px">Смахните влево или нажмите ×, чтобы скрыть</div>`:''}<div id="bell_list" style="margin-top:10px">${L.map(n=>`<div class="li-wrap" data-nk="${esc(n.k)}"><div class="li rp ${n.hot?'hot':''}" data-a="tab" data-id="${n.tab}" data-nk="${esc(n.k)}"><div class="ci2">${ic(n.ic,20)}</div><div><b>${esc(n.t)}</b><small>${esc(n.s)}</small></div><button class="ib" style="width:36px;height:36px" data-a="ndel" data-id="${esc(n.k)}" aria-label="Скрыть">${ic('close',18)}</button></div></div>`).join('')||empty('bell','Новых уведомлений нет')}</div>${hid?`<div class="row center" style="margin-top:8px"><button class="btn3 rp" data-a="nshow">Показать скрытые (${hid})</button></div>`:''}</div>`;
  openD(dlg);
  if(start){
    dlg.scrollTop=0;dlg.style.height='auto';
    const content=dlg.querySelector('.dc'),max=parseFloat(getComputedStyle(dlg).maxHeight)||Infinity;
    const target=Math.ceil(Math.min(content?.getBoundingClientRect().height||0,max));
    dlg.style.height=start.height+'px';void dlg.offsetHeight;
    const a=Math.abs(start.height-target)>1?dlg.animate?.([{height:start.height+'px'},{height:target+'px'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'}):null;
    if(a){dlg._bellAnim=a;a.onfinish=()=>{if(dlg._bellAnim!==a)return;dlg.style.height='';dlg.style.width='';dlg.style.overflow='';dlg.scrollTop=0;dlg._bellAnim=null}}
    else{dlg.style.height='';dlg.style.width='';dlg.style.overflow='';dlg.scrollTop=0}
  }
  if(enterKeys?.length){
    const keys=new Set(enterKeys);
    requestAnimationFrame(()=>$$('#bell_list .li-wrap').filter(w=>keys.has(w.dataset.nk)).forEach((w,i)=>{
      w.animate?.([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:190,delay:Math.min(i*24,120),easing:'ease-out'});
    }));
  }
}
function removeNoteAnimated(k,wrapEl,swx){
  S.dis[k]=1;save(1);chrome();
  if(wrapEl){
    if(typeof swx==='number'){wrapEl.style.setProperty('--swx',Math.min(0,swx)+'px');wrapEl.classList.add('sw')}
    wrapEl.classList.add('rm');
    setTimeout(()=>{const from=!$('#bell_list .li-wrap:not(.rm)')?dlg.getBoundingClientRect():null;wrapEl.remove();if(!$('#bell_list .li-wrap')||!$('#bell_list .li-wrap:not(.rm)'))showBell(true,from)},320);
  }
  else showBell(true);
}

/* ================= Готовка и таймеры ================= */
const stp=d=>String(d.st||'').split('|').filter(Boolean);
const TMRK=APP_CHANNEL==='beta'?'edulka_beta_tmr':'edulka_tmr';
function tmrSave(){try{localStorage.setItem(TMRK,JSON.stringify(S.tmr||null))}catch(e){};saveNow()}
function tmrLoad(){try{const v=localStorage.getItem(TMRK);S.tmr=v!==null?JSON.parse(v||'null'):(S.tmr||null);if(S.tmr&&!Array.isArray(S.tmr.ids))S.tmr=null}catch(e){S.tmr=(S.tmr&&Array.isArray(S.tmr.ids))?S.tmr:null}}
function tmrActive(){return !!(S.tmr&&(S.tmr.end>0||(S.tmr.paused&&S.tmr.left>0)))}
function tmrLeft(){const t=S.tmr;if(!t)return 0;return t.paused?Math.max(0,t.left||0):Math.max(0,(t.end||0)-Date.now())}
function tmrFmt(ms){const r=Math.max(0,Math.round(ms/1000));return`${p2(Math.floor(r/60))}:${p2(r%60)}`}
/* звук таймера: короткая трель WebAudio (без файлов) */
let AC=null;
function tmrBeep(times=3){
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    if(AC.state==='suspended')AC.resume();
    const t0=AC.currentTime;
    for(let i=0;i<times;i++){
      const o=AC.createOscillator(),g=AC.createGain(),t=t0+i*0.45;
      o.type='sine';o.frequency.setValueAtTime(880,t);o.frequency.exponentialRampToValueAtTime(1320,t+0.12);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.22,t+0.02);g.gain.exponentialRampToValueAtTime(0.001,t+0.35);
      o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+0.38);
    }
  }catch(e){}
}
function wrRing(){try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}}
function tmrBar(){
  let b=$('#tmrbar');
  if(!tmrActive()||S.tmr?.paused||dlg.open){if(b)b.hidden=true;return}
  if(!b){
    b=document.createElement('button');b.id='tmrbar';b.dataset.a='timer';b.setAttribute('popover','manual');
    b.setAttribute('aria-label','Открыть таймер');document.body.appendChild(b);
  }
  b.hidden=false;
  const pct=Math.max(0,Math.min(1,tmrLeft()/(S.tmr?.total||1)));
  const sig=[tmrFmt(tmrLeft()),S.tmr?.name||'',S.tmr?.paused?1:0].join('|');
  if(b._sig!==sig||!b.firstChild){
    b._sig=sig;
    const ring=b.querySelector('.tb-ring');
    b.innerHTML=`<span class="tb-ring">${ring?ring.innerHTML:cwRing(pct,{size:34,strokeWidth:3.5,amplitude:.85,wavelength:15,trackColor:'var(--sch)',color:'var(--p)',animated:false})}</span><span class="tb-txt"><b id="tmrBarTxt">${tmrFmt(tmrLeft())}</b><i>${esc(S.tmr.name||'Таймер')}${S.tmr.paused?' · пауза':''}</i></span><span class="tb-ic">${ic('timer',17)}</span>`;
  }
  if(b.showPopover){try{if(!b.matches(':popover-open'))b.showPopover()}catch(e){}}
}
function ensureTicker(){if(TI)return;TI=setInterval(tmrTick,250)}
function stopTicker(){if(TI){clearInterval(TI);TI=0}}
function tmrTick(){
  if(!tmrActive()){stopTicker();tmrBar();return}
  const left=tmrLeft();
  const existingBar=$('#tmrbar');if(!dlg.open&&existingBar?.hidden&&!S.tmr.paused)tmrBar();
  const bt=$('#tmrBarTxt');if(bt)bt.textContent=tmrFmt(left);
  const bb=$('#tmrbar');if(bb&&bb._sig){const bt2=$('#tmrBarTxt');if(bt2&&bt2.textContent!==tmrFmt(left)){bt2.textContent=tmrFmt(left);const ring=bb.querySelector('.tb-ring');if(ring)ring.innerHTML=cwRing(Math.max(0,Math.min(1,left/(S.tmr?.total||1))),{size:34,strokeWidth:3.5,amplitude:.85,wavelength:15,trackColor:'var(--sch)',color:'var(--p)',animated:false})}}
  if(dlg.open&&dlg.dataset.k=='cook'){
    const e=$('#tmr');if(e)e.textContent=tmrFmt(left);
    const r=$('#ctRing');if(r)cpSet(r,Math.max(0,Math.min(1,left/(S.tmr.total||1))));
    const lb=$('#ctLbl');if(lb){const want=S.tmr.paused?'пауза':(S.tmr.name||'идёт');if(lb.textContent!==want)lb.textContent=want}
  }
  if(dlg.open&&dlg.dataset.k=='tmr')timerPaint(left);
  if(!S.tmr.paused&&left<=0){
    const name=S.tmr.name||'Блюдо';S.tmr=null;tmrSave();stopTicker();tmrBar();
    T(`Таймер: ${name} — время вышло!`);tmrBeep();try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}
    if(dlg.open&&dlg.dataset.k=='tmr')showTimer();
    if(dlg.open&&dlg.dataset.k=='cook')showCook();
  }
}
/* круговой индикатор Material 3 (как «загрузка» у Гугла): трек + дуга с круглыми концами */
/* Material 3 Expressive: волнистое кольцо прогресса (порт WavyProgressIndicator) */
const CP={r:20,C:+(2*Math.PI*20).toFixed(2)};
const cpRing=(pct,cls='')=>{
  const f=Math.max(0,Math.min(1,pct));
  const big=cls.includes('cp-big'),mini=cls.includes('cp-mini'),stk=cls.includes('cp-mini-stk'),full=stk||cls.includes('cp-big-full');
  const O={size:big?216:(mini?56:120),strokeWidth:big?10:(mini?5:7),amplitude:1,wavelength:big?46:(mini?22:34),color:'var(--p)',trackColor:'var(--sch)',animated:false,fullTrack:full};
  const attrs=`data-progress="${f}"${stk?' data-settle="2.2" data-track="full"':''}`;
  return`<span class="cpw ${cls}" ${attrs} aria-hidden="true">${cwRing(f,O)}</span>`;
};
/* довод значения без перерисовки разметки: анимируем через WAVY (плавно + волна) */
function cpSet(el,pct){
  if(!el)return;
  const f=Math.max(0,Math.min(1,pct));
  const w=el.querySelector('.cpw')||el;
  const ip=el.querySelector('.cp-ind');
  if(ip){ip.style.strokeDashoffset=(CP.C*(1-f)).toFixed(1);return}
  if(w&&w.dataset.progress!==undefined){
    if(!w._cw){
      const big=w.classList.contains('cp-big'),mini=w.classList.contains('cp-mini'),stk=w.classList.contains('cp-mini-stk'),full=stk||w.classList.contains('cp-big-full');
      w._cw=WAVY.attach(w,{size:big?216:(mini?56:120),strokeWidth:big?10:(mini?5:7),amplitude:1,wavelength:big?46:(mini?22:34),waveSpeed:big?16:10,color:'var(--p)',trackColor:'var(--sch)',animated:!stk,settle:stk?2.2:0,fullTrack:full});
    }
    if(w._cw)w._cw.set(f);
  }
}
function showTimer(){
  if(dlg.open&&dlg.dataset.k==='cook')dlg._tmrReturnCook=true;
  else if(!dlg.open)dlg._tmrReturnCook=false;
  tmrSetTheme();
  const t=S.tmr,running=!!(t&&t.end>0&&!t.paused),paused=!!(t&&t.paused);
  const mins=t?Math.max(1,Math.round((t.total||6e4)/60000)):45;
  dlg.dataset.k='tmr';
  const chips=[5,10,15,25,30,45,50,60].map(m=>`<button type="button" class="chip rp ${m==mins&&!t?'on':''}" data-a="${t?'tmrAdd':'tmrPick'}" data-id="${m}">${t?'+ ':''}${m} мин</button>`).join('');
  dlg.innerHTML=`<div class="dc tmr-sheet">
    <div class="hd"></div>
    <div class="tmr-head"><h2 class="tmr-title">Таймер</h2><span class="tmr-sub">${t?esc(t.name||''):'Выберите время'}</span></div>
    <div class="tmr-ring" id="tmrRing">${cpRing(1,'cp-big')}<div class="tmr-num"><b id="tmrBig">${mins}</b><span id="tmrUnit">${pl(mins,'минута','минуты','минут')}</span><i class="tmr-sec" id="tmrSec">${t?tmrFmt(tmrLeft()):''}</i></div></div>
    <div class="tmr-end" id="tmrEnd">${ic('clock',16)}<span>${t?(paused?'Пауза':tmrEndLabel(t)):'—'}</span></div>
    <div class="tmr-chips" id="tmrChips" role="radiogroup" aria-label="Время таймера">${chips}</div>
    <div class="tmr-acts">
      <button class="btn ${running?'tonal':''} rp tmr-go${paused?' paused':''}" id="tmrGo" data-a="${running?'tmrPause':(paused?'tmrResume':'tmrStart')}">${ic(running?'pause':'play',20,2.1)}<span>${running?'Пауза':(paused?'Продолжить':'Старт')}</span></button>
      <input type="hidden" id="tmrSel" value="${mins}">
    </div>
    <div class="tmr-foot">${t?`<button class="btn3 rp" data-a="tmrReset">${ic('reset',18)}<span>Сброс</span></button>`:''}<button class="btn3 rp" data-a="tmrCollapse">${ic('collapse',18)}<span>Свернуть</span></button></div>
  </div>`;
  openD(dlg);
  tmrBar();
  timerPaint(tmrLeft(),true);
  wavyInit&&wavyInit(dlg);
  if(running&&!dlg._tmrTick){dlg._tmrTick=1;ensureTicker()}
}
function tmrEndLabel(t){
  const left=tmrLeft();if(!left&&!t.paused)return'Время вышло';
  const end=new Date(Date.now()+left);
  return`До ${p2(end.getHours())}:${p2(end.getMinutes())}`;
}
function timerPaint(left,fresh){
  const t=S.tmr;
  const ring=$('#tmrRing');
  if(!t){cpSet(ring,1);return}
  const total=t.total||Math.max(1,left);
  cpSet(ring,Math.max(0,Math.min(1,left/total)));
  const sec=Math.max(0,Math.ceil(left/1000)),m=Math.floor(sec/60),s=sec%60;
  const big=$('#tmrBig'),un=$('#tmrUnit'),e=$('#tmrEnd span');
  if(big)big.textContent=String(m);
  if(un)un.textContent=pl(Math.max(1,m),'минута','минуты','минут');
  if(e)e.textContent=t.paused?'Пауза':tmrEndLabel(t);
  const secEl=$('#tmrSec');if(secEl)secEl.textContent=`:${p2(s)}`;
  ring?.classList.toggle('done',sec<=0&&!t.paused);
  ring?.classList.toggle('paused',!!t.paused);
}
function tmrSetTheme(){
  const r=document.documentElement.style;
  r.setProperty('--tc','var(--md-sys-color-primary)');
  r.setProperty('--otc','var(--md-sys-color-on-primary)');
  r.setProperty('--tmr-bg','var(--md-sys-color-surface-container-high)');
}
function tmrStart(mins){
  const m=+($('#tmrSel')?.value||mins||45);
  const cur=dish(CK.ids?.[CK.i]);const nm=cur?cur.n:(adm()?'Готовка':'Таймер');
  S.tmr={ids:CK.ids&&CK.ids.length?[...CK.ids]:[],i:CK.i||0,s:CK.s||0,end:Date.now()+m*6e4,total:m*6e4,left:0,min:m,name:nm,ts:now()};
  tmrSave();scheduleTimerNotification();ensureTicker();tmrBar();showTimer();hap(12);
  T(`Таймер на ${m} мин запущен${S.notif?' — Android покажет уведомление по окончании':' — включите системные уведомления для сигнала в фоне'}`);
}
function tmrStartInline(mins){
  const m=+mins||25;const cur=dish(CK.ids?.[CK.i]);const nm=cur?cur.n:'Готовка';
  S.tmr={ids:CK.ids&&CK.ids.length?[...CK.ids]:[],i:CK.i||0,s:CK.s||0,end:Date.now()+m*6e4,total:m*6e4,left:0,min:m,name:nm,ts:now()};
  tmrSave();scheduleTimerNotification();ensureTicker();tmrBar();showCook();hap(12);T(`Таймер на ${m} мин запущен${S.notif?' — Android покажет уведомление по окончании':' — включите системные уведомления для сигнала в фоне'}`);wrRing();
}
function scaleIngs(d,recipes){
  return P(d).map(i=>i.q?{n:i.n,q:fm(i.q*recipes),u:i.u}:null).filter(Boolean);
}
/* продукты, которые упомянуты в тексте конкретного шага (а не все сразу) */
function stepIngs(d,stepTxt,recipes){
  const all=scaleIngs(d,recipes),suffix=/(ами|ями|ого|его|ому|ему|ыми|ими|ую|юю|ая|яя|ое|ее|ые|ие|ой|ей|ом|ем|ам|ям|ах|ях|ов|ев|ью|ия|иям|а|я|ы|и|у|ю|е|о)$/;
  const stem=w=>{let x=String(w||'').toLowerCase().replace(/ё/g,'е');if(x.length>4)x=x.replace(suffix,'');return x};
  const words=(String(stepTxt||'').toLowerCase().replace(/ё/g,'е').match(/[a-zа-я]{3,}/g)||[]).map(stem);
  if(!words.length)return[];
  return all.filter(i=>{
    const names=(String(i.n||'').toLowerCase().replace(/ё/g,'е').match(/[a-zа-я]{3,}/g)||[]).map(stem);
    return names.some(a=>words.some(b=>a===b||(Math.min(a.length,b.length)>=3&&(a.startsWith(b.slice(0,Math.min(4,b.length)))||b.startsWith(a.slice(0,Math.min(4,a.length))) ))));
  });
}
function showCook(){
  dlg._tmrReturnCook=false;
  const c=CK,id=c.ids[c.i];if(!id||!dish(id)){dlg.close&&dlg.close();return}
  const d=dish(id),L=stp(d),n=((c.orderId&&OR().find(x=>x.id==c.orderId)?.c[id])||S.cart[id]||1),tot=c.ids.reduce((a,x)=>a+stp(dish(x)).length,0),dn=c.ids.reduce((a,x,j)=>a+(j<c.i?stp(dish(x)).length:j==c.i?Math.min(stp(dish(x)).length,c.s+1):0),0),progress=tot?dn/tot:0,waveKey=c.orderId?`cook:${c.orderId}:steps`:`cook:personal:${c.startedAt||'active'}:steps`,m=(L[c.s]||'').match(/(\d+)(?:[–-]\d+)?\s*мин/),last=c.i==c.ids.length-1&&c.s==L.length-1;
  if(c.orderId){const o=OR().find(x=>x.id==c.orderId);if(o&&o.st==='cook'){const progress={dish:d.n,dishId:id,step:c.s+1,total:L.length,text:L[c.s]||''};if(JSON.stringify(o.cookStep)!==JSON.stringify(progress)){o.cookStep=progress;o.ts=now();save();if(tab===1)render()}}}
  const act=tmrActive();
  const stepTxt=(L[c.s]||'').toLowerCase();
  const ing=stepIngs(d,stepTxt,n);
  const showTmr=!!m||act;
  dlg.dataset.k='cook';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><div class="chips" data-fade-scroll>${c.ids.map((x,j)=>`<button class="chip rp ${j==c.i?'on':''}" data-a="cj" data-id="${j}">${j<c.i?ic('check',16):''}${esc(dish(x)?.n||'?')}</button>`).join('')}</div><div class="cook-progress-wave wbp-live" data-wave-key="${waveKey}" data-mode="determinate" data-progress="${progress.toFixed(4)}" data-h="14" data-sw="6" data-wl="22" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${dn}" aria-label="Пройдено ${dn} из ${tot} шагов готовки"></div>
  <div class="meta" style="margin:0">${esc(d.n)} · ${n} ${pl(n,'блюдо','блюда','блюд')}</div><div class="stepc cook-step-card"><div class="step-number"><span class="step-tag">ШАГ</span><b>${c.s+1}<small>из ${L.length}</small></b></div><div class="step-copy"><strong>${esc(L[c.s]||'')}</strong></div><div class="cook-step-art" aria-hidden="true"><i class="cook-step-ring ring-a"></i><i class="cook-step-ring ring-b"></i>${pic(d,icOf(d),'big',mOf(d))}</div></div>
  ${ing.length?`<div class="cook-ing ci-${Math.min(3,ing.length)}">${ing.map(i=>`<div class="ci-tile"><b>${i.q} ${esc(i.u)}</b><span>${esc(cap(i.n))}</span></div>`).join('')}</div>`:''}
  ${showTmr?`<div class="cook-timer" id="cookTimer">
    <div class="ct-ring" id="ctRing">${cpRing(act?Math.max(0,Math.min(1,tmrLeft()/(S.tmr?.total||1))):1,'cp-mini')}<span class="ct-clock">${ic('clock',23,1.8)}</span></div>
    <div class="ct-meta"><b id="tmr">${act?tmrFmt(tmrLeft()):'Таймер'}</b><span id="ctLbl">${act?(S.tmr.paused?'пауза':(S.tmr.name||'идёт')):('на '+(m?m[1]:S.tmrMin||25)+' мин')}</span></div>
    <div class="ct-acts">
      ${act?`<button class="ct-btn rp" id="ctMain" data-a="${S.tmr.paused?'tmrResumeInline':'tmrPauseInline'}" aria-label="${S.tmr.paused?'Продолжить':'Пауза'}">${ic(S.tmr.paused?'play':'pause',20,2)}</button>`
           :`<button class="ct-btn rp" id="ctMain" data-a="tmrInline" data-id="${m?m[1]:S.tmrMin||25}" aria-label="Запустить таймер">${ic('play',20,2)}</button>`}
      <button class="ct-btn rp" data-a="tmropen" aria-label="Открыть таймер">${ic('open',18)}</button>
    </div>
  </div>`:''}
  <details class="dt" style="background:var(--s);border-radius:18px;padding:4px 14px;margin:12px 0"><summary style="padding:10px 0;font-weight:700;cursor:pointer">Продукты на ${n} ${pl(n,'блюдо','блюда','блюд')}</summary>${ingT(P(d),n)}</details>
  <div class="cook-nav"><button class="btn2 rp cook-back" data-a="cp" ${c.i==0&&c.s==0?'disabled':''}>${ic('l',20)}<span>Назад</span></button><button class="btn rp cook-next" data-a="cn"><span>${last?(c.orderId?'Отдать заказ':'Всё готово'):c.s==L.length-1?'Следующее блюдо':'Далее'}</span>${ic('r',20)}</button></div></div>`;
  openD(dlg);hydrateImgs(dlg);wavyInit&&wavyInit(dlg);updateFadeEdges(dlg);
  if(act){ensureTicker();tmrBar()}
  if(tab===1&&!c.orderId)render();
}
function creditSkippedCookTimer(){
  const id=CK.ids?.[CK.i],timer=S.tmr;
  if(!id||!timer||timer.i!==CK.i||timer.s!==CK.s||timer.ids?.[CK.i]!==id)return;
  const step=stp(dish(id))[CK.s]||'',match=step.match(/(\d+)(?:[–-](\d+))?\s*мин/),planned=match?Number(match[1])*60000:0;
  const remaining=tmrActive()?tmrLeft():0,credit=Math.min(planned,remaining);
  if(credit>0){
    if(CK.orderId){const order=OR().find(x=>x.id==CK.orderId),key=`${id}:${CK.s}`;if(order){const keys=Array.isArray(order.cookCreditedSteps)?order.cookCreditedSteps:[];if(!keys.includes(key)){order.cookSavedMs=Math.max(0,+order.cookSavedMs||0)+credit;order.cookCreditedSteps=[...keys,key];order.ts=now();save()}}}
    else CK.savedMs=Math.max(0,+CK.savedMs||0)+credit;
  }
  S.tmr=null;tmrSave();stopTicker();tmrBar();cancelTimerNotification();
}
function cookStart(ids,orderId=null,resume=false){
  if(!ids||!ids.length){T('Сначала добавьте блюда в корзину');return}
  let i=0,s=0;
  if(orderId&&resume){
    const p=OR().find(x=>x.id==orderId)?.cookStep;
    if(p){
      const at=ids.indexOf(p.dishId);i=at>=0?at:Math.max(0,ids.findIndex(x=>dish(x)?.n===p.dish));
      const L=stp(dish(ids[i])),step=Math.max(1,Math.min(L.length,+p.step||1));
      if(step>=L.length&&i<ids.length-1){i++;s=0}else s=step-1;
    }
  }
  CK={ids:[...ids],i,s,credit:0,orderId,active:true,done:false,startedAt:Date.now(),savedMs:0};showCook();
}

/* ================= Локальные уведомления Android ================= */
const CH={id:'edulka_main',name:'Едулька'};
const NID={expiryFirst:1,expiryLast:60,timerDone:900001};
let pushChannelReady=null,sysScheduleSignature='';
async function ensurePushChannel(LN){
  if(!LN?.createChannel)return;
  if(!pushChannelReady)pushChannelReady=LN.createChannel({id:CH.id,name:CH.name,importance:5,visibility:1,vibration:true}).catch(e=>{pushChannelReady=null;throw e});
  await pushChannelReady;
}
async function cancelPendingWhere(LN,predicate){
  const pending=await LN.getPending(),notifications=(pending?.notifications||[]).filter(predicate).map(n=>({id:n.id}));
  if(notifications.length)await LN.cancel({notifications});
}
async function removeDeliveredIds(LN,ids){
  if(!LN?.getDeliveredNotifications||!LN?.removeDeliveredNotifications)return;
  const delivered=await LN.getDeliveredNotifications(),notifications=(delivered?.notifications||[]).filter(n=>ids.includes(n.id));
  if(notifications.length)await LN.removeDeliveredNotifications({notifications});
}
async function cancelTimerNotification(){
  const LN=capPlugin('LocalNotifications');if(!LN)return;
  try{
    await cancelPendingWhere(LN,n=>n.id===NID.timerDone);
    await removeDeliveredIds(LN,[NID.timerDone]);
  }catch(e){console.info('[Edulka] timer notification cleanup:',e?.message||e)}
}
async function scheduleTimerNotification(){
  const LN=capPlugin('LocalNotifications');if(!LN)return false;
  const t=S.tmr;
  try{
    if(!S.notif||!t||t.paused||!Number.isFinite(+t.end)){
      await cancelTimerNotification();return false;
    }
    const end=+t.end;
    if(end<=Date.now()){
      // После возвращения из фона не теряем уже ожидающее или показанное уведомление.
      const pending=await LN.getPending(),hasPending=(pending?.notifications||[]).some(n=>n.id===NID.timerDone);
      const delivered=LN.getDeliveredNotifications?await LN.getDeliveredNotifications():{notifications:[]};
      const hasDelivered=(delivered?.notifications||[]).some(n=>n.id===NID.timerDone);
      if(!hasPending&&!hasDelivered){
        await ensurePushChannel(LN);
        await LN.schedule({notifications:[{id:NID.timerDone,title:'Едулька · таймер',body:`${t.name||'Блюдо'}: время вышло! Проверьте блюдо.`,channelId:CH.id,schedule:{at:new Date(Date.now()+500),allowWhileIdle:true}}]});
      }
      return true;
    }
    await cancelTimerNotification();
    await ensurePushChannel(LN);
    await LN.schedule({notifications:[{id:NID.timerDone,title:'Едулька · таймер',body:`${t.name||'Блюдо'}: время вышло! Проверьте блюдо.`,channelId:CH.id,schedule:{at:new Date(end),allowWhileIdle:true}}]});
    return true;
  }catch(e){console.warn('[Edulka] timer notification:',e?.message||e);T(`Не удалось поставить сигнал таймера: ${String(e?.message||e).slice(0,140)}`);return false}
}
async function pushNow(title,body){
  if(!S.notif)return false;
  const LN=capPlugin('LocalNotifications');
  try{
    if(LN){
      await ensurePushChannel(LN);
      await LN.schedule({notifications:[{id:Math.floor(Math.random()*80000)+1000,title,body,channelId:CH.id,schedule:{at:new Date(Date.now()+500),allowWhileIdle:true}}]});
      return true;
    }
    if('Notification' in window&&Notification.permission==='granted'){new Notification(title,{body,vibrate:[200,100,200]});return true}
  }catch(e){return false}
  return false;
}
async function schedSys(force=false){
  const LN=capPlugin('LocalNotifications');if(!LN)return;
  const signature=JSON.stringify([!!S.notif,+S.nh||9,FR().map(f=>[f.id,f.n,f.x])]);
  if(!force&&signature===sysScheduleSignature)return;
  try{
    // Отменяем только известный диапазон напоминаний о сроках, не тестовые push и таймер.
    await cancelPendingWhere(LN,n=>n.id>=NID.expiryFirst&&n.id<=NID.expiryLast);
    if(S.notif){
      await ensurePushChannel(LN);
      const candidates=[];
      FR().forEach(f=>[2,0].forEach(b=>{
        const at=new Date(f.x+'T00:00');at.setDate(at.getDate()-b);at.setHours(S.nh||9,0,0,0);
        if(at>Date.now())candidates.push({at,title:b?'Скоро срок годности':'Сегодня последний день',body:`${f.n}: ${b?'осталось 2 дня':'используйте сегодня'}`});
      }));
      const max=NID.expiryLast-NID.expiryFirst+1,list=candidates.sort((a,b)=>a.at-b.at).slice(0,max).map((n,i)=>({id:NID.expiryFirst+i,title:n.title,body:n.body,channelId:CH.id,schedule:{at:n.at,allowWhileIdle:true}}));
      if(list.length)await LN.schedule({notifications:list});
    }
    sysScheduleSignature=signature;
  }catch(e){T(`Не удалось запланировать системные уведомления: ${e.message||e}`)}
}

/* ================= Telegram-пуши (необязательно, без своего сервера) ================= */
function tgOK(){return !!(S.tg&&S.tg.token&&S.tg.chat)}
async function tgSend(text){
  if(!tgOK())return false;
  try{
    const r=await fetch(`https://api.telegram.org/bot${S.tg.token}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:S.tg.chat,text,disable_notification:false})});
    return r.ok;
  }catch(e){return false}
}
const who=()=>adm()?'Данечка':'Анечка';
function digestText(){
  const opts=S.digest||{plan:true,shop:true,expiry:true},parts=[];
  if(opts.plan){
    const day=iso(1),d=new Date(day+'T00:00:00'),date=d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}),label=date.charAt(0).toUpperCase()+date.slice(1),P0=S.plan[day]||{},slots=[['b','Завтрак'],['l','Обед'],['d','Ужин'],['s','Перекус']];
    const lines=slots.flatMap(([k,name])=>(P0[k]||[]).map(id=>`• ${name}: ${dish(id)?.n||'блюдо удалено'}`));
    parts.push(`🍽 ПЛАН НА ЗАВТРА · ${label}:\n${lines.length?lines.join('\n'):'План пока не заполнен'}`);
  }
  if(opts.shop){
    const items=SH().map(x=>String(x.n||'').trim()).filter(Boolean),shown=items.slice(0,24).map(x=>'• '+x);
    if(items.length>shown.length)shown.push(`• и ещё ${items.length-shown.length} поз.`);
    parts.push(`🛒 НУЖНО КУПИТЬ · ${items.length}:\n${shown.length?shown.join('\n'):'Список покупок пуст'}`);
  }
  if(opts.expiry){
    const all=FR().filter(f=>dl(f.x)<=2).sort((a,b)=>dl(a.x)-dl(b.x)),shown=all.slice(0,16).map(f=>{const d=dl(f.x),when=d<0?`просрочено на ${-d} дн.`:d===0?'сегодня':d===1?'завтра':`через ${d} дн.`,where=f.loc==='fz'?'морозилка':'холодильник';return`• ${f.n} — ${when} · ${fm(f.q)} ${f.u} · ${where}`});
    if(all.length>shown.length)shown.push(`• и ещё ${all.length-shown.length} поз.`);
    parts.push(`⏳ СРОКИ · ${all.length}:\n${shown.length?shown.join('\n'):'Ближайшие сроки в порядке'}`);
  }
  const text=parts.join('\n\n');return text.length>3850?text.slice(0,3845).trimEnd()+'\n…':text;
}
let digestBusy=0;
async function digestSend(){if(!tgOK()||digestBusy)return false;const body=digestText();if(!body)return false;digestBusy=1;try{const ok=await tgSend('• Сводка на завтра: •\n\n'+body);if(ok&&S.digest){S.digest.last=iso(0);save(1)}return ok}finally{digestBusy=0}}
function digestTick(){const d=S.digest;if(!d?.enabled||!tgOK()||digestBusy)return;const day=iso(0),nowD=new Date(),[hh,mm]=String(d.time||'08:00').split(':').map(Number);if(d.last===day||nowD.getHours()<hh||(nowD.getHours()===hh&&nowD.getMinutes()<mm))return;digestSend()}
setInterval(digestTick,60*1000);setTimeout(digestTick,7000);


/* ================= Яндекс Диск: device snapshots + photo manifests ================= */
function cleanTok(raw){
  let s=String(raw||'').trim().replace(/^["']|["']$/g,'');
  const m=s.match(/access_token=([^&#\s]+)/i);if(m)s=decodeURIComponent(m[1]);
  return s.replace(/^(OAuth|Bearer)\s+/i,'').trim();
}
const SYNC_V=2;
const pack=()=>({v:SYNC_V,ts:now(),
  dishes:S.dishes.map(x=>toEn('dishes',x)),fridge:S.fridge.map(x=>toEn('fridge',x)),shop:S.shop.map(x=>toEn('shop',x)),orders:S.orders.map(x=>toEn('orders',x)),foodCatalog:S.foodCatalog||[],
  cats:S.cats,cu:S.cu,rad:S.rad,tmode:S.tmode,hue:S.hue,hueBy:S.hueBy||{},accSatBy:S.accSatBy||{},plan:Object.fromEntries(Object.entries(S.plan).map(([d,P])=>{const out={ts:P.ts||0,empty:!!P.empty,stamps:{...(P.stamps||{})}};for(const k of ['b','l','d','s'])if(Array.isArray(P[k]))out[k]=P[k];return[d,out]}))});
const stableValue=x=>x&&typeof x==='object'?Array.isArray(x)?x.map(stableValue):Object.fromEntries(Object.keys(x).sort().map(k=>[k,stableValue(x[k])])):x;const stableJSON=x=>JSON.stringify(stableValue(x));
const lwwList=(a,b)=>{const m=new Map(a.map(x=>[x.id,x]));b.forEach(x=>{const o=m.get(x.id),ot=o?.ts||0,xt=x.ts||0;if(!o||xt>ot||(xt===ot&&stableJSON(x)>stableJSON(o)))m.set(x.id,x)});return[...m.values()]};
function mergePlanDay(local,incoming){
  const out={...(local||{})},stamps={...(local?.stamps||{})},slots=['b','l','d','s'];
  const legacyClear=!!incoming?.empty&&!slots.some(k=>Array.isArray(incoming[k]))&&!Object.keys(incoming?.stamps||{}).length;
  for(const k of slots){
    const present=Array.isArray(incoming?.[k])||legacyClear;if(!present)continue;
    const it=+(incoming?.stamps?.[k]??incoming?.ts)||0,lt=+(stamps[k]??local?.ts)||0,inc=Array.isArray(incoming?.[k])?incoming[k]:[];
    if(!Array.isArray(local?.[k])||it>lt){out[k]=[...inc];stamps[k]=it}
    else if(it===lt){out[k]=[...new Set([...(local[k]||[]),...inc])].sort();stamps[k]=it}
  }
  out.ts=Math.max(+local?.ts||0,+incoming?.ts||0,...Object.values(stamps).map(x=>+x||0));out.stamps=stamps;out.empty=!slots.some(k=>(out[k]||[]).length);return out;
}
function cleanPlan(){
  Object.values(S.plan||{}).forEach(P=>{if(!P||typeof P!=='object')return;['b','l','d','s'].forEach(k=>{if(Array.isArray(P[k])){P[k]=P[k].filter(x=>typeof x==='string'&&x);if(!P[k].length)delete P[k]}})});
  if(Array.isArray(S.cats))S.cats=S.cats.filter(x=>typeof x==='string'&&x);
}
/* merge: LWW + уведомления о новых заказах и смене статусов; tombstones остаются записями */
function merge(raw,source='local'){
  const r=normSync(raw);if(!r)throw Error('Данные синхронизации не распознаны');
  normalizeRecords(S);
  cleanPlan();
  const before=new Map(S.orders.map(o=>[o.id,o.st]));
  S.dishes=lwwList(S.dishes,r.dishes);S.fridge=lwwList(S.fridge,r.fridge);S.shop=lwwList(S.shop,r.shop);S.orders=lwwList(S.orders,r.orders);
  normalizeRecords(S);S.foodCatalog=[...(S.foodCatalog||[]),...(r.foodCatalog||[])];rememberFoodNames();
  S.orders.forEach(o=>{if(o.c&&typeof o.c==='object')o.c=Object.fromEntries(Object.entries(o.c).filter(([id,n])=>dish(id)&&Number.isFinite(+n)&&+n>0))});
  if(r.cats&&r.cu>S.cu){S.cats=r.cats;S.cu=r.cu}
  ensureDishCategories();
  if(r.plan)Object.entries(r.plan).forEach(([d,P])=>{
    P={...(P||{})};['b','l','d','s'].forEach(k=>{if(Array.isArray(P[k]))P[k]=P[k].filter(x=>typeof x==='string'&&x)});
    const guard=planRecentEdits.get(d);let incoming={...P,stamps:{...(P?.stamps||{})}};
    if(guard&&guard.until>now()){
      const legacyClear=!!incoming.empty&&!['b','l','d','s'].some(k=>Array.isArray(incoming[k]))&&!Object.keys(incoming.stamps).length;
      for(const k of ['b','l','d','s']){
        const ts=+(incoming.stamps[k]??incoming.ts)||0;
        if(guard.slots?.[k]&&ts<=guard.slots[k]){delete incoming[k];delete incoming.stamps[k]}
        else if(legacyClear){incoming[k]=[];incoming.stamps[k]=ts}
      }
    }else if(guard)planRecentEdits.delete(d);
    S.plan[d]=mergePlanDay(S.plan[d],incoming);
  });
  if(r.rad)S.rad=Math.max(6,Math.min(40,Math.round(+r.rad)||26));
  /* Visual theme is device-local: stale snapshots from another device must never reset it. */
  if(source==='local'){
    if(r.tmode&&['yapkg','cream','indigo','violet','auto'].includes(r.tmode))S.tmode=r.tmode;
    if(r.hue!=null)S.hue=+r.hue;
    if(r.hueBy&&typeof r.hueBy==='object'&&!Array.isArray(r.hueBy)){S.hueBy=S.hueBy||{};for(const m of ['cream','indigo','violet'])if(Number.isFinite(+r.hueBy[m]))S.hueBy[m]=Math.max(0,Math.min(359,+r.hueBy[m]))}
    if(r.accSatBy&&typeof r.accSatBy==='object'&&!Array.isArray(r.accSatBy)){S.accSatBy=S.accSatBy||{};for(const m of ['yapkg','cream','indigo','violet'])if(Number.isFinite(+r.accSatBy[m]))S.accSatBy[m]=Math.max(0,Math.min(200,+r.accSatBy[m]))}
  }
  S.orders.forEach(o=>{
    if(o.d||!o.by)return;
    if(adm()){if(!before.has(o.id))pushNow('Едулька · новый заказ',`${o.by}: ${ordItems(o).slice(0,120)}`)}
    else if(before.has(o.id)&&before.get(o.id)!=o.st&&o.st!='new'){
      const txt=o.st=='ready'?'Готово! Забирай заказ':o.st=='done'?'Заказ выдан':'Данила '+(o.st=='cook'?'готовит':'принял заказ');
      pushNow('Едулька · заказ',txt+': '+ordItems(o).slice(0,100));
    }
  });
  if(source!=='supabase'&&S.sbPilot&&typeof SB!=='undefined')SB.scheduleWrite();
}
let busy=0;
const YB='https://cloud-api.yandex.net/v1/disk/resources/';
const yH=tok=>({Authorization:'OAuth '+tok,Accept:'application/json'});
const nativeHttp=()=>{
  const c=window.Capacitor;if(!c?.isNativePlatform?.())return null;
  const p=c.Plugins?.CapacitorHttp||c.CapacitorHttp;
  if(p?.request)return p;
  // Capacitor 7.4.x registers CapacitorHttp in the Android Bridge; use its standard bridge call if proxy export is absent.
  if(typeof c.nativePromise==='function')return{request:o=>c.nativePromise('CapacitorHttp','request',o)};
  throw new Error('CapacitorHttp недоступен: проверьте регистрацию нативного плагина в APK');
};
const b64bytes=s=>{const clean=String(s||'').replace(/^data:[^,]*;base64,/i,'');const bin=atob(clean),out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out};
function nativeReply(r,type){
  const data=r.data;return{status:r.status,ok:r.status>=200&&r.status<300,headers:r.headers||{},json:async()=>{if(data&&typeof data==='object')return data;try{return JSON.parse(String(data||''))}catch{throw new Error('Ответ Яндекс Диска содержит некорректный JSON')}},text:async()=>typeof data==='string'?data:JSON.stringify(data),blob:async()=>{
    if(data instanceof Blob)return data;if(data instanceof ArrayBuffer)return new Blob([data]);if(ArrayBuffer.isView(data))return new Blob([data]);
    if(type==='arraybuffer'||type==='blob')return new Blob([b64bytes(data)],{type:r.headers?.['content-type']||'application/octet-stream'});
    return new Blob([String(data??'')]);
  }};
}
const bytesToB64=async b=>{const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode(...a.subarray(i,i+0x8000));return btoa(s)};
async function yFetch(url,options={},responseType='json',stage='Яндекс Диск'){
  const h=nativeHttp();if(!h)return fetch(url,options);
  const body=options.body;let data=body,dataType;
  if(body instanceof Blob){data=await bytesToB64(body);dataType='file'}
  const r=await h.request({url,method:options.method||'GET',headers:options.headers||{},...(data==null?{}:{data}),...(dataType?{dataType}:{}),responseType:responseType==='blob'?'arraybuffer':responseType,connectTimeout:20000,readTimeout:45000});
  return nativeReply(r,responseType);
}
const safeBody=s=>{let v=String(s||'');try{const j=JSON.parse(v);if(j&&typeof j==='object')v=['description','message','error_description','error','reason'].map(k=>typeof j[k]==='string'?j[k]:'').filter(Boolean).join(' · ')}catch{}return v.replace(/https?:\/\/\S+/gi,'[ссылка скрыта]').replace(/(?:OAuth|Bearer)\s+[^\s"']+/gi,'[токен скрыт]').replace(/access_token=[^&\s]+/gi,'access_token=[скрыт]').replace(/[\r\n\t]+/g,' ').replace(/\s{2,}/g,' ').trim().slice(0,220)};
function syncErr(stage,{status=0,body='',cause=null}={}){
  const desc=safeBody(body),tail=desc?` Ответ Диска: ${desc}`:'';
  let label='';if(status===401)label='Токен отклонён (HTTP 401)';else if(status===403)label='Нет доступа к указанному файлу или каталогу (HTTP 403)';else if(status===404)label='Файл или каталог не найден (HTTP 404)';else if(status)label=`HTTP ${status}`;
  else{
    const m=String(cause?.message||cause||'');
    if(/UnknownHost|ENOTFOUND|EAI_AGAIN|DNS/i.test(m))label='Ошибка DNS: имя узла не разрешилось';
    else if(/timeout|timed out|ETIMEDOUT/i.test(m))label='Истекло время ожидания сети';
    else if(/Failed to fetch|NetworkError|Load failed|fetch/i.test(m))label=window.Capacitor?.isNativePlatform?.()?'Сетевая ошибка запроса':'Браузер не раскрыл причину отказа (возможны CORS, DNS или отсутствие сети)';
    else label=safeBody(m)||'неизвестная сетевая ошибка';
  }
  const e=new Error(`${stage}: ${label}${tail}`);e.status=status;e.code=status;return e;
}
async function transport(url,options={},type='json',stage='Запрос к Яндекс Диску'){
  const method=(options.method||'GET').toUpperCase();let last;
  for(let attempt=0;attempt<(method==='GET'?3:1);attempt++){
    try{
      const r=await yFetch(url,options,type,stage);
      if(!r.ok){let body='';if(type!=='blob')try{body=await r.text()}catch{};throw syncErr(stage,{status:r.status,body})}
      return r;
    }catch(e){
      if(e.code==='WEB_CORS')throw e;
      if(e.status){if(e.status>=500&&attempt<2){last=e;await new Promise(r=>setTimeout(r,attempt===0?500:1500));continue}throw e}last=syncErr(stage,{cause:e});if(attempt<2)await new Promise(r=>setTimeout(r,attempt===0?500:1500));
    }
  }
  throw last;
}
async function diskGet(tok,path){
  const meta=await transport(`${YB}download?path=${encodeURIComponent(path)}`,{headers:yH(tok)},'json',`Получение ссылки для скачивания (${path.split('/').pop()||path})`);
  const {href}=await meta.json();if(typeof href!=='string'||!/^https:\/\//i.test(href))throw syncErr(`Ответ API без ссылки для скачивания (${path.split('/').pop()||path})`);
  if(!IS_NATIVE){const e=new Error('Скачивание файлов по временной ссылке Яндекс.Диска недоступно в браузере из-за CORS; используйте APK.');e.code='WEB_CORS';throw e}
  const type=path.toLowerCase().endsWith('.json')?'json':'blob';
  return transport(href,{},type,`Скачивание файла (${path.split('/').pop()||path})`);
}
async function diskPut(tok,path,body,type='application/octet-stream'){
  const label=path.split('/').pop()||path;
  const meta=await transport(`${YB}upload?path=${encodeURIComponent(path)}&overwrite=true`,{headers:yH(tok)},'json',`Получение ссылки для загрузки (${label})`);
  const {href}=await meta.json();if(typeof href!=='string'||!/^https:\/\//i.test(href))throw syncErr(`Ответ API без ссылки для загрузки (${label})`);
  try{return await transport(href,{method:'PUT',body,headers:{'Content-Type':type}},'text',`Передача файла (${label})`)}catch(e){if(!IS_NATIVE){const webErr=new Error('Браузер не смог загрузить файл по временной ссылке Яндекс.Диска: вероятно, ограничение CORS. Попробуйте APK.');webErr.code='WEB_CORS';throw webErr}throw e}
}
const dataUrlToBlob=u=>{if(u instanceof Blob)return u;if(typeof u!=='string')return null;const m=u.match(/^data:([^;]+);base64,(.*)$/);if(!m)return null;return new Blob([b64bytes(m[2])],{type:m[1]})};
const blobToDataUrl=async(b)=>'data:'+(b.type||'image/jpeg')+';base64,'+await bytesToB64(b);
const dirOf=path=>{const i=path.lastIndexOf('/');return i<0?'app:/':path.slice(0,i+1)};
const pathName=p=>p.split('/').pop()||p;
async function rawRequest(url,options,type,stage){const tries=(options.method||'GET').toUpperCase()==='GET'?3:1;let last;for(let i=0;i<tries;i++){try{const r=await yFetch(url,options,type,stage);if(r.status>=500&&i<tries-1){await new Promise(x=>setTimeout(x,i===0?500:1500));continue}return r}catch(e){last=e;if(i<tries-1)await new Promise(r=>setTimeout(r,i===0?500:1500))}}throw syncErr(stage,{cause:last})}
async function diskMkdir(tok,path){
  const stage=`Создание каталога (${pathName(path)})`,r=await rawRequest(`${YB}?path=${encodeURIComponent(path)}`,{method:'PUT',headers:yH(tok)},'json',stage);
  if(r.status===201||r.status===409||r.status===200)return;
  let body='';try{body=await r.text()}catch{};throw syncErr(`Создание каталога (${pathName(path)})`,{status:r.status,body});
}
async function ensureDir(tok,path){
  const parts=path.replace(/\/$/,'').split('/');let cur=parts.shift();
  for(const p of parts){cur+='/'+p;await diskMkdir(tok,cur)}
}
async function diskStat(tok,path){
  const stage=`Проверка файла (${pathName(path)})`,r=await rawRequest(`${YB}?path=${encodeURIComponent(path)}`,{headers:yH(tok)},'json',stage);
  if(r.status===404)return null;if(!r.ok){let b='';try{b=await r.text()}catch{};throw syncErr(stage,{status:r.status,body:b})}return r.json();
}
async function diskList(tok,path){
  const all=[];let offset=0,total=Infinity;
  while(offset<total){
    const r=await transport(`${YB}?path=${encodeURIComponent(path)}&limit=100&offset=${offset}`,{headers:yH(tok)},'json',`Получение списка устройств (${pathName(path)})`),data=await r.json(),embedded=data?._embedded;
    if(!Array.isArray(embedded?.items))throw syncErr(`Некорректный список устройств (${pathName(path)})`,{body:'Ответ API не содержит списка файлов'});
    all.push(...embedded.items);total=Number.isFinite(+embedded.total)?+embedded.total:all.length;const step=embedded.items.length;if(!step)break;offset+=step;
  }
  return all;
}
const dataUrlToHash=async data=>{
  const blob=dataUrlToBlob(data);if(!blob)return'';
  if(!window.crypto?.subtle)return String(blob.size)+'-'+blob.type;
  const digest=await window.crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
};
const photoKey=k=>String(k).replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,90)||'image';
const deviceId=()=>{
  const key='edulka-device-id-v1';let id=localStorage.getItem(key);
  if(!id){id=window.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});localStorage.setItem(key,id)}
  return id;
};
const lockKey=id=>`edulka-sync-lock-${APP_CHANNEL}-${id}`;
function acquireSyncLock(id){
  const key=lockKey(id),owner=(window.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`),nowMs=Date.now();
  try{const current=JSON.parse(localStorage.getItem(key)||'null');if(current&&current.until>nowMs)return null;localStorage.setItem(key,JSON.stringify({owner,until:nowMs+120000}));if(JSON.parse(localStorage.getItem(key)||'null')?.owner!==owner)return null;return{key,owner,renew(){const x=JSON.parse(localStorage.getItem(key)||'null');if(x?.owner===owner)localStorage.setItem(key,JSON.stringify({owner,until:Date.now()+120000}))},release(){if(JSON.parse(localStorage.getItem(key)||'null')?.owner===owner)localStorage.removeItem(key)}}}catch{throw new Error('Не удалось получить блокировку синхронизации в локальном хранилище')}
}
async function readDeviceManifest(tok,path){try{return(await diskGet(tok,path)).json()}catch(e){if(e.code===404)return{};throw e}}
async function syncPhotos(tok,root,id,deviceFiles,legacyPath){
  const manifestsDir=root+'/photo-manifests',photosDir=root+'/photos',ownPath=manifestsDir+'/'+id+'.json';
  const manifest=await readDeviceManifest(tok,ownPath),remote=[];
  for(const f of deviceFiles){if(f.name===id+'.json')continue;const p=manifestsDir+'/'+f.name;if(!/^[a-f0-9-]+\.json$/i.test(f.name))continue;remote.push({device:f.name.slice(0,-5),data:await readDeviceManifest(tok,p)})}
  const candidates=new Map();
  for(const src of [{device:id,data:manifest},...remote])for(const[k,v]of Object.entries(src.data||{}))if(v?.path){const prev=candidates.get(k);if(!prev||(v.ts||0)>(prev.ts||0)||((v.ts||0)===(prev.ts||0)&&String(v.hash||'')<String(prev.hash||'')))candidates.set(k,{...v,device:src.device})}
  const wanted=new Set([...S.dishes,...S.fridge].filter(x=>!x.d&&isRef(x.img)).map(x=>x.img.slice(5)));
  /* Legacy shared photo index is read-only migration input, and only queried when a referenced photo lacks a device manifest. */
  if([...wanted].some(k=>!candidates.has(k)))try{const old=await diskGet(tok,dirOf(legacyPath)+'edulka-photos.json'),idx=await old.json();for(const[k,v]of Object.entries(idx||{}))if(v?.f&&!candidates.has(k))candidates.set(k,{path:v.f,ts:v.ts||0,legacy:true})}catch(e){if(e.code!==404)throw e}
  let uploaded=0,downloaded=0,changed=false;
  for(const arr of [S.dishes,S.fridge])for(const x of arr){
    if(x.d||!isRef(x.img))continue;const k=x.img.slice(5),data=await PH.get(k)||IMGC[k];if(!data)continue;
    const hash=await dataUrlToHash(data);if(!hash)continue;let reusable=[...candidates.values()].find(v=>v.hash===hash);
    const old=candidates.get(k);if(!reusable&&old?.legacy){if(await diskStat(tok,old.path)){const existing=await diskGet(tok,old.path),oldBlob=await existing.blob(),oldData=await blobToDataUrl(oldBlob),oldHash=await dataUrlToHash(oldData);if(oldHash===hash){reusable={...old,hash,type:oldBlob.type||'image/jpeg'};candidates.set(k,reusable)}}}
    if(reusable){if(!manifest[k]||manifest[k].hash!==hash||manifest[k].path!==reusable.path){manifest[k]={path:reusable.path,hash,type:reusable.type||'image/jpeg',ts:now()};changed=true}continue}
    const blob=dataUrlToBlob(data);if(!blob)continue;const p=photosDir+'/'+id+'-'+photoKey(k)+'-'+hash.slice(0,16)+'.bin';
    let didUpload=false;if(!await diskStat(tok,p)){await diskPut(tok,p,blob,blob.type||'image/jpeg');didUpload=true}
    manifest[k]={path:p,hash,type:blob.type||'image/jpeg',ts:now()};candidates.set(k,{...manifest[k],device:id});if(didUpload)uploaded++;changed=true;
  }
  for(const k of wanted){if(IMGC[k]||await PH.get(k))continue;const entry=candidates.get(k);if(!entry)continue;
    if(!await diskStat(tok,entry.path))throw syncErr(`Фотография отсутствует на Диске (${pathName(entry.path)})`,{status:404});
    const f=await diskGet(tok,entry.path),blob=await f.blob(),hash=await dataUrlToHash(blob);if(entry.hash&&hash!==entry.hash)throw syncErr(`Проверка целостности фотографии (${pathName(entry.path)})`,{body:'Содержимое не совпало с манифестом устройства'});await PH.set(k,blob);IMGC[k]=URL.createObjectURL(blob);if(!manifest[k]){manifest[k]={path:entry.path,hash,type:blob.type||entry.type||'image/jpeg',ts:entry.ts||now()};changed=true}downloaded++;
  }
  if(changed)await diskPut(tok,ownPath,JSON.stringify(manifest),'application/json');
  return{uploaded,downloaded};
}
function setSyncButtonBusy(on){const b=document.querySelector('[data-a=syncnow]');if(!b)return;b.disabled=!!on;b.setAttribute('aria-busy',String(!!on));b.classList.toggle('syncing',!!on);const label=b.querySelector('.sync-label'),status=$('#sync-status-text');if(label){label.innerHTML=`${on?m3LoadingIndicator('sm'):''}${on?'Синхронизируется':'Синхронизировать'}`}if(status){status.setAttribute('aria-busy',String(!!on))}}
async function syncYandex(man){
  S.yt=cleanTok(S.yt);if(!S.yt){S.err='Укажите токен Яндекс Диска';if(tab===4)render();man&&T(S.err);return false}
  if(busy)return false;const id=deviceId(),lock=acquireSyncLock(id);if(!lock){man&&T('Синхронизация уже выполняется на этом устройстве');return false}busy=1;if(tab===4)setSyncButtonBusy(true)
  const legacy=(S.yf||'app:/kitchen-sync.json').trim(),prefix=legacy.startsWith('disk:/')?'disk:/':'app:/',otherPrefix=prefix==='app:/'?'disk:/':'app:/',heartbeat=setInterval(()=>lock.renew(),30000);
  const rootFor=p=>p+'edulka-sync'+(APP_CHANNEL==='beta'?'-beta':'');
  async function syncAtRoot(root){
    const deviceDir=root+'/devices',manifestDir=root+'/photo-manifests',photoDir=root+'/photos';
    await ensureDir(S.yt,root);await ensureDir(S.yt,deviceDir);await ensureDir(S.yt,manifestDir);await ensureDir(S.yt,photoDir);lock.renew();
    const ownPath=deviceDir+'/'+id+'.json';let own,legacyPhotoPath=legacy;
    try{own=await diskGet(S.yt,ownPath);merge(await own.json(),'cloud')}catch(e){if(e.code!==404)throw e;const candidates=[legacy,legacy.startsWith('app:/')?'disk:/'+legacy.slice(5):'app:/'+legacy.slice(6)].filter((p,i,a)=>a.indexOf(p)===i);let denied=null,found=false;for(const oldPath of candidates){try{const old=await diskGet(S.yt,oldPath);merge(await old.json(),'cloud');legacyPhotoPath=oldPath;found=true;break}catch(oldErr){if(oldErr.code===403){denied=oldErr;continue}if(oldErr.code!==404)throw oldErr}}if(!found&&denied)throw denied}
    const peers=(await diskList(S.yt,deviceDir)).filter(x=>x.type==='file'&&x.name!==id+'.json'&&/^[a-f0-9-]+\.json$/i.test(x.name)).sort((a,b)=>a.name.localeCompare(b.name));
    for(const f of peers){lock.renew();const snapshot=await diskGet(S.yt,deviceDir+'/'+f.name);merge(await snapshot.json(),'cloud')}
    lock.renew();await diskPut(S.yt,ownPath,JSON.stringify(pack()),'application/json');
    const photos=await syncPhotos(S.yt,root,id,await diskList(S.yt,manifestDir),legacyPhotoPath);return photos;
  }
  try{
    let photos;try{photos=await syncAtRoot(rootFor(prefix))}catch(e){if(e.code!==403)throw e;photos=await syncAtRoot(rootFor(otherPrefix));S.yf=otherPrefix+(legacy.startsWith('disk:/')?legacy.slice(6):legacy.slice(5))}
    S.last=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});S.err='';save(1);
    if(photos.uploaded||photos.downloaded){hydrateImgs(document);if(dlg.open&&dlg.dataset.k==='dish')hydrateImgs(dlg)}
    if(!dlg.open)render();else chrome();man&&T(`Синхронизация завершена · фото: +${photos.downloaded} / −${photos.uploaded}`);return true;
  }catch(e){
    const msg=String(e?.message||e||'Ошибка синхронизации');S.err=msg;save(1);if(!dlg.open&&tab===4)render();man&&T(msg.slice(0,220));return false;
  }finally{clearInterval(heartbeat);busy=0;lock.release();if(tab===4)setSyncButtonBusy(false)}
}


/* Web sync: Google Drive appDataFolder. Access tokens stay in memory; no token is persisted or logged. */
const GD={token:'',expiresAt:0,libraryPromise:null};
const GD_SCOPE='https://www.googleapis.com/auth/drive.appdata';
const googleIdentityReady=()=>!!window.google?.accounts?.oauth2?.initTokenClient;
function loadGoogleIdentity(){
  if(googleIdentityReady())return Promise.resolve('ready');
  if(GD.libraryPromise)return GD.libraryPromise;
  GD.libraryPromise=new Promise(resolve=>{
    const script=document.createElement('script');let settled=false;
    const finish=status=>{if(settled)return;settled=true;clearTimeout(timer);resolve(googleIdentityReady()?'ready':status)};
    const timer=setTimeout(()=>finish('timeout'),9000);
    script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>finish('loaded-without-api');script.onerror=()=>finish('network-error');
    document.head.appendChild(script);
  }).finally(()=>{GD.libraryPromise=null});
  return GD.libraryPromise;
}
void loadGoogleIdentity();
async function googleAccessToken(interactive=false){
  const clientId=String(S.gcid||'').trim();
  if(!clientId)throw new Error('Добавьте OAuth Client ID из Google Cloud Console перед подключением.');
  if(GD.token&&GD.expiresAt>Date.now()+60000)return GD.token;
  GD.token='';GD.expiresAt=0;
  if(!interactive)throw new Error('Сессия Google Drive не подключена или истекла. Нажмите «Подключить Google Drive».');
  const oauth=window.google?.accounts?.oauth2;
  if(!oauth?.initTokenClient)throw new Error('Библиотека входа Google ещё не готова. Подождите и нажмите «Подключить Google Drive» ещё раз.');
  return new Promise((resolve,reject)=>{
    try{
      const client=oauth.initTokenClient({client_id:clientId,scope:GD_SCOPE,callback:resp=>{
        if(resp?.error){reject(new Error('Google не выдал разрешение для синхронизации.'));return}
        if(!resp?.access_token){reject(new Error('Google не вернул временный токен доступа.'));return}
        GD.token=resp.access_token;GD.expiresAt=Date.now()+Math.max(60,+resp.expires_in||3600)*1000;S.gConsent=true;save(1);resolve(GD.token);
      },error_callback:err=>reject(new Error(err?.type==='popup_failed_to_open'?'Окно Google заблокировано браузером. Разрешите всплывающие окна и повторите.':'Не удалось открыть окно входа Google.'))});
      client.requestAccessToken({prompt:S.gConsent?'':'consent'});
    }catch(e){reject(new Error(`Не удалось начать вход Google: ${e.message||e}`))}
  });
}
const gdWait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function gdRequest(url,token,{method='GET',headers={},body=null,responseType='json'}={}){
  const tries=method==='GET'?3:1;let last;
  for(let attempt=0;attempt<tries;attempt++){
    let res;
    try{res=await fetch(url,{method,headers:{Authorization:'Bearer '+token,Accept:'application/json',...headers},...(body==null?{}:{body})})}
    catch(e){last=e;if(attempt<tries-1){await gdWait(attempt===0?500:1500);continue}throw new Error('Google Drive не ответил браузеру. Проверьте соединение и настройки OAuth/CORS.')}
    if(res.ok)return responseType==='json'?res.json():res;
    let text='';try{text=await res.text()}catch{}
    if((res.status===429||res.status>=500)&&attempt<tries-1){await gdWait(attempt===0?500:1500);continue}
    if(res.status===401){GD.token='';GD.expiresAt=0;throw new Error('Google отклонил сессию. Нажмите «Подключить Google Drive» и повторите синхронизацию.')}
    if(res.status===403)throw new Error('Google Drive запретил доступ. Проверьте, что Drive API включён и OAuth-доступ разрешён для этого аккаунта.')
    let reason='';try{const j=JSON.parse(text);reason=safeBody(j.error?.message||j.error_description||'')}catch{}
    throw new Error(`Google Drive: HTTP ${res.status}${reason?` — ${reason}`:''}`);
  }
  throw new Error('Google Drive: запрос не выполнен.');
}
async function gdListFiles(token,prefix){
  const out=[];let page='';
  do{
    const q=`'appDataFolder' in parents and name contains '${prefix}' and trashed=false`;
    const u='https://www.googleapis.com/drive/v3/files?'+new URLSearchParams({q,fields:'nextPageToken,files(id,name)',pageSize:'1000',spaces:'appDataFolder',...(page?{pageToken:page}:{})});
    const data=await gdRequest(u,token);if(!Array.isArray(data.files))throw new Error('Google Drive вернул некорректный список файлов.');
    out.push(...data.files);page=data.nextPageToken||'';
  }while(page);
  return out.sort((a,b)=>String(a.name).localeCompare(String(b.name)));
}
async function gdReadFile(token,id){return gdRequest(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media`,token)}
async function gdWriteFile(token,fileId,name,payload){
  const json=JSON.stringify(payload),metadata=fileId?{}:{name,mimeType:'application/json',parents:['appDataFolder']};
  const url=fileId?`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=resumable`:'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name';
  const start=await gdRequest(url,token,{method:fileId?'PATCH':'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/json','X-Upload-Content-Length':String(new TextEncoder().encode(json).byteLength)},body:JSON.stringify(metadata),responseType:'response'});
  const session=start.headers.get('Location');if(!session)throw new Error('Google Drive не вернул ссылку для передачи файла.');
  const sessionURL=new URL(session);if(sessionURL.protocol!=='https:'||(sessionURL.hostname!=='googleapis.com'&&!sessionURL.hostname.endsWith('.googleapis.com')))throw new Error('Google Drive вернул некорректную ссылку для передачи файла.');
  return gdRequest(sessionURL.href,token,{method:'PUT',headers:{'Content-Type':'application/json; charset=UTF-8'},body:json});
}
async function gdSnapshot(){
  const p=pack(),photos={};
  for(const x of [...S.dishes,...S.fridge])if(isRef(x.img)){const k=x.img.slice(5),raw=await PH.get(k),v=raw instanceof Blob?await blobToDataUrl(raw):raw||await resolveImg(x.img);if(v)photos[k]=v}
  return{...p,_photos:photos};
}
async function gdApplySnapshot(data){
  if(data?._photos&&typeof data._photos==='object')for(const[k,v]of Object.entries(data._photos)){if(typeof v==='string'&&v.startsWith('data:')){await PH.set(k,v);IMGC[k]=v}}
  merge(data,'cloud');
}
async function syncGoogleDrive(man){
  if(!S.gcid){S.gErr='Укажите OAuth Client ID Google Drive';if(tab===4)render();man&&T(S.gErr);return false}
  if(busy)return false;const id=deviceId(),lock=acquireSyncLock(id);if(!lock){man&&T('Синхронизация уже выполняется на этом устройстве');return false}busy=1;if(tab===4)setSyncButtonBusy(true);
  const prefix=APP_CHANNEL==='beta'?'edulka-beta-device-':'edulka-device-',ownName=prefix+id+'.json',heartbeat=setInterval(()=>lock.renew(),30000);
  try{
    const token=await googleAccessToken(!!man),files=await gdListFiles(token,prefix);let own=null;
    for(const file of files){lock.renew();const data=await gdReadFile(token,file.id);if(!data||typeof data!=='object')throw new Error(`Некорректный файл синхронизации Google Drive (${file.name}).`);await gdApplySnapshot(data);if(file.name===ownName)own=file}
    lock.renew();const payload=await gdSnapshot();await gdWriteFile(token,own?.id||null,ownName,payload);
    S.gLast=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});S.gErr='';save(1);
    hydrateImgs(document);if(dlg.open&&dlg.dataset.k==='dish')hydrateImgs(dlg);
    if(!dlg.open)render();else chrome();man&&T('Google Drive обновлён');return true;
  }catch(e){const msg=String(e?.message||e||'Ошибка Google Drive');S.gErr=msg;save(1);if(!dlg.open&&tab===4)render();man&&T(msg.slice(0,220));return false}
  finally{clearInterval(heartbeat);busy=0;lock.release();if(tab===4)setSyncButtonBusy(false)}
}
async function sync(man){return IS_NATIVE?syncYandex(man):syncGoogleDrive(man)}

/* ================= Экспорт / импорт файла (самодостаточный JSON с фото) ================= */
async function exportJSON(){
  const out={...pack(),exportedAt:new Date().toISOString(),settings:{tmode:S.tmode,hue:S.hue,hueBy:S.hueBy||{},accSatBy:S.accSatBy||{},rad:S.rad}};
  const photos={};
  for(const arr of [S.dishes,S.fridge])for(const x of arr){if(isRef(x.img)){const k=x.img.slice(5),raw=await PH.get(k),d=raw instanceof Blob?await blobToDataUrl(raw):raw||await resolveImg(x.img);if(d)photos[k]=d}}
  out._photos=photos;
  const txt=JSON.stringify(out);
  try{
    const blob=new Blob([txt],{type:'application/json'});
    if(!URL.createObjectURL)throw 0;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='edulka-'+iso(0)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    T('Файл экспорта сохраняется…');
  }catch(e){
    const a=document.createElement('a');a.href='data:application/json;charset=utf-8,'+encodeURIComponent(txt);a.download='edulka-'+iso(0)+'.json';a.click();
  }
}
async function importJSON(file){
  try{
    const r=JSON.parse(await file.text());
    if(r._photos)for(const[k,v]of Object.entries(r._photos)){await PH.set(k,v);IMGC[k]=v}
    merge(r);
    if(r.settings){if(r.settings.tmode)S.tmode=r.settings.tmode;if(r.settings.hue)S.hue=r.settings.hue;if(r.settings.hueBy&&typeof r.settings.hueBy==='object')S.hueBy={...(S.hueBy||{}),...r.settings.hueBy};if(r.settings.accSatBy&&typeof r.settings.accSatBy==='object')S.accSatBy={...(S.accSatBy||{}),...Object.fromEntries(Object.entries(r.settings.accSatBy).filter(([,v])=>Number.isFinite(+v)).map(([m,v])=>[m,Math.max(0,Math.min(200,+v))]))};if(r.settings.rad)S.rad=Math.max(6,Math.min(40,+r.settings.rad))}
    save(1);render();T('Данные загружены из файла');
  }catch(e){T('Файл не распознан')}
}

/* ================= Действия ================= */
function capturePhotoView(){
  const rect=dlg.getBoundingClientRect(),top=rect.top+12,bottom=rect.bottom-12;
  const anchor=['#figRow','#ied','.md-pv'].map(sel=>$(sel)).find(el=>{if(!el)return false;const r=el.getBoundingClientRect();return r.bottom>top&&r.top<bottom});
  return{scrollTop:dlg.scrollTop,windowTop:window.scrollY,anchor,anchorTop:anchor?.getBoundingClientRect().top};
}
/* редактор: перерисовать блок фото/формы (после выбора файла, ссылки, сброса) */
function clearPhotoPreview(){
  if(!isUrlPhoto(IM.u))return;
  const photoView=capturePhotoView();IM.u='';dlg._dirty=true;
  const ticket=++previewEpoch,fig=$('#prev_fig'),slot=$('#prev_card .pv-ic-slot'),iconKey=IM.ic||(cur&&dish(cur)?icOf(dish(cur)):'bowl-spoon'),images=[],icons=[];
  const figImg=fig?.querySelector('img');
  if(fig&&figImg){const icon=document.createElement('span');icon.className='pv-ic pv-photo-placeholder';icon.innerHTML=fs(iconKey,40);icon.style.cssText='position:absolute;inset:0;z-index:2;display:grid;place-items:center;opacity:0;pointer-events:none';fig.appendChild(icon);fig.classList.remove('hasimg','alpha-preview','photo-error');images.push(figImg);icons.push(icon)}
  const cardImg=slot?.querySelector('img');
  if(slot&&cardImg){slot.insertAdjacentHTML('beforeend',fs(iconKey,24));const icon=slot.lastElementChild;if(icon){icon.style.cssText+=';position:relative;z-index:2;opacity:0;pointer-events:none';icons.push(icon)}slot.classList.remove('hasimg','alpha-preview');$('#prev_card')?.classList.remove('hasimg');images.push(cardImg)}
  const animations=[...images.map(el=>el.animate?.([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(3px)'}],{duration:220,easing:'ease-out',fill:'forwards'})),...icons.map(el=>el.animate?.([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'scale(1)'}],{duration:220,easing:'ease-out',fill:'forwards'}))].filter(Boolean);
  if(!animations.length){refreshImgTab(photoView);return}
  Promise.all(animations.map(a=>a.finished.catch(()=>{}))).then(()=>{if(ticket!==previewEpoch||IM.u!=='')return;images.forEach(el=>el.remove());refreshImgTab(photoView)});
}
function refreshImgTab(){
  const controls=$('#imgControls');if(controls)controls.innerHTML=imgControls();
  const w=$('#iuWrap');if(w&&isRef(IM.u)){w.classList.remove('is-open');w.setAttribute('aria-hidden','true')}
  const iu=$('#iu');if(iu&&!isRef(IM.u)&&document.activeElement!==iu&&iu.value!==(IM.u||''))iu.value=IM.u||'';
  const f=$('#ffile');if(f&&f.files&&f.files.length)f.value='';
  prev();
}
/* авто-подбор иконки категории по названию + подстановка иконки выбранной категории в блюдо */
function suggestCatIc(name){const n=key(name);for(const [k,v] of [['суп','soup'],['салат','salad'],['напит','cup'],['десерт','cake'],['выпеч','bread'],['гарнир','grain'],['котлет','meat'],['мяс','meat'],['рыб','fish'],['соус','bottle'],['закуск','cheese']])if(n.includes(k))return v;return CI[name]||'bowl-spoon'}
function syncCatIc(o){
  if(!o.c||!S.cats.includes(o.c))return;
  const cur=S.catIc[o.c];
  if(!cur||cur==CI[o.c]||cur=='bowl-spoon'){const ni=o.ic&&!isUrlIc(o.ic)?o.ic:(IR.find(r=>r[0].test(o.n))||[])[1];if(ni)S.catIc[o.c]=ni}
}
/* Внутренние подтверждения в стиле приложения, без системного окна браузера. */
let appConfirmResolve=null;
function finishAppConfirm(answer){const done=appConfirmResolve;appConfirmResolve=null;if(done)done(!!answer);dlg2.close()}
function appConfirm({title='Подтверждение',message='',accept='Удалить',danger=true}={}){
  return new Promise(resolve=>{
    if(appConfirmResolve){const old=appConfirmResolve;appConfirmResolve=null;old(false)}
    appConfirmResolve=resolve;dlg2.dataset.k='app-confirm';
    dlg2.innerHTML=`<div class="dc"><div class="hd"></div><h2>${esc(title)}</h2><div class="hint" style="margin:6px 0 14px">${esc(message)}</div><div class="row end"><button class="btn3 rp" data-a="appConfirmNo">Отмена</button><button class="${danger?'btn3':'btn'} rp" data-a="appConfirmYes">${esc(accept)}</button></div></div>`;
    openD(dlg2);
  });
}
dlg2.addEventListener('close',()=>{dlg2.classList.remove('sb-setup-dialog','sb-auth-dialog','photo-palette-dialog','native-update-dialog','ota-downloading');if(dlg2.dataset.k==='sb-guide')SB.guideOpen=false});
dlg2.addEventListener('close',()=>{if(appConfirmResolve){const done=appConfirmResolve;appConfirmResolve=null;done(false)}});
/* подтверждение выхода из редактора, если есть несохранённые изменения */
function askDirty(d){
  dlg2.dataset.k='unsaved';
  dlg2.innerHTML=`<div class="dc"><div class="hd"></div><h2>Закрыть без сохранения?</h2><div class="hint" style="margin:6px 0 14px">В блюде есть несохранённые изменения — они потеряются.</div><div class="row end unsaved-actions"><button class="btn3 rp" data-a="askNo">Продолжить редактирование</button><button class="btn rp" data-a="askYes">Закрыть</button></div></div>`;
  openD(dlg2);
}
/* живое обновление превью фото во всех превью редактора (перетаскивание/колесо/ползунки) */
function paintImg(){
  const css=imgSt(IM);
  ['#prev_fig img','#prev_card .pv-ic-slot img'].forEach(sel=>{const im=$(sel);if(im)im.style.cssText=css});
}
function schedulePaintImg(){if(imgPaintFrame)return;imgPaintFrame=requestAnimationFrame(()=>{imgPaintFrame=0;paintImg()})}
/* переключение вкладок редактора (M3 tabs) */
function switchTab(i){i=String(i);const prevTab=String(dlg.dataset.tab||'0');if(i===prevTab)return;dlg.dataset.tab=i;$$('.md-tabs [role=tab]',dlg).forEach(b=>b.setAttribute('aria-selected',b.dataset.id==i?'true':'false'));$$('.md-ctrl',dlg).forEach(c=>{const show=c.dataset.tab===i;c.hidden=!show;if(show&&c.animate)c.animate([{opacity:0,transform:`translateX(${+i>+prevTab?18:-18}px) scale(.985)`},{opacity:1,transform:'translateX(0) scale(1)'}],{duration:360,easing:'cubic-bezier(.18,.85,.25,1)'})});if(i==='2')prev()}
function themeBlend(apply){
  const r=document.documentElement;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){apply();return}
  if(document.startViewTransition){
    r.classList.add('theme-blend');
    try{const vt=document.startViewTransition(apply);vt.finished.then(()=>r.classList.remove('theme-blend'),()=>r.classList.remove('theme-blend'));return}
    catch(e){r.classList.remove('theme-blend')}
  }
  r.classList.add('theme-fade');void getComputedStyle(r).color;apply();
  clearTimeout(r._themeFadeTimer);r._themeFadeTimer=setTimeout(()=>r.classList.remove('theme-fade'),760);
}
function themeSwap(apply,t){
  const r=document.documentElement,b=t?.getBoundingClientRect?.();
  r.style.setProperty('--theme-x',(b?b.left+b.width/2:innerWidth/2)+'px');
  r.style.setProperty('--theme-y',(b?b.top+b.height/2:innerHeight/2)+'px');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce){apply();return}
  if(document.startViewTransition){try{document.startViewTransition(apply);return}catch(e){}}
  themeBlend(apply);
}
function applyRole(id){
  S.role=id;save();const sw=$('.role-switch');
  if(!sw){render();return}
  sw.classList.toggle('cook',id==='admin');sw.classList.toggle('client',id!=='admin');
  sw.querySelectorAll('button[data-a="role"]').forEach(b=>{const on=b.dataset.id===(id==='admin'?'admin':'guest');b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
  clearTimeout(window._roleSwapTimer);window._roleSwapTimer=setTimeout(()=>render(),460);
}
function updateSortControls(){
  const row=$('#stk .sort-row');if(!row)return;
  const meta={def:['spark','Случайно'],name:['list','Имя'],kcal:['fire','Ккал'],time:['clock','Время']};
  row.querySelectorAll('.sort-btn').forEach(b=>{
    const id=b.dataset.id,[icon,label]=meta[id]||['spark','Случайно'],before=b.getBoundingClientRect().width,on=sortBy===id;
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
    const direction=on&&id!=='def'?`<span class="sort-dir enter" aria-hidden="true">${ic(sortDir>0?'arrow_up':'arrow_down',15,2.2)}</span>`:'';
    b.innerHTML=`${ic(icon,15)}<span class="sort-label">${label}</span>${direction}`;
    requestAnimationFrame(()=>{
      const after=b.getBoundingClientRect().width;
      if(Math.abs(after-before)>1)b.animate?.([{width:before+'px'},{width:after+'px'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    });
  });
  updateFadeEdges(row);
}
function resizeFridge(box,pane,animate=true){
  if(!box)return;
  const active=()=>box.querySelector('.fridge-pane:not([inert])')||pane;
  const contentOf=p=>p?.querySelector('.fridge-content')||p;
  const measure=p=>{const c=contentOf(p);return c?Math.ceil(Math.max(c.scrollHeight,c.getBoundingClientRect().height)):0};
  if(!box._fridgeRO&&typeof ResizeObserver!=='undefined'){
    box._fridgeRO=new ResizeObserver(()=>{
      const p=active();if(p)resizeFridge(box,p,true);
    });
    box.querySelectorAll('.fridge-content').forEach(c=>box._fridgeRO.observe(c));
  }
  if(!box._fridgeMO&&typeof MutationObserver!=='undefined'){
    box._fridgeMO=new MutationObserver(()=>{const p=active();if(p)resizeFridge(box,p,true)});
    box._fridgeMO.observe(box.querySelector('.fridge-track')||box,{childList:true,subtree:true,characterData:true});
  }
  const to=measure(pane),from=box.getBoundingClientRect().height;
  cancelAnimationFrame(box._resizeRaf);box._resizeRaf=0;
  if(!animate||!from||Math.abs(from-to)<1){box.style.height=to+'px';return}
  box.style.height=from+'px';
  box._resizeRaf=requestAnimationFrame(()=>{
    const p=active();box.style.height=measure(p)+'px';box._resizeRaf=0;
  });
}
function refreshFridgeCounts(){
  const all=FR();$('.fridge-switch button[data-id="fr"] .n')?.replaceChildren(String(all.filter(x=>x.loc!=='fz').length));
  $('.fridge-switch button[data-id="fz"] .n')?.replaceChildren(String(all.filter(x=>x.loc==='fz').length));
  const n={ex:all.filter(x=>dl(x.x)<=2).length,lo:all.filter(isLowStock).length};
  $$('#v [data-a="sumd"]').forEach(b=>{const count=b.querySelector('b');if(count)count.textContent=n[b.dataset.id]??0});
}
function deleteFridgeProduct(id){
  const f=S.fridge.find(x=>x.id==id);if(!f)return;
  const row=$$('.fridge-pane .fi').find(x=>x.dataset.id===String(id)),pane=row?.closest('.fridge-pane');
  dlg.close();f.d=1;f.ts=now();save();refreshFridgeCounts();
  const finish=()=>{
    if(row?.isConnected)row.remove();
    const content=pane?.querySelector('.fridge-content')||pane;
    if(content&&!content.querySelector('.fi'))content.innerHTML=empty(pane.dataset.loc==='fz'?'snow':'fridge','Здесь пока пусто');
    const box=$('.fridge-items'),active=box?.querySelector('.fridge-pane:not([inert])');if(box&&active)resizeFridge(box,active,true);
  };
  setTimeout(()=>{
    if(!row?.isConnected){finish();return}
    const h=row.getBoundingClientRect().height;row.style.overflow='hidden';
    const a=row.animate?.([{height:h+'px',opacity:1,transform:'translateY(0)',paddingTop:'10px',paddingBottom:'10px'},{height:'0px',opacity:0,transform:'translateY(-6px)',paddingTop:'0px',paddingBottom:'0px'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'});
    if(a)a.onfinish=finish;else{row.style.height='0px';row.style.opacity='0';setTimeout(finish,300)}
  },130);
  T('Продукт удалён');
}

function sbAuthHeader(title,description,icon='user'){
  return`<header class="guide-login-heading"><span class="guide-login-emblem" data-guide-icon="${icon}" aria-hidden="true"></span><div class="guide-section-copy"><h2>${esc(title)}</h2><p>${esc(description)}</p></div><button type="button" class="sb-guide-x" data-a="sbAuthCancel" aria-label="Закрыть">${ic('close',19)}</button></header>`;
}
function sbAuthField(id,label,type,value,placeholder,attrs=''){
  return`<div class="guide-login-field"><input id="${id}" type="${type}" value="${esc(value||'')}" placeholder="${esc(placeholder||'')}" ${attrs}><label for="${id}">${esc(label)}</label></div>`;
}
function openSBConnectionDialog(){
  SB.form.url=S.sbUrl||SB.form.url||'';SB.form.key=S.sbKey||SB.form.key||'';dlg2.classList.remove('sb-setup-dialog');dlg2.classList.add('sb-auth-dialog');dlg2.dataset.k='sb-credentials';dlg2._dirty=false;
  dlg2.innerHTML=`<section class="sb-auth-card">${sbAuthHeader('Подключение Supabase','Введите адрес проекта и публичный ключ из знакомства или QR-кода.','cloud')}<div class="guide-login-fields" role="group" aria-label="Данные проекта">${sbAuthField('sbUrl','Project URL','url',SB.form.url,'https://xxxx.supabase.co','inputmode="url" autocomplete="url"')}${sbAuthField('sbKey','Публичный ключ','text',SB.form.key,'sb_publishable_… или anon','autocomplete="off" spellcheck="false"')}</div><div class="sb-auth-error" id="sbAuthError" role="alert" hidden></div><div class="sb-auth-actions"><button type="button" class="btn3 rp" data-a="sbAuthCancel">Отмена</button><button type="button" class="btn rp" data-a="sbCredentialsNext">Продолжить</button></div></section>`;
  decorateGuideIcons(dlg2);openD(dlg2);requestAnimationFrame(()=>$('#sbUrl')?.focus({preventScroll:true}));
}
function openSBLoginDialog(){
  const host=String(S.sbUrl||SB.form.url||'').replace(/^https?:\/\//,'').replace(/\/$/,'')||'Supabase';SB.form.email=SB.form.email||'';SB.form.password='';dlg2.classList.remove('sb-setup-dialog');dlg2.classList.add('sb-auth-dialog');dlg2.dataset.k='sb-login';dlg2._dirty=false;
  dlg2.innerHTML=`<section class="sb-auth-card">${sbAuthHeader('Email и пароль','Введите учётные данные пользователя, как в окне входа из знакомства.','pin')}<div class="guide-connected"><span data-guide-icon="check"></span><b>Подключено · <span>${esc(host)}</span></b></div><div class="guide-login-fields" role="group" aria-label="Данные для входа">${sbAuthField('sbEmail','Email / логин','email',SB.form.email,'name@example.com','inputmode="email" autocomplete="username"') }<div class="guide-login-field guide-login-password-field"><input id="sbPassword" type="password" value="" placeholder="Введите пароль" autocomplete="current-password" aria-labelledby="sbPasswordLabel"><label id="sbPasswordLabel" for="sbPassword">Пароль</label><button type="button" data-a="sbTogglePassword" aria-label="Показать пароль" aria-pressed="false">Показать</button></div></div><div class="guide-info-row"><span data-guide-icon="info"></span><p><b>Не удаётся войти?</b><br>Проверьте email и пароль пользователя в Supabase → Authentication → Users.</p></div><div class="sb-auth-error" id="sbAuthError" role="alert" hidden></div><div class="sb-auth-actions"><button type="button" class="btn3 rp" data-a="sbCredentialsBack">Изменить URL и ключ</button><button type="button" class="btn rp" data-a="sbLogin">Войти и запустить</button></div></section>`;
  decorateGuideIcons(dlg2);openD(dlg2);requestAnimationFrame(()=>$('#sbEmail')?.focus({preventScroll:true}));
}
function openSBRecoveryDialog(mode='password',message=''){
  if(introDlg?.open){introDlg.close();unlockPage()}
  const project=mode==='project',expired=mode==='error';
  dlg2.classList.remove('sb-setup-dialog');dlg2.classList.add('sb-auth-dialog');dlg2.dataset.k=project?'sb-recovery-project':expired?'sb-recovery-error':'sb-recovery-password';dlg2._dirty=false;
  const title=project?'Подключение проекта':expired?'Ссылка недействительна':'Изменить пароль',description=project?'Чтобы проверить ссылку, укажите адрес проекта и публичный ключ из знакомства или QR-кода.':expired?message:'Ссылка из письма подтверждена. Задайте новый пароль для аккаунта Supabase.';
  const fields=project?`<div class="guide-login-fields" role="group" aria-label="Данные проекта">${sbAuthField('sbRecoveryUrl','Project URL','url',SB.form.url,'https://xxxx.supabase.co','inputmode="url" autocomplete="url"')}${sbAuthField('sbRecoveryKey','Публичный ключ','text',SB.form.key,'sb_publishable_… или anon','autocomplete="off" spellcheck="false"')}</div>`:expired?'':`<div class="guide-login-fields" role="group" aria-label="Новый пароль">${sbAuthField('sbRecoveryPassword','Новый пароль','password','','Введите новый пароль','autocomplete="new-password"')}${sbAuthField('sbRecoveryConfirm','Повторите пароль','password','','Повторите новый пароль','autocomplete="new-password"')}</div>`;
  const action=project?'sbRecoveryConnect':expired?'sbRecoveryCancel':'sbRecoverySave',label=project?'Продолжить':expired?'Закрыть':'Сохранить пароль';
  dlg2.innerHTML=`<section class="sb-auth-card">${sbAuthHeader(title,description,project?'cloud':expired?'warn':'pin')}${fields}${!expired?`<div class="sb-auth-error" id="sbRecoveryError" role="alert" hidden></div>`:''}${project?`<p class="sb-guide-tip">Нужен Project URL хранилища и только публичный publishable/anon key — не секретный ключ.</p>`:''}<div class="sb-auth-actions">${expired?'':`<button type="button" class="btn3 rp" data-a="sbRecoveryCancel">Отмена</button>`}<button type="button" class="btn rp" data-a="${action}">${label}</button></div></section>`;
  decorateGuideIcons(dlg2);openD(dlg2);requestAnimationFrame(()=>$(project?'#sbRecoveryUrl':expired?'[data-a="sbRecoveryCancel"]':'#sbRecoveryPassword')?.focus({preventScroll:true}));
}
function setSBRecoveryError(message){const box=$('#sbRecoveryError');if(box){box.textContent=String(message||'');box.hidden=!message}}
async function connectSBRecoveryProject(){
  const url=String($('#sbRecoveryUrl')?.value||'').trim(),key=String($('#sbRecoveryKey')?.value||'').trim();SB.form.url=url;SB.form.key=key;
  if(!url||!key){setSBRecoveryError('Введите Project URL и публичный ключ.');return}
  const button=dlg2.querySelector('[data-a="sbRecoveryConnect"]');if(button){button.disabled=true;button.textContent='Проверяем ссылку…'}
  try{await SB.activateRecovery(url,key)}catch(e){setSBRecoveryError(sbRecoveryErrorMessage(e))}
  finally{if(button?.isConnected){button.disabled=false;button.textContent='Продолжить'}}
}
function sbRecoveryErrorMessage(error){
  const raw=String(error?.message||error||'').toLowerCase();
  if(/expired|invalid.*(token|grant)|already.*used|otp_expired/.test(raw))return'Ссылка истекла или уже использована. Попросите Supabase отправить новое письмо и откройте самую свежую ссылку.';
  return'Не удалось подтвердить ссылку. Проверьте Project URL и публичный ключ Supabase, затем попробуйте ещё раз.';
}
async function saveSBRecoveryPassword(){
  const password=String($('#sbRecoveryPassword')?.value||''),confirm=String($('#sbRecoveryConfirm')?.value||'');
  if(!password){setSBRecoveryError('Введите новый пароль.');$('#sbRecoveryPassword')?.focus();return}
  if(password!==confirm){setSBRecoveryError('Пароли не совпадают.');$('#sbRecoveryConfirm')?.focus();return}
  const button=dlg2.querySelector('[data-a="sbRecoverySave"]');if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Сохраняем…'}
  try{await SB.updateRecoveredPassword(password);dlg2.close();T('Пароль изменён. Теперь войдите в Supabase с новым паролем.')}
  catch(e){setSBRecoveryError(sbRecoveryErrorMessage(e))}
  finally{if(button?.isConnected){button.disabled=false;button.removeAttribute('aria-busy');button.textContent='Сохранить пароль'}}
}
function setSBAuthError(message){const box=$('#sbAuthError');if(box){box.textContent=String(message||'');box.hidden=!message}else if($('#sbGuideFeedback'))$('#sbGuideFeedback').textContent=String(message||'')}
function openSBGuide(step=SB.guideStep||1){
  const urlField=$('#sbUrl'),keyField=$('#sbKey'),emailField=$('#sbEmail'),passwordField=$('#sbPassword');
  if(urlField)SB.form.url=urlField.value;if(keyField)SB.form.key=keyField.value;if(emailField)SB.form.email=emailField.value;if(passwordField)SB.form.password=passwordField.value;
  SB.guideOpen=true;SB.guideStep=Math.max(1,Math.min(5,+step||1));
  const cards=[
    `<section class="sb-wizard-card sb-step"><div class="sb-step-head"><span class="sb-step-orb"><i>${ic('cloud',18)}<b>01</b></span><div><small class="sb-wizard-label">ШАГ 1 ИЗ 5</small><h3>Создайте проект Supabase</h3></div></div><p>Если проекта ещё нет, откройте Dashboard и нажмите <b>New project</b>. Проект можно использовать только для Едульки — выберите организацию, задайте имя и сохраните пароль базы.</p><a class="sb-link sb-create-project" href="https://supabase.com/dashboard/projects" target="_blank" rel="noopener">Открыть Supabase Dashboard ${ic('r',15)}</a><p class="sb-guide-tip">Выберите регион поближе к семье и нажмите <b>Create new project</b>. Создание займёт немного времени. Дождитесь статуса проекта <b>Active</b>, затем вернитесь сюда.</p></section>`,
    `<section class="sb-wizard-card sb-step"><div class="sb-step-head"><span class="sb-step-orb"><i>${ic('settings',18)}<b>02</b></span><div><small class="sb-wizard-label">ШАГ 2 ИЗ 5</small><h3>Настройте таблицу и Storage</h3></div></div><p>В Dashboard выберите проект → <b>SQL Editor → New query</b>. Откройте основной SQL setup, скопируйте его целиком, вставьте в редактор и нажмите <b>Run</b>.</p><div class="sb-link-row"><a class="sb-link" href="https://github.com/m1rden/Edulka/blob/arena/d80e5ae9-homemenu/docs/supabase-pilot.sql" target="_blank" rel="noopener">Открыть основной SQL setup ${ic('r',15)}</a><a class="sb-link" href="https://github.com/m1rden/Edulka/blob/arena/d80e5ae9-homemenu/docs/SUPABASE_PILOT.md" target="_blank" rel="noopener">Инструкция ${ic('r',15)}</a></div><p class="sb-guide-tip">Этот запрос создаёт таблицу синхронизации, закрытый bucket фотографий и политики доступа. Папки вручную создавать не нужно: Storage покажет префикс stable/beta после первой успешной загрузки. Семейные аккаунты и их допуск настройте отдельно на следующем шаге.</p></section>`,
    `<section class="sb-wizard-card sb-step"><div class="sb-step-head"><span class="sb-step-orb"><i>${ic('user',18)}<b>03</b></span><div><small class="sb-wizard-label">ШАГ 3 ИЗ 5</small><h3>Создайте аккаунты и добавьте допуск</h3></div></div><p>Сначала откройте <b>Authentication → Users → Add user</b> и создайте аккаунты повара и клиента с email и паролями. Затем выполните этот отдельный запрос в <b>SQL Editor</b>: он выдаёт права участника таблицы allow-list. Без него вход возможен, но семейные данные и Storage заблокированы RLS.</p><pre class="sb-member-sql"><code>insert into private.edulka_members (user_id)
select id from auth.users
where lower(email) in (lower('FIRST_FAMILY_EMAIL'), lower('SECOND_FAMILY_EMAIL'))
on conflict (user_id) do nothing;</code></pre><button class="sb-copy-sql" data-a="sbCopyMembersSql">${ic('copy',16)}Скопировать SQL допуска семьи</button><p class="sb-guide-tip" id="sbGuideFeedback">Перед запуском замените оба примера email на адреса созданных пользователей. Повторный запуск безопасен.</p></section>`,
    `<section class="sb-wizard-card sb-step"><div class="sb-step-head"><span class="sb-step-orb"><i>${ic('pin',18)}<b>04</b></span><div><small class="sb-wizard-label">ШАГ 4 ИЗ 5</small><h3>Скопируйте адрес и публичный ключ</h3></div></div><p>В Dashboard откройте <b>Project Settings → API</b>. Возьмите Project URL и <b>publishable</b> ключ (или legacy <b>anon</b>) — оба значения нужны Едульке.</p><label class="l" for="sbUrl">Project URL</label><input class="in" id="sbUrl" type="url" inputmode="url" autocomplete="url" placeholder="https://xxxx.supabase.co" value="${esc(SB.form.url)}"><button type="button" class="sb-paste" data-a="sbPaste" data-id="sbUrl">${ic('copy',15)}Вставить адрес</button><label class="l" for="sbKey">Publishable / anon key</label><input class="in" id="sbKey" autocomplete="off" placeholder="sb_publishable_… или legacy anon key" value="${esc(SB.form.key)}"><button type="button" class="sb-paste" data-a="sbPaste" data-id="sbKey">${ic('copy',15)}Вставить публичный ключ</button><p class="sb-guide-tip">Вставляйте сюда только публичный ключ. Не используйте secret или service_role key.</p></section>`,
    `<section class="sb-wizard-card sb-step"><div class="sb-step-head"><span class="sb-step-orb"><i>${ic('user',18)}<b>05</b></span><div><small class="sb-wizard-label">ШАГ 5 ИЗ 5</small><h3>Войдите в Едульку</h3></div></div><p>Используйте email и пароль пользователя, которого создали и добавили в список допуска на шаге 3.</p><label class="l" for="sbEmail">Email</label><input class="in" id="sbEmail" type="email" autocomplete="username" placeholder="email участника семьи" value="${esc(SB.form.email||'')}"><label class="l" for="sbPassword">Пароль пользователя</label><input class="in" id="sbPassword" type="password" autocomplete="current-password" placeholder="Вводится только для входа" value="${esc(SB.form.password||'')}"><div class="sb-actions"><button class="btn2 rp" data-a="sbLogin">${ic('user',18)}<span>Войти</span></button></div><p class="sb-guide-tip" id="sbGuideFeedback">После входа закройте окно и нажмите «Запустить» в блоке Supabase.</p></section>`
  ];
  const i=SB.guideStep-1;
  dlg2.classList.add('sb-setup-dialog');dlg2.dataset.k='sb-guide';
  dlg2.innerHTML=`<div class="dc sb-guide-modal"><header class="sb-guide-modal-head"><span class="sb-guide-icon">${ic('tools',20)}</span><div><div class="sb-status-kicker">SUPABASE · ШАГ ${SB.guideStep}/5</div><h2>Подключение облака</h2></div><button type="button" class="sb-guide-x" data-a="sbGuideClose" aria-label="Закрыть">${ic('close',19)}</button></header><div class="sb-wizard-progress" aria-label="Шаг ${SB.guideStep} из 5">${[1,2,3,4,5].map(n=>`<i class="${n<=SB.guideStep?'on':''}"></i>`).join('')}</div><div class="sb-wizard-backdrop"><span class="sb-wizard-shape shape-a"></span><span class="sb-wizard-shape shape-b"></span>${cards[i]}</div><div class="cook-nav sb-guide-nav"><button class="btn2 rp cook-back" data-a="sbGuidePrev" ${SB.guideStep===1?'disabled':''}>${ic('l',20)}<span>Назад</span></button>${SB.guideStep<5?`<button class="btn rp cook-next" data-a="sbGuideNext"><span>Далее</span>${ic('r',20)}</button>`:`<button class="btn rp cook-next" data-a="sbGuideClose"><span>Завершить</span>${ic('check',18)}</button>`}</div></div>`;
  openD(dlg2);
}
function sbFinishSyncSpin(){if(SB.animAction!=='sbSync')return;clearTimeout(SB.animTimer);SB.animAction='sbSyncDone';SB.animStartedAt=0;SB.orbitStopping=false;if(tab===4)render()}
document.addEventListener('animationend',e=>{if(e.animationName==='sbSyncSpinSharp'&&e.target?.isConnected&&e.target.closest('.sb-anim-write'))sbFinishSyncSpin()});
function sbActionAnim(action,stopOrbit=false){clearTimeout(SB.animTimer);SB.animAction=action;SB.orbitStopping=!!stopOrbit;if(action==='sbSync'){SB.animStartedAt=performance.now();if(matchMedia('(prefers-reduced-motion: reduce)').matches)SB.animTimer=setTimeout(sbFinishSyncSpin,0);return}SB.animStartedAt=0;if(tab===4)render();SB.animTimer=setTimeout(()=>{SB.animAction='';SB.orbitStopping=false;if(tab===4)render()},1650)}
async function sbPasteField(id){try{const value=await navigator.clipboard.readText(),input=$('#'+id);if(!value||!input)return;input.value=value.trim();SB.form[id==='sbUrl'?'url':'key']=value.trim();SB.statusMsg=`${id==='sbUrl'?'Project URL':'публичный ключ'} вставлен из буфера.`;if($('#sbGuideFeedback'))$('#sbGuideFeedback').textContent=SB.statusMsg}catch(e){SB.statusMsg='Не удалось прочитать буфер. Разрешите вставку в браузере или вставьте значение вручную.';if($('#sbGuideFeedback'))$('#sbGuideFeedback').textContent=SB.statusMsg}}
const OTA_BASE='https://m1rden.github.io/Edulka/beta/ota/';
const OTA_DISMISSED_KEY='edulka-beta-ota-dismissed';
let otaPromptVersion='';
const otaPlugin=()=>APP_CHANNEL==='beta'&&IS_NATIVE?capPlugin('CapacitorUpdater'):null;
async function disableNativeServiceWorker(){
  if(!IS_NATIVE||!navigator.serviceWorker)return;
  try{const registrations=await navigator.serviceWorker.getRegistrations();await Promise.all(registrations.map(reg=>reg.unregister()))}catch(e){console.info('[Edulka] native service worker cleanup skipped:',e?.message||e)}
}
async function otaJson(url){
  const r=await transport(url,{},'json','Проверка обновления');
  return r.json();
}
async function otaCheck(){
  const updater=otaPlugin();if(!updater)return;
  try{
    const result=await otaJson(`${OTA_BASE}manifest.json?t=${Date.now()}`);
    const version=String(result?.version||'');
    if(!/^\d+\.\d+\.\d+-beta\.\d+$/.test(version)||typeof result.bundleUrl!=='string'||typeof result.notes!=='string'||!/^[a-f0-9]{64}$/i.test(result.checksum||''))return;
    const bundleUrl=new URL(result.bundleUrl);
    if(bundleUrl.origin!=='https://m1rden.github.io'||!bundleUrl.pathname.startsWith('/Edulka/beta/ota/'))return;
    const current=await updater.current();
    if(current?.bundle?.version===version||localStorage.getItem(OTA_DISMISSED_KEY)===version)return;
    otaPromptVersion=version;
    dlg2.dataset.k='ota-update';dlg2.classList.add('native-update-dialog');
    dlg2.innerHTML=`<div class="web-update-content"><span class="web-update-icon">${ic('refresh',24,2)}</span><div class="web-update-kicker">ЕДУЛЬКА · ОБНОВЛЕНИЕ ПРИЛОЖЕНИЯ</div><h2>Доступно обновление</h2><div class="web-update-version">${esc(APP_VER)} <span>→</span> ${esc(version)}</div><p class="web-update-note">${esc(String(result.notes||'Обновления и улучшения.').slice(0,220))}</p><div class="web-update-status" id="otaStatus" aria-live="polite">Новая версия приложения доступна</div><div class="web-update-progress" role="progressbar" aria-label="Загрузка обновления" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="otaProgress"></span></div><div class="web-update-progress-copy"><span>Приложение</span><b id="otaProgressValue">Готово к загрузке</b></div><div class="recipe-import-error" id="otaError" role="alert" hidden></div><div class="web-update-actions"><button type="button" class="web-update-later rp" data-a="otaLater">Позже</button><button type="button" class="web-update-apply rp" data-a="otaDownload">Скачать</button></div></div>`;
    openD(dlg2);
  }catch(e){console.info('[Edulka] beta update check skipped:',e?.message||e)}
}
async function otaDownload(){
  const updater=otaPlugin(),button=dlg2.querySelector('[data-a="otaDownload"]');
  if(!updater||!otaPromptVersion||!button)return;
  const version=otaPromptVersion,manifest=await otaJson(`${OTA_BASE}manifest.json?t=${Date.now()}`).catch(()=>null),errorBox=$('#otaError');
  const showError=text=>{if(errorBox){errorBox.textContent=text;errorBox.hidden=false}else T(text)};
  if(!manifest||manifest.version!==version||typeof manifest.bundleUrl!=='string'||! /^[a-f0-9]{64}$/i.test(manifest.checksum||'')){showError('Не удалось проверить обновление. Попробуйте позже.');return}
  if(errorBox)errorBox.hidden=true;
  const status=$('#otaStatus'),valueLabel=$('#otaProgressValue'),progress=$('#otaProgress'),later=dlg2.querySelector('[data-a="otaLater"]');
  dlg2.classList.add('ota-downloading');if(status)status.textContent='Скачиваем обновление…';if(valueLabel)valueLabel.textContent='Загрузка';if(later)later.disabled=true;
  button.disabled=true;button.innerHTML=`<span aria-busy="true">${m3LoadingIndicator('sm')} Загрузка…</span>`;
  try{
    const url=new URL(manifest.bundleUrl);
    if(url.origin!=='https://m1rden.github.io'||!url.pathname.startsWith('/Edulka/beta/ota/'))throw new Error('Некорректная ссылка обновления');
    const bundle=await updater.download({url:url.href,version,checksum:manifest.checksum});
    if(status)status.textContent='Обновление готово. Перезапускаем…';if(valueLabel)valueLabel.textContent='100%';if(progress)progress.style.width='100%';
    await updater.next({id:bundle.id});
    T('Обновление скачано. Перезапускаем Едульку…');
    await updater.reload();
  }catch(e){
    console.warn('[Edulka] beta update download failed:',e);
    dlg2.classList.remove('ota-downloading');if(status)status.textContent='Не удалось завершить обновление';if(valueLabel)valueLabel.textContent='Попробуйте ещё раз';if(progress)progress.style.width='0%';if(later)later.disabled=false;
    button.disabled=false;button.textContent='Повторить';
    const detail=`${e?.message||''} ${e?.cause?.message||''}`;
    showError(/checksum|integrity/i.test(detail)?'Не удалось проверить пакет обновления. Попробуйте ещё раз позже.':'Не удалось скачать обновление. Проверьте интернет и попробуйте ещё раз.');
  }
}
const A={
  introReplay:()=>openWelcome(),
  introSkip:()=>openWelcomeSkipConfirm(),
  introSkipConfirm:()=>finishWelcomeSkip(),
  introSkipCancel:()=>closeWelcomeSkipConfirm(),
  introNext:()=>guideNext(),
  introBack:()=>guideBack(),
  introRolePick:(id,button)=>{setWelcomeRole(id);button?.focus({preventScroll:true})},
  introFinish:()=>guideNext(),
  guideRoute:id=>goGuideStep(+id),
  guideComplete:()=>finishGuide(),
  guideCheck:(id,button)=>{const key=String(id),checked=!guideChecks.has(key);checked?guideChecks.add(key):guideChecks.delete(key);button.classList.toggle('done',checked);button.setAttribute('aria-pressed',String(checked));const number=button.querySelector(':scope > span:first-child');if(number)number.textContent=checked?'✓':String(+id+1);const count=guideChecks.size,display=introDlg.querySelector('[data-guide-check-count]'),bar=introDlg.querySelector('.guide-check-progress span');if(display)display.textContent=count;if(bar)bar.style.width=(count/4*100)+'%';updateGuideNav()},
  guideCopySql:async(_,button)=>{const codeNode=introDlg.querySelector('.guide-code-card code'),code=codeNode?[...codeNode.querySelectorAll('.guide-sql-line')].map(line=>line.textContent).join('\n'):'';let copied=false;try{await navigator.clipboard.writeText(code);copied=true}catch(e){const field=document.createElement('textarea');field.value=code;field.style.cssText='position:fixed;opacity:0';document.body.appendChild(field);field.select();try{copied=document.execCommand('copy')}catch(_){}field.remove()}if(!copied){T('Не удалось скопировать скрипт');return}const label=button.querySelector('.guide-copy-label');clearTimeout(guideCopyResetTimer);button.classList.remove('copied');if(label)label.textContent='Копировать';void button.offsetWidth;if(label)label.textContent='Скопировано!';button.classList.add('copied');guideCopyResetTimer=setTimeout(resetGuideCopyButton,2400)},
  guideVerify:()=>guideVerify(),
  guideCopyMemberSql:async(_,button)=>{const code=introDlg?.querySelector('[data-guide-member-sql]')?.textContent.trim()||guideMemberSql();let copied=false;try{await navigator.clipboard.writeText(code);copied=true}catch{const field=document.createElement('textarea');field.value=code;field.style.cssText='position:fixed;opacity:0';document.body.appendChild(field);field.select();try{copied=document.execCommand('copy')}catch{}field.remove()}clearTimeout(guideMemberSqlResetTimer);button.classList.remove('copied','copy-failed');const label=button.querySelector('.guide-member-copy-label');if(label)label.textContent=copied?'Скопировано!':'Не удалось скопировать';button.classList.add(copied?'copied':'copy-failed');void button.offsetWidth;guideMemberSqlResetTimer=setTimeout(resetGuideMemberCopyButton,2400)},
  guideCopyConnectionValue:async(id,button)=>{const key=id==='key'?'key':'url',value=String(guideData[key]||'').trim();let copied=false;if(value)try{await navigator.clipboard.writeText(value);copied=true}catch{const field=document.createElement('textarea');field.value=value;field.style.cssText='position:fixed;opacity:0';document.body.appendChild(field);field.select();try{copied=document.execCommand('copy')}catch{}field.remove()}clearTimeout(button._guideCopyTimer);button.classList.toggle('copied',copied);button.classList.toggle('copy-failed',!copied);button.setAttribute('aria-label',copied?'Скопировано':`Не удалось скопировать ${key==='url'?'Project URL':'публичный ключ'}`);button._guideCopyTimer=setTimeout(()=>{button.classList.remove('copied','copy-failed');button.setAttribute('aria-label',key==='url'?'Скопировать Project URL':'Скопировать публичный ключ')},1800)},
  guideSqlTop:()=>{const pre=introDlg?.querySelector('.guide-sql-scroll pre');if(pre)pre.scrollTo({top:0,behavior:'smooth'})},
  guideSqlBottom:()=>{const pre=introDlg?.querySelector('.guide-sql-scroll pre');if(pre)pre.scrollTo({top:pre.scrollHeight,behavior:'smooth'})},
  guideToggleClientPass:(_,button)=>{const input=introDlg.querySelector('[data-guide-field="clientPass"]');if(!input)return;const start=input.selectionStart,end=input.selectionEnd,scroll=introDlg.querySelector('.intro-scroll')?.scrollTop||0;input.type=input.type==='password'?'text':'password';const visible=input.type!=='password';button.setAttribute('aria-label',visible?'Скрыть пароль':'Показать пароль');button.setAttribute('aria-pressed',String(visible));input.focus({preventScroll:true});try{if(start!=null&&end!=null)input.setSelectionRange(start,end)}catch(e){}const scroller=introDlg.querySelector('.intro-scroll');if(scroller)scroller.scrollTop=scroll},
  guideShareQr:()=>shareGuideConnection(),
  guideSaveQr:()=>saveGuideQr(),
  guideShareCook:()=>shareCookInstruction(),
  guideShareCopy:async()=>{const field=$('#guideShareText'),status=dlg2.querySelector('[data-guide-share-copy-status]');if(!field||!status)return;let copied=false;try{await navigator.clipboard.writeText(field.value);copied=true}catch{field.focus();field.select();try{copied=document.execCommand('copy')}catch{}}status.hidden=false;status.textContent=copied?'Инструкция скопирована — вставьте её в чат повару.':'Автоматически скопировать не удалось. Текст выделен — нажмите Ctrl+C (или ⌘C).';},
  guideScanMode:id=>guideScanMode(id),
  guideCameraStart:()=>startGuideCamera(),
  guideScanAgain:()=>guideScanAgain(),
  guideScanImage:()=>guideSelectQrImage(),
  copyText:async(value)=>{try{await navigator.clipboard.writeText(String(value||''));T('Скопировано')}catch(e){const a=document.createElement('textarea');a.value=String(value||'');a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy');T('Скопировано')}catch(_){}a.remove()}},
  foodPick:(name,t)=>foodAutoPick(name,t),
  digestToggle:(id,t)=>{S.digest=S.digest||{plan:true,shop:true,expiry:true,enabled:false,time:'08:00'};S.digest[id]=!S.digest[id];t.classList.toggle('on',S.digest[id]);t.setAttribute('aria-checked',String(S.digest[id]));save(1)},
  digestEnabled:(_,t)=>{S.digest=S.digest||{plan:true,shop:true,expiry:true,enabled:false,time:'08:00'};S.digest.enabled=!S.digest.enabled;t.classList.toggle('on',S.digest.enabled);t.setAttribute('aria-checked',String(S.digest.enabled));save(1);T(S.digest.enabled?'Сводка будет отправляться ежедневно, пока Едулька открыта':'Ежедневная сводка выключена')},
  digestSend:async()=>{if(!tgOK())return T('Сначала сохраните токен и Chat ID Telegram');const ok=await digestSend();T(ok?'Сводка отправлена в Telegram':'Не удалось отправить сводку — проверьте соединение и Chat ID')},
  pickOpt:(id,t)=>{const [field,value]=String(id||'').split('|');const input=$('#'+field),menu=t.closest('.pick-menu');if(!input||!menu)return;const changed=input.value!==value;input.value=value;menu.querySelector('summary span').textContent=t.textContent.trim();menu.querySelectorAll('.pick-option').forEach(b=>b.classList.toggle('on',b===t));menu.open=false;if(!changed)return;if(field==='nh'){S.nh=+value;save(1);schedSys()}else if(field==='digestTime'){S.digest=S.digest||{};S.digest.time=value;save(1)}else if(dlg.open&&['form','fform'].includes(dlg.dataset.k))dlg._dirty=true;if(field==='pu'&&dlg.dataset.k==='fform')prev()},
  top:()=>scrollTo({top:0,behavior:'smooth'}),
  imgDrop:()=>{},
  ipick:()=>{
    const f=$('#ffile');if(!f)return;
    dlg._photoView=capturePhotoView();dlg._picking=1;dlg._pickAt=Date.now();dlg._lostFocus=0;
    clearTimeout(dlg._pt);
    /* если окно не теряло фокус (мобильный выбор фото), снимаем блокировку через 1.2 c */
    dlg._pt=setTimeout(()=>{if(!dlg._lostFocus)dlg._picking=0},1200);
    if(document.activeElement)document.activeElement.blur();
    f.click();
  },
  iuPaste:async()=>{const w=$('#iuWrap'),iu=$('#iu');if(!w||!iu)return;w.classList.add('is-open');w.setAttribute('aria-hidden','false');let value=iu.value.trim()||(!isRef(IM.u)?IM.u:'');if(!value)try{value=(await navigator.clipboard.readText()).trim()}catch(e){}if(/^https?:\/\//i.test(value)){iu.value=value;IM.u=value;IM.z=1;IM.x=0;IM.y=0;IM.f='cover';dlg._dirty=true;refreshImgTab()}setTimeout(()=>{iu.focus();if(iu.value)iu.select()},40)},
  iclear:()=>clearPhotoPreview(),
  ifig:k=>{if(document.activeElement)document.activeElement.blur();IM.fig=k;dlg._dirty=true;prev()},
  caticon:id=>{const L=SHAPE_LIST.map(x=>x[0]);const i=L.indexOf(S.catIc[id]);S.catIc[id]=L[(i+1)%L.length];save();render()},
  caturl:id=>{const el=$(`.cat-ln[data-id="${CSS.escape?CSS.escape(id):id}"]`);if(!el)return;const v=el.value.trim();if(v)S.catIc[id]=v;else S.catIc[id]=CI[id]||'bowl-spoon';save();render()},
  mtab:i=>switchTab(i),
  ibg:id=>{if(document.activeElement)document.activeElement.blur();IM.bg=id;photoPaletteOpen=false;dlg._dirty=true;refreshBgPalette(true);prev()},
  ibgMore:()=>{photoPaletteOpen=!photoPaletteOpen;if(photoPaletteOpen&&(!/^#[0-9a-f]{6}$/i.test(IM.bg)||colorHsv(IM.bg).s<5)){photoHueValue=180;photoSatValue=50;photoValue=100;IM.bg=photoHex(photoHueValue,photoSatValue,photoValue);dlg._dirty=true;prev()}refreshBgPalette(true)},
  tmrStart:()=>tmrStart(),
  tmrInline:x=>{if(CK.ids&&CK.ids.length)tmrStartInline(+x||S.tmrMin||25);else showTimer()},
  tmrPauseInline:()=>{const t=S.tmr;if(!t||t.paused)return;t.left=tmrLeft();t.paused=1;tmrSave();cancelTimerNotification();tmrBar();const b=$('#tmr'),l=$('#ctLbl'),a=$('#ctMain'),r=$('#ctRing');if(b)b.textContent=tmrFmt(t.left);if(l)l.textContent='пауза';if(a){a.dataset.a='tmrResumeInline';a.setAttribute('aria-label','Продолжить');a.innerHTML=ic('play',20,2)}if(r)cpSet(r,t.left/(t.total||1))},
  tmrResumeInline:()=>{const t=S.tmr;if(!t||!t.paused)return;t.end=Date.now()+Math.max(0,t.left||0);delete t.paused;tmrSave();scheduleTimerNotification();ensureTicker();tmrBar();const l=$('#ctLbl'),a=$('#ctMain');if(l)l.textContent=t.name||'идёт';if(a){a.dataset.a='tmrPauseInline';a.setAttribute('aria-label','Пауза');a.innerHTML=ic('pause',20,2)}},
  tmrClose:()=>dismissDialog(dlg),
  tmrPick:m=>{const M=+m;$('#tmrSel').value=M;const b=$('#tmrBig');if(b)b.textContent=M;const u=$('#tmrUnit');if(u)u.textContent=pl(M,'минута','минуты','минут');$$('#tmrChips .chip').forEach(x=>x.classList.toggle('on',+x.dataset.id==M));if(!S.tmr){const e=$('#tmrEnd span');if(e)e.textContent='—'}if(document.activeElement)document.activeElement.blur()},
  tmrPause:()=>{const t=S.tmr;if(!t||t.paused)return;t.left=tmrLeft();t.paused=1;tmrSave();cancelTimerNotification();tmrBar();timerPaint(t.left);const b=$('#tmrGo');if(b){b.dataset.a='tmrResume';b.innerHTML=ic('play',20,2.1)+'<span>Продолжить</span>';b.classList.add('paused')}},
  tmrResume:()=>{const t=S.tmr;if(!t||!t.paused)return;t.end=Date.now()+Math.max(0,t.left||0);delete t.paused;tmrSave();scheduleTimerNotification();ensureTicker();tmrBar();timerPaint(tmrLeft());const b=$('#tmrGo');if(b){b.dataset.a='tmrPause';b.innerHTML=ic('pause',20,2.1)+'<span>Пауза</span>';b.classList.remove('paused')}},
  tmrAdd:m=>{const t=S.tmr;if(!t)return;const add=(+m||0)*60000;if(!add)return;if(t.paused)t.left=Math.max(0,t.left||0)+add;else t.end=(t.end||Date.now())+add;t.total=Math.max(1,+t.total||0)+add;t.min=Math.ceil(t.total/60000);tmrSave();scheduleTimerNotification();timerPaint(tmrLeft());tmrBar();},
  tmrReset:()=>{S.tmr=null;tmrSave();cancelTimerNotification();stopTicker();tmrBar();showTimer();T('Таймер сброшен')},
  timer:()=>{showTimer()},

  tab:id=>{dlg.open&&dlg.close();dlg2.open&&dlg2.close();const dx=+id>tab?1:+id<tab?-1:0;tab=+id;hap(6);render(1,dx);scrollTo({top:0});if(tab===3&&S.sbPilot&&SB.user)setTimeout(()=>SB.syncPlanOnly().catch(e=>{SB.fail(e,false);T(`План не обновлён из Supabase: ${String(e?.message||e).slice(0,170)}`)}),0)},
  close:()=>{if((dlg.dataset.k=='form'||dlg.dataset.k=='fform')&&dlg._dirty){askDirty(dlg);return}dlg.close()},
  cclose:()=>{if(dlg2.dataset.k==='external-recipe'&&dlg2._externalRecipe)window.postMessage({type:'EDULKA_RECIPE_IMPORT_ACK',id:dlg2._externalRecipe.id,imported:false},location.origin);dlg2.close()},

  otaLater:()=>{if(otaPromptVersion)try{localStorage.setItem(OTA_DISMISSED_KEY,otaPromptVersion)}catch{}dlg2.close()},
  otaDownload:()=>otaDownload(),
  appConfirmYes:()=>finishAppConfirm(true),
  appConfirmNo:()=>finishAppConfirm(false),
  askYes:()=>{dlg2.close();dlg._dirty=false;dlg.close()},
  askNo:()=>dlg2.close(),
  bell:showBell,yguide:showYGuide,stock,
  flt:id=>{flt=id;hap(4);const L=$('#lst');if(L){L.innerHTML=list();hydrateImgs(L);hydrateIcons(L)}const C=$('#chips');if(C){const left=C.scrollLeft;C.innerHTML=chips();C.scrollLeft=left;requestAnimationFrame(()=>{if(C.isConnected)C.scrollLeft=left;updateFadeEdges(C)})}} ,
  sort:id=>{if(id==='def'){sortBy='def';sortDir=1;const order=[...DL()];for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}randOrder=new Map(order.map((d,i)=>[d.id,i]))}else if(sortBy===id)sortDir=sortDir<0?1:-1;else{sortBy=id;sortDir=1}hap(6);updateSortControls();const L=$('#lst');L.innerHTML=list();hydrateImgs(L)},
  sclose:()=>{q='';if($('#qs'))$('#qs').value='';$('#lst').innerHTML=list();hydrateImgs($('#lst'));hydrateIcons($('#lst'));render()},
  open:id=>{if(!dish(id))return;cur=id;sv=dish(id).b||2;showDish()},
  sv:id=>{sv=Math.max(1,sv+ +id);showDish()},
  add:(id,t)=>{fly(t);setQty(id,1);if(tab==0)fireCartEvt()},
  sub:id=>setQty(id,-1),
  tocart:(id,t)=>{fly(t);const p=S.cart[id]||0;S.cart[id]=Math.max(1,Math.round(p+1));save();dlg.close();patch(id,p==0,true);if(tab==0)fireCartEvt();T('Добавлено в корзину')},
  newdish:()=>form(),edit:id=>form(dish(id)),
  plquick:id=>{const days=planDays();const d=days[0];const k=adm()?'d':'d';planSet(d,k,[...(S.plan[d]?.[k]||[]),id]);save();T('Добавлено в план на сегодня');dlg.close()},
  timeScalePick:(id,t)=>{if(!['fixed','portion'].includes(id))return;const input=$('#ftb');if(!input)return;input.value=id;dlg.querySelectorAll('[data-a="timeScalePick"]').forEach(b=>{const on=b.dataset.id===id;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on))});const group=t.closest('.time-scale-options');group?.querySelectorAll('.time-scale-card').forEach(c=>c.classList.toggle('selected',c.querySelector('[data-a="timeScalePick"]')?.dataset.id===id));const cycle=group?.querySelector('.time-multiplier-cycle');if(cycle)cycle.hidden=id!=='portion';dlg._dirty=true},
  timeMultiplierCycle:(_,t)=>{if($('#ftb')?.value!=='portion')return;const input=$('#ftm');if(!input)return;const cur=[1,1.5,2].includes(+input.value)?+input.value:1,next=cur===1?1.5:cur===1.5?2:1,label=`×${String(next).replace('.',',')}`;input.value=String(next);const out=$('#ftmLabel');if(out)out.textContent=label;t.setAttribute('aria-label',`Кратность роста ${label}; нажмите для следующего шага`);t.classList.remove('tick');void t.offsetWidth;t.classList.add('tick');setTimeout(()=>t.classList.remove('tick'),280);dlg._dirty=true},
  del:async id=>{if(await appConfirm({title:'Удалить блюдо?',message:'Блюдо будет удалено из меню.',accept:'Удалить'})){const d=dish(id);if(!d)return;d.d=1;d.ts=now();delete S.cart[id];save();dlg.close();render()}},
  tgdel:t=>{dlg._tags=(dlg._tags||[]).filter(x=>x!==t);dlg._dirty=true;tasteRender();const i=$('#fg');if(i)i.focus()} ,
  tgtake:t=>tasteAdd(t),
  recipeImport:()=>showRecipeImporter(),
  legacyRecipeImport:()=>{form();setTimeout(()=>showRecipeImporter(),90)},
  recipeImportFetch:async()=>{
    const button=$('[data-a="recipeImportFetch"]',dlg2),url=$('#recipe_import_url')?.value.trim()||'',err=$('#recipe_import_error');
    if(!url){if(err){err.textContent='Вставьте ссылку на рецепт.';err.hidden=false}return}
    if(button){button.disabled=true;button.innerHTML=`<span aria-busy="true">${m3LoadingIndicator('sm')}Загружаем…</span>`}
    if(err)err.hidden=true;dlg2._recipeDraft=null;
    try{const html=await fetchRecipePage(url),r=recipeDraftFromHtml(html,url);showRecipeImportPreview(r)}
    catch(e){
      dlg2._recipeDraft=null;
      const manual=$('.recipe-manual',dlg2);if(manual&&/CORS|прокси|веб-версии/i.test(e.message||''))manual.open=true;
      if(err){err.textContent=e.message||'Не удалось загрузить страницу.';err.hidden=false}
    }finally{if(button){button.disabled=false;button.textContent='Загрузить'}}
  },
  recipeImportParse:()=>{
    const html=$('#recipe_import_html')?.value||'',url=$('#recipe_import_url')?.value.trim()||'',err=$('#recipe_import_error'),preview=$('#recipe_import_preview'),apply=$('[data-a="recipeImportApply"]',dlg2);
    try{showRecipeImportPreview(recipeDraftFromHtml(html,url))}
    catch(e){dlg2._recipeDraft=null;if(err){err.textContent=e.message||'Не удалось разобрать страницу';err.hidden=false}if(preview)preview.hidden=true;if(apply)apply.hidden=true}
  },
  recipeImportApply:async()=>{
    const r=dlg2._recipeDraft;if(!r)return;
    const put=(id,value)=>{const el=$('#'+id);if(el&&value!==''&&value!=null)el.value=String(value)};
    put('fn',r.name);put('ft',r.minutes);put('fk',r.calories);put('fb',r.servings);
    put('fi',r.ingredients.join('\n'));put('fs',r.steps.join('\n'));put('recipe_url',r.url||$('#recipe_import_url')?.value||'');
    dlg._dirty=true;
    let photoNote='';
    if(r.image){
      try{
        const response=await fetch(r.image,{mode:'cors',credentials:'omit'});
        if(!response.ok)throw new Error('Изображение недоступно');
        const blob=await response.blob();if(!blob.type.startsWith('image/')||blob.size>8*1024*1024)throw new Error('Неподдерживаемое или слишком большое изображение');
        IM.u=await new Promise((resolve,reject)=>readImg(blob,resolve,reject));photoNote='Фото сохранено в памяти приложения для офлайн-показа.';
      }catch(e){IM.u=r.image;photoNote='Фото оставлено ссылкой; без сети может не загрузиться.'}
      refreshImgTab();
    }
    dlg2.close();switchTab(1);
    const ip=$('#ingp');if(ip)ip.innerHTML=ingT(P({ing:$('#fi')?.value||''}));
    T(`Рецепт импортирован.${photoNote?' '+photoNote:''}`);
  },
  pasteOpen:()=>{
    dlg2.dataset.k='paste';
    dlg2.innerHTML=`<div class="dc"><div class="hd"></div><h2>Вставить рецепт</h2><div class="hint" style="margin:6px 0 12px">Скопируйте рецепт из заметок или сайта — Едулька сама разделит состав и шаги.</div><textarea id="paste_txt" class="in" rows="9" placeholder="Состав:\nмука 300 г\nяйца 2 шт\n\nПриготовление:\n1. Смешать…"></textarea><div class="row end" style="margin-top:12px"><button class="btn3 rp" data-a="cclose">Отмена</button><button class="btn rp" data-a="pasteApply">Разобрать</button></div></div>`;
    openD(dlg2);setTimeout(()=>$('#paste_txt')?.focus(),60);
  },
  pasteApply:()=>{
    const txt=$('#paste_txt')?.value||'';const r=parseRecipe(txt);
    if(!r.ing&&!r.steps){T('Нечего разобрать — вставьте текст рецепта');return}
    if(r.ing){const fi=$('#fi');if(fi)fi.value=r.ing.split(',').join('\n');dlg._dirty=true}
    if(r.steps){const fs=$('#fs');if(fs)fs.value=r.steps.split('|').join('\n');dlg._dirty=true}
    dlg2.close();switchTab(1);tasteRender&&0;
    setTimeout(()=>{const ip=$('#ingp');if(ip)ip.innerHTML=ingT(splitIng($('#fi').value).map(s=>P({ing:s})[0]||s));const fi=$('#fi');if(fi)fi.focus()},80);
    T('Рецепт разобран на состав и шаги');
  },
  pasteBtn:()=>A.pasteOpen(),
  calcB:()=>{
    const ing=canonicalIngredients($('#fi').value);if(!ing){T('Сначала заполните состав');switchTab(1);return}
    const parts=P({ing,b:1}).filter(x=>x.q);
    const tot=parts.reduce((a,x)=>a+(x.u==='г'||x.u==='мл'?x.q:0),0);
    const b=Math.max(1,Math.min(12,Math.round(tot?tot/220:(parts.length||2))));
    const fb=$('#fb');if(fb){fb.value=b;dlg._dirty=true}
    T(`Порций: ${b} — по составу (${fm(tot)} ${tot?'г/мл':''})`.replace('  ',' '));
  },
  findphoto:(id,t)=>{
    const url=photoUrl(photoQuery());
    if(t)t.href=url;else window.open(url,'_blank','noopener');
  },
  save:async id=>{
    const v=x=>$('#'+x).value.trim(),n=cap(v('fn'));
    const bad=(el,msg)=>{switchTab(el==='fi'?1:0);setTimeout(()=>{const t=$('#'+el);if(t){t.focus();t.classList.add('err');t.scrollIntoView?.({block:'center',behavior:'smooth'});const f=t.closest('.md-field');if(f){let e=f.querySelector('.md-err');if(!e){e=document.createElement('div');e.className='md-err';f.appendChild(e)}e.textContent=msg}setTimeout(()=>t.classList.remove('err'),1600)}},40)};
    if(!n)return bad('fn','Без названия блюдо не сохранить');
    const dupName=(S.dishes||[]).find(x=>x.id!=id&&!x.d&&key(x.n)==key(n));
    if(dupName)return bad('fn',`Блюдо «${dupName.n}» уже есть в меню — добавьте к названию цифру`);
    const ing=canonicalIngredients($('#fi').value);
    if(!ing)return bad('fi','Нужен состав: продукт и количество, например «мука 300 г»');
    const st=v('fs').split('\n').map(cleanRecipeStep).filter(Boolean).join('|')||'Приготовить по вкусу';
    const tgTags=[...(dlg._tags||[])];v('fg').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).forEach(x=>{if(!tgTags.includes(x))tgTags.push(x)});
    const tgStr=tgTags.join(',');
    const o={n,c:v('fc'),t:+v('ft')||0,k:+v('fk')||0,b:Math.max(1,+v('fb')||2),ps:v('fp'),timeByPortions:$('#ftb')?.value==='portion',timeMultiplier:[1,1.5,2].includes(+($('#ftm')?.value))?+($('#ftm')?.value):1,tg:tgStr,ing,st,...imO(),ic:IM.ic||'',ts:now()};
    if(id)Object.assign(dish(id),o);else S.dishes.unshift({id:'d'+uid(),...o});
    const localPhoto=isRef(o.img),syncPhoto=localPhoto&&S.sbPilot&&!!SB.user;
    syncCatIc(o);save(syncPhoto?1:undefined);dlg._dirty=false;dlg.close();render();
    if(syncPhoto){T('Сохранено · отправляем фото');try{await SB.writeSerial();T('Фото и блюдо синхронизированы')}catch(e){const message=String(e?.message||e||'ошибка Supabase').slice(0,150);SB.fail(e);T(`Фото не синхронизировано: ${message}`)}}
    else if(localPhoto&&S.sbPilot&&!SB.user)T('Фото сохранено локально: войдите в Supabase для синхронизации');
    else if(localPhoto)T('Блюдо сохранено локально; фото не отправлено. Войдите в Supabase и запустите синхронизацию.');
    else T('Сохранено')
  },
  order:()=>{
    if(!cids().length)return T('Корзина пуста — добавьте блюда');
    const o={id:uid(),c:{...S.cart},at:new Date().toLocaleString('ru',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}),by:profileName('guest'),st:'new',ts:now()};
    S.orders.push(o);S.cart={};save();
    const sum=ordItems(o);render();
    T('Заказ отправлен повару');pushNow('Заказ отправлен',sum);
    tgSend(`Новый заказ от ${o.by}: ${sum}`);
    if(S.auto&&syncConfigured())setTimeout(()=>sync(),1200);
  },
  oaccept:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='taken';o.ts=now();save();render();T('Заказ принят');pushNow('Заказ принят','Можно начинать готовить');tgSend(`Данечка принял заказ ${o.by}: ${ordItems(o)}`);if(S.auto&&syncConfigured())setTimeout(()=>sync(),900)},
  oload:id=>{const o=OR().find(x=>x.id==id);if(!o)return;for(const k in o.c)S.cart[k]=(S.cart[k]||0)+o.c[k];o.st='taken';o.ts=now();save();tab=1;render();T('Заказ в корзине')},
  ocookit:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='cook';o.ts=now();o.cookTs=Date.now();save();tab=1;render();T('Готовим!');tgSend(`Данечка готовит заказ ${o.by}: ${ordItems(o)}`);if(S.auto&&syncConfigured())setTimeout(()=>sync(),900);cookStart(Object.keys(o.c||{}).filter(x=>dish(x)),id)},
  ocontinue:id=>{const o=OR().find(x=>x.id==id);if(!o||o.st!=='cook')return;const ids=Object.keys(o.c||{}).filter(x=>dish(x));tab=1;render();cookStart(ids,id,true)},
  oready:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='ready';o.ts=now();save();render();T('Отмечено: готово');pushNow('Заказ готов','Ждём Анечку');tgSend(`Готово! Заказ ${o.by} готов — забирай`);if(S.auto&&syncConfigured())setTimeout(()=>sync(),900)},
  odel:async id=>{if(!await appConfirm({title:'Удалить заказ?',message:'Заказ исчезнет из истории на этом устройстве и при синхронизации.',accept:'Удалить'}))return;const o=OR().find(x=>x.id==id);if(o){o.d=1;o.ts=now();save();render();T('Заказ удалён из истории')}},
  odone:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='done';o.ts=now();save();render();T('Заказ выполнен')},
  opicked:id=>{const o=OR().find(x=>x.id==id);if(!o)return;o.st='done';o.ts=now();save();render();T('Приятного аппетита!')},
  ocancel:id=>{const o=OR().find(x=>x.id==id);if(!o)return;const sum=ordItems(o);o.st='canceled';o.d=1;o.ts=now();save();render();T('Заказ отменён');tgSend(`Анечка отменила заказ: ${sum}`)},
  orepeat:id=>{const o=OR().find(x=>x.id==id);if(!o)return;for(const k in o.c){if(dish(k))S.cart[k]=(S.cart[k]||0)+o.c[k]}save();tab=1;render();T('Заказ добавлен в корзину')},
  tobuy:()=>{need().filter(i=>have(i.n,i.u)<i.q).forEach(i=>addShop(i.n));save();tab=2;render(1);T('Добавлено в список покупок')},
  cook:()=>cookStart(cids()),
  cookResume:()=>{if(!CK?.active)return;if(CK.done)showEnd();else showCook()},
  tmropen:()=>{showTimer()},
  ctmrOpen:()=>{showTimer()},
  tmrCollapse:()=>dismissDialog(dlg),

  cn:()=>{const cd=dish(CK.ids[CK.i]);if(!cd){showEnd();return}const L=stp(cd);if(!tmrActive())creditSkippedCookTimer();CK.credit=1;if(CK.s<L.length-1)CK.s++;else if(CK.i<CK.ids.length-1){CK.i++;CK.s=0}else{if(CK.orderId){const o=OR().find(x=>x.id==CK.orderId);if(o&&o.st==='cook'){o.st='ready';o.ts=now();save()}CK.active=false}else CK.done=true;if(tab===1)render();return showEnd()}showCook()},
  cdone:()=>{/* отметить шаг выполненным без перехода */CK.credit=1;showCook()},
  cp:()=>{if(!dish(CK.ids[CK.i]))return;CK.credit=0;if(CK.s>0)CK.s--;else if(CK.i>0){CK.i--;CK.s=stp(dish(CK.ids[CK.i])).length-1}showCook()},
  cj:id=>{CK.i=+id;CK.s=0;CK.credit=0;showCook()},
  tm:m=>{const d=dish(CK.ids[CK.i]),M=+m;S.tmr={ids:[...CK.ids],i:CK.i,s:CK.s,end:Date.now()+M*6e4,total:M*6e4,left:0,min:M,name:d?d.n:'Блюдо',ts:now()};tmrSave();scheduleTimerNotification();ensureTicker();tmrBar();showCook();hap(12);T(`Таймер на ${M} мин запущен${S.notif?' — Android покажет уведомление по окончании':' — включите системные уведомления для сигнала в фоне'}`)},
  tmstop:()=>{S.tmr=null;tmrSave();cancelTimerNotification();stopTicker();tmrBar();if(dlg.open&&dlg.dataset.k=='cook')showCook()},
  cfin:id=>{const order=CK.orderId&&OR().find(x=>x.id==CK.orderId);if(id=='1'){showCookReview(order?order.c:S.cart);return}finishCookSession(order)},
  cookReviewUnit:(id,button)=>{const [i,j]=String(id).split(':'),key=`${i}:${j}`,unit=button?.dataset.unit,field=dlg2.querySelector(`[data-review-stock="${key}"]`),card=field?.closest('.cook-review-row');if(!field||!card||!unit)return;const changed=field.dataset.stockUnit!==unit;card.querySelectorAll('.cook-review-unit').forEach(b=>{const on=b.dataset.unit===unit;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});field.dataset.stockUnit=unit;if(changed){field.value='';const buy=dlg2.querySelector(`[data-review-buy="${i}"]`);if(buy)buy.checked=false}},
  cookReviewCancel:()=>dlg2.close(),
  cookReviewApply:()=>{const review=dlg2._cookReview;if(!review)return;const added=applyCookReview(review);if(added===null)return;const order=review.orderId&&OR().find(x=>x.id==review.orderId);dlg2.close();finishCookSession(order,added)},
  /* план */
  planAuto:()=>{planAuto();render();T('Неделя заполнена — можно править')},
  planShop:()=>planShop(),
  planClear:async()=>{if(await appConfirm({title:'Очистить план?',message:'Все блюда, запланированные на неделю, будут удалены из плана.',accept:'Очистить'})){const ts=now();S.plan=Object.fromEntries(Object.keys(S.plan).map(d=>{const nextTs=Math.max(ts,(+S.plan[d]?.ts||0)+1),stamps=Object.fromEntries(['b','l','d','s'].map(k=>[k,nextTs]));planRecentEdits.set(d,{ts:nextTs,slots:{b:nextTs,l:nextTs,d:nextTs,s:nextTs},until:now()+30000});return[d,{ts:nextTs,empty:true,stamps,b:[],l:[],d:[],s:[]}]}));S.cu=now();save();render();T('План очищен')}},
  pladd:d=>picker(d),
  plpick:dkid=>{const [d,k,id]=dkid.split('|');if(!d||!k||!id)return;const cur=[...(S.plan[d]?.[k]||[])];const i=cur.indexOf(id);if(i>=0)cur.splice(i,1);else cur.push(id);planSet(d,k,cur);save();picker(`${d}|${k}`);if(tab==3)render()},
  pldel:dkid=>{const [d,k,id]=dkid.split('|');planSet(d,k,(S.plan[d]?.[k]||[]).filter(x=>x!=id));save();render();T('Убрано из плана')},
  /* холодильник */
  floc:(id,t)=>{fl=id;const card=$('.fridge-card'),seg=$('.fridge-switch'),box=$('.fridge-items');
    if(card){card.classList.toggle('fz',id==='fz');card.classList.toggle('fr',id==='fr')}
    if(seg){seg.classList.toggle('fz',id==='fz');seg.classList.toggle('fr',id==='fr');seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.id===id))}
    if(box){const panes=box.querySelectorAll('.fridge-pane'),to=panes[id==='fz'?1:0];panes.forEach(p=>p.toggleAttribute('inert',p!==to));resizeFridge(box,to,true)}
    hap(4)},fLocSelect:(id,t)=>{const v=$('#pl');if(v)v.value=id;t.parentElement.classList.toggle('fz',id==='fz');t.parentElement.classList.toggle('fr',id==='fr');t.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===t))},sumd:id=>showSum(id),fadd:()=>fform(),fopen:id=>fform(id),
  fsave:id=>{const g=x=>$('#'+x).value,n=cap(g('pn'));if(!n)return T('Введите название');const q=Number(g('pq'));if(!Number.isFinite(q)||q<=0)return T('Количество должно быть больше нуля');const old=id?FR().find(x=>x.id==id):null,o={n:foodName(n),q,u:g('pu'),x:g('px'),mn:old?.mn||0,loc:g('pl'),...imO(),ts:now()};if(id){Object.assign(old,o);old.mx=Math.max(old.mx||0,q,1)}else S.fridge.push({id:'f'+uid(),mx:Math.max(q,1),...o});fl=o.loc;save();dlg._dirty=false;dlg.close();render()},
  fdel:id=>deleteFridgeProduct(id),
  ftrash:(id,t)=>{t?.blur();deleteFridgeProduct(id)},
  pickdate:()=>{const x=$('#px').value,d=new Date(x+'T00:00');PD={y:d.getFullYear(),m:d.getMonth(),sel:x};cal()},
  cm:id=>{PD.m+=+id;if(PD.m<0){PD.m=11;PD.y--}if(PD.m>11){PD.m=0;PD.y++}cal()},cpick:id=>{PD.sel=id;cal()},
  cq:id=>{PD.sel=iso(+id);const d=new Date(PD.sel+'T00:00');PD.y=d.getFullYear();PD.m=d.getMonth();cal()},
  cok:()=>{$('#px').value=PD.sel;$('#pxb span').textContent=fD(PD.sel);dlg2.close()},
  sadd:n=>{addShop(n);save();if(dlg.open&&['ex','lo'].includes(dlg.dataset.k))showSum(dlg.dataset.k);if(tab==2)render()},
  sadd2:()=>{const el=$('#sn');const v=cap(el?.value||'');if(v){addShop(v);save();render()}},
  sdel:(id,t)=>{const s=S.shop.find(x=>x.id==id),r=t.closest('.sl'),go=()=>{s.d=1;s.ts=now();save();render()};if(r){r.style.transition='opacity .25s,transform .25s';r.style.opacity='0';r.style.transform='translateX(50px)';setTimeout(go,250)}else go()},
  bought:id=>{const s=S.shop.find(x=>x.id==id);if(!s)return;const f=FR().find(x=>foodCanSatisfy(x.n,s.n));if(f)bform(id);else{s.d=1;s.ts=now();save();render();fform(null,cap(s.n))}},
  bsave:id=>{const s=S.shop.find(x=>x.id==id);if(!s)return;const f=FR().find(x=>foodCanSatisfy(x.n,s.n)),a=+$('#bq').value||0,u=$('#bu').value;if(!f)return dlg.close();if(a<=0)return T('Укажите, сколько купили');if(u==f.u)f.q=fm(f.q+a);else{f.u=u;f.q=a}f.mx=Math.max(f.mx||0,f.q);f.x=$('#px').value;f.ts=now();s.d=1;s.ts=now();save();dlg.close();render();T(`Добавлено: ${a} ${u} — ${f.n}`)},
  /* уведомления */
  ndel:(id,t)=>removeNoteAnimated(id,t.closest('.li-wrap')),
  ndelall:()=>{const wraps=$$('#bell_list .li-wrap');wraps.forEach((w,i)=>{w.classList.add('rm');w.style.transitionDelay=i*25+'ms'});setTimeout(()=>{notes().forEach(n=>S.dis[n.k]=1);save(1);chrome();showBell(true)},wraps.length*25+300)},
  nshow:()=>{const r=dlg.open?dlg.getBoundingClientRect():null,restore=notes().filter(n=>S.dis[n.k]).map(n=>n.k);S.dis={};save(1);chrome();if(dlg.open)showBell(true,r,restore);else render()},

  /* профиль */
  webUpdateLater:closeWebUpdateDialog,
  webUpdateApply:webUpdateStart,
  avatarPick:()=>$('#profile_avatar_file')?.click(),
  avatarEdit:()=>{const role=adm()?'admin':'guest',image=S[avatarRoleField(role)];if(image)openAvatarEditor(image,role,avatarCropSettings(role))},
  avatarEditCancel:cancelAvatarEditor,
  avatarEditSave:saveAvatarEditor,
  avatarEditReset:resetAvatarEditorCrop,
  avatarRemove:()=>{const role=adm()?'admin':'guest';S[avatarRoleField(role)]='';S[role==='admin'?'avatarCropCook':'avatarCropGuest']=cleanAvatarCrop(null);saveNow();render();T('Аватарка удалена')},
  role:id=>{const field=$('#profile_name');if(field)saveProfileName(field);if(id=='admin'&&S.role!='admin'){showPinModal('login');return}applyRole(id)},
  quickRole:()=>{if(adm()){applyRole('guest');T('Режим клиента включён')}else showPinModal('login')},
  pin:()=>showPinModal('change'),
  pin_ok:()=>{if(Date.now()<(dlg2._pinRejectUntil||0))return;const p=($('#pin_inp')?.value||'').trim();if(p===S.pin){dlg2._pinRejectUntil=0;dlg2.close();applyRole('admin');T('Режим повара включён')}else{dlg2._pinRejectUntil=Date.now()+500;const i=$('#pin_inp'),m=$('#pinError');if(m){m.textContent='Неверный PIN-код';m.hidden=false;requestAnimationFrame(()=>{if(!m.hidden&&m.textContent)m.classList.add('show')})}if(i){i.value='';i.classList.remove('pin-invalid');void i.offsetWidth;i.classList.add('pin-invalid');i.focus()}}},
  pin_save:()=>{const p=($('#pin_inp')?.value||'').trim();if(/^\d{3,8}$/.test(p)){S.pin=p;save();dlg2.close();T('Пин-код повара изменён')}else T('Введите от 3 до 8 цифр')},
  hue:(id,t)=>{setAccHue(+id);saveNow();themeBlend(()=>{theme();render()})},
  tmode:(id,t)=>{hap(8);const dark=m=>m==='indigo'||m==='violet',prev=effMode(),next=id==='auto'?(sysDark()?'indigo':'yapkg'):id;S.tmode=id;saveNow();const apply=()=>{theme();render()};if(prev===next){apply();return}if(dark(prev)!==dark(next))themeSwap(apply,t);else themeBlend(apply)},
  notif:async(_,t)=>{
    const LN=capPlugin('LocalNotifications');
    if(!S.notif){
      let ok=false;
      try{if(LN){await ensurePushChannel(LN);const perm=await LN.requestPermissions();ok=perm.display==='granted'||perm.receive==='granted'}else if('Notification' in window){ok=(await Notification.requestPermission())=='granted'}}catch(e){T(`Не удалось запросить разрешение уведомлений: ${e.message||e}`);return}
      if(!ok){T('Системные пуши доступны в APK. Здесь работает колокольчик.');return}
    }
    S.notif=!S.notif;t.classList.toggle('on',S.notif);t.setAttribute('aria-checked',String(S.notif));save(1);await schedSys(true);if(S.notif)await scheduleTimerNotification();else await cancelTimerNotification();setTimeout(render,200);
  },
  ntest:async()=>{const ok=await pushNow('Едулька','Пуш-уведомление работает отлично!');T(ok?'Пуш-уведомление отправлено':'Не удалось отправить системное уведомление — проверьте разрешения Android')},
  /* telegram */
  tgsave:()=>{const tk=($('#tgt')?.value||'').trim();const ch=($('#tgc')?.value||'').trim();if(!/^\d+:[\w-]+$/.test(tk))return T('Токен бота выглядит иначе: 123456:ABC-DEF');if(!/^-?\d+$/.test(ch))return T('Chat ID — это число (или -100… для канала)');S.tg={token:tk,chat:ch};save(1);T('Telegram-пуши включены')},
  tgtest:async()=>{if(!tgOK())return T('Сначала сохраните токен и Chat ID');const ok=await tgSend('Проверка связи — пуши работают!');T(ok?'Тестовое сообщение отправлено':'Не удалось отправить — проверьте токен и Chat ID')},
  tgsend:async()=>{if(!tgOK())return T('Сначала сохраните токен и Chat ID');const o=OR().slice(-1)[0];const ok=await tgSend(`${who()} на связи${o?`: заказ «${ordItems(o)}» — ${STL[o.st]||o.st}`:''}`);T(ok?'Статус отправлен':'Не удалось отправить')},
  /* синхронизация */
  auto:(_,t)=>{S.auto=!S.auto;t.classList.toggle('on',S.auto);t.setAttribute('aria-checked',String(S.auto));if(IS_NATIVE){S.yt=cleanTok($('#yt')?.value||S.yt);S.yf=$('#yf')?.value.trim()||S.yf}else S.gcid=($('#gcid')?.value||S.gcid||'').trim();save(1);S.auto&&syncConfigured()&&sync(1)},
  gconnect:async()=>{S.gcid=($('#gcid')?.value||S.gcid||'').trim();if(!S.gcid)return T('Введите Google OAuth Web Client ID');save(1);try{if(!googleIdentityReady()){const loaded=await loadGoogleIdentity();if(loaded!=='ready'){const reason=loaded==='network-error'?'Браузер не смог получить файл: возможны DNS, прокси, сеть или блокировщик.':loaded==='timeout'?'Загрузка не завершилась за 9 секунд: проверьте соединение, прокси и блокировщики.':'Файл пришёл, но API входа не появился; возможно, скрипт фильтруется или изменяется расширением.';throw new Error(`Google Identity Services (${reason}) · accounts.google.com/gsi/client. Это до OAuth Client ID и не связано с Authorized JavaScript origins.`)}T('Модуль входа Google готов. Нажмите «Подключить Google Drive» ещё раз.');return}await googleAccessToken(true);T('Google Drive подключён. Нажмите «Синхронизировать» для обмена данными')}catch(e){S.gErr=String(e?.message||e);if(tab===4)render();T(S.gErr)} },
  syncnow:async()=>{const b=document.querySelector('[data-a=syncnow]');if(!b||b.disabled)return;setSyncButtonBusy(true);if($('#sync-status-text'))$('#sync-status-text').textContent='Синхронизация…';if(IS_NATIVE){S.yt=cleanTok($('#yt')?.value||S.yt);if($('#yt'))$('#yt').value=S.yt;S.yf=($('#yf')?.value.trim())||S.yf||'app:/kitchen-sync.json'}else S.gcid=($('#gcid')?.value||S.gcid||'').trim();save(1);let ok=false;try{ok=await sync(1)}finally{setSyncButtonBusy(false);const btn=document.querySelector('[data-a=syncnow]');if(btn){btn.classList.toggle('sync-done',!!ok);setTimeout(()=>btn.classList.remove('sync-done'),2600)}}},
  sbGuideToggle:()=>openSBGuide(1),
  sbAuthCancel:()=>dlg2.dataset.k?.startsWith('sb-recovery-')?SB.cancelRecovery():dlg2.close(),
  sbRecoveryCancel:()=>SB.cancelRecovery(),
  sbRecoveryConnect:connectSBRecoveryProject,
  sbRecoverySave:saveSBRecoveryPassword,
  sbCredentialsNext:()=>{const url=String($('#sbUrl')?.value??SB.form.url??'').trim(),key=String($('#sbKey')?.value??SB.form.key??'').trim();SB.form.url=url;SB.form.key=key;if(!/^https?:\/\/[a-z0-9.-]+(?::\d+)?(?:\/.*)?$/i.test(url)){setSBAuthError('Введите корректный Project URL, например https://xxxx.supabase.co.');$('#sbUrl')?.focus();return}if(!key){setSBAuthError('Введите публичный publishable или anon key.');$('#sbKey')?.focus();return}S.sbUrl=url;S.sbKey=key;save(1);openSBLoginDialog()},
  sbCredentialsBack:()=>openSBConnectionDialog(),
  sbTogglePassword:(_,button)=>{const input=$('#sbPassword');if(!input)return;const start=input.selectionStart,end=input.selectionEnd,scroll=dlg2.scrollTop,reveal=input.type==='password';input.type=reveal?'text':'password';button.textContent=reveal?'Скрыть':'Показать';button.setAttribute('aria-label',reveal?'Скрыть пароль':'Показать пароль');button.setAttribute('aria-pressed',String(reveal));input.focus({preventScroll:true});try{if(start!=null&&end!=null)input.setSelectionRange(start,end)}catch(e){}dlg2.scrollTop=scroll},
  sbGuidePrev:()=>openSBGuide(SB.guideStep-1),
  sbGuideNext:()=>openSBGuide(SB.guideStep+1),
  sbGuideClose:()=>{SB.guideOpen=false;dlg2.close()},
  sbPaste:async id=>sbPasteField(id),
  sbCopyMembersSql:async()=>{const sql="insert into private.edulka_members (user_id)\nselect id from auth.users\nwhere lower(email) in (lower('FIRST_FAMILY_EMAIL'), lower('SECOND_FAMILY_EMAIL'))\non conflict (user_id) do nothing;";try{if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');await navigator.clipboard.writeText(sql);SB.statusMsg='SQL-шаблон скопирован. Замените адреса на email пользователей семьи и выполните его в SQL Editor.'}catch(e){const box=document.createElement('textarea');box.value=sql;box.style.cssText='position:fixed;opacity:0';document.body.appendChild(box);box.select();try{document.execCommand('copy');SB.statusMsg='SQL-шаблон скопирован. Замените адреса на email пользователей семьи и выполните его в SQL Editor.'}catch(_){SB.statusMsg='Буфер недоступен. Откройте docs/SUPABASE_PILOT.md и скопируйте шаблон вручную.'}box.remove()}if($('#sbGuideFeedback'))$('#sbGuideFeedback').textContent=SB.statusMsg;render()},
  sbLogin:async()=>{
    const authDialog=dlg2.dataset.k==='sb-login',url=String($('#sbUrl')?.value??SB.form.url??S.sbUrl??'').trim(),key=String($('#sbKey')?.value??SB.form.key??S.sbKey??'').trim(),email=String($('#sbEmail')?.value??SB.form.email??'').trim(),password=String($('#sbPassword')?.value??SB.form.password??'');
    SB.form={...SB.form,url,key,email,password};
    if(!url||!key){setSBAuthError('Сначала укажите Project URL и публичный ключ.');if(authDialog)openSBConnectionDialog();return}
    if(!email){setSBAuthError('Введите email пользователя.');$('#sbEmail')?.focus();return}
    if(!password){setSBAuthError('Введите пароль пользователя.');$('#sbPassword')?.focus();return}
    S.sbUrl=url;S.sbKey=key;save(1);SB.statusMsg='Подключаем семейный аккаунт…';setSBAuthError('');
    const submitButton=dlg2.querySelector('[data-a="sbLogin"]'),submitLabel=submitButton?.querySelector('span'),originalLabel=submitLabel?.textContent||'Войти';
    if(authDialog&&submitButton){submitButton.disabled=true;submitButton.setAttribute('aria-busy','true');if(submitLabel)submitLabel.textContent='Подключаем…'}
    if(!authDialog)render();
    try{
      await SB.signIn(url,key,email,password);SB.form.password='';S.sbErr='';
      if(authDialog){SB.statusMsg='Вход выполнен. Запускаем синхронизацию…';if(submitLabel)submitLabel.textContent='Синхронизируем…';await SB.startPilot();dlg2.close();render();T(SB.statusMsg);return}
      SB.statusMsg='Вход выполнен. Можно запустить синхронизацию.';if($('#sbGuideFeedback'))$('#sbGuideFeedback').textContent=SB.statusMsg;render();
    }catch(e){SB.fail(e);if(authDialog)setSBAuthError(SB.statusMsg||'Не удалось подключиться. Проверьте данные и попробуйте ещё раз.');else if($('#sbGuideFeedback'))$('#sbGuideFeedback').textContent=SB.statusMsg}
    finally{if(authDialog&&submitButton?.isConnected){submitButton.disabled=false;submitButton.removeAttribute('aria-busy');if(submitLabel)submitLabel.textContent=originalLabel}}
  },
  sbEditCredentials:()=>openSBConnectionDialog(),
  sbStart:async()=>{if(!SB.user){if(!String(S.sbUrl||SB.form.url||'').trim()||!String(S.sbKey||SB.form.key||'').trim())openSBConnectionDialog();else openSBLoginDialog();return}if(!await appConfirm({title:'Запустить синхронизацию?',message:'Данные на этом устройстве объединятся с Supabase. Google Drive и Яндекс.Диск останутся включены.',accept:'Запустить'}))return;sbActionAnim('sbStart');SB.statusMsg='Запускаем синхронизацию и Realtime…';render();try{await SB.startPilot();render()}catch(e){SB.fail(e)}},
  sbSync:async()=>{sbActionAnim('sbSync');SB.statusMsg='Сверяем данные и фотографии…';render();try{await SB.syncNow();SB.statusMsg='Сверка завершена.';render()}catch(e){SB.fail(e)}},
  sbRepair:async()=>{if(!SB.user){SB.statusMsg='Войдите, чтобы переподключить Supabase.';render();return}sbActionAnim('sbRepair');SB.statusMsg='Переподключаем Realtime и проверяем Storage…';render();try{SB.stopChannel();await SB.attachChannel();await SB.fullSync(true);S.sbErr='';SB.statusMsg='Связь восстановлена, проверка завершена.';render()}catch(e){SB.fail(e)}},
  sbPause:async()=>{sbActionAnim('sbPause',true);SB.statusMsg='Останавливаем Supabase-синхронизацию…';render();await SB.pause();SB.statusMsg='Синхронизация Supabase остановлена. Google Drive и Яндекс.Диск не затронуты.';render()},
  sbLogout:async()=>{try{await SB.signOut();SB.form.password='';S.sbErr='';SB.statusMsg='Вы вышли из Supabase.';render()}catch(e){SB.fail(e)}},
  code:()=>{dlg.dataset.k='';dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Код синхронизации</h2><div class="hint">Скопируйте код на другом устройстве, вставьте сюда и нажмите «Объединить».</div><textarea class="in code" id="sc">${esc(JSON.stringify(pack()))}</textarea><div class="row end"><button class="btn2 rp" data-a="ccopy">${ic('copy',20)}<span>Копировать</span></button><button class="btn rp" data-a="cmerge"><span>Объединить</span></button></div></div>`;openD(dlg)},
  ccopy:()=>{$('#sc').select();try{navigator.clipboard.writeText($('#sc').value)}catch(e){document.execCommand('copy')}T('Скопировано')},
  cmerge:()=>{try{merge(JSON.parse($('#sc').value));save(1);dlg.close();render();T('Данные объединены')}catch(e){T('Код не распознан')}},
  export:exportJSON,
  /* категории */
  cadd:()=>{const v=cap($('#nc').value);if(v&&!S.cats.includes(v)){S.cats.push(v);const u=($('#ncu')?.value||'').trim();S.catIc[v]=u||suggestCatIc(v);S.cu=now();save();render();T('Категория добавлена')}},
  cdel:async id=>{if(DL().some(d=>d.c==id))return T('В категории есть блюда');if(!await appConfirm({title:'Удалить категорию?',message:`Категория «${id}» будет удалена.`,accept:'Удалить'}))return;S.cats=S.cats.filter(c=>c!=id);delete S.catIc[id];S.cu=now();save();render()},
  reset:async()=>{if(await appConfirm({title:'Сбросить данные?',message:'Меню и холодильник вернутся к исходному состоянию.',accept:'Сбросить'})){localStorage.removeItem(KEY);localStorage.removeItem(PROFILE_KEY);if(APP_CHANNEL!=='beta')try{localStorage.removeItem('dom3')}catch(e){}S=DEF();render();T('Сброшено')}}
};

const cleanRecipeTitle=v=>cap(v).replace(/\s*[—–-]\s*классический рецепт в домашних условиях с фото\s*$/i,'').trim();
function bridgePreviewHtml(d){
  const ingredients=d.ingredients.map(x=>`<li class="bridge-preview-ing"><span class="bridge-preview-thumb">${x.image?`<img src="${esc(x.image)}" alt="">`:ic('photo',18)}</span><span><b>${esc(x.name||'Продукт')}</b><small>${esc([x.amount,x.unit].filter(Boolean).join(' ')||'по вкусу')}</small></span></li>`).join('');
  const steps=d.steps.map((x,i)=>`<li><b>Шаг ${i+1}</b><p>${esc(cleanRecipeStep(x.text))}</p></li>`).join('');
  const meta=[d.cookMinutes?`${d.cookMinutes} мин`:null,d.servings?`${d.servings} порц.`:null,d.calories?`${d.calories} ккал`:null].filter(Boolean);
  return`<article class="bridge-live-card">${d.image?`<img class="bridge-live-hero" src="${esc(d.image)}" alt="Фото блюда">`:''}<div class="bridge-live-body"><div class="bridge-live-meta">${meta.map(x=>`<span>${esc(x)}</span>`).join('')}</div><h3>${esc(d.title||'Название блюда')}</h3><section><h4>Ингредиенты · ${d.ingredients.length}</h4><ul class="bridge-preview-list">${ingredients||'<li class="bridge-empty">Нет ингредиентов</li>'}</ul></section><section><h4>Шаги · ${d.steps.length}</h4><ol class="bridge-preview-steps">${steps||'<li class="bridge-empty">Нет шагов</li>'}</ol></section></div></article>`;
}
function normalizeBridgeIngredient(item){
  const x={...(item||{})};let name=String(x.name||'').trim(),amount=String(x.amount||'').trim(),unit=String(x.unit||'').trim();
  const unitRe='(г|гр|грамм(?:а|ов)?|кг|мл|л|шт\\.?|ст\\.?\\s*л\\.?|ч\\.?\\s*л\\.?)';
  const tail=new RegExp('^(.*?)(?:\\s*[-–—]\\s*|\\s+)(\\d+(?:[.,]\\d+)?)\\s*'+unitRe+'\\s*$','i').exec(name);
  if(tail){name=tail[1].trim();if(!amount)amount=tail[2].replace(',','.');if(!unit)unit=tail[3]}
  const qty=new RegExp('^\\s*[-–—]?\\s*(\\d+(?:[.,]\\d+)?)\\s*'+unitRe+'?\\s*$','i').exec(amount);
  if(qty){amount=qty[1].replace(',','.');if(!unit)unit=qty[2]||''}
  unit=unit.toLowerCase().replace(/\./g,'').trim();
  if(/^(г|гр|грамм(а|ов)?)$/.test(unit))unit='г';else if(unit==='кг')unit='кг';else if(unit==='мл')unit='мл';else if(unit==='л')unit='л';else if(/^шт/.test(unit))unit='шт';else if(/^ст\s*л$/.test(unit))unit='ст. л.';else if(/^ч\s*л$/.test(unit))unit='ч. л.';
  return{...x,name,amount,unit};
}
function renderBridgeEditor(){
  const d=dlg2._bridgeDraft;if(!d)return;
  const ingredientRows=d.ingredients.map((x,i)=>`<div class="bridge-ing-row" data-index="${i}"><span class="bridge-edit-thumb">${x.image?`<img src="${esc(x.image)}" alt="Фото: ${esc(x.name)}">`:ic('photo',20)}</span><div class="bridge-ing-fields"><label>Продукт<input class="in" data-ing-field="name" value="${esc(x.name||'')}" placeholder="Название продукта"></label><div class="bridge-ing-amount"><label>Количество<input class="in" data-ing-field="amount" value="${esc(x.amount||'')}" placeholder="Например, 200"></label><label>Единица<input class="in" data-ing-field="unit" value="${esc(x.unit||'')}" placeholder="г, мл, шт."></label></div></div><button type="button" class="bridge-remove" data-a="bridgeRemoveIngredient" data-id="${i}" aria-label="Удалить ингредиент">×</button></div>`).join('');
  const stepRows=d.steps.map((x,i)=>`<div class="bridge-step-row"><div class="bridge-step-title"><b>Шаг ${i+1}</b><button type="button" class="bridge-remove" data-a="bridgeRemoveStep" data-id="${i}" aria-label="Удалить шаг">×</button></div><textarea class="in bridge-step-text" data-step-index="${i}" rows="3" placeholder="Текст шага">${esc(x.text||'')}</textarea></div>`).join('');
  dlg2.innerHTML=`<div class="dc bridge-dialog"><div class="hd"></div><div class="bridge-heading"><div><h2>Импорт рецепта</h2><p class="hint">Распознанные данные редактируются слева; справа показано, как они будут выглядеть в Едульке.</p></div><span class="bridge-source">${esc(d.source||'Рецепт')}</span></div><div class="bridge-workspace"><section class="bridge-editor"><div class="bridge-edit-block"><h3>Блюдо</h3><label class="l">Название<input class="in" id="bridge_title" value="${esc(d.title)}"></label><div class="bridge-meta-grid"><label>Время, мин<input class="in" id="bridge_cook" type="number" min="0" value="${d.cookMinutes??''}"></label><label>Порций<input class="in" id="bridge_servings" type="number" min="1" value="${d.servings??''}"></label><label>Ккал<input class="in" id="bridge_calories" type="number" min="0" value="${d.calories??''}"></label></div></div><div class="bridge-edit-block"><div class="bridge-block-heading"><h3 data-bridge-heading="ingredients">Ингредиенты · ${d.ingredients.length}</h3><button type="button" class="btn3 rp" data-a="bridgeAddIngredient">＋ Добавить</button></div><div class="bridge-ing-list">${ingredientRows||'<p class="bridge-empty">Ингредиентов пока нет.</p>'}</div></div><div class="bridge-edit-block"><div class="bridge-block-heading"><h3 data-bridge-heading="steps">Шаги · ${d.steps.length}</h3><button type="button" class="btn3 rp" data-a="bridgeAddStep">＋ Добавить</button></div><div class="bridge-step-list">${stepRows||'<p class="bridge-empty">Шагов пока нет.</p>'}</div></div></section><aside class="bridge-preview-pane"><div class="bridge-preview-heading"><b>Предпросмотр блюда</b><span>Обновляется при редактировании</span></div><div id="bridge_live_preview">${bridgePreviewHtml(d)}</div></aside></div><div class="row end bridge-actions"><button class="btn3 rp" data-a="cclose">Отмена</button><button class="btn rp" data-a="recipeBridgeApply">Импортировать рецепт</button></div></div>`;
}
function bridgeSyncDraft(){
  const d=dlg2._bridgeDraft;if(!d)return;
  d.title=$('#bridge_title')?.value.trim()||'';
  d.cookMinutes=$('#bridge_cook')?.value||'';d.servings=$('#bridge_servings')?.value||'';d.calories=$('#bridge_calories')?.value||'';
  d.ingredients=[...dlg2.querySelectorAll('.bridge-ing-row')].map(row=>{const old=d.ingredients[+row.dataset.index]||{};const v=k=>row.querySelector(`[data-ing-field="${k}"]`)?.value.trim()||'';return{...old,name:v('name'),amount:v('amount'),unit:v('unit')}});
  d.steps=[...dlg2.querySelectorAll('[data-step-index]')].map(el=>({...d.steps[+el.dataset.stepIndex],text:el.value}));
  const preview=$('#bridge_live_preview');if(preview)preview.innerHTML=bridgePreviewHtml(d);
  const iHeading=dlg2.querySelector('[data-bridge-heading="ingredients"]'),sHeading=dlg2.querySelector('[data-bridge-heading="steps"]');if(iHeading)iHeading.textContent=`Ингредиенты · ${d.ingredients.length}`;if(sHeading)sHeading.textContent=`Шаги · ${d.steps.length}`;
}
function renderBridgeImport(payload){
  const r=payload.recipe;
  dlg2._externalRecipe=payload;dlg2._bridgeDraft={title:cleanRecipeTitle(r.title||''),description:r.description||'',image:r.image||'',source:r.source||'КУХНЯ.РФ',cookMinutes:r.cookMinutes??'',servings:r.servings??'',calories:r.calories??'',ingredients:(r.ingredients||[]).map(normalizeBridgeIngredient),steps:(r.steps||[]).map(x=>({...x,text:x.text||''}))};
  dlg2.dataset.k='external-recipe';dlg2._dirty=false;renderBridgeEditor();openD(dlg2);
}
dlg2.addEventListener('input',e=>{
  if(dlg2.dataset.k==='external-recipe')bridgeSyncDraft();
  if(!e.target.matches('[data-review-stock]'))return;
  const [i]=e.target.dataset.reviewStock.split(':').map(Number),row=dlg2._cookReview?.rows?.[i];if(!row||row.exactAfter>0)return;
  const fields=[...dlg2.querySelectorAll(`[data-review-stock^="${i}:"]`)],done=fields.length&&fields.every(x=>Number(x.value)===0),buy=dlg2.querySelector(`[data-review-buy="${i}"]`);if(buy)buy.checked=done;
});
A.bridgeAddIngredient=()=>{bridgeSyncDraft();dlg2._bridgeDraft.ingredients.push({name:'',amount:'',unit:'',image:''});renderBridgeEditor()};
A.bridgeRemoveIngredient=i=>{bridgeSyncDraft();dlg2._bridgeDraft.ingredients.splice(+i,1);renderBridgeEditor()};
A.bridgeAddStep=()=>{bridgeSyncDraft();dlg2._bridgeDraft.steps.push({text:'',durationMinutes:null,ingredientRefs:[]});renderBridgeEditor()};
A.bridgeRemoveStep=i=>{bridgeSyncDraft();dlg2._bridgeDraft.steps.splice(+i,1);renderBridgeEditor()};
window.__EDULKA_IMPORT_HANDLER__=payload=>{if(!payload||!payload.id||!payload.recipe)return;renderBridgeImport(payload)};
A.recipeBridgeApply=async()=>{
  const p=dlg2._externalRecipe;if(!p)return;bridgeSyncDraft();const d=dlg2._bridgeDraft,r=p.recipe;
  const title=cleanRecipeTitle(d.title),cleanIngredients=d.ingredients.map(normalizeBridgeIngredient).filter(x=>x.name.trim()),ingredientLines=cleanIngredients.map(x=>[x.amount,x.unit,x.name].filter(Boolean).join(' ').trim()),stepLines=d.steps.map(x=>cleanRecipeStep(x.text)).filter(Boolean);
  const numeric=v=>v===''||v==null?null:Math.max(0,Number(v)||0);
  const cookMinutes=numeric(d.cookMinutes),servings=numeric(d.servings),calories=numeric(d.calories);
  if(!title||!cleanIngredients.length||!stepLines.length){T('Нужны название, хотя бы один ингредиент с названием и один шаг');return}
  let image=d.image||'';
  if(image)try{const res=await fetch(image,{mode:'cors',credentials:'omit'});if(!res.ok)throw 0;const blob=await res.blob();if(!blob.type.startsWith('image/')||blob.size>8*1024*1024)throw 0;image=await new Promise((ok,no)=>readImg(blob,ok,no))}catch(e){/* keep remote URL if CORS blocks local storage */}
  const ing=ingredientLines.join('\n'),st=stepLines.join('|'),data={...r,title,cookMinutes,servings,calories,ingredients:cleanIngredients.map(x=>({...x})),steps:d.steps.filter(x=>x.text.trim()).map(x=>({...x}))};
  const o={id:'d'+uid(),n:cap(title),c:S.cats[0],t:cookMinutes||0,k:calories||0,b:Math.max(1,servings||2),ps:'',tg:'',ing,st,img:image,ibg:'',ts:now(),recipeData:data};
  S.dishes.unshift(o);save();dlg2.close();render();const remotePhotos=image.startsWith('http')||d.ingredients.some(x=>x.image);T(remotePhotos?'Рецепт добавлен; фото ингредиентов показаны в данных рецепта и могут требовать сети':'Рецепт импортирован');
  window.postMessage({type:'EDULKA_RECIPE_IMPORT_ACK',id:p.id,imported:true},location.origin);
};

/* Channel switching: click the beta badge to return to Stable; three version clicks open Beta from Stable. */
(()=>{const ver=document.getElementById('ver');if(!ver)return;ver.classList.toggle('beta',APP_CHANNEL==='beta');ver.style.cursor='pointer';let clicks=0,timer=0;ver.title=APP_CHANNEL==='beta'?'Нажмите, чтобы открыть Stable':'Трижды нажмите, чтобы открыть Beta';ver.addEventListener('click',e=>{e.preventDefault();if(APP_CHANNEL==='beta'){location.assign('https://m1rden.github.io/Edulka/');return}clicks++;clearTimeout(timer);if(clicks>=3){location.assign('https://m1rden.github.io/Edulka/beta/');return}timer=setTimeout(()=>{clicks=0},700)})})();

/* ================= События / ввод ================= */
let cartEvtT=0;
function fireCartEvt(){ /* «Анечка добавила в корзину» повару: телеграм (если настроен) + в колокольчик через заметку заказа */
  if(adm()||!tgOK())return;
  clearTimeout(cartEvtT);
  cartEvtT=setTimeout(()=>{const it=cids().map(id=>`${dish(id)?.n} ×${S.cart[id]}`).join(', ');if(it)tgSend(`Анечка добавила в корзину: ${it}`)},3500);
}
function setQty(id,dv){const p=S.cart[id]||0,n=p+dv;if(n>0)S.cart[id]=n;else delete S.cart[id];save();hap(8);patch(id,p==0,dv>0)}

const cookLoginLockIcon='<svg class="animateicon-lock-keyhole" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="lock-keyhole-body"><path d="M16.4964 9V6.5C16.4964 4.01472 14.4817 2 11.9964 2C9.51112 2 7.4964 4.01472 7.4964 6.5V9"/><path d="M13.4958 9H10.4964C8.16158 9 6.99417 9 6.11049 9.47237C5.41275 9.84535 4.84128 10.4169 4.46837 11.1146C3.99608 11.9984 3.99619 13.1658 3.99641 15.5006C3.99662 17.835 3.99673 19.0023 4.46907 19.8858C4.84203 20.5835 5.41347 21.1548 6.11115 21.5277C6.99475 22 8.16197 22 10.4964 22H13.4958C15.8304 22 16.9978 22 17.8814 21.5277C18.5791 21.1548 19.1506 20.5833 19.5235 19.8856C19.9958 19.0019 19.9958 17.8346 19.9958 15.5C19.9958 13.1654 19.9958 11.9981 19.5235 11.1144C19.1506 10.4167 18.5791 9.84525 17.8814 9.47231C16.9978 9 15.8304 9 13.4958 9Z"/><circle class="lock-keyhole-dot" cx="11.9964" cy="15.5" r="2"/></g></svg>';
function showPinModal(mode='login'){
  const isLogin=mode=='login';
  dlg2.dataset.k='pin';dlg2._pinRejectUntil=0;
  dlg2.innerHTML=`<div class="dc"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><div class="pin-heading-icon ${isLogin?'is-login':''}">${isLogin?cookLoginLockIcon:ic('pin',20)}</div><div><h2 style="font-size:18px">${isLogin?'Вход для повара':'Новый пин-код'}</h2>${isLogin?'':`<div class="hint" style="margin:0">Придумайте новый код (3–8 цифр)</div>`}</div></div>
  <input class="in pin-in" id="pin_inp" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autocomplete="off" aria-describedby="pinError">
  <div class="pin-error" id="pinError" role="alert" hidden></div>
  <div class="row center pin-actions" style="margin-top:16px"><button type="button" class="btn3 rp" data-a="cclose">Отмена</button><button type="button" class="btn rp pin-submit" data-a="${isLogin?'pin_ok':'pin_save'}">${isLogin?'Войти':'Сохранить'}</button></div></div>`;
  openD(dlg2);setTimeout(()=>$('#pin_inp')?.focus(),80);
}

function showGoogleGuide(){
  dlg.dataset.k='gdrive-guide';dlg._dirty=false;
  dlg.innerHTML=`<div class="dc gdrive-guide"><div class="hd"></div><h2>Подключение Google Drive</h2><p class="hint">Окно настроек создаётся один раз владельцем приложения. Один и тот же Web Client ID используется на всех устройствах.</p><ol class="gdrive-steps"><li><b>Создайте проект</b><p><a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">Google Cloud Console → Create project</a>.</p></li><li><b>Включите Google Drive API</b><p><a href="https://console.cloud.google.com/apis/library/drive.googleapis.com" target="_blank" rel="noopener">Откройте Drive API</a> и нажмите «Включить».</p></li><li><b>Настройте экран согласия OAuth</b><p>В <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener">Google Auth Platform</a> задайте название приложения. Если режим «Тестирование» — внесите аккаунты в тестовые пользователи.</p></li><li><b>Создайте Web Client ID</b><p>В <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">учётных данных</a> выберите «Создать учётные данные» → «Идентификатор клиента OAuth» → «Веб-приложение».</p><p>В разрешённые источники JavaScript добавьте <code>https://m1rden.github.io</code> (только origin, без пути). URI перенаправления не нужен.</p></li><li><b>Подключите Едульку</b><p>Скопируйте Client ID в настройки приложения на устройствах, нажмите «Подключить Google Drive», разрешите доступ и затем нажмите «Синхронизировать».</p></li></ol><div class="gdrive-scope"><b>Что хранится в Google</b><p>Только отдельные файлы в закрытой папке <code>appDataFolder</code>. Синхронизация Google не объединяется автоматически с Яндекс.Диском. Токен доступа не пересылайте.</p></div><div class="row end"><button class="btn rp" data-a="close">Понятно</button></div></div>`;
  try{openD(dlg)}catch(e){dlg.setAttribute('open','');lockPage()}
}
function showYGuide(){
  dlg.dataset.k='';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div><h2>Как настроить Яндекс Диск без ошибки 401</h2><div class="hint" style="margin-bottom:12px">Ошибка 401 обычно означает, что токен неполный или у приложения не хватает прав.</div>
  <div class="guide-step"><b>1. Создайте приложение</b><a class="guide-link" href="https://oauth.yandex.ru/" target="_blank" rel="noopener">Открыть oauth.yandex.ru</a> → «Создать» → «Для доступа к API или отладки».</div>
  <div class="guide-step"><b>2. Добавьте права отдельно</b>В поле «Доступ к данным» включите каждое право отдельной строкой:<button type="button" class="guide-copy" data-a="copyText" data-id="cloud_api:disk.app_folder"><code>cloud_api:disk.app_folder</code>${ic('copy',15)}</button><button type="button" class="guide-copy" data-a="copyText" data-id="cloud_api:disk.read"><code>cloud_api:disk.read</code>${ic('copy',15)}</button><button type="button" class="guide-copy" data-a="copyText" data-id="cloud_api:disk.write"><code>cloud_api:disk.write</code>${ic('copy',15)}</button></div>
  <div class="guide-step"><b>3. Получите токен</b>Скопируйте ссылку ниже, замените Client ID на свой и откройте её:<button type="button" class="guide-copy" data-a="copyText" data-id="https://oauth.yandex.ru/authorize?response_type=token&client_id=ВАШ_CLIENT_ID"><code>https://oauth.yandex.ru/authorize?response_type=token&amp;client_id=ВАШ_CLIENT_ID</code>${ic('copy',15)}</button></div>
  <div class="guide-step"><b>4. Вставьте токен</b>Можно скопировать сам токен, начинающийся обычно с <code>y0_AgAAA</code>, или всю адресную строку авторизации. Едулька выделит токен автоматически. Пути папок тоже копируются нажатием: <button type="button" class="guide-copy inline" data-a="copyText" data-id="app:/"><code>app:/</code>${ic('copy',14)}</button> <button type="button" class="guide-copy inline" data-a="copyText" data-id="disk:/"><code>disk:/</code>${ic('copy',14)}</button>.</div>
  <div class="row center" style="margin-top:14px"><button class="btn rp" style="width:100%" data-a="close">Понятно, спасибо!</button></div></div>`;
  openD(dlg);
}

/* обратный отсчёт для гостя: «как курьер» — статус заказа и сколько ждать */
function orderEta(o){
  const ids=Object.keys(o.c||{}).filter(id=>dish(id));
  const total=ids.reduce((a,id)=>a+recipeMinutes(dish(id),recipePortions(dish(id),o.c[id])),0);
  const cooked=(o.cookStart||o.ts||Date.now()), left=Math.max(0,total*60000-(Date.now()-cooked));
  return{total,left,ready:new Date(cooked+total*60000)};
}
function cookReviewRows(c){
  return need(c).map(req=>{
    const same=FR().filter(f=>foodCanSatisfy(f.n,req.n)&&dl(f.x)>=0),exact=same.filter(f=>f.u==req.u).sort((a,b)=>dl(a.x)-dl(b.x));
    let left=req.q;const exactRows=exact.map(f=>{const used=Math.min(f.q,left),after=fm(Math.max(0,f.q-used));left=fm(Math.max(0,left-used));return{id:f.id,before:f.q,after,u:f.u}});
    const mismatched=left>0?same.filter(f=>f.u!=req.u).map(f=>({id:f.id,q:f.q,u:f.u})):[];
    return{req,exactRows,exactBefore:exact.reduce((a,f)=>a+f.q,0),exactAfter:exactRows.reduce((a,f)=>a+f.after,0),mismatched,missing:!same.length,autoBuy:!same.length||(!mismatched.length&&exactRows.reduce((a,f)=>a+f.after,0)<=0)};
  });
}
function showCookReview(c){
  const rows=cookReviewRows(c),order=CK.orderId&&OR().find(x=>x.id==CK.orderId),manual=rows.flatMap((row,i)=>row.mismatched.map((f,j)=>({row,i,f,j})));
  dlg2._cookReview={rows,orderId:order?.id||null};dlg2.dataset.k='cook-review';
  const autoRows=rows.filter(row=>row.exactRows.length).map(row=>{const used=fm(row.exactBefore-row.exactAfter);return`<div class="cook-review-auto-row"><b>${esc(cap(row.req.n))}</b><div class="cook-review-auto-values"><span class="cook-review-before">${fm(row.exactBefore)} ${esc(row.req.u)}</span><small>−${used} ${esc(row.req.u)}</small><span class="cook-review-after">${fm(row.exactAfter)} ${esc(row.req.u)}</span></div></div>`}).join('');
  const manualHtml=manual.map(({row,i,f,j})=>{const canChoose=row.req.u!==f.u,fieldId=`review-stock-${i}-${j}`;return`<section class="cook-review-row"><div class="cook-review-head"><b>${esc(cap(row.req.n))}</b><span class="cook-review-badge">Проверьте остаток</span></div><div class="cook-review-facts"><span>В рецепте</span><b>${fm(row.req.q)} ${esc(row.req.u)}</b><span>В холодильнике до готовки</span><b>${fm(f.q)} ${esc(f.u)}</b></div><div class="cook-review-field"><label for="${fieldId}">Осталось после готовки</label><div class="cook-review-control"><input id="${fieldId}" type="number" min="0" step="any" value="${f.q}" data-review-stock="${i}:${j}" data-stock-unit="${esc(f.u)}" inputmode="decimal">${canChoose?`<span class="cook-review-unit-options" role="group" aria-label="Единица измерения остатка">${[f.u,row.req.u].map(u=>`<button type="button" class="cook-review-unit ${u===f.u?'on':''}" data-a="cookReviewUnit" data-id="${i}:${j}" data-unit="${esc(u)}" aria-pressed="${u===f.u}">${esc(u)}</button>`).join('')}</span>`:`<span data-review-unit-label>${esc(f.u)}</span>`}</div></div></section>`}).join('');
  const shopping=rows.map((row,i)=>({row,i})).filter(({row})=>row.missing||row.exactAfter<=0||row.mismatched.length).map(({row,i})=>{
    const status=row.missing?'Нет в холодильнике':row.mismatched.length?'Единицы не совпадают':'Запас закончится';
    const label=row.missing?'Добавить в список покупок':row.mismatched.length?'Добавить, если остаток будет нулевым':'Добавить в список покупок';
    return`<label class="cook-review-buy"><input type="checkbox" data-review-buy="${i}" ${row.autoBuy?'checked':''}><span><b>${esc(cap(row.req.n))}</b><small>${status} · нужно ${fm(row.req.q)} ${esc(row.req.u)}</small><em>${label}</em></span></label>`;
  }).join('');
  dlg2.innerHTML=`<div class="dc"><div class="hd"></div><div class="cook-review-title"><h2>Остатки после готовки</h2><p>Совпавшие единицы спишутся автоматически. Остатки в других единицах можно поправить.</p></div><div class="cook-review-list">${autoRows?`<section class="cook-review-group"><b class="cook-review-group-title">Спишется автоматически</b>${autoRows}</section>`:''}${manualHtml?`<section class="cook-review-group"><b class="cook-review-group-title">Проверьте остаток</b>${manualHtml}</section>`:''}${shopping?`<section class="cook-review-group cook-review-shopping"><b class="cook-review-group-title">Список покупок</b>${shopping}</section>`:''}${!rows.length?empty('check','Нет продуктов для списания'):''}<div class="row end" style="margin-top:14px"><button class="btn3 rp" data-a="cookReviewCancel">Назад</button><button class="btn rp" data-a="cookReviewApply">Списать продукты</button></div></div></div>`;
  openD(dlg2);
}
function applyCookReview(review){
  const manual=[];
  for(let i=0;i<review.rows.length;i++)for(let j=0;j<review.rows[i].mismatched.length;j++){
    const field=$(`[data-review-stock="${i}:${j}"]`),remaining=Number(field?.value);
    if(!field||field.value.trim()===''||!Number.isFinite(remaining)||remaining<0){T('Укажите остаток продукта после готовки');return null}
    manual.push({id:review.rows[i].mismatched[j].id,remaining:fm(remaining),unit:field.dataset.stockUnit||review.rows[i].mismatched[j].u});
  }
  let added=0;
  for(const row of review.rows)for(const stock of row.exactRows){const f=S.fridge.find(x=>x.id==stock.id);if(!f)continue;f.q=stock.after;f.ts=now();if(f.q<=0){f.q=0;f.d=1}}
  for(const stock of manual){const f=S.fridge.find(x=>x.id==stock.id);if(!f)continue;f.q=stock.remaining;f.u=stock.unit||f.u;f.ts=now();if(f.q<=0){f.q=0;f.d=1}else delete f.d}
  for(let i=0;i<review.rows.length;i++)if($(`[data-review-buy="${i}"]`)?.checked){const before=SH().length;addShop(review.rows[i].req.n);if(SH().length>before)added++}
  save();return added;
}
function finishCookSession(order,added=0){
  if(order){order.st='done';order.ts=now()}else S.cart={};
  CK.active=false;S.tmr=null;tmrSave();cancelTimerNotification();stopTicker();tmrBar();save();dlg.close();render();
  T(added?`Готово · в список покупок добавлено ${added}`:order?'Заказ отдан':'Приятного аппетита!');
}
function showEnd(){
  dlg.dataset.k='end';
  dlg.innerHTML=`<div class="dc"><div class="hd"></div>${empty('check','<b style="font:800 22px/1.2 var(--fd);color:var(--os);display:block;margin-bottom:4px">Всё приготовлено!</b>Списать использованные продукты из холодильника?')}<div class="row center" style="margin-top:16px"><button class="btn2 rp" data-a="cfin" data-id="0">${CK.orderId?'Отдать заказ':'Не списывать'}</button><button class="btn rp" data-a="cfin" data-id="1">${CK.orderId?'Списать и отдать заказ':'Списать продукты'}</button></div></div>`;
  openD(dlg);
}
function deduct(c=S.cart){need(c).forEach(i=>{let r=i.q;FR().filter(f=>foodCanSatisfy(f.n,i.n)&&f.u==i.u&&dl(f.x)>=0).sort((a,b)=>dl(a.x)-dl(b.x)).forEach(f=>{const t=Math.min(f.q,r);f.q=fm(f.q-t);f.ts=now();if(f.q<=0){f.q=0;f.d=1}r-=t})})}

/* Автоподсказки продукта: постоянный локальный каталог плюс рецепты, холодильник и покупки. */
function foodAutoUpdate(el){
  if(!el||!['pn','sn','fi'].includes(el.id))return;
  const box=$('#'+el.id+'Sug');if(!box)return;
  const val=el.value||'',pos=el.selectionStart??val.length;let query='',start=0,end=pos;
  if(el.id==='fi'){
    start=val.lastIndexOf('\n',Math.max(0,pos-1))+1;
    const nl=val.indexOf('\n',pos),lineEnd=nl<0?val.length:nl,line=val.slice(start,lineEnd);
    const m=line.match(/^(.+?)(?=\s+\d|$)/),name=(m?.[1]||'').trim();
    query=name;start+=((m?.[1]||'').length-(m?.[1]||'').trimStart().length);end=start+name.length;
  }else{query=val.trim();start=0;end=pos}
  const qk=key(query);
  if(qk.length<2){box.hidden=true;box.innerHTML='';return}
  const hits=foodNames().filter(n=>foodSuggestMatches(n,qk)&&foodKey(n)!==foodKey(query)).slice(0,6);
  box.dataset.field=el.id;box.dataset.start=String(start);box.dataset.end=String(end);
  box.innerHTML=hits.map((n,i)=>`<button type="button" class="food-option ${i===0?'on':''}" data-a="foodPick" data-id="${esc(n)}">${esc(n)}</button>`).join('');
  box.hidden=!hits.length;
}
function foodAutoClose(el){const box=$('#'+el.id+'Sug');if(box)box.hidden=true}
function foodAutoPick(name,t){
  const box=t.closest('.food-suggest'),field=box?.dataset.field,el=$('#'+field);if(!box||!el)return;
  if(field==='fi'){
    const v=el.value,start=+box.dataset.start||0,end=+box.dataset.end||0;
    el.value=v.slice(0,start)+name+v.slice(end);const p=start+name.length;el.setSelectionRange(p,p);
    el.dispatchEvent(new Event('input',{bubbles:true}));
  }else{el.value=name;el.dispatchEvent(new Event('input',{bubbles:true}))}
  box.hidden=true;el.focus();
}
document.addEventListener('pointerdown',e=>{
  const keep=e.target.closest('.food-suggest');
  ['pn','sn','fi'].forEach(id=>{const box=$('#'+id+'Sug');if(box&&box!==keep&&e.target!==$('#'+id))box.hidden=true});
},{capture:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&['pn','sn','fi'].includes(e.target.id))foodAutoClose(e.target)});
/* Google help opens in the same primary dialog as the working Yandex guide. */
document.addEventListener('click',e=>{
  const b=e.target.closest('#googleDriveGuideButton');if(!b)return;
  e.preventDefault();e.stopPropagation();showGoogleGuide();
},true);
/* На touch-экранах крестик поверх превью появляется после касания самой фигуры. */
let photoRemoveRevealTimer=0;
document.addEventListener('pointerdown',e=>{if(!matchMedia('(hover: none)').matches)return;const frame=e.target.closest('.md-pv-frame');if(!frame)return;frame.classList.add('show-remove');clearTimeout(photoRemoveRevealTimer);photoRemoveRevealTimer=setTimeout(()=>frame.classList.remove('show-remove'),2600)},{passive:true});
/* клики */
document.addEventListener('pointerdown',e=>{document.querySelectorAll('.pick-menu[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false})},{capture:true});
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-a]');if(!t)return;
  const fn=A[t.dataset.a];if(!fn)return;
  e.stopPropagation();fn(t.dataset.id,t);
});
/* клавиатура: Enter в списке покупок, пин-коде, поле поиска */
document.addEventListener('keydown',e=>{
  if(e.target.id==='fg'){
    const key=e.key;
    if(key==='ArrowDown'||key==='ArrowUp'){
      const opts=$$('#tgSug .tg-opt');if(!opts.length)return;
      e.preventDefault();TASTE_SEL=(TASTE_SEL+(key==='ArrowDown'?1:opts.length-1))%opts.length;tasteRender();return;
    }
    if(key==='Enter'||key===','||key==='Tab'||key===' '){
      const tail=(e.target.value||'').trim().toLowerCase();
      if(key===' '&&!tail)return;
      e.preventDefault();
      const pool=tastePool().filter(t=>!tasteList().includes(t));
      const hits=tail?pool.filter(t=>t.startsWith(tail)):[];
      const pick=hits[TASTE_SEL]||hits[0]||tail;
      tasteAdd(pick);return;
    }
    if(key==='Backspace'&&!(e.target.value||'').trim()){
      const l=tasteList();if(l.length){e.preventDefault();A.tgdel(l[l.length-1])}
      return;
    }
  }
  if(['pn','sn','fi'].includes(e.target.id)){
    const box=$('#'+e.target.id+'Sug'),opts=box&&!box.hidden?[...box.querySelectorAll('.food-option')]:[];
    if(opts.length&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();const i=opts.findIndex(b=>b.classList.contains('on')),n=(i+(e.key==='ArrowDown'?1:opts.length-1))%opts.length;opts.forEach((b,j)=>b.classList.toggle('on',j===n));return}
    if(opts.length&&e.key==='Enter'&&!(e.target.id==='fi'&&e.shiftKey)){e.preventDefault();const b=opts.find(x=>x.classList.contains('on'))||opts[0];foodAutoPick(b.dataset.id,b);return}
  }
  if(e.key==='Enter'&&dlg2.classList.contains('sb-auth-dialog')){e.preventDefault();const key=dlg2.dataset.k,action=key==='sb-credentials'?'sbCredentialsNext':key==='sb-recovery-project'?'sbRecoveryConnect':key==='sb-recovery-password'?'sbRecoverySave':key==='sb-recovery-error'?'sbRecoveryCancel':'sbLogin';A[action]();return}
  if(e.key!=='Enter')return;
  if(e.target.id==='sn'){e.preventDefault();A.sadd2()}
  else if(e.target.id==='pin_inp'){e.preventDefault();const b=dlg2.querySelector('[data-a="pin_ok"],[data-a="pin_save"]');if(b)A[b.dataset.a]()}
  else if(e.target.id==='nc'){e.preventDefault();A.cadd()}
  else if(e.target.dataset.a==='pladd'){}
});
/* pointerdown: блик на кнопках + не поднимать клавиатуру при ползунках */
document.addEventListener('pointerdown',e=>{
  if(e.target.type=='range'&&document.activeElement&&document.activeElement!==e.target&&['INPUT','TEXTAREA'].includes(document.activeElement.tagName))document.activeElement.blur();
  const t=e.target.closest('.nav button.rp');if(!t)return;
  // Только нижняя панель: лёгкая круглая волна по всей кнопке вкладки.
  const host=t.querySelector('.nav-clip')||t;
  const cs=getComputedStyle(host);
  if(cs.position==='static')host.style.position='relative';
  const b=host.getBoundingClientRect();
  if(!b.width||!b.height)return;
  // блик стартует ровно в точке нажатия (с учётом рамки и скролла хоста)
  const x=e.clientX-b.left-(host.clientLeft||0)+host.scrollLeft;
  const y=e.clientY-b.top-(host.clientTop||0)+host.scrollTop;
  const s=Math.max(52,Math.hypot(b.width,b.height)*1.12);
  const r=document.createElement('span');
  r.className='rip';
  r.style.cssText=`width:${s}px;height:${s}px;left:${x-s/2}px;top:${y-s/2}px`;
  r.style.borderRadius='50%';
  host.appendChild(r);setTimeout(()=>r.remove(),600);
},{passive:true});
/* Shared M3-style progress paint for native range controls. */
function updateRangeVisual(el){
  if(!el||el.type!=='range')return;
  const min=Number.isFinite(+el.min)?+el.min:0,max=Number.isFinite(+el.max)?+el.max:100,value=Number(el.value),pct=max>min?Math.max(0,Math.min(100,(value-min)/(max-min)*100)):0;
  el.style.setProperty('--v',pct+'%');
  el.style.setProperty('--fill-start',el.dataset.centered==='true'?Math.min(50,pct)+'%':'0%');
  el.style.setProperty('--fill-end',el.dataset.centered==='true'?Math.max(50,pct)+'%':pct+'%');
}
function saveProfileName(input){
  if(!input)return;
  const role=input.dataset.profileRole||(S.role==='admin'?'admin':'guest'),value=input.value.trim();
  if(role==='admin')S.cookName=value;else S.guest=value;
  saveNow();
  const rl=$('#rl'),activeRole=adm()?'admin':'guest',activeName=profileName(activeRole);if(rl){rl.innerHTML=profileAvatarMarkup(activeRole);rl.setAttribute('aria-label',`${activeName}, ${activeRole==='admin'?'режим повара':'режим клиента'}. Нажмите для переключения режима`);rl.title=`${activeName} · ${activeRole==='admin'?'Повар':'Клиент'}`;}
}
let avatarEditorDraft=null;
function applyAvatarEditorCrop(){
  const dialog=$('#avatarEditorDialog'),draft=avatarEditorDraft;if(!dialog||!draft)return;
  const crop=draft.crop,images=dialog.querySelectorAll('.avatar-editor-stage img,.avatar-editor-result img');
  const tx=((50-crop.x)/50)*Math.max(0,crop.zoom-1)*50,ty=((50-crop.y)/50)*Math.max(0,crop.zoom-1)*50;
  images.forEach(image=>{image.style.setProperty('--av-zoom',crop.zoom);image.style.setProperty('--av-x',crop.x+'%');image.style.setProperty('--av-y',crop.y+'%');image.style.setProperty('--av-tx',tx+'%');image.style.setProperty('--av-ty',ty+'%')});
  dialog.querySelectorAll('[data-avatar-editor-crop]').forEach(input=>{const axis=input.dataset.avatarEditorCrop;input.value=String(crop[axis]);updateRangeVisual(input);const output=dialog.querySelector(`[data-avatar-editor-value="${axis}"]`);if(output)output.textContent=axis==='zoom'?crop.zoom.toFixed(1)+'×':Math.round(crop[axis])+'%' });
}
function avatarEditorStartGesture(stage,draft){
  const points=[...draft.pointers.values()],width=Math.max(1,stage.getBoundingClientRect().width);
  if(points.length>=2){const[a,b]=points;draft.gesture={type:'pinch',distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),midX:(a.x+b.x)/2,midY:(a.y+b.y)/2,zoom:draft.crop.zoom,cropX:draft.crop.x,cropY:draft.crop.y,width}}
  else if(points.length===1){const point=points[0];draft.gesture={type:'drag',x:point.x,y:point.y,cropX:draft.crop.x,cropY:draft.crop.y,width}}
  else draft.gesture=null;
}
function avatarEditorPointerDown(stage,event){
  const draft=avatarEditorDraft;if(!draft||event.target.closest('button,input'))return;
  event.preventDefault();draft.pointers=draft.pointers||new Map();draft.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  try{stage.setPointerCapture(event.pointerId)}catch{}
  avatarEditorStartGesture(stage,draft);
}
function avatarEditorPointerMove(stage,event){
  const draft=avatarEditorDraft;if(!draft?.pointers?.has(event.pointerId))return;
  event.preventDefault();draft.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});const points=[...draft.pointers.values()],gesture=draft.gesture;
  if(points.length>=2){const[a,b]=points;if(gesture?.type!=='pinch'){avatarEditorStartGesture(stage,draft);return}const distance=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),midX=(a.x+b.x)/2,midY=(a.y+b.y)/2,factor=100/gesture.width;draft.crop.zoom=Math.max(1,Math.min(3,gesture.zoom*distance/gesture.distance));draft.crop.x=Math.max(0,Math.min(100,gesture.cropX-(midX-gesture.midX)*factor));draft.crop.y=Math.max(0,Math.min(100,gesture.cropY-(midY-gesture.midY)*factor))}
  else if(points.length===1&&gesture?.type==='drag'){const point=points[0],factor=100/gesture.width;draft.crop.x=Math.max(0,Math.min(100,gesture.cropX-(point.x-gesture.x)*factor));draft.crop.y=Math.max(0,Math.min(100,gesture.cropY-(point.y-gesture.y)*factor))}
  applyAvatarEditorCrop();
}
function avatarEditorPointerEnd(stage,event){
  const draft=avatarEditorDraft;if(!draft?.pointers?.has(event.pointerId))return;
  draft.pointers.delete(event.pointerId);avatarEditorStartGesture(stage,draft);
}
function openAvatarEditor(imageData,role,crop){
  if(!imageData)return;const initialCrop=cleanAvatarCrop(crop);initialCrop.zoom=Math.max(1.2,initialCrop.zoom);avatarEditorDraft={imageData,role,crop:initialCrop,pointers:new Map()};
  const dialog=$('#avatarEditorDialog');if(!dialog)return;dialog.classList.toggle('native-avatar-editor',IS_NATIVE);
  const cropStyle=`--av-zoom:${avatarEditorDraft.crop.zoom};--av-x:${avatarEditorDraft.crop.x}%;--av-y:${avatarEditorDraft.crop.y}%;--av-tx:${((50-avatarEditorDraft.crop.x)/50)*Math.max(0,avatarEditorDraft.crop.zoom-1)*50}%;--av-ty:${((50-avatarEditorDraft.crop.y)/50)*Math.max(0,avatarEditorDraft.crop.zoom-1)*50}%`;
  dialog.innerHTML=`<div class="avatar-editor-card"><header class="avatar-editor-head"><span class="avatar-editor-mark">${ic('user',22,2)}</span><div><small>АККАУНТ · ${role==='admin'?'ПОВАР':'КЛИЕНТ'}</small><h2 id="avatar-editor-title">Настроить аватар</h2></div><button type="button" class="avatar-editor-close rp" data-a="avatarEditCancel" aria-label="Закрыть">${ic('close',20)}</button></header><div class="avatar-editor-body"><div class="avatar-editor-preview-wrap"><div class="avatar-editor-stage" aria-label="Перетащите фото, чтобы выбрать кадр"><img src="${esc(imageData)}" alt="" style="${cropStyle}"><span class="avatar-editor-crosshair" aria-hidden="true"></span></div><div class="avatar-editor-preview-caption">${IS_NATIVE?'Двигайте одним пальцем · щипок двумя для масштаба':'Перетащите фото внутри круга'}</div><div class="avatar-editor-result"><span class="header-avatar-frame"><img src="${esc(imageData)}" alt="" style="${cropStyle}"></span><span><b>Предпросмотр</b><small>Аватар в шапке</small></span></div></div><div class="avatar-editor-controls"><label class="avatar-editor-slider"><span>Масштаб <b data-avatar-editor-value="zoom">1.0×</b></span><input type="range" min="1.1" max="3" step="0.05" value="${avatarEditorDraft.crop.zoom}" data-avatar-editor-crop="zoom" aria-label="Масштаб аватарки"></label><label class="avatar-editor-slider"><span>По горизонтали <b data-avatar-editor-value="x">50%</b></span><input type="range" min="0" max="100" step="1" value="${avatarEditorDraft.crop.x}" data-avatar-editor-crop="x" aria-label="Кадр по горизонтали"></label><label class="avatar-editor-slider"><span>По вертикали <b data-avatar-editor-value="y">50%</b></span><input type="range" min="0" max="100" step="1" value="${avatarEditorDraft.crop.y}" data-avatar-editor-crop="y" aria-label="Кадр по вертикали"></label><button type="button" class="avatar-editor-reset rp" data-a="avatarEditReset">Сбросить кадр</button></div></div><footer class="avatar-editor-footer"><button type="button" class="avatar-editor-cancel rp" data-a="avatarEditCancel">Отмена</button><button type="button" class="avatar-editor-save rp" data-a="avatarEditSave">${IS_NATIVE?'':ic('check',18,2)}<span>${IS_NATIVE?'Сохранить':'Сохранить фото'}</span></button></footer></div>`;
  const stage=dialog.querySelector('.avatar-editor-stage');
  stage.onpointerdown=event=>avatarEditorPointerDown(stage,event);
  stage.onpointermove=event=>avatarEditorPointerMove(stage,event);
  stage.onpointerup=stage.onpointercancel=event=>avatarEditorPointerEnd(stage,event);
  applyAvatarEditorCrop();if(!dialog.open)try{dialog.showModal()}catch{}
}
function cancelAvatarEditor(){avatarEditorDraft=null;const dialog=$('#avatarEditorDialog');if(dialog?.open)dialog.close()}
function saveAvatarEditor(){const draft=avatarEditorDraft;if(!draft)return;const cropKey=draft.role==='admin'?'avatarCropCook':'avatarCropGuest';S[avatarRoleField(draft.role)]=draft.imageData;S[cropKey]=cleanAvatarCrop(draft.crop);avatarEditorDraft=null;const dialog=$('#avatarEditorDialog');if(dialog?.open)dialog.close();saveNow();render();T('Аватарка сохранена')}
function resetAvatarEditorCrop(){if(!avatarEditorDraft)return;avatarEditorDraft.crop=cleanAvatarCrop(null);applyAvatarEditorCrop()}
document.addEventListener('cancel',event=>{if(event.target?.id==='avatarEditorDialog'){event.preventDefault();cancelAvatarEditor()}else if(event.target?.id==='webUpdateDialog'){event.preventDefault();closeWebUpdateDialog()}},true);
function updateAvatarEditorCrop(input){if(!avatarEditorDraft)return;const axis=input.dataset.avatarEditorCrop;avatarEditorDraft.crop[axis]=Number(input.value);applyAvatarEditorCrop()}
function saveProfileAvatar(file){
  if(!file)return;
  if(!/^image\/(?:jpeg|png|webp)$/i.test(file.type)){T('Выберите изображение JPG, PNG или WebP');return}
  if(file.size>12*1024*1024){T('Фото должно быть меньше 12 МБ');return}
  const role=adm()?'admin':'guest',target=avatarRoleField(role),url=URL.createObjectURL(file),image=new Image();
  image.onload=()=>{try{if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>60_000_000){T('Слишком большое или повреждённое изображение');return}const scale=Math.min(1,512/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/jpeg',.84),crop=S[target]?avatarCropSettings(role):cleanAvatarCrop(null);openAvatarEditor(data,role,crop)}catch(error){T('Не удалось обработать фото')}finally{URL.revokeObjectURL(url)}};
  image.onerror=()=>{URL.revokeObjectURL(url);T('Не удалось открыть это изображение')};image.src=url;
}
/* поиск с дебаунсом — чтобы не тормозило на ПК */
let qT=0;
document.addEventListener('beforeinput',e=>{
  if(e.target.id==='pin_inp'&&e.inputType?.startsWith('insert')&&e.data&&/\D/.test(e.data))e.preventDefault();
});
document.addEventListener('change',e=>{if(e.target?.id==='profile_avatar_file'){const file=e.target.files?.[0];e.target.value='';if(file)saveProfileAvatar(file);return}if(e.target?.matches?.('[data-guide-qr-file]')){const file=e.target.files?.[0];guideFilePickerActive=false;guideFilePickerEscapeUntil=0;e.target.value='';if(file)guideReadQrImage(file);return}if(e.target?.id==='profile_name')saveProfileName(e.target);const key=e.target?.dataset?.guideField;if(key)guideSetInput(key,e.target.value)},true);
document.addEventListener('input',e=>{
  if(e.target instanceof HTMLInputElement&&e.target.type==='range')updateRangeVisual(e.target);
  if(e.target.matches?.('[data-avatar-editor-crop]')){updateAvatarEditorCrop(e.target);return}
  const sbDraft={sbUrl:'url',sbKey:'key',sbEmail:'email',sbPassword:'password'}[e.target.id];if(sbDraft&&typeof SB!=='undefined')SB.form[sbDraft]=e.target.value;
  if(e.target.id==='profile_name')saveProfileName(e.target);
  const guideField=e.target?.dataset?.guideField;if(guideField)guideSetInput(guideField,e.target.value);
  if(e.target.id==='pin_inp'&&dlg2.dataset.k==='pin'){
    const i=e.target,clean=i.value.replace(/\D/g,'').slice(0,8);
    if(i.value!==clean)i.value=clean;
    const isLogin=!!dlg2.querySelector('[data-a="pin_ok"]');
    if(isLogin){
      dlg2._pinRejectUntil=0;i.classList.remove('pin-invalid');
      const msg=$('#pinError');if(msg&&!msg.hidden){msg.classList.remove('show');msg.textContent='';setTimeout(()=>{if(msg.isConnected&&!msg.classList.contains('show'))msg.hidden=true},250)}
      if(clean.length>0&&clean.length===String(S.pin).length){A.pin_ok();return}
    }
  }
  if(['pn','sn','fi'].includes(e.target.id))foodAutoUpdate(e.target);
  if(e.target.id==='pn')restoreFridgePhoto(e.target.value.trim());
  if(dlg.open&&['form','fform'].includes(dlg.dataset.k)&&e.target.closest('.md-ctrl')&&e.target.type!='range')dlg._dirty=true;
  const k=e.target.dataset.in;
  if(['fn','ft','fk','pn','pq'].includes(e.target.id)&&$('#prev_card'))prev();
  if(k=='q'){ q=e.target.value;clearTimeout(qT);qT=setTimeout(()=>{const l=$('#lst');if(l){l.innerHTML=list();hydrateImgs(l);hydrateIcons(l)}const sb=e.target.closest('.sbar');if(sb){let x=sb.querySelector('[data-a="sclose"]');if(q&&!x){x=document.createElement('button');x.className='ib rp';x.style.cssText='width:34px;height:34px';x.dataset.a='sclose';x.setAttribute('aria-label','Очистить');x.innerHTML=ic('close',18);sb.appendChild(x)}else if(!q&&x)x.remove()}},120)}
  if(e.target.id==='photo_custom'){IM.bg=e.target.value.toUpperCase();dlg._dirty=true;prev();const value=$('#photoCustomValue');if(value)value.textContent=IM.bg}
  if(k=='iu'){
    const value=e.target.value.trim(),had=isUrlPhoto(IM.u),wasRef=isRef(IM.u);
    if(!value&&had){clearPhotoPreview();return}
    IM.u=value;if(IM.u)IM.f='cover';
    if(isUrlPhoto(IM.u)!==had||isRef(IM.u)!==wasRef)refreshImgTab();
    else prev();
  }
  if(e.target.id==='photoHue'||e.target.id==='photoSat')updatePhotoColor();
  if(k=='iz'||k=='ix'||k=='iy'){
    if(document.activeElement&&document.activeElement!==e.target&&document.activeElement.tagName=='INPUT'&&document.activeElement.type!='range')document.activeElement.blur();
    IM[k[1]]=+e.target.value;
    if(k=='iz'){IM.z=Math.max(.5,Math.min(4,IM.z));e.target.value=IM.z;e.target.style.setProperty('--v',((IM.z-.5)/3.5*100).toFixed(1)+'%');const vz=$('#vz');if(vz)vz.textContent=fm(IM.z)+'×'}
    if(k=='ix'){IM.x=Math.max(-50,Math.min(50,IM.x));e.target.style.setProperty('--v',(IM.x+50)+'%')}
    if(k=='iy'){IM.y=Math.max(-50,Math.min(50,IM.y));e.target.style.setProperty('--v',(IM.y+50)+'%')}
    dlg._dirty=true;schedulePaintImg();
  }
  if(k=='rad'){S.rad=Math.max(6,Math.min(40,+e.target.value||26));document.documentElement.style.setProperty('--r',S.rad+'px');e.target.style.setProperty('--v',((S.rad-6)/34*100).toFixed(1)+'%');const rv=$('#radv');if(rv)rv.textContent=S.rad+' px';save()}
  if(k==='accSat'){const mode=effMode(),offset=Math.max(-100,Math.min(100,Math.round(+e.target.value||0)));S.accSatBy=S.accSatBy||{};S.accSatBy[mode]=offset+100;const output=$('#themeSatValue');if(output)output.textContent=`${offset>0?'+':''}${offset}%`;document.querySelectorAll('.sw[data-id]').forEach(button=>{const palette=withAccentSaturation(PAL(+button.dataset.id,mode),offset),sample=button.querySelector('.swi'),container=button.querySelector('.swi2');if(sample)sample.style.background=palette.p;if(container)container.style.background=palette.pc});theme();save()}
  if(e.target.id==='fg'){dlg._dirty=true;TASTE_SEL=0;tasteRender()}
  if(k=='ing'){$('#ingp').innerHTML=ingT(splitIng(e.target.value).map(s=>(P({ing:s})[0])))}
});
document.addEventListener('focusout',e=>{if(e.target.id==='fg')setTimeout(()=>tasteRender(),120);if(['pn','sn','fi'].includes(e.target.id))setTimeout(()=>foodAutoClose(e.target),180);setTimeout(updateKeyboardNav,80)});
let mobileKeyboardActive=false,mobileKeyboardBase=0,mobileKeyboardResized=false;
function updateKeyboardNav(e){
  const vv=window.visualViewport,focus=document.activeElement;
  const type=focus?.type||'';
  const editable=focus&&((/^(INPUT|TEXTAREA)$/.test(focus.tagName)&&!['range','checkbox','radio','file','button','submit'].includes(type))||focus.isContentEditable);
  if(!matchMedia('(pointer:coarse)').matches||!editable){mobileKeyboardActive=false;mobileKeyboardBase=0;mobileKeyboardResized=false;document.body.classList.remove('keyboard-open');return}
  const height=vv?.height||innerHeight;
  if(e?.type==='focusin'&&!mobileKeyboardActive){mobileKeyboardActive=true;mobileKeyboardBase=Math.max(height,innerHeight);mobileKeyboardResized=false;document.body.classList.add('keyboard-open');return}
  if(!mobileKeyboardActive){mobileKeyboardActive=true;mobileKeyboardBase=Math.max(height,innerHeight);document.body.classList.add('keyboard-open');return}
  if(height<mobileKeyboardBase-100||innerHeight<mobileKeyboardBase-100||innerHeight-height>100)mobileKeyboardResized=true;
  if(mobileKeyboardResized&&height>mobileKeyboardBase-60&&innerHeight>mobileKeyboardBase-60){mobileKeyboardActive=false;mobileKeyboardBase=0;mobileKeyboardResized=false;document.body.classList.remove('keyboard-open');return}
  document.body.classList.add('keyboard-open');
}
document.addEventListener('focusin',updateKeyboardNav);
window.visualViewport?.addEventListener('resize',updateKeyboardNav);
window.visualViewport?.addEventListener('scroll',updateKeyboardNav);
document.addEventListener('change',e=>{
  if(e.target.id=='ffile'){dlg._picking=0;dlg._pickAt=Date.now();
    if(document.activeElement)document.activeElement.blur();
    const inp=e.target;
    if(inp.files&&inp.files[0]){const file=inp.files[0],png=String(file.type||'').toLowerCase()==='image/png'||/\.png$/i.test(file.name||'');readImg(file,ref=>{IM.u=ref;IM.z=1;IM.x=0;IM.y=0;IM.f='cover';if(png)IM.bg='#FFFFFF';const iu=$('#iu'),view=dlg._photoView||capturePhotoView();if(iu)iu.value='';refreshImgTab(view);delete dlg._photoView;T(png?'PNG добавлен · фон фигуры белый':'Фото добавлено')});dlg._dirty=true}
    inp.value='';
  }
  if(e.target.id=='iu'){const v=e.target.value.trim();if(v!==IM.u)IM.u=v;refreshImgTab()}
  if(e.target.id=='fc'&&!IM.ic)prev();
  if(e.target.dataset.in=='catname'){const old=e.target.dataset.id,nv=cap(e.target.value);if(!nv||nv==old||S.cats.includes(nv))return;S.cats=S.cats.map(c=>c==old?nv:c);S.catIc[nv]=S.catIc[old]||CI[nv]||'bowl-spoon';delete S.catIc[old];S.dishes.forEach(d=>{if(d.c==old)d.c=nv});if(flt==old)flt=nv;S.cu=now();save();}
  if(e.target.dataset.in=='caturl'){A.caturl(e.target.dataset.id)}
  if(e.target.id=='nh'){S.nh=+e.target.value;save(1);schedSys()}
  if(e.target.id=='impf'&&e.target.files[0]){importJSON(e.target.files[0]);e.target.value=''}
});
/* фото в редакторе: перетащить файл на превью / вставить из буфера (Ctrl+V) */
function photoZoneDrop(files){
  const f=files&&files[0];if(!f||!/^image\//.test(f.type)){if(f)T('Это не изображение');return}
  dlg._dirty=true;dlg._picking=1;dlg._pickAt=Date.now();
  const view=capturePhotoView();readImg(f,ref=>{IM.u=ref;IM.z=1;IM.x=0;IM.y=0;IM.f='cover';const iu=$('#iu');if(iu)iu.value='';dlg._picking=0;refreshImgTab(view);T('Фото добавлено')});
}
document.addEventListener('dragover',e=>{
  if(!dlg.open||!['form','fform'].includes(dlg.dataset.k))return;
  const zone=e.target.closest('#prev_fig,.md-pv-fig,#prev_card');if(!zone)return;
  e.preventDefault();zone.classList.add('dropping');
});
document.addEventListener('dragleave',e=>{document.querySelectorAll('.dropping').forEach(x=>x.classList.remove('dropping'))});
document.addEventListener('drop',e=>{
  if(!dlg.open||!['form','fform'].includes(dlg.dataset.k))return;
  const zone=e.target.closest('#prev_fig,.md-pv-fig,#prev_card');if(!zone)return;
  e.preventDefault();zone.classList.remove('dropping');
  if(e.dataTransfer?.files?.length)photoZoneDrop(e.dataTransfer.files);
  else{const url=(e.dataTransfer?.getData('text/uri-list')||e.dataTransfer?.getData('text/plain')||'').trim();if(/^https?:/.test(url)){IM.u=url;IM.z=1;IM.x=0;IM.y=0;refreshImgTab();const iu=$('#iu');if(iu)iu.value=url;T('Фото по ссылке добавлено')}}
});
document.addEventListener('paste',e=>{
  if(!dlg.open||!['form','fform'].includes(dlg.dataset.k))return;
  if(!dlg.querySelector('.md-ctrl[data-tab="2"]:not([hidden])'))return;
  const items=[...(e.clipboardData?.files||[])];const img=items.find(f=>/^image\//.test(f.type));
  if(img){e.preventDefault();photoZoneDrop([img]);return}
  const txt=(e.clipboardData?.getData('text')||'').trim();
  if(/^https?:\/\/\S+$/.test(txt)){e.preventDefault();IM.u=txt;IM.z=1;IM.x=0;IM.y=0;dlg._dirty=true;refreshImgTab();const iu=$('#iu'),wrap=$('#iuWrap');if(iu){iu.value=txt;iu.dispatchEvent(new Event('input',{bubbles:true}))}if(wrap){wrap.classList.add('is-open');wrap.setAttribute('aria-hidden','false')}T('Ссылка вставлена в поле фото')}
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
  if(dx<-72)removeNoteAnimated(k,wrap,dx);else{li.style.transform='';li.style.opacity=''}
});
/* На ПК drag-to-dismiss разрешён только за ручку, чтобы выделение текста не тянуло окно; на сенсорных экранах свайп по поверхности сохранён. */
let dg=null;
const dragBlocked=t=>!!t.closest('button,a,input,textarea,select,[contenteditable="true"],[data-fade-scroll],.pick-options,.food-suggest,.plan-picker-list');
function beginDialogDrag(d,target,y,id=null,allowBody=false){
  if(!d||['external-recipe','recipe-import'].includes(d.dataset.k)||d.scrollTop>1||dragBlocked(target)||(!allowBody&&!target.closest('.hd')))return false;
  dg={d,target,y,dy:0,id};d.style.transition='none';d.style.willChange='transform';
  if(id!=null)try{target.setPointerCapture(id)}catch(_){ }
  return true;
}
function moveDialogDrag(y,e,id=null){
  if(!dg||(dg.id!=null&&id!==dg.id))return;
  const delta=y-dg.y;if(delta<-8){dg=null;return}
  dg.dy=Math.max(0,delta);
  if(dg.dy>4){e.preventDefault?.();dg.d.style.transform=`translate3d(0,${dg.dy}px,0)`}
}
function finishDialogDrag(cancel=false){
  if(!dg)return;const{d,dy}=dg;dg=null;
  if(!cancel&&dy>58){
    const returnCook=d===dlg&&d.dataset.k==='tmr'&&d._tmrReturnCook;
    d.style.transition='transform .2s cubic-bezier(.2,.8,.2,1),opacity .18s ease';
    d.style.transform=`translate3d(0,${Math.max(dy+56,innerHeight*.7)}px,0)`;d.style.opacity='0';
    setTimeout(()=>{d.style.transition='';d.style.transform='';d.style.opacity='';d.style.willChange='';if(returnCook){showCook();return}d._oc();unlockPage()},215);
  }else{
    d.style.transition='transform .18s ease';d.style.transform='translate3d(0,0,0)';
    setTimeout(()=>{if(d.open){d.style.transition='';d.style.transform='';d.style.willChange=''}},200);
  }
}
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return;
  const d=e.target.closest('dialog[open]');if(d&&d!==introDlg)beginDialogDrag(d,e.target,e.clientY,e.pointerId);
},{passive:true});
document.addEventListener('pointermove',e=>moveDialogDrag(e.clientY,e,e.pointerId),{passive:false});
document.addEventListener('pointerup',e=>{if(dg&&(dg.id==null||e.pointerId===dg.id))finishDialogDrag()});
document.addEventListener('pointercancel',e=>{if(dg&&(dg.id==null||e.pointerId===dg.id))finishDialogDrag(true)});
document.addEventListener('touchstart',e=>{
  const t=e.changedTouches[0],d=e.target.closest('dialog[open]');if(t&&d&&d!==introDlg&&!d.classList.contains('avatar-editor-dialog'))beginDialogDrag(d,e.target,t.clientY,t.identifier,true);
},{passive:true});
document.addEventListener('touchmove',e=>{if(dg&&dg.id!=null){const t=[...e.touches].find(x=>x.identifier===dg.id);if(t)moveDialogDrag(t.clientY,e,dg.id)}},{passive:false});
document.addEventListener('touchend',e=>{if(dg&&e.changedTouches[0]?.identifier===dg.id)finishDialogDrag()},{passive:true});
document.addEventListener('touchcancel',e=>{if(dg&&e.changedTouches[0]?.identifier===dg.id)finishDialogDrag(true)},{passive:true});

/* ================= Бутстрап ================= */
Promise.resolve().then(async function init(){
  /* Recovery tokens live in the URL fragment: capture and scrub them before async startup. */
  if(typeof SB!=='undefined')SB.captureRecoveryLink();
  /* Native WebView не должен отдавать старые файлы из PWA-кэша поверх OTA-бандла. */
  if(IS_NATIVE)await disableNativeServiceWorker();
  /* Сразу подтверждаем рабочий запуск OTA-пакета: если он сломался, плагин откатит его. */
  const updater=otaPlugin();if(updater)try{await updater.notifyAppReady()}catch(e){console.warn('[Edulka] updater ready check:',e?.message||e)}
  /* Не восстанавливаем прежнюю прокрутку при F5: контент гидратируется асинхронно. */
  try{history.scrollRestoration='manual'}catch{}
  window.scrollTo(0,0);
  /* Стартуем после инициализации всех модулей, включая SB; открытие IndexedDB не должно оставлять пустой кадр. */
  tmrLoad();
  cleanPlan();
  render(1);
  if(SHOW_WELCOME_ON_FIRST_RUN)requestAnimationFrame(openWelcome);
  if(tmrActive()){ensureTicker();tmrBar()}
  schedSys(true);scheduleTimerNotification();
  await PH.open();
  await migratePhotos();
  hydrateImgs(document);
  if(typeof SB!=='undefined')SB.resume();
  if(S.auto&&syncConfigured())sync();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{/* после шрифтов пересчитать --hh */try{chrome()}catch(e){}});
  /* Уведомления при старте не показываем; они доступны вручную через колокольчик. */
  if(updater)setTimeout(()=>{if(!document.hidden&&!dlg.open&&!dlg2.open&&!introDlg.open)otaCheck()},1800);
});
setInterval(()=>{document.querySelectorAll('[data-eta]').forEach(e=>{const total=+e.dataset.total*60000,left=Math.max(0,total-(Date.now()-+e.dataset.start));if(!left){e.textContent='вот-вот готово';return}const m=Math.ceil(left/60000);e.textContent='~'+m+' '+pl(m,'минута','минуты','минут')})},1000);
setInterval(()=>{S.auto&&syncConfigured()&&!document.hidden&&sync();if(typeof SB!=='undefined'&&!document.hidden)SB.pollFallback();if(S.tmr&&S.tmr.end>0&&!TI){ensureTicker()}},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){S.auto&&syncConfigured()&&sync();if(typeof SB!=='undefined')SB.pollFallback();try{chrome()}catch(e){}if(tmrActive()){ensureTicker();tmrBar()}schedSys(true);scheduleTimerNotification()}});

/* PWA: web update prompt, short changelog and byte progress for the waiting service worker. */
let webUpdateRegistration=null,webUpdateInfo=null,webUpdateReady=false,webUpdateBusy=false,webUpdateError='',webUpdateProgress={percent:0};
const webVersionParts=value=>String(value||'').match(/\d+/g)?.map(Number)||[];
function webVersionIsNewer(next,current){const a=webVersionParts(next),b=webVersionParts(current);for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d>0}return false}
function webUpdateSize(bytes){if(!bytes)return'';return bytes<1024*1024?`${Math.ceil(bytes/1024)} КБ`:`${(bytes/1024/1024).toFixed(1)} МБ`}
function isWebUpdateSnoozed(version){try{return sessionStorage.getItem('edulka-update-snoozed')===String(version)}catch{return false}}
function closeWebUpdateDialog(){if(webUpdateInfo)try{sessionStorage.setItem('edulka-update-snoozed',String(webUpdateInfo.version))}catch{}const dialog=$('#webUpdateDialog');if(dialog?.open)dialog.close()}
function paintWebUpdate(){
  const dialog=$('#webUpdateDialog');if(!dialog||!webUpdateInfo)return;
  const percent=Math.max(0,Math.min(100,Math.round(webUpdateProgress.percent||0))),ready=webUpdateReady||!!webUpdateRegistration?.waiting,loading=webUpdateBusy&&!ready;
  const status=webUpdateError|| (ready?'Обновление загружено':loading?`Загрузка обновления · ${percent}%`:'Новая версия сайта доступна');
  const file=webUpdateProgress.file?webUpdateProgress.file.split('/').pop():'';
  const progressText=webUpdateProgress.total?`${webUpdateSize(webUpdateProgress.loaded)} из ${webUpdateSize(webUpdateProgress.total)}${file?` · ${esc(file)}`:''}`:loading&&webUpdateProgress.count?`Файл ${webUpdateProgress.index||1} из ${webUpdateProgress.count}${file?` · ${esc(file)}`:''}`:ready?'Готово к установке':'Около минуты — и Едулька обновится';
  dialog.innerHTML=`<div class="web-update-content"><span class="web-update-icon">${ic(ready?'check':'refresh',24,2)}</span><div class="web-update-kicker">ЕДУЛЬКА · ОБНОВЛЕНИЕ САЙТА</div><h2 id="web-update-title">Доступно обновление</h2><div class="web-update-version">${esc(APP_VER)} <span>→</span> ${esc(webUpdateInfo.version||'')}</div><p class="web-update-note">${esc(String(webUpdateInfo.notes||'Обновления и улучшения.').slice(0,220))}</p><div class="web-update-status" aria-live="polite">${esc(status)}</div><div class="web-update-progress" role="progressbar" aria-label="Загрузка обновления" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div><div class="web-update-progress-copy"><span>${loading?'Загрузка':ready?'Готово':'Сайт'}</span><b>${percent}%</b></div><div class="web-update-file">${progressText}</div><div class="web-update-actions"><button type="button" class="web-update-later rp" data-a="webUpdateLater">Позже</button><button type="button" class="web-update-apply rp" data-a="webUpdateApply" ${loading?'disabled':''}>${ready?'Перезапустить':webUpdateError?'Повторить':loading?'Загрузка…':'Обновить'}</button></div></div>`;
  if(!dialog.open)try{dialog.showModal()}catch{}
}
function watchWebUpdateRegistration(registration){
  webUpdateRegistration=registration;if(registration.waiting){webUpdateReady=true;webUpdateBusy=false;webUpdateProgress={...webUpdateProgress,percent:100}}
  registration.addEventListener('updatefound',()=>{const worker=registration.installing;if(!worker)return;webUpdateBusy=true;webUpdateError='';paintWebUpdate();worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller){webUpdateReady=true;webUpdateBusy=false;webUpdateProgress={...webUpdateProgress,percent:100};paintWebUpdate()}else if(worker.state==='redundant'&&!webUpdateReady){webUpdateBusy=false;webUpdateError='Не удалось загрузить обновление. Проверьте соединение и повторите.';paintWebUpdate()}})});
}
async function checkWebUpdate(){
  try{const url=new URL('app-version.json',location.href);url.searchParams.set('check',String(Date.now()));const response=await fetch(url,{cache:'no-store'});if(!response.ok)return;const info=await response.json();if(!webVersionIsNewer(info.version,APP_VER)||isWebUpdateSnoozed(info.version))return;webUpdateInfo=info;if(webUpdateRegistration?.waiting){webUpdateReady=true;webUpdateProgress={...webUpdateProgress,percent:100}}paintWebUpdate()}catch{}
}
async function webUpdateStart(){
  if(!webUpdateInfo)return;
  const registration=webUpdateRegistration;
  if(registration?.waiting||webUpdateReady){const waiting=registration?.waiting;if(!waiting){location.reload();return}let reloaded=false;const reload=()=>{if(reloaded)return;reloaded=true;location.reload()};navigator.serviceWorker.addEventListener('controllerchange',reload,{once:true});waiting.postMessage({type:'EDULKA_SKIP_WAITING'});setTimeout(reload,5000);return}
  if(!registration){location.reload();return}
  webUpdateBusy=true;webUpdateError='';webUpdateProgress={percent:0};paintWebUpdate();
  try{if(registration.installing)return;await registration.update();if(registration.waiting){webUpdateReady=true;webUpdateBusy=false;paintWebUpdate()}else if(registration.installing)watchWebUpdateRegistration(registration)}catch(error){webUpdateBusy=false;webUpdateError='Не удалось загрузить обновление. Проверьте соединение и повторите.';paintWebUpdate()}
}
if(!IS_NATIVE&&'serviceWorker' in navigator&&/^https?:/.test(location.protocol)){
  navigator.serviceWorker.addEventListener('message',event=>{const data=event.data;if(!data||!String(data.type||'').startsWith('edulka-update-'))return;if(data.type==='edulka-update-progress'){webUpdateBusy=true;webUpdateProgress=data;paintWebUpdate()}else if(data.type==='edulka-update-info'){if(webVersionIsNewer(data.info?.version,APP_VER)&&!isWebUpdateSnoozed(data.info?.version)){webUpdateInfo=data.info;paintWebUpdate()}}else if(data.type==='edulka-update-ready'){webUpdateReady=true;webUpdateBusy=false;webUpdateProgress={...webUpdateProgress,percent:100};paintWebUpdate()}else if(data.type==='edulka-update-error'){webUpdateBusy=false;webUpdateError='Загрузка прервалась. Проверьте соединение и попробуйте снова.';paintWebUpdate()}});
  window.addEventListener('load',async()=>{try{const registration=await navigator.serviceWorker.register('sw.js');watchWebUpdateRegistration(registration);await checkWebUpdate()}catch{}setInterval(()=>{if(!document.hidden)checkWebUpdate()},15*60*1000)});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkWebUpdate()});
}

/* ================= v7.3: плавное вращение фигуры героя + наклон пилюли ================= */
(function sealMotion(){
  if(typeof window==='undefined')return;
  let el=null,wrap=null,ang=0,tilt=0,speed=1,raf=0,last=0,hover=false,down=0;
  const BASE=360/19000; /* более заметное, но спокойное вращение */
  function find(){
    const w=document.querySelector('.yap-seal-wrap');
    if(w!==wrap){wrap=w;el=w?w.querySelector('.yap-seal-bg'):null;if(el){el.classList.add('run');el.style.transform=`rotate(${ang.toFixed(3)}deg)`}}
    return el;
  }
  function tick(now){
    raf=0;
    const e=find();
    if(!e||!e.isConnected){if(wrap&&!wrap.isConnected){wrap=null;el=null}return}
    const dt=Math.min(80,now-(last||now))||16;last=now;
    /* Быстрый, заметный отклик: экспоненциальный разгон/торможение ~1.3 c. */
    const target=hover?0:1,tiltTarget=hover?7:0;
    speed+=(target-speed)*(1-Math.exp(-dt/430));
    tilt+=(tiltTarget-tilt)*(1-Math.exp(-dt/260));
    if(Math.abs(speed-target)<.002)speed=target;
    if(Math.abs(tilt-tiltTarget)<.02)tilt=tiltTarget;
    ang=(ang+BASE*dt*speed)%360;
    e.style.transform=`rotate(${(ang+tilt).toFixed(3)}deg)`;
    if(hover||speed>0.001||Math.abs(speed-target)>0.001||Math.abs(tilt-tiltTarget)>.02)raf=requestAnimationFrame(tick);
    else e.classList.add('idle');
  }
  function kick(){
    const e=find();if(!e)return;
    e.classList.remove('idle');
    if(!raf){last=0;raf=requestAnimationFrame(tick)}
  }
  const bind=()=>{
    const w=document.querySelector('.yap-seal-wrap');
    if(!w||w._sm)return;
    w._sm=1;
    w.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;hover=true;kick()});
    w.addEventListener('pointerleave',()=>{hover=false;kick()});
    /* при перерисовке страницы элементы новые — перехватываем и стартуем */
    kick();
  };
  /* следим за сменой вкладок/перерисовкой */
  let mo=null;
  const watch=()=>{
    bind();
    if(mo)return;
    try{mo=new MutationObserver(()=>{const w=document.querySelector('.yap-seal-wrap');if(w&&!w._sm){bind();kick()}});mo.observe(document.body,{childList:true,subtree:true})}catch(e){}
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
  setTimeout(watch,600);
  /* наклон пилюли «приготовим» за курсором */
  let pill=null,praf=0;
  const movePill=e=>{
    if(!pill)return;
    const r=pill.getBoundingClientRect();
    const dx=Math.max(-1,Math.min(1,(e.clientX-(r.left+r.width/2))/Math.max(60,r.width)));
    const angle=dx*8;
    pill.classList.add('pointer-hot');
    pill.style.transform=`rotate(${angle.toFixed(2)}deg)`;
  };
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    const hit=document.elementFromPoint?document.elementFromPoint(e.clientX,e.clientY):e.target,p=hit&&hit.closest?hit.closest('.yap-pill'):null;
    if(p){
      pill=p;
      if(!praf)praf=requestAnimationFrame(()=>{praf=0;movePill(e)});
    }else if(pill){
      pill.style.transform='';
      pill.classList.remove('pointer-hot');
      pill=null;
    }
  },{passive:true});
  window.addEventListener('pointerdown',()=>{if(pill){pill.style.transform='';pill.classList.remove('pointer-hot');pill=null}},{passive:true});
})();

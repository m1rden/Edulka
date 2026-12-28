/* ================= Supabase pilot: opt-in only; keeps the existing Yandex/Google sync intact ================= */
function sbUserError(error){
  const raw=String(error?.message||error||'').replace(/[\r\n\t]+/g,' ').trim();
  const text=raw.toLowerCase(),code=String(error?.code||'').toLowerCase();
  if(code==='invalid_credentials'||code==='invalid_grant'||/invalid login credentials|invalid credentials|email or password is incorrect|user not found/.test(text))return'Неверный email или пароль.';
  if(/email not confirmed|email_not_confirmed/.test(text))return'Подтвердите адрес email и попробуйте войти снова.';
  if(/too many requests|rate limit|email rate limit/.test(text))return'Слишком много попыток входа. Подождите немного и попробуйте снова.';
  if(/object not found|фото не найдено в supabase storage/.test(text))return raw.startsWith('Фото не найдено')?raw:'Supabase Storage не нашёл файл фотографии. Проверьте объект в bucket edulka-photos и права Storage/RLS для пользователя.';
  if(/invalid api key|no api key found|invalid jwt|signature verification failed/.test(text))return'Project URL или публичный ключ неверны. Проверьте адрес проекта и publishable/anon key.';
  if(/failed to fetch|network request failed|networkerror|fetch failed|name_not_resolved/.test(text))return'Не удалось связаться с Supabase. Проверьте интернет, Project URL и попробуйте снова.';
  if(/edulka_device_snapshots/i.test(raw)&&/row-level security|policy/.test(text))return'Вход выполнен, но нет доступа к таблице синхронизации. Проверьте SQL-политики и допуск пользователя в private.edulka_members.';
  if(/edulka_is_member|could not find the function|function .* does not exist|schema cache/.test(text))return'В Supabase не найдена проверка допуска семьи. Выполните основной SQL setup и SQL-допуск пользователя из шага 3.';
  if(/relation .* does not exist|table .* does not exist|42p01/.test(text))return'В Supabase не найдена таблица синхронизации. Выполните основной SQL setup проекта.';
  if(/realtime.*(timeout|timed out)|timed out.*realtime|подключение за 12 секунд/.test(text))return'Supabase не подтвердил подключение Realtime. Проверьте интернет и настройки Realtime в проекте.';
  if(/password should be at least|weak password|password is too short/.test(text))return'Пароль слишком короткий. Проверьте требования к паролю в Supabase.';
  if(!raw)return'Не удалось подключиться к Supabase. Проверьте данные проекта и попробуйте снова.';
  return`Ошибка Supabase: ${raw.slice(0,260)}`;
}
const SB={
  client:null,url:'',key:'',user:null,channel:null,saveTimer:0,writeBusy:false,writeAgain:false,writeChain:Promise.resolve(),photoVerified:new Set(),lastWriteError:'',guideOpen:false,guideStep:1,statusMsg:'',missingPhotoPaths:[],animAction:'',animTimer:0,orbitStopping:false,pendingRecovery:null,realtimeConnecting:false,fallbackBusy:false,initialSyncTask:null,initialSyncBusy:false,
  form:{url:S.sbUrl||'',key:S.sbKey||'',email:'',password:''},
  configure(url,key){
    const cleanUrl=String(url||'').trim().replace(/\/+$/,'');
    const cleanKey=String(key||'').trim();
    let parsed;try{parsed=new URL(cleanUrl)}catch{throw new Error('Введите корректный URL проекта Supabase')}
    if(parsed.protocol!=='https:')throw new Error('Для Supabase требуется HTTPS URL')
    if(!cleanKey)throw new Error('Введите публичный publishable/anon ключ Supabase')
    if(cleanKey.startsWith('sb_secret_'))throw new Error('Нельзя использовать secret key в браузере. Нужен только publishable/anon key.')
    const jwt=cleanKey.split('.')[1];if(jwt)try{const encoded=jwt.replace(/-/g,'+').replace(/_/g,'/');const payload=JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length/4)*4,'=')));if(payload.role==='service_role')throw new Error('Нельзя использовать service_role key в браузере. Нужен только publishable/anon key.')}catch(e){if(String(e?.message||'').includes('service_role'))throw e}
    if(this.client&&this.url===cleanUrl&&this.key===cleanKey)return this.client;
    if(this.client&&(this.url!==cleanUrl||this.key!==cleanKey)&&S.sbPilot){S.sbPilot=false;clearTimeout(this.saveTimer);save(1)}
    this.stopChannel();this.client=null;this.user=null;this.photoVerified.clear();
    const storageKey=`edulka-sb-${APP_CHANNEL}-${parsed.hostname.replace(/[^a-z0-9]/gi,'-')}`;
    this.client=window.supabase.createClient(cleanUrl,cleanKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey}});
    this.url=cleanUrl;this.key=cleanKey;
    this.client.auth.onAuthStateChange((_event,session)=>{this.user=session?.user||null;if(!this.user&&S.sbPilot){S.sbPilot=false;save(1)}if(tab===4)render()});
    return this.client;
  },
  deviceKey(){return `edulka-sb-device-id-${APP_CHANNEL}-${this.user?.id||'anonymous'}`},
  newDeviceId(){return window.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)})},
  deviceId(){const key=this.deviceKey();let id=localStorage.getItem(key);if(!id){id=this.newDeviceId();localStorage.setItem(key,id)}return id},
  rotateDeviceId(){const id=this.newDeviceId();localStorage.setItem(this.deviceKey(),id);return id},
  stopChannel(){if(this.channel&&this.client){try{this.client.removeChannel(this.channel)}catch(e){}}this.channel=null},
  takeRecoveryLink(){
    const url=new URL(location.href),hash=new URLSearchParams(url.hash.replace(/^#/,'')),params=new URLSearchParams(url.searchParams);for(const [key,value] of hash)params.set(key,value);const type=params.get('type')||'',errorCode=params.get('error_code')||'';
    if(type!=='recovery'&&errorCode!=='otp_expired')return null;
    const result={type,accessToken:params.get('access_token')||'',refreshToken:params.get('refresh_token')||'',errorCode};
    const authKeys=['access_token','refresh_token','token_type','expires_in','expires_at','type','error','error_code','error_description','provider_token','provider_refresh_token','code'];
    for(const key of authKeys){url.searchParams.delete(key);hash.delete(key)}
    url.hash=hash.toString()?`#${hash.toString()}`:'';
    try{history.replaceState(history.state,'',url.pathname+url.search+url.hash)}catch{}
    return result;
  },
  captureRecoveryLink(){if(!this.pendingRecovery){const recovery=this.takeRecoveryLink();if(recovery)this.pendingRecovery=recovery}return this.pendingRecovery},
  async activateRecovery(url,key){
    const pending=this.pendingRecovery;if(!pending?.accessToken||!pending?.refreshToken)throw new Error('Ссылка восстановления недействительна или устарела');
    this.configure(url,key);
    const {data,error}=await this.client.auth.setSession({access_token:pending.accessToken,refresh_token:pending.refreshToken});if(error)throw error;
    this.user=data?.user||data?.session?.user||null;if(!this.user)throw new Error('Supabase не подтвердил ссылку восстановления');
    S.sbUrl=this.url;S.sbKey=this.key;S.sbErr='';save(1);this.pendingRecovery={ready:true};try{sessionStorage.setItem(`edulka-sb-recovery-${APP_CHANNEL}`,'1')}catch{}openSBRecoveryDialog('password');return this.user;
  },
  async updateRecoveredPassword(password){
    if(!this.pendingRecovery?.ready||!this.client||!this.user)throw new Error('Сначала откройте действующую ссылку восстановления из письма');
    const {error}=await this.client.auth.updateUser({password});if(error)throw error;
    try{await this.client.auth.signOut()}catch{}
    this.user=null;this.pendingRecovery=null;try{sessionStorage.removeItem(`edulka-sb-recovery-${APP_CHANNEL}`)}catch{}S.sbErr='';this.statusMsg='Пароль изменён. Войдите в Supabase с новым паролем.';if(tab===4)render();return true;
  },
  async cancelRecovery(){
    const shouldSignOut=!!this.pendingRecovery?.ready;this.pendingRecovery=null;try{sessionStorage.removeItem(`edulka-sb-recovery-${APP_CHANNEL}`)}catch{}
    if(shouldSignOut&&this.client)try{await this.client.auth.signOut()}catch{}
    this.user=null;if(dlg2?.open)dlg2.close();
  },
  async resume(){
    const recovery=this.pendingRecovery||this.takeRecoveryLink();
    if(recovery){
      this.pendingRecovery=recovery;
      if(recovery.errorCode==='otp_expired'){openSBRecoveryDialog('error','Ссылка истекла или уже была использована. Запросите в Supabase новое письмо и откройте самую свежую ссылку.');return}
      if(!recovery.accessToken||!recovery.refreshToken){this.pendingRecovery=null;openSBRecoveryDialog('error','В ссылке восстановления не хватает данных. Запросите в Supabase новое письмо и откройте его напрямую.');return}
      if(!S.sbUrl||!S.sbKey){this.form.url=S.sbUrl||this.form.url||'';this.form.key=S.sbKey||this.form.key||'';openSBRecoveryDialog('project');return}
      try{await this.activateRecovery(S.sbUrl,S.sbKey)}catch(e){this.pendingRecovery=null;openSBRecoveryDialog('error',sbRecoveryErrorMessage(e))}
      return;
    }
    if(!S.sbUrl||!S.sbKey||!window.supabase?.createClient)return;
    try{
      this.configure(S.sbUrl,S.sbKey);
      const {data,error}=await this.client.auth.getSession();if(error)throw error;
      this.user=data?.session?.user||null;
      try{if(sessionStorage.getItem(`edulka-sb-recovery-${APP_CHANNEL}`)==='1'){if(this.user){this.pendingRecovery={ready:true};openSBRecoveryDialog('password');return}sessionStorage.removeItem(`edulka-sb-recovery-${APP_CHANNEL}`)}}catch{}
      if(S.sbPilot&&this.user)this.startPilot()
    }catch(e){this.fail(e,false)}
    if(tab===4)render();
  },
  async signIn(url,key,email,password){
    if(!window.supabase?.createClient)throw new Error('Библиотека Supabase не загрузилась')
    this.configure(url,key);
    const {data,error}=await this.client.auth.signInWithPassword({email:String(email||'').trim(),password:String(password||'')});
    if(error)throw error;
    this.user=data?.user||data?.session?.user||null;
    if(!this.user)throw new Error('Supabase не вернул сессию. Проверьте пользователя и пароль.')
    S.sbUrl=this.url;S.sbKey=this.key;S.sbErr='';save(1);
    return this.user;
  },
  requireReady(){if(!this.client||!this.user)throw new Error('Сначала войдите в заранее созданную учётную запись Supabase')},
  async assertFamilyMember(){
    this.requireReady();
    const {data,error}=await this.client.rpc('edulka_is_member');
    if(error)throw new Error(`Не удалось проверить допуск семьи (${error.message||error}). Выполните основной SQL setup Supabase.`);
    if(data!==true)throw new Error('Вход выполнен, но этот пользователь не добавлен в private.edulka_members. Выполните отдельный SQL-допуск семьи (шаг 3 гайда).');
    return true;
  },
  async attachChannel(){
    this.requireReady();if(this.channel)return true;
    return new Promise((resolve,reject)=>{
      let settled=false,everSubscribed=false;const done=(ok,value)=>{if(settled)return;settled=true;clearTimeout(timer);if(!ok){const old=this.channel;this.channel=null;if(old&&this.client)try{this.client.removeChannel(old)}catch(e){}}ok?resolve(value):reject(value)};
      const timer=setTimeout(()=>done(false,new Error('Supabase Realtime не подтвердил подключение за 12 секунд')),12000);
      this.channel=this.client.channel(`edulka-${APP_CHANNEL}-device-snapshots`)
        .on('postgres_changes',{event:'*',schema:'public',table:'edulka_device_snapshots',filter:`channel=eq.${APP_CHANNEL}`},payload=>this.onRemote(payload))
        .subscribe(status=>{
          if(status==='SUBSCRIBED'){const reconnected=everSubscribed;everSubscribed=true;if(!settled)done(true,true);if(reconnected&&S.sbPilot)this.fullSync(true).catch(e=>this.fail(e))}
          else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){const err=new Error(`Supabase Realtime: ${status}`);if(!settled)done(false,err);else{const old=this.channel;this.channel=null;if(old&&this.client)try{this.client.removeChannel(old)}catch(e){}if(S.sbPilot)this.fail(err)}}
        });
    });
  },
  photoPath(key){const prefix=`sb-${APP_CHANNEL}-`;return `${APP_CHANNEL}/${key.startsWith(prefix)?key.slice(prefix.length):key}`},
  async uploadPhoto(key){
    const path=this.photoPath(key),remoteKey=key.startsWith(`sb-${APP_CHANNEL}-`),bucket=this.client.storage.from('edulka-photos');
    if(remoteKey||this.photoVerified.has(key))return `@sb:${path}`;
    let body=await PH.get(key);if(!body)throw new Error('Исходный файл фотографии не найден в локальном хранилище');
    if(typeof body==='string'&&body.startsWith('data:'))body=await(await fetch(body)).blob();
    if(!(body instanceof Blob))throw new Error('Локальная фотография имеет неизвестный формат');
    if(await PH.get('sb-uploaded-'+key)){
      const {data,error}=await bucket.list(APP_CHANNEL,{search:key,limit:1});
      if(!error&&(data||[]).some(item=>item.name===key)){this.photoVerified.add(key);return `@sb:${path}`}
    }
    const {data,error}=await bucket.upload(path,body,{contentType:body.type||'application/octet-stream',upsert:true});
    if(error)throw error;
    if(!data?.path||data.path!==path)throw new Error('Supabase не подтвердил путь загруженного фото');
    await PH.set('sb-uploaded-'+key,true);this.photoVerified.add(key);return `@sb:${path}`;
  },
  async localizePhotos(snapshot){
    const copy=JSON.parse(JSON.stringify(snapshot)),seen=new Map(),missing=new Set();
    const visit=async obj=>{if(!obj||typeof obj!=='object')return obj;
      if(Array.isArray(obj)){for(let i=0;i<obj.length;i++)obj[i]=await visit(obj[i]);return obj}
      for(const k of Object.keys(obj)){const v=obj[k];if(k==='photo'&&typeof v==='string'&&v.startsWith('@sb:')){
          const path=v.slice(4);if(missing.has(path)){obj[k]='';continue}let ref=seen.get(path);if(!ref){const id='sb-'+path.replace(/[^a-z0-9-]/gi,'-');let blob=await PH.get(id);if(!(blob instanceof Blob)){const {data,error}=await this.client.storage.from('edulka-photos').download(path);if(error){if(/object not found/i.test(String(error.message||error))||String(error.statusCode||error.status||'')==='404'){this.missingPhotoPaths=this.missingPhotoPaths||[];if(!this.missingPhotoPaths.includes(path))this.missingPhotoPaths.push(path);missing.add(path);obj[k]='';continue}throw error}blob=data;await PH.set(id,blob)}if(!IMGC[id])IMGC[id]=URL.createObjectURL(blob);ref='@idb:'+id;seen.set(path,ref)}obj[k]=ref;
        }else if(v&&typeof v==='object')obj[k]=await visit(v)}return obj};
    return visit(copy);
  },
  async snapshotForCloud(){
    const snapshot=JSON.parse(JSON.stringify(pack())),cache=new Map();
    const visit=async obj=>{
      if(!obj||typeof obj!=='object')return obj;
      if(Array.isArray(obj)){for(let i=0;i<obj.length;i++)obj[i]=await visit(obj[i]);return obj}
      for(const k of Object.keys(obj)){const v=obj[k];
        if(k==='photo'&&isRef(v)){const key=v.slice(5);let remote=cache.get(key);if(!remote){if(!await PH.get(key)){obj[k]='';continue}remote=await this.uploadPhoto(key);cache.set(key,remote)}obj[k]=remote}
        else if(v&&typeof v==='object')obj[k]=await visit(v)}
      return obj;
    };
    return visit(snapshot);
  },
  async syncPlanOnly(){
    await this.assertFamilyMember();
    const {data,error}=await this.client.from('edulka_device_snapshots').select('snapshot,updated_at').eq('channel',APP_CHANNEL).order('updated_at',{ascending:true});
    if(error)throw error;
    const before=stableJSON(S.plan);
    for(const row of data||[])if(row?.snapshot?.plan&&typeof row.snapshot.plan==='object')merge({plan:row.snapshot.plan,dishes:[],fridge:[],shop:[],orders:[]},'supabase');
    if(stableJSON(S.plan)!==before){save(1);if(tab===3)this.refreshView()}
    return true;
  },
  async fullSync(writeBack=true){
    await this.assertFamilyMember();this.missingPhotoPaths=[];
    const {data,error}=await this.client.from('edulka_device_snapshots').select('device_id,snapshot,updated_at').eq('channel',APP_CHANNEL).order('updated_at',{ascending:true});
    if(error)throw error;
    const before=this.signature();
    for(const row of data||[])if(row?.snapshot&&typeof row.snapshot==='object')merge(await this.localizePhotos(row.snapshot),'supabase');
    if(this.signature()!==before){save(1);this.refreshView()}
    if(writeBack)await this.writeSerial();
    S.sbLast=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});S.sbErr='';save(1);
    return true;
  },
  signature(){return stableJSON({...pack(),ts:0})},
  refreshView(){if(!dlg.open||tab===3)render();else chrome();if(dlg2.open&&dlg2.dataset.k==='picker'&&dlg2.dataset.dk)picker(dlg2.dataset.dk)},
  writeSerial(){
    const task=this.writeChain.then(()=>this.writeSnapshot());this.writeChain=task.catch(()=>{});return task;
  },
  async writeSnapshot(){
    await this.assertFamilyMember();
    const snapshot=await this.snapshotForCloud();
    const saveRow=()=>this.client.from('edulka_device_snapshots').upsert({channel:APP_CHANNEL,device_id:this.deviceId(),owner_id:this.user.id,snapshot,updated_at:new Date().toISOString()},{onConflict:'channel,device_id'});
    let result=await saveRow();
    /* Old releases shared one device id across accounts. If that collides with a row
       owned by another family account, retry once under this account's own fresh id. */
    if(result.error&&/edulka_device_snapshots/i.test(result.error.message||'')&&/USING expression/i.test(result.error.message||'')){
      this.rotateDeviceId();result=await saveRow();
    }
    if(result.error)throw result.error;
    S.sbLast=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});S.sbErr='';save(1);
  },
  connectRealtimeInBackground(){
    if(this.channel||this.realtimeConnecting||!this.client||!this.user)return;
    this.realtimeConnecting=true;
    this.attachChannel().then(()=>{if(S.sbPilot)this.statusMsg='Вход выполнен, данные синхронизированы. Realtime активен.'}).catch(()=>{if(S.sbPilot)this.statusMsg='Вход выполнен, данные синхронизированы. Realtime недоступен; обновления будут проверяться периодически.'}).finally(()=>{this.realtimeConnecting=false;if(tab===4)render()});
  },
  async startPilot(){
    this.requireReady();
    if(this.initialSyncBusy)return true;
    this.initialSyncBusy=true;S.sbPilot=false;S.sbErr='';this.statusMsg='Вход выполнен. Первичная синхронизация продолжается в фоне…';save(1);if(tab===4)render();
    const task=this.fullSync(true);this.initialSyncTask=task;
    const timeout=setTimeout(()=>{if(this.initialSyncTask!==task)return;this.statusMsg='Вход выполнен, но синхронизация пока не отвечает. Меню доступно; проверьте интернет и повторите сверку позже.';S.sbErr=this.statusMsg;save(1);if(tab===4)render();T('Вход выполнен. Синхронизация пока не отвечает.')},20000);
    task.then(()=>{
      if(this.initialSyncTask!==task)return;
      this.initialSyncTask=null;this.initialSyncBusy=false;clearTimeout(timeout);S.sbPilot=true;S.sbErr='';const missing=this.missingPhotoPaths.length?` Пропущено отсутствующих фото: ${this.missingPhotoPaths.length}.`:'';this.statusMsg=`Синхронизация завершена.${missing}`;save(1);if(tab===4)render();this.connectRealtimeInBackground();
    }).catch(error=>{
      if(this.initialSyncTask!==task)return;
      this.initialSyncTask=null;this.initialSyncBusy=false;clearTimeout(timeout);S.sbPilot=false;this.fail(error);T(this.statusMsg);
    }).finally(()=>clearTimeout(timeout));
    return true;
  },
  async onRemote(payload){
    const row=payload?.new;if(!row||row.device_id===this.deviceId()||!row.snapshot)return;
    try{
      const before=this.signature();merge(await this.localizePhotos(row.snapshot),'supabase');
      if(this.signature()!==before){save(1);this.refreshView();if(S.sbPilot)this.scheduleWrite()}
    }catch(e){this.fail(e)}
  },
  scheduleWrite(){
    if(!S.sbPilot||!this.user)return;
    clearTimeout(this.saveTimer);this.saveTimer=setTimeout(()=>this.writeQueued(),700);
  },
  async writeQueued(){
    if(!S.sbPilot||!this.user)return;
    if(this.writeBusy){this.writeAgain=true;return}
    this.writeBusy=true;
    try{await this.writeSerial();this.lastWriteError=''}
    catch(e){const message=String(e?.message||e||'Ошибка Supabase');this.fail(e);if(this.lastWriteError!==message){T(`Supabase: ${message.slice(0,150)}`);this.lastWriteError=message}}
    finally{this.writeBusy=false;if(this.writeAgain){this.writeAgain=false;this.scheduleWrite()}}
  },
  async syncNow(){
    this.requireReady();await this.fullSync(true);this.initialSyncTask=null;this.initialSyncBusy=false;S.sbPilot=true;S.sbErr='';this.statusMsg='Сверка завершена.';save(1);this.connectRealtimeInBackground();return true;
  },
  async pollFallback(){
    if(!S.sbPilot||!this.user||this.channel||this.realtimeConnecting||this.fallbackBusy)return false;
    this.fallbackBusy=true;try{await this.fullSync(false);return true}catch(e){this.fail(e);return false}finally{this.fallbackBusy=false}
  },
  async pause(){
    S.sbPilot=false;clearTimeout(this.saveTimer);this.stopChannel();save(1);return true;
  },
  async signOut(){
    await this.pause();if(this.client)await this.client.auth.signOut();this.user=null;return true;
  },
  fail(error,persist=true){
    const message=sbUserError(error);
    S.sbErr=message;this.statusMsg=message;if(persist)save(1);if(tab===4)render();return false;
  }
};

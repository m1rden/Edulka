/* ================= Supabase pilot: opt-in only; keeps the existing Yandex/Google sync intact ================= */
const SB={
  client:null,url:'',key:'',user:null,channel:null,saveTimer:0,writeBusy:false,writeAgain:false,writeChain:Promise.resolve(),photoVerified:new Set(),lastWriteError:'',guideOpen:false,guideStep:1,statusMsg:'',animAction:'',animTimer:0,orbitStopping:false,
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
  async resume(){
    if(!S.sbUrl||!S.sbKey||!window.supabase?.createClient)return;
    try{
      this.configure(S.sbUrl,S.sbKey);
      const {data,error}=await this.client.auth.getSession();if(error)throw error;
      this.user=data?.session?.user||null;
      if(S.sbPilot&&this.user){await this.attachChannel();await this.fullSync(true)}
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
    const copy=JSON.parse(JSON.stringify(snapshot)),seen=new Map();
    const visit=async obj=>{if(!obj||typeof obj!=='object')return;
      if(Array.isArray(obj)){for(let i=0;i<obj.length;i++)obj[i]=await visit(obj[i]);return obj}
      for(const k of Object.keys(obj)){const v=obj[k];if(k==='photo'&&typeof v==='string'&&v.startsWith('@sb:')){
          const path=v.slice(4);let ref=seen.get(path);if(!ref){const id='sb-'+path.replace(/[^a-z0-9-]/gi,'-');let blob=await PH.get(id);if(!(blob instanceof Blob)){const {data,error}=await this.client.storage.from('edulka-photos').download(path);if(error)throw error;blob=data;await PH.set(id,blob)}if(!IMGC[id])IMGC[id]=URL.createObjectURL(blob);ref='@idb:'+id;seen.set(path,ref)}obj[k]=ref;
        }else if(v&&typeof v==='object')obj[k]=await visit(v)}return obj};
    return visit(copy);
  },
  async snapshotForCloud(){
    const snapshot=pack(),cache=new Map();
    const visit=async obj=>{if(!obj||typeof obj!=='object')return;
      if(Array.isArray(obj)){for(let i=0;i<obj.length;i++)obj[i]=await visit(obj[i]);return obj}
      for(const k of Object.keys(obj)){const v=obj[k];if(k==='photo'&&isRef(v)){const key=v.slice(5);let remote=cache.get(key);if(!remote){if(!await PH.get(key))throw new Error(`Локальный файл фото «${key}» не найден — облачный снимок не будет записан без изображения`);remote=await this.uploadPhoto(key);cache.set(key,remote)}obj[k]=remote}else if(v&&typeof v==='object')obj[k]=await visit(v)}return obj};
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
    await this.assertFamilyMember();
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
  async startPilot(){
    this.requireReady();
    await this.attachChannel();
    await this.fullSync(true);
    S.sbPilot=true;S.sbErr='';save(1);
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
    this.requireReady();await this.attachChannel();await this.fullSync(true);return true;
  },
  async pause(){
    S.sbPilot=false;clearTimeout(this.saveTimer);this.stopChannel();save(1);return true;
  },
  async signOut(){
    await this.pause();if(this.client)await this.client.auth.signOut();this.user=null;return true;
  },
  fail(error,persist=true){
    const raw=String(error?.message||error||'Ошибка Supabase').replace(/[\r\n\t]+/g,' ');
    const isSnapshotRls=/edulka_device_snapshots/i.test(raw)&&/row-level security|policy/i.test(raw);
    const message=(isSnapshotRls?`${raw} · Проверьте отдельный SQL-допуск пользователя в private.edulka_members (шаг 3 гайда Supabase).`:raw).slice(0,320);
    S.sbErr=message;this.statusMsg=message;if(persist)save(1);if(tab===4)render();return false;
  }
};

/* Едулька — минимальный сервис-воркер: офлайн-работа и мгновенный запуск */
const CACHE='edulka-v100';
const CORE=['./index.html','./app-version.json','./manifest.webmanifest','./sw.js','./icon.svg','./icon-192.png','./icon-512.png','./food.png','./noise.png'];
const weightFor=file=>file.endsWith('index.html')?.80:file.endsWith('food.png')?.15:.05/(CORE.length-2);
async function notifyClients(message){const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});clients.forEach(client=>client.postMessage(message))}
async function cacheAsset(cache,file,index,doneWeight){
  const response=await fetch(new URL(file,self.registration.scope),{cache:'reload'});if(!response.ok)throw Error(`HTTP ${response.status}: ${file}`);
  const size=Number(response.headers.get('content-length'))||0;let loaded=0,cached;
  if(response.body?.getReader&&size){const reader=response.body.getReader(),chunks=[];while(true){const part=await reader.read();if(part.done)break;chunks.push(part.value);loaded+=part.value.byteLength;const fraction=Math.min(1,loaded/size),percent=Math.min(99,Math.floor((doneWeight+weightFor(file)*fraction)*100));await notifyClients({type:'edulka-update-progress',percent,file,loaded,total:size,index:index+1,count:CORE.length})}const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('content-encoding');headers.delete('transfer-encoding');cached=new Response(new Blob(chunks),{status:response.status,statusText:response.statusText,headers})}
  else{cached=response.clone();await notifyClients({type:'edulka-update-progress',percent:Math.floor((doneWeight+weightFor(file)*.5)*100),file,loaded:0,total:0,index:index+1,count:CORE.length})}
  if(file.endsWith('app-version.json')){try{const info=await cached.clone().json();await notifyClients({type:'edulka-update-info',info})}catch{}}
  await cache.put(file,cached);
  return doneWeight+weightFor(file);
}
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);let doneWeight=0;try{await notifyClients({type:'edulka-update-progress',percent:0,file:'',loaded:0,total:0,index:0,count:CORE.length});for(let i=0;i<CORE.length;i++)doneWeight=await cacheAsset(cache,CORE[i],i,doneWeight);await notifyClients({type:'edulka-update-ready',percent:100});}catch(error){await notifyClients({type:'edulka-update-error',message:String(error?.message||error)});throw error}})())});
self.addEventListener('message',event=>{if(event.data?.type==='EDULKA_SKIP_WAITING')self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==location.origin)return;
  if(url.pathname.endsWith('/app-version.json')){event.respondWith(fetch(request,{cache:'no-store'}));return}
  if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put('./index.html',copy));return response}).catch(()=>caches.match('./index.html')));return}
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));return response}).catch(()=>cached)));
});

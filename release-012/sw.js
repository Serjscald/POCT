// GOAL-012 · stable worker. Navigation never polls the server for newer content.
// Compatible editions share this scope. Cache population is an explicit action.
const base=new URL(self.registration.scope);
const canonical=new URL('index.html',base).href;
const shared=new URL('../release-010/',base);
const assets=/^(?:game_audio|media|awards|heraldry)\//;
const records='rost-d22-active:'+base.href;
const pointer=new URL('__edition__',base).href;
async function activeName(){
 const response=await(await caches.open(records)).match(pointer);
 return response&&response.text();
}
// Mobile installer. Activate the delivery code without starting a game update.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const inherited=new URL('__reuse52__',base).href;
let busy=false;
const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
const staticFile=p=>/^(?:game_audio|media|heraldry|awards)\/|^[A-Za-z0-9_-]+\.png$/.test(p)||p==='manifest.webmanifest';
let lastName,lastMap;
async function owners(name){
 if(!name)return {};
 if(name===lastName)return lastMap;
 const r=await(await caches.open(name)).match(inherited);
 const map=r?await r.json():{};
 lastMap=map;lastName=name;return map;
}
async function installEdition(v,notify){
 const {revision,build,channel,digest,careerSchema}=v||{};
 if(channel!=='rost-012'||careerSchema!==1||!Number.isSafeInteger(revision)||revision<2||
 !/^GOAL-[A-Za-z0-9.-]{1,48}$/.test(build)||!/^[a-f0-9]{64}$/.test(digest))throw Error('Несовместимая редакция.');
 if(busy)throw Error('Установка уже идёт. Оставьте игру открытой.');
 busy=true;
 const deadline=Date.now()+140000;
 let staging=null;
 const check=()=>{if(Date.now()>deadline)throw Error('Время установки истекло. Откройте игру снова и повторите попытку по Wi-Fi.')};
 async function download(url){
  check();
  const ac=new AbortController();
  const remaining=Math.max(1,deadline-Date.now());
  const timer=setTimeout(()=>ac.abort(),url.pathname.endsWith('.json')?Math.min(30000,remaining):remaining);
  try{
   const response=await fetch(url,{cache:'no-store',redirect:'error',signal:ac.signal});
   if(!response.ok)throw Error('HTTP '+response.status);
   const raw=await response.arrayBuffer();
   return {raw,type:response.headers.get('Content-Type')};
  }catch(e){throw Error('Не удалось загрузить '+url.pathname.split('/').pop()+'. Проверьте сеть и повторите установку.')}
  finally{clearTimeout(timer)}
 }
 try{
  const source=revision===42?base:new URL('updates/'+revision+'/',base);
  const previous=await activeName(),prefix=records+':'+digest+':';
  const prior=previous?await caches.open(previous):null;
  if(prior){
   const response=await prior.match(new URL('version.json',base).href);
   const live=response&&await response.json();
   if(live&&(revision<live.revision||revision===live.revision&&!previous.startsWith(prefix)))throw Error('Эта версия уже заменена. Перезапустите игру.');
  }
  const catalog=await download(new URL('offline.json',source));
  if(await sha(catalog.raw)!==digest)throw Error('Каталог ещё обновляется. Повторите проверку позже.');
  const files=JSON.parse(new TextDecoder().decode(catalog.raw)),paths=Object.keys(files);
  if(!['index.html','version.json','manifest.webmanifest','icon-192.png','icon-512.png'].every(k=>Object.hasOwn(files,k))||
    paths.filter(p=>/^game_audio\/[^/]+\.mp3$/.test(p)).length!==20)throw Error('Неполный комплект.');
  let name=prefix+(previous===prefix+'a'?'b':'a');
  const from=await owners(previous),reuse={};
  if(Object.values(from).includes(name))name=prefix+'retry-'+Date.now();
  staging=name;
  if(await caches.has(name))await caches.delete(name);
  lastName=null;
  const cache=await caches.open(name);
  let count=0;
  for(const path of paths){
   check();
   if(!/^[a-zA-Z0-9_.\/-]+$/.test(path)||path.split('/').some(s=>!s||s==='.'||s==='..')||path.startsWith('updates/')||path==='sw.js'||path==='__reuse52__')throw Error('Неверный путь.');
   const target=new URL(path,assets.test(path)?shared:base);
   const owner=from[target.href]||previous;
   let reused=false;
   if(revision!==42&&owner&&staticFile(path)){
    const saved=await(await caches.open(owner)).match(target.href);
    if(saved?.ok&&await sha(await saved.arrayBuffer())===files[path]){
     reuse[target.href]=owner;reused=true;
    }
   }
   if(!reused){
    const {raw,type}=await download(revision===42?target:new URL(path,source));
    const text=path==='index.html'||path==='version.json'?new TextDecoder().decode(raw):'';
    const bytes=path==='index.html'?new TextEncoder().encode(text.replace(digest,'__DIGEST__')):raw;
    if(await sha(bytes)!==files[path]||path==='index.html'&&!text.includes(digest))throw Error('Ошибка проверки '+path+'. Повторите установку.');
    if(path==='version.json'){
     const x=JSON.parse(text);
     if(x.revision!==revision||x.channel!==channel||x.build!==build||x.careerSchema!==1)throw Error('Не совпадает версия.');
    }
    await cache.put(target.href,new Response(raw,{headers:{'Content-Type':type||'application/octet-stream'}}));
   }
   count++;if(count===1||count%10===0||count===paths.length)notify(count,paths.length);
  }
  await cache.put(inherited,new Response(JSON.stringify(reuse)));
  if(!(await cache.match(canonical))||await activeName()!==previous)throw Error('Версия изменилась в другом окне. Откройте игру заново.');
  const store=await caches.open(records);
  check();
  await store.put(pointer,new Response(name));
  staging=null;lastName=null;
  return count;
 }catch(e){
  if(staging&&await activeName()!==staging)await caches.delete(staging).catch(()=>{});
  if(e.name==='QuotaExceededError')throw Error('Недостаточно места. Освободите место без удаления игры и повторите установку.');
  throw e;
 }finally{busy=false}
}
self.addEventListener('message',e=>{
 if(e.data?.action!=='d22-install'||!e.source?.url.startsWith(base.href)||!e.ports[0])return;
 const post=data=>{try{e.ports[0].postMessage(data)}catch{}};
 e.waitUntil(installEdition(e.data.edition,(progress,total)=>{if(e.data.progress===true)post({progress,total})}).then(count=>post({count}),err=>post({error:err.message||'Запись прервана. Повторите установку.'})));
});
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 const asset=url.href.startsWith(shared.href)&&assets.test(url.href.slice(shared.href.length));
 if(e.request.method!=='GET'||(!asset&&!url.href.startsWith(base.href)))return;
 url.search='';url.hash='';
 if(url.href===new URL('updates/latest.json',base).href)return;
 e.respondWith((async()=>{
  const name=await activeName();
  if(!name)return fetch(e.request);
  const key=url.href===base.href?canonical:url.href;const owner=(await owners(name))[key]||name;const cached=await(await caches.open(owner)).match(key);
  if(!cached)return Response.error();
  const range=e.request.headers.get('range');if(!range)return cached;
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m)return cached;
  const bytes=await cached.arrayBuffer(),n=bytes.byteLength;
  const start=m[1]?+m[1]:Math.max(0,n-Number(m[2])),end=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
  if(start>=n||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type')||'application/octet-stream','Content-Range':'bytes '+start+'-'+end+'/'+n,'Accept-Ranges':'bytes','Content-Length':String(end-start+1)}});
 })());
});

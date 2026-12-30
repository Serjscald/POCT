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
let installing=false;
async function installEdition(v){
 const {build,revision,digest}=v||{};
 if(v?.channel!=='rost-012'||v.careerSchema!==1||!Number.isSafeInteger(revision)||revision<2||
    !/^GOAL-[A-Za-z0-9.-]{1,48}$/.test(build))throw Error('Несовместимая редакция');
 const source=revision===42?base:new URL('updates/'+revision+'/',base);
 if(installing)throw Error('Запись уже идёт');
 if(!/^[a-f0-9]{64}$/.test(digest))throw Error('Некорректная версия');
 installing=true;
 try{
  const catalog=await fetch(new URL('offline.json',source),{cache:'no-store',redirect:'error'});
  if(!catalog.ok)throw Error('Список файлов недоступен');
  const data=await catalog.arrayBuffer();
  const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
  if(await sha(data)!==digest)throw Error('Комплект изменился. Откройте новую сборку отдельно.');
  const files=JSON.parse(new TextDecoder().decode(data));
  // Alternate only within this exact edition. Retry writes never target the live slot.
  const slot=records+':'+digest+':',previous=await activeName();
  if(previous){
   const activeVersion=await (await caches.open(previous)).match(new URL('version.json',base).href);
   const live=activeVersion&&await activeVersion.json();
   if(live&&(revision<live.revision||revision===live.revision&&!previous.startsWith(slot)))throw Error('Откат редакции запрещён');
  }
  for(const key of ['index.html','version.json','manifest.webmanifest','icon-192.png','icon-512.png'])
   if(!Object.hasOwn(files,key))throw Error('Неполный комплект');
  if(Object.keys(files).filter(p=>/^game_audio\/[^/]+\.mp3$/.test(p)).length!==20)throw Error('Музыкальный каталог неполон');
  const name=slot+(previous===slot+'a'?'b':'a'),cache=await caches.open(name);
  for(const [path,sum] of Object.entries(files)){
   const url=new URL(path,base);
   if(!/^[a-zA-Z0-9_.\/-]+$/.test(path)||path.split('/').some(s=>!s||s==='.'||s==='..')||!url.href.startsWith(base.href)||path.startsWith('updates/')||path==='sw.js')throw Error('Неверный путь');
   const sharedAsset=assets.test(path);
   const target=sharedAsset?new URL(path,shared):url;
   const file=await fetch(sharedAsset&&revision===42?target:new URL(path,source),{cache:'no-store',redirect:'error'});
   const raw=await file.clone().arrayBuffer();
   const bytes=path==='index.html'?new TextEncoder().encode(new TextDecoder().decode(raw).replace(digest,'__DIGEST__')):raw;
   if(!file.ok||await sha(bytes)!==sum)throw Error('Ошибка проверки '+path);
   if(path==='version.json'){
    const version=JSON.parse(new TextDecoder().decode(raw));
    if(version.revision!==revision||version.build!==build||version.channel!==v.channel||version.careerSchema!==1)throw Error('Не совпадает версия');
   }
   if(path==='index.html'&&!new TextDecoder().decode(raw).includes(digest))throw Error('Нет привязки к каталогу');
   try{await cache.put(target.href,file);}catch(e){
    if(e.name==='QuotaExceededError')throw Error('Недостаточно места для полной установки. Текущая версия не заменена.');
    throw e;
   }
  }
  if(!await cache.match(canonical))throw Error('Нет стартовой страницы');
  await self.clients.claim();
  await(await caches.open(records)).put(pointer,new Response(name));
  return Object.keys(files).length;
 }finally{installing=false}
}
self.addEventListener('message',e=>{
 if(e.data?.action!=='d22-install'||!e.source?.url.startsWith(base.href)||!e.ports[0])return;
 e.waitUntil(installEdition(e.data.edition).then(count=>e.ports[0].postMessage({count}),err=>e.ports[0].postMessage({error:err.name==='QuotaExceededError'?'Недостаточно места для полной установки.':err.message})));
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
  const cached=await(await caches.open(name)).match(url.href===base.href?canonical:url.href);
  if(!cached)return Response.error();
  const range=e.request.headers.get('range');if(!range)return cached;
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m)return cached;
  const bytes=await cached.arrayBuffer(),n=bytes.byteLength;
  const start=m[1]?+m[1]:Math.max(0,n-Number(m[2])),end=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
  if(start>=n||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type')||'application/octet-stream','Content-Range':'bytes '+start+'-'+end+'/'+n,'Accept-Ranges':'bytes','Content-Length':String(end-start+1)}});
 })());
});

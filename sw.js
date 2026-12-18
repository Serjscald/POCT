const root=new URL(self.registration.scope);
const cacheName='rost-goal004c:'+root.href+':4e98b5b59d5551153960';
const files=["./apple-touch-icon.png", "./awards/catalog.json", "./awards/icons/creation.png", "./awards/icons/eternal_flame.png", "./awards/icons/faultless_service.png", "./awards/icons/flaming_sword.png", "./awards/icons/loyalty.png", "./awards/icons/martial_glory.png", "./awards/icons/military_valor.png", "./awards/icons/velrina_glory.png", "./awards/icons/velrina_order.png", "./awards/variants/military_valor_I.png", "./awards/variants/military_valor_II.png", "./awards/variants/military_valor_III.png", "./awards/variants/service_plate_L.png", "./awards/variants/service_plate_X.png", "./awards/variants/service_plate_XL.png", "./awards/variants/service_plate_XX.png", "./awards/variants/service_plate_XXX.png", "./awards/variants/velrina_order_I.png", "./awards/variants/velrina_order_II.png", "./awards/variants/velrina_order_III.png", "./commission_mobile.png", "./flagmen_mobile.png", "./heraldry/almaika_armed_forces.png", "./heraldry/almaika_empire.png", "./heraldry/empire_gold.png", "./heraldry/empire_silver.png", "./heraldry/forces_gold.png", "./heraldry/forces_silver.png", "./heraldry/velrina_duchy.png", "./heraldry/velrina_gold.png", "./heraldry/velrina_silver.png", "./icon-192.png", "./icon-512.png", "./index.html", "./inheritance_mobile.png", "./light_mobile.png", "./manifest.webmanifest", "./media/004153902f3213d55a86.webp", "./media/017bc6a2c48e8ba79c96.webp", "./media/0e9a1b70cfaf83ffe796.webp", "./media/1055a6b8dfbbe732623f.webp", "./media/122aedd787585fb0720c.webp", "./media/1233e5dc59d724901b30.webp", "./media/14633d089ba077de7434.webp", "./media/192f388e451ad5975307.webp", "./media/1eb86d5267b6eef99ab7.webp", "./media/20470ef25cbf8601553b.webp", "./media/2704d7eb82ad44cafe9d.webp", "./media/2cad85dec8b7b509dcbb.png", "./media/2ebb0f89afe428a0f86f.webp", "./media/312471b06b89d46258db.webp", "./media/3838f80a9df188116e8b.webp", "./media/38dff96ea2693ff7136c.webp", "./media/3bb5812931aab7f808fa.webp", "./media/3f9dd5a0aa1912643e43.webp", "./media/4349ef5e04007f0f29c8.webp", "./media/44a329786769802ea58f.png", "./media/48c665a9f0ccb9e70c79.webp", "./media/4ae681b41f41c459c3d9.png", "./media/4e0167189e1abbe3e0ec.webp", "./media/4fb693f338faf516649f.webp", "./media/53adbfff386c028fb28b.webp", "./media/5724672b370dba014889.webp", "./media/688d2cde1ff9428509bd.webp", "./media/6de9026c737e30254243.webp", "./media/743c77e08c7e744825e1.webp", "./media/78eacf1a60f645eeef52.webp", "./media/7cc212bed3d3eff5de6a.webp", "./media/80701bd7f4b37a44467e.webp", "./media/89df543a9f38a0f0d629.webp", "./media/8c32a7588928cba03d73.webp", "./media/92fb2049ed4ee42fd68e.webp", "./media/94caf2458263ebe54878.webp", "./media/97e11a38acd856ba65cf.webp", "./media/a1fa33abf6b201d25880.webp", "./media/b0cce295de4553e7ff28.webp", "./media/b4dbab309b501b65ad1f.webp", "./media/b64f7d95e9c4a9a296e1.webp", "./media/b858e301f781dca60b7f.webp", "./media/c118534e00aa4d09b3e7.webp", "./media/c3af1f72d6d8cee6fd5e.png", "./media/c3f7daffb980ae79aa97.webp", "./media/c5945609d0eaa70c788f.webp", "./media/c59953142801363f44da.mp3", "./media/c93a38b0aabfeb94eac1.webp", "./media/c94d0dd7c83e3752b174.png", "./media/cc6f5f46c8c5e31c315b.webp", "./media/d23be4f8696f3d9da24b.webp", "./media/d29983a687305ea5cb52.webp", "./media/d56c6cd36761a8d056c2.webp", "./media/d631db839b16de173442.webp", "./media/d8b05861282d0532fc79.webp", "./media/e29bd107cfb5025956d9.webp", "./media/e332ec6368e87bc3fd1e.webp", "./media/e41829659bd4549233f7.webp", "./media/f5a0b601c3630b09f3b1.webp", "./media/fb1c09f588af19bd4312.webp", "./media/fc6760340224074f3a70.png", "./story_mobile.png", "./version.json"];
const allowed=new Set(files.map(path=>new URL(path,root).href));
const index=new URL('./index.html',root).href;
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,root),{cache:'reload'})))));
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function fromCache(href){
 try{return await (await caches.open(cacheName)).match(href);}catch(e){return undefined;}
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==root.origin)return;
 const entry=request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL(index).pathname);
 url.search='';url.hash='';
 if(!entry&&!allowed.has(url.href))return;
 event.respondWith((async()=>{
  if(entry){
   // A real HTTP error, such as a wrong document root, must reach the user.
   try{return await fetch(request,{cache:'no-store'});}catch(e){
    return await fromCache(index)||Response.error();
   }
  }
  const cached=await fromCache(url.href);
  if(!cached)return fetch(request);
  const range=request.headers.get('range');
  if(!range)return cached;
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||(!match[1]&&!match[2]))return fetch(request);
  const bytes=await cached.arrayBuffer();
  const start=match[1]?Number(match[1]):Math.max(0,bytes.byteLength-Number(match[2]));
  const end=match[1]&&match[2]?Math.min(bytes.byteLength-1,Number(match[2])):bytes.byteLength-1;
  if(start>=bytes.byteLength||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
   'Content-Type':cached.headers.get('Content-Type')||'application/octet-stream',
   'Content-Range':`bytes ${start}-${end}/${bytes.byteLength}`,
   'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'
  }});
 })());
});

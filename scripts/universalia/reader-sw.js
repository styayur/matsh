/* Explicit opt-in, network first. Cache only static files of this Pages project. */
const root=self.registration.scope;
const prefix='matsh-reader-';
const current=prefix+revision;
const url=path=>new URL(path,root).href;
const allowedPage=/^(?:en|zh-CN|bilingual)\/(?:practice|(?:read|fields|texts\/[a-z0-9-]+)\/[a-z0-9-]+)\/$/;
const allowedImage=/^(?:cwj\/[a-f0-9]{64}\.(?:png|gif)|texts\/[a-f0-9]{64}\.(?:png|jpe?g|svg))$/;
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
 if(event.origin!==self.location.origin||!event.isTrusted)return;
 const port=event.ports[0],source=event.source;
 if(!port||!source||!source.url.startsWith(root))return;
 const path=new URL(source.url).pathname.slice(new URL(root).pathname.length);
 if(!allowedPage.test(path))return;
 event.waitUntil((async()=>{
  try{
   if(event.data?.action==='clear'){
    const names=await caches.keys();
    await Promise.all(names.filter(k=>k.startsWith(prefix)).map(k=>caches.delete(k)));
   }else{
    const images=event.data?.images;
    if(event.data?.action!=='save'||!Array.isArray(images)||images.length>512||!images.every(p=>typeof p==='string'&&allowedImage.test(p)))throw Error('assets');
    const info=await (await fetch(url('revision.json'),{cache:'no-store'})).json();
    if(info.sha!==revision)throw Error('update');
    const cache=await caches.open(current);
    const paths=[...new Set([path,...images,...assets])];
    const missing=await Promise.all(paths.map(async p=>await cache.match(url(p))?null:url(p)));
    await cache.addAll(missing.filter(Boolean));
   }
   port.postMessage(true);
  }catch{port.postMessage(false)}
 })());
});
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET'||!r.url.startsWith(root)||new URL(r.url).search)return;
 // A deep link and the unfragmented page share one static response.
 const p=new URL(r.url).pathname.slice(new URL(root).pathname.length);
 if(!allowedPage.test(p)&&!allowedImage.test(p)&&!p.startsWith('_astro/'))return;
 event.respondWith(fetch(r).catch(async()=>{
  const keys=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==current).reverse();
  if(await caches.has(current))keys.unshift(current);
  for(const key of keys){
   const cached=await (await caches.open(key)).match(url(p));
   if(cached)return cached;
  }
  return Response.error();
 }));
});

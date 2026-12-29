export const day=t=>new Date(t*1000+19800000).toISOString().slice(0,10);
export async function get(url,ttl=180){
 const r=await fetch(url,{signal:AbortSignal.timeout(4900),headers:{Accept:'*/*'},cf:{cacheTtl:ttl,cacheEverything:true}});
 if(!r.ok){r.body?.cancel();throw Error('HTTP '+r.status)}return r
}

import {day} from '../lib/http.js'

const listings='https://www.hdfcfund.com/statutory-disclosure/portfolio/monthly-portfolio'
export const equityList='https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv'
export async function source(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(12500),cf:{cacheEverything:true,cacheTtl:3600}})
 if(!r.ok)throw Error('Disclosure unavailable')
 return r
}
function latestLink(html){
 const files=[]
 for(const m of html.matchAll(/https:\/\/files\.hdfcfund\.com\/[^" <>]+?\.xlsx(?:\?VersionId=[\w.~-]+)?/gi)){
  const name=decodeURIComponent(m[0].split('?')[0].split('/').pop())
  const match=name.match(/^Monthly HDFC Defence Fund\s*-\s*(\d{1,2} [a-z]+ \d{4})\.xlsx$/i)
  if(match&&Number.isFinite(Date.parse(match[1]+' UTC')))files.push({url:m[0],date:new Date(match[1]+' UTC').toISOString().slice(0,10)})
 }
 const latest=files.sort((a,b)=>b.date.localeCompare(a.date))[0]
 if(!latest||latest.date>day(Date.now()/1000))throw Error('No eligible report')
 return latest
}

function monthFile(iso,back){
 const dt=new Date(iso.slice(0,7)+'-01T00:00:00Z')
 dt.setUTCMonth(dt.getUTCMonth()-back)
 const folder=dt.toISOString().slice(0,7)
 dt.setUTCDate(0)
 const label=dt.getUTCDate()+' '+['January','February','March','April','May','June','July','August','September','October','November','December'][dt.getUTCMonth()]+' '+dt.getUTCFullYear()
 return {date:dt.toISOString().slice(0,10),url:'https://files.hdfcfund.com/s3fs-public/'+folder+'/'+encodeURIComponent('Monthly HDFC Defence Fund - '+label+'.xlsx')}
}
export async function monthly(){
 const today=day(Date.now()/1000),target=monthFile(today,0)
 let listed
 try{listed=latestLink(await (await source(listings)).text())}catch{}
 const candidates=[target,listed,monthFile(today,1)].filter(Boolean).sort((a,b)=>b.date.localeCompare(a.date))
 const seen=new Set()
 for(const report of candidates){
  if(seen.has(report.url)||report.date<'2026-11-30')continue
  seen.add(report.url)
  try{
   const r=await fetch(report.url,{signal:AbortSignal.timeout(5700),cf:{cacheEverything:true,cacheTtl:3600}})
   if(!r.ok){await r.body?.cancel();continue}
   const data=await r.arrayBuffer()
   if(data.byteLength<22||data.byteLength>8000000||new DataView(data).getUint32(0,true)!==0x04034b50)continue
   return new Response(data,{headers:{'X-Report-Date':report.date,'X-Report-Fallback':report.date<target.date?'1':'0','Content-Type':'application/octet-stream'}})
  }catch{}
 }
 throw Error('No available workbook')
}

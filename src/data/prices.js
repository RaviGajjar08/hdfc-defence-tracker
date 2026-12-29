import {day,get} from '../lib/http.js'
import {source} from './disclosure.js'

async function quote(symbol,short=false){
 const range=short?'1m&range=1d':'1d&range=5d'
 const j=await (await get('https://query1.finance.yahoo.com/v8/finance/chart/'+symbol+'.NS?interval='+range,8)).json()
 const x=j.chart.result[0],m=x.meta
 if(m.currency!=='INR'||m.symbol!==symbol+'.NS')throw Error()
 const t=Number(m.regularMarketTime),p=Number(m.regularMarketPrice),d=day(t)
 if(!(p>0&&t>0&&t<Date.now()/1000+120))throw Error()
 let c,b
 if(short)c=Number(m.chartPreviousClose)
 else {
  const closes=x.indicators.quote[0].close
  const prior=x.timestamp.map((v,i)=>[day(v),closes[i]]).filter(([dt,n])=>dt<d&&n>0).at(-1)
  if(!prior)throw Error()
  ;[b,c]=prior
 }
 if(!(c>0))throw Error()
 return {d,p,b,c,t,src:'Yahoo'}
}
export async function daily(i,stocks){
 const dt=day(Date.now()/1000-i*86400), [y,m,d]=dt.split('-');
 if([0,6].includes(new Date(dt).getUTCDay()))return {}
 let data=await (await source('https://nsearchives.nseindia.com/products/content/sec_bhavdata_full_'+d+m+y+'.csv')).text()
 const out={}
 for(const line of data.split('\n')){
 let [s,series,,c,,, , ,p]=line.split(',').map(a=>a.trim())
 if(Date.parse(line.split(',')[2]?.trim()+' UTC')===Date.parse(dt)&&series==='EQ'&&stocks.some(a=>a[0]===s)&&+p>0&&+c>0)out[s]={p:+p,c:+c,d:dt,src:'NSE'}
 }return out
}
async function groww(s){
 const x=await (await get('https://groww.in/v1/api/stocks_data/v1/tr_live_prices/exchange/NSE/segment/CASH/'+s+'/latest',10)).json()
 const p=+x.ltp,c=+x.close,t=+x.lastTradeTime
 if(x.symbol!==s||!(p>0&&c>0&&t>0&&t<Date.now()/1000+120))throw Error('Invalid quote')
 return {p,c,t,d:day(t),src:'Groww'}
}
export async function backup(stocks){
 const out={}
 try{
  const r=await fetch('https://scanner.tradingview.com/india/scan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({symbols:{tickers:stocks.map(([s])=>'NSE:'+s)},columns:['close','change_abs','update_mode','time|1','time']}),signal:AbortSignal.timeout(5500)})
  if(!r.ok)throw Error('Scan '+r.status)
  for(const row of (await r.json()).data){
   const symbol=row.s.slice(4),[p,move,mode,t,date]=row.d
   if(row.s!=='NSE:'+symbol||!stocks.some(([s])=>s===symbol)||!Number.isFinite(move)||!(p>0&&p-move>0&&t>0&&date>0&&t<Date.now()/1000+120)||day(t)!==day(date))continue
   out[symbol]={p,c:p-move,t,d:day(t),src:'TV',delay:mode==='delayed_streaming_900'?15:0}
  }
 }catch(e){console.warn('Backup quote request failed',e.message)}
 if(Object.keys(out).length<stocks.length){
  for(let i=0;i<7;i++){
   try{
    let recent=await daily(i,stocks)
    if(!Object.keys(recent).length)continue
    for(const [s,q] of Object.entries(recent))if(!out[s]||q.d>=out[s].d)out[s]=q
    break
   }catch{}
  }
 }
 return out
}
export async function market(batch,stocks){
 const group=batch===null?stocks:stocks.slice(batch*6,batch*6+6)
 const map={},today=day(Date.now()/1000)
 let idx=0,retries=0
 await Promise.all(Array.from({length:6},async()=>{
  while(idx<group.length){
   const s=group[idx++][0]
   try{map[s]=await quote(s)}catch(e){if(batch!==null)console.warn('Yahoo',s,e.message)}
   if((!map[s]||map[s].d<today||Date.now()/1000-map[s].t>120)&&retries<(batch===null?12:6)){
    retries++
    try{const q=await groww(s);if(!map[s]||q.t>map[s].t)map[s]=q}catch(e){if(batch!==null)console.warn('Groww',s,e.message)}
   }
  }
 }))
 if(batch===null&&(!Object.values(map).some(q=>q.d===today)||Object.keys(map).length<stocks.length)){
  for(let i=0;i<6;i++){
   try{
    const a=await daily(i,stocks)
    if(!Object.keys(a).length)continue
    for(const [s,q] of Object.entries(a))if(!map[s]||map[s].d<=q.d)map[s]=q
    break
   }catch{}
  }
 }
 return map
}

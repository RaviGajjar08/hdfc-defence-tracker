import {stocks} from './config.js'
import {day} from './lib/http.js'
import {market,backup,daily} from './data/prices.js'
import {monthly,source,equityList} from './data/disclosure.js'
import {navData} from './data/nav.js'
import {page} from './page.js'

function requested(url){
 const list=url.searchParams.get('symbols')
 if(!list)return stocks
 const a=list.split(',')
 if(a.length>100||!a.every(s=>/^[A-Z0-9&-]{1,20}$/.test(s)))throw Error('Bad list')
 return a.map(s=>[s])
}

export const privateDashboard = {async fetch(req){
 const url=new URL(req.url),path=url.pathname,group=requested(url)
 if(path==='/symbols'){try{return new Response((await source(equityList)).body,{headers:{'Content-Type':'text/plain'}})}catch{return new Response(null,{status:503})}}
 if(path==='/portfolio'){
  try{return await monthly()}catch(e){console.warn('Disclosure',e.message);return Response.json({error:true},{status:503})}
 }
 if(path==='/closes'){
  const dates=(url.searchParams.get('dates')||'').split(',').slice(0,5)
  const result={}
  await Promise.all(dates.map(async d=>{
   const age=(Date.parse(day(Date.now()/1000))-Date.parse(d))/86400000
   if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||age<0||age>60)return
   try{result[d]=await daily(age,group)}catch{}
  }))
  return Response.json(result)
 }
 if(/^\/quotes\/[0-9]{1,2}$/.test(path))return Response.json(await market(+path.split("/").pop(),group),{headers:{'Cache-Control':'private, no-store'}})
 if(path==='/backup')return Response.json(await backup(group),{headers:{'Cache-Control':'private, no-store'}})
 if(path==='/quotes')return Response.json(await market(null,group),{headers:{'Cache-Control':'private, no-store'}})
 if(path==='/nav')return Response.json(await navData())
  return new Response(page,{headers:{'content-type':'text/html;charset=utf-8'}})
}}

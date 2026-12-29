import {get} from '../lib/http.js'

export async function navData(){
 const [h,o]=await Promise.allSettled([
  get('https://api.mfapi.in/mf/151751').then(r=>r.json()),
  get('https://portal.amfiindia.com/spages/NAVAll.txt',600).then(r=>r.text())
 ])
 const list=h.status==='fulfilled'&&Array.isArray(h.value.data)?h.value.data:[]
 if(!list.length||o.status!=='fulfilled')return list
 const row=o.value.split('\n').find(l=>l.startsWith('151751;'))
 if(!row)return list
 const c=row.trim().split(';'),nav=c.at(-2),m=/^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(c.at(-1))
 const mon=m?'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[2])/3+1:0
 if(!(+nav>0)||!(mon>0))return list
 const date=m[1]+'-'+String(mon).padStart(2,'0')+'-'+m[3]
 const iso=d=>d.split('-').reverse().join('-')
 return list.some(x=>iso(x.date)>=iso(date))?list:[{date,nav},...list]
}

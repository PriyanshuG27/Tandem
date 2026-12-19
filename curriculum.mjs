import fs from 'node:fs'
import path from 'node:path'
import {examples,trace} from './public/trace.js'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('./public/',import.meta.url))
const topics={560:'Prefix sum frequencies',525:'Earliest prefix balance',974:'Remainder frequencies',128:'Run starts in a hash set',49:'Letter frequency signature',205:'Bidirectional mapping',290:'Matching last positions'}

export function curriculum(strict=false){
 const {bank}=JSON.parse(fs.readFileSync(path.join(root,'data.json'),'utf8'))
 const directory=path.join(root,'lessons'), out={}
 for(const file of fs.readdirSync(directory).filter(f=>/\.json$/.test(f))){
  const pack=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8').replace(/^\uFEFF/,''))
  for(const [key,q] of Object.entries(pack)){
   if(out[key]||!bank.some(row=>row[2]===+key))throw Error('Unexpected or repeated question '+key)
   if(q.length===6&&examples[key]){
    let [raw,k,h,f]=examples[key]
    q.push(h,f,['Input ['+raw+']'+([560,974].includes(+key)?', k = '+k:''),...trace(+key,raw,k).steps.map(s=>s.text+' '+s.stats)],topics[key])
   }
   if(q.length!==10||!q.every((v,j)=>j===8?Array.isArray(v)&&v.length>=3&&v.every(x=>typeof x==='string'&&x.trim()):typeof v==='string'&&v.trim()))throw Error('Incomplete lesson '+key)
   out[key]=q
  }
 }
 const missing=bank.filter(row=>!out[row[2]])
 if(missing.length&&strict)throw Error(missing.length+' missing lessons starting at '+missing[0][2])
 return out
}


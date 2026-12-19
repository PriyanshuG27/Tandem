import fs from 'node:fs'
import {curriculum} from './curriculum.mjs'
const catalog=curriculum(true)
fs.mkdirSync('dist',{recursive:true})
for(const f of fs.readdirSync('public')) if(/\.(js|json|txt|css|html)$/.test(f))fs.copyFileSync('public/'+f,'dist/'+f)
fs.writeFileSync('dist/catalog.json',JSON.stringify(catalog))
console.log(Object.keys(catalog).length,'lessons')

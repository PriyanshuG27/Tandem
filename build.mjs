import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {curriculum} from './curriculum.mjs'
const catalog=curriculum(true)
const traceManifest=JSON.parse(fs.readFileSync('public/trace-manifest.json','utf8'))
const sha256=value=>createHash('sha256').update(value).digest('hex')
const sourceHash=sha256(JSON.stringify(Object.entries(catalog).map(([id,q])=>[id,q[4]])))
if(traceManifest.sourceHash!==sourceHash||traceManifest.wasmHash!==sha256(fs.readFileSync('public/trace-engine.wasm')))throw Error('The published C++ solutions and browser runner must match. Run npm run build:traces after editing the solution code.')
fs.mkdirSync('dist',{recursive:true})
const files=fs.readdirSync('public').filter(f=>/\.(js|json|txt|css|html|woff2|wasm|svg|png)$/.test(f)&&f!=='sw.js')
for(const f of files)fs.copyFileSync('public/'+f,'dist/'+f)
const data=JSON.parse(fs.readFileSync('public/data.json','utf8'))
const patterns=Object.fromEntries(Object.entries(catalog).map(([id,lesson])=>[id,lesson[9]]))
fs.writeFileSync('dist/data.json',JSON.stringify({...data,patterns}))
fs.writeFileSync('dist/catalog.json',JSON.stringify(catalog))
const offlineFiles=[...files,'catalog.json'].filter(f=>f!=='index.html'),assets=['/','/index.html',...offlineFiles.map(f=>'/'+f)]
const hash=createHash('sha256')
for(const file of [...files,'catalog.json'])hash.update(file).update(fs.readFileSync('dist/'+file))
const worker=fs.readFileSync('public/sw.js','utf8').replace('__VERSION__',hash.digest('hex').slice(0,16)).replace('__ASSETS__',JSON.stringify(assets))
fs.writeFileSync('dist/sw.js',worker)
console.log(Object.keys(catalog).length,'lessons')

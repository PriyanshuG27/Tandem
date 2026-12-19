import {serve,adapter} from './backend.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const env={DATABASE_URL:'mock',TANDEM_KEY_1:randomUUID(),TANDEM_KEY_2:randomUUID()}
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('api/study.js','utf8').match(/CREATE TABLE[^;]+;/)[0])
const binding=adapter({query:(s,a)=>({rows:db.prepare(s.replace(/\$\d+/g,'?')).all(...a)})})
async function request(cookie='',body,status=200,origin='https://unit.test'){
 let result={statusCode:200,setHeader(k,v){if(k==='Set-Cookie')this.cookie=v.split(';')[0]},status(v){this.statusCode=v;return this},json(v){this.body=v}}
 await serve({method:body?'POST':'GET',headers:{cookie,host:'unit.test',origin,'x-tandem':'1'},body},result,()=>binding,env)
 assert.equal(result.statusCode,status)
 return result
}
await request('',null,401)
await request('',{op:'login',key:'invalid'},401)
const login=async key=>(await request('',{op:'login',key})).cookie
const a=await login(env.TANDEM_KEY_1),b=await login(env.TANDEM_KEY_2)
await request(a+'x',null,401)
await request(a,{op:'invite'},403,'https://other.test')
const code=(await request(a,{op:'invite'})).body.invite
await request(a,{op:'save',name:'A',version:0,state:{notes:{560:'secret'},records:{560:[{result:'Solo',seconds:60,time:123}]}}})
assert.equal((await request(await login(env.TANDEM_KEY_1))).body.name,'A')
const peer=(await request(b,{op:'join',code})).body.partner
assert.equal(peer.notes,undefined)
assert.equal(peer.records[560][0].seconds,60)
await request(b,{op:'leave'})
await request(b,{op:'join',code},409)
assert.equal((await request(a,{op:'logout'})).cookie,'__Host-tandem=')
console.log('Local adapter, session, privacy, cross-device sign-in and invite tests passed')

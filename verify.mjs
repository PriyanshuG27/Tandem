import {serve,adapter} from './backend.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
const env={DATABASE_URL:'mock',TANDEM_KEY_1:randomUUID()}
const db=new DatabaseSync(':memory:')
const schema=readFileSync('api/study.js','utf8').split('pool.query(`')[1].split('`)')[0].replace('ADD COLUMN IF NOT EXISTS','ADD COLUMN')
db.exec(schema)
const binding=adapter({query:(s,a)=>({rows:db.prepare(s.replace(/\$\d+/g,'?')).all(...a)})})
const digest=s=>createHash('sha256').update(s).digest('hex')
async function request(cookie='',body,status=200,origin='https://unit.test',profile){
 let result={statusCode:200,setHeader(k,v){if(k==='Set-Cookie'){this.cookie=v.split(';')[0];this.cookieFlags=v}},status(v){this.statusCode=v;return this},json(v){this.body=v}}
 const uid=profile??(cookie?db.prepare('SELECT uid FROM tandem_sessions WHERE token_hash=?').get(digest(cookie.split('=')[1]))?.uid:undefined)
 await serve({method:body?'POST':'GET',headers:{cookie,host:'unit.test',origin,'x-tandem':'1','x-tandem-profile':uid,'x-vercel-forwarded-for':'127.0.0.1'},body},result,()=>binding,env)
 assert.equal(result.statusCode,status,JSON.stringify(result.body))
 return result
}
await request('',null,401)
await request('',{op:'recover',code:'invalid'},401)
const created=await request('',{op:'create',name:'A'})
const a=created.cookie
assert.match(created.cookieFlags,/Secure; HttpOnly; SameSite=Strict/)
assert.equal(created.body.recovery.length,64)
assert.equal(created.body.invite.length,32)
assert.equal(db.prepare('SELECT recovery_hash FROM tandem_learners WHERE name=?').get('A').recovery_hash,digest(created.body.recovery))
assert.equal(db.prepare('SELECT token_hash FROM tandem_sessions').get().token_hash,digest(a.split('=')[1]))
assert.equal((await request(a)).body.invite,null)
assert.equal(db.prepare('SELECT invite FROM tandem_learners WHERE name=?').get('A').invite,digest(created.body.invite))
await request(a+'x',null,401)
await request(a,{op:'invite'},403,'https://other.test')
await request(a,{op:'save',name:'A',version:0,state:{notes:{560:'secret'},records:{560:[{result:'Solo',seconds:60,time:123,approach:'answer',cpp:'code'}]}}})
const b=(await request('',{op:'joinSpace',name:'B',code:created.body.invite})).cookie
await request('',{op:'joinSpace',name:'C',code:created.body.invite},409)
const peer=(await request(b)).body.partner
assert.equal(peer.notes,undefined)
assert.equal(peer.records[560][0].approach,undefined)
assert.equal(peer.records[560][0].seconds,60)
const another=await request('',{op:'create',name:'Other'})
assert.equal((await request(another.cookie)).body.partner,null)
await request(another.cookie,{op:'save',name:'A',version:0,state:{}},403,'https://unit.test',(await request(a)).body.profileId)
const a2=(await request('',{op:'recover',code:created.body.recovery})).cookie
assert.equal((await request(a2)).body.state.notes[560],'secret')
const rotated=await request(a,{op:'rotateRecovery'})
await request(a2,null,401)
await request('',{op:'recover',code:created.body.recovery},401)
const a3=(await request('',{op:'recover',code:rotated.body.recovery})).cookie
assert.equal((await request(a3)).body.name,'A')
await request(b,{op:'leave'})
assert.equal((await request(a)).body.partner,null)
await request('',{op:'joinSpace',code:created.body.invite,name:'C'},409)
assert.equal((await request(a,{op:'logout'})).cookie,'__Host-tandem=')
await request(a,null,401)
db.prepare('INSERT INTO tandem_learners(uid,name,room,seat,state,seen) VALUES(?,?,?,1,?,?)').run('student-1','Legacy','legacy-room','{}',Date.now())
const migrated=await request('',{op:'recover',code:env.TANDEM_KEY_1})
assert.equal((await request(migrated.cookie)).body.name,'Legacy')
await request('',{op:'recover',code:env.TANDEM_KEY_1},401)
console.log('Space isolation, hashed credentials, one-use invitations, privacy, recovery rotation, legacy conversion and revoked sessions passed')

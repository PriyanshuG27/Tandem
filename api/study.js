import pg from 'pg'
import {serve,adapter,anonymousGet,directRequest} from '../backend.mjs'
let pool,ready
function database(){
 if(!pool){
 let region='unknown'
 try{region=new URL(process.env.DATABASE_URL).hostname.match(/(?:us|eu|ap|sa|ca|me|af|il)-(?:east|west|north|south|central|northeast|southeast|northwest|southwest)-[0-9]/)?.[0]||region}catch{}
 console.info('Tandem database region: '+region)
 pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:2,connectionTimeoutMillis:10000,idleTimeoutMillis:60000,keepAlive:true,allowExitOnIdle:true})
 }
 return pool
}
async function initialise(){
 ready??=database().query(`
CREATE TABLE IF NOT EXISTS tandem_learners (
  uid TEXT PRIMARY KEY, name TEXT NOT NULL, room TEXT NOT NULL, seat INTEGER NOT NULL,
  invite TEXT UNIQUE, state TEXT NOT NULL, version INTEGER DEFAULT 0 NOT NULL, seen BIGINT NOT NULL,
  UNIQUE (room, seat)
);
ALTER TABLE tandem_learners ADD COLUMN IF NOT EXISTS recovery_hash TEXT;
ALTER TABLE tandem_learners ADD COLUMN IF NOT EXISTS vault TEXT;
ALTER TABLE tandem_learners ADD COLUMN IF NOT EXISTS pair_tag TEXT;
ALTER TABLE tandem_learners ADD COLUMN IF NOT EXISTS shared TEXT;
ALTER TABLE tandem_learners ADD COLUMN IF NOT EXISTS pair_public TEXT;
ALTER TABLE tandem_learners ADD COLUMN IF NOT EXISTS invite_expires BIGINT;
CREATE UNIQUE INDEX IF NOT EXISTS tandem_recovery_unique ON tandem_learners(recovery_hash);
CREATE TABLE IF NOT EXISTS tandem_sessions (
  token_hash TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES tandem_learners(uid) ON DELETE CASCADE,
  expires BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS tandem_session_uid ON tandem_sessions(uid);
CREATE INDEX IF NOT EXISTS tandem_session_expiry ON tandem_sessions(expires);
CREATE TABLE IF NOT EXISTS tandem_auth_limits (
  client TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS tandem_auth_limit_expiry ON tandem_auth_limits(expires);
 `).catch(e=>{ready=null;throw e})
 await ready
}
export default async function handler(req,res){
 if(!process.env.DATABASE_URL||anonymousGet(req))return serve(req,res,()=>null)
 try{
 // A normal read and a conditional save are atomic without an explicit transaction.
 // Initialise tables only when the database reports a missing table or column.
 const direct=directRequest(req)
 for(let attempt=0;attempt<3;attempt++){
 let client=direct?null:await database().connect()
 try{
 if(client)await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
 const response={headers:{},code:200,setHeader(k,v){this.headers[k]=v},status(v){this.code=v;return this},json(v){this.body=v}}
 await serve(req,response,()=>adapter(client||database()))
 if(client)await client.query('COMMIT')
 for(const [key,value] of Object.entries(response.headers))res.setHeader(key,value)
 return res.status(response.code).json(response.body)
 }catch(e){
 if(client)await client.query('ROLLBACK').catch(()=>{})
 if(attempt<2&&['42P01','42703'].includes(e.code)){client?.release();client=null;await initialise();continue}
 if(!['40001','40P01'].includes(e.code)||attempt===2)throw e
 }finally{client?.release()}
 }
 }catch(e){
 console.error('Tandem request failed',e.code||e.name)
 res.setHeader('Cache-Control','private, no-store')
 return res.status(503).json({error:'Check the database connection and retry.'})
 }
}

import pg from 'pg'
import {serve,adapter} from '../backend.mjs'
let pool,ready
async function connect(){
 pool??=new pg.Pool({connectionString:process.env.DATABASE_URL,max:2,connectionTimeoutMillis:10000})
 ready??=pool.query(`
CREATE TABLE IF NOT EXISTS tandem_learners (
  uid TEXT PRIMARY KEY, name TEXT NOT NULL, room TEXT NOT NULL, seat INTEGER NOT NULL,
  invite TEXT UNIQUE, state TEXT NOT NULL, version INTEGER DEFAULT 0 NOT NULL, seen BIGINT NOT NULL,
  UNIQUE (room, seat)
);
 `).catch(e=>{ready=null;throw e})
 await ready
 return adapter(pool)
}
export default async function handler(req,res){
 try{return await serve(req,res,connect)}
 catch(e){console.error('Tandem request failed',e.code||e.name);return res.status(503).json({error:'Check the database connection and retry.'})}
}

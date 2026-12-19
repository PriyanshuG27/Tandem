import assert from 'node:assert/strict'
import {examples,trace} from './public/trace.js'
for(let i of Object.keys(examples))assert.ok(trace(+i,...examples[i]).steps.length)
for(let [id,arr,k,res] of [[560,'1,-1,1',1,3],[560,'0,0,0',0,6],[525,'0,1,0,1',0,4],[974,'4,5,0,-2,-3,1',5,7],[128,'100,4,200,1,3,2',0,4],[49,'eat,tea,bat',0,2],[205,'ab,aa',0,false],[290,'abba,dog cat cat dog',0,true]])assert.ok(trace(id,arr,k).steps.at(-1).stats.endsWith('= '+res))
console.log('Interactive walkthroughs passed.')

const results={1:'[0, 1]',3:'2',11:'49',20:'true',34:'[1, 3]',35:'1',42:'7',49:'3',53:'6',55:'true',121:'5',128:'4',136:'4',167:'[2, 3]',198:'12',205:'true',206:'4',209:'2',215:'5',238:'[24, 12, 8, 6]',239:'[3, 3, 5, 5, 6, 7]',290:'true',300:'4',322:'3',410:'18',518:'5',525:'6',560:'3',704:'4',713:'8',739:'[1, 1, 4, 2, 1, 1, 0, 0]',875:'4',904:'3',974:'7',1004:'4',1011:'9'}
for(let [key,[input,parameter]] of Object.entries(examples)){
 const v=trace(+key,input,parameter).steps.at(-1)
 if(key==='75')assert.deepEqual(v.a,[0,0,1,1,2,2])
 else if(key==='283')assert.deepEqual(v.a,[1,3,12,0,0])
 else assert.ok(v.stats.endsWith(results[key]),key+' '+v.stats)
}
assert.equal(Object.keys(examples).length,38)

console.log('38 editable examples passed.')

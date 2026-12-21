import assert from 'node:assert/strict'
import {alignCodeLines,highlightCppLines,codeComparisonView} from './public/code-comparison.js'
import {compareComplexity,compareAttemptComplexity,recordedComplexity,solutionComplexity,observedCodeSignals,approachComparisonView} from './public/approach-comparison.js'
import {analyzeCppComplexity} from './public/cpp-complexity.js'
import {examples,trace} from './public/trace.js'
import {extraExamples} from './public/extra-traces.js'
import {curriculum} from './curriculum.mjs'
import {lessonGuide} from './public/lesson-coach.js'
import {followupAnswers} from './public/followups.js'
import {teachingProfiles} from './public/lesson-profiles.js'
import {hintsView,explanationView,solutionView,recallView} from './public/coach-ui.js'
for(let i of Object.keys(examples))assert.ok(trace(+i,...examples[i]).steps.length)
for(let [id,arr,k,res] of [[560,'1,-1,1',1,3],[560,'0,0,0',0,6],[525,'0,1,0,1',0,4],[974,'4,5,0,-2,-3,1',5,7],[128,'100,4,200,1,3,2',0,4],[49,'eat,tea,bat',0,2],[205,'ab,aa',0,false],[290,'abba,dog cat cat dog',0,true]])assert.ok(trace(id,arr,k).steps.at(-1).stats.endsWith('= '+res))
console.log('Interactive walkthroughs passed.')

const results={1:'[0, 1]',3:'2',11:'49',20:'true',34:'[1, 3]',35:'1',42:'7',49:'3',53:'6',55:'true',121:'5',128:'4',136:'4',167:'[2, 3]',198:'12',205:'true',206:'4',209:'2',215:'5',238:'[24, 12, 8, 6]',239:'[3, 3, 5, 5, 6, 7]',290:'true',300:'4',322:'3',410:'18',518:'5',525:'6',560:'3',704:'4',713:'8',739:'[1, 1, 4, 2, 1, 1, 0, 0]',875:'4',904:'3',974:'7',1004:'4',1011:'9'}
for(let [key,[input,parameter]] of Object.entries(examples)){
 if(extraExamples[key])continue
 const v=trace(+key,input,parameter).steps.at(-1)
 if(key==='75')assert.deepEqual(v.a,[0,0,1,1,2,2])
 else if(key==='283')assert.deepEqual(v.a,[1,3,12,0,0])
 else assert.ok(v.stats.endsWith(results[key]),key+' '+v.stats)
}
const newResults={15:[[-1,-1,2],[-1,0,1]],26:3,27:2,33:4,41:2,62:10,63:2,64:7,70:8,72:3,80:7,91:3,120:11,153:1,169:2,189:[5,6,7,1,2,3,4],200:2,213:3,217:true,219:true,221:4,242:true,279:3,349:[2],350:[9,4],377:7,416:true,494:5,509:13,516:4,540:2,695:3,724:3,733:[[2,2,2],[2,2,0],[2,0,1]],746:15,994:4,1137:13,1143:3,1277:9}
for(const [id,[raw,k]] of Object.entries(extraExamples)){
 const t=trace(+id,raw,k);assert.deepEqual(t.result,newResults[id],'LC '+id)
 assert.ok(t.steps.every(step=>step.text&&step.label&&step.a.length&&step.stats))
}
for(const [id,raw,k,expected] of [[15,'[0,0,0,0]',0,[[0,0,0]]],[26,'[]',0,0],[27,'[2,2]',2,0],[33,'[1,3]',1,0],[33,'[4,5,1,2]',0,-1],[41,'[1,2,0]',0,3],[62,'[1,1]',0,1],[63,'[[1]]',0,0],[70,'1',0,1],[72,'[\"\",\"ab\"]',0,2],[91,'\"06\"',0,0],[91,'\"101\"',0,1],[153,'[1]',0,1],[189,'[1,2,3]',0,[1,2,3]],[200,'[[0]]',0,0],[213,'[1,2,3,1]',0,4],[219,'[1,1]',0,false],[221,'[[0]]',0,0],[377,'[2]',3,0],[416,'[1,2,5]',0,false],[494,'[0,0,1]',1,4],[516,'\"cbbd\"',0,2],[540,'[1,1,2]',0,2],[695,'[[1,1]]',0,2],[724,'[2,1,-1]',0,0],[733,'[[1,1]]',1,[[1,1]]],[994,'[[2,0,1]]',0,-1],[994,'[[0,2]]',0,0],[1143,'[\"abc\",\"def\"]',0,0],[1277,'[[1,1],[1,1]]',0,5]])assert.deepEqual(trace(id,raw,k).result,expected,'LC '+id)
assert.throws(()=>trace(63,'[[1,0],[1]]',0));assert.throws(()=>trace(33,'[2,1,3,0]',0));assert.throws(()=>trace(377,'[0,2]',4));assert.throws(()=>trace(15,'bad JSON',0))
assert.equal(Object.keys(examples).length,77)
console.log('77 editable examples passed, including alternate inputs and validation.')

const catalog=curriculum(true),ids=Object.keys(catalog).map(Number).sort((a,b)=>a-b)
assert.equal(ids.length,515)
assert.deepEqual(Object.keys(followupAnswers).map(Number).sort((a,b)=>a-b),ids)
assert.deepEqual(teachingProfiles.flatMap(p=>p.ids).sort((a,b)=>a-b),ids)
const safe=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\"','&quot;')
for(const id of ids){
 const q=catalog[id],g=lessonGuide(id,q),lines=q[4].split(/\r?\n/)
 assert.equal(g.hints.length,4,'LC '+id);assert.ok(g.hints.every(h=>h.text.length>=15))
 assert.ok(g.answer.length>=25);assert.ok(g.why.length>=20);assert.ok(g.pseudo.length>=1)
 assert.equal(g.choices.length,3);assert.equal(new Set(g.choices.map(x=>x.label)).size,3)
 assert.equal(g.choices.filter(x=>x.key==='correct')[0].label,q[9])
 assert.ok(g.annotations.length>=1);for(const a of g.annotations)assert.equal(a.code,lines[a.line-1].trim())
 assert.equal(g.profile.columns.length,3);assert.equal(g.profile.questions.length,3)
 const props={question:q,guide:g,esc:safe,btn:(a,t)=>`<button data-a=\"${a}\">${t}</button>`,ic:()=>'',hilite:safe,related:''}
 const first=hintsView({...props,depth:0});assert.ok(first.includes('coachHint:1'));assert.ok(!first.includes(safe(g.hints[2].text)))
 assert.ok(hintsView({...props,depth:4}).includes(safe(g.hints[3].text)))
 assert.ok(explanationView(props).includes('Why it works'));assert.ok(solutionView(props).includes('data-code-line='))
 assert.ok(!recallView(props).includes(safe(g.answer)));assert.ok(recallView({...props,followupOpen:true}).includes(safe(g.answer)))
}
console.log('All 515 lesson coaches, follow-up answers, progressive hints, explanations, code annotations and recall views passed.')

const ownCode='int solve() {\n  int unused = 0;\n  return 1;\n}'
const partnerCode='int solve() {\n  return 2;\n  // another line\n}'
const aligned=alignCodeLines(ownCode,partnerCode)
assert.deepEqual(aligned.map(row=>row.kind),['same','removed','changed','added','same'])
assert.deepEqual(aligned[2],{left:2,right:1,kind:'changed'})
assert.ok(alignCodeLines('int x;\r\nreturn x;','int x;\nreturn x;').every(row=>row.kind==='same'))
assert.deepEqual(alignCodeLines('return 1;','int x = 0;\nreturn 2;').map(row=>row.kind),['added','changed'])
const highlighted=highlightCppLines('vector<int> v; /* first\nsecond */ int n = 42;\nconst auto s = R"(// <script>)";')
assert.match(highlighted[0],/toktype">vector<\/span>/)
assert.match(highlighted[0],/tokkw">int<\/span>/)
assert.match(highlighted[1],/tokcomment">second \*\/<\/span>/)
assert.match(highlighted[1],/tokval">42<\/span>/)
assert.match(highlighted[2],/tokval">R&quot;\(\/\/ &lt;script&gt;\)&quot;<\/span>/)
const diff=codeComparisonView(ownCode,partnerCode,'<img src=x>')
assert.match(diff,/1 changed/);assert.match(diff,/1 only yours/);assert.match(diff,/1 only partner/)
assert.match(diff,/diff-word[^>]*><span class="tokval">1<\/span><\/mark>/)
assert.ok(diff.includes('&lt;img src=x&gt;'));assert.ok(!diff.includes('<img'))
assert.match(codeComparisonView('a','a','Partner'),/Identical code/)
const largeLeft=Array.from({length:1600},(_,i)=>'left '+i),largeRight=Array.from({length:1600},(_,i)=>'right '+i)
const largeDiff=alignCodeLines(largeLeft.join('\n'),largeRight.join('\n'))
assert.deepEqual(largeDiff.filter(row=>row.left!==null).map(row=>largeLeft[row.left]),largeLeft)
assert.deepEqual(largeDiff.filter(row=>row.right!==null).map(row=>largeRight[row.right]),largeRight)
console.log('Partner code syntax highlighting, line alignment, differences, escaping, identical submissions and large input bounds passed.')

assert.equal(compareComplexity('O(n)','O(n²)','time').kind,'own')
assert.match(compareComplexity('O(n)','O(n²)','time').explanation,/quadruples/)
assert.equal(compareComplexity('O(n log n)','O(n)','time').kind,'partner')
assert.equal(compareComplexity('O(log(n))','O(log n)','time').kind,'same')
assert.equal(compareComplexity('O(n^0)','O(1)','space').kind,'same')
assert.equal(compareComplexity('O(log^0 n)','O(1)','space').kind,'same')
assert.equal(compareComplexity('O(n)','O(m)','time').kind,'unranked')
assert.equal(compareComplexity('O(V+E)','O(E + V)','time').kind,'same')
assert.equal(compareComplexity('O(n*m)','O(m*n)','space').kind,'same')
assert.equal(compareComplexity('O(n*n + n)','O(n²)','time').kind,'same')
assert.equal(compareComplexity('O(n + m)','O(n)','time').kind,'unranked')
assert.equal(compareComplexity('O(n*log n + n)','O(n log n)','time').kind,'same')
assert.equal(compareComplexity('O(2^n)','O(n!)','time').kind,'own')
assert.equal(compareAttemptComplexity({timeComplexity:'O(n)',timeBasis:'average'},{timeComplexity:'O(n^2)',timeBasis:'worst'},'time').kind,'unranked')
assert.equal(compareComplexity('O(n)','', 'space').kind,'missing')
assert.deepEqual(recordedComplexity({approach:'Time: O(n log(n)), Auxiliary space: O(n)'},'time'),{value:'O(n log(n))',source:'From approach notes'})
assert.deepEqual(recordedComplexity({approach:'I used a map with space O(k)'},'space'),{value:'O(k)',source:'From approach notes'})
assert.deepEqual(recordedComplexity({timeComplexity:'n log n',approach:'Time: O(n)'},'time'),{value:'O(n log n)',source:'Recorded'})
assert.equal(recordedComplexity({timeComplexity:'not sure'},'time').value,'')
assert.equal(recordedComplexity({approach:'Time and space vary depending on inputs'},'time').value,'')
const bruteAttempt={strategy:'brute-force',timeComplexity:'O(n²)',spaceComplexity:'O(1)',cpp:'for(int i=0;i<n;i++){for(int j=0;j<n;j++){} } // unordered_map<int,int>'}
const hashAttempt={strategy:'hashing',timeComplexity:'O(n)',spaceComplexity:'O(n)',cpp:'unordered_map<int,int> counts; for(int i=0;i<n;i++){}'}
assert.deepEqual(observedCodeSignals(bruteAttempt.cpp).map(signal=>signal.id),['loops-2'])
assert.deepEqual(observedCodeSignals(hashAttempt.cpp).map(signal=>signal.id),['hash','loops-1'])
assert.deepEqual(observedCodeSignals('/* unordered_map<int,int> */ auto text = R"(sort(v.begin(),v.end());)";').map(signal=>signal.id),[])
const approachView=approachComparisonView(bruteAttempt,hashAttempt,'<img src=x>')
assert.match(approachView,/speed–memory trade-off/)
assert.match(approachView,/Hash containers/)
assert.match(approachView,/Brute force/)
assert.match(approachView,/complexity-better/)
assert.ok(!approachView.includes('<img'));assert.ok(approachView.includes('&lt;img src=x&gt;'))
assert.ok(!approachComparisonView(bruteAttempt,null,'Partner').includes('Hash containers'))
console.log('Complexity comparison, recorded notes, safe growth ranking, strategy trade-offs and code observations passed.')

const automaticCases=[
 ['int sum(vector<int>& a){int s=0;for(int x:a)s+=x;return s;}','O(n)','O(1)'],
 ['int pairs(vector<int>& a){int s=0;for(int i=0;i<a.size();i++)for(int j=i+1;j<a.size();j++)s+=a[i]==a[j];return s;}','O(n^2)','O(1)'],
 ['int count(vector<int>& a,vector<int>& b){int s=0;for(int x:a)s+=x;for(int x:b)s+=x;return s;}','O(n + m)','O(1)'],
 ['int subarraySum(vector<int>& a,int k){unordered_map<int,int> cnt{{0,1}};int s=0,r=0;for(int x:a){s+=x;r+=cnt[s-k];cnt[s]++;}return r;}','O(n)','O(n)','average'],
 ['int search(vector<int>& a,int target){int l=0,r=a.size()-1;while(l<=r){int mid=l+(r-l)/2;if(a[mid]==target)return mid;if(a[mid]<target)l=mid+1;else r=mid-1;}return -1;}','O(log n)','O(1)'],
 ['int f(int n){int total=0;for(int i=1;i<n;i*=2)total++;return total;}','O(log n)','O(1)'],
 ['int f(int n){int s=0;while(n--){s++;}return s;}','O(n)','O(1)'],
 ['void f(vector<int>& a){sort(a.begin(),a.end());}','O(n log n)','O(log n)'],
 ['int dp(int m,int n){vector<vector<int>> a(m,vector<int>(n));for(int i=0;i<m;i++)for(int j=0;j<n;j++)a[i][j]=i+j;return a[m-1][n-1];}','O(m*n)','O(m*n)'],
 ['int f(vector<int>& a){int cnt[26]={};for(int x:a)cnt[x%26]++;return cnt[0];}','O(n)','O(1)'],
 ['vector<int> f(vector<int>& a){vector<int> out;for(int x:a)out.push_back(x+1);return out;}','O(n)','O(1)'],
 ['int f(vector<int>& a,int k){priority_queue<int> q;for(int x:a){q.push(x);if(q.size()>k)q.pop();}return q.top();}','O(n log k)','O(k)'],
 ['int f(vector<int>& a,int k){int l=0,s=0,best=0;for(int r=0;r<a.size();r++){s+=a[r];while(s>k){s-=a[l++];}best=max(best,r-l+1);}return best;}','O(n)','O(1)'],
 ['int fib(int n){if(n<2)return n;return fib(n-1)+fib(n-2);}','O(2^n)','O(n)'],
 ['int find(TreeNode* root){if(!root)return 0;return 1+find(root->left)+find(root->right);}','O(n)','O(h)'],
 ['int f(vector<int>& a){/* while(foo()){} sort(a.begin(),a.end()); */ int s=0;for(auto x:a)s+=x;return s;}','O(n)','O(1)'],
]
for(const [code,time,space,basis] of automaticCases){const result=analyzeCppComplexity(code);assert.equal(result.time.value,time,code);assert.equal(result.space.value,space,code);if(basis)assert.equal(result.time.basis,basis);assert.ok(result.time.reasons.length&&result.space.reasons.length)}
const unknownCall=analyzeCppComplexity('int f(vector<int>& a){return unknownHelper(a);}')
assert.equal(unknownCall.time.value,'');assert.equal(unknownCall.space.value,'');assert.ok(unknownCall.time.uncertainties.length)
assert.equal(analyzeCppComplexity('int f(int n){for(int i=0;i<n;i=i){}return 0;}').time.value,'')
assert.equal(analyzeCppComplexity('int f(int n){while(n>0){n*=n;}return n;}').time.value,'')
assert.equal(analyzeCppComplexity('int f(int n){').time.value,'')
const referenceCase=analyzeCppComplexity('int solve(int n) { return n; }',{code:'int solve(int n){return n;}',complexity:'O(1) time, O(1) extra'})
assert.equal(referenceCase.time.reference,true);assert.equal(referenceCase.space.reference,true)
const automaticBrute={cpp:automaticCases[1][0]},automaticHash={cpp:automaticCases[3][0]}
assert.equal(solutionComplexity(automaticBrute,'time').value,'O(n^2)')
assert.equal(solutionComplexity(automaticHash,'space').value,'O(n)')
assert.equal(solutionComplexity({...automaticHash,timeComplexity:'O(n log n)'},'time').source,'Recorded')
assert.match(approachComparisonView(automaticBrute,automaticHash,'Partner'),/Automatic estimate/)
assert.match(approachComparisonView(automaticBrute,automaticHash,'Partner'),/speed–memory trade-off/)
let referenceCoverage=0
for(const q of Object.values(catalog)){const analysis=analyzeCppComplexity(q[4],{code:q[4],complexity:q[5]});assert.ok(analysis.time.reasons.length||analysis.time.uncertainties.length);assert.ok(analysis.space.reasons.length||analysis.space.uncertainties.length);if(analysis.time.value&&analysis.space.value)referenceCoverage++}
assert.ok(referenceCoverage>=480)
console.log('Automatic C++ analysis, common loops, sorting, hash maps, heap, DP, recursion, unknown bounds and reference matching passed.')

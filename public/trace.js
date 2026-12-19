import {extraExamples,extraTrace} from './extra-traces.js'
const examples={
560:['1, 2, -1, 3, 1',3,'Pehle total S nikalo. Agar S − k pehle do baar aaya tha toh do alag starting points milte hain. Pehle count karo, phir S ko store karo.','Why is a shrinking window unsafe with negative numbers? Try [4, −1] and k = 3.'],
525:['0, 1, 1, 0, 1, 0',0,'Zero ko −1 samjho. Same balance dobara aaya toh beech mein zeros aur ones equal hain. Longest chahiye, isliye pehla index kabhi overwrite mat karo.','How would you count all balanced ranges instead of finding only the longest?'],
974:['4, 5, 0, -2, -3, 1',5,'Agar dono prefix sums ka remainder same hai, unka difference k se divisible hai. Negative remainder aaye toh k add kar do.','Why does the empty prefix also have a remainder? Try [5] with k = 5.'],
128:['100, 4, 200, 1, 3, 2',0,'Har number se run start karoge toh same kaam baar baar hoga. Sirf tab start karo jab x − 1 set mein nahi hai.','Why should you iterate the set rather than the input when duplicates are frequent?'],
49:['eat, tea, tan, ate, nat, bat',0,'Letters ka order change ho sakta hai, par har letter ka count same rehna chahiye. Counts ko ek key banao aur same key waale words group karo.','How would the signature change for an alphabet larger than 26 letters?'],
205:['egg, add',0,'Sirf e ko a map karna kaafi nahi. Koi aur letter bhi a claim na kare, isliye dono ki previous position compare karo.','Try ab and aa. Which direction of the mapping fails?'],
290:['abba, dog cat cat dog',0,'Pattern aur words ko saath padho. Same letter ke liye same word aur alag letters ke liye alag words chahiye. Extra word bhi check karo.','What happens when the sentence contains one extra word?']}
export {examples}
export function trace(id,raw,k){
if(extraExamples[id])return extraTrace(id,raw,k)
if(labs[id])return labTrace(id,raw,k)
let a=raw.split(',').map(x=>x.trim()),steps=[],title='Array',s=0,ans=0,seen=new Map([[0,1]]),start=new Map([[0,-1]])
if(!raw||a.length>10||a.some(x=>!x))throw Error('Use 1 to 10 nonempty values.')
if([560,525,974,128].includes(id)){
a=a.map(Number)
if(a.some(x=>!Number.isInteger(x)||Math.abs(x)>9999)||(id===525&&a.some(x=>x!==0&&x!==1)))throw Error(id===525?'Use only 0 and 1.':'Use integers from −9999 to 9999.')
if(!Number.isInteger(k)||Math.abs(k)>9999||id===974&&k<1)throw Error('Check k. The divisor must be positive.')
}
const push=(label,text,l,r,stats)=>steps.push({label,text,l,r,stats})
if([560,974,525].includes(id)){
push('Start at zero','Before the first value, the running total is zero. Record this empty prefix so a range can begin at index 0.',-1,-1,'Prefix = 0')
a.forEach((x,i)=>{
s+=id===525?(x?1:-1):x
let key=id===974?((s%k)+k)%k:s,need=id===560?s-k:key,n=seen.get(need)||0,first=start.get(need),length=i-first
let label=n?(ans===0?'First match':'Another match'):'Update the prefix'
if(id===525){
ans=Math.max(ans,n?length:0)
push(label,'Treat 0 as −1 and 1 as +1. Balance is '+s+'. '+(n?'It first occurred at index '+first+', so this balanced range has length '+length+'.':'Save its first position at index '+i+'.'),n?first+1:i,i,'Balance = '+s+'     Best = '+ans)
}else{
ans+=n
push(label,(id===560?'Prefix '+s+' minus target '+k+' gives '+need+'. ':'Prefix '+s+' has remainder '+key+'. ')+(n?'We saw '+need+' on '+n+' earlier prefix'+(n>1?'es':'')+'. Add '+n+' to the count. The highlight shows the longest new match.':'No earlier prefix has this key. Record it for later.'),n?first+1:i,i,'Prefix = '+s+'     Count = '+ans)}
if(!start.has(key))start.set(key,i)
seen.set(key,(seen.get(key)||0)+1)
})
}else if(id===128){
title='Unique values';a=[...new Set(a)];let set=new Set(a)
a.forEach((x,i)=>{let end=x;if(!set.has(x-1))while(set.has(end+1))end++;let skip=set.has(x-1);if(!skip)ans=Math.max(ans,end-x+1)
push(skip?'Skip '+x:'Start at '+x,skip?'The value '+(x-1)+' already exists. This is inside a run.':'No predecessor. Count upwards from '+x+' through '+end+' for length '+(end-x+1)+'.',i,i,'Best = '+ans)})
}else if(id===49){
if(a.some(x=>!/^([a-z]){1,7}$/.test(x)))throw Error('Use lowercase words up to seven letters.')
title='Words';let m={}
a.forEach((x,i)=>{let key=[...x].sort().join('');(m[key]??=[]).push(x);push('Group '+x,'Letter signature “'+key+'” (shown in sorted order). This group now contains '+m[key].join(', ')+'.',i,i,'Groups = '+Object.keys(m).length)})
}else{
if(a.length!==2)throw Error('Use two comma-separated inputs.')
let [left,right]=a,b=id===205?[...right]:right.split(/\s+/)
if(!/^[a-z]{1,9}$/.test(left)||left.length!==b.length||b.some(x=>!/^([a-z]){1,7}$/.test(x)))throw Error('Use equal lengths and short lowercase inputs, up to 9 pairs.')
let A=new Map(),B=new Map(),ok=true;title='Pairs';a=[...left].map((x,i)=>x+'·'+b[i])
for(let i=0;i<a.length;i++){let x=left[i],y=b[i],v=A.get(x)||0,w=B.get(y)||0;ok=v===w
push(ok?'Match '+x:'Mismatch',x+' was last at position '+v+' and '+y+' at '+w+' (0 means unseen). '+(ok?'Both histories agree.':'These histories disagree. A one-to-one mapping is impossible.'),i,i,ok?(i===a.length-1?'Result = true':'Consistent so far'):'Result = false')
if(!ok)break;A.set(x,i+1);B.set(y,i+1)}
}
return {a,title,steps}
}

// Interactive traces share one set of playback controls. Values are snapshotted per step.
const labs={
 11:['1,8,6,2,5,4,8,3,7',0,'Heights'], 42:['3,0,2,0,4',0,'Heights'],
 75:['2,0,2,1,1,0',0,'Colours'],283:['0,1,0,3,12',0,'Array'],
 3:['abba',0,'Text'],209:['2,3,1,2,4,3',7,'Target'],1004:['1,0,0,1,1,0,1',1,'Flips'],
 904:['1,2,1,3,3',0,'Fruit'],713:['10,5,2,6',100,'Product limit'],
 704:['-3,0,2,4,7,9',7,'Target'],35:['1,3,5,6',2,'Target'],34:['1,2,2,2,4,7',2,'Target'],
 875:['3,6,7,11',8,'Hours'],1011:['1,2,3,4,5,6',3,'Days'],410:['7,2,5,10,8',2,'Groups'],
 739:['73,74,75,71,69,72,76,73',0,'Temperatures'],239:['1,3,-1,-3,5,3,6,7',3,'Window size'],
 53:['-2,1,-3,4,-1,2,1,-5,4',0,'Array'],121:['7,1,5,3,6,4',0,'Prices'],198:['2,7,9,3,1',0,'Houses'],
 300:['10,9,2,5,3,7,101,18',0,'Array'],322:['1,2,5',9,'Amount'],518:['1,2,5',6,'Amount'],
 1:['2,7,11,15',9,'Target'],167:['2,7,11,15',18,'Target'],55:['2,3,1,1,4',0,'Jumps'],
 136:['4,1,2,1,2',0,'Array'],238:['1,2,3,4',0,'Array'],20:['([]){}',0,'Brackets'],
 206:['1,2,3,4',0,'List'],215:['3,2,1,5,6,4',2,'Rank']
}
for(let [i,[raw,k]] of Object.entries(labs))examples[i]=[raw,k,null,null,labs[i][2]]
Object.assign(examples,extraExamples)
function labTrace(id,raw,k){
 let title=labs[id][2],steps=[],a=raw.split(',').map(x=>x.trim()),n=a.length
 const valid=(b,m)=>{if(!b)throw Error(m)}
 valid(Number.isInteger(k)&&Math.abs(k)<=10000,'Use an integer parameter up to 10,000 in magnitude.')
 if(id===3||id===20){
  a=[...raw.trim()];n=a.length
  valid(id===3?/^[a-zA-Z0-9]{1,10}$/.test(raw):/^[(){}\[\]]{1,10}$/.test(raw),id===3?'Use 1–10 letters or digits.':'Use 1–10 brackets.')
 }else{
  valid(n<=10&&a.every(x=>/^-?\d{1,4}$/.test(x)),'Use 1–10 integers from −9999 to 9999.')
  a=a.map(Number)
 }
 if([11,42,198,55,121].includes(id))valid(a.every(x=>x>=0),'Use nonnegative values.')
 if([209,713,875,1011,322,518].includes(id))valid(a.every(x=>x>0),'Use only positive numbers.')
 if([34,704,35,167].includes(id))valid(a.every((v,i)=>!i||v>=a[i-1]),'Sort the values in ascending order first.')
 const add=(label,text,l,r,stats,tiles=a)=>steps.push({label,text,l,r,stats,a:tiles.slice()})
 if(id===11){
  valid(n>1,'Use at least two heights.')
  for(let l=0,r=n-1,best=0;l<r;){
   let h=Math.min(a[l],a[r]),v=(r-l)*h;best=Math.max(best,v)
   add('Test '+l+' and '+r,'Width '+(r-l)+' times height '+h+' gives '+v+'. Move the '+(a[l]<=a[r]?'left':'right')+' wall because keeping the shorter wall cannot improve the area.',l,r,'Best = '+best)
   a[l]<=a[r]?l++:r--
  }
 }else if(id===42){
  for(let l=0,r=n-1,left=0,right=0,water=0;l<=r;){
   let take=a[l]<=a[r],i=take?l++:r--
   if(take)left=Math.max(left,a[i]);else right=Math.max(right,a[i])
   let gain=(take?left:right)-a[i];water+=gain
   add('Fill index '+i,'The '+(take?'left':'right')+' boundary determines the water level here. Add '+gain+' units.',i,i,'Water = '+water)
  }
 }else if(id===75){
  valid(a.every(x=>x>=0&&x<=2),'Use 0, 1 and 2 only.')
  let l=0,m=0,r=n-1
  while(m<=r){let i=m,v=a[m],j=v===0?l:v===2?r:m;[a[i],a[j]]=[a[j],a[i]]
   if(!v){l++;m++}else if(v===2)r--;else m++
   add('Inspect '+v,v===2?'Move 2 to the back and inspect the replacement again.':v===0?'Move 0 to the front and advance both indices.':'Keep 1 in the middle and advance.',Math.min(i,j),Math.max(i,j),'low '+l+'   mid '+m+'   high '+r)
  }
 }else if(id===283){
  let w=0;for(let i=0;i<n;i++){let x=a[i];if(x){[a[i],a[w]]=[a[w],a[i]];w++}
   add('Read '+i,x?'Move the next nonzero value into the write position.':'Skip the zero and leave the write index unchanged.',i,i,'Next write = '+w)}
 }else if([3,904,1004,713,209].includes(id)){
  if(id===1004)valid(k>=0&&a.every(x=>x===1||x===0),'Use bits and a nonnegative flip limit.')
  if(id===209)valid(k>0,'Use a positive target.')
  let l=0,res=0,sum=0,prod=1,zeros=0,f=new Map()
  const shrink=()=>{let x=a[l++];sum-=x;prod/=x;if(!x&&x===0)zeros--;if(f.get(x)===1)f.delete(x);else f.set(x,f.get(x)-1)}
  for(let r=0;r<n;r++){
   let v=a[r];f.set(v,(f.get(v)||0)+1)
   if(id!==3){sum+=v;if(id===713)prod*=v;if(v===0)zeros++}
   if(id===209){
    add('Extend to '+r,'The running sum is '+sum+'. '+(sum>=k?'The target is met. Try shrinking from the left.':'Grow the window.'),l,r,'Best length = '+(res||'—'))
    while(sum>=k){res=res?Math.min(res,r-l+1):r-l+1;add('Shrink from '+l,'This window qualifies. Save the shorter length, then remove '+a[l]+'.',l,r,'Best length = '+res);shrink()}
    if(r===n-1&&!res)add('No match','No range reaches the target. Return zero.',-1,-1,'Result = 0')
   }else{
    let old=l
    while(l<=r&&(id===3?f.get(v)>1:id===904?f.size>2:id===1004?zeros>k:prod>=k))shrink()
    let size=r-l+1;res=id===713?res+size:Math.max(size,res)
    add('Read '+r,'Append '+v+'. '+(old===l?'The window stays valid.':'Discard '+(l-old)+' from the left to restore the constraint.')+(id===713?' Add '+size+' valid suffixes.':''),size?l:-1,size?r:-1,(id===713?'Count':'Best length')+' = '+res)
   }
  }
 }else if([34,35,704].includes(id)){
  const boundary=upper=>{let lo=0,hi=n
   while(lo<hi){let mid=Math.floor((lo+hi)/2),less=upper?a[mid]<=k:a[mid]<k
    add((upper?'Upper':'Lower')+' bound','Probe index '+mid+' with value '+a[mid]+'. '+(less?'Search strictly to the right.':'Keep this as a candidate and look earlier.'),mid,mid,'lo '+lo+'   hi '+hi)
    if(less)lo=mid+1;else hi=mid}
   return lo}
  let p=boundary(false),yes=a[p]===k,last=id===34&&yes?boundary(true)-1:p
  add('Result',yes?'The target is present.':'The target is absent. Its insertion position is '+p+'.',yes?p:-1,yes?last:-1,'Return '+(id===34?(yes?'['+p+', '+last+']':'[-1, -1]'):id===35||yes?p:-1))
 }else if([875,1011,410].includes(id)){
  valid(k>0&&(id!==875||k>=n)&&(id!==410||k<=n)&&a.every(x=>x>=0),'Check the parameter and array bounds.')
  let lo=id===875?1:Math.max(...a),hi=id===875?Math.max(...a):a.reduce((x,y)=>x+y,0)
  while(lo<hi){let mid=(lo+hi)>>1,count=0,load=0
   if(id===875)count=a.reduce((t,p)=>t+Math.ceil(p/mid),0)
   else{count=1;for(let v of a){if(load+v>mid){count++;load=0}load+=v}}
   add('Try '+mid,'This candidate needs '+count+' '+title.toLowerCase()+'. '+(count<=k?'Feasible. Keep it and test smaller values.':'Too many. Discard this candidate and every smaller one.'),0,n-1,'Search ['+lo+', '+hi+']')
   if(count<=k)hi=mid;else lo=mid+1
  }
  add('Minimum found','The two bounds have met. This is the smallest feasible value.',0,n-1,'Result = '+lo)
 }else if(id===739||id===239){
  if(id===239)valid(k>0&&k<=n,'Window size must fit the array.')
  let stack=[],out=id===739?Array(n).fill(0):[]
  for(let i=0;i<n;i++){
   if(id===239&&stack[0]<=i-k)stack.shift()
   while(stack.length&&(id===739?a[stack.at(-1)]<a[i]:a[stack.at(-1)]<=a[i])){
    let j=stack.pop();if(id===739)out[j]=i-j
   }
   stack.push(i);if(id===239&&i>=k-1)out.push(a[stack[0]])
   add('Read '+i,(id===739?'Unresolved days':'Candidate indices')+': '+stack.join(', ')+'. '+(id===739?'Pop earlier days only when strictly warmer.':'The front holds the current maximum.'),id===239?Math.max(0,i-k+1):i,i,'Output ['+out.join(', ')+']')
  }
 }else if([53,121,198,55,136].includes(id)){
  let best=id===53?-Infinity:0,prior=0,x=id===121?Infinity:0
  for(let i=0;i<n;i++){
   if(id===53){x=Math.max(a[i],x+a[i]);best=Math.max(best,x)}
   if(id===121){x=Math.min(x,a[i]);best=Math.max(best,a[i]-x)}
   if(id===198){x=prior+a[i];prior=best;best=Math.max(best,x)}
   if(id===136){x^=a[i];best=x}
   if(id===55){if(i>best){add('Blocked','This index lies beyond the reachable prefix.',i,i,'Result = false');break}best=Math.max(best,i+a[i]);x=best}
   add('Read '+i,({53:'Best sum ending here',121:'Cheapest price so far',198:'If we take this house',55:'Furthest reachable index',136:'Running XOR'})[id]+' = '+x+'.',i,i,id===55?'Reached end = '+(best>=n-1):'Result so far = '+best)
  }
 }else if(id===300||id===215){
  if(id===215)valid(k>0&&k<=n,'Rank must fit the array.')
  let t=[]
  a.forEach((x,i)=>{if(id===300){let j=t.findIndex(y=>y>=x);t[j===-1?t.length:j]=x}else{t.push(x);t.sort((p,q)=>q-p);if(t.length>k)t.pop()}
   add('Process '+x,(id===300?'Smallest tail per length':'Largest candidates, sorted here for clarity')+': '+t.join(', ')+'.',i,i,id===300?'LIS length = '+t.length:'Kth value = '+(t[k-1]??'—'))})
 }else if([322,518].includes(id)){
  valid(k>=0&&k<=9&&new Set(a).size===n,'Choose distinct coins and an amount between 0 and 9.')
  let dp=Array(k+1).fill(id===322?Infinity:0);dp[0]=id===322?0:1;title='Amount index'
  const view=()=>dp.map(x=>x===Infinity?'∞':x)
  add('Initial state','Only amount zero can be reached before using coins.',0,0,'Target = '+k,view())
  for(let c of a){for(let j=c;j<=k;j++)dp[j]=id===322?Math.min(dp[j],dp[j-c]+1):dp[j]+dp[j-c]
   add('Coin '+c,'Process amounts in ascending order, allowing reuse of '+c+'. Each cell stores '+(id===322?'the minimum coins required.':'the number of combinations.'),c>k?-1:c,c>k?-1:k,'Answer so far = '+(dp[k]===Infinity?-1:dp[k]),view())}
 }else if(id===1||id===167){
  let m=new Map(),found=false
  if(id===1){for(let i=0;i<n;i++){let need=k-a[i];found=m.has(need);add('Check '+i,'Look for '+need+' among earlier values.',found?m.get(need):i,i,found?'Indices ['+m.get(need)+', '+i+']':'Seen '+m.size+' keys');if(found)break;m.set(a[i],i)}}
  else for(let l=0,r=n-1;l<r;){let sum=a[l]+a[r];found=sum===k;add('Endpoints','The sum is '+sum+'. '+(found?'Return one-based positions.':sum<k?'Move left pointer forward.':'Move right pointer back.'),l,r,found?'Indices ['+(l+1)+', '+(r+1)+']':'Target = '+k);if(found)break;sum<k?l++:r--}
  if(!found)add('No pair','No pair reaches this target.',-1,-1,'No match')
 }else if(id===238){
  valid(a.every(x=>Math.abs(x)<=20),'Use values from −20 through 20 for this demo.')
  let out=Array(n).fill(1),p=1
  for(let i=0;i<n;i++){out[i]=p;p*=a[i];add('Prefix '+i,'Save the product strictly before index '+i+'.',i,i,'['+out.join(', ')+']')}
  p=1;for(let i=n-1;i>=0;i--){out[i]*=p;p*=a[i];add('Suffix '+i,'Multiply by the product strictly after index '+i+'.',i,i,'['+out.join(', ')+']')}
 }else if(id===20){
  let t=[],pairs={')':'(',']':'[','}':'{'};
  for(let i=0;i<n;i++){let x=a[i],bad=false;if(pairs[x])bad=t.pop()!==pairs[x];else t.push(x)
   add('Read '+x,bad?'The closing bracket does not match the top.':pairs[x]?'Pop its matching opener.':'Push this opener.',i,i,bad||i===n-1?'Valid = '+(!bad&&!t.length):'Stack = '+(t.join('')||'empty'));if(bad)break}
 }else if(id===206){
  for(let i=0;i<n;i++)add('Reverse node '+i,'Save the next pointer, redirect '+a[i]+' to '+(i?a[i-1]:'null')+', then advance. The highlighted prefix is reversed.',0,i,'Head = '+a[i],[...a.slice(0,i+1).reverse(),...a.slice(i+1)])
 }
 return {a:steps[0].a,title,steps}
}

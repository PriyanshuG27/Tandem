// A bounded, browser-only estimator for interview-style C++. It analyses
// structure and common library operations, and leaves unsupported costs open.
const cache = new Map()
const ONE = [{}]
const kinds = new Set(['vector','array','string','deque','list','forward_list','unordered_map','unordered_set','unordered_multimap','unordered_multiset','map','set','multimap','multiset','queue','stack','priority_queue','bitset'])
const hashes = new Set(['unordered_map','unordered_set','unordered_multimap','unordered_multiset'])
const ordered = new Set(['map','set','multimap','multiset','priority_queue'])
const controls = new Set(['if','for','while','switch','catch','do','sizeof','alignof','decltype','static_cast','reinterpret_cast','const_cast','dynamic_cast','return'])
const types = new Set(['int','bool','char','long','short','double','float','unsigned','signed','auto','size_t','int64_t','uint64_t','int32_t','uint32_t','void','string','TreeNode','ListNode','Node'])
const identifier = value => /^[A-Za-z_]\w*$/.test(value || '')
const factor = (name, power=1) => [{[name]:power}]
const sameCost = (a,b) => JSON.stringify(a)===JSON.stringify(b)

export function tokenizeCpp(source) {
  const tokens = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|(?![\s\S]))|(?:u8|u|U|L)?R"([^\s()\\]{0,16})\([\s\S]*?\)\1"|(?:u8|u|U|L)?(?:"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*')|^[\t ]*#[^\n]*|[A-Za-z_]\w*|(?:0[xX][\da-fA-F']+|0[bB][01']+|\d[\d']*(?:\.\d+)?(?:[eE][+-]?\d+)?)[uUlLfF]*|>>=|<<=|->|::|\+\+|--|<=|>=|==|!=|&&|\|\||\+=|-=|\*=|\/=|%=|>>|<<|[^\s]/gm
  return Array.from(source.matchAll(tokens), match=>match[0]).filter(token=>!token.startsWith('//')&&!token.startsWith('/*')&&!token.trimStart().startsWith('#'))
}
const codeText = tokens => tokens.map(token=>/^(?:u8|u|U|L)?[R"']/.test(token)&&/['"]/.test(token)?'LITERAL':token).join(' ')
const compact = tokens => codeText(tokens).replace(/\s+/g,'')
const regexName = name => name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')

function dominates(a,b) {
  const names=new Set([...Object.keys(a),...Object.keys(b)].map(name=>name.replace(/^log /,'')))
  for(const name of names){
    const first=a[name]||0,second=b[name]||0
    if(first<second || (first===second&&(a['log '+name]||0)<(b['log '+name]||0)))return false
  }
  return true
}
function sum(...values) {
  if(values.some(value=>!value))return null
  const result=[]
  for(const term of values.flat()){
    if(result.some(other=>dominates(other,term)))continue
    for(let i=result.length-1;i>=0;i--)if(dominates(term,result[i]))result.splice(i,1)
    result.push(term)
    if(result.length>12)return null
  }
  return result.length?result:ONE
}
function product(a,b){
  if(!a||!b)return null
  const terms=[]
  for(const left of a)for(const right of b){const term={...left};for(const [name,power] of Object.entries(right))term[name]=(term[name]||0)+power;terms.push(term)}
  return sum(terms)
}
const multiplyAll = costs=>costs.reduce(product,ONE)
function logarithm(cost){
  if(!cost)return null
  const names=new Set(cost.flatMap(term=>Object.keys(term)).filter(name=>!name.startsWith('log ')))
  if(!names.size)return ONE
  if([...names].some(name=>!/^[a-zA-Z]\w*$/.test(name)))return null
  return sum(...[...names].map(name=>factor('log '+name)))
}
function format(cost){
  if(!cost)return ''
  const terms=cost.map(term=>Object.entries(term).sort(([a],[b])=>Number(a.startsWith('log '))-Number(b.startsWith('log '))||a.localeCompare(b)).map(([name,power])=>name.startsWith('log ')?(power===1?name:'log^'+power+' '+name.slice(4)):power===1?name:power===.5?'sqrt('+name+')':name+'^'+power).join('*')||'1')
  return 'O('+terms.join(' + ').replaceAll('*log',' log')+')'
}

function matchPairs(tokens){
  const pairs=new Map(),stack=[]
  const closing={')':'(',']':'[','}':'{'}
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i]
    if(t==='('||t==='['||t==='{'){stack.push(i);if(stack.length>150)return null}
    else if(closing[t]){const start=stack.pop();if(start===undefined||tokens[start]!==closing[t])return null;pairs.set(start,i)}
  }
  return stack.length?null:pairs
}
function splitTop(tokens,separator,templates=false){
  const parts=[],stack=[];let start=0,angles=0
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i]
    if(['(','[','{'].includes(t))stack.push(t)
    else if([')',']','}'].includes(t))stack.pop()
    else if(templates&&!stack.length&&t==='<')angles++
    else if(templates&&!stack.length&&(t==='>'||t==='>>'))angles=Math.max(0,angles-(t==='>>'?2:1))
    else if(t===separator&&!stack.length&&!angles){parts.push(tokens.slice(start,i));start=i+1}
  }
  parts.push(tokens.slice(start));return parts
}
function functionsIn(tokens,pairs){
  const functions=[]
  for(let i=0;i<tokens.length;i++){
    if(tokens[i]!=='('||!identifier(tokens[i-1])||controls.has(tokens[i-1])||['.','->'].includes(tokens[i-2]))continue
    const end=pairs.get(i);if(end===undefined)continue
    let next=end+1
    while(['const','noexcept','override','final','&','&&'].includes(tokens[next]))next++
    if(tokens[next]!=='{')continue
    const close=pairs.get(next);if(close===undefined)continue
    functions.push({name:tokens[i-1],params:tokens.slice(i+1,end),start:next+1,end:close,tokens:tokens.slice(next+1,close)})
    i=close
  }
  return functions
}
function parseBlock(tokens,pairs,start,end,depth=0){
  if(depth>100)throw Error('Nested control flow is too deep to analyse.')
  const nodes=[]
  function one(i){
    if(i>=end)return [{kind:'plain',tokens:[]},i]
    const t=tokens[i]
    if(t==='{'){const close=pairs.get(i);if(close===undefined)throw Error('Incomplete block.');return [{kind:'block',body:parseBlock(tokens,pairs,i+1,close,depth+1)},close+1]}
    if(['for','while','if','switch','catch'].includes(t)&&tokens[i+1]==='('){
      const close=pairs.get(i+1),header=tokens.slice(i+2,close)
      const [body,next]=one(close+1)
      if(t==='if'&&tokens[next]==='else'){const [alternate,after]=one(next+1);return [{kind:'if',header,body:[body,alternate]},after]}
      return [{kind:t,header,body:[body]},next]
    }
    if(t==='do'){
      const [body,next]=one(i+1)
      if(tokens[next]==='while'&&tokens[next+1]==='('){const close=pairs.get(next+1);return [{kind:'while',header:tokens.slice(next+2,close),body:[body]},close+2]}
    }
    let j=i
    while(j<end&&tokens[j]!==';'){
      if(['(','[','{'].includes(tokens[j])&&pairs.has(j))j=pairs.get(j)+1
      else j++
    }
    return [{kind:'plain',tokens:tokens.slice(i,j)},Math.min(end,j+1)]
  }
  for(let i=start;i<end;){const [node,next]=one(i);if(next<=i)throw Error('Unsupported statement.');nodes.push(node);i=next}
  return nodes
}
function nodeText(node){return node.kind==='plain'?compact(node.tokens):compact(node.header||[])+(node.body||[]).map(nodeText).join(';')}
function spacedNode(node){return node.kind==='plain'?codeText(node.tokens):codeText(node.header||[])+' '+(node.body||[]).map(spacedNode).join(' ; ')}

function typeDeclaration(tokens){
  let i=0
  while(['const','static','constexpr','volatile','std','::','typename'].includes(tokens[i]))i++
  const kind=tokens[i]
  if(!kinds.has(kind))return null
  i++
  if(tokens[i]==='<'){
    let depth=0
    do{const t=tokens[i++];if(t==='<')depth++;else if(t==='>')depth--;else if(t==='>>')depth-=2}while(i<tokens.length&&depth>0)
  }
  while(['&','&&','*','const'].includes(tokens[i]))i++
  return identifier(tokens[i])?{kind,name:tokens[i],rest:tokens.slice(i+1),matrix:tokens.slice(0,i).filter(t=>t==='vector').length>1}:null
}
function parameters(params){
  const variables=new Map(),containers=new Map();let dimension=0
  const nextSize=()=>['n','m','k','p','q'][dimension++]||'s'+dimension
  for(const param of splitTop(params,',',true)){
    const declaration=typeDeclaration(param)
    if(declaration){const size=factor(nextSize()),inner=declaration.matrix?factor(nextSize()):null;containers.set(declaration.name,{kind:declaration.kind,extent:size,inner,input:true});variables.set(declaration.name,size);continue}
    const name=param.filter(identifier).at(-1)
    if(!name||types.has(name))continue
    if(param.some(token=>['TreeNode','ListNode','Node'].includes(token))){containers.set(name,{kind:param.includes('TreeNode')?'tree':'list-node',extent:factor('n'),input:true});variables.set(name,factor('n'))}
    else if(param.some(token=>types.has(token)))variables.set(name,factor(['n','m','k','v','e'].includes(name.toLowerCase())?name.toLowerCase():dimension===0?'n':name.length===1?name:'k'))
  }
  return {variables,containers}
}
function extentOf(name,ctx,path=[]){
  const container=ctx.containers.get(name)
  if(!container)return ctx.variables.get(name)||null
  if(container.cap)return container.cap
  if(container.input)return container.extent
  if(container.grows){const iterations=multiplyAll(path.slice(container.depth));return sum(container.extent,iterations)||container.extent}
  return container.extent
}
function sizeOf(tokens,ctx,path=[]){
  let value=compact(tokens).replace(/\((?:int|long|size_t|unsigned)\)/g,'').replace(/^(?:int|long|size_t)\((.*)\)$/,'$1').replace(/^\((.*)\)$/,'$1')
  if(!value)return null
  if(/^(?:\d+(?:\.\d+)?[uUlLfF]*|0x[\da-fA-F]+|LITERAL|INT_MAX|INT_MIN|LLONG_MAX|LLONG_MIN)$/.test(value))return ONE
  if(/^\*(?:std::)?max_element\(/.test(value)){notice(ctx,'time','M represents the maximum numeric value in the input.');return factor('M')}
  let match=/^([A-Za-z_]\w*)\[[^\]]+\]\.(?:size|length)\(\)$/.exec(value)
  if(match)return ctx.containers.get(match[1])?.inner||null
  match=/^([A-Za-z_]\w*)\.(?:size|length|begin|end|cbegin|cend|rbegin|rend)\(\)$/.exec(value)
  if(match)return ctx.containers.get(match[1])?.outer||extentOf(match[1],ctx,path)
  if(identifier(value))return extentOf(value,ctx,path)
  match=/^([A-Za-z_]\w*)->(?:next|left|right)$/.exec(value)
  if(match)return extentOf(match[1],ctx,path)
  match=/^([A-Za-z_]\w*)[+-]\d+$/.exec(value)
  if(match)return extentOf(match[1],ctx,path)
  match=/^(.+?)(?:\+|-|\/)[1-9]\d*$/.exec(value)
  if(match&&match[1]!==value)return sizeOf(tokenizeCpp(match[1]),ctx,path)
  match=/^sqrt\(([^()]+)\)$/.exec(value)
  if(match){const size=sizeOf(tokenizeCpp(match[1]),ctx,path);if(size&&size.length===1&&Object.keys(size[0]).length===1){const [name,power]=Object.entries(size[0])[0];return factor(name,power*.5)}}
  match=/^1<<([A-Za-z_]\w*)$/.exec(value);if(match)return factor('2^'+match[1])
  const parts=splitTop(tokens,'*');if(parts.length>1)return multiplyAll(parts.map(part=>sizeOf(part,ctx,path)))
  const addends=splitTop(tokens,'+');if(addends.length>1)return sum(...addends.map(part=>sizeOf(part,ctx,path)))
  return null
}

function notice(ctx,metric,reason){ctx[metric+'Reasons'].add(reason)}
function uncertain(ctx,metric,reason){ctx[metric+'Unknown'].add(reason)}
function growStorage(container,added,ctx,name){
  if(!added){if(!container.output)uncertain(ctx,'space','The growth of '+name+' depends on an unresolved loop or size.');return}
  container.extent=sum(container.extent,added)||container.extent
}
function libraryRange(args,ctx,path){
  for(const arg of args){const match=/^([A-Za-z_]\w*)\.(?:begin|end|cbegin|cend|rbegin|rend)\(\)$/.exec(compact(arg));if(match)return extentOf(match[1],ctx,path)}
  return null
}
function declarations(tokens,ctx,path){
  const decl=typeDeclaration(tokens)
  if(decl){
    const {kind,name,rest,matrix}=decl,source=compact(tokens),body=ctx.source,pattern=regexName(name)
    let extent=ONE,inner=null,outer=null,unknown=false
    const container={kind,extent,inner,matrix,input:false,depth:path.length,output:ctx.outputs.has(name),grows:new RegExp('\\b'+pattern+'\\s*(?:\\.(?:push_back|emplace_back|push|emplace|insert|append|resize|assign)\\(|\\+=|\\[)').test(body)}
    if(rest[0]==='('){const pair=matchPairs(rest);const close=pair?.get(0);if(close!==undefined){const args=splitTop(rest.slice(1,close),',');if(args[0]?.length){extent=sizeOf(args[0],ctx,path)||libraryRange(args,ctx,path);if(!extent){unknown=true;extent=ONE}if(matrix&&args[1]){outer=extent;const child=args[1].indexOf('('),end=child>=0?matchPairs(args[1])?.get(child):undefined;if(end!==undefined){inner=sizeOf(splitTop(args[1].slice(child+1,end),',')[0],ctx,path);if(inner)extent=product(extent,inner);else unknown=true}}}}}
    else if(rest[0]==='='&&rest.length>1&&identifier(rest[1]))extent=extentOf(rest[1],ctx,path)||ONE
    if(kind==='priority_queue'){
      const cap=new RegExp('\\b'+pattern+'\\.size\\(\\)>(?:=)?([A-Za-z_]\\w*|\\d+)').exec(body)
      if(cap&&new RegExp('\\b'+pattern+'\\.pop\\(').test(body))container.cap=sizeOf(tokenizeCpp(cap[1]),ctx,path)
    }
    if(kind==='deque'){
      const cap=new RegExp('\\b'+pattern+'\\.front\\(\\)<=(?:[A-Za-z_]\\w*)-([A-Za-z_]\\w*|\\d+)').exec(body)
      if(cap&&new RegExp('\\b'+pattern+'\\.pop_front\\(').test(body))container.cap=sizeOf(tokenizeCpp(cap[1]),ctx,path)
    }
    container.extent=extent;container.inner=inner;container.outer=outer;container.unknown=unknown;ctx.containers.set(name,container)
    if(hashes.has(kind)&&!sameCost(extent,ONE)){ctx.basis='average';notice(ctx,'time','Building a hash container processes the input range with average-case hash operations.')}
    if(matrix&&inner)notice(ctx,'space','The 2D container '+name+' stores a product of the two dimensions.')
    return sameCost(extent,ONE)?ONE:extent
  }
  const chunks=splitTop(tokens,',')
  let declared=false,copyCost=ONE
  for(const chunk of chunks){
    const assignment=chunk.indexOf('=')
    const first=chunk.find(token=>!['const','static','constexpr','volatile'].includes(token))
    if(types.has(first)&&first!=='void')declared=true
    if(assignment>0&&identifier(chunk[assignment-1])){
      const name=chunk[assignment-1],size=sizeOf(chunk.slice(assignment+1),ctx,path)
      if(declared&&!ctx.depths.has(name))ctx.depths.set(name,path.length)
      if(size){const prior=ctx.variables.get(name);ctx.variables.set(name,prior?sum(prior,size)||size:size)}
      const alias=compact(chunk.slice(assignment+1)),sizeAlias=/^([A-Za-z_]\w*)\.size\(\)$/.exec(alias)?.[1]
      if(sizeAlias)ctx.sizeAliases.set(name,sizeAlias)
      const pointer=ctx.containers.get(alias)
      if(declared&&pointer&&['tree','list-node'].includes(pointer.kind))ctx.containers.set(name,{...pointer})
      else if(chunk.includes('auto')&&pointer&&!chunk.includes('&')){
        const extent=extentOf(alias,ctx,path);if(extent){ctx.containers.set(name,{...pointer,extent,input:false,output:ctx.outputs.has(name),depth:path.length});copyCost=sum(copyCost,extent);notice(ctx,'time','Copying '+alias+' creates a new container proportional to its size.')}
        else{uncertain(ctx,'time','The copied container size is unresolved.');uncertain(ctx,'space','The copied container size is unresolved.');copyCost=null}
      }else if(chunk.includes('auto')&&!chunk.includes('&')){
        const matrix=/^([A-Za-z_]\w*)\[[^\]]+\]$/.exec(alias)?.[1],container=ctx.containers.get(matrix)
        if(container?.matrix||container?.inner){if(container.inner){ctx.containers.set(name,{kind:'vector',extent:container.inner,input:false,depth:path.length,output:ctx.outputs.has(name)});copyCost=sum(copyCost,container.inner)}else{uncertain(ctx,'time','Copying an inner collection has an unresolved length.');uncertain(ctx,'space','The inner collection copy has an unresolved length.');copyCost=null}}
      }
    }
    const array=chunk.findIndex((token,index)=>token==='['&&identifier(chunk[index-1])&&(assignment<0||index<assignment)&&declared)
    if(array>0){
      const name=chunk[array-1];let cursor=array,extent=ONE
      while(chunk[cursor]==='['){const end=chunk.indexOf(']',cursor);if(end<0){extent=null;break}extent=product(extent,sizeOf(chunk.slice(cursor+1,end),ctx,path));cursor=end+1}
      if(extent)ctx.containers.set(name,{kind:'array',extent,input:false,depth:path.length,output:false});else uncertain(ctx,'space','The array dimension for '+name+' could not be resolved.')
    }
  }
  return copyCost
}

const constantCalls=new Set(['min','max','abs','llabs','swap','move','forward','make_pair','make_tuple','get','size','empty','length','begin','end','cbegin','cend','rbegin','rend','front','back','top','at','data','capacity','clear','pop_back','pop_front','push_back','emplace_back','push_front','pop','push','emplace','count','find','insert','erase','resize','reserve','assign','substr','append','operator','floor','ceil','sqrt','pow','log','log2','round','isdigit','isalpha','isalnum','tolower','toupper','gcd','lcm','__builtin_popcount','__builtin_popcountll','__builtin_clz','__builtin_ctz','INT_MAX','INT_MIN','printf'])
const linearCalls=new Set(['reverse','accumulate','count','count_if','find','find_if','copy','copy_if','fill','fill_n','transform','min_element','max_element','unique','iota','all_of','any_of','none_of','is_sorted','make_heap','remove','remove_if','rotate'])
const binaryCalls=new Set(['binary_search','lower_bound','upper_bound','equal_range'])
const sortCalls=new Set(['sort','stable_sort','partial_sort','nth_element'])
function scanOperations(tokens,ctx,path){
  let result=ONE
  const declarationCost=declarations(tokens,ctx,path);result=sum(result,declarationCost)
  const pairs=matchPairs(tokens);if(!pairs)return result
  for(let i=0;i<tokens.length-1;i++){
    const name=tokens[i]
    const string=ctx.containers.get(name)
    if(string?.kind==='string'&&tokens[i+1]==='+='){
      const extra=sizeOf(tokens.slice(i+2),ctx,path)||ONE,iterations=multiplyAll(path.slice(string.depth||0))
      if(!string.input)growStorage(string,product(iterations,extra),ctx,name)
      result=sum(result,extra);notice(ctx,'time','String append work depends on the length appended.')
    }
    if(string?.kind==='string'&&(tokens[i+1]==='+'||tokens[i-1]==='+')){
      const extent=extentOf(name,ctx,path);result=sum(result,extent);if(!tokens.includes('return'))ctx.extraSpace=sum(ctx.extraSpace,extent);notice(ctx,'time','String concatenation copies characters from the participating strings.')
    }
    if(tokens[i+1]==='['&&ctx.containers.has(name)){
      const container=ctx.containers.get(name)
      if(hashes.has(container.kind)){ctx.basis='average';notice(ctx,'time','Hash-table access is average-case O(1) per operation.');if(!container.input)growStorage(container,multiplyAll(path.slice(container.depth)),ctx,name)}
      else if(ordered.has(container.kind)){const size=extentOf(name,ctx,path);result=sum(result,logarithm(size));notice(ctx,'time','Ordered-container access adds logarithmic work in its size.');if(!container.input)growStorage(container,multiplyAll(path.slice(container.depth)),ctx,name)}
    }
    if(!identifier(name)||tokens[i+1]!=='('||!pairs.has(i+1)||controls.has(name))continue
    const args=splitTop(tokens.slice(i+2,pairs.get(i+1)),','),object=['.','->'].includes(tokens[i-1])?tokens[i-2]:null,container=ctx.containers.get(object)
    if(name===ctx.fn.name&&!object)continue
    const helper=!object&&ctx.functions.get(name)
    if(helper){const analysed=analyseFunction(helper,ctx.functions,ctx.active);result=sum(result,analysed.timeCost);ctx.extraSpace=sum(ctx.extraSpace,analysed.spaceCost);for(const reason of analysed.timeReasons)notice(ctx,'time',reason);for(const reason of analysed.spaceReasons)notice(ctx,'space',reason);if(analysed.timeUnknown.length)for(const reason of analysed.timeUnknown)uncertain(ctx,'time',reason);if(analysed.spaceUnknown.length)for(const reason of analysed.spaceUnknown)uncertain(ctx,'space',reason);if(analysed.basis==='average')ctx.basis='average';continue}
    if(container){
      const extent=extentOf(object,ctx,path),growth=['push','push_back','push_front','emplace','emplace_back','insert','append','assign','resize'].includes(name)
      if(growth&&!container.input){let added=multiplyAll(path.slice(container.depth));if(['assign','resize','reserve'].includes(name)&&args[0])added=sum(added,sizeOf(args[0],ctx,path));growStorage(container,added,ctx,object)}
      if(hashes.has(container.kind)&&['find','count','insert','erase','emplace','at','contains'].includes(name)){ctx.basis='average';notice(ctx,'time','Hash-table operations are average-case O(1) per entry.');continue}
      if(ordered.has(container.kind)&&['find','count','insert','erase','emplace','at','contains','push','pop','lower_bound','upper_bound'].includes(name)){result=sum(result,logarithm(extent));notice(ctx,'time','Each ordered-container or heap update costs logarithmic time in its size.');continue}
      if(['substr','erase','insert','clear','resize','assign','reserve','append','find'].includes(name)){
        if(name==='substr')result=sum(result,args[1]?sizeOf(args[1],ctx,path)||extent:extent)
        else if(['assign','resize','reserve'].includes(name))result=sum(result,sizeOf(args[0]||[],ctx,path)||extent)
        else result=sum(result,extent)
        if(name==='substr'&&!tokens.includes('return'))ctx.extraSpace=sum(ctx.extraSpace,args[1]?sizeOf(args[1],ctx,path)||extent:extent)
        notice(ctx,'time','The '+name+' operation may process a range of elements.');continue
      }
    }
    if(sortCalls.has(name)||binaryCalls.has(name)||linearCalls.has(name)||['push_heap','pop_heap'].includes(name)){
      const bound=libraryRange(args,ctx,path)||sizeOf(args[0]||[],ctx,path)
      if(!bound){uncertain(ctx,'time','The range used by '+name+' could not be resolved.');result=null;continue}
      if(sortCalls.has(name)){const cost=name==='nth_element'?bound:product(bound,logarithm(bound));result=sum(result,cost);if(name==='nth_element')ctx.basis='average';ctx.extraSpace=sum(ctx.extraSpace,name==='stable_sort'?bound:logarithm(bound));notice(ctx,'time',name+' contributes '+format(cost)+' for the detected range.');notice(ctx,'space',name==='stable_sort'?'Stable sorting may allocate a temporary buffer.':'The sorting/selection implementation may use a logarithmic stack.');continue}
      const cost=binaryCalls.has(name)||['push_heap','pop_heap'].includes(name)?logarithm(bound):bound;result=sum(result,cost);notice(ctx,'time',name+' contributes '+format(cost)+' on this range.');continue
    }
    if(object&&['size','empty','length','begin','end','front','back','top','data','capacity','at','push_back','emplace_back','push','pop','pop_back','pop_front','clear'].includes(name))continue
    if(name==='gcd'||name==='lcm'){const bounds=args.map(arg=>sizeOf(arg,ctx,path));result=sum(result,logarithm(sum(...bounds)));notice(ctx,'time','Euclidean gcd/lcm work is logarithmic in the numeric argument size.');continue}
    if(types.has(name)||kinds.has(name)||constantCalls.has(name))continue
    // A declaration's constructor syntax is not a call to an unknown helper.
    if(typeDeclaration(tokens)?.name===name)continue
    uncertain(ctx,'time','The cost of '+name+'(...) is not known from this submission.')
    uncertain(ctx,'space','The auxiliary storage used by '+name+'(...) could not be determined.')
    result=null
  }
  if(/\bnew\b/.test(codeText(tokens))){uncertain(ctx,'space','Dynamic allocation needs an object-lifetime check.');ctx.extraSpace=null}
  return result
}

function loopBound(node,ctx,path,parents){
  const header=compact(node.header),body=node.body.map(nodeText).join(';'),spaced=node.body.map(spacedNode).join(' ; '),parts=splitTop(node.header,';')
  if(node.kind==='for'&&parts.length===1){const range=splitTop(node.header,':');if(range.length===2){const size=sizeOf(range[1],ctx,path);if(size){notice(ctx,'time','A range loop visits '+format(size)+' elements.');return {cost:size,kind:'range'}}}}
  if(node.kind==='for'&&parts.length===3){
    declarations(parts[0],ctx,path)
    const condition=compact(parts[1]),update=compact(parts[2]),match=/^(.+?)(?:<=|>=|<|>|!=)(.+)$/.exec(condition)
    if(match){
      const iterator=/(?:\+\+|--)?([A-Za-z_]\w*)(?:\+\+|--|[+*/<>-]=|=|$)/.exec(update)?.[1]
      const growing=ctx.sizeAliases.get(match[2])||/^([A-Za-z_]\w*)\.size\(\)$/.exec(match[2])?.[1]
      if(growing&&parents.length&&new RegExp('\\b'+regexName(growing)+'\\s*\\.\\s*(?:push_back|emplace_back|push|insert)\\s*\\(').test(spaced)){
        uncertain(ctx,'time','The inner loop expands the same collection that determines its iteration count. Its growth recurrence needs separate analysis.');uncertain(ctx,'space','The growing collection '+growing+' may expand across outer iterations; temporary copies also need checking.');return {cost:null,kind:'unknown'}
      }
      let size=sum(sizeOf(tokenizeCpp(match[1]),ctx,path),sizeOf(tokenizeCpp(match[2]),ctx,path))
      if(iterator&&new RegExp('^'+regexName(iterator)+'\\*'+regexName(iterator)+'$').test(match[1])&&size&&size.length===1&&Object.keys(size[0]).length===1){const [name,power]=Object.entries(size[0])[0];size=factor(name,power*.5)}
      const progresses=iterator&&(/(?:\+\+|--|\+=[1-9]\d*|-=[1-9]\d*|\*=[2-9]\d*|\/=[2-9]\d*|<<=[1-9]\d*|>>=[1-9]\d*)/.test(update)||new RegExp('^'+regexName(iterator)+'='+regexName(iterator)+'(?:[+-][1-9]\\d*|[*/][2-9]\\d*|>>[1-9]\\d*)$').test(update))
      if(progresses&&size&&!/[+*/<>-]=0$|[*/]=1$/.test(update)){
        if(/\*=|\/=|<<=|>>=/.test(update)||new RegExp('='+regexName(iterator)+'(?:[*/][2-9]\\d*|>>[1-9]\\d*)$').test(update))size=logarithm(size)
        if(size){ctx.variables.set(iterator,size);notice(ctx,'time','A counted loop contributes '+format(size)+' iterations.');return {cost:size,kind:'counted'}}
      }
    }
  }
  if(node.kind==='while'){
    const parent=parents.at(-1)
    const queue=/!([A-Za-z_]\w*)\.empty\(\)|\b([A-Za-z_]\w*)\.size\(\)/.exec(header),queueName=queue?.[1]||queue?.[2]
    if(queueName&&ctx.containers.has(queueName)&&parent&&new RegExp('\\b'+regexName(queueName)+'\\.pop(?:_back|_front)?\\(').test(body)&&!new RegExp('\\b'+regexName(queueName)+'\\.(?:push|push_back|emplace)\\(').test(body)&&new RegExp('\\b'+regexName(queueName)+'\\.(?:push|push_back|emplace)\\(').test(parent.text)){
      notice(ctx,'time','Stack/window removals are amortized across the outer pass when each inserted element is removed at most once.');return {cost:ONE,kind:'amortized'}
    }
    if(queueName&&ctx.containers.get(queueName)?.kind==='queue'&&[...ctx.containers.values()].some(item=>item.kind==='tree')&&/->(?:left|right)/.test(body)&&new RegExp('\\b'+regexName(queueName)+'\\.pop\\(').test(body)){
      notice(ctx,'time','The tree frontier processes nodes once, giving a linear traversal.');return {cost:factor('n'),kind:'tree-queue',queue:queueName}
    }
    const midpoint=/\b([A-Za-z_]\w*)\s*=\s*[^;{}]*?(?:\/\s*2|>>\s*1)/.exec(spaced)?.[1]
    if(midpoint&&new RegExp('\\b[A-Za-z_]\\w*\\s*=\\s*'+regexName(midpoint)+'(?:\\s*[+-]\\s*1)?').test(spaced)){
      const bounds=header.match(/[A-Za-z_]\w*/g)||[],sizes=bounds.map(name=>ctx.variables.get(name)||extentOf(name,ctx,path)).filter(Boolean)
      if(sizes.length){const cost=logarithm(sum(...sizes));if(cost){notice(ctx,'time','The midpoint update halves an ordered search interval on each iteration.');return {cost,kind:'binary'}}}
    }
    const names=header.match(/[A-Za-z_]\w*/g)||[]
    for(const name of names){
      const pointer=ctx.containers.get(name)
      if(pointer?.kind==='list-node'){
        const direct=new RegExp('\\b'+regexName(name)+'\\s*=\\s*'+regexName(name)+'\\s*->\\s*next').test(spaced),temporary=new RegExp('\\b([A-Za-z_]\\w*)\\s*=\\s*'+regexName(name)+'\\s*->\\s*next').exec(spaced)?.[1]
        if(direct||(temporary&&new RegExp('\\b'+regexName(name)+'\\s*=\\s*'+regexName(temporary)+'\\b').test(spaced))){notice(ctx,'time','Following next pointers visits a linear number of list nodes.');return {cost:factor('n'),kind:'list'}}
      }
      const extent=ctx.variables.get(name)||extentOf(name,ctx,path)
      if(extent&&new RegExp('\\b'+regexName(name)+'(?:/=|>>=|\\*=)\\d+').test(body)){notice(ctx,'time','A loop variable changes by a constant multiplicative factor.');return {cost:logarithm(extent),kind:'log'}}
    }
    const membership=/^([A-Za-z_]\w*)\.count\(([A-Za-z_]\w*)\)$/.exec(header)
    if(membership&&parent?.kind==='range'&&hashes.has(ctx.containers.get(membership[1])?.kind)&&new RegExp('\\b'+regexName(membership[2])+'(?:\\+\\+|\\+=1)|\\+\\+'+regexName(membership[2])+'\\b').test(body)&&new RegExp('\\b'+regexName(membership[1])+'\\s*\\.\\s*count\\s*\\(\\s*[A-Za-z_]\\w*\\s*-\\s*1\\s*\\)\\s+continue').test(parent.spaced)){
      notice(ctx,'time','The predecessor check starts each consecutive hash-set chain once, so all chain steps total linear work.');ctx.basis='average';return {cost:ONE,kind:'amortized'}
    }
    const advancing=[...(body+';'+header).matchAll(/(?:\+\+|--)([A-Za-z_]\w*)|([A-Za-z_]\w*)(?:\+\+|--|\+=\d+|-=\d+)/g)].map(match=>match[1]||match[2])
    const relevant=names.filter(name=>advancing.includes(name)),sizes=names.map(name=>ctx.variables.get(name)||extentOf(name,ctx,path)).filter(Boolean)
    const sharedBoundary=parent&&advancing.find(name=>{
      const escaped=regexName(name),up=new RegExp('\\+\\+\\s*'+escaped+'\\b|\\b'+escaped+'\\s*(?:\\+\\+|\\+=)').test(parent.spaced),down=new RegExp('--\\s*'+escaped+'\\b|\\b'+escaped+'\\s*(?:--|-=)').test(parent.spaced)
      return ctx.depths.has(name)&&ctx.depths.get(name)<path.length&&(names.includes(name)||new RegExp('\\[\\s*(?:\\+\\+|--)?\\s*'+escaped+'\\b').test(spaced))&&!(up&&down)&&!new RegExp('\\b'+escaped+'\\s*=(?!=)').test(parent.spaced)
    })
    if(sharedBoundary&&parent.cost){notice(ctx,'time','A boundary advances monotonically across the outer loop, so its movement can be amortized over that pass.');return {cost:ONE,kind:'amortized'}}
    if(relevant.length&&sizes.length){const cost=sum(...sizes);notice(ctx,'time','A loop advances a boundary toward the end of its input range.');return {cost,kind:'linear'}}
  }
  uncertain(ctx,'time','A loop has a data-dependent or unsupported iteration bound.')
  return {cost:null,kind:'unknown'}
}
function walk(nodes,ctx,path=[],parents=[]){
  let time=ONE
  for(const node of nodes){
    if(node.kind==='plain'){time=sum(time,scanOperations(node.tokens,ctx,path));continue}
    if(node.kind==='for'||node.kind==='while'){
      let loop=loopBound(node,ctx,path,parents)
      const last=parents.at(-1)
      if(last?.kind==='tree-queue'&&node.kind==='for'&&new RegExp('\\b'+regexName(last.queue)+'\\.pop\\(').test(node.body.map(nodeText).join(';'))){loop={cost:ONE,kind:'amortized'};notice(ctx,'time','The level loop pops each queued tree node once in total.')}
      const body=walk(node.body,ctx,[...path,loop.cost],[...parents,{...loop,text:nodeText(node),spaced:spacedNode(node)}]),total=product(loop.cost,body)
      if(loop.cost&&body&&total&&!sameCost(loop.cost,ONE)&&!sameCost(body,ONE))notice(ctx,'time','The '+format(loop.cost)+' loop repeats '+format(body)+' work per iteration, contributing '+format(total)+'.')
      time=sum(time,total);continue
    }
    const header=scanOperations(node.header||[],ctx,path),body=walk(node.body||[],ctx,path,parents);time=sum(time,header,body)
  }
  return time
}

function recursiveCost(fn,ctx,localTime,localSpace){
  const pairs=matchPairs(fn.tokens),calls=[]
  for(let i=0;i<fn.tokens.length;i++)if(fn.tokens[i]===fn.name&&fn.tokens[i+1]==='('&&pairs?.has(i+1))calls.push(compact(fn.tokens.slice(i+2,pairs.get(i+1))))
  if(!calls.length)return {time:localTime,space:localSpace}
  if(calls.every(call=>/->(?:left|right)(?:,|$)/.test(call))&&calls.length<=2&&new Set(calls.map(call=>call.match(/->(?:left|right)/)?.[0])).size===calls.length){notice(ctx,'time','The recursive calls visit distinct child subtrees. Each tree node contributes its local work.');notice(ctx,'space','The recursion stack follows the tree height h (up to n for a skewed tree).');return {time:product(factor('n'),localTime),space:product(factor('h'),localSpace)}}
  if(calls.length===1&&/->next(?:,|$)/.test(calls[0])){notice(ctx,'time','The recursion advances one list node per call.');notice(ctx,'space','The recursion can retain one stack frame per list node.');return {time:product(factor('n'),localTime),space:product(factor('n'),localSpace)}}
  const params=splitTop(fn.params,',',true),name=params.length===1?params[0].filter(identifier).at(-1):null
  if(name&&calls.every(call=>new RegExp('^'+regexName(name)+'-[1-9]\\d*$').test(call))){
    const size=ctx.variables.get(name)||factor('n'),symbol=Object.keys(size[0]||{})[0]||'n'
    const memoGuard=new RegExp('\\bif\\s*\\([^)]*\\b(dp|memo)\\s*\\[\\s*'+regexName(name)+'\\s*\\][^)]*\\)\\s*(?:\\{\\s*)?return\\s+\\1\\s*\\[\\s*'+regexName(name)+'\\s*\\]').test(codeText(fn.tokens))
    const memo=memoGuard&&new RegExp('(?:dp|memo)\\['+regexName(name)+'\\]=').test(ctx.source)
    notice(ctx,'space','A decreasing recursive argument can retain a linear number of stack frames.')
    if(memo){notice(ctx,'time','A memo table is checked and updated for the decreasing argument, so the estimate counts the distinct states.');return {time:product(size,localTime),space:sum(size,product(size,localSpace))}}
    if(calls.length===1){notice(ctx,'time','One recursive call decreases the argument by a fixed amount.');return {time:product(size,localTime),space:product(size,localSpace)}}
    notice(ctx,'time','Multiple decreasing recursive calls yield an exponential upper bound without a proven memoized state count.');return {time:product(factor(calls.length+'^'+symbol),localTime),space:product(size,localSpace)}
  }
  if(name&&calls.length===1&&new RegExp('^'+regexName(name)+'(?:/2|>>1)$').test(calls[0])){const depth=logarithm(ctx.variables.get(name)||factor('n'));notice(ctx,'time','The recursive input is halved each time.');notice(ctx,'space','Halving limits recursion depth logarithmically.');return {time:product(depth,localTime),space:product(depth,localSpace)}}
  uncertain(ctx,'time','The recursive recurrence could not be resolved from the code.');uncertain(ctx,'space','The maximum recursive call depth could not be established.');return {time:null,space:null}
}
function analyseFunction(fn,functions,active=new Set()){
  if(active.has(fn.name)||active.size>12)return {timeCost:null,spaceCost:null,timeReasons:[],spaceReasons:[],timeUnknown:['Mutual recursion or an unusually deep call chain could not be resolved.'],spaceUnknown:['Recursive stack depth is unknown.'],basis:'worst'}
  const {variables,containers}=parameters(fn.params),source=compact(fn.tokens),outputs=new Set([...source.matchAll(/\breturn(?:move\()?([A-Za-z_]\w*)\)?;/g)].map(match=>match[1]))
  // Compact text removes the boundary after return, so find direct returns from tokens.
  for(let i=0;i<fn.tokens.length-2;i++)if(fn.tokens[i]==='return'&&identifier(fn.tokens[i+1])&&fn.tokens[i+2]===';')outputs.add(fn.tokens[i+1])
  const ctx={fn,functions,active:new Set([...active,fn.name]),variables,containers,depths:new Map([...variables.keys()].map(name=>[name,0])),sizeAliases:new Map(),outputs,source,timeReasons:new Set(),spaceReasons:new Set(),timeUnknown:new Set(),spaceUnknown:new Set(),extraSpace:ONE,basis:'worst'}
  const pairs=matchPairs(fn.tokens)
  let time=walk(parseBlock(fn.tokens,pairs,0,fn.tokens.length),ctx),space=ctx.extraSpace
  if(fn.params.includes('ListNode')&&/[A-Za-z_]\w*=[A-Za-z_]\w*->next->next/.test(source)&&/\bif\([A-Za-z_]\w*==[A-Za-z_]\w*\)/.test(source)&&(source.match(/while\(/g)||[]).length===2&&!/for\(/.test(source)&&/while\([^)]*\)\{[^{}]*\}return/.test(source)&&!ctx.timeUnknown.size){
    time=factor('n');notice(ctx,'time','Fast and slow pointers meet within a linear traversal; the final pointer pass runs once before returning.')
  }
  for(const [name,container] of ctx.containers)if(!container.input&&!container.output){
    if(container.unknown){uncertain(ctx,'space','The initial size of '+name+' could not be determined.');space=null;continue}
    const extent=container.cap||container.extent
    space=sum(space,extent)
    if(extent&&!sameCost(extent,ONE))notice(ctx,'space',name+' can store '+format(extent)+' auxiliary entries.')
  }
  if(!ctx.spaceReasons.size&&space&&sameCost(space,ONE))notice(ctx,'space','No input-sized auxiliary storage was detected inside the function; input and returned output are excluded.')
  if(!ctx.timeReasons.size&&time&&sameCost(time,ONE))notice(ctx,'time','The recognised operations perform a fixed amount of work independent of input size.')
  const result=recursiveCost(fn,ctx,time,space)
  time=ctx.timeUnknown.size?null:result.time;space=ctx.spaceUnknown.size?null:result.space
  const dimensions=[]
  for(const [name,container] of containers)if(container.input&&container.extent?.length===1){const size=Object.keys(container.extent[0])[0];if(size)dimensions.push(size+' = '+(container.kind==='tree'||container.kind==='list-node'?'number of nodes in ':container.inner?'rows of ':'number of elements in ')+name);if(container.inner){const inner=Object.keys(container.inner[0])[0];if(inner)dimensions.push(inner+' = columns of '+name)}}
  if(dimensions.length)notice(ctx,'time','Input sizes: '+[...new Set(dimensions)].join(', ')+'.')
  return {timeCost:time,spaceCost:space,timeReasons:[...ctx.timeReasons],spaceReasons:[...ctx.spaceReasons],timeUnknown:[...ctx.timeUnknown],spaceUnknown:[...ctx.spaceUnknown],basis:ctx.basis}
}

function referenceBounds(text){
  if(typeof text!=='string')return null
  const bounds=[]
  for(const match of text.matchAll(/\bO\s*\(/g)){
    const start=match.index+match[0].length;let depth=1,end=start
    for(;end<text.length;end++){if(text[end]==='(')depth++;else if(text[end]===')'&&!--depth)break}
    if(!depth)bounds.push({value:'O('+text.slice(start,end)+')',start:match.index,end:end+1})
  }
  if(!bounds.length)return null
  const suffix=(bound,index)=>text.slice(bound.end,bounds[index+1]?.start??text.length)
  const times=bounds.filter((bound,index)=>/\b(?:time|runtime|comparisons|calls|per operation|per call|bounded search)\b/i.test(suffix(bound,index)))
  const spaces=bounds.filter((bound,index)=>/\b(?:space|memory|stack|auxiliary|extra|storage)\b/i.test(suffix(bound,index)))
  const time=times.length&&times.every(bound=>bound.value===times[0].value)?times[0]:null,space=spaces.length&&spaces.every(bound=>bound.value===spaces[0].value)?spaces[0]:null
  const basisText=time?text.slice(Math.max(0,time.start-22),time.end+25):''
  return {time:time?.value||'',space:space?.value||'',basis:/expected/i.test(basisText)?'expected':/average/i.test(basisText)?'average':/amortized/i.test(basisText)?'amortized':'worst',reason:text}
}
function strategyFromCode(tokens){
  const source=codeText(tokens)
  if(/\b(?:unordered_map|unordered_set)\b/.test(source))return 'hashing'
  if(/\bpriority_queue\b/.test(source))return 'heap'
  if(/\b(?:lower_bound|upper_bound|binary_search)\s*\(/.test(source))return 'binary-search'
  if(/\b(?:dp|memo)\s*(?:\[|\.)/.test(source))return 'dynamic-programming'
  if(/\bsort\s*\(/.test(source))return 'sorting'
  if(/\b(?:dfs)\s*\(/.test(source))return 'dfs'
  if(/\b(?:bfs)\s*\(/.test(source)||/\bqueue\s*</.test(source))return 'bfs'
  return ''
}
function unknown(reason){return {time:{value:'',basis:'',reasons:[],uncertainties:[reason]},space:{value:'',reasons:[],uncertainties:[reason]},strategy:''}}

export function analyzeCppComplexity(source,reference=null){
  if(typeof source!=='string'||!source.trim())return unknown('Paste C++ code to generate an estimate.')
  const key=source+'\u0000'+(reference?.code||'')+'\u0000'+(reference?.complexity||'')
  if(cache.has(key))return cache.get(key)
  let result
  try{
    if(source.length>60000)throw Error('The submission is too long for the local estimator.')
    const tokens=tokenizeCpp(source),pairs=matchPairs(tokens)
    if(!pairs)throw Error('The code has unbalanced delimiters. Complete the solution to analyse it.')
    const strategy=strategyFromCode(tokens)
    const exact=reference?.code&&tokens.join('\u0001')===tokenizeCpp(reference.code).join('\u0001')?referenceBounds(reference.complexity):null
    if(exact)result={time:{value:exact.time,basis:exact.basis,reasons:['Matches this question’s reference solution. '+exact.reason],uncertainties:exact.time?[]:['This reference describes operation-specific or parameter-dependent costs rather than one time bound.'],reference:true},space:{value:exact.space,reasons:[exact.space?'The reference analysis covers the auxiliary storage for this implementation.':exact.reason],uncertainties:exact.space?[]:['A single auxiliary-space bound could not be extracted from the reference description.'],reference:true},strategy}
    else{
      const definitions=functionsIn(tokens,pairs),functions=new Map(definitions.map(fn=>[fn.name,fn]))
      const roots=definitions.filter(fn=>!definitions.some(other=>other!==fn&&new RegExp('\\b'+regexName(fn.name)+'\\s*\\(').test(codeText(other.tokens))))
      const root=functions.get('main')||(roots.length===1?roots[0]:definitions.length===1?definitions[0]:null)
      if(!root)throw Error(definitions.length?'Multiple entry points or mutually recursive functions need individual analysis.':'Paste a complete C++ function, including its signature and body.')
      const checked=analyseFunction(root,functions)
      const time=format(checked.timeCost),space=format(checked.spaceCost)
      const inferred=strategy||(checked.timeReasons.some(reason=>reason.includes('midpoint'))?'binary-search':checked.timeReasons.some(reason=>reason.includes('distinct child subtrees'))?'dfs':checked.timeReasons.some(reason=>reason.includes('boundary advances monotonically'))?'sliding-window':time==='O(n^2)'&&checked.timeReasons.some(reason=>reason.includes('counted loop'))?'nested-iteration':'')
      result={time:{value:time,basis:checked.basis,reasons:checked.timeReasons.slice(0,7),uncertainties:checked.timeUnknown.slice(0,4)},space:{value:space,reasons:checked.spaceReasons.slice(0,7),uncertainties:checked.spaceUnknown.slice(0,4)},strategy:inferred}
    }
  }catch(error){result=unknown(error.message||'The code structure could not be analysed safely.')}
  if(cache.size>=32)cache.delete(cache.keys().next().value)
  cache.set(key,result)
  return result
}

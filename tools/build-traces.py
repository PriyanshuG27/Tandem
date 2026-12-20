"""Build the browser runner from the published C++ solutions and explicit fixtures.
Requires tree-sitter and tree-sitter-cpp only when rebuilding the WASM asset.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'dist' / 'trace-tools'))
from tree_sitter import Language, Parser
import tree_sitter_cpp

parser = Parser(Language(tree_sitter_cpp.language()))

def field(node, name):
    return node.child_by_field_name(name) if node else None

def source(node):
    return node.text.decode() if node else ''

def declarator_name(node):
    if not node:
        return []
    if node.type in ('identifier', 'field_identifier'):
        return [source(node)]
    if node.type == 'structured_binding_declarator':
        return [source(n) for n in node.named_children if n.type == 'identifier']
    inner = field(node, 'declarator')
    if inner:
        return declarator_name(inner)
    if node.type in ('reference_declarator', 'parenthesized_declarator'):
        for child in node.named_children:
            if child.type != 'type_qualifier':
                return declarator_name(child)
    return []

def nested_function(node):
    while node and node.type not in ('function_declarator', 'abstract_function_declarator'):
        node = field(node, 'declarator')
    return node

def parameters(node):
    node = nested_function(field(node, 'declarator'))
    params = field(node, 'parameters')
    if not params:
        return []
    out = []
    for p in params.named_children:
        if p.type not in ('parameter_declaration', 'optional_parameter_declaration'):
            continue
        names = declarator_name(field(p, 'declarator'))
        if not names:
            continue
        name = names[0]
        decl = source(field(p, 'declarator'))
        suffix = decl[:decl.rfind(name)].replace('&', '').replace(' ', '').replace('const', '')
        typ = source(field(p, 'type')) + suffix
        out.append((name,typ))
    return out

def initialized_names(decl):
    if not decl or decl.type != 'declaration':
        return []
    result=[]
    typ=source(field(decl,'type'))
    # Primitive and raw arrays may be uninitialised; do not inspect those.
    for d in decl.children_by_field_name('declarator'):
        if d.type=='init_declarator' or (d.type=='identifier' and (typ in ('string','ostringstream','istringstream','stringstream') or '<' in typ)):
            result.extend(declarator_name(d))
    return result

def instrument(code, root):
    edits=[]
    def record(node, scope, phase="before"):
        names=list(dict.fromkeys(scope))[-12:]
        parts=','.join('{"'+x+'",::engine::value('+x+')}' for x in names)
        return f'if(::engine::canRecord()){{::engine::record({node.start_point.row+1},{{{parts}}},"{phase}");}} '
    def insert(offset,text,order=0):
        edits.append((offset,order,text.encode()))
    def member_fields(node):
        body=field(node,'body')
        if not body:return []
        names=[]
        for n in body.named_children:
            if n.type!='field_declaration':continue
            typ=source(field(n,'type'))
            if '<' not in typ and typ!='string':continue
            for d in n.children_by_field_name('declarator'):
                if d.type=='field_identifier':names.extend(declarator_name(d))
        return names
    def functions(node,members=()):
        if node.type in ('class_specifier','struct_specifier'):
            fields=member_fields(node)
            for child in field(node,'body').named_children:functions(child,fields)
            return
        if node.type in ('function_definition','lambda_expression'):
            body=field(node,'body')
            if body:
                scope=[name for name,_ in parameters(node)]
                if node.type=='function_definition' and not any(source(c)=='static' for c in node.named_children if c.type=='storage_class_specifier'):scope=list(members)+scope
                function=nested_function(field(node,'declarator'))
                name=source(field(function,'declarator')) if node.type=='function_definition' else 'helper'
                insert(body.start_byte+1,f' ::engine::TraceScope __tandem_scope({json.dumps(name or "helper")},{node.start_point.row+1}); ', -3)
                walk(body,scope)
            return
        for child in node.named_children:
            functions(child,members)
    def body(node,scope):
        if not node:return
        if node.type=='compound_statement':
            walk(node,scope)
        else:
            insert(node.start_byte,'{'+record(node,scope),-1)
            insert(node.end_byte,'}',1)
            walk(node,scope)
    def walk(node,scope):
        if node.type=='compound_statement':
            local=list(scope)
            for child in node.named_children:
                if child.type in ('comment','case_statement','labeled_statement'):
                    continue
                insert(child.start_byte,record(child,local))
                walk(child,local)
                local.extend(initialized_names(child))
            # A final snapshot records mutations before the block is exited.
            if node.named_children and node.named_children[-1].type not in ('return_statement','break_statement','continue_statement','goto_statement'):
                insert(node.end_byte-1,record(node.named_children[-1],local,"after"),-2)
            return
        if node.type=='if_statement':
            functions(field(node,'condition')) if field(node,'condition') else None
            body(field(node,'consequence'),scope)
            alt=field(node,'alternative')
            if alt:
                if alt.type=='else_clause':alt=alt.named_children[-1]
                body(alt,scope)
            return
        if node.type in ('for_statement','for_range_loop','while_statement','do_statement'):
            more=initialized_names(field(node,'initializer'))
            if node.type=='for_range_loop':more=declarator_name(field(node,'declarator'))
            body(field(node,'body'),scope+more)
            return
        if node.type=='switch_statement':
            # Case clauses share their enclosing scope unless explicitly braced.
            return
        for child in node.named_children:
            functions(child)
    functions(root)
    result=code
    for offset,order,content in sorted(edits, key=lambda x:(x[0],x[1]),reverse=True):
        result=result[:offset]+content+result[offset:]
    return result.decode()

def methods(root):
    cls=next(n for n in root.named_children if n.type=='class_specifier')
    label=source(field(cls,'name')); public=False; found=[]
    for node in field(cls,'body').named_children:
        if node.type=='access_specifier':public=source(node)=='public'
        elif public and node.type=='function_definition':
            f=nested_function(field(node,'declarator'))
            name=source(field(f,'declarator'))
            return_type=source(field(node,'type'))
            if field(node,'declarator').type=='pointer_declarator':return_type+='*'
            found.append((name,return_type,parameters(node)))
    return label,found

SPECIAL={
    116:('[tree]','auto a=treeInput<Node>(j[0]);auto r=lc116::Solution().connect(a);return nextOutput(r);'),
    133:('[adjacency]','auto a=graphInput(j[0]);auto r=lc133::Solution().cloneGraph(a);return graphOutput(r);'),
    138:('[[value, randomIndex], …]','auto a=randomInput(j[0]);auto r=lc138::Solution().copyRandomList(a);return randomOutput(r);'),
    141:('[list, cycleIndex]','auto a=listInput(j[0]);int pos=integer(j[1]);if(pos>=0){auto p=at(a,pos);if(!p||!a)abort();tail(a)->next=p;}return result(lc141::Solution().hasCycle(a));'),
    142:('[list, cycleIndex]','auto a=listInput(j[0]);int pos=integer(j[1]);if(pos>=0){auto p=at(a,pos);if(!p||!a)abort();tail(a)->next=p;}auto r=lc142::Solution().detectCycle(a);if(!r)return Json();int n=0;for(auto p=a;p!=r;p=p->next)++n;return result(n);'),
    160:('[firstPrefix, secondPrefix, sharedTail]','auto a=listInput(j[0]),b=listInput(j[1]),t=listInput(j[2]);if(a)tail(a)->next=t;else a=t;if(b)tail(b)->next=t;else b=t;auto r=lc160::Solution().getIntersectionNode(a,b);return r?result(r->val):Json();'),
    237:('[list, valueOfNodeToDelete]','auto a=listInput(j[0]);auto p=find(a,integer(j[1]));if(!p||!p->next)abort();lc237::Solution().deleteNode(p);return listOutput(a);'),
    297:('[tree]','auto a=treeInput<TreeNode>(j[0]);lc297::Codec c;auto s=c.serialize(a);operation("serialize",j,s);auto b=c.deserialize(s);return Json(vector<Json>{Json(s),treeOutput(b)});'),
    374:('[upperBound, secret]','int n=integer(j[0]);secret=integer(j[1]);if(secret<1||secret>n)abort();return result(lc374::Solution().guessNumber(n));'),
    589:('[nestedTree]','return result(lc589::Solution().preorder(naryInput(j[0])));'),
    590:('[nestedTree]','return result(lc590::Solution().postorder(naryInput(j[0])));'),
}
for k in (235,236):
    SPECIAL[k]=('[tree, firstNodeValue, secondNodeValue]',f'auto a=treeInput<TreeNode>(j[0]);auto p=find(a,integer(j[1])),q=find(a,integer(j[2]));if(!p||!q)abort();auto r=lc{k}::Solution().lowestCommonAncestor(a,p,q);return r?result(r->val):Json();')
SPECIAL[863]=('[tree, targetNodeValue, distance]','auto a=treeInput<TreeNode>(j[0]);auto p=find(a,integer(j[1]));if(!p)abort();return result(lc863::Solution().distanceK(a,p,integer(j[2])));')

# Mutable array answers include the relevant prefix and returned length.
PREFIX={26,27,80,443}

def conversions(params, array, offset=0):
    return ''.join(f'auto arg{i}=decode<{typ}>({array}[{i+offset}]);' for i,(_,typ) in enumerate(params))

def arguments(params):
    return ','.join(f'arg{i}' for i in range(len(params)))

def wrapper(key,label,found):
    if key in SPECIAL:
        desc,code=SPECIAL[key]
        return code,{'format':desc,'special':key}
    if label=='Solution':
        name,ret,params=found[-1]
        args=arguments(params)
        code=f'if(j.items.size()!={len(params)})abort();'+conversions(params,'j')
        code+=f'lc{key}::Solution solution;'
        call=f'solution.{name}({args})'
        if ret=='void':code+=call+';return result(arg0);'
        elif key in PREFIX:
            code+=f'auto n={call};if(n<0||size_t(n)>arg0.size())abort();arg0.resize(n);return Json(vector<Json>{{result(n),result(arg0)}});'
        else:code+='return result('+call+');'
        return code,{'format':'['+', '.join(f'{name}: {typ}' for name,typ in params)+']','parameters':params,'returnType':ret,'resultKind':'prefix' if key in PREFIX else 'mutated' if ret=='void' else 'value'}
    ctor=next((p for name,ret,p in found if name==label),[])
    ops=[(n,r,p) for n,r,p in found if n!=label]
    code='if(j.items.size()!=2||j[0].items.size()!='+str(len(ctor))+')abort();'+conversions(ctor,'j[0]')
    code+=f'lc{key}::{label} object'+('{'+arguments(ctor)+'}' if ctor else '')+';vector<Json> output;'
    code+='for(auto& op:j[1].items){if(op.items.empty())abort();auto name=decode<string>(op[0]);Json answer;'
    for i,(name,ret,params) in enumerate(ops):
        code+=('if' if i==0 else 'else if')+f'(name=="{name}"){{if(op.items.size()!={len(params)+1})abort();'+conversions(params,'op',1)
        call=f'object.{name}({arguments(params)})'
        code+=(call+';' if ret=='void' else 'answer=result('+call+');')+'}'
    code+='else abort();operation(name,op,answer);output.push_back(answer);}return Json(move(output));'
    return code,{'format':'[[constructor arguments], [["operation", arguments…], …]]','constructor':ctor,'operations':{n:p for n,_,p in ops}}

catalog=json.loads((ROOT/'dist'/'catalog.json').read_text(encoding='utf-8'))
fixtures={int(k):json.loads(v) for line in (ROOT/'tools'/'trace-fixtures.txt').read_text(encoding='utf-8-sig').splitlines() if line for k,v in [line.split('|',1)]}
assert set(fixtures)==set(map(int,catalog))
headers=['#include "trace-engine.hpp"','using namespace engine;']
bodies=[];wrappers=[];dispatch=[];metadata={}
for key,q in catalog.items():
    key=int(key);code=q[4].encode();root=parser.parse(code).root_node
    if root.has_error:raise ValueError(f'Unable to parse LC {key}')
    label,found=methods(root)
    source_code=code.decode() if '--plain' in sys.argv else instrument(code,root)
    bodies.append(f'namespace lc{key} {{\n#line 1 "LC-{key}"\n{source_code}\n}}\n')
    body,meta=wrapper(key,label,found)
    wrappers.append(f'__attribute__((noinline)) Json wrap{key}(const Json& j){{{body}}}\n')
    dispatch.append(f'case {key}:return wrap{key}(j);')
    metadata[key]={'input':fixtures[key],**meta}

# No network or file access is exposed to the browser module.
footer='\n#line 1 "runner"\n'+''.join(wrappers)+'''
Json runProblem(int id,const Json& j){switch(id){\n'''+''.join(dispatch)+'''\ndefault:abort();}}
static string output;
extern "C" __attribute__((visibility("default"))) const char* execute(int id,const char* input){
 frames.clear();structure::reset();calls.clear();nextCallId=0;stepCount=0;depth=0;tracing=true;limit=24;
 Json answer=runProblem(id,Parser(input).read());
 output=dump(Json(vector<Json>{answer,Json(move(frames)),Json(double(stepCount)),structureSnapshot()}));return output.c_str();
}
extern "C" __attribute__((visibility("default"))) char* inputBuffer(int size){return static_cast<char*>(malloc(size));}
#ifndef __wasm__
int main(int argc,char**argv){if(argc!=2)return 1;string s;getline(cin,s);cout<<execute(atoi(argv[1]),s.c_str())<<endl;}
#endif
'''
(ROOT/'dist'/('trace-plain.cpp' if '--plain' in sys.argv else 'trace-engine.cpp')).write_text('\n'.join(headers+bodies)+footer,encoding='utf-8')
(ROOT/'public'/'trace-catalog.json').write_text(json.dumps(metadata,separators=(',',':'),ensure_ascii=True),encoding='utf-8')
print(f'Generated {len(metadata)} executable adapters and input examples.')

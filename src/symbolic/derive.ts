import { compile } from '@/math/expr';
import type { Graph, Step } from '@/math/ir';
import { equivalence } from './rational';

export function show(name:string,args:string[]) {
  if(name==='neg') return '(-'+args[0]+')';
  if(['+','-','*','/','^'].includes(name)) return '('+args.join(name)+')';
  return name+'('+args.join(',')+')';
}
export function expressions(graph:Graph) {
  const text:string[]=[];
  for(const t of graph.nodes) text.push(t.op==='x'?'x':t.op==='number'?t.literal:show(t.name,t.args.map(i=>text[i])));
  return text;
}
export function guards(graph:Graph) {
  const text=expressions(graph);
  return graph.domain.map(({at,test,other})=>({
    positive:text[at]+' > 0',nonnegative:text[at]+' ≥ 0',nonzero:text[at]+' ≠ 0',
    unit:'|'+text[at]+'| ≤ 1','real-power':text[at]+' ^ '+text[other??0]+' ∈ ℝ (0^0 excluded)',
    defined:'Dom('+text[at]+')',
  })[test]);
}
// Rules valid at interior points satisfying the original domain and the
// extra derivative constraints. No cancellation removes a constraint.
export function derivative(g:Graph) {
  const text=expressions(g), conditions=guards(g), d:string[]=[],steps:Step[]=[];
  for(const [i,t] of g.nodes.entries()) {
    let result=t.op==='x'?'1':'0',rule='constant';
    if(t.op==='x') rule='identity';
    if(t.op==='call') {
      const [j,k]=t.args,a=text[j],b=text[k],u=d[j],v=d[k];
      rule=t.name;
      switch(t.name){
        case '+':case '-':result=show(t.name,[u,v]);break;
        case 'neg':result='(-'+u+')';break;
        case '*':result='(('+u+'*'+b+')+('+a+'*'+v+'))';break;
        case '/':result='((('+u+'*'+b+')-('+a+'*'+v+'))/('+b+'^2))';break;
        case 'sin':result='(cos('+a+')*'+u+')';break;
        case 'cos':result='(-sin('+a+')*'+u+')';break;
        case 'exp':result='(exp('+a+')*'+u+')';break;
        case 'log':case 'ln':result='('+u+'/'+a+')';break;
        case 'sqrt':conditions.push(a+' > 0');result='('+u+'/(2*sqrt('+a+')))';break;
        case 'pow':case '^':
          if(!/^\d+$/.test(b) || Number(b)>64) return null;
          result=Number(b)===0?'0':Number(b)===1?u:'('+b+'*('+a+'^'+(Number(b)-1)+')*'+u+')';break;
        default:return null;
      }
    }
    if(result.length>960) return null;
    d.push(result);
    steps.push({before:text[i],after:result,conditions:[...conditions],rule,evidence:conditions.length?'conditional':'exact'});
  }
  return {formula:d.at(-1)!,steps,conditions};
}

// Small e-graph. Hash-cons syntax, merge proved identities, then rebuild
// congruence by canonicalizing all child classes. Retain the original guards.
class Classes {
  parent:number[]=[];
  rows:{op:string;args:number[]}[]=[];
  find(x:number):number {return this.parent[x]===x?x:(this.parent[x]=this.find(this.parent[x]));}
  union(a:number,b:number){
    const x=this.find(a),y=this.find(b);
    if(x===y)return false;
    this.parent[y]=x;return true;
  }
  add(g:Graph){
    const ids:number[]=[];
    for(const t of g.nodes) {
      const op=t.op==='number'?t.literal:t.op==='x'?'x':t.name;
      const args=t.op==='call'?t.args.map(i=>ids[i]):[];
      const index=this.parent.length;
      this.rows.push({op,args}); this.parent.push(index); ids.push(index);
    }
    return ids.at(-1)!;
  }
  rebuild(){
    let changed=true;
    while(changed){
      changed=false;
      const seen=new Map<string,number>();
      this.rows.forEach(({op,args},i)=>{
        const key=op+':'+args.map(x=>this.find(x)).join(',');
        if(seen.has(key)) changed=this.union(seen.get(key)!,i)||changed;
        else seen.set(key,i);
      });
    }
  }
}
export function explore(g:Graph,budget=20,known:string[]=[]){
  if(!Number.isInteger(budget)||budget<1||budget>64||g.nodes.length>48) throw new RangeError('rewrite budget');
  const conditions=guards(g),eq=new Classes();
  const source=expressions(g).at(-1)!;
  const seen=new Set([source]);
  const paths=[{source,steps:[] as Step[],cost:source.length,root:eq.add(g)}];
  let exhausted=false;
  outer: for(const path of paths) {
    const graph=compile(path.source).graph,text=expressions(graph);
    for(const [i,t] of graph.nodes.entries()){
      if(t.op!=='call')continue;
      const [a,b]=t.args.map(k=>text[k]);
      const proposals:[string,string][]=[];
      if(t.name==='+'&&b==='0') proposals.push(['+0',a]);
      if(t.name==='+'&&a==='0') proposals.push(['0+',b]);
      if(t.name==='*'&&a==='1') proposals.push(['1×',b]);
      if(t.name==='*'&&b==='1') proposals.push(['×1',a]);
      if(t.name==='*'&&a===b) proposals.push(['square','('+a+'^2)']);
      if(t.name==='+'&&a===b) proposals.push(['double','(2*'+a+')']);
      if(t.name==='/'&&a===b) proposals.push(['cancel','1']);
      if(t.name==='-'&&a===b) proposals.push(['subtract','0']);
      const right=graph.nodes[t.args[1]];
      if(t.name==='*' && right?.op==='call' && right.name==='+'){
        const [u,v]=right.args.map(k=>text[k]);
        proposals.push(['distribute','(('+a+'*'+u+')+('+a+'*'+v+'))']);
      }
      if((t.name==='*'||t.name==='+') && a!==b) proposals.push(['commute',show(t.name,[b,a])]);
      for(const [rule,change] of proposals){
        if(seen.size>=budget){exhausted=true;break outer;}
        // Rebuild by node identity, never by replacing an arbitrary substring.
        const updated:string[]=[];
        graph.nodes.forEach((n,j)=>updated.push(i===j?change:n.op==='call'?show(n.name,n.args.map(k=>updated[k])):text[j]));
        const after=updated.at(-1)!;
        if(seen.has(after)||after.length>256)continue;
        const evidence=equivalence(path.source,after);
        if(evidence==='unknown')continue;
        const next=compile(after).graph;
        if(next.nodes.length>48)continue;
        seen.add(after);
        const root=eq.add(next);
        eq.union(path.root,root);
        const steps=path.steps.concat({before:path.source,after,conditions,rule,evidence:conditions.length?'conditional':evidence});
        const cost=next.nodes.length*2+steps.length+steps.reduce((n,s)=>n+(known.includes(s.rule)?0:2)+Math.abs(s.before.length-s.after.length)/8+(s.rule==='distribute'?3:0),0);
        paths.push({source:after,steps,cost,root});
      }
    }
  }
  eq.rebuild();
  return {paths:paths.map(p=>({...p,root:eq.find(p.root)})).sort((a,b)=>a.cost-b.cost),conditions,exhausted,classes:new Set(eq.parent.map(i=>eq.find(i))).size};
}

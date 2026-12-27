import {topics} from './topics';
import {base} from '@/i18n';
import {pages} from '@/lib/book';
export function insert(html:string,slug:string,en:boolean,prefix:string){
 const item=topics.find(t=>t.slug===slug);
 if(!item)return html;
 const t=(zh:string,english:string)=>en?english:zh;
 const prev=topics.find(p=>p.slug===item.prerequisite);
 const next=topics.find(p=>p.prerequisite===slug);
 const link=(p:typeof prev,title:string)=>p?'<a href="'+base()+(en?'en':'zh-CN')+'/read/'+p.slug+'/#explore">'+title+' · '+t(p.zh,p.en)+'</a>':'';
 const problem=pages.find(p=>p.slug===slug)!.en.questions>0;
 const id=prefix+'explore';
 const at=html.indexOf('id="'+prefix+item.anchor+'"');
 const end=at<0?-1:html.indexOf('</h',at);
 if(end<0)throw Error('Missing lesson anchor '+slug);
 const pos=html.indexOf('>',end)+1;
 const view=[
  '<details class="ms-lesson" id="'+id+'" data-model="'+item.index+'">',
  '<summary>Matsh · '+t(item.zh,item.en)+'</summary>',
  '<p>'+t(item.goal,item.goalEn)+'</p><div class="ms-eq">'+item.original+'</div>',
  '<div class="ms-row"><label>n = <output>3</output> <input type="range" min="1" max="6" step="1" value="3" aria-label="n"></label>',
  '<button data-reset>'+t('重置','Reset')+'</button></div>',
  '<svg role="img" aria-label="'+t(item.zh,item.en)+'"></svg><div class="ms-result" role="status"></div>',
  '<p>'+t(item.condition,item.conditionEn)+'</p>',
  '<ol class="ms-steps"><li hidden>'+item.rule+'</li><li hidden>'+item.after+'</li></ol>',
  '<button data-step>'+t('分步推导','Derive step by step')+'</button>',
  '<form><p><strong>'+t('Matsh 原创练习','Original Matsh exercise')+'</strong> · '+t(item.task,item.taskEn)+'</p>',
  '<div class="ms-row"><label>'+([1,10,17].includes(item.index)?t('实系数多项式，变量 x','Polynomial in x over ℝ'):t('实数 · 绝对容差 10⁻⁷','Real number · absolute tolerance 10⁻⁷'))+' <input required maxlength="128" autocomplete="off"></label>',
  '<button type="submit">'+t('检查','Check')+'</button><button type="button" data-hint>'+t('提示','Hint')+'</button></div>',
  '<div role="status" class="ms-feedback"></div><p hidden data-tip>'+t(item.hint,item.hintEn)+'</p><p hidden data-trap>'+t(item.trap,item.trapEn)+'</p></form>',
  '<nav class="ms-row">'+link(prev,t('先修','Prerequisite'))+link(next,t('延伸','Next')),
  problem?'<a href="#'+prefix+'question-1">'+t('原书习题','Source exercise')+'</a>':'',
  '<a href="#'+prefix+item.anchor+'">'+t('回到正文','Back to text')+'</a></nav>',
  '<noscript>'+t('启用 JavaScript 以探索','Enable JavaScript to explore')+'</noscript></details>'
 ].join('');
 return html.slice(0,pos)+view+html.slice(pos);
}

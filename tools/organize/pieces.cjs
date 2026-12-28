// SPDX-License-Identifier: AGPL-3.0-only
// Turns h(...) calls that were written out in full into the short pieces of app/js/parts.js. Run it on screens still in
// one flat folder (app/js/screens/*.js), before folders.mjs. README.md has the order.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../');
const espree=require(R+'node_modules/espree'),est=require(R+'node_modules/estraverse');
const V=fs.readFileSync(R+'app/js/main.js','utf8').match(/\?v=\w+/)[0];
const files=fs.readdirSync(R+'app/js/screens').filter(f=>f.endsWith('.js'));let tot={};
for(const f of files){
  const p=R+'app/js/screens/'+f;let any=true,used=new Set(),src=fs.readFileSync(p,'utf8');
  if(!/import \{[^}]*\bh\b[^}]*\} from '\.\.\/ui\.js/.test(src))continue;
  while(any){any=false;
    const ast=espree.parse(src,{ecmaVersion:2024,sourceType:'module',range:true});
    const names=new Set();est.traverse(ast,{fallback:'iteration',enter(n){if(n.type==='VariableDeclarator'&&n.id.name)names.add(n.id.name);if(/Function/.test(n.type))n.params.forEach(x=>x.name&&names.add(x.name))}});
    const edits=[];const T=n=>src.slice(...n.range);
    est.traverse(ast,{fallback:'iteration',enter(n){
      if(n.type!=='CallExpression'||n.callee.name!=='h'||n.arguments.length<2)return;
      const [t,a,...k]=n.arguments;if(t.type!=='Literal'||a.type!=='ObjectExpression')return;
      const props=a.properties,only=props.length===1&&props[0].key?.name==='class'&&props[0].value.type==='Literal'?props[0].value.value:null;
      let name=null,args=k.map(T);
      if(t.value==='p'&&only==='muted small')name='fine';
      else if(t.value==='p'&&only==='muted')name='soft';
      else if(t.value==='div'&&only==='row')name='inRow';
      else if(t.value==='div'&&only==='chips wrap')name='chipRow';
      else if(t.value==='section'&&only==='card'&&k[0]?.type==='CallExpression'&&k[0].callee.name==='h'&&k[0].arguments[0].value==='h2'&&k[0].arguments.length===3&&k[0].arguments[1].type==='ObjectExpression'&&!k[0].arguments[1].properties.length&&k[0].arguments[2].type!=='SpreadElement'){name='panel';args=[T(k[0].arguments[2]),...k.slice(1).map(T)]}
      if(!name||names.has(name))return;
      // keep comments: skip when a comment sits between the parts we drop
      const head=src.slice(n.range[0],k[0]?(name==='panel'?k[0].range[1]:k[0].range[0]):n.range[1]);if(/\/\/|\/\*/.test(head.replace(/'[^']*'/g,'')))return;
      const rest=k.length?(name==='panel'?src.slice(k[0].range[1],n.range[1]):src.slice(k[0].range[0],n.range[1])):')';
      edits.push([n.range[0],n.range[1],name+'('+(name==='panel'?args[0]:'')+rest,name]);
    }});
    // outermost first is unsafe: take edits that contain no other edit
    const inner=edits.filter(e=>!edits.some(x=>x!==e&&x[0]>=e[0]&&x[1]<=e[1])).sort((a,b)=>b[0]-a[0]);
    for(const e of inner){src=src.slice(0,e[0])+e[2]+src.slice(e[1]);used.add(e[3]);tot[e[3]]=(tot[e[3]]||0)+1;any=true}
  }
  // the frame: mount(root, rail(go), h('main', {class}, [back button], h('h1', {}, title), ...rest))
  const ast=espree.parse(src,{ecmaVersion:2024,sourceType:'module',range:true});const ed=[];const T=n=>src.slice(...n.range);
  const isH=(n,t)=>n?.type==='CallExpression'&&n.callee.name==='h'&&n.arguments[0]?.value===t;
  est.traverse(ast,{fallback:'iteration',enter(n){
    if(n.type!=='CallExpression'||n.callee.name!=='mount'||n.arguments.length!==3)return;
    const[r,ra,m]=n.arguments;if(T(ra)!=='rail(go)'||!isH(m,'main'))return;
    const at=m.arguments[1];if(at.type!=='ObjectExpression'||at.properties.length!==1||at.properties[0].key.name!=='class')return;
    let k=m.arguments.slice(2),up=null;
    if(k[0]?.type==='CallExpression'&&k[0].callee.name==='btn'&&T(k[0].arguments[2]??k[0])==="'ghost small'"){up=k[0];k=k.slice(1)}
    if(!isH(k[0],'h1')||k[0].arguments.length!==3||k[0].arguments[1].properties?.length)return;
    if(/\/\//.test(src.slice(n.range[0],k[0].range[1])))return;
    const ups=up?(T(up.arguments[0]).match(/^'(?:\u2190|\\u2190) Back'$/)&&T(up.arguments[1])==='back'?'back':T(up)):null;
    const o=[`title: ${T(k[0].arguments[2])}`,`kind: ${T(at.properties[0].value)}`];if(ups)o.push(`up: ${ups==='back'?'backBtn()':ups}`);
    ed.push([n.range[0],n.range[1],`page(${T(r)}, go, { ${o.join(', ')} }`+src.slice(k[0].range[1],m.range[1])]);
    // src.slice ends with the main's own ")" which closes page(
  }});
  for(const e of ed.sort((a,b)=>b[0]-a[0])){src=src.slice(0,e[0])+e[2]+src.slice(e[1]);used.add('page');if(e[2].includes('backBtn()'))used.add('backBtn');tot.page=(tot.page||0)+1}
  if(used.size){const i=src.indexOf('import ');src=src.slice(0,i)+`import { ${[...used].sort().join(', ')} } from '../parts.js${V}';\n`+src.slice(i);fs.writeFileSync(p,src)}
}
console.log(tot);

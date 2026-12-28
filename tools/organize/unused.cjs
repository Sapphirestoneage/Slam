// SPDX-License-Identifier: AGPL-3.0-only
// Takes out the imports of the app that nothing uses. Run it until it says 0.
const {execSync}=require('child_process'),fs=require('fs');process.chdir(require('path').join(__dirname,'../..'));
const run=()=>{let o;try{o=execSync(`npx eslint app/js --rule '{"no-unused-vars":["error",{"args":"none","caughtErrors":"none"}]}' -f json`,{maxBuffer:1e9})}catch(e){o=e.stdout}return JSON.parse(o).flatMap(f=>f.messages.map(m=>({f:f.filePath,...m})))};
let ms=run().filter(m=>m.ruleId==='no-unused-vars');const left=[];let n=0;
for(const m of ms){const name=m.message.match(/'(\w+)'/)[1];let s=fs.readFileSync(m.f,'utf8');
 const re=new RegExp(`(import (?:type )?\\{[^}]*?)(?<![\\w$])${name}(?! as)(?![\\w$]),?([^}]*\\} from)`);const L=s.split('\n');
 const off=L.slice(0,m.line-1).join('\n').length;const im=[...s.matchAll(/^import \{[^}]*\} from '[^']+';\n/gm)].find(x=>x.index<=off+1&&x.index+x[0].length>off+1);
 if(!im){left.push(m.f.split('/app/')[1]+':'+m.line+' '+m.message.slice(0,60));continue}
 let t=im[0].replace(re,(a,b,c)=>b+c);if(/import \{[\s,]*\}/.test(t))t='';s=s.slice(0,im.index)+t+s.slice(im.index+im[0].length);fs.writeFileSync(m.f,s);n++}
console.log(n,'imports removed; other:',left);

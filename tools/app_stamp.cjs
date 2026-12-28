// Stamps every app file link with one version (?v=...), so a phone never mixes old code with new after a publish.
// Run before publishing app/: node tools/app_stamp.cjs   (app/test/budget.test.js checks that every link is stamped)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const APP = path.join(__dirname, '..', 'app');
const walk = d => fs.readdirSync(d).flatMap(f => (fs.statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)]));
const files = walk(APP).filter(f => /\.(js|html|css|json)$/.test(f) && !f.includes(`${path.sep}test${path.sep}`) && !f.endsWith('version.json'));
const strip = s => s.replace(/(\.(?:js|css|json))\?v=[\w]+/g, '$1');
const hash = crypto.createHash('sha1');
for (const f of files.sort()) hash.update(strip(fs.readFileSync(f, 'utf8')));
const v = hash.digest('hex').slice(0, 8);
let changed = 0;
for (const f of files.filter(x => /\.(js|html)$/.test(x))) {
  const before = fs.readFileSync(f, 'utf8');
  const after = strip(before)
    // Not the type imports in comments ({import('../types.js').Plan}): the editor has to find that file.
    .replace(/((?<!\{)(?:from|import)\s*\(?\s*['"]\.{1,2}\/[^'"]+?\.js)(['"])/g, `$1?v=${v}$2`)
    .replace(/((?:src|href)="(?:js\/main\.js|\w+\.css))"/g, `$1?v=${v}"`)
    .replace(/(fetch\('data\/\w+\.json)'/g, `$1?v=${v}'`);
  if (after !== before) { fs.writeFileSync(f, after); changed++; }
}
// The files a first visit needs, named in index.html so the browser fetches them side by side instead of finding
// them one import at a time: everything main.js imports up front, plus the Start screen, plus the questions.
const imports = (file, lazy) => [...strip(fs.readFileSync(file, 'utf8')).matchAll(lazy ? /import\(\s*'(\.[^']+\.js)'/g : /^(?:import|export)[^'"]*?from\s*'(\.[^']+\.js)'/gm)]
  .map(m => path.join(path.dirname(file), m[1]));
const first = new Set();
const reach = file => { if (first.has(file)) return; first.add(file); imports(file).forEach(reach); };
reach(path.join(APP, 'js', 'main.js'));
reach(path.join(APP, 'js', 'screens', 'ask', 'start.js'));
const links = [...first].map(f => path.relative(APP, f).split(path.sep).join('/')).filter(f => f !== 'js/main.js').sort()
  .map(f => `<link rel="modulepreload" href="${f}?v=${v}">`);
links.push(`<link rel="preload" as="fetch" crossorigin href="data/questions.json?v=${v}">`);
const page = path.join(APP, 'index.html'), html = fs.readFileSync(page, 'utf8');
const block = /<!-- preload: written by tools\/app_stamp\.cjs -->[\s\S]*?<!-- \/preload -->/;
if (!block.test(html)) throw new Error('app/index.html: the preload block is missing');
fs.writeFileSync(page, html.replace(block, `<!-- preload: written by tools/app_stamp.cjs -->\n${links.join('\n')}\n<!-- /preload -->`));
fs.writeFileSync(path.join(APP, 'version.json'), JSON.stringify({ v }) + '\n');
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'csp.mjs')], { stdio: 'inherit' }); // the page's content security policy
console.log(`app version ${v}: ${changed} files stamped, ${links.length} files named for the first screen`);

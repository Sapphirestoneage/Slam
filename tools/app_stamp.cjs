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
fs.writeFileSync(path.join(APP, 'version.json'), JSON.stringify({ v }) + '\n');
console.log(`app version ${v}: ${changed} files stamped`);

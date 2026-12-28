import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const rev=JSON.parse(readFileSync('dist/revision.json'));
const manifest=readdirSync('dist/_astro').filter(f=>/\.(?:js|css|woff2?|ttf)$/.test(f)).sort().map(f=>'_astro/'+f);
const code=readFileSync('scripts/universalia/reader-sw.js','utf8').replaceAll('\r\n','\n');
writeFileSync('dist/reader-sw.js','const revision='+JSON.stringify(rev.sha)+', assets='+JSON.stringify(manifest)+';\n'+code);

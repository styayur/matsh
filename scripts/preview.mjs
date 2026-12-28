// Loopback-only Pages emulator. Expose only files produced in dist, with
// directory redirects, query preservation, and the real 404 document.
import { createServer } from 'node:http';
import { createReadStream, readdirSync } from 'node:fs';
import { extname } from 'node:path';

const types = {'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.js':'text/javascript', '.css':'text/css', '.html':'text/html; charset=utf-8',
  '.svg':'image/svg+xml', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf',
  '.json':'application/json', '.txt':'text/plain; charset=utf-8', '.wasm':'application/wasm'};
const files = new Map();
for (const file of readdirSync('dist',{recursive:true,withFileTypes:true})) {
  if (!file.isFile()) continue;
  const path = file.parentPath.replaceAll('\\','/')+'/'+file.name;
  files.set('/matsh/'+path.slice('dist/'.length),path);
}
const server = createServer((req,res)=>{
  if (!req.url.startsWith('/') || req.url.startsWith('//')) return res.writeHead(400).end();
  const {pathname, search} = new URL('http://localhost'+req.url);
  if (!pathname.endsWith('/') && files.has(pathname+'/index.html')) {
    res.writeHead(301,{location:pathname+'/'+search}).end();
    return;
  }
  const file = files.get(pathname.endsWith('/') ? pathname+'index.html' : pathname);
  const target = file || 'dist/404.html';
  res.writeHead(file?200:404, {'Content-Type':types[extname(target)] || 'application/octet-stream'});
  createReadStream(target).on('error',()=>res.destroy()).pipe(res);
});
const arg = process.argv.indexOf('--port');
server.listen(arg<0 ? 4321 : Number(process.argv[arg+1]), '127.0.0.1');
export default server;

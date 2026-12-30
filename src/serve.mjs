import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const allowed=new Map([
  ['/','index.html'],['/index.html','index.html'],['/evidence.html','evidence.html'],['/assets/docket.css','assets/docket.css'],
  ['/assets/verity.css','assets/verity.css'],['/assets/verity-mark.svg','assets/verity-mark.svg'],
  ['/src/ui.mjs','src/ui.mjs'],['/src/core.mjs','src/core.mjs'],['/src/cases.mjs','src/cases.mjs'],
  ['/src/public-guard-ui.mjs','src/public-guard-ui.mjs'],['/evidence/guard-digests.json','evidence/guard-digests.json'],['/guards/corpus.json','guards/corpus.json'],['/guards/targets.json','guards/targets.json'],['/guards/residual-corpus.json','guards/residual-corpus.json'],['/guards/programs/match-true.rho','guards/programs/match-true.rho'],['/guards/programs/match-false.rho','guards/programs/match-false.rho'],['/guards/programs/capture-match-equal.rho','guards/programs/capture-match-equal.rho'],['/guards/programs/capture-match-unequal.rho','guards/programs/capture-match-unequal.rho'],['/guards/programs/receive-true.rho','guards/programs/receive-true.rho'],['/guards/programs/receive-retain.rho','guards/programs/receive-retain.rho'],['/guards/programs/capture-receive-equal.rho','guards/programs/capture-receive-equal.rho'],['/guards/programs/contains-control.rho','guards/programs/contains-control.rho'],['/guards/programs/concat-control.rho','guards/programs/concat-control.rho'],['/guards/programs/contains-guard.rho','guards/programs/contains-guard.rho'],['/guards/programs/concat-guard.rho','guards/programs/concat-guard.rho'],['/guards/residual-programs/no-consumer.rho','guards/residual-programs/no-consumer.rho'],['/guards/residual-programs/literal-equal.rho','guards/residual-programs/literal-equal.rho'],['/docs/public-export-method.md','docs/public-export-method.md'],['/tools/public-export-verify.mjs','tools/public-export-verify.mjs'],
  ['/src/runtime-ui.mjs','src/runtime-ui.mjs'],['/src/runtime-evidence.mjs','src/runtime-evidence.mjs'],['/generated/docket.json','generated/docket.json'],['/src/main.mjs','src/main.mjs'],['/src/docket.mjs','src/docket.mjs'],['/src/docket-render.mjs','src/docket-render.mjs'],['/src/experiment.mjs','src/experiment.mjs'],['/src/matcher.mjs','src/matcher.mjs'],['/src/rholo-translate.mjs','src/rholo-translate.mjs']
]);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',mjs:'text/javascript; charset=utf-8',json:'application/json; charset=utf-8',rho:'text/plain; charset=utf-8',md:'text/plain; charset=utf-8'};
export function createPreviewServer() {
  return createServer((req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    if(req.method!=='GET' && req.method!=='HEAD') {res.writeHead(405,{'Allow':'GET, HEAD'}).end();return;}
    const path=(req.url??'').split('?')[0];
    const file=allowed.get(path.startsWith('/rho-verity/')?path.slice('/rho-verity'.length):path);
    if(!file){res.writeHead(404).end('Not found');return;}
    try {const bytes=readFileSync(resolve(root,file));res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)],'Content-Length':bytes.length});res.end(req.method==='HEAD'?undefined:bytes);}
    catch {res.writeHead(503).end('Preview not ready');}
  });
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT??8889);
  if(!Number.isInteger(port)||port<1||port>65535) throw Error('Invalid PORT');
  const server=createPreviewServer();
  server.listen(port,'127.0.0.1',()=>console.log('Rho Verity local preview: http://127.0.0.1:'+port+'/'));
}

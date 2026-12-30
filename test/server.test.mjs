import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewServer } from '../src/serve.mjs';
test('private preview serves only the application allowlist',async()=>{
  const server=createPreviewServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  try {
    let r=await fetch(base+'/');assert.equal(r.status,200);assert.match(await r.text(),/Rho Verity/);
    r=await fetch(base+'/src/core.mjs');assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/javascript/);
    for(const path of ['/evidence.html','/assets/docket.css','/rho-verity/index.html','/rho-verity/evidence.html','/rho-verity/generated/docket.json','/rho-verity/src/main.mjs','/src/public-guard-ui.mjs','/evidence/guard-digests.json','/guards/corpus.json','/guards/targets.json','/guards/residual-corpus.json','/guards/programs/match-true.rho','/docs/public-export-method.md','/tools/public-export-verify.mjs'])assert.equal((await fetch(base+path)).status,200,path);
    for(const path of ['/.git/config','/evidence/reference-run.json','/README.md','/src/ledger.mjs','/foo','/%2e%2e/.git/config']) {
      assert.equal((await fetch(base+path)).status,404,path);
    }
    assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
  } finally {await new Promise(resolve=>server.close(resolve));}
});

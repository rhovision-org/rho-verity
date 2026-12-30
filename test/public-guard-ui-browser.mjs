/** Browser integration test. Node >=22, installed Chromium, no npm dependencies. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createPreviewServer } from '../src/serve.mjs';
import { createServer } from 'node:http';
import { inspectRecord } from '../src/runtime-ui.mjs';
import { RUNTIME_COMPARISON, RUNTIME_RUN } from '../src/runtime-evidence.mjs';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(fn, description, ms=20000) {
  const end=Date.now()+ms; let last;
  while(Date.now()<end) { try { if(await fn())return; } catch(err){last=err;} await pause(100); }
  throw Error(description+(last?': '+last.message:''));
}
let mode='actual';
const application=createPreviewServer(),handler=application.listeners('request')[0];
const server=createServer(async(req,res)=>{
  if(mode==='mutated'&&req.url==='/evidence/guard-digests.json'){
    const b=Buffer.from(await readFile(new URL('../evidence/guard-digests.json',import.meta.url)));b[0]^=1;
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(b);
  }else if(mode==='source'&&req.url==='/guards/programs/match-true.rho'){
    res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('altered source');
  }else handler(req,res);
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const profile=await mkdtemp(join(tmpdir(),'rho-verity-browser-'));
let browser,ws;
const pending=new Map(),errors=[]; let serial=0;
function cdp(method,params={}) {
  return new Promise((resolve,reject)=>{
    const id=++serial;
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},15000);
    pending.set(id,{resolve:result=>{clearTimeout(timer);resolve(result);},reject:err=>{clearTimeout(timer);reject(err);}});
    ws.send(JSON.stringify({id,method,params}));
  });
}
async function run(expression){
  const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
  return r.result.value;
}
async function shot(name){
  if(!process.env.SHOTS)return;
  await mkdir(process.env.SHOTS,{recursive:true});
  const result=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  await writeFile(join(process.env.SHOTS,name+'.png'),Buffer.from(result.data,'base64'));
}
async function noOverflow(label){
  assert.ok(await run('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'horizontal overflow '+label);
}
try {
  let launchError;
  browser=spawn(process.env.CHROMIUM??'chromium-browser',[
    '--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'about:blank'
  ],{stdio:'ignore'});
  browser.once('error',err=>{launchError=err;});
  let devPort;
  await waitFor(async()=>{
    if(launchError)throw launchError;
    devPort=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];
    return !!devPort;
  },'Chromium startup');
  const pages=await(await fetch('http://127.0.0.1:'+devPort+'/json/list')).json();
  const page=pages.find(p=>p.type==='page');
  assert.ok(page?.webSocketDebuggerUrl);
  ws=new WebSocket(page.webSocketDebuggerUrl);
  ws.addEventListener('message',({data})=>{
    const m=JSON.parse(data);
    if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(p)m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}
    else if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
  });
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  await cdp('Page.enable');await cdp('Runtime.enable');

  for(const width of [320,768,1440]){
    errors.length=0;
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    mode='actual';await cdp('Page.navigate',{url:base+'?mode='+mode+'&width='+width+'#guards'});
    await waitFor(()=>run('document.querySelector("#guard-public-status")?.textContent==="18 DISCLOSED FILES MATCH"'),'public projection '+width);
    assert.ok(await run('!document.querySelector("#guard-public-results").hidden && document.querySelector("#guard-public-pending").hidden'));
    assert.equal(await run('document.querySelectorAll(".guard-public-row").length'),11);
    assert.ok(await run('!document.querySelector("#guards").hidden && document.querySelector("#atlas").hidden && !document.querySelector("#guard-stage-evidence").open && !document.querySelector("#guard-boundary-detail").open'));
    assert.ok(await run('document.querySelector("#guard-stage-census").getBoundingClientRect().top<900'));
    await shot('verity-guard-primary-'+width);
    await run("document.querySelector('#guard-stage-evidence summary').click();true");
    assert.ok(await run('document.querySelector("#guard-stage-evidence").open && document.querySelector("#guard-stage-provenance").getBoundingClientRect().height>0'));
    await shot('verity-guard-technical-'+width);
    await run("document.querySelector('#guard-stage-evidence summary').click();true");
    assert.equal(await run('document.querySelectorAll(".guard-stage[aria-pressed=true]").length'),1);
    assert.deepEqual(await run('Array.from(document.querySelectorAll("#guard-stage-census strong"),e=>e.textContent)'),['8','2','1','0']);
    await run("document.querySelector('#guard-public-filter').value='refusal';document.querySelector('#guard-public-filter').dispatchEvent(new Event('change',{bubbles:true}));true");
    assert.equal(await run('document.querySelectorAll(".guard-public-row").length'),2);
    await run("document.querySelector('.guard-public-row summary').click();true");
    assert.ok(await run('document.querySelector(".guard-public-row").open && document.querySelector(".guard-public-row").textContent.includes("No runtime execution reported")'));
    for(const stage of ['originalResidualStudy','strictConfirmation','strictV2']){
      await run('document.querySelector("[data-stage='+stage+']").click();true');
      assert.equal(await run('document.querySelectorAll(".guard-public-row").length'),3);
      await run('document.querySelectorAll(".guard-public-row").forEach(d=>d.open=true);true');
      assert.ok(await run('document.querySelector("#guard-stage-heading").textContent.includes("Candidate")||document.querySelector("#guard-stage-heading").textContent.includes("No residual advantage")'));
      if(stage==='strictV2')assert.ok(await run('document.querySelector("#guard-stage-provenance").textContent.includes("Withheld archive SHA-256")'));
      await noOverflow('stage '+stage+' '+width);
    }
    assert.ok(await run('Array.from(document.querySelectorAll("#guards a")).every(a=>a.protocol==="https:"||a.origin===location.origin)'));
    assert.ok(await run('Array.from(document.querySelectorAll("#guards a")).every(a=>!a.pathname.includes("guard-review")&&!a.pathname.includes("residual-study")&&!a.pathname.includes(".stdout"))'));
    await run("document.querySelector('#guards').scrollIntoView();true");await shot('verity-public-guard-'+width);
    for(const mutation of ['mutated','source']){
      mode=mutation;await cdp('Page.navigate',{url:base+'?mode='+mode+'&width='+width+'#guards'});
      await waitFor(()=>run('document.querySelector("#guard-public-status")?.textContent==="DISCLOSED BYTES NOT VERIFIED"'),'invalid withheld '+mutation+' '+width);
      assert.ok(await run('document.querySelector("#guard-public-results").hidden && !document.querySelector("#guard-public-pending").hidden'));
    }
    assert.deepEqual(errors,[],'browser exceptions '+width);
    console.log('PASS '+width+'px: public projection / primary filter / refusal detail / residual stages / source pins / invalid bytes withheld / no overflow');
  }
} finally {
  ws?.close();browser?.kill('SIGTERM');
  await new Promise(resolve=>server.close(resolve));
  await pause(250);
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}

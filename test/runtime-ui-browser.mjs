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
// Synthetic records exercise the renderer only, not actual runtime evidence.
const syntheticRun={url:'https://github.com/example/test/actions/runs/123',headSha:'1'.repeat(40)};
const syntheticComparison={
  schema:'rho-verity/runtime-comparison/v1',scope:'plain-rholang-common-subset',corpusSha256:'2'.repeat(64),
  provenance:[{engine:'rholo',repository:'example/rholo-test',revision:'a'.repeat(40),binarySha256:'b'.repeat(64)},
    {engine:'f1r3fly',repository:'example/f1r3fly-test',revision:'c'.repeat(40),binarySha256:'d'.repeat(64)}],
  rows:Array.from({length:12},(_,i)=>{
    const k=['observed-agreement','observed-difference','inconclusive','not-comparable'][i%4];
    const a=i===4?'observed-negative':'observed-pass';
    const b=k==='observed-agreement'?a:k==='observed-difference'?'observed-negative':k==='inconclusive'?'inconclusive':'observed-pass';
    return {id:'synthetic-'+(i+1),programSha256:'e'.repeat(64),results:{rholo:{kind:a,reason:'TEST ONLY',markers:['SYNTHETIC']},f1r3fly:{kind:b,reason:'TEST ONLY'}},comparison:{kind:k,reason:'TEST ONLY'}};
  }),
  summary:{'observed-agreement':3,'observed-difference':3,'inconclusive':3,'not-comparable':3}
};
assert.equal(inspectRecord(syntheticComparison,syntheticRun).state,'recorded');
assert.equal(inspectRecord({...syntheticComparison,summary:{...syntheticComparison.summary,'observed-agreement':99}},syntheticRun).state,'invalid');
assert.equal(inspectRecord(syntheticComparison,{...syntheticRun,url:'javascript:alert(1)'}).state,'invalid');
assert.equal(inspectRecord(null,null).state,'pending');
let mode='pending';
const application=createPreviewServer();
const handler=application.listeners('request')[0];
const server=createServer((req,res)=>{
  if(req.url==='/src/runtime-evidence.mjs' && mode!=='actual'){
    const c=mode==='pending'?null:mode==='invalid'?{...syntheticComparison,summary:{}}:syntheticComparison;
    const r=mode==='pending'?null:syntheticRun;
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
    res.end('export const RUNTIME_COMPARISON='+JSON.stringify(c)+';export const RUNTIME_RUN='+JSON.stringify(r)+';');
  } else handler(req,res);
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
    mode='pending';
    await cdp('Page.navigate',{url:base+'?mode='+mode+'&width='+width+'#runtime'});
    await waitFor(()=>run('document.querySelectorAll(".case-item").length>0 && document.querySelector("#runtime-status")?.textContent==="PENDING VERIFIED RUNS"'),'pending rendered '+width);
    assert.ok(await run('document.querySelector("#runtime-results").hidden && !document.querySelector("#runtime-pending").hidden'));
    assert.equal(await run('document.querySelector("#runtime-count").textContent'),'—');
    assert.match(await run('document.querySelector("#runtime").textContent'),/Native where guards/);
    await run("document.querySelector('#runtime').scrollIntoView();true");
    await noOverflow('pending '+width);await shot('verity-runtime-pending-'+width);
    mode='recorded';
    await cdp('Page.navigate',{url:base+'?mode='+mode+'&width='+width+'#runtime'});
    await waitFor(()=>run('document.querySelector("#runtime-status")?.textContent==="PINNED RUN RECORD"'),'synthetic record rendered '+width);
    assert.ok(await run('!document.querySelector("#runtime-results").hidden && document.querySelector("#runtime-pending").hidden'));
    assert.equal(await run('document.querySelector("#runtime-count").textContent'),'12');
    assert.ok(await run('!document.querySelector("#runtime").hidden && document.querySelector("#atlas").hidden && !document.querySelector("#runtime-evidence-detail").open'));
    await run("document.querySelector('#runtime-evidence-detail summary').click();true");
    assert.ok(await run('document.querySelector("#runtime-evidence-detail").open'));
    assert.equal(await run('document.querySelectorAll(".runtime-row").length'),12);
    assert.equal(await run('document.querySelector("#runtime-head").textContent'),'1'.repeat(40));
    assert.match(await run('document.querySelector("#runtime-corpus").textContent'),new RegExp('2'.repeat(64)));
    assert.match(await run('document.querySelector("#runtime-provenance").textContent'),new RegExp('b'.repeat(64)));
    assert.equal(await run('document.querySelectorAll("#runtime-provenance a[href*=commit]").length'),2);
    assert.ok(await run('Array.from(document.querySelectorAll("#runtime-results a")).every(a=>a.protocol==="https:"&&a.rel.includes("noopener"))'));
    assert.deepEqual(await run('Array.from(document.querySelectorAll("#runtime-summary strong"),e=>e.textContent)'),['3','3','3','3']);
    await run("document.querySelector('#runtime-filter').value='observed-difference';document.querySelector('#runtime-filter').dispatchEvent(new Event('change',{bubbles:true}));true");
    assert.equal(await run('document.querySelectorAll(".runtime-row").length'),3);
    await run("document.querySelector('.runtime-row summary').click();true");
    assert.ok(await run('document.querySelector(".runtime-row").open && document.querySelector(".runtime-row-body").textContent.includes("TEST ONLY")'));
    await noOverflow('recorded '+width);
    mode='invalid';
    await cdp('Page.navigate',{url:base+'?mode='+mode+'&width='+width+'#runtime'});
    await waitFor(()=>run('document.querySelector("#runtime-status")?.textContent==="EVIDENCE INCOMPLETE"'),'invalid record withheld '+width);
    assert.ok(await run('document.querySelector("#runtime-results").hidden && !document.querySelector("#runtime-pending").hidden'));
    mode='actual';
    await cdp('Page.navigate',{url:base+'?mode='+mode+'&width='+width+'#runtime'});
    await waitFor(()=>run('document.querySelector("#runtime-status")?.textContent==="PINNED RUN RECORD"'),'published record rendered '+width);
    assert.equal(await run('document.querySelector("#runtime-head").textContent'),RUNTIME_RUN.headSha);
    assert.equal(await run('document.querySelectorAll(".runtime-row").length'),RUNTIME_COMPARISON.rows.length);
    assert.deepEqual(await run('Array.from(document.querySelectorAll("#runtime-summary strong"),e=>e.textContent)'),['12','0','0','0']);
    await run("document.querySelector('#runtime').scrollIntoView();true");
    await noOverflow('actual '+width);await shot('verity-runtime-recorded-'+width);
    assert.deepEqual(errors,[],'browser exceptions '+width);
    console.log('PASS '+width+'px: pending / synthetic and actual record / source pins / census / filter / detail / invalid record / no overflow');
  }
} finally {
  ws?.close();browser?.kill('SIGTERM');
  await new Promise(resolve=>server.close(resolve));
  await pause(250);
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}

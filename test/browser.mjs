/** Browser integration test. Node >=22, installed Chromium, no npm dependencies. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createPreviewServer } from '../src/serve.mjs';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CASES } from '../src/cases.mjs';
const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(fn, description, ms=20000) {
  const end=Date.now()+ms; let last;
  while(Date.now()<end) { try { if(await fn())return; } catch(err){last=err;} await pause(100); }
  throw Error(description+(last?': '+last.message:''));
}
const server=createPreviewServer();
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/rho-verity/';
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
  const reportCount=CASES.filter(c=>c.observations?.length).length;
  const obsCount=CASES.reduce((n,c)=>n+(c.observations?.length??0),0);
  for(const width of [320,768,1440]){
    errors.length=0;
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
    await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await cdp('Page.navigate',{url:base});
    await waitFor(()=>run('document.querySelectorAll(".case-item").length==='+CASES.length),'corpus loaded '+width);
    assert.equal(await run('document.querySelector("#case-count").textContent'),String(CASES.length));
    assert.equal(await run('document.querySelector("#observation-count").textContent'),String(obsCount));
    assert.equal(await run('document.querySelector("#verified-count").textContent'),CASES.length+' / '+CASES.length);
    assert.equal(await run('document.querySelectorAll("#case-list button[aria-pressed=true]").length'),1);
    assert.ok(await run('!document.querySelector("#atlas").hidden && document.querySelector("#guards").hidden && document.querySelector("nav a[aria-current=page]").getAttribute("href")==="#atlas"'));
    assert.ok(await run('document.querySelector(".hero-desc").textContent.includes("not 73 successful tests")'));
    assert.equal(await run(`document.querySelector('nav a[href="./evidence.html"]').href`),base+'evidence.html');
    assert.match(await run('document.querySelector(".credit").textContent'),/Aria Fani/);
    await shot('verity-home-'+width);
    assert.match(await run('document.querySelector("#observations-list").textContent'),/No upstream observation/);
    await noOverflow('overview '+width);
    await shot('verity-overview-'+width);
    // Filter reported cases and inspect a known reported mismatch.
    await run("document.querySelector('#case-filter').value='reported';document.querySelector('#case-filter').dispatchEvent(new Event('change',{bubbles:true}));true");
    assert.equal(await run('document.querySelectorAll(".case-item").length'),reportCount);
    await run("document.querySelector('[data-case=report-contains]').click();true");
    assert.equal(await run('document.querySelector("#reference-kind").textContent'),'Holds');
    assert.match(await run('document.querySelector("#observations-list").textContent'),/Does not hold/);
    assert.ok(await run('Array.from(document.querySelectorAll("#observations-list .source-link")).every(a=>a.protocol==="https:"&&a.rel.includes("noopener"))'));
    assert.equal(await run('document.querySelector("[data-case=report-contains]").getAttribute("aria-pressed")'),'true');
    await run("document.querySelector('#atlas').scrollIntoView();true");
    await noOverflow('reported detail '+width);
    await shot('verity-atlas-'+width);
    // Search selection, zero result handling, and reset.
    await run("document.querySelector('#case-search').value='not-a-real-case';document.querySelector('#case-search').dispatchEvent(new Event('input',{bubbles:true}));true");
    assert.equal(await run('document.querySelectorAll(".case-item").length'),0);
    assert.ok(await run('!document.querySelector("#empty-list").hidden&&document.querySelector("#case-detail").hidden'));
    await run("document.querySelector('#case-search').value='report-contains';document.querySelector('#case-search').dispatchEvent(new Event('input',{bubbles:true}));true");
    assert.equal(await run('document.querySelectorAll(".case-item").length'),1);
    // Test a valid prefilled experiment, edit invalidation, parse refusal and undecided.
    await run("document.querySelector('#experiment-link').click();document.querySelector('#experiment-form').requestSubmit();true");
    assert.equal(await run('document.querySelector("#experiment-kind").textContent'),'Holds');
    await waitFor(()=>run('!document.querySelector("#experiment").hidden && document.querySelector("#atlas").hidden'),'experiment focus '+width);
    assert.ok(await run('!document.querySelector("#export-receipt").disabled'));
    await run("document.querySelector('#expression').value='{';document.querySelector('#expression').dispatchEvent(new Event('input',{bubbles:true}));true");
    assert.ok(await run('document.querySelector("#export-receipt").disabled'));
    await run("document.querySelector('#experiment-form').requestSubmit();true");
    assert.equal(await run('document.querySelector("#experiment-kind").textContent'),'Invalid input');
    assert.ok(await run('document.querySelector("#export-receipt").disabled'));
    await run("document.querySelector('#expression').value=JSON.stringify({op:'sealed',condition:{op:'lit',value:true}});document.querySelector('#environment').value='{}';document.querySelector('#expression').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#experiment-form').requestSubmit();true");
    assert.equal(await run('document.querySelector("#experiment-kind").textContent'),'Undecided');
    assert.equal(await run('document.querySelector("#receipt-source").textContent'),'Custom expression');
    assert.match(await run('document.querySelector(".receipt-meta").textContent'),/Not tested/);
    // Record the actual generated Blob and inspect its contents; suppress physical download.
    await run("window.savedReceipt=null;URL.createObjectURL=(blob)=>{window.savedReceipt=blob.text();return 'blob:invalid';};HTMLAnchorElement.prototype.click=()=>{};document.querySelector('#export-receipt').click();true");
    const receipt=JSON.parse(await run('window.savedReceipt'));
    assert.equal(receipt.evidence,'local-reference-model');
    assert.equal(receipt.runtimeVerification,'not-tested');
    assert.equal(receipt.origin.kind,'custom');
    assert.equal(receipt.outcome.kind,'undecided');
    await run("document.querySelector('#experiment').scrollIntoView();true");
    await noOverflow('experiment '+width);
    await shot('verity-experiment-'+width);
    // Reset and verify false is not undecided.
    await run("document.querySelector('#reset-editor').click();document.querySelector('#expression').value=JSON.stringify({op:'lit',value:false});document.querySelector('#expression').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#experiment-form').requestSubmit();true");
    assert.equal(await run('document.querySelector("#experiment-kind").textContent'),'Does not hold');
    assert.deepEqual(errors,[],'browser exceptions '+width);
    console.log('PASS '+width+'px: corpus / out-of-scope labels / filter / search / parse / valid / unknown / false / receipt / no overflow');
  }
} finally {
  ws?.close();browser?.kill('SIGTERM');
  await new Promise(resolve=>server.close(resolve));
  await pause(250);
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}

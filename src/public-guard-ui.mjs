/** Public projection viewer: byte checks are not authentication of withheld evidence. */
const RECORD='evidence/guard-digests.json';
const RECORD_SHA='a15ed7d29a8fb5cbe72d2d663a1d9eb6fdd1181de95481ed6969df506d918361';
const BASELINE='7d8e581a90f2db136f02eec6ac374c894dfbaa9e';
const GUARDS=['match-true','match-false','capture-match-equal','capture-match-unequal','receive-true','receive-retain','capture-receive-equal','contains-control','concat-control','contains-guard','concat-guard'];
const RESIDUAL=['no-consumer','literal-equal','capture-target'];
const FILES=['guards/corpus.json','guards/targets.json','guards/residual-corpus.json',
  ...GUARDS.map(id=>'guards/programs/'+id+'.rho'),'guards/residual-programs/no-consumer.rho',
  'guards/residual-programs/literal-equal.rho','docs/public-export-method.md','tools/public-export-verify.mjs'];
const pins=Object.freeze({
  'f1-master':{name:'F1R3FLY master',repository:'F1R3FLY-io/f1r3node-rust',revision:'49961f44dcf23d65d7510c17d9fd5e75ffbfa149'},
  'f1-canary':{name:'F1R3FLY ca-canary',repository:'F1R3FLY-io/f1r3node-rust',revision:'b7294a208bdeef786ddf216c4f9dc4ebb0a4d5d5'},
  'rholo-translated':{name:'Rholo via J2rho',repository:'rhovision-org/rholo',revision:'54bcb4c041f63dd7fbd5042de56acbf610bf3f8d'}
});
const stages=Object.freeze({
  guardStudy:{title:'What matched, and what did not',subtitle:'11 TESTS / 3 EXECUTION PATHS',description:'Eight tests matched across all three paths. Two native tests reported negative results while the translator refused their constructs. One test remains inconclusive on both native paths. The translated path executes the translator output, not native guard syntax.',table:'primary'},
  originalResidualStudy:{title:'The first storage check was inconclusive',subtitle:'2 CONTROL TESTS + 1 TARGET / 2 PATHS',description:'The original study did not establish whether the captured-equality target consumed the messages. Later reports do not change this original result.',table:'original'},
  strictConfirmation:{title:'Both native paths reportedly retained the messages',subtitle:'HISTORICAL STRICT V1 / 2 PATHS',description:'The strict storage classifier reports both matched controls passed and the target retained both messages. The earlier classifier remains inconclusive; only one local target is implicated.',table:'strict'},
  strictV2:{title:'A separate repetition reported the same distinction',subtitle:'PROSPECTIVE STRICT V2 / 2 PATHS',description:'Both native controls reportedly passed and the target retained the two messages. The same source had earlier reported its completion marker via Rholo and J2rho. This is not a broad comparison, and the withheld outputs cannot be replayed here.',table:'strict'}
});
const outcomes=Object.freeze({
  'observed-pass':'Reported expected marker',
  'observed-negative':'Reported negative marker',
  'inconclusive':'Inconclusive',
  'translation-refused':'Translator refused',
  'translation-inconclusive':'Translation inconclusive',
  'observed-residual-control':'Reported retained-send control',
  'observed-consumption-control':'Reported consumption control',
  'observed-missed-consumption':'Reported missed consumption',
  'observed-complete-consumption':'Reported complete consumption',
  'confirmed-local-missed-consumption':'Reported local missed-consumption gate',
  'confirmed-local-complete-consumption':'Reported local complete-consumption gate'
});
const dispositions=Object.freeze({
  'candidate-diagnostic-advantage-only':'Candidate diagnostic difference only',
  'candidate-translated-advantage':'Candidate translated-execution advantage',
  'no-current-branch-advantage-demonstrated':'No current-branch advantage demonstrated',
  'no-residual-advantage-established':'No residual advantage established',
  'candidate-bounded-translated-execution-advantage':'Candidate local translated-path difference'
});
const residualNames={'no-consumer':'No-consumer control','literal-equal':'Literal-equality control','capture-target':'Captured-equality target'};
const nativeKinds=['observed-pass','observed-negative','inconclusive'];
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const isHash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const hashFields=(o,...keys)=>keys.every(k=>isHash(o[k]));
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const fixturePath=(id,primary)=>primary?'guards/programs/'+id+'.rho':id==='capture-target'?'guards/programs/capture-receive-equal.rho':'guards/residual-programs/'+id+'.rho';
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');

// Portable SHA-256 fallback for non-secure local previews. This checks only available bytes.
export function sha256Portable(bytes){
  const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const n=bytes.length,padded=new Uint8Array(Math.ceil((n+9)/64)*64);padded.set(bytes);padded[n]=128;
  const view=new DataView(padded.buffer);view.setUint32(padded.length-8,Math.floor(n/0x20000000));view.setUint32(padded.length-4,(n*8)>>>0);
  const rotate=(x,s)=>(x>>>s)|(x<<(32-s)),w=new Uint32Array(64);
  for(let off=0;off<padded.length;off+=64){
    for(let i=0;i<16;i++)w[i]=view.getUint32(off+i*4);
    for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(rotate(a,7)^rotate(a,18)^(a>>>3))+w[i-7]+(rotate(b,17)^rotate(b,19)^(b>>>10)))>>>0;}
    let [a,b,c,d,e,f,g,j]=h;
    for(let i=0;i<64;i++){const t1=(j+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0,t2=((rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c)))>>>0;j=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
    [a,b,c,d,e,f,g,j].forEach((v,i)=>{h[i]=(h[i]+v)>>>0;});
  }
  return h.map(v=>v.toString(16).padStart(8,'0')).join('');
}
export async function digest(bytes){
  if(globalThis.crypto?.subtle){try{return hex(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)));}catch{/* fallback uses identical SHA-256 */}}
  return sha256Portable(bytes);
}
const decode=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
export function inspectProjection(r,sourceHashes){
  try{
    assert(r?.schema==='rho-verity/public-digest-projection/v2'&&r.publicBaseline===BASELINE&&r.releaseAuthorized===false,'projection boundary');
    assert(r.scope==='Reported private local results; withheld raw and generated bytes are digest commitments, not publicly verified observations','projection scope');
    assert(Array.isArray(r.sourceFiles)&&same(r.sourceFiles.map(x=>x.path),FILES),'source inventory');
    assert(r.sourceFiles.every(x=>isHash(x.sha256)&&sourceHashes.get(x.path)===x.sha256),'source digest mismatch');
    for(const [key,stage] of Object.entries(stages)){
      const s=r[key],ids=key==='guardStudy'?GUARDS:RESIDUAL,engines=key==='guardStudy'?Object.keys(pins):Object.keys(pins).slice(0,2);
      assert(s&&hashFields(s,'corpusSha256','comparisonSha256')&&Object.hasOwn(dispositions,s.disposition),'stage shape');
      assert(s.corpusSha256===sourceHashes.get(key==='guardStudy'?'guards/corpus.json':'guards/residual-corpus.json'),'corpus digest');
      assert(Array.isArray(s.lanes)&&same(s.lanes.map(x=>x.engine),engines),'lane census');
      if(key==='strictV2')assert(isHash(s.privateCustodyManifestSha256),'custody digest');
      for(const lane of s.lanes){
        const p=pins[lane.engine];assert(lane.repository===p.repository&&lane.revision===p.revision&&hashFields(lane,'binarySha256','receiptSha256'),'source pin');
        if(key==='strictV2')assert(isHash(lane.privateArchiveSha256),'archive commitment');
        if(lane.engine==='rholo-translated')assert(lane.translator?.repository==='rhovision-org/js2rho'&&lane.translator.revision==='1feffd9060174ec56486213856431e4be74eb36f'&&isHash(lane.translator.lockSha256),'translator pin');
        if(key!=='guardStudy')assert(lane.binarySha256===r.guardStudy.lanes.find(x=>x.engine===lane.engine).binarySha256&&Object.hasOwn(outcomes,lane.originalGate),'residual provenance');
        if(stage.table==='strict')assert(isHash(lane.strictReceiptSha256)&&Object.hasOwn(outcomes,lane.strictGate),'strict gate');
        assert(Array.isArray(lane.rows)&&same(lane.rows.map(x=>x.id),ids),'fixture census');
        for(const row of lane.rows){
          assert(row.sourceSha256===sourceHashes.get(fixturePath(row.id,key==='guardStudy')),'fixture source');
          if(key==='guardStudy'){
            const tr=lane.engine==='rholo-translated',refused=['translation-refused','translation-inconclusive'].includes(row.disposition);
            assert(nativeKinds.includes(row.disposition)||(tr&&refused),'primary disposition');
            if(tr)assert(row.translation&&hashFields(row.translation,'stdoutSha256','stderrSha256')&&(refused?row.translation.disposition===row.disposition&&!row.execution:row.translation.disposition==='translated'&&isHash(row.translation.programSha256)&&row.translation.programSha256===row.translation.stdoutSha256),'translation disposition');
            if(!refused)assert(row.execution&&hashFields(row.execution,'programSha256','stdoutSha256','stderrSha256')&&row.execution.programSha256===(tr?row.translation.programSha256:row.sourceSha256),'execution commitment');
          }else{
            const allowed=row.id==='no-consumer'?['observed-residual-control','inconclusive']:row.id==='literal-equal'?['observed-consumption-control','inconclusive']:['observed-missed-consumption','observed-complete-consumption','inconclusive'];
            assert(allowed.includes(row.originalDisposition)&&hashFields(row,'stdoutSha256','stderrSha256')&&(stage.table!=='strict'||allowed.includes(row.strictDisposition)),'residual disposition');
          }
        }
      }
    }
    return {state:'recorded'};
  }catch{return {state:'invalid'};}
}
// Record digest is pinned to the audited distribution. Disclosed files are a literal allowlist;
// no path supplied by an unvalidated record can be fetched.
export async function loadProjection(read){
  const bytes=await read(RECORD);
  assert(await digest(bytes)===RECORD_SHA,'The digest record no longer matches the fixed public projection.');
  const r=decode(bytes),sourceBytes=new Map(),hashes=new Map();
  await Promise.all(FILES.map(async path=>{const b=await read(path);sourceBytes.set(path,b);hashes.set(path,await digest(b));}));
  assert(inspectProjection(r,hashes).state==='recorded','One or more disclosed sources or projection fields do not match.');
  const corpus=decode(sourceBytes.get('guards/corpus.json')),residual=decode(sourceBytes.get('guards/residual-corpus.json'));
  return {record:r,corpus,residual,hashes};
}
const $=id=>document.getElementById(id);
function el(tag,cls='',text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
function link(text,href){const n=el('a','source-link',text);n.href=href;n.target='_blank';n.rel='noopener noreferrer';return n;}
function hashPair(parent,label,value){parent.append(el('p','guard-hash-label',label),el('code','',value));}
function statusLabel(v){return outcomes[v]??v;}
const summaryLabels={
  'observed-pass':'Expected result', 'observed-negative':'Negative result',
  'inconclusive':'Unresolved', 'translation-refused':'Translation refused',
  'translation-inconclusive':'Translation unresolved',
  'observed-residual-control':'Messages retained', 'observed-consumption-control':'Messages consumed',
  'observed-missed-consumption':'Messages remained', 'observed-complete-consumption':'Messages consumed'
};
function summaryLabel(v){return summaryLabels[v]??statusLabel(v);}
function primaryClass(rows){
  const [a,b,c]=rows.map(x=>x.disposition);
  if(a==='observed-pass'&&b==='observed-pass'&&c==='observed-pass')return 'common';
  if((a==='observed-negative'||b==='observed-negative')&&c==='translation-refused')return 'refusal';
  if(a==='inconclusive'||b==='inconclusive'||c==='inconclusive'||c==='translation-inconclusive')return 'inconclusive';
  return 'other';
}
function roleTitle(data,id,primary){return primary?data.corpus.cases.find(x=>x.id===id)?.title:residualNames[id];}
function render(data,key){
  const stage=stages[key],s=data.record[key],primary=stage.table==='primary';
  const heading=$('guard-stage-heading');
  heading.replaceChildren(el('p','micro',stage.subtitle),el('h3','',stage.title),el('p','',stage.description),el('span','guard-disposition',dispositions[s.disposition]));
  const stageHashes=$('guard-stage-hashes');stageHashes.replaceChildren(el('p','guard-hash-label','REPORTED STUDY DISPOSITION'),el('code','',s.disposition));
  hashPair(stageHashes,'Comparison SHA-256 commitment',s.comparisonSha256);
  if(s.privateCustodyManifestSha256)hashPair(stageHashes,'Withheld custody manifest SHA-256 commitment',s.privateCustodyManifestSha256);
  for(const button of document.querySelectorAll('.guard-stage'))button.setAttribute('aria-pressed',String(button.dataset.stage===key));
  const laneBox=$('guard-stage-provenance');laneBox.replaceChildren();
  for(const lane of s.lanes){
    const p=pins[lane.engine],card=el('article','guard-provenance-card');card.dataset.engine=lane.engine;
    card.append(el('p','micro',lane.engine==='rholo-translated'?'TRANSLATED PATH':'NATIVE PATH'),el('h4','',p.name),
      link(lane.repository,'https://github.com/'+lane.repository),el('p','guard-hash-label','EXACT SOURCE REVISION'),link(lane.revision,'https://github.com/'+lane.repository+'/commit/'+lane.revision));
    hashPair(card,'Withheld binary SHA-256',lane.binarySha256);hashPair(card,'Withheld receipt SHA-256',lane.receiptSha256);
    if(lane.translator){
      card.append(el('p','guard-hash-label','EXACT J2RHO TRANSLATOR REVISION'),link(lane.translator.revision,'https://github.com/'+lane.translator.repository+'/commit/'+lane.translator.revision));
      hashPair(card,'Translator lock SHA-256',lane.translator.lockSha256);
    }
    if(lane.originalGate)card.append(el('p','guard-hash-label','ORIGINAL REPORTED GATE'),el('p','guard-outcome',statusLabel(lane.originalGate)));
    if(lane.strictGate){card.append(el('p','guard-hash-label','STRICT REPORTED GATE'),el('p','guard-outcome',statusLabel(lane.strictGate)));hashPair(card,'Withheld strict receipt SHA-256',lane.strictReceiptSha256);}
    if(lane.privateArchiveSha256)hashPair(card,'Withheld archive SHA-256',lane.privateArchiveSha256);
    laneBox.append(card);
  }
  const ids=primary?GUARDS:RESIDUAL,census=$('guard-stage-census');census.replaceChildren();
  let counters,filters;
  if(primary){
    const cats=ids.map(id=>primaryClass(s.lanes.map(l=>l.rows.find(r=>r.id===id))));
    counters=[['Common reported pass',cats.filter(x=>x==='common').length],['Named refusal / native negative',cats.filter(x=>x==='refusal').length],['Inconclusive',cats.filter(x=>x==='inconclusive').length],['Other',cats.filter(x=>x==='other').length]];
    filters=[['all','All fixtures'],['common','Common reported pass'],['refusal','Named refusal / native negative'],['inconclusive','Inconclusive'],['other','Other']];
  }else{
    const rows=s.lanes.flatMap(x=>x.rows);
    counters=[['Native probe records',rows.length],['Original inconclusive',rows.filter(r=>r.originalDisposition==='inconclusive').length],
      ['Reported missed consumption',rows.filter(r=>(r.strictDisposition??r.originalDisposition)==='observed-missed-consumption').length],
      ['Strict inconclusive',stage.table==='strict'?rows.filter(r=>r.strictDisposition==='inconclusive').length:'—']];
    filters=[['all','All fixtures'],['no-consumer','No-consumer control'],['literal-equal','Literal-equality control'],['capture-target','Captured-equality target'],['inconclusive','Any original or strict inconclusive']];
  }
  for(const [name,value] of counters){const n=el('div');n.append(el('strong','',value),el('span','',name.toUpperCase()));census.append(n);}
  const select=$('guard-public-filter');select.replaceChildren();
  for(const [value,name] of filters){const o=el('option','',name);o.value=value;select.append(o);}
  function renderRows(){
    const filter=select.value,box=$('guard-public-rows');box.replaceChildren();let visible=0;
    for(const id of ids){
      const rows=s.lanes.map(l=>l.rows.find(r=>r.id===id));
      if(filter!=='all'&&(primary?primaryClass(rows)!==filter:filter==='inconclusive'?!rows.some(r=>r.originalDisposition==='inconclusive'||r.strictDisposition==='inconclusive'):id!==filter))continue;
      visible++;
      const detail=el('details','guard-public-row');detail.dataset.lanes=String(rows.length);detail.dataset.case=id;
      const summary=el('summary'),title=el('strong','guard-case-name',roleTitle(data,id,primary));title.append(el('small','',id));summary.append(title);
      for(let i=0;i<rows.length;i++){
        const row=rows[i],kind=primary?row.disposition:row.strictDisposition??row.originalDisposition;
        const n=el('span','guard-outcome');n.dataset.kind=kind;n.append(el('b','',pins[s.lanes[i].engine].name),el('span','','Reported: '+summaryLabel(kind)));
        if(row.strictDisposition)n.append(el('i','',' · Original: '+summaryLabel(row.originalDisposition)));
        summary.append(n);
      }
      const body=el('div','guard-row-detail'),source=el('div','guard-original'),path=fixturePath(id,primary);
      source.append(el('p','micro','DISCLOSED FIXTURE / CHECKED BYTES'),link('Open original source ↗','./'+path));
      hashPair(source,'Source SHA-256',rows[0].sourceSha256);body.append(source);
      for(let i=0;i<rows.length;i++){
        const row=rows[i],lane=el('div');lane.append(el('p','micro',pins[s.lanes[i].engine].name.toUpperCase()+' / REPORTED'));
        if(primary){
          lane.append(el('p','',statusLabel(row.disposition)));
          if(row.translation){
            const tr=el('div','guard-translation-box');tr.append(el('p','micro','TRANSLATION COMMITMENTS'),el('p','',row.translation.disposition==='translated'?'Reported translated output':statusLabel(row.translation.disposition)));
            hashPair(tr,'Withheld translator stdout SHA-256',row.translation.stdoutSha256);hashPair(tr,'Withheld translator stderr SHA-256',row.translation.stderrSha256);
            if(row.translation.programSha256)hashPair(tr,'Withheld generated program SHA-256',row.translation.programSha256);lane.append(tr);
          }
          if(row.execution){hashPair(lane,'Execution program SHA-256',row.execution.programSha256);hashPair(lane,'Withheld stdout SHA-256',row.execution.stdoutSha256);hashPair(lane,'Withheld stderr SHA-256',row.execution.stderrSha256);}
          else lane.append(el('p','','No runtime execution reported for this translation disposition.'));
        }else{
          lane.append(el('p','','Original: '+statusLabel(row.originalDisposition)));
          if(row.strictDisposition)lane.append(el('p','','Strict: '+statusLabel(row.strictDisposition)));
          hashPair(lane,'Withheld stdout SHA-256',row.stdoutSha256);hashPair(lane,'Withheld stderr SHA-256',row.stderrSha256);
        }
        body.append(lane);
      }
      detail.append(summary,body);box.append(detail);
    }
    $('guard-public-count').textContent=visible+' / '+ids.length+' disclosed fixtures'+(visible?'':' · No matching fixtures.');
  }
  select.onchange=renderRows;renderRows();
  $('guard-stage-evidence').open=false;
}
async function mount(){
  try{
    const data=await loadProjection(async path=>{
      const response=await fetch(new URL('../'+path,import.meta.url),{cache:'no-store',credentials:'same-origin'});
      if(!response.ok)throw Error('Disclosed file unavailable.');
      return new Uint8Array(await response.arrayBuffer());
    });
    const projection=$('guard-projection'),a=el('div'),b=el('div');
    hashPair(a,'Fixed public digest record SHA-256',RECORD_SHA);hashPair(b,'Public baseline revision',data.record.publicBaseline);projection.append(a,b);
    $('guard-public-status').textContent=data.hashes.size+' DISCLOSED FILES MATCH';$('guard-public-status').className='pill reported';
    $('guard-public-pending').hidden=true;$('guard-public-results').hidden=false;
    for(const button of document.querySelectorAll('.guard-stage'))button.addEventListener('click',()=>render(data,button.dataset.stage));
    render(data,'guardStudy');
  }catch{
    $('guard-public-status').textContent='DISCLOSED BYTES NOT VERIFIED';
    $('guard-public-pending').textContent='The fixed digest projection or one of its disclosed sources could not be checked. Reported outcomes are withheld. Use the public command-line verifier to inspect the available files.';
    $('guard-public-results').hidden=true;
  }
}
if(typeof document!=='undefined')mount();

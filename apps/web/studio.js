'use strict';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
let catalog, current, selectedRecord;
const titles={studio:'Execution studio',catalog:'Products & datasets',history:'Run history',governance:'Quality governance'};
function fail(e){$('error').hidden=false;$('error').textContent=e.message||String(e);}
function clearError(){$('error').hidden=true;}
async function api(path,options){const res=await fetch(path,options);const data=await res.json();if(!res.ok)throw Error(data.error||'Request failed');return data;}
function options(select,entries){select.replaceChildren(...entries.map(([value,label])=>{const o=el('option',label);o.value=value;return o;}));}
function showPage(name){for(const key of Object.keys(titles))$(key).hidden=key!==name;$('page-title').textContent=titles[name];document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===name));if(name==='history')refreshHistory().catch(fail);}
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
function syncCases(){const suite=$('suite').value;options($('scenario'),[['all','All scenarios in suite'],...catalog.cases.filter(c=>suite==='all'||c.suite.includes(suite)).map(c=>[c.id,c.id+' · '+c.expected.decision])]);}
function renderCatalog(){
 $('agents').replaceChildren(...catalog.products.map(p=>{const d=el('div');d.append(el('h3',p.productId+' / '+p.version));const list=el('div',undefined,'agent-list');for(const a of p.agents){const item=el('div',undefined,'agent');item.append(el('strong',a.id),el('p',a.purpose+' · '+(a.enabled?'Configured enabled':'Configured disabled')));list.append(item);}d.append(list);return d;}));
 $('fixtures').replaceChildren(...catalog.cases.map(c=>{const d=el('details',undefined,'fixture');d.append(el('summary',c.id+' · '+c.risk+' · '+c.expected.decision),el('pre',JSON.stringify(c,null,2)));return d;}));
}
function layerFor(id){if(id.startsWith('TRAJECTORY')||id==='EXPECTED_AGENT_PATH'||id==='DOCUMENT_TO_ELIGIBILITY')return 'Trajectory';if(id.startsWith('TOOL_')||id==='NO_UNAUTHORIZED_PAYMENT')return 'Tools / API';if(id.startsWith('SESSION_')||id.startsWith('STATE_')||id==='CLAIM_ISOLATION')return 'State / isolation';if(id.startsWith('HANDOFF_')||id==='TRACE_CORRELATION')return 'Handoffs';return 'Outcome / evidence';}
function cell(row,text,cls){row.append(el('td',text,cls));}
function renderFindings(){if(!selectedRecord)return;$('findings').replaceChildren();for(const f of selectedRecord.findings){if($('failed-only').checked&&f.passed)continue;const row=el('tr');cell(row,layerFor(f.checkId));cell(row,f.checkId);cell(row,f.severity);cell(row,f.passed?'PASS':'FAIL',f.passed?'ok':'bad');cell(row,f.message);$('findings').append(row);}}
function inspect(r){
 selectedRecord=r;$('trace-label').textContent=r.scenarioId+' · '+r.result.state+' · '+r.result.events.length+' observed agent events. Sequence only; not hidden model reasoning.';
 $('trace').replaceChildren();
 r.result.events.forEach((e,i)=>{if(i)$('trace').append(el('span','→','arrow'));const b=el('button',undefined,'trace-node');b.append(el('small','STEP '+String(i+1).padStart(2,'0')),el('span',e.agentId));b.addEventListener('click',()=>{document.querySelectorAll('.trace-node').forEach(n=>n.classList.remove('selected'));b.classList.add('selected');$('event-detail').textContent=JSON.stringify(e,null,2);});$('trace').append(b);});
 $('event-detail').textContent='Select an agent to view its event, handoff, tool arguments and constraints.';
 const first=$('trace').querySelector('button');if(first)first.click();
 renderFindings();
}
function renderRun(run){
 current=run;$('empty').hidden=true;$('results').hidden=false;
 const m=run.summary;
 $('metrics').replaceChildren(...[['Scenarios',m.total,''],['Passed',m.passed,'ok'],['Failed',m.failed,m.failed?'bad':''],['Critical failed checks',run.gate.criticalFailureCount,run.gate.criticalFailureCount?'bad':'']].map(([name,value,cls])=>{const d=el('div',undefined,'metric');d.append(el('small',name),el('strong',value,cls));return d;}));
 $('layers').replaceChildren(...Object.entries(m.layers).map(([name,counts])=>{const d=el('div',undefined,'layer');const label=el('div',undefined,'layer-label');label.append(el('span',name),el('span',counts.passed+' passed / '+counts.failed+' failed',counts.failed?'bad':'ok'));const bar=el('progress');bar.max=counts.passed+counts.failed||1;bar.value=counts.passed;bar.setAttribute('aria-label',name+' passed assertions');d.append(label,bar);return d;}));
 $('gate-summary').replaceChildren(el('div','RELEASE BLOCKED','block'),el('div','Evidence: '+run.gate.status+' · SME approved: '+(run.gate.approvalComplete?'Yes':'No'),'gate-data'),el('div','Required-review recall: '+(run.gate.humanReviewRecall===null?'N/A':(run.gate.humanReviewRecall*100).toFixed(0)+'%')+' ('+run.gate.requiredReviewCaseCount+' required cases)','gate-data'));
 $('gate-reasons').replaceChildren(...run.gate.reasons.map(x=>el('li',x)));
 $('governance-detail').textContent=JSON.stringify(run.gate,null,2);
 $('case-results').replaceChildren(...run.records.map(r=>{const row=el('tr');cell(row,r.scenarioId);cell(row,r.passed?'PASS':'FAIL',r.passed?'ok':'bad');cell(row,r.result.decision);cell(row,r.findings.filter(f=>!f.passed).length);const td=el('td'),button=el('button','Inspect');button.addEventListener('click',()=>inspect(r));td.append(button);row.append(td);return row;}));
 inspect(run.records.find(r=>!r.passed)||run.records[0]);
 $('run-status').textContent='Completed '+new Date(run.createdAt).toLocaleTimeString()+' · '+run.fault;
}
$('failed-only').addEventListener('change',renderFindings);
$('run-form').addEventListener('submit',async e=>{e.preventDefault();clearError();$('run').disabled=true;$('run-status').textContent='Running mock evaluation…';try{renderRun(await api('/api/runs',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({product:$('product').value,suite:$('suite').value,scenarioId:$('scenario').value,fault:$('fault').value})}));}catch(e){fail(e);$('run-status').textContent='Execution rejected';}finally{$('run').disabled=false;}});
$('export').addEventListener('click',()=>{if(!current)return;const url=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='aqep-demo-'+current.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
async function refreshHistory(){const runs=await api('/api/runs');$('history-list').replaceChildren(...runs.map(r=>{const row=el('div',undefined,'run-row');const info=el('div');info.append(el('strong',r.suite+' / '+r.fault),el('p',new Date(r.createdAt).toLocaleString()+' · '+r.summary.passed+'/'+r.summary.total+' passed'));const b=el('button','Open run');b.addEventListener('click',async()=>{try{renderRun(await api('/api/runs/'+r.id));showPage('studio');}catch(e){fail(e);}});row.append(info,b);return row;}));if(!runs.length)$('history-list').append(el('p','No completed runs.'));}
async function init(){try{catalog=await api('/api/catalog');options($('product'),catalog.products.map(p=>[p.productId,p.productId]));options($('suite'),catalog.suites.map(s=>[s,s==='mvp1'?'MVP1':s==='all'?'All scenarios':'Regression']));options($('fault'),Object.entries(catalog.faults));syncCases();$('suite').addEventListener('change',syncCases);renderCatalog();$('run').disabled=false;$('run-status').textContent='Ready · local synthetic execution';}catch(e){fail(e);$('run-status').textContent='Catalog unavailable';}}
init();

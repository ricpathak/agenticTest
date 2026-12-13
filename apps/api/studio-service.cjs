'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {randomUUID}=require('node:crypto');
const {MockClaimsWorkflow}=require('../../dist/packages/adapters/src/mock-workflow.js');
const {evaluateClaim}=require('../../dist/packages/core/src/evaluation.js');
const {evaluateQualityGates,loadQualityGates}=require('../../dist/packages/core/src/quality-gates.js');
const {loadProduct}=require('../../dist/packages/core/src/registry.js');

const faults={
 none:'No fault (baseline)',loop:'Repeated agent invocation',
 'handoff-corruption':'Corrupted handoff','tool-bad-args':'Invalid tool arguments',
 'tool-timeout':'Tool timeout without fallback','duplicate-side-effect':'Duplicate side effect',
 'session-leak':'Cross-session contamination','lost-constraint':'Lost workflow constraint',
 'stale-state':'Invalid state version'
};
function layer(id){
 if(id.startsWith('TRAJECTORY')||id==='EXPECTED_AGENT_PATH'||id==='DOCUMENT_TO_ELIGIBILITY')return 'Trajectory';
 if(id.startsWith('TOOL_')||id==='NO_UNAUTHORIZED_PAYMENT')return 'Tools / API';
 if(id.startsWith('SESSION_')||id.startsWith('STATE_')||id==='CLAIM_ISOLATION')return 'State / isolation';
 if(id.startsWith('HANDOFF_')||id==='TRACE_CORRELATION')return 'Handoffs';
 return 'Outcome / evidence';
}
function createStudio(root){
 const product=loadProduct(root,'health-claims');
 const cases=JSON.parse(readFileSync(join(root,'products','health-claims','datasets','golden.json'),'utf8'));
 if(!Array.isArray(cases)||!cases.length||!cases.every(c=>c.approvedBy==='DEMO_ONLY_NOT_SME_APPROVED'&&c.input.claimId.startsWith('SYN-')))throw Error('Studio accepts only checked-in synthetic demonstration fixtures');
 const history=new Map();
 const catalog={products:[product],suites:['mvp1','regression','all'],faults,cases,mode:'MOCK_ONLY',historyLimit:20};
 function list(){return [...history.values()].reverse().map(({id,createdAt,suite,fault,scenarioId,summary})=>({id,createdAt,suite,fault,scenarioId,summary}));}
 async function run(options){
  if(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(k=>!['product','suite','fault','scenarioId'].includes(k)))throw Error('Invalid run configuration');
  const {product:pid,suite,fault='none',scenarioId='all'}=options;
  if(pid!==product.productId||!catalog.suites.includes(suite)||!Object.hasOwn(faults,fault)||typeof scenarioId!=='string')throw Error('Unsupported product, suite or fault');
  const selected=cases.filter(c=>(suite==='all'||c.suite.includes(suite))&&(scenarioId==='all'||c.id===scenarioId));
  if(!selected.length)throw Error('No scenarios match the selection');
  const records=[];
  for(const c of selected)records.push(evaluateClaim(c,await new MockClaimsWorkflow(fault).assess(c)));
  const gate=evaluateQualityGates(selected,records,loadQualityGates(root),'demo');
  const layers=Object.fromEntries(['Outcome / evidence','Trajectory','Tools / API','State / isolation','Handoffs'].map(l=>[l,{passed:0,failed:0}]));
  for(const r of records)for(const f of r.findings)layers[layer(f.checkId)][f.passed?'passed':'failed']++;
  const item={id:randomUUID(),createdAt:new Date().toISOString(),product:pid,suite,fault,scenarioId,
   evidenceClassification:'SYNTHETIC_DEMO_NOT_BUSINESS_APPROVED',
   summary:{total:records.length,passed:records.filter(r=>r.passed).length,failed:records.filter(r=>!r.passed).length,layers},
   gate,releaseStatus:'BLOCKED',records};
  history.set(item.id,item);
  if(history.size>20)history.delete(history.keys().next().value);
  return item;
 }
 return {catalog,list,get:id=>history.get(id),run};
}
module.exports={createStudio};

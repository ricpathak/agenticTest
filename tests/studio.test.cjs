'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createServer}=require('../apps/api/server.cjs');
test('Studio HTTP API: baseline, fault, history and security boundary',async()=>{
 const server=createServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const post=(body,headers={})=>fetch(base+'/api/runs',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)});
 const options={product:'health-claims',suite:'mvp1',fault:'none',scenarioId:'all'};
 try{
  assert.equal((await fetch(base+'/')).status,200);
  assert.equal((await fetch(base+'/studio.js')).status,200);
  const catalog=await (await fetch(base+'/api/catalog')).json();
  assert.equal(catalog.products[0].agents.length,5);
  assert.equal(catalog.mode,'MOCK_ONLY');
  const response=await post(options);assert.equal(response.status,201);
  const baseline=await response.json();
  assert.equal(baseline.summary.total,2);assert.equal(baseline.summary.passed,2);
  assert.equal(baseline.gate.status,'DEMO_ONLY');assert.equal(baseline.releaseStatus,'BLOCKED');
  assert.equal(baseline.gate.permittedForRelease,false);
  const corrupted=await (await post({...options,fault:'handoff-corruption',scenarioId:'HC-001'})).json();
  assert.equal(corrupted.summary.failed,1);
  assert.ok(corrupted.records[0].findings.some(x=>x.checkId==='HANDOFF_PAYLOAD_INTEGRITY'&&!x.passed));
  assert.ok(corrupted.summary.layers.Handoffs.failed>0);
  const history=await (await fetch(base+'/api/runs')).json();assert.equal(history.length,2);
  const detail=await (await fetch(base+'/api/runs/'+baseline.id)).json();assert.equal(detail.id,baseline.id);
  assert.equal((await post({...options,endpoint:'https://example.com'})).status,400);
  assert.equal((await post({...options,fault:'unknown'})).status,400);
  assert.equal((await post({...options,product:'underwriting'})).status,400);
  assert.equal((await post(options,{origin:'https://example.com'})).status,403);
  assert.equal((await fetch(base+'/../package.json')).status,404);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

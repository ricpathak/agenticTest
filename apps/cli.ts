import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { ClaimCase } from '../packages/shared-types/src';
import { loadProduct } from '../packages/core/src/registry';
import { evaluateClaim } from '../packages/core/src/evaluation';
import { loadQualityGates, evaluateQualityGates } from '../packages/core/src/quality-gates';
import { MockClaimsWorkflow } from '../packages/adapters/src/mock-workflow';
import { HttpClaimsWorkflow } from '../packages/adapters/src/http-workflow';
import { writeReports } from '../packages/reporters/src/reporter';

async function main(){
 const arg=(k:string,fallback:string)=>{const i=process.argv.indexOf(k);return i>=0?process.argv[i+1]??fallback:fallback};
 const root=process.cwd();
 const product=arg('--product','health-claims');
 const suite=arg('--suite','mvp1');
 const qualification=arg('--qualification','demo');
 if(qualification!=='demo' && qualification!=='release') throw new Error('qualification must be demo or release');
 const manifest=loadProduct(root,product);
 if(manifest.productId!=='health-claims') throw new Error('Product not yet registered with an evaluator: '+product);
 const cases=JSON.parse(readFileSync(join(root,'products',product,'datasets','golden.json'),'utf8')) as ClaimCase[];
 const selected=cases.filter(c=>suite==='all'||c.suite.includes(suite));
 if(!selected.length) throw new Error('No scenarios matched suite '+suite);
 const endpoint=process.env.AQEP_WORKFLOW_ENDPOINT;
 const workflow=endpoint?new HttpClaimsWorkflow(endpoint,process.env.AQEP_QA_TOKEN??''):new MockClaimsWorkflow();
 const records=[];
 for(const c of selected){
  const actual=await workflow.assess(c);
  const item=evaluateClaim(c,actual);
  records.push(item);
  console.log((item.passed?'PASS':'FAIL')+' '+c.id);
 }
 const gate=evaluateQualityGates(selected,records,loadQualityGates(root),qualification);
 writeReports(root,records,gate);
 console.log('Quality status: '+gate.status+'. Report: reports/index.html');
 for (const reason of gate.reasons) console.log('Gate: '+reason);
 if(records.some(r=>!r.passed) || (qualification==='release' && gate.status!=='RELEASE_ELIGIBLE_FOR_REVIEW')) process.exitCode=1;
}
main().catch((err:unknown)=>{console.error(err);process.exitCode=1});

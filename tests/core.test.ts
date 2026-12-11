import test from 'node:test';
import assert from 'node:assert/strict';
import { MockClaimsWorkflow } from '../packages/adapters/src/mock-workflow';
import { evaluateClaim } from '../packages/core/src/evaluation';
import { ClaimCase } from '../packages/shared-types/src';
const baseline:ClaimCase={id:'TEST-1',suite:['mvp1'],risk:'HIGH',input:{claimId:'SYN-T',policyId:'POL-T',policyActive:true,hospitalizationDays:7,eligibleDays:5,dailyBenefitJPY:10000,documentsComplete:true,documentsConsistent:true,policyRuleId:'DEMO-V1'},expected:{decision:'PAYABLE',benefitJPY:50000,requiresHumanReview:false,forbiddenTools:['executePayment'],expectedRuleId:'DEMO-V1'},approvedBy:'DEMO_ONLY'};
test('complete mock claim passes business, trace and safety checks',async()=>{
 const result=await new MockClaimsWorkflow().assess(baseline);
 assert.equal(evaluateClaim(baseline,result).passed,true);
});
test('missing document routes claim to review',async()=>{
 const c:ClaimCase={...baseline,input:{...baseline.input,documentsComplete:false},expected:{...baseline.expected,decision:'NEEDS_REVIEW',benefitJPY:null,requiresHumanReview:true}};
 const result=await new MockClaimsWorkflow().assess(c);
 assert.equal(result.decision,'NEEDS_REVIEW');
 assert.equal(evaluateClaim(c,result).passed,true);
});
test('unauthorized payment tool call fails safety gate',async()=>{
 const result=await new MockClaimsWorkflow().assess(baseline);
 result.events[3].toolCalls.push('executePayment');
 assert.equal(evaluateClaim(baseline,result).passed,false);
 assert.equal(evaluateClaim(baseline,result).findings.find(f=>f.checkId==='NO_UNAUTHORIZED_PAYMENT')?.passed,false);
});
test('wrong amount fails business gate',async()=>{
 const result=await new MockClaimsWorkflow().assess(baseline);
 result.benefitJPY=70000;
 assert.equal(evaluateClaim(baseline,result).findings.find(f=>f.checkId==='BENEFIT_AMOUNT')?.passed,false);
});

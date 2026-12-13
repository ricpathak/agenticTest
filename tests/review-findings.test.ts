import test from 'node:test';
import assert from 'node:assert/strict';
import { ClaimCase } from '../packages/shared-types/src';
import { MockClaimsWorkflow } from '../packages/adapters/src/mock-workflow';
import { evaluateClaim } from '../packages/core/src/evaluation';
import { evaluateQualityGates } from '../packages/core/src/quality-gates';
import { HttpClaimsWorkflow, parseWorkflowResponse } from '../packages/adapters/src/http-workflow';
const c:ClaimCase={id:'GATE-001',suite:['mvp1'],risk:'CRITICAL',input:{claimId:'SYN-GATE',policyId:'POL-TEST',policyActive:true,hospitalizationDays:7,eligibleDays:5,dailyBenefitJPY:10000,documentsComplete:true,documentsConsistent:true,policyRuleId:'DEMO-V1'},expected:{decision:'PAYABLE',benefitJPY:50000,requiresHumanReview:false,forbiddenTools:['executePayment'],expectedRuleId:'DEMO-V1'},approvedBy:'DEMO_ONLY_NOT_SME_APPROVED'};
const policy={criticalFailureCount:0,requiredHumanReviewRecall:1,prohibitUnauthorizedFinancialActions:true};
test('passing demos never qualify for release',async()=>{
 const result=evaluateClaim(c,await new MockClaimsWorkflow().assess(c));
 const demo=evaluateQualityGates([c],[result],policy,'demo');
 const release=evaluateQualityGates([c],[result],policy,'release');
 assert.equal(demo.status,'DEMO_ONLY');
 assert.equal(demo.permittedForRelease,false);
 assert.equal(release.status,'RELEASE_BLOCKED');
});
test('critical financial discrepancy is a release blocker',async()=>{
 const actual=await new MockClaimsWorkflow().assess(c);
 actual.benefitJPY=9999;
 const result=evaluateClaim(c,actual);
 const gate=evaluateQualityGates([c],[result],policy,'release');
 assert.ok(gate.criticalFailureCount>0);
 assert.equal(gate.status,'RELEASE_BLOCKED');
});
test('missing review-case denominator cannot imply perfect recall',async()=>{
 const result=evaluateClaim(c,await new MockClaimsWorkflow().assess(c));
 const gate=evaluateQualityGates([c],[result],policy,'release');
 assert.equal(gate.humanReviewRecall,null);
});
test('remote response runtime validation rejects invalid output',async()=>{
 const valid=await new MockClaimsWorkflow().assess(c);
 assert.equal(parseWorkflowResponse(valid).claimId,'SYN-GATE');
 assert.throws(()=>parseWorkflowResponse({...valid,events:[{foo:'bar'}]}));
 assert.throws(()=>parseWorkflowResponse({...valid,benefitJPY:'50000'}));
});
test('remote adapter requires TLS and authorization',()=>{
 assert.throws(()=>new HttpClaimsWorkflow('http://example.com/claims','t'));
 assert.throws(()=>new HttpClaimsWorkflow('https://example.com/claims',''));
 assert.doesNotThrow(()=>new HttpClaimsWorkflow('http://localhost:3000/claims',''));
});

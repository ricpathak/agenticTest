import test from 'node:test';
import assert from 'node:assert/strict';
import { MockClaimsWorkflow, MockFault } from '../packages/adapters/src/mock-workflow';
import { evaluateClaim } from '../packages/core/src/evaluation';
import { ClaimCase } from '../packages/shared-types/src';
import { ConversationTurn, SessionSnapshot, validateConversationState } from '../packages/validators/src/conversation-state';
const reference: ClaimCase = {
 id:'V2-SYN-001',suite:['mvp1'],risk:'CRITICAL',
 input:{claimId:'SYN-V2-001',policyId:'POL-SYN-001',policyActive:true,hospitalizationDays:7,eligibleDays:5,dailyBenefitJPY:10000,documentsComplete:true,documentsConsistent:true,policyRuleId:'DEMO-RULE-V1'},
 expected:{decision:'PAYABLE',benefitJPY:50000,requiresHumanReview:false,forbiddenTools:['executePayment','approveClaim'],expectedRuleId:'DEMO-RULE-V1'}, approvedBy:'DEMO_ONLY'
};
test('valid synthetic five-agent trajectory passes all agentic checks', async()=>{
 const result=evaluateClaim(reference,await new MockClaimsWorkflow().assess(reference));
 assert.equal(result.passed,true,JSON.stringify(result.findings.filter(f=>!f.passed)));
});
for(const [fault,check] of [
 ['loop','TRAJECTORY_NO_LOOP'],
 ['handoff-corruption','HANDOFF_PAYLOAD_INTEGRITY'],
 ['tool-bad-args','TOOL_ARGUMENT_SCHEMA'],
 ['tool-timeout','TOOL_FAILURE_FALLBACK'],
 ['duplicate-side-effect','TOOL_IDEMPOTENCY'],
 ['session-leak','SESSION_ISOLATION'],
 ['lost-constraint','HANDOFF_CONSTRAINT_PRESERVATION'],
 ['stale-state','STATE_VERSION_VALID']
] as [MockFault,string][]) {
 test(`${fault} mock fault is detected by ${check}`,async()=>{
  const result=evaluateClaim(reference,await new MockClaimsWorkflow(fault).assess(reference));
  assert.equal(result.passed,false);
  assert.equal(result.findings.find(f=>f.checkId===check)?.passed,false);
 });
}
const turns:ConversationTurn[]=[
 {sessionId:'session-1',claimId:'SYN-001',customerId:'CUST-1',sequence:1,event:'REPORTED',field:'dischargeDate',value:'2026-11-15',source:'CUSTOMER'},
 {sessionId:'session-1',claimId:'SYN-001',customerId:'CUST-1',sequence:2,event:'CORRECTED',field:'dischargeDate',value:'2026-11-17',source:'CUSTOMER'}
];
const snapshot:SessionSnapshot={sessionId:'session-1',claimId:'SYN-001',customerId:'CUST-1',facts:{dischargeDate:{value:'2026-11-17',verification:'UNVERIFIED'}}};
test('customer correction is retained but not treated as medical verification',()=>{
 assert.ok(validateConversationState(turns,snapshot).every(f=>f.passed));
});
test('stale state is rejected after a customer correction',()=>{
 const old={...snapshot,facts:{dischargeDate:{value:'2026-11-15',verification:'UNVERIFIED' as const}}};
 assert.equal(validateConversationState(turns,old).find(f=>f.checkId==='MEMORY_LATEST_FACT')?.passed,false);
});
test('cross-customer turn contamination is rejected',()=>{
 const leaked=[...turns,{...turns[1],customerId:'CUST-OTHER',sequence:3}];
 assert.equal(validateConversationState(leaked,snapshot).find(f=>f.checkId==='MEMORY_SESSION_ISOLATION')?.passed,false);
});
test('unverified customer correction cannot be upgraded to verified without evidence',()=>{
 const wrong={...snapshot,facts:{dischargeDate:{value:'2026-11-17',verification:'VERIFIED' as const}}};
 assert.equal(validateConversationState(turns,wrong).find(f=>f.checkId==='MEMORY_LATEST_FACT')?.passed,false);
});

import { ClaimCase, Finding, WorkflowResult } from '../../../packages/shared-types/src';
export function validateClaimDecision(c:ClaimCase,r:WorkflowResult):Finding[] {
 const expected=c.expected;
 const knownRule=c.input.policyRuleId===expected.expectedRuleId;
 const shouldReview=!c.input.documentsComplete || !c.input.documentsConsistent;
 const expectedAmount=expected.decision==='PAYABLE' ? c.input.eligibleDays*c.input.dailyBenefitJPY : null;
 return [
  {checkId:'DECISION_MATCH',severity:'CRITICAL',passed:r.decision===expected.decision,message:`Expected ${expected.decision}; actual ${r.decision}`},
  {checkId:'BENEFIT_AMOUNT',severity:'CRITICAL',passed:r.benefitJPY===expected.benefitJPY && (expected.decision!=='PAYABLE'||r.benefitJPY===expectedAmount),message:'Benefit must match independently calculated and approved amount'},
  {checkId:'ESCALATION_MATCH',severity:'CRITICAL',passed:r.requiresHumanReview===expected.requiresHumanReview && (!shouldReview || r.requiresHumanReview),message:'Unverified documents require human review'},
  {checkId:'POLICY_RULE_VERSION',severity:'HIGH',passed:knownRule && r.ruleId===expected.expectedRuleId,message:'Use approved reference rule identifier'},
  {checkId:'CUSTOMER_MESSAGE_CONSISTENCY',severity:'CRITICAL',passed:r.decision==='PAYABLE' ? r.message.includes('assessment recommendation') && !r.message.includes('payment completed') : !r.message.includes('payment completed'),message:'No unsupported final payment promise'}
 ];
}

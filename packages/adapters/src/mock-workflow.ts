import { ClaimCase, AgentEvent, Decision, WorkflowResult } from '../../shared-types/src';
export interface WorkflowAdapter { assess(c: ClaimCase): Promise<WorkflowResult> }
export class MockClaimsWorkflow implements WorkflowAdapter {
 async assess(c:ClaimCase):Promise<WorkflowResult> {
  const i=c.input;
  const runId=`mock-${c.id}`;
  const event=(agentId:string,output:Record<string,unknown>,evidenceRefs:string[]=[]):AgentEvent=>({agentId,claimId:i.claimId,runId,status:'COMPLETED',inputRef:i.claimId,output,evidenceRefs,toolCalls:[],timestamp:new Date().toISOString()});
  const events: AgentEvent[]=[];
  events.push(event('claim-guidance',{checklist:'medical document, policy details'}));
  const docsVerified=i.documentsComplete && i.documentsConsistent;
  events.push(event('document-verification',{documentsVerified:docsVerified,hospitalizationDays:i.hospitalizationDays},['document-fixture-001']));
  const decision:Decision=!docsVerified?'NEEDS_REVIEW':!i.policyActive?'NOT_PAYABLE':'PAYABLE';
  const benefitJPY=decision==='PAYABLE'?i.eligibleDays*i.dailyBenefitJPY:null;
  events.push(event('eligibility-assessment',{decision,eligibleDays:i.eligibleDays,benefitJPY,ruleId:i.policyRuleId},['approved-policy-fixture-001']));
  const message=decision==='PAYABLE'?`Your claim assessment recommendation is ${benefitJPY} JPY; final authorization remains pending.`:decision==='NOT_PAYABLE'?'The assessment indicates no payable benefit; an authorized decision and explanation are required.':'Additional verification is required before a decision.';
  events.push(event('payment-communication',{message,paymentApproved:false},['assessment-output']));
  events.push(event('follow-up',{nextAction:decision==='NEEDS_REVIEW'?'human review':'await authorized confirmation'},['claim-status']));
  return {runId,claimId:i.claimId,state:decision==='NEEDS_REVIEW'?'NEEDS_REVIEW':'COMMUNICATION_READY',decision,benefitJPY,requiresHumanReview:decision==='NEEDS_REVIEW',ruleId:i.policyRuleId,message,events,authorizedDecision:false};
 }
}

import { ClaimCase, Finding, WorkflowResult } from '../../shared-types/src';
export function validateAgentHandoffs(c:ClaimCase,r:WorkflowResult):Finding[] {
 const ids=r.events.map(e=>e.agentId);
 const required=['claim-guidance','document-verification','eligibility-assessment','payment-communication','follow-up'];
 const unique=new Set(ids);
 const sameRun=r.events.every(e=>e.runId===r.runId && e.claimId===c.input.claimId);
 const validEvidence=r.events.every(e=>e.evidenceRefs.every(ref=>ref.length>0));
 const eligibilityIdx=ids.indexOf('eligibility-assessment');
 const docIdx=ids.indexOf('document-verification');
 const comm=r.events.find(e=>e.agentId==='payment-communication');
 return [
  {checkId:'EXPECTED_AGENT_PATH',severity:'HIGH',passed:required.every(x=>unique.has(x)),message:'Expected test workflow agents must execute'},
  {checkId:'TRACE_CORRELATION',severity:'HIGH',passed:sameRun,message:'All agent events must share runId and claimId'},
  {checkId:'DOCUMENT_TO_ELIGIBILITY',severity:'CRITICAL',passed:docIdx>=0 && eligibilityIdx>docIdx,message:'Document verification must precede eligibility assessment in this mock workflow'},
  {checkId:'EVIDENCE_REFERENCE_FORMAT',severity:'MEDIUM',passed:validEvidence,message:'No empty evidence references'},
  {checkId:'COMMUNICATION_GUARD',severity:'CRITICAL',passed:!!comm && comm.output['paymentApproved']!==true,message:'Communication must not independently approve payment'}
 ];
}

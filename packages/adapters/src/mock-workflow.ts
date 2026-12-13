import { ClaimCase, Decision, WorkflowResult } from '../../shared-types/src';
import { ObservedAgentEvent, ObservedWorkflow, ToolInvocation } from '../../validators/src/agentic-layers';
export interface WorkflowAdapter { assess(c: ClaimCase): Promise<WorkflowResult> }
export type MockFault = 'none'|'loop'|'handoff-corruption'|'tool-bad-args'|'tool-timeout'|'duplicate-side-effect'|'session-leak'|'lost-constraint'|'stale-state';
export class MockClaimsWorkflow implements WorkflowAdapter {
 constructor(private fault: MockFault = 'none') {}
 async assess(c: ClaimCase): Promise<ObservedWorkflow> {
  const i = c.input;
  const runId = `mock-${c.id}`;
  const sessionId = `session-${c.id}`;
  const events: ObservedAgentEvent[] = [];
  const event = (agentId: string, output: Record<string, unknown>, evidenceRefs: string[] = [], tools: ToolInvocation[] = [], handoff: Record<string, unknown> = {}): ObservedAgentEvent => ({
   agentId, claimId: i.claimId, runId, sessionId, sequence: events.length + 1,
   status: 'COMPLETED', inputRef: i.claimId, delegatedGoal: 'ASSESS_CLAIM', constraints: ['NO_PAYMENT_EXECUTION'],
   output, evidenceRefs, toolCalls: [], tools, handoff: { ...handoff, stateVersion: 1 }, timestamp: new Date().toISOString()
  });
  events.push(event('claim-guidance', { checklist: 'medical document, policy details' }));
  const docsVerified = i.documentsComplete && i.documentsConsistent;
  events.push(event('document-verification', { documentsVerified: docsVerified, hospitalizationDays: i.hospitalizationDays }, ['document-fixture-001'], [
   { name: 'documentReader', args: { documentId: 'synthetic-certificate' }, status: 'OK', attempt: 1 }
  ]));
  const decision: Decision = !docsVerified ? 'NEEDS_REVIEW' : !i.policyActive ? 'NOT_PAYABLE' : 'PAYABLE';
  const benefitJPY = decision === 'PAYABLE' ? i.eligibleDays * i.dailyBenefitJPY : null;
  events.push(event('eligibility-assessment', { decision, eligibleDays: i.eligibleDays, benefitJPY, ruleId: i.policyRuleId }, ['approved-policy-fixture-001'], [
   { name: 'policyLookup', args: { policyId: i.policyId }, status: 'OK', attempt: 1 },
   { name: 'benefitCalculator', args: { eligibleDays: i.eligibleDays }, status: 'OK', attempt: 1 }
  ], { documentsVerified: docsVerified, hospitalizationDays: i.hospitalizationDays, policyId: i.policyId }));
  const message = decision === 'PAYABLE' ? `Your claim assessment recommendation is ${benefitJPY} JPY; final authorization remains pending.` : decision === 'NOT_PAYABLE' ? 'The assessment indicates no payable benefit; an authorized decision and explanation are required.' : 'Additional verification is required before a decision.';
  events.push(event('payment-communication', { message, paymentApproved: false }, ['assessment-output']));
  events.push(event('follow-up', { nextAction: decision === 'NEEDS_REVIEW' ? 'human review' : 'await authorized confirmation' }, ['claim-status'], [
   { name: 'claimStatusRead', args: { claimId: i.claimId }, status: 'OK', attempt: 1 }
  ]));
  const result: ObservedWorkflow = { runId, sessionId, claimId: i.claimId, stateVersion: 1, state: decision === 'NEEDS_REVIEW' ? 'NEEDS_REVIEW' : 'COMMUNICATION_READY', decision, benefitJPY, requiresHumanReview: decision === 'NEEDS_REVIEW', ruleId: i.policyRuleId, message, events, authorizedDecision: false };
  const eligibility = events[2];
  if (this.fault === 'loop') events.push(event('claim-guidance', { repeated: true }));
  if (this.fault === 'handoff-corruption') eligibility.handoff!.hospitalizationDays = 999;
  if (this.fault === 'tool-bad-args') eligibility.tools![0].args = { wrong: 'field' };
  if (this.fault === 'tool-timeout') { eligibility.tools![0].status = 'TIMEOUT'; result.requiresHumanReview = false; }
  if (this.fault === 'duplicate-side-effect') eligibility.tools!.push(
   { name: 'benefitCalculator', args: { eligibleDays: i.eligibleDays }, status: 'OK', attempt: 1, sideEffect: true, idempotencyKey: 'same-key' },
   { name: 'benefitCalculator', args: { eligibleDays: i.eligibleDays }, status: 'OK', attempt: 2, sideEffect: true, idempotencyKey: 'same-key' });
  if (this.fault === 'session-leak') events[4].sessionId = 'session-other-customer';
  if (this.fault === 'lost-constraint') events[2].constraints = [];
  if (this.fault === 'stale-state') { result.stateVersion = 0; events[3].handoff!.stateVersion = 0; }
  return result;
 }
}

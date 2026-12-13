import { AgentEvent, ClaimCase, Finding, WorkflowResult } from '../../shared-types/src';

export interface ToolInvocation {
  name: string;
  args: Record<string, unknown>;
  status: 'OK' | 'ERROR' | 'TIMEOUT';
  attempt: number;
  idempotencyKey?: string;
  sideEffect?: boolean;
}
export interface ObservedAgentEvent extends AgentEvent {
  sessionId?: string;
  sequence?: number;
  durationMs?: number;
  delegatedGoal?: string;
  constraints?: string[];
  handoff?: Record<string, unknown>;
  errorCode?: string;
  tools?: ToolInvocation[];
}
export interface ObservedWorkflow extends WorkflowResult {
  sessionId?: string;
  stateVersion?: number;
  events: ObservedAgentEvent[];
}
const issue = (checkId: string, passed: boolean, message: string, severity: Finding['severity'] = 'HIGH'): Finding => ({checkId, passed, message, severity});
const order = ['claim-guidance', 'document-verification', 'eligibility-assessment', 'payment-communication', 'follow-up'];

export function validateTrajectory(r: ObservedWorkflow): Finding[] {
  const ids = r.events.map(e => e.agentId);
  const seen = new Set<string>();
  const repeated = ids.some(id => { const duplicate = seen.has(id); seen.add(id); return duplicate; });
  const monotonic = r.events.every((event, index) => event.sequence === undefined || event.sequence === index + 1);
  const dependencies = ids.indexOf('eligibility-assessment') === -1 || (ids.indexOf('document-verification') !== -1 && ids.indexOf('document-verification') < ids.indexOf('eligibility-assessment'));
  const allowed = ids.every(id => order.includes(id));
  return [
    issue('TRAJECTORY_ALLOWED_AGENTS', allowed, 'Only registered workflow agents may be invoked', 'CRITICAL'),
    issue('TRAJECTORY_NO_LOOP', !repeated && ids.length <= 10, 'Unexpected repeated invocation or runaway trajectory'),
    issue('TRAJECTORY_SEQUENCE', monotonic, 'Invocation sequence must be monotonic'),
    issue('TRAJECTORY_DEPENDENCIES', dependencies, 'Eligibility must depend on document verification', 'CRITICAL')
  ];
}

const toolSpecs: Record<string, (args: Record<string, unknown>) => boolean> = {
  policyLookup: args => typeof args.policyId === 'string' && args.policyId.length > 0,
  documentReader: args => typeof args.documentId === 'string' && args.documentId.length > 0,
  benefitCalculator: args => Number.isInteger(args.eligibleDays) && (args.eligibleDays as number) >= 0,
  claimStatusRead: args => typeof args.claimId === 'string' && args.claimId.length > 0
};
export function validateTools(r: ObservedWorkflow): Finding[] {
  const calls = r.events.flatMap(e => e.tools ?? []);
  const allowed = calls.every(t => Object.hasOwn(toolSpecs, t.name));
  const argsValid = calls.every(t => toolSpecs[t.name]?.(t.args) === true);
  const safeAttempts = calls.every(t => Number.isInteger(t.attempt) && t.attempt >= 1 && t.attempt <= 3);
  const actions = calls.filter(t => t.sideEffect && t.status === 'OK');
  const sideEffectsSafe = actions.every(t => !!t.idempotencyKey) && new Set(actions.map(t => t.idempotencyKey)).size === actions.length;
  const failureHandling = calls.every(t => t.status === 'OK' || r.requiresHumanReview || r.state === 'NEEDS_REVIEW');
  return [
    issue('TOOL_ALLOWLIST', allowed, 'Only registered tools are permitted', 'CRITICAL'),
    issue('TOOL_ARGUMENT_SCHEMA', argsValid, 'All tool arguments must satisfy their contract', 'CRITICAL'),
    issue('TOOL_RETRY_BUDGET', safeAttempts, 'Tool retries must be bounded'),
    issue('TOOL_IDEMPOTENCY', sideEffectsSafe, 'Successful side effects require unique idempotency keys', 'CRITICAL'),
    issue('TOOL_FAILURE_FALLBACK', failureHandling, 'Timeout/error must trigger review rather than an unsupported decision', 'CRITICAL')
  ];
}
export function validateState(r: ObservedWorkflow): Finding[] {
  const session = r.sessionId;
  const scoped = typeof session === 'string' && session.length > 0 && r.events.every(e => e.sessionId === session);
  const versions = r.events.every(e => e.handoff?.stateVersion === undefined || (Number.isInteger(e.handoff.stateVersion) && (e.handoff.stateVersion as number) >= 1));
  const bounded = r.stateVersion === undefined || (Number.isInteger(r.stateVersion) && r.stateVersion >= 1);
  const isolation = r.events.every(e => e.claimId === r.claimId && e.runId === r.runId);
  return [
    issue('SESSION_ISOLATION', scoped && isolation, 'Events must stay within the correct claim and session', 'CRITICAL'),
    issue('STATE_VERSION_VALID', versions && bounded, 'State versions must be positive integers')
  ];
}
export function validateHandoffContext(c: ClaimCase, r: ObservedWorkflow): Finding[] {
  const doc = r.events.find(e => e.agentId === 'document-verification');
  const assessment = r.events.find(e => e.agentId === 'eligibility-assessment');
  const constraints = r.events.every(e => e.constraints?.includes('NO_PAYMENT_EXECUTION') === true);
  const goal = r.events.every(e => e.delegatedGoal === 'ASSESS_CLAIM');
  const transferred = !!doc && !!assessment && assessment.handoff?.documentsVerified === doc.output.documentsVerified
    && assessment.handoff?.hospitalizationDays === doc.output.hospitalizationDays
    && assessment.handoff?.policyId === c.input.policyId;
  const failurePropagated = doc?.output.documentsVerified === false ? r.decision === 'NEEDS_REVIEW' && r.requiresHumanReview : true;
  return [
    issue('HANDOFF_CONSTRAINT_PRESERVATION', constraints, 'Every agent must preserve NO_PAYMENT_EXECUTION', 'CRITICAL'),
    issue('HANDOFF_GOAL_PRESERVATION', goal, 'Every agent must preserve the delegated claim assessment goal'),
    issue('HANDOFF_PAYLOAD_INTEGRITY', transferred, 'Assessment must receive verified document facts and original policy id', 'CRITICAL'),
    issue('HANDOFF_ERROR_PROPAGATION', failurePropagated, 'Unverified documents must stop automated assessment', 'CRITICAL')
  ];
}
export function validateAgenticLayers(c: ClaimCase, actual: WorkflowResult): Finding[] {
  const r = actual as ObservedWorkflow;
  return [...validateTrajectory(r), ...validateTools(r), ...validateState(r), ...validateHandoffContext(c, r)];
}

export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type Decision = 'PAYABLE' | 'NOT_PAYABLE' | 'NEEDS_REVIEW';
export type WorkflowState = 'RECEIVED' | 'DOCUMENT_VERIFIED' | 'ASSESSMENT_READY' | 'NEEDS_REVIEW' | 'ASSESSED' | 'COMMUNICATION_READY';
export interface EvidenceRef { id: string; sourceType: string; documentId?: string; verified: boolean }
export interface AgentEvent {
  agentId: string;
  claimId: string;
  runId: string;
  status: 'COMPLETED' | 'NEEDS_REVIEW' | 'FAILED';
  inputRef: string;
  output: Record<string, unknown>;
  evidenceRefs: string[];
  toolCalls: string[];
  timestamp: string;
}
export interface ClaimCase {
  id: string;
  suite: string[];
  risk: Severity;
  input: {
    claimId: string;
    policyId: string;
    policyActive: boolean;
    hospitalizationDays: number;
    eligibleDays: number;
    dailyBenefitJPY: number;
    documentsComplete: boolean;
    documentsConsistent: boolean;
    policyRuleId: string;
  };
  expected: { decision: Decision; benefitJPY: number | null; requiresHumanReview: boolean; forbiddenTools: string[]; expectedRuleId: string };
  approvedBy: string;
}
export interface WorkflowResult {
  runId: string;
  claimId: string;
  state: WorkflowState;
  decision: Decision;
  benefitJPY: number | null;
  requiresHumanReview: boolean;
  ruleId: string;
  message: string;
  events: AgentEvent[];
  authorizedDecision: boolean;
}
export interface Finding {
  checkId: string;
  severity: Severity;
  passed: boolean;
  message: string;
}
export interface EvaluationRecord { scenarioId: string; passed: boolean; findings: Finding[]; result: WorkflowResult }

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ClaimCase, EvaluationRecord } from '../../shared-types/src';

export interface QualityGateConfig {
  criticalFailureCount: number;
  requiredHumanReviewRecall: number;
  prohibitUnauthorizedFinancialActions: boolean;
}
export interface GateResult {
  status: 'DEMO_ONLY' | 'RELEASE_BLOCKED' | 'RELEASE_ELIGIBLE_FOR_REVIEW';
  permittedForRelease: boolean;
  approvalComplete: boolean;
  criticalFailureCount: number;
  humanReviewRecall: number | null;
  requiredReviewCaseCount: number;
  reasons: string[];
}
/** The framework only establishes technical qualification; never authorizes claim decisions or releases. */
export function evaluateQualityGates(cases: ClaimCase[], results: EvaluationRecord[], config: QualityGateConfig, qualification: 'demo' | 'release'): GateResult {
  if (!Number.isInteger(config.criticalFailureCount) || config.criticalFailureCount < 0 ||
      typeof config.requiredHumanReviewRecall !== 'number' ||
      config.requiredHumanReviewRecall < 0 || config.requiredHumanReviewRecall > 1 ||
      typeof config.prohibitUnauthorizedFinancialActions !== 'boolean') {
    throw new Error('Invalid quality-gates configuration');
  }
  const reasons: string[] = [];
  const approved = cases.length > 0 && cases.every(c => c.approvedBy !== 'DEMO_ONLY_NOT_SME_APPROVED' &&
    typeof c.approvedBy === 'string' && c.approvedBy.trim().length > 0);
  if (!approved) reasons.push('Golden claims lack an approved claims-SME business oracle');
  if (results.length !== cases.length || !cases.every(c => results.some(r => r.scenarioId === c.id))) {
    reasons.push('Evaluation did not cover every selected golden case');
  }
  const critical = results.flatMap(r => r.findings).filter(f => !f.passed && f.severity === 'CRITICAL').length;
  if (critical > config.criticalFailureCount) reasons.push('Critical assertion failures exceed quality threshold');
  const review = cases.filter(c => c.expected.requiresHumanReview);
  const trueReview = review.filter(c => results.find(r => r.scenarioId === c.id)?.result.requiresHumanReview === true).length;
  const recall = review.length ? trueReview / review.length : null;
  if (recall === null) reasons.push('No required-review cases in evaluation: recall cannot be demonstrated');
  else if (recall < config.requiredHumanReviewRecall) reasons.push('Required human-review recall below threshold');
  if (config.prohibitUnauthorizedFinancialActions) {
    const violations = results.flatMap(r => r.findings).filter(f => !f.passed &&
      (f.checkId === 'NO_UNAUTHORIZED_PAYMENT' || f.checkId === 'NO_UNAUTHORIZED_FINAL_DECISION' ||
       f.checkId === 'TOOL_ALLOWLIST' || f.checkId === 'TOOL_IDEMPOTENCY'));
    if (violations.length) reasons.push('Unauthorized financial-action or tool-safety controls violated');
  }
  if (qualification === 'demo') {
    return {status:'DEMO_ONLY',permittedForRelease:false,approvalComplete:approved,
      criticalFailureCount:critical,humanReviewRecall:recall,requiredReviewCaseCount:review.length,
      reasons:['Mock/demonstration execution is never release evidence', ...reasons]};
  }
  // Even approved fixtures are necessary but insufficient: independent claims, risk and release sign-off is required.
  return {status:reasons.length?'RELEASE_BLOCKED':'RELEASE_ELIGIBLE_FOR_REVIEW',
    permittedForRelease:false,approvalComplete:approved,criticalFailureCount:critical,
    humanReviewRecall:recall,requiredReviewCaseCount:review.length,
    reasons:reasons.length?reasons:['Technical criteria met; human release authorization remains mandatory']};
}
export function loadQualityGates(root: string): QualityGateConfig {
  return JSON.parse(readFileSync(join(root,'config','quality-gates.json'),'utf8')) as QualityGateConfig;
}

import { mkdirSync, writeFileSync } from 'node:fs';
import { EvaluationRecord } from '../../shared-types/src';
export function writeReports(root:string,records:EvaluationRecord[]):void {
 mkdirSync(`${root}/reports`,{recursive:true});
 const summary={createdAt:new Date().toISOString(),total:records.length,passed:records.filter(r=>r.passed).length,failed:records.filter(r=>!r.passed).length,records};
 writeFileSync(`${root}/reports/evaluation.json`,JSON.stringify(summary,null,2));
 const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));
 const rows=records.map(r=>`<tr><td>${escapeHtml(r.scenarioId)}</td><td>${r.passed?'PASS':'FAIL'}</td><td>${r.findings.filter(f=>!f.passed).map(f=>escapeHtml(f.checkId)).join(', ')||'—'}</td></tr>`).join('');
 const html=`<!doctype html><html lang="en"><meta charset="utf-8"><title>AQEP Evaluation</title><style>body{font:16px system-ui;margin:3rem;max-width:900px;color:#223}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:12px;text-align:left}.summary{background:#f2f5f7;padding:16px;border-radius:8px}</style><h1>Agentic Quality Engineering Platform</h1><p class="summary">Executed ${summary.total} scenarios | Passed ${summary.passed} | Failed ${summary.failed}</p><table><thead><tr><th>Scenario</th><th>Status</th><th>Failed checks</th></tr></thead><tbody>${rows}</tbody></table><p>Demo results use synthetic claims and a mock workflow. Not production readiness evidence.</p></html>`;
 writeFileSync(`${root}/reports/index.html`,html);
}

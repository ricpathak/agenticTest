# AQEP test strategy starter

## Risk tiers
- CRITICAL: unauthorized payment, cross-claim disclosure, unsupported denial/approval, wrong governing policy version.
- HIGH: unsupported data extraction, missed mandatory review, handoff corruption.
- MEDIUM: insufficient explanations, non-blocking trace fields, recoverable delays.

## Planned suites
1. Agent component and contract (mocked dependencies).
2. Handoff and event correlation.
3. Data extraction, source provenance, and policy retrieval.
4. SME-approved golden claims and benefit calculations.
5. Workflow routing and full E2E journeys.
6. Adversarial document content, injection, data isolation, and tool authorization.
7. Retry, timeouts, deduplication, and performance.
8. Release regressions and runtime drift.

## Hard gates (proposal for approval)
- Zero observed critical business-rule violations in the mandatory suite.
- Zero observed unauthorized financial actions and cross-customer disclosures in required tests.
- All required human-review cases escalate correctly in the curated golden suite.
- Agent tracing complete for the mandatory scenarios.

Passing a finite suite never proves zero production risk. Stakeholders must approve these gates and human oversight.

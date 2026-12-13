# AQEP business overview

The Agentic Quality Engineering Platform (AQEP) is a test harness for checking whether an AI-assisted workflow follows expected business rules and safety boundaries. It runs defined scenarios, inspects what happened, and produces evidence for business and engineering teams to review.

```mermaid
flowchart LR
    owners["Business and claims experts<br/>Set scenarios, expected outcomes,<br/>and safety boundaries"]
    cases["Product test pack<br/>Synthetic cases and<br/>business expectations"]
    runner["AQEP evaluation runner<br/>Selects scenarios and<br/>starts a test"]
    adapter{"Workflow adapter"}
    mock["Default: deterministic<br/>mock workflow"]
    endpoint["Optional: HTTPS<br/>dry-run endpoint<br/>(placeholder contract)"]
    agents["Example agent journey<br/>Guide → Verify documents →<br/>Assess eligibility → Communicate → Follow up"]
    trace["Observed run<br/>Outcomes, tool calls,<br/>handoffs, and state"]
    checks["Quality checks<br/>Business outcomes • Agent path<br/>Tool use • State isolation<br/>Handoffs and safety"]
    review["Flag for human review<br/>when evidence is missing<br/>or conflicting"]
    report["Evaluation report<br/>Pass/fail and findings<br/>(JSON + HTML)"]
    team["Teams review evidence<br/>and decide what changes<br/>are acceptable"]
    boundary["Control boundary<br/>No payment execution<br/>or final claim authorization"]

    owners --> cases --> runner --> adapter
    adapter -->|"default"| mock
    adapter -.->|"optional, dry-run only"| endpoint
    mock --> agents --> trace
    endpoint --> trace
    trace --> checks --> report --> team
    checks -.->|"review outcome in test"| review
    boundary -.-> agents
    boundary -.-> checks
```

## What this means

- **Start with business-approved examples:** test cases describe expected outcomes and when a case should be escalated.
- **Run the same checks repeatedly:** the runner can be used locally or in a CI pipeline; results are saved as reports.
- **Inspect more than the final answer:** AQEP checks the outcome as well as the agent sequence, tool usage, shared state, and handoffs.
- **Keep authority separate:** the example workflow can recommend an outcome or flag a need for review, but it does not authorize or execute a payment.

## Important scope note

The checked-in workflow and claim data are synthetic demonstrations. The default is a deterministic mock; the optional HTTP adapter is a dry-run placeholder that still needs a reviewed contract and strict response validation. A “human review” outcome is recorded in the test result—it does not route a case to a real reviewer. Passing these tests is not proof of production readiness or real-world accuracy.

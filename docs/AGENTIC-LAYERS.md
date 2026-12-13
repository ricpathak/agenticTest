# AQEP v0.2 — Five-layer agentic mock evaluation

## Validation matrix

1. **Outcome and intent (partial)** — existing business evaluator compares synthetic expected claim recommendation, amounts, escalation, and communication.
2. **Observable trajectory** — registered agent IDs, duplicate invocation/loop check, ordering, dependency check.
3. **Tool execution (mock)** — allowlist, argument contracts, three-attempt budget, side-effect idempotency keys, timeout fallback.
4. **Memory and state (mock)** — claim/session isolation, state-version guard, multi-turn correction, stale facts, customer ownership, verification provenance.
5. **Multi-agent handoffs** — document facts and policy ID preserved, delegated goal and restrictions propagated, missing documents cause review.

## Local verification

```bash
npm test
npm run eval:mvp1
npm run eval:regression
```

Expected for the checked-in synthetic suite: 17 unit tests, 2 MVP1 cases, and 4 regression cases. The fault-injection tests intentionally produce a failing *evaluation* and then assert that the validator detected the failure; therefore the unit test itself passes.

## Known limitations

- **No real LLM evaluation:** correctness and policy grounding are still synthetic and deterministic.
- **No full external API fault proxy:** timeouts, duplicated effects and invalid arguments are injected into mock telemetry, not an actual backend.
- **No long-term memory integration:** only synthetic multi-turn state snapshots are checked.
- **Trajectory tests inspect observable events, not hidden model reasoning.**
- The demonstration simulates five agents in sequence; actual MVP1 agent selection and branching remain to be agreed with the architect.
- The data and benefit rules are synthetic. These results do not constitute production authorization or SME-adjudicated accuracy.
- The rule that marks every repeated agent call as a loop is intentionally conservative for this linear mock workflow. Replace it with a configured workflow graph and loop budgets for real agents.
- A valid tool argument schema here is a minimal mocked contract, not full Zod/JSON Schema integration.

## Next milestones

Define a versioned agent trace envelope, real API contract validation, fault proxy, workflow graph invariants, approved golden dataset and an authenticated internal results store.

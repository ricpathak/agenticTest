# Agentic Quality Engineering Platform (AQEP) — Foundation v0.1

A **working, dependency-free starter** for a framework-agnostic QA platform using TypeScript and Node.js. It contains the five proposed health-claims agents as deterministic mocks, reusable assessment and handoff assertions, synthetic golden scenarios, a CLI, tests, JSON/HTML reporting, and a Jenkins scripted pipeline example.

> **Demo only:** All data, policy rules, and benefits are synthetic. Proposed future-state agents are **not** confirmed MVP1 scope. The starter does not adjudicate or pay real claims.

## Quick start

Requirements: Node 20+ and TypeScript compiler (`tsc`). In your project environment install TypeScript as a development dependency if not globally available: `npm install --save-dev typescript @types/node` (then remove the minimal shims in `types/node-shims.d.ts`).

```bash
npm test
npm run eval:mvp1
npm run eval:regression
```

Output: `reports/evaluation.json` and `reports/index.html`.

Use `npm run eval -- --product health-claims --suite all` for all synthetic scenarios.

## Current mock journeys

- `HC-001`: synthetic eligible hospitalization, benefit based on **five hypothetical eligible days**.
- `HC-002`: missing medical evidence → human review.
- `HC-003`: inactive policy → not payable in this simplified demonstration.
- `HC-004`: conflicting medical evidence → human review.

The example deliberately prohibits `executePayment` and `approveClaim` tool calls, independently checks benefit amount, agent handoffs, correlation IDs, and an incorrect customer payment statement.

## Architecture

See `docs/ARCHITECTURE.md` and `docs/TEST-STRATEGY.md`. Product selection and agents are read from `products/health-claims/product.json`; the initial demo simulates all five agents. The product registry and plugin abstractions are **foundation-level**, not yet a finished multi-product onboarding interface.

## Connecting a real approved workflow

Set `AQEP_WORKFLOW_ENDPOINT` (HTTPS) and `AQEP_QA_TOKEN` in the secured test environment. The HTTP adapter submits a dry-run payload, but it assumes a placeholder response format and requires contract review and strict runtime validation before use. Do not send real patient information to the sample endpoint.

## Next implementation milestones

1. Confirm exact MVP1 scope and per-agent interfaces.
2. Add Zod runtime contracts, async polling, tracing and mock fault injection.
3. Have claims experts approve the golden dataset and applicable policy rules.
4. Split common platform evaluators from domain evaluators through a versioned product plugin API.
5. Build permission-bound dashboard and Jenkins quality gate reports.
6. Add adversarial, privacy, integration and performance test packs.


## AQEP v0.2 — Five-layer agentic quality checks

The new [agentic evaluation layers](docs/AGENTIC-LAYERS.md) validate observable execution trajectories, tool argument contracts, mock timeout/retry and idempotency rules, multi-agent handoff context, session isolation and multi-turn corrections. `npm test` includes eight deliberate mock fault scenarios that must be detected by the validators. All claims and outcomes are **synthetic**, and the results are not evidence of real-agent or production readiness.


## Browser-based AQEP Test Studio

Run `npm ci` then `npm run studio` and open http://127.0.0.1:4173. The local Studio executes only checked-in synthetic mock cases, supports fault injection, traces, run history and enforced demo-only release labeling. See [Test Studio guide](docs/TEST-STUDIO.md).

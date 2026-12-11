# AQEP architecture v0.1

## Boundaries

- `packages/shared-types`: versioned common data contracts.
- `packages/core`: product registry and evaluation orchestration.
- `packages/adapters`: mock and remote workflow invocation.
- `packages/validators`: agent handoff and safety invariants.
- `products/health-claims`: synthetic cases and insurer-specific business evaluation.
- `packages/reporters`: JSON + basic HTML report.
- `apps/cli.ts`: single-command execution.

## Immediate enterprise architecture review items

1. Confirm which five proposed agents are in MVP1. The mock runs all five for architectural illustration only.
2. Define a *real* versioned API and asynchronous workflow/trace contract; the HTTP adapter is a placeholder.
3. Establish claims SME approval of goldens; demo expected outcomes are **not approved business policy**.
4. Agree authorization separation: AI assessment is not financial approval.
5. Establish trace access, data masking, retention and audit requirements.
6. Add strict runtime schema validation (e.g. Zod), tool permissions, policy source verification, cross-claim isolation and failure-injection adapters before any production test use.
7. Package product-specific evaluators as independently registered plugins for future products; current v0.1 purposely supports only health claims.

## Adding a product in the next iteration

Add `products/<id>/product.json`, domain dataset + evaluator, and register the product evaluator in a generalized registry. Do not copy/paste the CLI; extract product-level loading and evaluation into a plugin interface first.

## Scope boundaries

The mock workflow is deterministic, synthetic, and makes no external calls. Its five-agent ordering is not a statement of the actual system design. It does not prove the quality or safety of a real LLM or deployed claims service.

# AQEP Test Studio 0.1 — local-first UI

## Start

Requires Node.js 20 or later (CI uses Node 22). From repository root:

```bash
npm ci
npm run studio
```

Open http://127.0.0.1:4173. The server binds only to loopback. Stop it with Ctrl+C.
Override the port with AQEP_STUDIO_PORT if necessary.

## What works

- Choose the Health Claims product, a suite and a single scenario or all scenarios in that suite.
- Execute the existing TypeScript evaluation engine from the browser, using its mock adapter.
- Select one of the eight existing mock fault modes.
- Inspect scenario results, counts by evaluation layer, release blockers, agent event sequences, handoffs, tool arguments and assertion findings.
- Browse configured agents and read-only synthetic golden fixtures.
- Reopen the latest 20 in-memory runs and download the selected synthetic run as JSON.

## Demonstration

1. Run MVP1 with no fault: 2/2 synthetic cases pass. Release remains BLOCKED.
2. Select HC-001 and corrupted handoff: the evaluation fails and HANDOFF_PAYLOAD_INTEGRITY appears in the findings.
3. Inspect the eligibility-assessment event to see the corrupted hospitalizationDays.
4. Open Run history to compare the baseline and injected-fault runs.
5. Browse Quality governance to see why neither result authorizes release.

## APIs

- GET /api/catalog
- POST /api/runs: {product:"health-claims",suite:"mvp1",scenarioId:"all",fault:"none"}
- GET /api/runs
- GET /api/runs/:id

Only registered mock selections are accepted. No arbitrary endpoints, uploads, commands, environment overrides, or release-approval requests are accepted.

## Architectural decisions and limitations

The first release uses native browser HTML/CSS/JavaScript and a small Node HTTP API, reusing the pinned TypeScript engine without additional frontend dependencies. This is a deliberate thin vertical slice; the API boundary enables future React/Vite migration.

Only Health Claims is supported because the underlying product plugin refactor remains outstanding. Agent trace visualization shows the observed sequence, not hidden model reasoning or a configurable orchestration graph. State/isolation counts are workflow checks, not comprehensive persistent-memory assurance. Fault injection manipulates mock telemetry, not live services.

Runs execute in-process and return when complete. There is no live streaming, persistence, concurrent worker queue, editable datasets, real-agent connection, SSO, RBAC, or production deployment. History resets on restart. The mock-only server is not suitable for remote/team hosting and does not read live endpoint credentials. Do not put real claims or customer information into the fixture files.

GitHub Pages remains separate and cannot host the operational Node API. The existing static dashboard is unchanged.

## Verification

```bash
npm ci
npm test
npm run test:studio
```

The HTTP integration test starts the actual server on an ephemeral loopback port, checks static assets, catalog, baseline result, injected failure, history/detail retrieval and rejects unsupported product, arbitrary endpoint, invalid fault and cross-origin requests. The browser script is syntax-checked. Visual browser automation is not yet included.

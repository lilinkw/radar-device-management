# Development plan implementation record

Reviewed the [development plan](docs/DEVELOPMENT_PLAN.md) in P00–P14 order on 2026-12-04. The baseline at `e810526` already had Django inventory transactions, maintenance CRUD and feed, demo seed, and the offline launcher. Its 12 Django tests passed and a clean offline npm install reproduced its tracked Vite bundle.

## Implementation and verification

| Plan | State | Evidence |
| --- | --- | --- |
| P00 | Local baseline verified | Empty SQLite migration, idempotent seed, Django checks and clean offline npm baseline build passed. npm and `package-lock.json` are the supported development workflow. Demo machine details are still due from the operator. |
| P01–P02 | Implemented | Typed page/form transport, TypeScript typecheck and the local Tailwind/shadcn/Lucide shell. A Vite browser run exercised a direct form URL, a CSRF-protected POST, a bound 422 and filter/focus restoration. |
| P03–P06 | Implemented | Additive form context, field-level validation, numbered cabinet positions, counts and route-backed dialogs. The tests cover eligible IDs, name conflicts, protected deletion and unchanged wire fields. |
| P07–P10 | Implemented | Searchable working spares, removal confirmation, safe resize, cabinet transfer, replacement comparison, cascading destination IDs, default status protection and stale-form reload/reconfirmation. Two independent SQLite writers competed for one slot. One won, the other block stayed in storage, and the busy response preserved data. |
| P11–P12 | Implemented | Dashboard inventory/calendar links and live server counts. Multi-tower maintenance, calendar status labels, rescheduling, completion with result, retrospective entry and cancellation. An exclusive midnight end appeared only on the preceding days. |
| P13 | Local checks passed | Bootstrap removed. Offline Chromium exercised keyboard focus, dialog trapping, Escape, and desktop widths 1440, 1366, 1280 and 1920 px. Captured cabinet, replacement, inventory, dashboard, statuses and calendar screenshots. The follow-up compared the nine main screen references and the available dialog renders, then updated the frontend. The Figma Starter limit blocked full renders for some dialog variants; their layout and copy were checked against the Figma layer metadata. |
| P14 | Local checks passed | Clean offline npm install, typecheck and byte-for-byte rebuild. The bundled app opened all five sections in Chromium with external requests blocked and recorded zero non-loopback requests. Launcher restart and backup restored the same inventory location and maintenance result. Target-machine rehearsal and stakeholder sign-off remain open. |

### Reproduce the local checks

- **T01–T04** — Run the [README verification commands](README.md), including the disposable file-backed test run. All 18 Django tests passed on file-backed SQLite with unchanged migrations.
- **T05** — Filter inventory and open a form from the filtered page. Save a duplicate name and confirm the name and status remain with a field error. Cancel with Escape and check that the filter and trigger focus return. Copy a form URL with a deleted cabinet as its background and check its standalone fallback. Interrupt the response after a completed POST and verify that the app requests a read before another write. Fail the destination GET after a successful POST and verify that the app reports a successful save and reloads the committed row.
- **T06** — Rehearse FLW-01 and FLW-02 from their documented fixtures. Two tabs with the same replacement confirmation must accept the first only, preserve the second tab's expected occupant and require a reload. The five-block fixture ended replacement with one working, three broken and one other. A separate eight-block fixture ended replacement with three working and one broken in storage and four working installed. After cabinet deletion all eight were in storage, and repairing the broken record restored eight working blocks. [Workflow specification](docs/UI_UX_SPECIFICATION.md)
- **T07–T08** — Rehearse FLW-03 in an `Asia/Ho_Chi_Minh` browser. Confirm one feed item for both towers and the displayed local start/end, then reschedule, complete with a result, and cancel. Check that canceled items remain visible and inventory totals stay fixed. Repeat the viewport and keyboard checks against the written UI specification.
- **T09** — Launch from the bundled build with no Vite server, block non-loopback requests and use a fresh browser context. Run the backup command, copy its output to a second data directory and launch both the restarted original and restored copy. Compare inventory, maintenance, deep links and assets. The database dump, integrity check and foreign-key check matched at the backup point.

Local acceptance used macOS 26.6.2, Python 3.14.7, Node.js 24.18.0 and Chromium 153.0.8010.12 with Vietnam time. Results apply to the working tree based on `e810526` and its regenerated bundle.

## Release decisions and remaining checks

- [ ] **D1 · Stakeholder** — Confirm that replacement preserves both block records without history.
- [ ] **D2/D3 · Stakeholder** — Confirm the treatment of historical and active maintenance links. The application rejects deletion of every linked tower. Archival needs an approved policy.
- [ ] **Target machine · Demo operator** — Record OS, Python, browser, Vietnam timezone and whether disconnected installation is required. If it is, prepare a matching wheelhouse and verify installation with the index disabled.
- [ ] **Visual review · Reviewer** — Check the remaining dialog variants against full Figma renders and confirm the target-machine typography.
- [ ] **Walkthrough · Stakeholder and demo operator** — Run the project-context demo and FLW-01/02/03 on the target machine. Record the release revision and sign-off. [Project context](docs/PROJECT_CONTEXT.md)

P1 remains after P0 sign-off. See the [deferred backlog](docs/DEVELOPMENT_PLAN.md#8-risks-and-decisions).

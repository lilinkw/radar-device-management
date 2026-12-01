# Next steps for the radar inventory MVP

The React UI, Django services, SQLite schema, demo seed and local frontend bundle are implemented. The last verification passed all 10 Django tests and exercised the React UI in Chromium with external requests blocked. The remaining work centers on inventory integrity and acceptance on the demo machine. [Project context §§10–14](docs/PROJECT_CONTEXT.md) · [Technical design §§9–12](docs/TECHNICAL_DESIGN.md)

## P0 · Settle the open business rules

| Decision | Current behavior | Action |
| --- | --- | --- |
| D1 · Replacement history | Replacement preserves both block records. No history or recent-replacement count is stored. | [ ] Ask the stakeholder whether to keep this behavior. If history is required, agree on the record and reporting period before changing the schema. |
| D2 · Towers with historical maintenance | Deletion is rejected for every tower linked to maintenance. | [ ] Choose between retaining that restriction and archiving towers with completed or cancelled events. Record the choice and its acceptance test. |
| D3 · Towers with active maintenance | The same restriction protects scheduled and in-progress events. | [ ] If archival is approved, confirm how active events must be resolved before archival. |

- [ ] Apply the approved D2/D3 policy in the service, confirmation screen and tests. A rejected request must preserve slots, blocks and event links. If archival is selected, verify that historical details retain the tower, active counts exclude it and new events cannot select it. Update the decision records once the stakeholder approves them.

## P0 · Verify inventory correctness

These checks can proceed while the policy decisions are pending.

- [ ] **Test competing writes to one slot.** Use two independent connections to file-backed SQLite. Submit two installations into the same empty slot. Exactly one block should occupy it, the other should remain in storage, and both records should survive. Exercise the database-busy response and verify the Vietnamese retry message. [Service code](apps/backend/radar/services.py) · [Existing tests](apps/backend/radar/tests.py)
- [ ] **Complete direct database constraint coverage.** The existing suite checks duplicate names, slot occupancy, slot positions, classification and default uniqueness. Add direct write tests for invalid maintenance ranges and states, duplicate maintenance–tower links and dangling foreign keys. Check failures at the transaction boundary.
- [ ] **Reconcile what the operator sees.** Run the existing eight-block scenario through the React screens. After replacement, verify three working and one broken block in storage, four working blocks installed, and eight blocks overall. After cabinet deletion, verify all eight are in storage. Check dashboard and cabinet counts against the same records. [Expected sequence in §12](docs/PROJECT_CONTEXT.md)
- [ ] **Check stale confirmations in the browser.** Open a replacement confirmation in two tabs and submit the first. The second submission must leave both locations intact and show a Vietnamese error. With no working spare available, verify that removal remains available.

## P0 · Accept the demo on the target machine

- [ ] **Package the Vite build.** Include the React source, workspace lockfile, compiled assets, app shell and licenses in the same revision. From a clean checkout, run the README verification commands and open all five navigation sections using the supplied bundle. [Build and launch instructions](README.md)
- [ ] **Confirm the deployment environment.** Record the demo OS, Python version, browser and Vietnam timezone. Runtime must work offline. If installation must also work offline, prepare a matching wheelhouse and install into a fresh environment with networking disabled.
- [ ] **Rehearse maintenance end to end.** Create a multi-day event for two towers, edit its time, then complete it with a result. Verify a single calendar entry, both towers in its details, correct local times and an exclusive midnight end. Check that cancelled events remain visible and that inventory totals stay unchanged.
- [ ] **Verify persistence and recovery.** Use a disposable database. Change a block location and a maintenance result, restart the app offline, and verify both values. Restore a backup into a second data directory and compare it with the state at backup time. [Backup script](scripts/backup.py)
- [ ] **Run the stakeholder walkthrough.** Follow the demo scenario in project context §13 on the target machine. Record the tested revision, any failed steps and the disposition of D1–D3 before marking the MVP accepted.

## P1 · After P0 acceptance

- [ ] Consider a maintenance list, date-click creation and overdue highlighting.
- [ ] Agree which event states count as conflicts before implementing overlap prevention for shared towers.
- [ ] Prioritize broken-block shortcuts, cabinet reordering, replacement-stock messaging and dashboard auto-refresh based on demo feedback. [P1 scope in §10](docs/PROJECT_CONTEXT.md)

# Radar Equipment Inventory and Maintenance Management System

## Technical design and implementation handoff

Date: 2026-12-01 | Version: 0.1 | Status: proposed technical baseline; not implemented.
Authoritative requirements: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), v1.0. This document supplements it, not replaces it. Confirmed requirements prevail. Read both before coding. No repository code was provided for inspection.

**Implementation revision (2026-12-02).** The monorepo places Django and the SQLite migrations in `apps/backend/` and the Vite and React Router application in `apps/web/`. React Router handles navigation, loads page data from Django under `/api/` and submits form data with a CSRF token. Django returns validation errors or the destination for a successful submission. During development, Vite proxies `/api/` to Django on loopback. For the demo, Django serves the generated HTML shell and assets from `apps/web/dist/`. The repository-root `data/` directory remains the default SQLite location. This revision supersedes the frontend architecture, repository layout and HTTP response format proposed below. The domain rules and URL paths used by the operator still apply.

## 1. Decisions and implementation gates

| ID | Recommendation | State |
|---|---|---|
| D1 | No replacement table, history or recent replacement counts. | Stakeholder approval pending; implement core replacement without logging. |
| D2 | Hard-delete unreferenced towers; archive towers with maintenance history, after detaching blocks and removing cabinets/slots. | Approval pending. Until approved, reject deletion of any referenced tower without modifying inventory. |
| D3 | Reject deletion/archival while SCHEDULED or IN_PROGRESS maintenance references tower. Resolve by completing, cancelling or reassigning event. | Approval pending; recommended safeguard. |
| D4 | Adopt seven domain tables, nullable unique slot FK, derived capacity and statistics. | Technical recommendation. |
| D5 | Status colors; optional description/result; simple Vietnamese forms and tables; custom-status distribution optional after core counts. | Technical recommendation. |
| T1 | Django 5.2 LTS, Python 3.13, SQLite, Bootstrap 5.3, FullCalendar 6.x standard bundle. | Proposed; use existing team familiarity if materially faster. |
| T2 | Single localhost modular monolith, server-rendered pages, no separate SPA/API or authentication. | Proposed. |
| T3 | Normalize block names using Unicode NFC + trim; case-sensitive uniqueness after normalization. Case variants distinct. Reject empty names. | Proposed; explicit MVP convention. |
| T4 | Default status can be renamed/recolored but not deleted, reclassified or replaced. Other status names trimmed and unique (case-sensitive). | Proposed UI convention. |
| T5 | Vietnam timezone, UTC persistence, local browser/calendar configured for Asia/Ho_Chi_Minh. | Proposed; confirm demo machine timezone. |
| T6 | No strict maintenance state machine; allow manual status edits and retrospective DONE. Archived tower links cannot be newly added; retain existing historic links; prevent active events referencing archived towers if D2/D3 adopted. | Proposed; consistent with D2/D3, no event deletion UI. |
| T7 | Cabinet order appends at creation/transfer; capacity minimum 1; no reordering UI at P0. | Proposed; no arbitrary system-wide capacity limit. |

Remaining practical inputs: team stack familiarity, demo OS, Python availability, whether installation must be fully offline as well as runtime, and whether one-click executable packaging is required. Assume one developer familiar with Django, a local computer with Python and modern browser, and a launch script rather than a standalone executable. Verify these on Day 1. No need to reopen other business requirements. If D1 changes, revise schema and tests; if D2/D3 remain unresolved, use fail-closed behavior for referenced towers and flag incomplete acceptance of that flow. Do not silently treat proposals as confirmed.

## 2. Architecture and scope

Local browser -> localhost HTTP -> Django views/forms/templates -> business services -> Django ORM -> SQLite file. Separate logical modules: inventory/statuses, towers/cabinets/slots, maintenance, dashboard. Keep all in one Django project and one domain app to avoid cross-app migration complexity. Bootstrap CSS/JS and FullCalendar locale/bundle are vendored locally; use system fonts; vanilla JavaScript only for UI interactions and calendar. No Node runtime/build required. No DRF, SPA, Redis, Celery, Docker requirement, remote API, or internet dependency. No login, users, roles, live radar integration, compatibility checks, histories (D1), import/export, undo, bulk flows, multi-storage or extra domain features. P1 as baseline section 10; defer by default.

Django 5.2 LTS is supported through April 2028; pin verified compatible patch releases. Suggested Django==5.2.19 as of 2026-12-01. Verify dependencies on target OS, including tzdata for Windows if necessary. FullCalendar 6.x standard non-premium release: pin after verifying offline global bundle, Vietnamese locale and month view. Reference: https://www.djangoproject.com/download/ ; https://docs.djangoproject.com/en/5.2/ref/databases/ ; https://fullcalendar.io/docs/v6/event-parsing .

## 3. Repository layout

```text
radar-management/
  manage.py
  requirements.txt
  README.md
  docs/PROJECT_CONTEXT.md
  docs/TECHNICAL_DESIGN.md
  config/{settings,urls,wsgi}.py
  radar/
    models.py
    migrations/
    forms/{inventory,towers,statuses,maintenance}.py
    services/{inventory,towers,statuses,maintenance}.py
    selectors.py
    views/{inventory,towers,statuses,maintenance,dashboard}.py
    urls.py
    management/commands/seed_demo.py
    tests/{test_inventory,test_towers,test_statuses,test_maintenance,test_views}.py
  templates/{base,dashboard,inventory,towers,statuses,maintenance}/
  static/vendor/{bootstrap,fullcalendar}/
  static/radar/{app.css,calendar.js}/
  data/                  # SQLite file, ignored by git
  scripts/               # setup and launch for target OS
```

Use package __init__.py files. Avoid generic repositories, DTO frameworks, signals for inventory side effects, and service abstractions beyond concrete use cases. Views validate forms and dispatch services; selectors own shared read queries. ModelForm save must not bypass service validation. No publicly reachable Django admin or auth routes. Use CSRF, template escaping and parameterized ORM queries.

## 4. Physical database specification

All entity IDs use Django BigAutoField (SQLite integer PK). Use explicit db_table names. String fields use CharField with server-side length validation, nonblank where required. Text fields default empty. Set FK indexes via ORM defaults, and constraints via migrations. No duplicated storage/location, capacity or aggregate columns. Proposed field lengths below can be adjusted without changing business requirements.

| Table | Fields and constraints |
|---|---|
| radar_towers | id PK; name varchar(150) required; archived_at datetime nullable (D2), indexed if useful |
| cabinets | id PK; radar_tower_id required FK PROTECT; name varchar(150) required; display_order positive integer; UNIQUE(tower_id, display_order) |
| cabinet_slots | id PK; cabinet_id required FK PROTECT; position positive integer; UNIQUE(cabinet_id, position) |
| block_statuses | id PK; name varchar(100) UNIQUE; classification varchar(7) CHECK IN ('WORKING','BROKEN','OTHER'); color varchar(7) validated as #RRGGBB; is_default boolean default false; partial UNIQUE(is_default) WHERE is_default=true; CHECK(not is_default OR classification='OTHER') |
| blocks | id PK; name varchar(150) UNIQUE, NFC and trimmed by service; status_id required FK PROTECT; slot_id nullable unique FK PROTECT (Django OneToOneField); index status_id |
| maintenances | id PK; owner_name varchar(150) required; start_time and end_time required datetime; CHECK(end_time > start_time); status varchar(12) CHECK IN ('SCHEDULED','IN_PROGRESS','DONE','CANCELLED'); description text blank; result text blank; index start_time, end_time as useful |
| maintenance_towers | id PK (Django conventional junction); maintenance_id FK PROTECT; radar_tower_id FK PROTECT; UNIQUE(maintenance_id, radar_tower_id) |

Junction surrogate PK is a deliberate physical simplification of baseline composite PK proposal; unique pair still enforces same relationship. SQL foreign keys use restrictive/no-action behavior, not cascading physical block deletion. Django PROTECT also guards ORM deletion. Verify PRAGMA foreign_keys=ON and generated migration constraints. Use checks position>=1 and display_order>=1. Service validates exact contiguous slot positions, positive capacity, active tower ownership, nonblank trimmed fields, valid referenced status, and >=1 tower association. Database partial uniqueness guarantees at most one default status; data migration seeds exactly one and services prevent removal/reclassification. Do not rely on label or numeric ID to identify default; use is_default. SQLite permits multiple NULL values under UNIQUE(slot_id), enabling many stored blocks. No classification constraint on installed blocks (existing broken blocks valid).

```mermaid
erDiagram
 RADAR_TOWERS ||--o{ CABINETS : contains
 CABINETS ||--|{ CABINET_SLOTS : contains
 CABINET_SLOTS o|--o| BLOCKS : holds
 BLOCK_STATUSES ||--o{ BLOCKS : classifies
 RADAR_TOWERS ||--o{ MAINTENANCE_TOWERS : referenced_by
 MAINTENANCES ||--|{ MAINTENANCE_TOWERS : includes
```

Initial statuses (seed via data migration): WORKING, BROKEN, OTHER (protected default). Vietnamese labels exactly as baseline section 4. Seed command creates fictional five towers, cabinets with mixed occupancy, spare working/broken/other blocks, and maintenance in all four statuses, including multi-day and multi-tower records. Use stable demo identifiers and idempotent behavior; never reset an existing real database automatically.

## 5. Transactions and integrity

SQLite settings: OPTIONS {'transaction_mode': 'IMMEDIATE', 'timeout': 5}; ATOMIC_REQUESTS=False. All writes use short explicit transaction.atomic() service boundaries. Read source/target/status inside the transaction before validating. SQLite serializes writers; select_for_update() is ineffective on SQLite and must not be relied on. Catch IntegrityError/OperationalError outside atomic; return safe Vietnamese message (conflict or database busy, refresh/retry). Avoid external calls and rendering inside transactions. Use one process and a local disk, not a shared/network database file. No multi-user guarantee. If concurrent browsers submit stale forms, expected occupant/source IDs detect common conflicts. Do not auto-retry a destructive request. Database constraints backstop the service layer, but classification eligibility and minimum maintenance associations are cross-record domain rules, enforced by services rather than CHECK constraints.

Core invariants after every commit:
- Total blocks = stored + installed = working + broken + other; empty slots do not count as blocks.
- Block occupies zero or one slot, and slot holds zero or one block.
- Cabinet capacity = number of slots = occupied + empty; occupied = working + broken + other in that cabinet.
- Only create_block and delete_stored_block change total physical inventory. All moves, replacement, condition changes, repairs, cabinet transfer/deletion and tower deletion preserve it.
- Maintenance never modifies inventory. Status changes never move blocks.

Replacement pseudocode (one transaction, one confirmation):
```python
@transaction.atomic
def replace(slot_id, expected_old_id, incoming_id):
    slot = require_slot_in_active_tower(slot_id)
    old = require_occupant(slot, expected_old_id)
    incoming = require_block(incoming_id)
    require(incoming.id != old.id)
    require(incoming.slot_id is None)
    require(incoming.status.classification == 'WORKING')
    old.slot_id = None
    old.save(update_fields=['slot'])
    incoming.slot_id = slot.id
    incoming.save(update_fields=['slot'])
    return old.id, incoming.id
```
If second write fails, rollback restores both original locations. No status changes, inserts or deletes. Working-to-working replacement allowed. If no working spare, reject replacement but allow removal. Do not prefilter all installed blocks by WORKING: direct creation, removal, status changes and replacement of outgoing blocks allow any status.

## 6. Service contracts

All mutators return affected IDs/records or raise typed DomainError with stable code and Vietnamese message; NotFound for missing IDs. Form views call services only after structural validation; recheck all current state inside transaction. Input IDs are numeric; do not trust hidden field values. Expected IDs from confirmation prevent accidentally removing/replacing another block after stale page. No generic update of slot_id.

| Service | Contract / validation |
|---|---|
| create_block(name,status_id,slot_id=None) | New unique name, valid status; empty active slot if given. Any classification; exactly one new record. |
| edit_block(block_id,name,status_id) | Unique name, valid status; location unchanged. |
| set_condition(block_id,status_id) | Any valid status/location; no move. |
| delete_stored_block(block_id) | Must exist and slot NULL; confirmation UI. |
| install(block_id,slot_id) | Stored WORKING block, existing empty active slot. |
| remove(slot_id,expected_block_id) | Matching occupant, any status; set slot NULL; warn about cabinet operation. |
| replace(slot_id,expected_old_id,incoming_id) | As above. |
| transfer(block_id,expected_source_slot_id,destination_slot_id) | Source matches and installed WORKING; different empty active destination, same/different cabinet/tower. |
| create_tower(name), rename_tower(id,name) | Required names; active tower for edit. |
| create_cabinet(tower_id,name,capacity) | Active tower, positive capacity, append display order, create positions 1..N atomically. |
| rename_cabinet(id,name) | Required name; cabinet under active tower. |
| resize_cabinet(id,new_capacity) | Increase via new trailing positions; shrink only if every removed trailing slot empty; preserve retained positions and IDs. |
| transfer_cabinet(id,destination_tower_id) | Active different destination; update tower FK and append order in destination; no changes to slots/blocks/statuses. No working-only rule for cabinet transfer. |
| delete_cabinet(id) | Confirm; explicitly set affected block slots NULL; delete slots then cabinet, atomic. |
| delete_or_archive_tower(id) | Check D2/D3 first, then detach all blocks, remove slots/cabinets, hard-delete if no links else archive if approved. No loss of maintenance links. |
| create_status(name,classification,color) | Valid unique label, classification and hex color; never create another default. |
| edit_status(id,name,classification,color) | Default classification locked OTHER; otherwise allow classification change without block movement. |
| delete_status(id) | Reject default; confirm, reassign all referenced blocks to default then delete, atomically. |
| create_maintenance(owner_name,start,end,status,description,result,tower_ids) | Require one or more unique valid active tower IDs, nonblank owner, valid status and range; save row + links atomically. Past dates and DONE allowed. |
| edit_maintenance(id,...,tower_ids) | Same constraints; keep existing archived links for historical event only (D2/T6). Replace links atomically; cannot remove last association. |
| set_maintenance_status(id,status) | Validate fixed status and archived rules (D2/T6); retain record, no inventory change. No strict transition graph. |

No maintenance delete endpoint; cancel instead. No mass user operations; internal bulk UPDATE during cabinet deletion/status deletion is an implementation detail, not a bulk UI feature. No replacement history per proposed D1. Error codes: NOT_FOUND, DUPLICATE_NAME, INVALID_STATUS, NOT_WORKING, NOT_IN_STORAGE, NOT_INSTALLED, SLOT_OCCUPIED, SOURCE_CHANGED, SAME_DESTINATION, CAPACITY_OCCUPIED, DEFAULT_PROTECTED, TOWER_REFERENCED, ACTIVE_MAINTENANCE, INVALID_RANGE, TOWER_REQUIRED, DB_BUSY. Add field-level messages for missing/invalid form inputs.

## 7. HTTP and UI contract

No public REST API; use Django GET pages and POST forms with CSRF. Success redirects (Post/Redirect/Get) with Vietnamese feedback. Invalid input redisplays the form and errors; missing records 404; conflict/stale state shows an explicit refresh/retry message without mutation. Every destructive/move confirmation shows relevant names, locations and effects. Use form pages for complex create/edit, small modal or confirmation page for simple commands. Templates render status text as well as color. Search results and summaries requery database after each mutation.

| GET routes | POST actions |
|---|---|
| / | None; dashboard |
| /blocks/?location=storage/installed/all&status=<id>&q=<text> | /blocks/new/, /blocks/<id>/edit/, /blocks/<id>/delete/ |
| /towers/, /towers/<id>/ | /towers/new/, /towers/<id>/edit/, /towers/<id>/delete/ |
| /towers/<id>/cabinets/new/, /cabinets/<id>/ | /towers/<id>/cabinets/new/, /cabinets/<id>/edit/, /resize/, /transfer/, /delete/ (last three relative to cabinet detail) |
| /slots/<id>/actions/<action>/ (form/confirmation) | /slots/<id>/create-block/, /install/, /remove/, /replace/, /transfer/ (relative to slot); expected_block_id for occupied actions |
| /statuses/ | /statuses/new/, /statuses/<id>/edit/, /statuses/<id>/delete/ |
| /maintenance/, /maintenance/<id>/ | /maintenance/new/, /maintenance/<id>/edit/, /maintenance/<id>/status/ |
| /maintenance/events/?start=<ISO>&end=<ISO> | None; local JSON feed |

All create/edit routes also accept GET to render forms. Action confirmations may be embedded in detail pages rather than dedicated GET routes. Status updates on cabinet detail can use block edit or a dedicated POST condition action. Installed blocks show tower/cabinet/slot. Default filter storage, include all/installed, search exact numeric ID or partial name, status filter. A numeric query may match either name substring or ID. Pagination optional for demo, stable ordering by ID or name. Use sidebar/top navigation exactly baseline section 9. User-facing labels and errors Vietnamese; technical IDs/enums internal.

Dashboard: total active towers, physical blocks, WORKING/BROKEN/OTHER counts across all locations. Optional by-label distribution. No replacement statistic, no unnecessary tower condition totals, upcoming maintenance or location split. Tower detail: all cabinets ordered by display_order, capacity, working/broken/other/empty; row links to cabinet detail. Cabinet detail: all slots in position order; empty rows with create/install; occupied rows with condition/remove/replace and transfer only when eligible; service still validates. Show no eligible spare message without disabling removal. Delete warning explains blocks return to central storage, not deleted. Status screen warns affected block count and default reassignment. Maintenance monthly calendar, separate event details and create/edit forms; multi-select towers, one owner input, local datetime inputs, manual description/result and four fixed states.

## 8. Maintenance and read queries

Set USE_TZ=True, TIME_ZONE='Asia/Ho_Chi_Minh', LANGUAGE_CODE='vi'. Store aware timestamps in UTC, display local Vietnam time. Configure FullCalendar 6 standard bundle with initialView='dayGridMonth', locale='vi', timeZone='local' on demo machine verified to Vietnam timezone, editable=false, no premium features. Use local vendor locale. Feed query uses start_time < range_end AND end_time > range_start; include all statuses including CANCELLED/DONE. Reject missing/invalid ranges. Serialize one event per maintenance record, e.g. id, title (owner and tower summary), start/end ISO timestamps with offsets, allDay=false, color, url to details. End exclusive (do not add one day to timed event). Calendar event details display all towers, including archived associations. Use local timezone consistently for input parsing and browser display; if demo machine cannot be set to Vietnam timezone, choose a verified local timezone plugin before acceptance. Avoid drag/drop and overlap enforcement at P0; if P1 enabled, only active scheduled/in-progress overlaps for shared towers should be considered, subject to confirmation.

Dashboard aggregate from blocks grouped by status classification, and active towers where archived_at IS NULL. Cabinet summaries from slots, left join optional block and status; distinct slot count if joining other relations; empty count where block absent. Never join maintenance in inventory counts. Use select_related('status','slot__cabinet__radar_tower') for inventory list; prefetch tower links for maintenance; filtered Count or small grouped queries for cabinets. One coherent aggregate query per summary when practical. No cached counters.

## 9. Deployment and offline operation

On Day 1, install exact dependencies and vendor assets locally, including Vietnamese locale and all licenses. Prepare wheelhouse using matching target Python/OS and offline install instructions if target is disconnected during setup. Pin Python/dependencies and static asset versions; no CDN, web fonts, telemetry or remote calendar feed. SQLite absolute path based on application data directory; do not place it in static assets or temporary directory. Gitignore DB and virtualenv. Launch script runs migrations (backup existing database first for upgrades), then starts server bound to 127.0.0.1:8000 and opens browser or prints URL. For demo only Django runserver --noreload on loopback is adequate; do not expose on LAN. If production-style local serving is required, package a WSGI server and static serving separately, not a Day 1 prerequisite. No authentication means local-machine access is trusted; this is not production hardening. Keep CSRF enabled and ALLOWED_HOSTS limited to localhost/127.0.0.1. Stop server before copying SQLite file for simple backup (or use SQLite backup API); backup is an operational precaution, not an import/export feature. Do not seed/reset on each launch. Verify persistence after restart and unplug network; browser devtools must show no external requests. No runnable package yet exists.

## 10. Testing and acceptance gates

Use Django TestCase for normal domain tests, TransactionTestCase with file-backed SQLite where needed to verify real commit/rollback and concurrent write behavior. Inject failure between replacement writes and between detach/delete; assert both original IDs, statuses and locations restored. Verify database constraints directly (duplicate slot, duplicate position, duplicate name, invalid enum, invalid date range, default uniqueness, FK violation). Test negative service paths and confirmation route POST enforcement, CSRF, stale occupant, duplicate POST. Test status deletion/default protection, classification changes and totals. Test cabinet shrink with occupied highest slot, preserving lower IDs; move entire cabinet with broken blocks intact. Test tower deletion no history, historical archive and active event rejection per approved policy. Test maintenance with multiple towers, one event feed record, no empty association, past DONE, CANCELLED retained, same-day/multi-day and midnight exclusive end. Test filters/search, full slot list, Vietnamese validation, offline assets and restart. Use baseline section 12 inventory sequence exactly (total always eight after creation); also direct-create broken block and working-to-working replacement. Test no change in total after every move/destructive infrastructure action; only actual physical creation/deletion changes total. No tests run as of this design.

## 11. Five-day delivery plan

| Day | P0 deliverable and gate |
|---|---|
| 1 | Decide D1/D2/D3, verify target OS/stack, setup project, schema/migrations, seed statuses, offline assets + navigation skeleton. Gate: migrate cleanly and load localhost offline. |
| 2 | Status CRUD and inventory CRUD, tower/cabinet CRUD, numbered slots, queries. Gate: inventory counts and empty slots correct; protected default tests. |
| 3 | All inventory actions, cabinet transfer/resize, safe cabinet/tower delete, rollback and stale-form tests. Gate: baseline eight-block scenario passes and no lost assets. |
| 4 | Dashboard, tower/cabinet summaries, maintenance CRUD/status + calendar, Vietnamese error/display integration. Gate: complete demo scenario end-to-end. |
| 5 | Integration/regression, offline/persistence, deployment scripts, backup, demo data/rehearsal. Freeze features; no P1 unless all P0 gates passed. |

Cut P1 first, then visual polish; never cut inventory constraints, rollback tests or core P0 requirements. If target OS packaging is unexpectedly complex, use preinstalled Python/local browser demonstration instead of adding desktop packaging. Deadline is a target, not a verified estimate, pending team familiarity and OS.

## 12. Handoff / definition of done

Commit migrations, pinned dependencies, local assets, tests, seed command, launch/setup instructions, and this document alongside PROJECT_CONTEXT.md. Record decisions D1-D3 as confirmed only after stakeholder approval; update baseline revision or linked ADR accordingly. Implementation agent should start with schema + services + tests rather than visual dashboard. P0 accepted only when all baseline acceptance criteria pass, inventory totals reconcile, no external network needed, and the agreed tower deletion policy is verified. This design is a proposal, not code or evidence of working software.

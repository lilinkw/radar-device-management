# Radar Equipment Inventory and Maintenance Management System

## Technical architecture and implementation handoff

Date: 2026-12-04 | Version: 0.3 | Status: repository architecture reviewed; target design and implementation differences recorded.

**Read first:** [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) (business requirements), [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) (UI/UX and shadcn/ui direction), then this document (technical implementation). Confirmed business rules prevail over proposals. The frontend uses the adopted shadcn/Tailwind direction and retains the form-post contracts in section 0. Do not change business scope to accommodate the frontend.

The repository contains a working React + Vite frontend and Django backend in one monorepo. Section 0 records the inspected implementation and its actual contracts. Sections 1–8 and 10–12 retain the target design unless explicitly marked implemented; section 9 documents current development and deployment. A difference recorded here does not approve a change to business requirements or to the adopted shadcn/ui direction. The implementation audit and release status are tracked in [TODO.md](../TODO.md).

## 0. Current implementation and differences from the target

Reviewed on 2026-12-04 against the working tree, including existing local documentation changes. Evidence: root and web `package.json`, `package-lock.json`, `apps/web/vite.config.js`, `apps/web/src/`, backend settings/URLs/models/migrations/forms/services/views/presentation/tests, launcher, backup and seed commands. See [UI_UX_SPECIFICATION.md](UI_UX_SPECIFICATION.md) and [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) for screen requirements and implementation gates. Versions below are manifest pins, not a claim that every installed runtime matches them.

### 0.1 Implemented architecture

```mermaid
flowchart TD
    U[Local browser] --> FE[React SPA / React Router loaders and actions]
    FE -->|GET page data / POST FormData under /api/| V[Django views and forms]
    V -->|Writes| S[Transactional domain services]
    V -->|Reads| ORM[Django ORM]
    S --> ORM
    ORM --> DB[(Local SQLite)]
    V --> P[Presentation serializers / JSON page and form metadata]
    P --> FE
```

Django serves the Vite HTML shell; React renders the screens and form controls. Django Forms supply field metadata, choices, validation and errors. This is a page-oriented JSON API, not Django-rendered form HTML and not the proposed resource API in section 7. Read queries live in `views.py`, serializers in `presentation.py`, and domain writes in `services.py`; there is no separate selectors module or API package.

| Area | Inspected implementation | Difference / remaining target |
|---|---|---|
| Frontend | React/React DOM 19.3.1, React Router 8.5.3, Vite 8.4.0, React plugin 6.3.0; TypeScript 5.9, Tailwind 4.3, local shadcn controls and Lucide | Migrated in place using the existing Vite workspace. |
| State and forms | React Router loaders/actions, `fetch`, `FormData`, a typed API layer and metadata-driven editor with route-backed dialogs | Standalone forms support direct navigation and fallback. Django supplies fields, choices and validation. |
| Calendar | FullCalendar core/react/daygrid 6.1.19, bundled Vietnamese locale, lazy-loaded month screen | Matches standard calendar choice. Uses browser `timeZone="local"`; demo browser must use Vietnam time. |
| Backend | Django 5.2.19, asgiref 3.13.0, sqlparse 0.6.1; plain Django views and Forms | No DRF. Structural validation uses Forms rather than JSON request parsing. |
| Persistence | Seven domain tables, protective FKs, unique nullable block slot, checks and initial-status data migration | Matches the main schema in section 4. `archived_at` exists, but no archival workflow is implemented. |
| Transactions | Explicit `transaction.atomic` services, SQLite IMMEDIATE, timeout 5 seconds, no request-wide transaction setting | Matches inventory transaction direction; actual services mostly use combined `write_*` functions and commands returning no DTO. |
| API | Unversioned `/api/`, GET page/form payloads, POST form submissions, 422 validation errors | `/api/v1/`, JSON bodies, PATCH/DELETE, uniform resource DTOs and structured conflict/busy responses remain proposals. |
| Deletion policy | Referenced towers are rejected before cabinet/block changes; unreferenced towers can be deleted with blocks returned to storage | Safe pending D2/D3 behavior. No archive action or active-maintenance-specific exception; D1–D3 remain unapproved. No replacement history. |
| Build delivery | `apps/web/dist/` and generated license/assets are tracked; build base `/static/web/` | Intentionally differs from section 3's suggested ignored `dist/`. Update the bundled build with frontend source changes. |
| Tooling | Root npm workspace with `apps/web`; tracked `package-lock.json`; README uses `npm ci` | `package-lock.json` is the sole dependency lock used by the npm workspace. |

Actual source layout (reuse these paths):

```text
package.json / package-lock.json
apps/backend/
  manage.py
  requirements.txt
  config/{settings,urls,wsgi}.py
  radar/
    models.py / forms.py / services.py / views.py / presentation.py
    tests.py / migrations/
    management/commands/seed_demo.py
apps/web/
  package.json / vite.config.js / index.html
  src/{main,inventory,towers,maintenance,calendar,form,shared}.tsx
  src/app.css
  vendor/                         # dependency license copies
  dist/                           # tracked offline build
scripts/{start.sh,backup.py}
data/radar.sqlite3                # ignored; RADAR_DATA_DIR overrides directory
```

### 0.2 Current HTTP and frontend contract

Client routes are defined in `apps/web/src/main.tsx`; the loader appends a trailing slash and prefixes the browser pathname with `/api`, preserving query parameters. Django routes are defined in `apps/backend/config/urls.py`.

| Current endpoint(s), relative to `/api` | Methods / behavior |
|---|---|
| `/` | GET dashboard page payload; there is no `/dashboard/` endpoint. |
| `/blocks/`, `/towers/`, `/towers/{id}/`, `/cabinets/{id}/`, `/statuses/` | GET page payloads. Inventory filters are `location=storage\|installed\|all`, `q`, and `status` (status ID), not `status_id` or `classification`. |
| `/blocks/new/`, `/blocks/{id}/edit/`, `/towers/new/`, `/towers/{id}/edit/`, `/statuses/new/`, `/statuses/{id}/edit/` | GET form metadata; POST create/edit. Block fields are `name,status`; status fields are `name,classification,color`; tower field is `name`. |
| `/towers/{id}/cabinets/new/` | GET form; POST `name,capacity`. |
| `/cabinets/{id}/edit/`, `/resize/`, `/transfer/` | GET forms; POST `name`, `capacity`, or `tower`, respectively (full cabinet prefix for each action). |
| `/{kind}/{id}/delete/`, kind = blocks/towers/cabinets/statuses | GET confirmation form; POST deletion. No DELETE method. |
| `/slots/{id}/{action}/` | GET operation form; POST action: `create-block` uses `name,status`; `install` uses `block`; `remove` uses `expected`; `replace` uses `expected,block`; `transfer` uses `expected,destination`. |
| `/maintenance/`, `/maintenance/{id}/` | GET calendar page metadata / formatted event details. |
| `/maintenance/new/`, `/maintenance/{id}/edit/`, `/maintenance/{id}/status/` | GET forms; POST full event fields (`towers` repeated IDs, `owner_name,start_time,end_time,status,description,result`) or just `status`. No maintenance deletion. |
| `/maintenance/events/?start={ISO}&end={ISO}` | GET event array; aware range required, invalid range returns 400. `/maintenance/events/` outside `/api` is also retained as a feed alias. |

Page payload: `{"screen":"inventory","props":{...},"messages":[]}`. Form payload adds top-level `csrf`; `props` contains `fields`, `errors`, `title`, `back`, and `note`. Each field includes its value, widget type, constraints, choices where applicable, and errors. Forms submit `csrfmiddlewaretoken` as a hidden FormData field; no separate CSRF endpoint or `X-CSRFToken` bootstrap exists. Success returns 200 `{"redirectTo":"/client/path/"}`; React Router navigates and reloads page data. Validation, domain conflicts, integrity errors and database-lock errors become form errors with HTTP 422. Missing records become 404. Default Django CSRF/404/405 responses can be HTML; the frontend uses a generic route error screen. The uniform JSON error/status scheme in section 7 is not implemented.

Forms may provide optional `props.context` on GET and 422. Slot forms include `slot` (position, tower/cabinet IDs and names, current block or null), `spares` (eligible blocks with statuses) or `destinations` (eligible slot locations). Confirmation forms can include `confirmation`, `blocked`, `reason` and `impact` (cabinet, slot and block counts). Resize/move forms expose `capacity` and `occupied`. Status forms expose `defaultStatus`. On conflicts, `refreshRequired` indicates that the operator must review fresh data before confirming. Existing field names, values and response statuses still apply. Inventory also exposes `hasStorage` for its empty state, and tower details expose `linked` for the maintenance restriction.

Maintenance event details add `statusKey`, and the feed adds `statusKey` and `statusLabel` alongside its original fields. The edit and status paths accept optional `?mode=complete` and `?mode=cancel`, respectively. Complete accepts `result` and stores DONE without changing the saved schedule or associated towers. The regular edit path still accepts the full form, including DONE. Cancel uses a confirmation form and stores CANCELLED.

Payload naming is mixed: for example `isDefault`, `cabinetId`, `towerId`, `towerName`, and `display_order`. Inventory location is a formatted string or null, not the nested location DTO proposed in section 7. Maintenance details contain formatted local date strings, display status text and tower names; the calendar feed contains ISO timestamps. Keep this contract when working on the current app, or migrate backend, frontend and tests together.

Maintenance forms submit `datetime-local` strings without offsets; Django Forms interpret them in the configured `Asia/Ho_Chi_Minh` timezone and services persist aware dates. Explicit-offset JSON writes in section 8 are a target contract, not current behavior.

### 0.3 Remaining gaps and verification limits

- The typed frontend still consumes the existing page/form API. The proposed resource API remains outside the MVP.
- Current services correspond to section 6 through `write_block`, `write_status`, `write_tower`, `resize`, `move_cabinet`, `delete_tower`, `write_maintenance` and the movement commands. `DomainError` extends Django `ValidationError`; stable error codes are not exposed as the proposed JSON envelope. Separate create/edit/condition service names and affected-record DTO returns are not implemented.
- SPA fallback excludes `/api` and `/static` but otherwise serves the shell for any pathname, including unknown paths; React handles unknown client routes. It is broader than the known-route-prefix fallback recommended in section 9 of v0.2.
- `scripts/start.sh` accepts an optional `RADAR_PORT` and checks migrations, backs up before pending migrations and launches loopback Django with `--noreload --insecure`, even though `DEBUG=False`. It does not build or precheck the frontend bundle; missing index returns 503. This is a local demo launcher, not a production deployment.
- Existing tests cover inventory conservation, eligibility/stale checks, rollback injection, normalization/default protection, selected database constraints, maintenance/feed ranges, seed idempotence, form workflows, CSRF and SPA/API separation. The file-backed test uses Django `TransactionTestCase`. Frontend verification uses TypeScript and browser walkthroughs.
- Review validation results are recorded in section 10. Source inspection alone does not establish disconnected-browser behavior, restart persistence, visual/accessibility acceptance, or every proposed integrity/error case.


## 1. Decisions and implementation gates

| ID | Decision | State |
|---|---|---|
| D1 | No replacement table, history or recent replacement counts. | Stakeholder approval pending; core replacement works without logging. |
| D2 | Hard-delete unreferenced towers; archive towers with history after detaching blocks and removing cabinets/slots. | Approval pending. Until approved, reject deletion of any referenced tower without changing inventory. |
| D3 | Reject deletion/archival while SCHEDULED or IN_PROGRESS maintenance references a tower. | Pending recommended safeguard. |
| D4 | Seven domain tables, nullable unique slot FK, derived capacity/statistics. | Implemented in models/migrations and read queries. |
| D5 | Status colors, optional description/result, Vietnamese table-first UI, optional custom-status distribution. | Technical/UI recommendation. |
| T1 | React + Vite frontend; Django backend; one monorepo. | Confirmed existing technology/setup by user. |
| T2 | shadcn/ui, Tailwind CSS, TypeScript, Lucide, React Router, FullCalendar React. | Implemented in the existing React/Vite workspace. |
| T3 | NFC + trim block names, case-sensitive uniqueness; nonblank. | Implemented through services, model validation and unique constraint. |
| T4 | Default status may be renamed/recolored but never deleted, reclassified or replaced. Other labels trimmed and unique (case-sensitive). | Implemented in status services and database constraints. |
| T5 | Asia/Ho_Chi_Minh display, aware UTC persistence. | Backend configured; calendar browser timezone still requires acceptance verification. |
| T6 | Manual maintenance status edits, retrospective DONE, no deletion; existing archived links retained only for historical records if D2 approved. | Core behavior implemented; archived-link editing is not implemented. |
| T7 | Cabinet order appends on create/transfer, capacity >=1, no reordering UI at P0. | Implemented. |
| T8 | SQLite, Django ORM, one local modular monolith, React SPA over same-origin JSON API. | Implemented with the page/form API described in section 0. |
| T9 | Plain Django views with server validation and CSRF. | Implemented using Django Forms and JSON responses; resource JSON-body API remains proposed. No DRF installed. |
| T10 | One compiled frontend + backend service for demo, two development servers via Vite proxy. | Implemented packaging/configuration; browser/offline acceptance not verified in this review. |
| T11 | TanStack Query for server state; React Hook Form + Zod where helpful; simple shadcn Table, TanStack Table only if needed. | Recommended supporting libraries, not mandatory extra dependencies. |

Keep existing supported Django/Python/Node/React versions if compatible. Django 5.2 LTS and SQLite remain the recommended backend baseline if none is selected. Pin dependencies using existing manifests/lockfiles; do not upgrade blindly. Verify compatible FullCalendar standard (non-premium) React/daygrid/locale versions. Inspect the repo first: root README, AGENTS.md, package manager lockfile, frontend package.json/Vite config, Django settings/URLs/requirements/migrations, tests, and existing conventions. Record the actual paths and versions. Remaining practical inputs: demo OS, installed runtimes, offline installation vs runtime, and packaging. No need to reopen business requirements except D1-D3. If they remain unresolved, use fail-closed deletion for referenced towers and flag the acceptance limitation.

## 2. Target architecture and scope

A **monorepo with two application layers, one database and one backend process**, not microservices. React owns UI and ephemeral state. Django owns validation, business rules, transactions and persistence. The frontend never accesses SQLite directly. Use JSON over HTTP with relative `/api/` paths in both environments.

```mermaid
flowchart TD
    U[Local browser] --> FE[React + Vite + shadcn/ui]
    FE -->|Relative /api/v1 requests| API[Django JSON API]
    API --> S[Domain services]
    API --> Q[Read selectors]
    S --> ORM[Django ORM]
    Q --> ORM
    ORM --> DB[(SQLite file)]
```

Target development example: Vite at `http://localhost:5173` proxies `/api` to `http://127.0.0.1:8000`; Django at loopback only. Browser sees one origin; no broad CORS configuration. Production-style demo: Django serves the prebuilt Vite index/static files and API at `http://127.0.0.1:8000`; no Vite dev server or Node runtime needed after build. Both paths must be tested. See section 9 for explicit serving and CSRF details.

Domain modules: inventory/statuses, towers/cabinets/slots, maintenance, dashboard. Retain one Django project and preferably existing domain app(s); avoid unnecessary refactors, generic repositories and signals for side effects. React feature modules mirror these domains. Do not introduce Next.js SSR, Redux, distributed workers, Docker as a prerequisite, public API exposure, authentication, user management, block types, compatibility checks, replacement/history UI (D1), bulk/undo, or additional infrastructure. Defer P1 unless P0 stable.

## 3. Target monorepo organization

Suggested modular layout, not the current repository tree (see section 0.1). One Git repository, separate dependency manifests and environments for Python and JavaScript. No Nx/Turborepo or workspace manager required for a single frontend and backend.

```text
radar-management/
  README.md
  AGENTS.md                         # if used by coding agents
  .gitignore
  .env.example                     # non-secret local config example
  docs/
    PROJECT_CONTEXT.md
    DESIGN_DIRECTION.md
    TECHNICAL_DESIGN.md
    UI_UX_SPECIFICATION.md          # pending Figma handoff
    DEVELOPMENT_PLAN.md            # pending
  frontend/
    package.json
    <existing package manager lockfile>
    vite.config.ts
    tsconfig.json
    components.json                # shadcn/ui config
    index.html
    src/
      main.tsx
      app/                         # router, providers, layout
      components/
        ui/                        # shadcn component source
        shared/                    # status badge, tables, errors, dialogs
      features/
        dashboard/
        inventory/
        towers/
        maintenance/
        statuses/
      lib/                         # api client, dates, utilities
      types/                       # shared frontend API DTO types
      styles/                      # Tailwind + design tokens
    tests/                         # targeted UI tests if available
    dist/                          # generated, not committed by default
  backend/
    manage.py
    requirements.txt               # or existing Python manifest/lock
    config/                        # settings, URLs, WSGI
    radar/
      models.py
      migrations/
      api/                         # URLs, request validation, JSON views
      services/                    # inventory, towers, statuses, maintenance
      selectors.py
      management/commands/seed_demo.py
      tests/                       # service, API, transaction, query tests
    data/                          # local SQLite, gitignored
  scripts/                         # setup, build, launch, test helpers
```

Use Python packages with `__init__.py`. Existing folder names and lockfiles take priority over this example; one Node package manager, one Python dependency workflow. Do not add a root package manager just to run two processes. Root README documents setup, migrations, seed (explicit), frontend/backend dev, test, build and demo launch. Commit lockfiles/migrations and documentation; ignore `.venv`, `node_modules`, `dist`, SQLite files, caches and local secrets. Never commit actual equipment data. Coordinate API changes with both layers in the same commit/PR when possible. Use shared documentation/contracts rather than duplicating Python business rules in TS.

### Frontend boundaries

- Feature screens own page-level composition; `components/ui` holds shadcn source; shared components handle status display, errors and confirmation UI. Use DESIGN_DIRECTION.md tokens and Vietnamese wording; no Bootstrap runtime.
- A single typed API wrapper handles relative URLs, JSON, CSRF, structured errors and abort signals. React Router handles navigation; TanStack Query (if selected) handles server reads/invalidation. Form state stays local; RHF/Zod are optional convenience, not an alternative to backend checks.
- Use basic tables; no grid framework unless needed. FullCalendar React handles monthly events; shadcn Calendar is a date picker, not scheduling UI. No optimistic inventory moves; only show success after API commit. Disable duplicate submissions while pending and refetch after conflicts.
- Route/service DTO names use snake_case JSON consistently; map display labels separately. IDs are numbers, enum values internal, nullable fields explicit. Avoid treating cached locations as authoritative.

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

## 6. Target service contracts

All mutators return affected IDs/records or raise typed DomainError with stable code and Vietnamese message; NotFound for missing IDs. JSON API handlers call services only after structural validation; recheck all current state inside transaction. Input IDs are numeric; do not trust client-provided fields. Expected IDs from confirmation prevent accidentally removing/replacing another block after stale page. No generic update of slot_id.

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

## 7. Target HTTP API and UI contract (not implemented)

This section preserves the v0.2 resource API proposal. It does not describe the current `/api/` page/form contract in section 0.2. Implementing it requires a coordinated backend/frontend/test migration; do not use these URLs against the current app.

### 7.1 Interface conventions

Versioned local JSON API under `/api/v1/`; this is an internal browser-to-backend contract, not a public API. Use GET for reads, POST for creation and explicit domain actions, PATCH for edits, DELETE for permanent resource deletion (tower delete may return an archive outcome). Use trailing slashes consistently. No GET mutations. Django views parse JSON (or existing DRF serializers), validate required keys/types/lengths/enums and call services; read queries use selectors. Reject unexpected mutation fields, particularly generic `slot_id`, `is_default` or derived counts. Do not expose generic model writes. Keep CSRF protection on all unsafe requests even without login (section 9). Use `Content-Type: application/json`. No HTML redirect/error payloads for API calls. Use `Cache-Control: no-store` for API responses.

- Success: `200` read/edit/action/delete with JSON body, `201` creation. Lists use `{"items": [...], "total": n}`; P0 returns all filtered items, stable order, no pagination requirement. Single records/actions return objects. `total` is filtered count, not global count. Delete responses are explicit rather than empty 204.
- Error: `{"error":{"code":"SLOT_OCCUPIED","message":"Vị trí này đã có khối.","fields":{}}}`. `fields` maps field names to arrays of Vietnamese messages. Optional `details` for affected counts/IDs, never stack traces. `400` malformed/invalid input; `403` CSRF/origin rejection; `404` missing records; `405` unsupported method; `409` current-state conflicts (duplicate name, source changed, occupied slot, non-working source, capacity occupied, protected status, referenced tower); `503` DB_BUSY; `500` unexpected error with generic Vietnamese message. CSRF failure view and API 404/405 handlers should return JSON. UI handles non-JSON or unreachable backend gracefully.
- No automatic retry of mutations. If network fails after a request was sent, outcome may be unknown; refetch and inspect before retrying, especially create. Expected source/occupant identifiers protect stale actions. Confirmation is UI behavior, not a security boundary. For large destructive actions re-read current impact on confirmation; if observed counts changed, refresh/reconfirm instead of blindly proceeding (recommended).

### 7.2 Read endpoints

All paths below are relative to `/api/v1`.

| Method/path | Response or query |
|---|---|
| GET `/csrf/` | `{"csrfToken":"..."}` and CSRF cookie; bootstrap before first mutation, no authentication. |
| GET `/dashboard/` | active_towers, total_blocks, working, broken, other; optional by_status. |
| GET `/blocks/` | location=storage (default)/installed/all, status_id, classification (optional eligible-block filter), q (ID or partial name). |
| GET `/blocks/{id}/` | Block DTO with condition/location. |
| GET `/towers/` | Active tower list with cabinet_count; no operational status/tower health counts. |
| GET `/towers/{id}/` | Tower with ordered cabinet summaries, deletion impact and policy state. |
| GET `/cabinets/{id}/` | Cabinet, parent, counts, ordered slots and nullable occupant DTO. |
| GET `/statuses/` | Status definitions, block_count, is_default. |
| GET `/maintenance/{id}/` | Maintenance with all associated tower IDs/names, owner, start/end, status, description/result. |
| GET `/maintenance/events/?start={ISO}&end={ISO}` | FullCalendar event array (exception to list envelope); visible time range, all statuses. |
| GET `/maintenance/` | Optional P1 table/list; not required for month view. |

The React client may use tower list -> tower details -> cabinet details to populate destination selectors; show only empty slots, excluding source. Use `/blocks/?location=storage&classification=WORKING` for available spares (optional q filter). The backend must revalidate eligibility regardless of read filters. Archived towers excluded from selectable active list; historical maintenance details still show associated names.

### 7.3 Mutation endpoints

All paths below are relative to `/api/v1`. Braces denote path parameters, not literal URLs. Keys shown are required except description/result (default empty); PATCH accepts the indicated complete editable fields or an explicitly supported subset, never arbitrary columns. Standard edit responses return updated DTO; create returns new DTO; commands return affected IDs and current locations where applicable. API handlers call the corresponding service from section 6.

| Method/path | JSON body | Service / result |
|---|---|---|
| POST `/blocks/` | `name, status_id` | create_block in storage |
| PATCH `/blocks/{id}/` | `name, status_id` | edit_block, location unchanged |
| PATCH `/blocks/{id}/condition/` | `status_id` | set_condition |
| DELETE `/blocks/{id}/` | none | delete_stored_block; `{id, outcome: "deleted"}` |
| POST `/towers/` | `name` | create_tower |
| PATCH `/towers/{id}/` | `name` | rename_tower |
| DELETE `/towers/{id}/` | none | delete_or_archive_tower; `{id, outcome, returned_blocks}`; D2/D3 gate |
| POST `/towers/{id}/cabinets/` | `name, capacity` | create_cabinet with numbered slots |
| PATCH `/cabinets/{id}/` | `name` | rename_cabinet |
| POST `/cabinets/{id}/resize/` | `capacity` | resize_cabinet |
| POST `/cabinets/{id}/transfer/` | `destination_tower_id` | transfer_cabinet |
| DELETE `/cabinets/{id}/` | none | delete_cabinet; `{id, outcome, returned_blocks}` |
| POST `/slots/{id}/create-block/` | `name, status_id` | create_block with target slot; any valid status |
| POST `/slots/{id}/install/` | `block_id` | install; working from storage only |
| POST `/slots/{id}/remove/` | `expected_block_id` | remove; any condition |
| POST `/slots/{id}/replace/` | `expected_block_id, incoming_block_id` | replace; old ID checked, incoming working from storage |
| POST `/slots/{id}/transfer/` | `expected_block_id, destination_slot_id` | transfer; path is expected source, working only |
| POST `/statuses/` | `name, classification, color` | create_status |
| PATCH `/statuses/{id}/` | `name, classification, color` | edit_status; default classification locked |
| DELETE `/statuses/{id}/` | none | delete_status; `{id, outcome, reassigned_blocks, default_status_id}` |
| POST `/maintenance/` | `tower_ids, owner_name, start_time, end_time, status, description?, result?` | create_maintenance |
| PATCH `/maintenance/{id}/` | same editable fields | edit_maintenance |
| PATCH `/maintenance/{id}/status/` | `status` | set_maintenance_status; cancel via CANCELLED |

No maintenance delete endpoint. No direct slot edit or bulk replacement endpoint. Use explicit expected IDs for occupied slot actions. Standard mutation success should invalidate affected reads and never be inferred from locally predicted counts.

### 7.4 Representative data shapes

Define TypeScript DTOs matching these payloads; document required/nullable values. Examples are illustrative, not a seeded database.

```json
{
  "id": 12,
  "name": "BL-012",
  "status": {"id": 2, "name": "Hoạt động", "classification": "WORKING", "color": "#15803D", "is_default": false},
  "location": {"slot_id": 41, "position": 3, "cabinet_id": 8, "cabinet_name": "Tủ A01", "tower_id": 1, "tower_name": "Đài radar 01"}
}
```

`location: null` means central storage. Status is never null. A slot DTO is `{id, position, block}` where block is either the block DTO or null. Cabinet summary: `{id, name, tower_id, display_order, capacity, working, broken, other, empty}`; detail adds parent name and slots array. Tower detail: `{id, name, cabinet_count, cabinets, deletion_impact}`; impact includes installed_block_count, cabinet_count, maintenance_reference_count, active_maintenance_count and `can_delete` under current policy. Status list includes block_count. Dashboard counts are integers computed by backend. Maintenance details use `{id, towers:[{id,name,archived}], owner_name,start_time,end_time,status,description,result}`. ISO datetime strings with explicit offsets on writes; UTC ISO on reads. A replacement response example:

```json
{"slot_id": 41, "removed_block_id": 12, "installed_block_id": 29}
```

Request example: `POST /api/v1/slots/41/replace/` with `{"expected_block_id":12,"incoming_block_id":29}`. Django commits both location updates atomically; then the UI refreshes cabinet, inventory and summary queries. If a refresh fails after success, communicate the committed action and offer a refresh, not a rollback claim.

### 7.5 React routes and UI responsibilities

| Client route | Screen |
|---|---|
| `/` | Tổng quan |
| `/blocks` | Quản lý khối; default storage filter, URL search/filter parameters |
| `/towers` | Danh sách đài radar |
| `/towers/:id` | Chi tiết đài radar; all cabinet summaries |
| `/cabinets/:id` | Chi tiết tủ; breadcrumb parent tower, all slots |
| `/maintenance` | Lịch bảo trì (month) |
| `/maintenance/new` | Tạo lịch bảo trì |
| `/maintenance/:id` | Chi tiết bảo trì |
| `/maintenance/:id/edit` | Chỉnh sửa lịch bảo trì |
| `/statuses` | Quản lý trạng thái |

Use shared dialogs for small CRUD, block operations and confirmations; complex maintenance form can be a full page. Follow DESIGN_DIRECTION.md and subsequent UI_UX_SPECIFICATION.md. Show condition label plus color; no type or compatibility selector. Do not display non-working blocks as eligible for physical moves. Direct creation permits any status. No-spare state must leave removal available. Status deletion warns about reassignment count; tower/cabinet deletion warns blocks go back to storage. Referenced tower deletion fails closed until D2/D3 resolved. Maintenance status selection is fixed and separate from custom block statuses. All user-facing labels/messages Vietnamese.

### 7.6 Server state and consistency

Suggested TanStack Query keys: `['dashboard']`, `['blocks', filters]`, `['block', id]`, `['towers']`, `['tower', id]`, `['cabinet', id]`, `['statuses']`, `['maintenance', id]`, `['maintenance-events', range]`. For MVP, invalidate broad affected prefixes rather than hand-maintaining cached counts. After inventory operation refresh blocks, cabinets, towers, dashboard and statuses (usage counts); after status edit/delete refresh all inventory-related queries; after cabinet/tower mutations refresh equipment, blocks, dashboard and relevant maintenance selections/details; after maintenance edits refresh event feeds/detail. FullCalendar must refetch visible events after successful mutations. Do not use optimistic location/status edits for inventory. Pending state disables double clicks; on `409` keep form input if safe, refresh source and require user confirmation again. API is authoritative. Loading, empty, no-results, error and retry states should follow design direction.

## 8. Maintenance and read queries

Set USE_TZ=True, TIME_ZONE='Asia/Ho_Chi_Minh', LANGUAGE_CODE='vi'. Store aware timestamps in UTC, display local Vietnam time. Configure FullCalendar React with the matching standard dayGrid plugin and initialView='dayGridMonth', locale='vi', timeZone='local' on demo machine verified to Vietnam timezone, editable=false, no premium features. Import Vietnamese locale from the installed FullCalendar package and bundle it with Vite. Feed query uses start_time < range_end AND end_time > range_start; include all statuses including CANCELLED/DONE. Reject missing/invalid ranges. Serialize one event per maintenance record, e.g. id, title (owner and tower summary), start/end ISO timestamps with offsets, allDay=false, color, url to client details route (or eventClick navigation through React Router). End exclusive (do not add one day to timed event). Calendar event details display all towers, including archived associations. API writes require explicit timezone offsets; convert Vietnam local form values to offset-aware ISO timestamps, reject ambiguous/invalid dates, and display UTC reads as Vietnam local time. Use local timezone consistently for calendar display; if demo machine cannot be set to Vietnam timezone, choose a verified local timezone plugin before acceptance. Avoid drag/drop and overlap enforcement at P0; if P1 enabled, only active scheduled/in-progress overlaps for shared towers should be considered, subject to confirmation.

Dashboard aggregate from blocks grouped by status classification, and active towers where archived_at IS NULL. Cabinet summaries from slots, left join optional block and status; distinct slot count if joining other relations; empty count where block absent. Never join maintenance in inventory counts. Use select_related('status','slot__cabinet__tower') for inventory list; prefetch tower links for maintenance; filtered Count or small grouped queries for cabinets. One coherent aggregate query per summary when practical. No cached counters.

## 9. Current development, build and offline deployment

### 9.1 Local development

Run from the repository root. README specifies Python 3.14 and Node.js 24. Use the tracked npm lockfile for the current workflow.

```sh
# Initial setup (dependency installation requires network or prepared caches)
python3 -m venv .venv
.venv/bin/pip install -r apps/backend/requirements.txt
.venv/bin/python apps/backend/manage.py migrate
npm ci

# Optional fictional seed; never run implicitly during launch
.venv/bin/python apps/backend/manage.py seed_demo

# Terminal A
.venv/bin/python apps/backend/manage.py runserver 127.0.0.1:8000 --noreload

# Terminal B
npm run dev
```

Open `http://127.0.0.1:5173`. Vite binds `127.0.0.1`, uses strict port selection and proxies `/api/` to `http://127.0.0.1:8000` with `changeOrigin: false`. `RADAR_BACKEND_URL` overrides the proxy target. Retaining the original Host allows Django's CSRF Origin/Host check to work through the proxy. No CORS package or broad trusted origins are configured.

Django allows only `localhost` and `127.0.0.1`, retains CSRF middleware and has no authentication. Form GET responses issue the CSRF token and cookie; POST sends the token in FormData. There is no JSON-body API or separate CSRF bootstrap route today. Keep application access on loopback. `RADAR_SECRET_KEY` can override the built-in demo key; this configuration is for a trusted local demo, not public hosting.

### 9.2 Demo build and launch (one local service)

```sh
# Rebuild when frontend source changes; deliver the updated tracked dist files
npm run build

# With the Python environment installed and migrations available
./scripts/start.sh
```

Vite builds to `apps/web/dist/` with base `/static/web/`; Django's `WEB_DIST` and prefixed `STATICFILES_DIRS` point at that directory. The launcher uses `runserver 127.0.0.1:8000 --noreload --insecure` to serve bundled static assets with `DEBUG=False`. Open `http://127.0.0.1:8000`; Node is not required on the demo machine when using the supplied build.

`web_app` serves the index for GET/HEAD paths outside `/api` and `/static`. Unknown client paths still receive the shell and React displays its 404 screen. API/static misses remain 404; default Django API errors may be HTML. Missing `dist/index.html` returns 503 with a build instruction. The launcher does not check bundle completeness before starting. A stricter known-route fallback and build preflight remain improvements from the target design.

`start.sh` checks for pending migrations, invokes `scripts/backup.py` before applying them and then launches the server. It does not seed or reset equipment data. SQLite defaults to the repository's `data/radar.sqlite3`; `RADAR_DATA_DIR` selects another persistent directory. The backup helper uses SQLite's backup API and writes timestamped `.bak` files alongside the database. Keep database files outside static/build directories. A proper WSGI/static deployment would be separate work.

### 9.3 Offline delivery and verification

Runtime assets are local: built Vite JS/CSS, local icon and UI libraries, bundled FullCalendar Vietnamese locale and system fonts. The source has no required remote data service. This supports offline delivery but does not replace a disconnected-browser acceptance test.

For disconnected Python installation, prepare a wheelhouse on a compatible machine and install using `pip install --no-index --find-links wheelhouse -r apps/backend/requirements.txt` as documented in README. Deliver the prebuilt frontend to avoid requiring Node installation/cache on the demo machine. Rebuilding the frontend offline requires a prepared npm cache/dependencies. Verify persistence after restart, no external browser requests and all bundled assets before accepting the demo.

`npm run package:demo -- --windows` builds a ZIP for Windows x64 that includes the official embeddable Python runtime, SQLite, the backend dependencies and IANA timezone data. `Start Radar Demo.cmd` serves the bundled app on `127.0.0.1:8000` using the extracted SQLite database. The standard archive command builds the macOS/Linux package with a wheelhouse. Both bundle fictional data by default and accept an explicit `--database` path for a migrated snapshot.

## 10. Target testing and acceptance gates

Current verification (2026-12-04): `.venv/bin/python apps/backend/manage.py check` passed; `makemigrations --check --dry-run` reported no changes; `test apps/backend` passed all 12 tests. The remaining items below are acceptance targets, not claims of existing coverage. See [the implementation record](../TODO.md) for subsequent frontend and offline checks.

Backend: retain Django TestCase and TransactionTestCase with file-backed SQLite for real commits/rollbacks and concurrency cases. Inject failure between replacement writes and detach/delete; check original IDs, statuses and locations. Test all DB constraints and negative service rules, especially occupied destinations, stale expected ID, duplicate names, protected default, capacity shrink, safe cabinet transfer with broken blocks, D2/D3 fail-closed policy and no physical inventory loss. Use baseline eight-block integration scenario (total remains eight after creation); also direct-create broken and working-to-working replacement. Maintenance multi-tower single event, retrospective DONE, CANCELLED retained, invalid range, midnight exclusive end and multi-day timezone behavior.

API tests: exercise request/response schemas, errors/status codes, method restrictions, no generic slot update, DTO location/null, storage default and search filters, eligible working spares, all slots ordered, aggregates, empty states, CSRF cookie/token and missing/invalid token on anonymous unsafe requests (use Client(enforce_csrf_checks=True)), hostile origin, unknown API routes and 405. Check that failed mutation returns error and does not change inventory. Use same API in dev and demo. No destructive auto-retry. Verify stale replacement form cannot remove a different occupant.

Frontend: use existing test tooling (Vitest/React Testing Library if present or justified). Prioritize typed API decoding/error handling, eligibility/action visibility, pending submission, confirmation, default status protection, empty slot vs unknown block, inventory query invalidation, maintenance dates and Vietnamese rendering. Run TypeScript check, lint and production build with existing scripts. Manual browser walkthrough is required; add Playwright only if setup is quick or already available. Test deep links and refresh, no missing asset, API errors not SPA HTML, no stale counts after writes, failure feedback and restart/offline. Do not claim tests passed without running them.

Acceptance: all required workflows from PROJECT_CONTEXT.md section 12, Vietnamese UI consistent with DESIGN_DIRECTION.md, inventory invariants correct, local data persists, calendar one event per record and no external network at runtime. Passing the current backend suite does not establish full acceptance; see section 0.3 for coverage gaps.

## 11. Original five-day delivery plan (target, not a progress report)

| Day | Backend track | Frontend track / integration gate |
|---|---|---|
| 1 | Inspect existing repo, D1-D3 gates, schema/migrations, CSRF/JSON API skeleton, seed statuses | Reuse Vite app, shadcn/Tailwind setup, app shell, API client, proxy; gate: local API read/write protected + build/deep link offline smoke test. |
| 2 | Status/inventory/tower/cabinet CRUD, read DTOs and slots | Inventory/status/tower/cabinet tables/forms; agree contracts early. Gate: counts/empty slots and default protected. |
| 3 | Transactional movement, resize, cabinet transfer/deletion, rollback and conflict tests | Cabinet slot dialogs and confirmations, refetch/invalidation. Gate: end-to-end inventory scenario and stale rejection. |
| 4 | Dashboard aggregates, maintenance CRUD/links/feed | Dashboard, FullCalendar React, forms, Vietnamese UI. Gate: complete demonstration workflow. |
| 5 | Regression, persistence, backup, launch packaging | Integration, offline build, bug fixes, demo rehearsal; no P1 until P0 stable. |

Parallel tracks are responsibilities, not an assumption of multiple developers. If one developer, prioritize service tests and end-to-end vertical slices; coordinate changes through same monorepo. Cut P1 then visual polish, never integrity or offline test. Five-day deadline remains a target, not a verified estimate.

## 12. Handoff / definition of done

One monorepo contains frontend and backend code, migrations, locked dependencies, local build/launch scripts, seed command, tests, docs and README. Root instructions identify exact commands and actual repo paths. Section 0.2 describes the implemented API; section 7 is a proposed migration. Reconcile deliberately and update backend, frontend, tests and documentation together; update TypeScript types if introduced. UI agent uses DESIGN_DIRECTION.md and maps routes and DTOs to Figma/ UI_UX_SPECIFICATION.md. Backend owns data and services; frontend never bypasses API. Confirm D1-D3 or retain fail-closed limitations. Verify build, CSRF, offline runtime and acceptance tests before demo. This revision changes documentation only; it does not implement the outstanding migrations or approve pending decisions.

## 13. References and revision notes

- Project business rules: PROJECT_CONTEXT.md v1.0; design baseline: DESIGN_DIRECTION.md v1.0.
- Vite backend integration: https://vite.dev/guide/backend-integration ; proxy configuration: https://vite.dev/config/server-options.html#server-proxy
- Django CSRF: https://docs.djangoproject.com/en/5.2/howto/csrf/ ; SQLite: https://docs.djangoproject.com/en/5.2/ref/databases/
- DRF anonymous CSRF caveat: https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication
- UI: https://ui.shadcn.com/ ; calendar: https://fullcalendar.io/docs/react
- v0.2 (2026-12-03): incorporate user-confirmed React/Vite + Django monorepo; adopt shadcn direction; replace server-rendered form contracts with local JSON API; preserve domain schema/services, revise tests and offline build strategy. Actual tree and versions pending inspection. No changes to requirements or D1-D3 approval state.

- v0.3 (2026-12-04): inspect the actual monorepo; document current JavaScript/Bootstrap UI, page/form API, service layout, committed offline build and launcher; distinguish the retained shadcn/TypeScript/resource-API target from implemented behavior. Correct runnable paths and static configuration; record 12 passing backend tests and verification limits. Preserve business requirements and pending D1–D3 decisions.

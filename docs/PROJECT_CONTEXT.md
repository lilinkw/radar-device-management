# Radar Equipment Inventory and Maintenance Management System

> Shared project context for developers and AI agents. Read this file before planning, designing, or implementing the system. Update it when requirements or important technical decisions change.

**Vietnamese name:** Hệ thống quản lý thiết bị và bảo trì đài radar  
**Baseline:** 2026-12-01 | **Version:** 1.0 | **Phase:** Requirements analysis substantially complete; implementation not started.

## 1. Objective and constraints

Build a functional MVP from scratch for a demo within five days. The system manages physical radar equipment blocks, their installation locations, inventory conditions, and tower maintenance schedules. Inventory correctness is the highest priority.

- Local, offline operation; all runtime assets must be available without internet access.
- Vietnamese user-facing interface; desktop-first, table-oriented administration UI.
- Single-user admin application for the demo; no login, authorization, or user management.
- Persistent data storage; fictional demo data is acceptable. Around five towers is sufficient for seed data, not a system limit.
- Prefer simple architecture, existing UI/calendar components, and a familiar technology stack. Stack, repository layout, API and physical schema have not yet been selected.
- This is an MVP, not a production-ready or live radar monitoring system.

## 2. Domain model

```text
Radar Tower
  └── Cabinet
       └── Cabinet Slot (numbered physical position)
            └── Block (zero or one per slot)

Central Storage = all blocks not assigned to a slot
Maintenance Event <── many-to-many ──> Radar Tower
```

The **Block** is the core persistent physical asset. A block is either in the single shared central storage or installed in exactly one cabinet slot. Condition and location are independent. Never create/delete a physical block record merely to move or replace it.

| Entity | Information and rules |
|---|---|
| Radar tower | Numeric ID, name; contains cabinets; no independent operational status or address required. No tower-level working/broken totals required. |
| Cabinet | Numeric ID, name, parent tower, physical display order, fixed numbered slots. No cabinet type or independent status. Can be transferred to another tower with all slots and blocks intact. |
| Cabinet slot | Numeric ID, cabinet ID, unique position within cabinet; at most one block. Display empty slots. |
| Block | Numeric ID, unique human-readable name, status, nullable slot assignment. No block type, descriptions, images, or documents for MVP. |
| Storage | One shared facility, holds working, broken and other uninstalled blocks. No separate storage table needed in proposed model. |
| Block status | Customizable label and fixed classification; proposed color field and protected default status. |
| Maintenance | Numeric ID, one or more towers, one manually entered responsible person's name, start/end datetime, status, description and result. |

Cabinet capacity: create numbered slots at creation; increase by adding slots; decrease only if all removed highest-numbered slots are empty. Preserve existing positions. Proposed: derive capacity from slot count instead of duplicating it.

## 3. Functional scope (P0 unless marked otherwise)

### 3.1 Dashboard — Tổng quan
- Total active radar towers, total physical blocks, working/broken/other counts across storage AND installed blocks; proposed distribution by custom status.
- No need for installed-versus-stored split, tower-level condition totals, or upcoming maintenance on main dashboard.
- Tables preferred; readable on monitoring screen. Auto-refresh is optional (P1).
- Compute statistics from records, never store duplicate counts.
- Recent replacement statistics excluded under proposed decision D1 below.

### 3.2 Block inventory — Quản lý khối / Kho khối
- Create, view, edit blocks; update conditions regardless of location; delete stored blocks with confirmation.
- Default filter: storage only. Allow installed and all-block views, search by ID/name and filter by status.
- Installed records show tower, cabinet and slot position.
- Allow marking a repaired block as working. Separate repair workflow/history deferred.
- New physical blocks may be recorded directly in storage OR in an empty cabinet slot.

### 3.3 Radar towers — Quản lý đài radar
- Tower and cabinet CRUD, cabinet transfer between towers, fixed slot generation and safe capacity changes.
- Tower detail lists all cabinets simultaneously, in physical order, with capacity, working, broken, other and empty counts. Table-first; expandable cabinet rows/cards acceptable.
- Cabinet detail lists all numbered occupied and empty slots with installed block name/status and relevant actions.
- Support direct block creation, installation from storage, removal, replacement, transfer, and status updates (see section 5).
- No automated block-slot compatibility checks; operator verifies compatibility manually.
- Cabinet deletion returns its blocks to storage; tower deletion returns all its blocks to storage (see section 6).

### 3.4 Maintenance — Quản lý bảo trì
- Create/view/edit/reschedule events; mark completed or cancel while retaining records.
- Associate at least one tower, with multiple towers per event allowed. Exactly one responsible person, entered as free text (no user accounts).
- Start and end date/time required; end must be after start; multi-day events supported.
- Description and result text inputs; result is entered manually. Proposed: optional text fields.
- Monthly calendar with clickable event details, color-coded states, multi-day events, and completed/cancelled events retained. Show one event per maintenance record, listing all associated towers in details.
- Allow retrospective recording, including creating an event directly as DONE.
- Keep maintenance independent from block operations; no automatic replacement association or status/location updates.
- Fixed maintenance statuses: SCHEDULED (Đã lên lịch), IN_PROGRESS (Đang thực hiện), DONE (Hoàn thành), CANCELLED (Đã hủy).
- Typical lifecycle: SCHEDULED -> IN_PROGRESS -> DONE; scheduled/in-progress may be cancelled. Strict transition restrictions were not specified.

### 3.5 Block status management — Quản lý trạng thái
- Admin can create, rename, edit and delete block status definitions, with classification and proposed display color.
- No separate admin permission system. Maintenance statuses are not editable here.
- Deleting a status requires a warning; affected blocks are reassigned to protected None in one transaction, with location unchanged.

## 4. Status classification rules

Use fixed classifications for business logic, not editable status labels:

| Classification | Installation / transfer eligibility | Initial label |
|---|---|---|
| WORKING | Eligible | Hoạt động |
| BROKEN | Not eligible | Hỏng |
| OTHER | Not eligible | Chưa xác định (None) |

- Seed exactly one protected default None status, classified OTHER. It cannot be deleted or reclassified.
- Other statuses can be added, edited and deleted; classification changes affect counts and eligibility immediately.
- An installed block may be WORKING, BROKEN or OTHER. Changing its condition never automatically moves it.
- Working-only restriction applies to physical installation, replacement incoming block, and transfer into another slot; direct creation records existing assets and is exempt.

## 5. Block operations and validations

| Operation | Source | Destination | Conditions |
|---|---|---|---|
| Create in storage | New physical asset | Storage | Unique name; any valid status |
| Create directly in cabinet | New physical asset | Empty slot | Unique name; any valid status, even broken |
| Install | Existing stored block | Empty slot | WORKING only |
| Remove | Occupied slot | Storage | Any status; warn that cabinet may not operate correctly |
| Replace | Existing stored block | Occupied slot | Incoming WORKING; old block any status; old block returns to storage |
| Transfer | Occupied slot | Different empty slot | WORKING only; same/different cabinet or tower |
| Update condition | Any location | Unchanged | Any valid status |
| Delete | Storage | Permanently removed | Confirm; installed block must be removed first |

- Replacement is one confirmation and one atomic transaction: clear outgoing block's slot, assign incoming block to that same slot. Preserve both statuses. Working-to-working replacement allowed.
- If no eligible working replacement exists, reject replacement but permit removal.
- Reject nonexistent records, occupied destinations for install/transfer/direct creation, already-installed source for install/replacement, same source/destination, and non-working incoming blocks.
- Direct cabinet creation increments total inventory; it does not also create a duplicate storage record.
- No bulk operations or undo in MVP.
- Validate rules in the data/business layer, not just the UI. Use transactions and database constraints to prevent partial changes and duplicate slot occupation.

## 6. Deletion and archival

**Confirmed:** cabinet or tower deletion requires a warning; every installed block affected must return to storage with its status preserved. Cabinet/slot records are then removed. Never cascade-delete physical blocks. Execute multi-record changes in one transaction.

**Proposed policy D2 (not finally approved):**
- Tower with no maintenance associations: hard delete after returning blocks and removing cabinets/slots.
- Tower with maintenance associations: archive tower after returning blocks and removing cabinets/slots; preserve maintenance relationships. Exclude archived towers from active counts and new maintenance selection; keep historical event details accessible.
- Alternative explicitly allowed by stakeholder: prevent hard deletion of towers with maintenance associations.
- Additional proposed safeguard D3: block deletion/archival if scheduled or in-progress maintenance still references the tower, until the event is completed, cancelled or reassigned.
- Confirm D2/D3 before finalizing destructive-operation implementation. Do not silently discard maintenance associations or historical records.

## 7. Proposed logical database design

Seven core relational tables; not a finalized physical schema.

```text
radar_towers       (id PK, name, archived_at NULL [if D2 accepted])
cabinets           (id PK, radar_tower_id FK, name, display_order)
cabinet_slots      (id PK, cabinet_id FK, position)
blocks             (id PK, name UNIQUE, status_id FK, slot_id NULL FK)
block_statuses     (id PK, name, classification, color, is_default)
maintenances       (id PK, owner_name, start_time, end_time, status,
                    description, result)
maintenance_towers (maintenance_id FK, radar_tower_id FK, composite PK)
```

Constraints and relationships:
- Tower 1:N cabinet; cabinet 1:N slot; slot 0..1 block; block 0..1 slot; status 1:N block; maintenance N:M tower via junction table.
- UNIQUE(cabinet_id, position); UNIQUE(blocks.name); UNIQUE(blocks.slot_id) with multiple NULLs permitted.
- NULL slot_id means storage. Derive cabinet/tower via joins; no duplicated location columns.
- Enforce foreign keys, required values, valid classifications/status enums, positive slot positions, one protected default status and valid time ranges. Ensure maintenance has at least one associated tower in business logic/transaction.
- Use safe foreign-key delete behavior; explicit block detachment before deleting slots. Transactions for replacement, deletion, resizing, status reassignment and maintenance plus tower associations.
- Optional created_at/updated_at metadata; no general audit history required.
- Decide name normalization/case sensitivity, database engine, FK actions and concurrency details during technical design.
- No separate storage, users, roles, types, or history tables under proposed D1.

## 8. Invariants and statistics

```text
Total blocks = stored blocks + installed blocks
Total blocks = working + broken + other
Occupied cabinet slots = working + broken + other (installed only)
Cabinet capacity = occupied + empty slots
```

Only physical block creation or permanent deletion changes total inventory. Installation, removal, replacement, transfer, condition update, repair, cabinet transfer/deletion and tower deletion preserve inventory totals. A block must not occupy multiple slots; a slot cannot hold multiple blocks. Empty slots are not physical blocks or OTHER-status blocks.

## 9. Navigation and UI

```text
Tổng quan
Quản lý khối
  Danh sách khối / kho, search and filters, create/edit
Quản lý đài radar
  Tower list -> tower detail (all cabinet summaries)
             -> cabinet detail (all numbered slots, block actions)
Quản lý bảo trì
  Monthly calendar -> event details/create/edit; list optional
Quản lý trạng thái
  Status list, create/edit/delete
```

Prefer standard tables, forms, modal dialogs for simple edits, clear status labels and colors, empty slot indicators, validation messages and confirmation dialogs. All labels and errors in Vietnamese. Avoid building custom calendar/grid frameworks. Package fonts/icons/scripts locally for offline use.

## 10. Priority and scope exclusions

### P1 — only after core P0 flows work
- Maintenance table/list view, calendar date-click creation, overdue highlighting.
- Maintenance overlap prevention for the same tower (stakeholder wants it, but agreed to defer if needed; define treatment of cancelled/completed events).
- Broken-block filtering and click-through counts; cabinet reordering UI (physical display order should still be represented).
- Replacement stock warning polish (reject invalid/no-stock replacement at P0).
- Dashboard auto-refresh.

### Explicitly excluded or postponed
Authentication/authorization, user/personnel management, block/cabinet types, compatibility validation, multiple storage facilities, shelf/bin tracking, replacement/movement/status histories (subject to D1), recent replacement statistics (D1), maintenance-replacement linking, bulk creation/replacement, undo, separate repair history, attachments, advanced reporting, imports/exports, recurring events, notifications, external calendars, weekly/daily calendar views, mobile app, live hardware integration.

## 11. Open decisions and assumptions

| ID | Status | Decision |
|---|---|---|
| D1 | Proposed; stakeholder gave alternatives | Skip replacement records AND recent replacement dashboard statistics for MVP. Alternative: lightweight replacement table. No history UI required. |
| D2 | Proposed; stakeholder gave alternatives | Archive towers with maintenance associations rather than hard-delete; see section 6. Alternative: reject deletion. |
| D3 | Proposed safeguard | Reject tower deletion/archival while active maintenance references it. |
| D4 | Technical proposal | Seven relational tables, nullable block slot FK, derive capacity from slots. |
| D5 | UI/validation proposals | Status colors, optional maintenance description/result, Vietnamese terms and precise page layouts; refine during design. |

All other core decisions reflect the stakeholder's questionnaire and the subsequent 14 clarifications. The latest clarifications supersede earlier contradictory requirements: replacement/maintenance modules are independent; CANCELLED is added; status classifications determine eligibility; direct creation permits broken blocks; transfers are working-only into empty slots; capacity changes are safe; bulk/undo deferred. Do not resurrect earlier superseded requirements.

No technology stack, physical schema, API contract, implementation or tests have been completed. Team size, technical experience, OS and final deployment packaging have not been specified. Five-day feasibility depends on these factors.

## 12. Acceptance and critical tests

- Inventory CRUD, unique names, default storage filter, all-inventory view and correct locations.
- Tower/cabinet CRUD, cabinet transfer preserving blocks, fixed slots including empty ones, safe capacity changes.
- Direct creation of broken block in empty slot succeeds; install non-working block fails; install into occupied slot fails; already-installed source fails.
- Replace both broken and working installed blocks with working storage blocks, preserve slot and statuses; reject invalid replacement; allow removal without replacement.
- Transfer working block into empty slot, reject non-working transfer and occupied destination.
- Cabinet/tower deletion returns all physical blocks; no block loss; preserve maintenance according to approved deletion policy.
- Custom status CRUD; protected None; status deletion reassigns affected blocks without moving them; counts update correctly.
- Maintenance supports multiple towers, owner text, multi-day range, validation, details, edit, complete and cancel with record retained.
- Dashboard matches actual inventory; cabinet counts reconcile with capacity.
- Persistence after restart; test with internet disconnected; Vietnamese interface.
- Simulate failed replacement/deletion to verify rollback, not partial inventory changes.

Example integration test:

| Action | Stored working | Stored broken | Installed working | Installed broken | Total |
|---|---:|---:|---:|---:|---:|
| Create 8 working blocks | 8 | 0 | 0 | 0 | 8 |
| Install 4 | 4 | 0 | 4 | 0 | 8 |
| Mark one installed broken | 4 | 0 | 3 | 1 | 8 |
| Replace broken block | 3 | 1 | 4 | 0 | 8 |
| Remove one working block | 4 | 1 | 3 | 0 | 8 |
| Delete cabinet containing remaining 3 blocks | 7 | 1 | 0 | 0 | 8 |
| Repair stored broken block | 8 | 0 | 0 | 0 | 8 |

## 13. Demo scenario

Create working blocks in storage -> create tower and cabinets -> create one block directly inside a slot -> install stored blocks -> view cabinet summaries -> mark installed block broken -> create multi-tower maintenance and view calendar details -> replace broken block with working spare -> verify old block in storage and unchanged total -> complete maintenance with manually entered result. Use fictional data.

## 14. Proposed five-day plan

| Day | Deliverable |
|---|---|
| 1 | Freeze D1/D2/D3, choose stack, project setup, schema/migrations and seed data, navigation skeleton. |
| 2 | Status and inventory CRUD, towers/cabinets, slot generation. |
| 3 | Install/remove/replace/transfer/direct creation, capacity changes, safe deletion and inventory tests. |
| 4 | Cabinet summaries, dashboard, maintenance CRUD and calendar, Vietnamese UI integration. |
| 5 | Integration tests, rollback/persistence/offline checks, bug fixes, demo data and rehearsal. No major new features. |

## 15. Instructions for the next agent

1. Read this file and use it as the shared requirements baseline. If repository code or newer decisions exist, inspect them and report conflicts before altering behavior.
2. Do not repeat broad requirements elicitation or add excluded features. Resolve only material open decisions (especially D1/D2/D3), or state assumptions explicitly.
3. Next deliverables: lightweight SRS, technology stack/architecture, physical schema/ERD, API or service contracts, UI specification, prioritized backlog, implementation and tests.
4. Prefer the simplest maintainable local/offline architecture. Keep the five-day deadline and inventory integrity central. Avoid microservices or distributed infrastructure without a demonstrated need.
5. Update this shared file or add linked decision records when scope, architecture or implementation status changes. Clearly mark confirmed vs proposed decisions, avoid contradicting the original requirements silently.

## 16. Source and revision notes

- Original stakeholder questionnaire: `Radar device management.md` (provided by user; sections A-H).
- Subsequent conversation: user provided 14 final clarifications; two answers retained alternatives (D1 and D2). Additional D3 proposed by assistant.
- This file consolidates the latest conversation baseline, including technical proposals; it does not represent stakeholder approval of all proposed implementation choices.
- Version 1.0: initial shared context handoff; requirements consolidated, implementation pending.

## Implementation update

The repository now contains the Django MVP, migrations, demo seed and tests. See the [README](../README.md) for setup, verification and interim behavior for D1–D3. The phase and progress descriptions above describe the original handoff.

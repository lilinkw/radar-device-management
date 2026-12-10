# Radar Equipment Inventory and Maintenance Management System

## UI/UX Design Direction

**Version:** 1.0 | **Date:** 2026-12-03 | **Status:** Adopted design direction. The detailed screen handoff is linked in UI_UX_SPECIFICATION.md.

**Vietnamese product name:** Hệ thống quản lý thiết bị và bảo trì đài radar

> Read this file before designing screens, creating Figma assets, or implementing frontend components. It defines the visual direction and UI technology conventions, not new business requirements.

## 1. Source of truth and scope

- `PROJECT_CONTEXT.md`: authoritative business requirements, inventory rules, MVP scope and exclusions.
- `TECHNICAL_DESIGN.md`: proposed backend, database, services and deployment design. Its original Bootstrap/server-rendered frontend proposal is superseded by the frontend direction in this file; its API, routes, repository and deployment sections still require reconciliation.
- `DESIGN_DIRECTION.md` (this file): approved visual direction and selected UI library, with proposed design tokens and supporting frontend conventions.
- [UI_UX_SPECIFICATION.md](UI_UX_SPECIFICATION.md) links the approved Figma frames for screen layouts, action placement, component sizing and interaction states.

Confirmed business requirements always take precedence. Use the approved Figma frames for visual layout and copy. Use the written UI specification for interaction, accessibility and offline behavior, including the local system font. Decisions D1–D3 (replacement history, tower archival and active-maintenance deletion) remain pending as documented in the project context. Do not silently resolve them through UI design. Until the tower deletion policy is approved, use a safe blocking state for towers referenced by maintenance. Exclude replacement history and recent replacement counts from the design baseline unless D1 changes.

The MVP is a desktop-first, Vietnamese, local/offline administration application with a five-day development target. It is not a live radar monitoring interface. No authentication, user management, mobile-specific application or additional domain features.

## 2. Frontend technology direction

The user selected **shadcn/ui** and accepted the proposed visual direction. Use the following architecture as the working frontend baseline; supporting libraries and exact versions are recommendations to verify during implementation, not separately approved stakeholder requirements.

| Layer | Direction |
|---|---|
| UI library | shadcn/ui — primary component and styling reference |
| Frontend | React + TypeScript |
| Build tooling | Vite |
| Styling | Tailwind CSS, shadcn semantic CSS variables |
| Icons | Lucide React |
| Routing | React Router |
| Data fetching | TanStack Query where useful; invalidate affected queries after mutations |
| Forms | React Hook Form + Zod where useful; server-side rules remain authoritative |
| Tables | shadcn Table by default; TanStack Table only when necessary |
| Maintenance calendar | FullCalendar React, standard month/day-grid view |
| Backend/database | Retain proposed Django + SQLite; local JSON API, contract to be finalized |
| Deployment | Build frontend assets locally; serve compiled UI and API from a local origin for the demo |

References for the implementation/design agents: https://ui.shadcn.com/ and https://fullcalendar.io/docs/react . These are reference links, not runtime dependencies.

Use shadcn/ui Calendar only for date selection in forms, not as the event scheduling calendar. FullCalendar handles monthly maintenance events and multi-day rendering. Avoid Next.js SSR, Redux, elaborate state frameworks and unnecessary custom widgets for this MVP. Pin compatible package versions; bundle all JS, CSS, icons, locale files and any fonts locally. Node.js is needed for frontend development/build, not necessarily for the packaged demo. No CDN or external requests during runtime. The technical agent must update `TECHNICAL_DESIGN.md` to align routes/API, security (including same-origin/CSRF handling), build and launch strategy with this change.

## 3. Visual identity

**Style: modern, restrained industrial enterprise administration.** Use a shadcn-inspired neutral/slate light theme with a blue primary accent, legible typography, compact tables and consistent spacing. The interface should feel reliable, organized and practical for daily inventory and maintenance work.

- Light surfaces, subtle borders, minimal shadows, moderate corner radii.
- Table-first layouts; compact but comfortable information density.
- Emphasize the equipment hierarchy, current location, block status and relevant actions.
- Use visual hierarchy and whitespace rather than decorative graphics.
- Make the cabinet/slot screen and inventory workflows the highest design priority.
- Avoid gradients, glassmorphism, military-themed imagery, radar sweeps, maps, animated decorations, oversized statistic cards and charts without a business purpose.
- Do not add dark mode or custom animation work to the MVP.

## 4. Design tokens

The following are the initial design proposals, chosen to match the accepted visual direction. Refine contrast and spacing in Figma without changing the overall style. These are not stakeholder branding requirements.

### 4.1 Colors

Map the values to shadcn semantic variables (e.g. `--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--ring`). Extend with app-specific semantic status tokens. Store them centrally; avoid hardcoded colors scattered across components.

| Token | Hex | Usage |
|---|---|---|
| background | #F8FAFC | Main page background |
| foreground | #0F172A | Primary text, headings |
| card / popover | #FFFFFF | Cards, tables, dialogs |
| primary | #1D4ED8 | Primary action, active navigation accent |
| primary-foreground | #FFFFFF | Text on primary button |
| primary-hover | #1E40AF | Primary hover state |
| secondary / muted | #F1F5F9 | Secondary surfaces, subtle table backgrounds |
| secondary-foreground | #0F172A | Text on secondary surfaces |
| muted-foreground | #64748B | Supporting text, metadata |
| accent | #EFF6FF | Selected rows, active nav background |
| accent-foreground | #1E40AF | Selected text |
| border / input | #E2E8F0 | Decorative borders; strengthen input boundaries when needed |
| ring | #2563EB | Visible keyboard focus |
| destructive | #DC2626 | Destructive actions/errors |
| destructive-foreground | #FFFFFF | Text on destructive button |
| working | #15803D | Working classification |
| broken | #DC2626 | Broken classification |
| other | #64748B | Other/unknown classification |
| warning | #D97706 | Warning/in-progress accent |
| information | #1D4ED8 | Informational/scheduled accent |

Prefer soft status badges with dark readable text: working `#DCFCE7 / #166534`, broken `#FEE2E2 / #991B1B`, other `#F1F5F9 / #475569`, scheduled `#DBEAFE / #1E40AF`, in progress `#FEF3C7 / #92400E`. Check contrast in context (WCAG AA target: 4.5:1 for normal text, 3:1 for large text and relevant UI boundaries). The light border and amber accent are not automatically suitable as small text or sole control boundaries. Do not use color alone to communicate state.

Custom block statuses may have configurable colors. Keep the custom label visible and use a swatch/dot with accessible neutral text if the chosen color is too light or dark. Classification-based totals retain consistent semantic colors regardless of custom labels. Empty slots use a distinct neutral outline/dash and the label `Trống`; they are not OTHER blocks.

### 4.2 Typography

Use a local system font stack: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`. Verify Vietnamese diacritics and line height on the demo OS. No remote font dependency.

| Role | Size / line height | Weight |
|---|---|---|
| Page title | 24 / 32 px | 600 |
| Section heading | 18 / 28 px | 600 |
| Dialog title | 18 / 28 px | 600 |
| Metric value | 28 / 36 px | 600 |
| Body / table cells | 14 / 20 px | 400 |
| Table header / form label | 14 / 20 px | 500 |
| Supporting text / badge | 12 / 16 px | 400–500 |

Use tabular numerals for counts and IDs where available. Keep important operational information at body size or larger; increase size for monitoring-screen readability as appropriate.

### 4.3 Spacing, dimensions and surfaces

- Base spacing unit: 4 px. Common steps: 4, 8, 12, 16, 20, 24, 32, 40 px.
- Page content padding: 24 px (16 px on narrower desktop windows).
- Section spacing: 24 px; form field gap: 16 px; compact action gap: 8 px.
- Sidebar width: approximately 240 px; top header height: 56–64 px.
- Standard input/button height: 36–40 px; table row target: 48 px minimum, expanding for wrapped content.
- Icon sizes: 16 px inline/actions, 20 px navigation; accessible click targets and labels.
- Radius: 6 px controls, 8 px cards, 8–12 px dialogs. Use shadcn radius variables.
- Shadows: subtle for floating menus and dialogs; table/card borders preferred over heavy shadows.
- Dialog widths: about 440 px for simple confirmations, 560–640 px for forms and inventory operations, up to 760 px for complex selection. Keep usable at shorter screen heights with scrollable bodies and visible actions.

These dimensions are starting points, not rigid requirements. Use Auto Layout and responsive constraints rather than pixel-perfect fixed layouts that break with longer Vietnamese text.

## 5. Layout and navigation

Primary Figma frame: **1440 × 900**. Check 1366 × 768, 1280 px desktop width and 1920 × 1080 monitoring view. Desktop first; no dedicated mobile design.

Use a persistent sidebar with five items, a simple header, breadcrumbs for nested pages, a page title/description and a primary action on the right. No avatar, login, account menu, notifications or global search unless explicitly added later.

| Navigation label | Main destination |
|---|---|
| Tổng quan | Dashboard |
| Quản lý khối | Inventory, default storage view |
| Quản lý đài radar | Tower list → tower detail → cabinet detail |
| Quản lý bảo trì | Monthly calendar → event detail/create/edit |
| Quản lý trạng thái | Block status definitions |

Nested breadcrumbs example: `Quản lý đài radar / Đài radar 01 / Tủ A01`. Cabinets and slots do not need their own sidebar items. Use consistent page titles and back-navigation. Preserve relevant filters when returning from edit/detail views where practical.

## 6. Reusable component direction

Use standard shadcn/ui components and their actual behavior. Build only small domain-specific composites on top. Avoid implementing a bespoke component library.

| UI need | Component mapping |
|---|---|
| Application shell | Sidebar, SidebarInset, Breadcrumb, Separator |
| Page actions | Button, DropdownMenu, Tooltip |
| Metrics and grouping | Card, simple layout grids |
| Inventory/cabinet/status lists | Table, Badge, Input, Select, DropdownMenu |
| Empty and loading states | Empty (or simple composed equivalent), Skeleton |
| Forms | Field or Label, Input, Select, Textarea, Checkbox |
| Searchable working spare selection | Combobox or Popover + Command |
| Multiple tower selection | Checkbox list or Popover + Checkbox; selected count/labels |
| Date input | Native date/time inputs or shadcn Calendar + Popover; Vietnamese display |
| Small create/edit operations | Dialog |
| Destructive confirmations | AlertDialog |
| Larger maintenance forms | Dedicated page or practical larger Dialog |
| Validation and feedback | Field error text, Alert, Sonner |
| Maintenance schedule | FullCalendar React, styled to match semantic tokens |
| Custom status color | Native color input + preview/swatch |

Design default, hover, focus, disabled, selected, invalid and submitting states where relevant. Prefer plain tables for the small demo dataset. Add pagination or advanced table features only if necessary. Do not introduce bulk-selection checkboxes for unsupported bulk operations.

## 7. Screen direction and P0 priorities

This section summarizes what to design; full business rules remain in `PROJECT_CONTEXT.md`.

| ID | Screen | Visual/interaction direction |
|---|---|---|
| SCR-01 | Tổng quan | Compact counts: active towers, all physical blocks, working, broken, other. Optional by-label status table. No recent replacements or upcoming maintenance. |
| SCR-02 | Quản lý khối | Search ID/name, status and location filters (Trong kho default; Đã lắp đặt; Tất cả). Show ID, unique name, status, tower/cabinet/slot location and actions. Edit anywhere; permanently delete stored blocks only. |
| SCR-03 | Danh sách đài radar | Responsive tower cards with the tower ID, name, cabinet count and actions. A pale gradient highlights hover and keyboard focus. |
| SCR-04 | Chi tiết đài radar | All cabinets in physical order, table columns for capacity, working, broken, other, empty and actions; drill into cabinet detail. |
| SCR-05 | Chi tiết tủ thiết bị | Highest priority. Display all numbered slots, compact condition/capacity summary and appropriate row actions. Empty slot vs. occupied block must be obvious. |
| SCR-06 | Lịch bảo trì | FullCalendar-compatible monthly grid, previous/next/today, create action, one event per maintenance record, multi-day events, readable status labels. |
| SCR-07 | Tạo / Chỉnh sửa lịch bảo trì | Multi-select towers, single manual owner name, start/end date/time, fixed status, description/result. No user selector. |
| SCR-08 | Chi tiết bảo trì | All towers, owner, start/end, status, description/result; edit, complete and cancel (retain record). No hard-delete event action or replacement linking. |
| SCR-09 | Quản lý trạng thái | Custom status list, label, classification, color, affected count and edit/delete actions. Protected default cannot be deleted or reclassified. |

Maintenance list view, cabinet reordering UI, broken-only filters, overdue highlighting, date-click creation and dashboard auto-refresh are P1. Do not expand these at the expense of P0.

### 7.1 Cabinet slot actions and dialogs

| Dialog / action | Required behavior |
|---|---|
| Thêm khối mới | Empty slot, create unique physical block with any valid condition; increases total inventory. |
| Lắp đặt từ kho | Empty slot; select existing WORKING block from storage. Show destination. No new physical record. |
| Thay thế khối | Occupied slot; choose stored WORKING block; outgoing block returns to storage, incoming occupies same slot; show before/after and one confirmation. Preserve both statuses and total inventory. |
| Tháo khối về kho | Any occupied slot; warn that cabinet may not operate correctly, preserve condition, return to storage. Not permanent deletion. |
| Chuyển khối | Installed WORKING block only; choose a different empty slot via tower → cabinet → slot. Show source/destination. |
| Chỉnh sửa / Cập nhật trạng thái | Name/status change only, no location change. Non-working installed blocks are valid. |
| Thay đổi sức chứa | Increase via new empty slots; shrink only if removed highest-numbered slots are empty. Show invalid shrink feedback. |
| Chuyển tủ | Move entire cabinet to a different active tower, preserving all slots and blocks regardless of condition. |
| Xóa tủ / đài | Confirm affected counts; return blocks to storage, preserve statuses. Follow pending tower deletion policy noted in section 1. |

Show no eligible spare feedback and keep removal available. Compatibility is manually verified by the operator; no automatic type-based checks. Use one clear primary action per dialog. Prevent accidental double submissions; backend still validates current state and performs atomic changes.

### 7.2 Maintenance status and display

| Status | Vietnamese label | Color family |
|---|---|---|
| SCHEDULED | Đã lên lịch | Blue |
| IN_PROGRESS | Đang thực hiện | Amber |
| DONE | Hoàn thành | Green |
| CANCELLED | Đã hủy | Gray |

Show one event per maintenance record, even when multiple towers are selected. Use concise event title (tower summary and/or owner) and show full details on click. Retain completed/cancelled records and support retrospective entries and timed multi-day events. Start must precede end. Use Vietnamese locale and Vietnam local time as proposed in the technical design; date display `dd/MM/yyyy`, 24-hour time `HH:mm`. Exact API/timezone handling belongs to the technical specification.

## 8. Interaction, errors and accessibility

- All user-facing labels, placeholders, alerts, validation and calendar controls in Vietnamese.
- Always label status badges; never rely on color alone. Distinguish `Trống` from `Chưa xác định`.
- Accessible names for icon actions; visible keyboard focus; keyboard navigation and dialog focus restoration; logical table headers and form labels.
- Keep destructive actions separate from ordinary editing. Confirm permanent deletion and removal with precise consequences.
- Field-level errors near inputs; persistent alert for operation failures; success toast plus updated data. Preserve valid form input after validation failure.
- While submitting, prevent repeat submission and show progress; avoid optimistic inventory movement unless correctness is guaranteed. Refresh relevant inventory, cabinet, tower and dashboard data after successful mutations.
- Cover empty lists, no search results, no eligible working spare, duplicate name, occupied destination, invalid condition, invalid capacity reduction, protected default status, invalid dates, stale data and temporary database failures.
- Use fictional data only. Ensure all sample counts reconcile: total blocks = stored + installed = working + broken + other; capacity = occupied + empty. Empty slots are never counted as blocks.

Suggested Vietnamese microcopy:

| Situation | Text |
|---|---|
| No working spare | Không có khối hoạt động trong kho để lắp đặt hoặc thay thế. |
| Duplicate name | Tên khối đã tồn tại. Vui lòng nhập tên khác. |
| Occupied slot | Vị trí này đã có khối được lắp đặt. Vui lòng chọn vị trí trống. |
| Remove confirmation | Khối sẽ được chuyển về kho và giữ nguyên trạng thái hiện tại. Tủ thiết bị có thể không hoạt động chính xác sau khi tháo khối. |
| Invalid shrink | Không thể giảm sức chứa vì các vị trí cần xóa vẫn đang có khối. |
| Invalid date range | Thời gian kết thúc phải sau thời gian bắt đầu. |
| Stale state | Dữ liệu đã thay đổi. Vui lòng tải lại trang và thử lại. |
| Protected status | Không thể xóa hoặc thay đổi phân loại của trạng thái mặc định. |
| Referenced tower (pending policy) | Không thể xóa đài radar đang có lịch bảo trì liên kết. |

## 9. Figma and developer handoff

Create an editable Figma Design file, not just screenshots. Use Auto Layout, reusable components and variants, semantic variables/styles, consistent naming and shared sample data. Prefer actual shadcn-like component structure and behavior over custom visual widgets.

Suggested file pages (combine pages if useful):

1. `00 — Overview & Flows`: project scope, sitemap, core inventory and maintenance flows.
2. `01 — Foundations`: palette, typography, spacing, component dimensions.
3. `02 — Components`: reusable shadcn-aligned elements and states.
4. `03 — Dashboard & Inventory`
5. `04 — Towers, Cabinets & Slots`
6. `05 — Block Operations`: dialogs and validation/confirmation states.
7. `06 — Maintenance`
8. `07 — Status Management`
9. `08 — Prototype & Handoff`: demo links, screen inventory, component mappings and assumptions.

Use `SCR-`, `MOD-`, `CMP-`, `STA-`, `FLW-` prefixes. Prioritize cabinet/slot flows and inventory correctness before dashboard polish. Connect a clickable demo flow: create stored block → create tower/cabinet → direct-create existing block → install → mark broken → replace → verify returned block and counts → create multi-tower maintenance → view details → complete with manual result. The prototype simulates states; it does not perform real persistent operations.

Deliverables:
- Figma design file and prototype link, if actually created.
- `UI_UX_SPECIFICATION.md`: screen IDs, frame references, data, fields, actions, validation, interaction states, shadcn components, Tailwind guidance, and related service/API contracts (mark pending contracts explicitly).
- Design tokens and component inventory, either in the specification or linked files.
- Coverage checklist for P0 features, known limitations, P1 backlog and pending decisions.

## 10. Instructions for subsequent agents

1. Read all three existing context documents. Apply this file's shadcn frontend direction instead of the older Bootstrap proposal. Do not reinterpret the underlying domain.
2. Design or implement standard shadcn-aligned UI using the tokens above. Keep it simple enough for the five-day MVP.
3. Prefer reusable components, table-based screens and clear dialogs. Do not introduce excluded modules or expensive custom visuals.
4. Preserve every business invariant and clearly distinguish UI validation from authoritative backend validation.
5. Record deviations, unresolved decisions, incomplete screens and technical dependencies rather than claiming unsupported completion.
6. Update this file only when the design direction itself changes; put detailed screen behavior in `UI_UX_SPECIFICATION.md` and revised architecture in `TECHNICAL_DESIGN.md`.

## 11. Decision record and current limitations

- **Adopted by project user:** restrained modern enterprise visual direction and shadcn/ui as the UI library.
- **Recommended working frontend stack:** React, TypeScript, Vite, Tailwind, Lucide, React Router, FullCalendar React; supporting data/form libraries optional according to complexity. Django and SQLite retained as proposed backend.
- **Design proposals:** exact color tokens, font sizes, layout measurements, Figma page structure and Vietnamese microcopy; refine during design and accessibility review.
- **Pending:** D1–D3 stakeholder approval and target-machine visual sign-off.
- This file records the approved design direction. The detailed Figma and prototype references are in the UI/UX specification.

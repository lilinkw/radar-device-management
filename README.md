# Quản lý thiết bị radar

A Vietnamese, single-operator inventory and maintenance application. The dashboard counts physical blocks across storage and installed locations. Open a tower and then a cabinet to install, remove, replace or transfer a block at a numbered slot. Maintenance records support multiple towers and appear once on the monthly calendar.

## Run locally on macOS or Linux

Use Python 3.14 with SQLite and a browser configured for Vietnam time. From the project directory run

```sh
python3 -m venv .venv
.venv/bin/pip install -r apps/backend/requirements.txt
.venv/bin/python apps/backend/manage.py migrate
.venv/bin/python apps/backend/manage.py seed_demo
./scripts/start.sh
```

Open http://127.0.0.1:8000 and stop the server with Ctrl+C. If that port is occupied, set `RADAR_PORT` to an available port and open the corresponding loopback URL. The optional seed command populates an empty inventory with five fictional towers, 16 blocks and four maintenance records. It skips databases that already have inventory, maintenance or towers. The launcher checks migrations and backs up an existing SQLite database before an upgrade. It serves the bundled static files using Django’s local development server. Keep this unauthenticated demo bound to loopback.

The database lives at `data/radar.sqlite3`. Set `RADAR_DATA_DIR` to use a different persistent directory for all commands. Run `.venv/bin/python scripts/backup.py` for a consistent SQLite backup.

## Disconnected installation

On a connected machine with matching OS and Python, run `.venv/bin/pip download -r apps/backend/requirements.txt -d wheelhouse`. Copy the project and wheelhouse to the demo machine, create the virtual environment and install with `.venv/bin/pip install --no-index --find-links wheelhouse -r apps/backend/requirements.txt`. Continue with migration and launch. Runtime uses the bundled Tailwind styles, shadcn controls, Lucide icons, FullCalendar 6.1.19, Vietnamese locale and system fonts. Licenses are under `apps/web/vendor/` and in the Vite build.

## Monorepo development

| Directory | Responsibility |
| --- | --- |
| `apps/backend/` | Django page-data API, form validation, domain services and SQLite migrations |
| `apps/web/` | Vite and React Router app, including the maintenance calendar |
| `scripts/` | Launcher and backup script |
| `data/` | Local SQLite data |

Install the Python environment and run migrations as shown above. Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm run dev:all
```

Press Ctrl+C to stop both servers.

Open http://127.0.0.1:5173 for Vite with hot reload. Vite proxies `/api/` requests to Django on `127.0.0.1:8000` so the browser sees a single origin. To run Vite by itself against a separate Django server, use `npm run dev` and set `RADAR_BACKEND_URL` if Django is running on a different port.

React Router handles browser navigation, loads JSON from Django and submits forms with Django’s CSRF token. Django validates each write and runs it through the existing transactional services.

```sh
npm run build
```

Vite writes the offline build to `apps/web/dist/`. Django serves its HTML shell for app URLs, including direct links, and serves its built assets under `/static/web/` with the launcher. Include the regenerated build when updating the frontend. The supplied build runs with Python and its installed dependencies on the demo machine. Runtime assets and their licenses are included in the repository.

## Verify

```sh
npm run typecheck
.venv/bin/python apps/backend/manage.py check
.venv/bin/python apps/backend/manage.py makemigrations --check --dry-run
.venv/bin/python apps/backend/manage.py test apps/backend
```

For the competing-write and database-busy test, point Django at a disposable file-backed test database.

```sh
test_dir=$(mktemp -d)
RADAR_DATA_DIR="$test_dir" RADAR_TEST_SQLITE="$test_dir/test.sqlite3" \
  .venv/bin/python apps/backend/manage.py test apps/backend --noinput
```

To rehearse recovery, run the backup script against a disposable data directory, copy the resulting `.bak` to `radar.sqlite3` in a second directory, then launch with `RADAR_DATA_DIR` set to the second directory.

## Requirements and decisions

[Project context](docs/PROJECT_CONTEXT.md) and [technical design](docs/TECHNICAL_DESIGN.md) record the original requirements and design. The implementation uses Django 5.2.19, local SQLite, seven domain tables, short IMMEDIATE write transactions and React-rendered forms.

D1–D3 await stakeholder approval. Replacement currently preserves both block records without recording a history entry. Deleting an unreferenced tower returns its blocks to storage. Deleting any tower with maintenance links is rejected before any inventory changes. Archiving historical towers requires a policy decision.

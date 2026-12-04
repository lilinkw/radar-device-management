# Quản lý thiết bị radar

A Vietnamese, single-operator inventory and maintenance application. The dashboard counts physical blocks across storage and installed locations. Open a tower and then a cabinet to install, remove, replace or transfer a block at a numbered slot. Maintenance records support multiple towers and appear once on the monthly calendar.

## Share an offline demo

### Windows 10 and 11 (64-bit Intel or AMD)

From the repository root, with the Python environment and npm dependencies installed, run

```sh
npm run package:demo -- --windows
```

Share `demo-packages/radar-demo-windows-x64.zip`. The ZIP includes the frontend, backend, demo database, and a Python runtime with SQLite and all dependencies. On the recipient's PC, use **Extract All**, open the extracted `radar-demo` folder, and double-click **Start Radar Demo.cmd**. Once the console shows the server is ready, open `http://127.0.0.1:8000`. Press Ctrl+C to stop. The recipient needs a browser and a writable folder. No installer or internet connection is needed.

Builds download the official [Python 3.14.10 Windows embeddable package](https://www.python.org/downloads/release/python-31410/) and verify its SHA-256 checksum. For an offline build, pass `--windows-runtime /path/to/python-3.14.10-embed-amd64.zip` alongside `--windows` and point `PIP_NO_INDEX=1 PIP_FIND_LINKS=/path/to/wheelhouse` at the pinned wheels, including `tzdata==2026.6`.

### macOS and Linux

From the repository root, with the Python environment and npm dependencies installed, run

```sh
npm run package:demo
```

Share `demo-packages/radar-demo.tar.gz`. It includes the built frontend, Django backend, Python wheels and a SQLite database with fictional demo records. Packaging retrieves the pinned wheels from your configured pip index. With a local wheelhouse, use `PIP_NO_INDEX=1 PIP_FIND_LINKS=/path/to/wheelhouse npm run package:demo`.

To share a specific database with either package, pass `--database` with its path. The script takes a consistent SQLite snapshot and migrates the copy. Only package data you intend to share.

```sh
npm run package:demo -- --database data/radar.sqlite3
npm run package:demo -- --windows --database data/radar.sqlite3
```

### Run the downloaded demo on macOS or Linux

Extract the archive into a new directory. On macOS or Linux with Python 3.14 and SQLite installed, run these commands from the extracted `radar-demo` directory.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --no-index --find-links wheelhouse -r apps/backend/requirements.txt
./scripts/start.sh
```

Open `http://127.0.0.1:8000` and stop the server with Ctrl+C. The demo needs no Node.js or internet access after extraction. Changes persist in the extracted `data/radar.sqlite3`. Keep that directory if you want to preserve your demo changes.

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
| `scripts/` | Launcher, backup and demo packaging scripts |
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

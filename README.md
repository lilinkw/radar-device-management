# Quản lý thiết bị radar

A Vietnamese, single-operator inventory and maintenance application. The dashboard counts physical blocks across storage and installed locations. Open a tower and then a cabinet to install, remove, replace or transfer a block at a numbered slot. Maintenance records support multiple towers and appear once on the monthly calendar.

## Run locally on macOS or Linux

Use Python 3.14 with SQLite and a browser configured for Vietnam time. From the project directory run

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo
./scripts/start.sh
```

Open http://127.0.0.1:8000 and stop the server with Ctrl+C. The optional seed command populates an empty inventory with five fictional towers, 16 blocks and four maintenance records. It skips databases that already have inventory, maintenance or towers. The launcher checks migrations and backs up an existing SQLite database before an upgrade. It serves the bundled static files using Django’s local development server. Keep this unauthenticated demo bound to loopback.

The database lives at `data/radar.sqlite3`. Set `RADAR_DATA_DIR` to use a different persistent directory for all commands. Run `.venv/bin/python scripts/backup.py` for a consistent SQLite backup.

## Disconnected installation

On a connected machine with matching OS and Python, run `.venv/bin/pip download -r requirements.txt -d wheelhouse`. Copy the project and wheelhouse to the demo machine, create the virtual environment and install with `.venv/bin/pip install --no-index --find-links wheelhouse -r requirements.txt`. Continue with migration and launch. Runtime uses local Bootstrap 5.3.8 CSS, FullCalendar 6.1.19, Vietnamese locale and system fonts. Their licenses are under `static/vendor/`.

## React frontend

Django serves a single HTML shell and the bundled React UI at the existing URLs. Views supply JSON page data. React renders navigation, inventory tables, the calendar and forms. Forms post to Django with a CSRF token and display Django validation errors. SQLite writes run through the existing transactional services.

The ready-to-run bundle is included at `static/radar-ui.js`. To change the UI, edit the JSX in `frontend/`, then run the following with Node.js 24 and npm. Include the rebuilt bundle with your changes. Running the app offline requires only Python, its dependencies and the supplied static files.

```sh
npm ci
npm run build
```

## Verify

```sh
.venv/bin/python manage.py check
.venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test
```

## Requirements and decisions

[Project context](docs/PROJECT_CONTEXT.md) and [technical design](docs/TECHNICAL_DESIGN.md) record the original requirements and design. The implementation uses Django 5.2.19, local SQLite, seven domain tables, short IMMEDIATE write transactions and React-rendered forms.

D1–D3 await stakeholder approval. Replacement currently preserves both block records without recording a history entry. Deleting an unreferenced tower returns its blocks to storage. Deleting any tower with maintenance links is rejected before any inventory changes. Archiving historical towers requires a policy decision.

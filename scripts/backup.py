from datetime import datetime
import os
from pathlib import Path
import sqlite3

data = Path(os.getenv("RADAR_DATA_DIR", Path(__file__).resolve().parents[1] / "data"))
db = data / "radar.sqlite3"
if db.exists() and db.stat().st_size:
    backup = data / f"radar-{datetime.now():%Y%m%d-%H%M%S-%f}.bak"
    with sqlite3.connect(db) as source, sqlite3.connect(backup) as target:
        source.backup(target)
    print(backup)

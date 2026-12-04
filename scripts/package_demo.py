import argparse
from contextlib import closing
from hashlib import file_digest
import os
from pathlib import Path
from shutil import copy2, copyfileobj, copytree, make_archive
import sqlite3
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory
from urllib.error import URLError
from urllib.request import urlopen
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]
WINDOWS_PYTHON_URL = "https://www.python.org/ftp/python/3.14.10/python-3.14.10-embed-amd64.zip"
WINDOWS_PYTHON_SHA256 = "90905e64a840557d8c1bc4f5b74db3d7ee85e3ffb217611cac1c7813acea4159"


def stage_windows_runtime(bundle, runtime_zip, requirements):
    if runtime_zip is None:
        runtime_zip = bundle.parent / "windows-python.zip"
        try:
            with urlopen(WINDOWS_PYTHON_URL, timeout=30) as response, runtime_zip.open("wb") as file:
                copyfileobj(response, file)
        except (URLError, TimeoutError) as error:
            raise SystemExit(f"Could not download Windows Python: {error}. Pass --windows-runtime with the downloaded ZIP.") from error

    with runtime_zip.open("rb") as file:
        if file_digest(file, "sha256").hexdigest() != WINDOWS_PYTHON_SHA256:
            raise SystemExit("Windows Python ZIP does not match the published SHA-256 checksum.")

    runtime = bundle / "runtime"
    with ZipFile(runtime_zip) as python_zip:
        python_zip.extractall(runtime)
    # Embedded Python takes its import paths from this file and ignores PYTHONPATH.
    with (runtime / "python314._pth").open("a", encoding="utf-8") as paths:
        paths.write("\nsite-packages\n..\\apps\\backend\n")
    launcher = ROOT / "scripts/Start Radar Demo.cmd"
    (bundle / launcher.name).write_text(launcher.read_text(encoding="ascii"), encoding="ascii", newline="\r\n")

    wheels = bundle.parent / "wheelhouse"
    packages = ["-r", str(requirements), "tzdata==2026.6"]
    pip = [sys.executable, "-m", "pip"]
    wheel_options = ["--only-binary=:all:", "--platform", "any"]
    subprocess.run([*pip, "download", *wheel_options, "-d", str(wheels), *packages], cwd=ROOT, check=True)
    site_packages = runtime / "site-packages"
    subprocess.run([*pip, "install", *wheel_options, "--no-index", "--find-links", str(wheels),
                    "--no-compile", "--target", str(site_packages), *packages], cwd=ROOT, check=True)
    return site_packages


def main():
    parser = argparse.ArgumentParser(description="Build a portable offline radar demo.")
    parser.add_argument("--database", type=Path, help="SQLite file to snapshot instead of seeding fictional data")
    parser.add_argument("--windows", action="store_true", help="Build a Windows x64 ZIP with embedded Python")
    parser.add_argument("--windows-runtime", type=Path, help="Use a local copy of the official Windows Python ZIP")
    args = parser.parse_args()
    if args.database and not args.database.is_file():
        parser.error(f"Database file does not exist: {args.database}")
    if args.windows_runtime and (not args.windows or not args.windows_runtime.is_file()):
        parser.error("--windows-runtime requires --windows and an existing runtime ZIP")

    output = ROOT / "demo-packages"
    output.mkdir(exist_ok=True)
    archive = output / ("radar-demo-windows-x64.zip" if args.windows else "radar-demo.tar.gz")
    with TemporaryDirectory(dir=output) as temp:
        bundle = Path(temp) / "radar-demo"
        backend = bundle / "apps/backend"
        backend_source = ROOT / "apps/backend"
        sources = [Path("manage.py"), Path("requirements.txt")]
        for package in ("config", "radar"):
            sources.extend(path.relative_to(backend_source) for path in (backend_source / package).rglob("*.py"))
        for source in sources:
            target = backend / source
            target.parent.mkdir(parents=True, exist_ok=True)
            copy2(backend_source / source, target)
        (bundle / "scripts").mkdir()
        for name in ("scripts/start.sh", "scripts/backup.py", "README.md"):
            copy2(ROOT / name, bundle / name)
        copytree(ROOT / "apps/web/vendor", bundle / "apps/web/vendor")
        web_dist = bundle / "apps/web/dist"
        subprocess.run(["npm", "run", "build", "--", "--outDir", str(web_dist), "--emptyOutDir"],
                       cwd=ROOT, check=True)
        if not (web_dist / "index.html").is_file():
            raise SystemExit("The frontend build did not create index.html.")
        requirements = backend / "requirements.txt"
        manage = [sys.executable]
        env = {**os.environ, "RADAR_DATA_DIR": str(bundle / "data"), "PYTHONDONTWRITEBYTECODE": "1"}
        if args.windows:
            site_packages = stage_windows_runtime(bundle, args.windows_runtime, requirements)
            env.update(PYTHONPATH=str(site_packages), PYTHONTZPATH="")
            manage.append("-S")
        else:
            subprocess.run([sys.executable, "-m", "pip", "download", "--only-binary=:all:",
                            "-r", str(requirements), "-d", str(bundle / "wheelhouse")], cwd=ROOT, check=True)

        data = bundle / "data"
        data.mkdir()
        if args.database:
            with closing(sqlite3.connect(f"{args.database.resolve().as_uri()}?mode=ro", uri=True)) as source:
                with closing(sqlite3.connect(data / "radar.sqlite3")) as target:
                    source.backup(target)

        manage.append(str(backend / "manage.py"))
        subprocess.run([*manage, "migrate", "--noinput"], cwd=bundle, env=env, check=True)
        if not args.database:
            subprocess.run([*manage, "seed_demo"], cwd=bundle, env=env, check=True)

        staging_archive = Path(temp) / archive.name
        if args.windows:
            make_archive(str(staging_archive.with_suffix("")), "zip", root_dir=temp, base_dir=bundle.name)
        else:
            with tarfile.open(staging_archive, "w:gz") as tar:
                tar.add(bundle, arcname=bundle.name)
        staging_archive.replace(archive)
    print(archive)


if __name__ == "__main__":
    main()

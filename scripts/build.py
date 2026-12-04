"""Gera o site estático e o catálogo de arquivos públicos."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
UPLOADS = ROOT / "arquivos"
INLINE_TYPES = {
    ".pdf", ".txt", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif",
    ".mp3", ".wav", ".ogg", ".mp4", ".webm",
}


def publication_dates():
    history = subprocess.run(
        ["git", "log", "--format=%x00%ct", "--name-only", "-z",
         "--diff-filter=A", "--no-renames", "--", "arquivos/"],
        cwd=ROOT, capture_output=True, check=True,
    ).stdout
    dates = {}
    published = 0
    for field in history.split(b"\0"):
        field = field.lstrip(b"\n")
        if field.isdigit():
            published = int(field)
        elif field.startswith(b"arquivos/"):
            dates.setdefault(field.decode("utf-8"), published)
    return dates


def build(output):
    dates = publication_dates()
    output.mkdir(parents=True, exist_ok=False)
    shutil.copytree(ROOT / "site", output, dirs_exist_ok=True)
    (output / ".nojekyll").touch()
    catalog = []
    for path in sorted(UPLOADS.rglob("*")):
        relative = path.relative_to(UPLOADS)
        if any(part.startswith(".") for part in relative.parts):
            continue
        if path.is_symlink() or not path.is_file():
            continue
        suffix = path.suffix.lower()
        inline = suffix in INLINE_TYPES
        folder = sha256(relative.as_posix().encode("utf-8")).hexdigest()[:32]
        if inline:
            filename = path.stem + suffix
        else:
            filename = "arquivo.bin"
        destination = output / "materiais" / folder / filename
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, destination)
        timestamp = dates.get(path.relative_to(ROOT).as_posix(), int(path.stat().st_mtime))
        catalog.append((timestamp, {
            "name": path.name,
            "url": quote(destination.relative_to(output).as_posix()),
            "size": path.stat().st_size,
            "inline": inline,
            "added": datetime.fromtimestamp(timestamp, timezone.utc).isoformat(),
        }))
    catalog.sort(key=lambda item: (item[0], item[1]["name"].casefold()))
    (output / "acervo.json").write_text(
        json.dumps([entry for _, entry in catalog], ensure_ascii=False), encoding="utf-8"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Pasta nova para gerar o site.")
    build(parser.parse_args().output)

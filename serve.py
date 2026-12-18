"""Serve the atlas and wiki with the original local save endpoints."""
import argparse
import fcntl
import json
import os
import tempfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DEFAULT_SAVES = Path.home() / "Library/Application Support/WorldP"
ENDPOINT = "/api/atlas"
WORLD = "/api/world"


def revision(stat):
    return f'"{stat.st_ino:x}-{stat.st_mtime_ns:x}-{stat.st_size:x}"'


class AtlasHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Preserve direct links and saved playlists from the original flat music folder.
        original = super().translate_path(path)
        file = Path(original)
        if file.parent == Path(self.directory) / "music" and not file.exists():
            folder = {
                ".mp3": "album", ".m3u8": "album",
                ".wav": "masters", ".mid": "masters", ".csv": "masters",
                ".zip": "releases",
            }.get(file.suffix)
            if folder:
                return str(file.parent / folder / file.name)
        return original

    def end_headers(self):
        # Revalidate code and book text after a revision. Large terrain files,
        # models and font assets can keep their normal browser cache lifetime.
        path = urlsplit(self.path).path
        if path == "/" or path.endswith((".html", ".js", ".css", ".md")):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def reply(self, status, tag=None, body=b""):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        if tag:
            self.send_header("ETag", tag)
        self.end_headers()
        if body:
            self.wfile.write(body)

    def local_request(self, write=False):
        host = self.headers.get("Host", "")
        port = self.server.server_port
        if host not in (f"127.0.0.1:{port}", f"localhost:{port}"):
            return False
        return not write or self.headers.get("Origin") == f"http://{host}"

    def do_GET(self):
        endpoint = urlsplit(self.path).path
        if endpoint not in (ENDPOINT, WORLD):
            return super().do_GET()
        if not self.local_request():
            return self.reply(403)
        try:
            path = self.server.world if endpoint == WORLD else self.server.atlas
            with path.open("rb") as saved:
                self.reply(200, revision(os.fstat(saved.fileno())), saved.read())
        except FileNotFoundError:
            self.reply(204, '"empty"')
        except OSError:
            self.reply(500)

    def do_PUT(self):
        if self.path not in (ENDPOINT, WORLD):
            return self.reply(404)
        if not self.local_request(write=True):
            return self.reply(403)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 512 * 1024 * 1024:
                return self.reply(413)
            data = self.rfile.read(length)
            snapshot = json.loads(data)
            if self.path == WORLD:
                if not isinstance(snapshot, dict) or snapshot.get("version") != 1 or not all(
                    isinstance(snapshot.get(key), list) for key in ("items", "marks")
                ):
                    return self.reply(400)
            elif not isinstance(snapshot, dict) or not isinstance(snapshot.get("terrain"), dict) or not all(
                isinstance(snapshot.get(key), list) for key in ("lines", "pending")
            ):
                return self.reply(400)
        except (ValueError, RecursionError):
            return self.reply(400)
        path = self.server.world if self.path == WORLD else self.server.atlas
        try:
            path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            with (path.parent / ".save.lock").open("a") as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                tag = revision(path.stat()) if path.exists() else '"empty"'
                if self.headers.get("If-Match") != tag:
                    return self.reply(412)
                with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
                    temp = Path(out.name)
                try:
                    with temp.open("wb") as out:
                        out.write(data)
                        out.flush()
                        os.fsync(out.fileno())
                    if path.exists():
                        backup = path.with_suffix(".backup-tmp")
                        backup.unlink(missing_ok=True)
                        os.link(path, backup)
                        os.replace(backup, path.with_suffix(".previous.json"))
                    os.replace(temp, path)
                    directory = os.open(path.parent, os.O_RDONLY)
                    try:
                        os.fsync(directory)
                    finally:
                        os.close(directory)
                    tag = revision(path.stat())
                finally:
                    temp.unlink(missing_ok=True)
            self.reply(204, tag)
        except OSError:
            self.reply(500)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--save-dir", type=Path, default=DEFAULT_SAVES)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), partial(AtlasHandler, directory=ROOT)) as server:
        server.atlas = args.save_dir / "atlas.json"
        server.world = args.save_dir / "world.json"
        server.serve_forever()

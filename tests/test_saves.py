"""Exercise the existing atlas and new builder endpoints in an isolated folder."""

import json
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path

from serve import AtlasHandler


class LocalSaveTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        server = ThreadingHTTPServer(("127.0.0.1", 0), AtlasHandler)
        server.atlas = Path(directory.name) / "atlas.json"
        server.world = Path(directory.name) / "world.json"
        self.server = server
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)

    def call(self, endpoint, snapshot=None, revision='"empty"'):
        host = f"127.0.0.1:{self.server.server_port}"
        client = HTTPConnection(host, timeout=4)
        try:
            if snapshot is None:
                client.request("GET", endpoint)
            else:
                client.request(
                    "PUT", endpoint, json.dumps(snapshot),
                    {"Origin": f"http://{host}", "If-Match": revision}
                )
            response = client.getresponse()
            body = response.read()
            return response.status, response.getheader("ETag"), json.loads(body) if body else None
        finally:
            client.close()

    def test_old_music_links_still_serve_the_same_files(self):
        client = HTTPConnection("127.0.0.1", self.server.server_port, timeout=4)
        self.addCleanup(client.close)
        for folder, name in (
            ("album", "Overture.mp3"), ("album", "Master.m3u8"),
            ("masters", "Grief.mid"), ("masters", "War.wav"),
            ("masters", "Episode.csv"), ("releases", "Whispering-Flames.zip"),
        ):
            with self.subTest(name=name):
                client.request("HEAD", f"/music/{name}?source=bookmark")
                response = client.getresponse()
                response.read()
                file = Path(__file__).resolve().parents[1] / "music" / folder / name
                # WAV and ZIP exports only exist after local rendering and packaging.
                if file.suffix in {".wav", ".zip"} and not file.exists():
                    self.assertEqual(response.status, 404)
                    continue
                self.assertEqual(response.status, 200)
                self.assertEqual(int(response.getheader("Content-Length")), file.stat().st_size)

    def test_album_and_playlists_are_complete_without_local_exports(self):
        music = Path(__file__).resolve().parents[1] / "music"
        catalog = json.loads((music / "library.js").read_text().split("=", 1)[1].strip().rstrip(";"))
        for label, indices in catalog["lists"].items():
            path = music / "album" / (label + ".m3u8")
            entries = [s for s in path.read_text().splitlines() if s and not s.startswith("#")]
            names = [catalog["tracks"][i][0] for i in indices]
            self.assertEqual(entries, [name + ".mp3" for name in names])
            for name in names:
                self.assertTrue((music / "album" / (name + ".mp3")).is_file(), name)
                self.assertTrue((music / "masters" / (name + ".mid")).is_file(), name)

    def test_viewer_revalidates_its_map_code(self):
        client = HTTPConnection("127.0.0.1", self.server.server_port, timeout=4)
        self.addCleanup(client.close)
        for path in (
            "/", "/studio/app.js?edition=folio", "/studio/lakes.js", "/studio/terrain-grid.js", "/studio/realms.js", "/studio/studio.css",
            "/chart.html?edition=folio", "/studio/chart-page.js?edition=folio", "/studio/projection.js?edition=folio",
            "/studio/chart.css?edition=folio", "/studio/display-field.js",
        ):
            client.request("GET", path)
            response = client.getresponse()
            response.read()
            self.assertEqual(response.status, 200)
            self.assertEqual(response.getheader("Cache-Control"), "no-cache")

    def test_isolation_backups_and_concurrent_save_conflict(self):
        atlas = dict(lines=[], pending=[], terrain={})
        world = dict(version=1, name="Trinara", items=[], marks=[])
        self.assertEqual(self.call("/api/atlas", atlas)[0], 204)
        self.assertEqual(self.call("/api/world")[0], 204)
        status, tag, _ = self.call("/api/world", world)
        self.assertEqual(status, 204)
        revised = dict(world, name="Azer")
        self.assertEqual(self.call("/api/world", revised, tag)[0], 204)
        self.assertEqual(self.call("/api/world", world, tag)[0], 412)
        self.assertEqual(self.call("/api/world")[2], revised)
        self.assertEqual(self.call("/api/atlas")[2], atlas)
        self.assertEqual(json.loads(self.server.world.with_suffix(".previous.json").read_text()), world)
        self.assertFalse(self.server.atlas.with_suffix(".previous.json").exists())
        self.assertEqual(self.call("/api/world", atlas)[0], 400)
        self.assertEqual(self.call("/api/atlas", world)[0], 400)


"""Build a self-contained glTF model using the portfolio's own scene code.

Pass the directory of a local three@0.180.0 npm installation. Only its
development exporter is needed. No exporter code goes in the public site.
"""

import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory
from threading import Thread

from build_portfolio import PROJECT, build
from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def export(three, destination):
    version = json.loads((three / "package.json").read_text())["version"]
    if version != "0.180.0":
        raise ValueError("Install three@0.180.0 to match the vendored renderer")
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        site = Path(tmp)
        build(site)
        copyfile(
            three / "examples/jsm/exporters/GLTFExporter.js", site / "GLTFExporter.js"
        )
        (site / "index.html").write_text(
            '<!doctype html><script type="importmap">'
            '{"imports":{"three":"./web/vendor/three.module.min.js"}}</script>'
        )
        with ThreadingHTTPServer(
            ("127.0.0.1", 0), partial(Static, directory=tmp)
        ) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                browser = pw.chromium.launch()
                page = browser.new_page()
                page.goto(f"http://127.0.0.1:{server.server_port}/")
                script = Path(__file__).with_suffix(".js").read_text()
                with page.expect_download(timeout=90000) as download:
                    page.evaluate(
                        "async () => {\n" + script + "\nreturn exportModel()\n}"
                    )
                destination.parent.mkdir(parents=True, exist_ok=True)
                download.value.save_as(destination)
                browser.close()
            finally:
                server.shutdown()
    print(f"Wrote {destination} ({destination.stat().st_size:,} bytes)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("three", type=Path)
    parser.add_argument("--output", type=Path, default=PROJECT / "dist/rally-upright.glb")
    args = parser.parse_args()
    export(args.three, args.output)

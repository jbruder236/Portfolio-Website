"""Render the still views of the portfolio directly from the WebGL cameras.

Run after changing an outdoor model, lighting or the starting cameras.
Only Chromium, Playwright and the local site files are required. Rendered
frames are staged outside the site and copied only if every view succeeds.
"""

import argparse
import base64
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright

from build_portfolio import ROOT


class Server(ThreadingHTTPServer):
    request_queue_size = 64


class Local(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# Keep the last frame readable in the generator only. The actual site lets
# WebGL recycle its buffer. No controls or other HTML appear in the stills.
KEEP_FRAME = """{
    const create = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind, options) {
        if (this.id === "garage" && kind === "webgl2")
            options = {...options, preserveDrawingBuffer: true};
        return create.call(this, kind, options);
    };
}"""

RENDER = """([width, quality]) => {
    const source = document.querySelector("#garage");
    const frame = document.createElement("canvas");
    frame.width = width;
    frame.height = Math.round(source.height * width / source.width);
    const ctx = frame.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, width, frame.height);
    return frame.toDataURL("image/webp", quality);
}"""


def save(page, destination, name, width, quality, delay):
    page.wait_for_timeout(delay)
    if page.locator("body.static,body.yard-error").count():
        raise RuntimeError(f"Cannot render {name} without WebGL")
    url = page.evaluate(RENDER, [width, quality])
    prefix, encoded = url.split(",", 1)
    data = base64.b64decode(encoded)
    if prefix != "data:image/webp;base64" or len(data) < 5000:
        raise ValueError(f"Unexpected render of {name}")
    path = destination / (name + ".webp")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    print(name, f"{len(data) / 1024:.1f} KiB", flush=True)


def views(browser, url, destination, group, tall):
    width, height = (390, 844) if tall else ((1128, 592) if group == "garage" else (1232, 770))
    page = browser.new_page(
        viewport={"width": width, "height": height},
        reduced_motion="reduce",
        has_touch=tall,
        is_mobile=tall,
        device_scale_factor=1.5 if tall else 1.35,
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(KEEP_FRAME)
    first = {"road": "road", "garage": "home", "driveway": "driveway", "details": "driveway/volvo"}
    page.goto(url + "#" + first[group])
    page.wait_for_selector("body.ready:not(.yard-error)", timeout=50000)
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(1300)
    suffix = "-tall" if tall else ""
    if group == "garage":
        save(page, destination, "bench" + suffix, 535 if tall else 1490, 0.752, 600)
    elif group == "driveway":
        save(page, destination, "outside/evening" + suffix, 566 if tall else 1410, 0.803, 630)
    elif group == "road":
        for key in ("pass", "rock", "pines"):
            page.evaluate("key => location.hash = key === 'pass' ? 'road' : 'road/' + key", key)
            page.wait_for_selector(f'#road[data-view="{key}"]')
            save(page, destination, "road/" + key + suffix, 578 if tall else 1376, 0.811, 1200)
    else:
        comparisons = {"frame": ["before", "frame", "skin"], "galley": ["stripped", "primer", "galley"]}
        for model, stops in (
            ("300zx", ["300zx"]),
            ("volvo", ["volvo", "spark", "intake", "cooling"]),
            ("rv", ["rv", "frame", "house", "aisle", "galley", "power",
                    "battery", "inverter", "breakers", "monitor"]),
        ):
            for key in stops:
                fragment = "driveway/" + model + ("" if key == model else "/" + key)
                page.evaluate("s => location.hash = s", fragment)
                page.wait_for_selector(f'#driveway[data-stop="{key}"]')
                for variant in comparisons.get(key, [key]):
                    if key in comparisons:
                        page.click(f'#repair button[data-layer="{variant}"]')
                    save(page, destination, "outside/views/" + variant + suffix,
                         478 if tall else 1040, 0.751, 690)
    page.close()
    if errors:
        raise RuntimeError(errors)


def closeups(browser, url, destination):
    page = browser.new_page(
        viewport={"width": 1200, "height": 800},
        reduced_motion="reduce",
        device_scale_factor=1.45,
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(KEEP_FRAME)
    page.route(url + "table", lambda route: route.fulfill(
        content_type="text/html",
        body=('<!doctype html><link rel="icon" href="data:,">'
              '<body style="margin:0"><canvas id="garage" style="width:100vw;height:100vh"></canvas>'),
    ))
    page.goto(url + "table")
    page.evaluate(Path(__file__).with_name("closeups.js").read_text(encoding="utf-8"))
    page.wait_for_function("window.cabinetReady()")
    for key in ("entrance", "notebook", "controller", "motorcycle", "assembled", "mail"):
        page.evaluate("key => window.take(key)", key)
        entrance = key == "entrance"
        name = "outside/looking-in" if entrance else "stills/" + key
        save(page, destination, name, 960 if entrance else 1296, 0.805, 1200)
    page.goto(url + "#arcade")
    page.wait_for_selector("body.ready")
    page.click("#inspect-full")
    for key in ("shell", "controls", "pedals", "rear"):
        page.eval_on_selector(f'[data-part="{key}"]', "button => button.click()")
        name = "arcade/fallback" if key == "shell" else "stills/" + key
        save(page, destination, name, 1296, 0.812, 1900)
    page.close()
    if errors:
        raise RuntimeError(errors)


def render(groups, channel):
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        target = Path(tmp)
        with Server(("127.0.0.1", 0), partial(Local, directory=str(ROOT))) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                browser = pw.chromium.launch(channel=channel, args=["--enable-gpu", "--mute-audio"])
                url = f"http://127.0.0.1:{server.server_port}/"
                for group in groups:
                    if group == "closeups":
                        closeups(browser, url, target)
                        continue
                    for tall in (True, False):
                        views(browser, url, target, group, tall)
                browser.close()
            finally:
                server.shutdown()
        for frame in target.rglob("*.webp"):
            out = ROOT / "portfolio" / frame.relative_to(target)
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(frame, out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("groups", choices=["garage", "driveway", "details", "road", "closeups"], nargs="+")
    parser.add_argument("--channel", help="Installed Chromium distribution, e.g. chrome")
    args = parser.parse_args()
    render(args.groups, args.channel)

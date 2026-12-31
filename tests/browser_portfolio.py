"""Run against a temporary static export, without Studio, the Pi or external calls."""

import io
import math
import struct
import sys
import wave
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from build_portfolio import build

RESULTS = ROOT / "test-results"


class PreviewServer(ThreadingHTTPServer):
    # Chromium can open a burst of parallel connections for the ES modules.
    # Give the loopback server enough pending accepts on Windows.
    request_queue_size = 64


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_mixer(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors, uploads = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: uploads.append(r.url) if r.method not in ("GET", "HEAD") else None)
    page.add_init_script("""if (window.AudioNode) {
        const upload = WebGL2RenderingContext.prototype.uniform1fv;
        WebGL2RenderingContext.prototype.uniform1fv = function(location, values, ...args) {
            if (values.length === 72) window.monitor = Array.from(values);
            return upload.call(this, location, values, ...args);
        };
        const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function(to, ...args) {
            if (to instanceof AudioDestinationNode) {
                const scope = this.context.createAnalyser();
                scope.fftSize = 4096;
                scope.smoothingTimeConstant = 0;
                connect.call(this, scope);
                window.readLevel = (hz) => {
                    const bins = new Float32Array(scope.frequencyBinCount);
                    scope.getFloatFrequencyData(bins);
                    return bins[Math.round(hz * scope.fftSize / scope.context.sampleRate)];
                };
            }
            return connect.call(this, to, ...args);
        };
        const revoke = URL.revokeObjectURL;
        window.released = 0;
        URL.revokeObjectURL = function(href) {
            window.released++;
            return revoke.call(this, href);
        };
    }""")
    page.goto(url + "#lights")
    expect(page.locator("body.ready")).to_be_visible(timeout=25000)
    expect(page.locator("#meters button")).to_have_count(6)
    page.locator("#sound").tap()
    if not page.evaluate("Boolean(window.AudioContext || window.webkitAudioContext)"):
        expect(page.locator("#open-track")).to_be_hidden()
        expect(page.locator("#mix-note")).to_contain_text("for color")
        page.locator("#meters button").first.tap()
        expect(page.locator("#mix-note")).to_contain_text("Bass")
        page.locator("#brightness").fill("0")
        expect(page.locator("#brightness-value")).to_have_text("0%")
        assert not errors, errors
        page.close()
        return
    expect(page.locator("#console.listening")).to_be_visible(timeout=10000)
    page.wait_for_timeout(600)
    assert page.locator("#leds").evaluate("""el=>{
        const tape = el.getBoundingClientRect(), panel = el.closest('.rack').getBoundingClientRect();
        return tape.top > panel.top && tape.bottom < panel.bottom && tape.width < panel.width;
    }""")
    page.screenshot(path=RESULTS / "portfolio-mixer.png")
    # A pair of steady test tones. The browser receives only an in-memory WAV.
    with io.BytesIO() as data:
        with wave.open(data, "wb") as out:
            out.setparams((1, 2, 48000, 48000, "NONE", ""))
            out.writeframes(b"".join(
                struct.pack("<h", round(5400 * sum(math.sin(2 * math.pi * f * n / 48000)
                                                  for f in (750, 4500)))) for n in range(48000)))
        track = {"name": "signal.wav", "mimeType": "audio/wav", "buffer": data.getvalue()}
    picker = page.locator("#audio-file")
    picker.set_input_files(track)
    expect(page.locator("#eject-track")).to_be_visible()
    page.wait_for_function("readLevel(750) > -38 && readLevel(4500) > -38")
    mids, air = [page.locator("#meters button").nth(i) for i in (2, 4)]
    # The probe follows one group on the real panel and strip. It works
    # without a pointing device and must not alter the input or solo.
    stage = page.locator("#garage")
    stage.press("End")
    expect(page.locator("#mix-note")).to_have_text("Group 100")
    expect(page.locator("#sample-color")).to_be_visible()
    stage.press("ArrowUp")
    expect(page.locator("#mix-note")).to_have_text("Group 90")
    stage.press("Home")
    expect(page.locator("#mix-note")).to_have_text("Group 1")
    expect(page.locator("#meters [aria-pressed=true]")).to_have_count(0)
    # A quick slide auditions bands, then restores the previous mix.
    def point(button):
        bounds = button.bounding_box()
        return (bounds["x"] + bounds["width"] / 2, bounds["y"] + bounds["height"] / 2)

    page.mouse.move(*point(mids))
    page.mouse.down()
    page.mouse.move(*point(air), steps=8)
    expect(air).to_have_attribute("aria-pressed", "true")
    page.wait_for_function("readLevel(4500) - readLevel(750) > 14")
    page.mouse.up()
    expect(air).to_have_attribute("aria-pressed", "false")
    page.wait_for_function("Math.abs(readLevel(750) - readLevel(4500)) < 3")
    motion = page.locator("#effect")
    from_room = page.locator("#room-effect")
    motion.select_option("warble")
    expect(from_room).to_have_value("warble")
    mids.tap()
    expect(mids).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#mix-note")).to_contain_text("400–1000 Hz")
    page.wait_for_function("readLevel(750) - readLevel(4500) > 19")
    # A camera change must keep the same input URL, filter, palette and brightness.
    switch = page.locator("#rig-view")
    palette = page.locator('[data-light="aurora"]')
    palette.tap()
    page.locator("#brightness").fill("53")
    switch.tap()
    expect(switch).to_have_text("See controller")
    page.wait_for_function("""() => {
        if (!window.monitor) return false;
        const peak = b => Math.max(...monitor.slice(b*12,b*12+12));
        return peak(2) > .66 && peak(4) > .66 && peak(0) < .36;
    }""")
    page.wait_for_timeout(840)
    page.screenshot(path=RESULTS / "portfolio-analyser.png")
    stage.press("5")
    expect(air).to_have_attribute("aria-pressed", "true")
    stage.press("3")
    expect(mids).to_have_attribute("aria-pressed", "true")
    # The seek control works locally. A manual pause freezes the measured
    # spectrum across room views and survives a mute/unmute.
    toggle = page.locator("#track-toggle")
    seek = page.locator("#track-time")
    toggle.tap()
    expect(toggle).to_have_attribute("aria-label","Play track")
    seek.fill("0.37")
    page.wait_for_function('readLevel(750)<-65')
    peak = page.evaluate('monitor.slice()')
    page.locator("#sound").tap()
    page.locator("#sound").tap()
    page.wait_for_timeout(310)
    assert page.evaluate("readLevel(750)<-65")
    expect(seek).to_have_value("0.37")
    assert peak == page.evaluate("monitor")
    page.locator("#room-view").tap()
    expect(page.locator("#return-mixer")).to_be_visible()
    expect(page.locator("#lights h2")).not_to_be_visible()
    expect(from_room).to_have_value("warble")
    expect(palette).to_have_attribute("aria-pressed","true")
    page.wait_for_timeout(850)
    page.screenshot(path=RESULTS / "portfolio-room.png")
    view = page.screenshot()
    page.locator("#garage").press("ArrowLeft")
    page.wait_for_timeout(530)
    assert view != page.screenshot()
    page.keyboard.press("Escape")
    expect(page.locator("#lights h2")).to_be_visible()
    expect(switch).to_have_text("See controller")
    expect(seek).to_have_value("0.37")
    toggle.tap()
    page.wait_for_function("readLevel(750)>-38")
    switch.tap()
    expect(switch).to_have_text("See monitor")
    expect(mids).to_have_attribute("aria-pressed","true")
    expect(palette).to_have_attribute("aria-pressed","true")
    expect(page.locator("#brightness-value")).to_have_text("53%")
    assert page.evaluate("released") == 0
    page.wait_for_function("readLevel(750) - readLevel(4500) > 19")
    air.tap()
    expect(mids).to_have_attribute("aria-pressed", "false")
    page.wait_for_function("readLevel(4500) - readLevel(750) > 14")
    air.tap()
    page.wait_for_function("Math.abs(readLevel(750) - readLevel(4500)) < 3")
    # Selecting a motion leaves solo, even in full room. Changing only the
    # palette or camera must never do this. Keep the same playback object.
    mids.tap()
    page.locator("#room-view").tap()
    from_room.select_option("sections")
    expect(mids).to_have_attribute("aria-pressed", "false")
    page.locator("#return-mixer").tap()
    expect(motion).to_have_value("sections")
    page.wait_for_function("Math.abs(readLevel(750) - readLevel(4500)) < 3")
    assert page.evaluate("released") == 0
    motion.select_option("punch")
    level = page.locator("#brightness")
    level.press("Home")
    expect(page.locator("#brightness-value")).to_have_text("0%")
    page.wait_for_function("""() => {
        const pixels = document.querySelector('#leds').getContext('2d').getImageData(0,0,500,1).data;
        return pixels.every((v,i) => i%4===3 || v===0);
    }""")
    level.press("End")
    page.locator("#sound").tap()
    expect(page.locator("#sound")).to_have_attribute("aria-pressed","false")
    page.wait_for_timeout(200)
    page.locator("#sound").tap()
    page.wait_for_function("readLevel(750) > -38 && readLevel(4500) > -38")
    page.locator("#eject-track").tap()
    expect(page.locator("#open-track")).to_be_visible()
    assert page.evaluate("released") == 1
    picker.set_input_files(track)
    page.wait_for_function("readLevel(750) > -38 && readLevel(4500) > -38")
    air.tap()
    page.locator("#lights .return").tap()
    expect(page.locator("#home")).to_be_visible()
    assert page.evaluate("released") == 2
    page.go_back()
    expect(page.locator("#meters [aria-pressed='true']")).to_have_count(0)
    expect(page.locator("#open-track")).to_be_visible()
    picker.set_input_files(dict(track, buffer=b"not an audio file"))
    expect(page.locator("#mix-note")).to_contain_text("play this file")
    expect(page.locator("#open-track")).to_be_visible()
    assert not errors and not uploads, (errors, uploads)
    page.close()


def check_notes(browser, url):
    errors = []
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, reduced_motion="reduce")
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "#lights/notes")
    dialog = page.locator("#field-notes")
    expect(dialog).to_be_visible()
    expect(page.locator("#close-notes")).to_be_focused()
    page.locator("#spread").fill("100")
    expect(page.locator("#delay")).to_have_text("83 ms buffer")
    expect(page.locator("#punctual")).to_contain_text("2 of 16")
    page.screenshot(path=RESULTS / "portfolio-notes.png")
    page.locator("#close-notes").tap()
    expect(dialog).to_be_hidden()
    expect(page).to_have_url(url + "#lights")
    expect(page.locator("body.ready")).to_be_visible(timeout=25000)
    band = page.locator("#meters button").first
    band.tap()
    page.locator("#lights .read-notes").tap()
    expect(dialog).to_be_visible()
    page.go_back()
    expect(dialog).to_be_hidden()
    expect(band).to_have_attribute("aria-pressed", "true")
    page.go_forward()
    expect(dialog).to_be_visible()
    expect(page.locator("#spread")).to_have_value("100")
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(band).to_have_attribute("aria-pressed", "true")

    # Type scales with both dimensions. A short desktop window must not
    # push the action row beneath the bottom of the reading column.
    def fits(selector):
        assert page.locator(selector).evaluate("""el =>
          el.scrollHeight <= el.clientHeight + 2 && el.scrollWidth <= el.clientWidth + 1
        """), (selector, page.viewport_size)

    sizes = ((320, 568), (390, 844), (844, 390), (1024, 616), (1180, 680), (1440, 900), (1920, 850))
    for w, h in sizes:
        page.set_viewport_size({"width": w, "height": h})
        fits("#lights")
    page.locator('#lights a[href="#arcade"]').tap()
    for w, h in sizes:
        page.set_viewport_size({"width":w,"height":h})
        expect(page.locator("#play")).to_be_visible()
        fits("#arcade")
        assert page.locator("#arcade .actions").evaluate("""el => {
            const y = [...el.children].map(a => {
                const r = a.getBoundingClientRect();
                return r.y + r.height / 2;
            });
            return Math.max(...y) - Math.min(...y) < 10 && el.scrollWidth <= el.clientWidth;
        }"""), w
    link = page.locator("#arcade .read-notes")
    link.press("Enter")
    wheel = page.locator("#wheel-reading")
    wheel.fill("523")
    expect(page.locator("#stick")).to_have_text("-61 / 350")
    wheel.press("ArrowRight")
    expect(page.locator("#stick")).to_have_text("+60 / 350")
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(link).to_be_focused()
    page.locator('#arcade a[href="#compression"]').click()
    page.locator("#word").fill("BANANA")
    page.locator("#compression .read-notes").click()
    expect(page.locator("#payload")).to_have_text("48 → 22 bits")
    page.locator("#try-word").fill("aaaaaa")
    expect(page.locator("#payload")).to_have_text("48 → 13 bits")
    expect(page.locator("#restored")).to_contain_text("AAAAAA")
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(page.locator("#word")).to_have_value("BANANA")
    # The three A's must remain distinct. Trace the middle one through a
    # rank and a code that straddles the boundary between bytes two and three.
    page.set_viewport_size({"width": 390, "height": 844})
    scene = page.locator("#garage")
    page.wait_for_function("document.querySelector('#garage').clientWidth === 390")
    page.wait_for_timeout(550)
    page.touchscreen.tap(92, 214)
    expect(page.locator("#process")).to_contain_text("Row 6")
    selected = page.locator(".transform output mark")
    for value in ("3", "11 0", "A"):
        scene.press("ArrowRight")
        expect(selected).to_have_text(value)
    expect(page.locator("#process")).to_contain_text("letter 4")
    assert selected.evaluate("el => el.previousSibling.textContent") == "BAN"
    scene.press("ArrowLeft")
    expect(selected).to_have_text("11 0")
    page.locator("#word").fill("ALGORITHM")
    expect(selected).to_have_count(0)
    page.locator("#stages button").nth(2).click()
    for w, h in sizes:
        page.set_viewport_size({"width": w, "height": h})
        fits("#compression")
    assert not errors, errors
    page.close()


def exercise(browser, url):
    errors = []
    requests = []
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: requests.append(r.url))
    page.goto(url)
    canvas = page.locator("#garage")
    expect(page.locator("body.ready")).to_be_visible(timeout=25000)
    expect(page.locator("nav")).to_be_hidden()
    light = page.locator('[data-project="lights"]')
    expect(light).to_be_visible()
    expect(page.locator('[data-project="compression"]')).to_be_hidden()
    assert not any(r.endswith("mp3") for r in requests)
    assert any(r.endswith("/gs-preview.js") for r in requests)
    assert not any(r.endswith(("/gs-parts.js", "/gs-paint.webp")) for r in requests)
    page.wait_for_timeout(950)
    page.screenshot(path=RESULTS / "portfolio-desktop.png")
    assert any(r.endswith("/bench.webp") for r in requests)
    assert any(r.endswith("/plates.webp") for r in requests)
    assert not any(
        r.endswith(("/bench-tall.webp", "/side.webp", "/card.webp", "/header.webp", "/visibility.webp"))
        for r in requests
    ), "The garage should not load the full-size cabinet artwork"
    assert not any(r.endswith(("/paper.js", "/paper.mp3")) for r in requests)

    # Tap the screen mesh outside its HTML marker.
    box = light.bounding_box()
    page.mouse.click(box["x"] + 25, box["y"] - 33)
    expect(page.locator("#lights")).to_be_visible()
    page.locator('[data-light="aurora"]').click()
    expect(page.locator('[data-light="aurora"]')).to_have_attribute("aria-pressed", "true")
    sound = page.locator("#sound")
    expect(sound).to_have_attribute("aria-pressed", "true", timeout=10000)
    assert all(
        any(r.endswith(name + ".mp3") for r in requests) for name in ["workbench", "evening", "switches"]
    )
    page.wait_for_timeout(1350)
    page.screenshot(path=RESULTS / "portfolio-lights.png")
    sound.click()
    expect(sound).to_have_attribute("aria-pressed", "false")
    page.locator('#lights a[href="#arcade"]').click()
    expect(page.locator("#play")).to_be_visible()
    page.locator('[data-part="controls"]').click()
    expect(page.locator("#part-story")).to_contain_text("Drag the rim")
    page.wait_for_timeout(1250)
    page.screenshot(path=RESULTS / "portfolio-arcade.png")
    page.locator('#arcade a[href="#compression"]').click()
    page.locator("#word").fill("missISSIP")
    expect(page.locator(".transform output")).to_have_text("PSSM$ISSII")
    page.wait_for_timeout(950)
    page.screenshot(path=RESULTS / "portfolio-compression.png")
    check_pages(page)
    page.go_back()
    expect(page.locator("#arcade")).to_be_visible()
    page.keyboard.press("Escape")
    expect(light).to_be_visible()
    page.locator("#menu").click()
    assert not any(r.endswith(("/bodywork.js", "/mail.js", ".vcf")) for r in requests)
    page.locator("nav a[href='#about']").click()
    fit, ride = page.locator("#bodywork"), page.locator("#ride-gs")
    expect(fit).to_be_visible(timeout=15000)
    assert all(any(r.endswith(file) for r in requests) for file in ("/gs-parts.js", "/gs-paint.webp"))
    expect(ride).to_be_hidden()
    fit.click()
    expect(ride).to_be_visible()
    fit.click()
    expect(ride).to_be_hidden()
    page.emulate_media(reduced_motion="reduce")
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(620)
    page.mouse.click(204, 220)
    expect(fit).to_have_text("Show frame")
    expect(ride).to_be_visible()
    page.wait_for_timeout(690)
    page.screenshot(path=RESULTS / "portfolio-suzuki.png")
    ride.click()
    expect(page.locator("#game")).to_be_visible(timeout=30000)
    expect(page.locator(".model")).to_have_text("GS1150ES")
    expect(page.locator(".leave span")).to_have_text("About")
    page.keyboard.press("Escape")
    expect(page.locator("#about")).to_be_visible()
    expect(fit).to_have_text("Show frame")
    fit.click()
    expect(ride).to_be_hidden()
    page.set_viewport_size({"width": 1440, "height": 900})
    page.locator("#about .primary").click()
    expect(page.locator("#contact")).to_be_visible()
    address = page.locator('a[href^="mailto:"]').inner_text().strip()
    page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    page.locator("#copy").click()
    expect(page.locator("#copy")).to_have_text("Email copied")
    assert page.evaluate("navigator.clipboard.readText()") == address
    card = page.locator("#letter")
    expect(card).to_be_in_viewport()
    card.click()
    expect(page.locator('#letter[aria-expanded="true"]:not(.moving)')).to_be_visible()
    with page.expect_download() as info:
        page.locator("#save-contact").click()
    download = info.value
    assert download.suggested_filename == "James-Bruder.vcf"
    assert ("EMAIL;TYPE=INTERNET:" + address).encode() in download.path().read_bytes()
    page.keyboard.press("Escape")
    expect(page.locator("#contact")).to_be_visible()
    expect(card).to_have_attribute("aria-expanded", "false")
    page.locator(".brand").click()
    page.emulate_media(reduced_motion="reduce")
    expect(light).to_be_visible()

    # Do not lose the current camera heading when returning from a project.
    before = light.get_attribute("style")
    for _ in range(11):
        canvas.press("ArrowRight")
    note = page.locator('[data-project="compression"]')
    expect(note).to_be_visible(timeout=8000)
    # Arrow events can outpace the GPU. The pin becomes visible several
    # frames before the final turn. Compare its actual position at activation.
    note.evaluate("""el => el.addEventListener('click', () => {
        window.headingAtOpen = el.getAttribute('style');
    }, {once: true})""")
    note.click()
    heading = page.evaluate("window.headingAtOpen")
    assert heading
    expect(page.locator("#compression")).to_be_visible()
    page.locator("#compression .return").click()
    expect(note).to_be_visible()
    expect(note).to_have_attribute("style", heading)
    canvas.press("Home")
    expect(light).to_have_attribute("style", before)

    canvas.evaluate("""el => {
        window.lose = el.getContext("webgl2").getExtension("WEBGL_lose_context");
        window.lose.loseContext();
    }""")
    expect(page.locator("#home .flat")).to_be_visible()
    expect(canvas).to_be_hidden()
    page.evaluate("window.lose.restoreContext()")
    expect(canvas).to_be_visible(timeout=15000)
    expect(light).to_be_visible()
    assert canvas.evaluate('el => el.getContext("webgl2").getError() === 0')

    # Lose the context while a notebook texture is on the GPU. Keep a
    # selection made in the 2D view, turn again in 3D, then discard the book.
    page.evaluate("location.hash = 'compression'")
    page.locator("#word").fill("BANANA")
    page.locator("#stages button").nth(0).click()
    page.wait_for_timeout(820)
    page.evaluate("window.lose.loseContext()")
    paper = page.locator(".still .spread")
    expect(paper).to_be_visible()
    paper.press("ArrowDown")
    paper.press("ArrowRight")
    expect(page.locator(".transform mark")).to_have_text("65")
    page.evaluate("window.lose.restoreContext()")
    expect(canvas).to_be_visible(timeout=15000)
    expect(paper).to_be_hidden()
    canvas.press("ArrowLeft")
    expect(page.locator(".transform mark")).to_have_text("A")
    page.locator("#compression .return").click()
    expect(light).to_be_visible()
    assert canvas.evaluate('el => el.getContext("webgl2").getError() === 0')

    # Follow several bookmarks without a GPU. Only the final destination
    # should allocate a scene. Restore the cabinet tab without another tap.
    page.evaluate("window.lose.loseContext()")
    expect(page.locator("#home .flat")).to_be_visible()
    for destination in ("road/pines", "driveway/volvo", "arcade"):
        page.evaluate("name => location.hash = name", destination)
        expect(page.locator("#" + destination.split("/")[0])).to_be_visible()
    page.locator('[data-part="rear"]').click()
    expect(page.locator(".still")).to_be_visible()
    assert not any(r.endswith(("/yard.js", "/trip.js")) for r in requests)
    page.evaluate("window.lose.restoreContext()")
    expect(canvas).to_be_visible(timeout=15000)
    expect(page.locator('[data-part="rear"]')).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".still")).to_be_hidden()
    assert canvas.evaluate('el => el.getContext("webgl2").getError() === 0')
    page.locator("#arcade .return").click()
    expect(light).to_be_visible()
    # A remembered mute takes effect before unlocking and before downloading.
    requests.clear()
    page.reload()
    expect(light).to_be_visible(timeout=25000)
    light.click()
    expect(page.locator("#lights")).to_be_visible()
    expect(sound).to_have_attribute("aria-pressed", "false")
    assert not any(r.endswith("mp3") for r in requests)
    sound.click()
    expect(sound).to_have_attribute("aria-pressed", "true")
    assert all(r.startswith(url) for r in requests), requests
    # External links into the former React site should lead somewhere useful.
    for old, current in (("resume", "about"), ("skills", "projects"), ("interests", "road")):
        page.evaluate("name => location.hash = name", old)
        expect(page.locator("#" + current)).to_be_visible()
        assert page.evaluate("location.hash") == "#" + current
    assert not errors, errors
    page.close()


def touch(browser, url):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, reduced_motion="reduce"
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Listen at the Web Audio boundary so compatibility events cannot quietly
    # trigger a second copy of the same short sound on a single finger tap.
    page.add_init_script("""{
        const start = AudioBufferSourceNode.prototype.start;
        window.switchSounds = [];
        AudioBufferSourceNode.prototype.start = function(...args) {
            if (!this.loop && args.length === 3) switchSounds.push(args[1]);
            return start.apply(this, args);
        };
    }""")
    page.goto(url)
    light = page.locator('[data-project="lights"]')
    expect(light).to_be_visible(timeout=25000)
    page.wait_for_timeout(650)
    page.screenshot(path=RESULTS / "portfolio-mobile.png")
    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")
    b = light.bounding_box()
    x, y = b["x"] + 25, b["y"] + 25
    client = page.context.new_cdp_session(page)
    # A redirect to a different origin invalidates the relative launch URL.
    # Keep the JSON extension so GitHack serves this file from the page's host.
    manifest = client.send("Page.getAppManifest")
    assert manifest["url"] == url + "portfolio/garage.json"
    assert not manifest["errors"], manifest["errors"]

    def send(kind, *points):
        client.send(
            "Input.dispatchTouchEvent",
            {
                "type": "touch" + kind,
                "touchPoints": [{"x": a, "y": b, "id": i} for i, (a, b) in enumerate(points)],
            },
        )

    # A first tap on the headphones unlocks audio instead of muting it twice.
    sound = page.locator("#sound")
    page.touchscreen.tap(200, 657)
    expect(sound).to_have_attribute("aria-pressed", "true")
    send("Start", (273, 500))
    expect(page.locator("#piece")).to_be_visible()
    expect(page.locator("#piece")).to_have_text("M-SEC Compression")
    send("Move", (332, 500))
    send("End")
    expect(page.locator("#piece")).to_be_hidden()
    expect(page.locator("#home")).to_be_visible()
    page.locator(".brand").tap()
    expect(light).to_be_visible()
    # Even a drag that starts on an anchor is an orbit, not a navigation.
    send("Start", (x, y))
    send("Move", (x + 45, y))
    send("Move", (x + 90, y))
    send("End")
    expect(page.locator("body.explored")).to_be_visible()
    expect(page.locator("#home")).to_be_visible()
    page.locator(".brand").tap()
    expect(light).to_be_visible()
    # The headphones hanging over the backrest use the same mute state.
    expect(sound).to_have_attribute("aria-pressed", "true")
    page.touchscreen.tap(200, 657)
    expect(sound).to_have_attribute("aria-pressed", "false")
    page.touchscreen.tap(200, 657)
    expect(sound).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#home")).to_be_visible()
    # The physical keyboard opens the notebook across the room.
    page.touchscreen.tap(273, 500)
    expect(page.locator("#compression")).to_be_visible()
    page.locator("#compression .return").tap()
    expect(page.locator("#home")).to_be_visible()
    # Tap the physical Pi, well below the portrait monitor marker.
    page.touchscreen.tap(198, 487)
    expect(page.locator("#lights")).to_be_visible()
    expect(page.locator("#rig-view")).to_have_text("See monitor")
    page.locator("#lights .return").tap()
    expect(page.locator("#home")).to_be_visible()
    send("Start", (100, 300), (260, 300))
    send("Move", (60, 300), (300, 300))
    send("End")
    expect(page.locator("#home")).to_be_visible()
    page.locator(".brand").tap()
    send("Start", (326, 410))
    send("Move", (200, 410))
    send("Move", (32, 410))
    send("End")
    note = page.locator('[data-project="compression"]')
    expect(note).to_be_visible()
    page.screenshot(path=RESULTS / "portfolio-drafting.png")
    note.tap()
    expect(page.locator("#compression")).to_be_visible()
    page.locator(".brand").tap()
    expect(light).to_be_visible()
    page.wait_for_function("window.switchSounds.length > 0")
    page.emulate_media(reduced_motion="no-preference")
    page.evaluate("window.switchSounds.length = 0")
    send("Start", (x, y))
    page.wait_for_timeout(64)
    send("End")
    expect(page.locator("#lights")).to_be_visible()
    page.wait_for_timeout(150)
    switches = page.evaluate("window.switchSounds")
    assert len(switches) == 1, switches
    page.locator("#menu").tap()
    page.locator('nav a[href="#projects"]').tap()
    page.locator('#projects a[href="#arcade"]').tap()
    expect(page.locator("#play")).to_be_in_viewport()
    page.emulate_media(reduced_motion="reduce")
    page.goto(url + "#contact")
    card = page.locator("#letter")
    card.tap()
    expect(card).to_have_attribute("aria-expanded", "true")
    for w, h in [(844, 390), (320, 568), (390, 844)]:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_function("""() => {
          const b = document.querySelector('#letter').getBoundingClientRect();
          const t = document.querySelector('#contact').getBoundingClientRect();
          return b.width > 210 && b.right < innerWidth && b.top > 0 &&
            (innerWidth > innerHeight ? b.left > t.right : b.bottom < t.top);
        }""")
        expect(page.locator("#save-contact")).to_be_in_viewport()
    page.locator(".brand").tap()
    expect(card).to_be_hidden()
    expect(card).to_have_attribute("aria-expanded", "false")
    assert not errors, errors
    page.close()


def shading(browser, url):
    # Record a small copy at the GPU fence before the browser clears the
    # drawing buffer. The same camera pose gets a motion and a settled bake.
    page = browser.new_page(viewport={"width": 800, "height": 540}, reduced_motion="reduce")
    page.add_init_script("""{
      const copy = document.createElement('canvas');
      copy.width = 84; copy.height = 56;
      const ctx = copy.getContext('2d',{willReadFrequently:true});
      const fence = WebGL2RenderingContext.prototype.fenceSync;
      WebGL2RenderingContext.prototype.fenceSync = function(...args){
        if(window.framesRGB && this.canvas.id === 'garage'){
          ctx.drawImage(this.canvas,0,0,84,56);
          const rgba = ctx.getImageData(0,0,84,56).data;
          const channels = [0,0,0];
          for(let i=0;i<rgba.length;i+=4)
            for(let j=0;j<3;j++)channels[j]+=rgba[i+j]/(84*56);
          framesRGB.push(channels);
        }
        return fence.apply(this,args);
      }
    }""")
    page.goto(url)
    page.wait_for_selector("body.ready", timeout=25000)
    page.wait_for_timeout(1200)
    page.mouse.move(640, 382)
    page.mouse.down()
    page.evaluate("window.framesRGB=[]")
    page.mouse.move(682, 394)
    page.mouse.up()
    page.wait_for_function("framesRGB.length >= 2", timeout=15000)
    page.wait_for_timeout(700)
    frames = page.evaluate("framesRGB")
    assert min(frames[0]) > 10, frames
    assert max(abs(a - b) for a, b in zip(frames[0], frames[-1])) < 3.5, frames
    page.close()


def check_pages(page):
    page.locator("#word").fill("BANANA")
    output = page.locator(".transform output")
    for step, value in enumerate(["ANNB$AA", "65 78 0 67 20 3 0", "01001100 10010111 000111", "BANANA"]):
        page.locator("#stages button").nth(step).click()
        expect(output).to_have_text(value)
    page.locator("#word").fill("c0mp.re55")
    expect(output).to_have_text("CMPRE")
    page.locator("#word").fill("")
    expect(page.locator("#stages button:disabled")).to_have_count(4)
    page.locator("#word").fill("banana")
    expect(output).to_have_text("ANNB$AA")


def check_fallback(browser, url):
    page = browser.new_page(reduced_motion="reduce")
    page.add_init_script("""const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            return type === 'webgl2' ? null : original.call(this, type, ...args);
        };""")
    page.goto(url + "#projects")
    expect(page.locator("#projects")).to_be_visible()
    expect(page.locator("#garage")).to_be_hidden()
    expect(page.locator(".pin:visible")).to_have_count(0)
    page.locator('#projects a[href="#arcade"]').click()
    expect(page.locator("#play")).to_be_hidden()
    expect(page.locator(".arcade-static")).to_be_visible()
    assert "fallback.webp" in page.locator(".stage").evaluate(
        "el => getComputedStyle(el, '::before').backgroundImage"
    )
    expect(page.locator("#part-story")).to_contain_text("Arduino")
    for part, note in (("controls", "center"), ("pedals", "separate triggers"),
                       ("rear", "white case"), ("shell", "XInput")):
        page.locator(f'[data-part="{part}"]').click()
        expect(page.locator("#part-story")).to_contain_text(note)
        name = "fallback" if part == "shell" else part
        assert name + ".webp" in page.locator(".still").evaluate("el => getComputedStyle(el).backgroundImage")
    page.locator('#arcade a[href="#compression"]').click()
    page.locator("#word").fill("banana")
    expect(page.locator(".transform output")).to_have_text("ANNB$AA")
    check_pages(page)
    paper = page.locator(".still .spread")
    expect(paper).to_be_visible()
    paper.press("ArrowDown")
    expect(page.locator(".transform mark")).to_have_text("A")
    paper.press("ArrowRight")
    expect(page.locator(".transform mark")).to_have_text("65")
    paper.press("Enter")
    expect(page.locator(".transform mark")).to_have_count(0)
    page.evaluate("location.hash = 'lights'")
    grid = page.locator(".still .pixels")
    expect(grid).to_be_visible()
    grid.click()
    expect(page.locator("#sample-color")).to_be_visible()
    grid.press("End")
    expect(page.locator("#mix-note")).to_have_text("Group 100")
    grid.press("ArrowUp")
    expect(page.locator("#mix-note")).to_have_text("Group 90")
    page.locator(".brand").click()
    for width, height in [(320, 568), (390, 844), (768, 1024), (844, 390), (1366, 768)]:
        page.set_viewport_size({"width": width, "height": height})
        for key in ("home", "projects", "lights", "arcade", "compression", "about", "contact"):
            page.evaluate("key => location.hash = key", key)
            expect(page.locator("#" + key)).to_be_visible()
            assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), (width, key)
            if key == "contact":
                expect(page.locator("#save-contact")).to_be_visible()
                expect(page.locator("#letter")).to_be_hidden()
                page.locator(".still-mail").click()
                expect(page.locator(".still-mail canvas")).to_be_in_viewport()
                page.keyboard.press("Escape")
                expect(page.locator(".still-mail")).to_have_attribute("aria-expanded", "false")
            if key == "about":
                fit = page.locator("#bodywork")
                expect(fit).to_be_visible()
                fit.click()
                expect(fit).to_have_text("Show frame")
                assert "assembled.webp" in page.locator(".still").evaluate("el => getComputedStyle(el).backgroundImage")
                fit.click()
                expect(fit).to_have_text("Fit bodywork")
                expect(page.locator("#ride-gs")).to_be_hidden()
    page.close()


def main():
    RESULTS.mkdir(exist_ok=True)
    with TemporaryDirectory() as directory:
        build(Path(directory) / "portfolio")
        with PreviewServer(("127.0.0.1", 0), partial(Static, directory=directory)) as server:
            url = f"http://127.0.0.1:{server.server_port}/portfolio/"
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
                    check_mixer(browser, url)
                    check_notes(browser, url)
                    exercise(browser, url)
                    touch(browser, url)
                    shading(browser, url)
                    check_fallback(browser, url)
                    browser.close()
            finally:
                server.shutdown()
    print("PASS: portfolio navigation, projects, sound, camera controls, restoration and fallback")


if __name__ == "__main__":
    main()

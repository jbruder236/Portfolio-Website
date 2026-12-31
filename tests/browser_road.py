"""Browser regressions for the three prints, their day/night views and the motorcycle."""

import sys
from contextlib import nullcontext
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from browser_driveway import image_change, listen, touch_input
from browser_portfolio import RESULTS, PreviewServer, Static, build
from playwright.sync_api import expect, sync_playwright

PHONE = {
    "viewport": {"width": 390, "height": 844},
    "has_touch": True,
    "is_mobile": True,
    "reduced_motion": "reduce",
}


def stop(page, key):
    expect(page.locator("#road")).to_have_attribute("data-view", key, timeout=30000)
    page.wait_for_selector("body.ready.outdoors:not(.yard-error)")
    page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")


def ride(browser, url):
    page = browser.new_page(**PHONE)
    errors, requests = listen(page)
    # Native media requests in Windows WebKit can bypass Playwright's
    # network hooks. Read the actual media element in this case.
    page.add_init_script("""{
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
            window.playingClip=this;
            return play.call(this);
        };
    }""")
    page.goto(url + "#road")
    stop(page, "pass")
    native = page.evaluate("!window.AudioContext&&!window.webkitAudioContext")

    # Measure the actual tread and side stand vertices against the same flat
    # apron used by the scene. The two tyres have different cross-sections.
    poses = page.evaluate("""async () => {
        const T = await import("./web/vendor/three.module.min.js");
        const {packedBike} = await import("./portfolio/road/bike.js");
        const {frame, mount} = packedBike(new T.Scene());
        const bottom = name => new T.Box3().setFromObject(frame.getObjectByName(name), true).min.y;
        return [false, true, false].map(on => {
            mount(on);
            return {
                angle: frame.rotation.z, foot: bottom("Side stand"),
                rear: bottom("Rear wheel"), front: bottom("Front wheel")
            };
        });
    }""")
    parked, seated, returned = poses
    assert parked == returned and parked["angle"] < -0.12 and seated["angle"] == 0
    assert abs(parked["foot"]) < 0.0001 and seated["foot"] > 0.22
    for pose in poses:
        assert abs(pose["front"]) < 0.0001 and abs(pose["rear"]) < 0.0001

    def expect_clip(path):
        return nullcontext() if native else page.expect_response("**/" + path)

    def check_media(path):
        if native:
            page.wait_for_function(
                """file=>window.playingClip?.src.endsWith(file)&&
              playingClip.readyState>=2&&!playingClip.paused""",
                arg=path,
            )

    page.evaluate("document.fonts.ready")
    assert not any(r.endswith((".mp3", "yard.js", "coach.js")) for r in requests)
    page.screenshot(path=RESULTS / "road-pass.png")
    clip = {"x": 18, "y": 135, "width": 354, "height": 217}
    first = page.screenshot(clip=clip)
    with expect_clip("ridge.mp3"):
        page.tap("#seat")
    check_media("ridge.mp3")
    page.wait_for_selector("body.seated")
    expect(page.locator("#road .return")).to_contain_text("Step off")
    expect(page.locator("#seat")).to_be_hidden()
    page.wait_for_timeout(320)
    page.screenshot(path=RESULTS / "road-map.png")
    # The map in the sleeve on the tank is itself an exit.
    page.touchscreen.tap(195, 667)
    stop(page, "rock")
    expect(page.locator("#seat")).to_be_visible()
    expect(page.locator("#road .return")).to_contain_text("Garage")
    page.wait_for_timeout(270)
    rock = page.screenshot(clip=clip)
    assert image_change(page, first, rock) > 8
    assert not any(r.endswith(("workbench.mp3", "evening.mp3", "falls.mp3")) for r in requests)
    page.tap("#night")
    expect(page.locator("#night")).to_have_attribute("aria-pressed", "true")
    page.wait_for_timeout(330)
    dark = page.screenshot(clip=clip)
    assert image_change(page, rock, dark) > 25
    page.screenshot(path=RESULTS / "road-arch.png")
    with expect_clip("falls.mp3"):
        page.tap("#next-print")
    stop(page, "pines")
    check_media("falls.mp3")
    expect(page.locator("#night")).to_have_attribute("aria-pressed", "true")
    page.wait_for_timeout(330)
    falls = page.screenshot(clip=clip)
    assert image_change(page, dark, falls) > 6
    # A second draw at the same pose must present the same image on WebKit.
    page.locator("#garage").press("Home")
    page.wait_for_timeout(330)
    assert image_change(page, falls, page.screenshot(clip=clip)) < 0.45
    page.touchscreen.tap(169, 497)
    page.wait_for_selector("body.seated")
    page.wait_for_timeout(370)
    page.screenshot(path=RESULTS / "road-camp.png")
    page.tap("#tent")
    page.wait_for_selector("body.camping")
    expect(page.locator("#road .return")).to_have_text("Leave tent")
    expect(page.locator("#seat")).to_be_hidden()
    expect(page.locator("#tent")).to_be_hidden()
    page.screenshot(path=RESULTS / "road-tent.png")
    page.tap("#road .return")
    stop(page, "pines")
    expect(page.locator("#seat")).to_be_visible()
    page.tap("#night")
    page.tap("#next-print")
    stop(page, "pass")
    page.wait_for_timeout(310)
    assert image_change(page, first, page.screenshot(clip=clip)) < 0.45
    if browser.browser_type.name == "chromium":
        expect(page.locator("#sound")).to_have_attribute("aria-pressed", "true")
        page.tap("#sound")
        expect(page.locator("#sound")).to_have_attribute("aria-pressed", "false")
        page.tap("#next-print")
        stop(page, "rock")
        expect(page.locator("#sound")).to_have_attribute("aria-pressed", "false")
        assert page.evaluate('localStorage.getItem("workbench.muted")') == "yes"
    assert all(r.startswith(url) for r in requests), requests
    assert not errors, errors
    page.close()


def gallery(browser, url):
    page = browser.new_page(**PHONE)
    errors, requests = listen(page)
    page.goto(url)
    page.wait_for_selector("body.ready")
    finger, double_tap = touch_input(page)

    assert not any(
        r.endswith(("trip.js", "terrain.js", "bike.js", "ridge.js", "sky.js", "pass-tall.webp"))
        for r in requests
    )
    # Look left from the workbench to the three framed prints.
    for _ in range(3):
        finger("Start", (64, 278))
        finger("Move", (181, 278))
        finger("Move", (308, 278))
        finger("End")
    pin = page.locator('[data-project="road"]')
    expect(pin).to_be_visible()
    original = pin.get_attribute("style")
    page.screenshot(path=RESULTS / "road-prints.png")
    for x, key in [(129, "pines"), (272, "rock"), (195, "pass")]:
        page.touchscreen.tap(x, 403)
        stop(page, key)
        seat = page.locator("#seat")
        b = seat.bounding_box()
        start = seat.get_attribute("style")
        finger("Start", (b["x"] + 25, b["y"] + 25))
        finger("Move", (70, 415))
        finger("End")
        expect(seat).to_be_visible()
        expect(seat).not_to_have_attribute("style", start)
        finger("Start", (93, 264), (257, 264))
        finger("Move", (58, 243), (291, 266))
        finger("End")
        double_tap(153, 124)
        expect(seat).to_have_attribute("style", start)
        page.tap("#road .return")
        expect(pin).to_be_visible(timeout=20000)
        expect(pin).to_have_attribute("style", original)
    assert not errors, errors
    page.close()


def lookout(browser, url):
    page = browser.new_page(**PHONE)
    errors, _ = listen(page)
    page.goto(url + "#road")
    stop(page, "pass")
    view, back = page.locator("#lookout"), page.locator("#road .return")
    expect(view).to_have_attribute("aria-pressed", "false")
    view.tap()
    expect(back).to_contain_text("Back to bike")
    expect(page.locator("#seat")).to_be_hidden()
    expect(view).to_have_attribute("aria-pressed", "true")
    page.tap("#night")
    for route in ["rock", "pines"]:
        page.tap("#next-print")
        stop(page, route)
        expect(view).to_have_attribute("aria-pressed", "true")
        expect(page.locator("#night")).to_have_attribute("aria-pressed", "true")
    page.keyboard.press("Escape")
    expect(page.locator("#seat")).to_be_visible()
    expect(back).to_contain_text("Garage")
    view.press("Enter")
    expect(back).to_contain_text("Back to bike")
    back.tap()
    expect(view).to_have_attribute("aria-pressed", "false")
    assert not errors, errors
    page.close()


def quiet_camp(browser, url):
    page = browser.new_page(**PHONE)
    errors, requests = listen(page)
    page.add_init_script("""{
        localStorage.setItem('workbench.muted', 'yes');
        const {start, stop} = AudioBufferSourceNode.prototype;
        window.trailCues = [];
        AudioBufferSourceNode.prototype.start = function(...args) {
            if (Math.abs(this.buffer?.duration - 5.26) < 0.08) {
                this.action = {offset: args[1], stopped: false};
                trailCues.push(this.action);
            }
            return start.apply(this, args);
        };
        AudioBufferSourceNode.prototype.stop = function(...args) {
            if (this.action) this.action.stopped = true;
            return stop.apply(this, args);
        };
    }""")
    page.goto(url + "#road/pines")
    stop(page, "pines")
    page.tap("#seat")
    page.tap("#tent")
    page.wait_for_selector("body.camping")
    page.tap("#night")
    stop(page, "pines")
    assert not any(r.endswith(".mp3") for r in requests)
    page.tap("#sound")
    expect(page.locator("#sound")).to_have_attribute("aria-pressed", "true")
    page.tap("#road .return")
    page.wait_for_function("() => trailCues.length === 1")
    page.tap("#seat")
    page.wait_for_function("() => trailCues.length === 2")
    page.tap("#tent")
    page.wait_for_function("() => trailCues.length === 3")
    page.tap("#sound")
    cues = page.evaluate("trailCues")
    assert [cue["offset"] for cue in cues] == [3.16, 0, 1.29], cues
    assert all(cue["stopped"] for cue in cues), cues
    assert sum(r.endswith("/trail.mp3") for r in requests) == 1
    page.keyboard.press("Escape")
    expect(page.locator("#seat")).to_be_visible()
    assert not errors, errors
    page.close()


def sizes(browser, url):
    page = browser.new_page(viewport={"width": 1366, "height": 868}, reduced_motion="reduce")
    errors, _ = listen(page)
    page.goto(url + "#road/rock")
    stop(page, "rock")
    canvas = page.locator("#garage")
    pin = page.locator("#seat")
    at = pin.get_attribute("style")
    canvas.press("ArrowRight")
    expect(pin).not_to_have_attribute("style", at)
    canvas.press("Home")
    expect(pin).to_have_attribute("style", at)
    pin.press("Enter")
    expect(page.locator("#road .return")).to_contain_text("Step off")
    page.keyboard.press("Escape")
    expect(pin).to_be_visible()
    sizes = [
        (320, 568),
        (375, 667),
        (390, 844),
        (428, 926),
        (568, 320),
        (844, 390),
        (768, 1024),
        (1024, 768),
        (1366, 868),
    ]
    for name in ["rock", "pines", "pass"]:
        stop(page, name)
        for w, h in sizes:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_function("()=>document.querySelector('#garage').clientWidth===innerWidth")
            stop(page, name)
            report = page.evaluate("""()=>{
              const els=['.brand','#sound','#menu','#seat','#road h2','#road .return','#night','#next-print'];
              const bad=[];
              const rects=els.map(s=>document.querySelector(s).getBoundingClientRect());
              for(const [i,r] of rects.entries()){
                if(!r.width||!r.height||r.x<-.1||r.y<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1)bad.push(els[i]);
                for(let k=0;k<i;k++){
                  const t=rects[k];
                  if(Math.min(t.right,r.right)-Math.max(t.x,r.x)>1&&Math.min(t.bottom,r.bottom)-Math.max(t.y,r.y)>1)bad.push([els[i],els[k]]);
                }
              }
              return bad;
            }""")
            assert not report, (name, w, h, report)
        page.screenshot(path=RESULTS / ("road-desktop-" + name + ".png"))
        page.click("#next-print")
    stop(page, "rock")
    page.go_back()
    stop(page, "pass")
    page.go_forward()
    stop(page, "rock")
    page.click("#seat")
    page.wait_for_selector("body.seated")
    canvas.evaluate(
        """el=>{window.glHandle=el.getContext('webgl2').getExtension('WEBGL_lose_context');glHandle.loseContext()}"""
    )
    page.wait_for_selector("body.static")
    expect(page.locator("#night")).to_be_hidden()
    expect(page.locator("#road .return")).to_contain_text("Garage")
    page.evaluate("glHandle.restoreContext()")
    stop(page, "rock")
    expect(page.locator("#road .return")).to_contain_text("Step off")
    expect(page.locator("#lookout")).to_be_enabled()
    page.click("#road .return")
    expect(pin).to_be_visible()
    assert canvas.evaluate('el=>el.getContext("webgl2").getError()===0')
    page.goto(url + "#driveway")
    page.wait_for_selector("#yard-pins a:visible")
    expect(pin).to_be_hidden()
    page.goto(url + "#road")
    stop(page, "pass")
    expect(page.locator("#yard-pins a:visible")).to_have_count(0)
    # Look over the luggage and use the physical trail sign.
    page.click("#seat")
    stop(page, "pass")
    page.mouse.move(1240, 400)
    page.mouse.down()
    page.mouse.move(101, 400, steps=8)
    page.mouse.up()
    stop(page, "pass")
    page.mouse.move(870, 260)
    expect(canvas).to_have_css("cursor", "pointer")
    page.mouse.click(870, 260)
    stop(page, "rock")
    assert not errors, errors
    page.close()


def flat(browser, url):
    page = browser.new_page(**PHONE)
    errors, _ = listen(page)
    page.add_init_script("""{
       const get=HTMLCanvasElement.prototype.getContext;
       HTMLCanvasElement.prototype.getContext=function(kind,...args){
          return kind==='webgl2'?null:get.call(this,kind,...args)
       };
    }""")
    page.goto(url + "#road")
    page.wait_for_selector("body.static")
    for key in ["pass", "rock", "pines"]:
        expect(page.locator("#road")).to_have_attribute("data-view", key)
        expect(page.locator("#night")).to_be_hidden()
        expect(page.locator("#seat")).to_be_hidden()
        assert key + "-tall.webp" in page.locator(".stage").evaluate(
            "el=>getComputedStyle(el).backgroundImage"
        )
        page.tap("#next-print")
    page.tap("#road .return")
    expect(page.locator("#home .flat")).to_be_visible()
    assert not errors, errors
    page.close()


def main():
    RESULTS.mkdir(exist_ok=True)
    with TemporaryDirectory() as directory:
        build(Path(directory) / "site")
        with PreviewServer(("127.0.0.1", 0), partial(Static, directory=directory)) as server:
            url = f"http://127.0.0.1:{server.server_port}/site/"
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                with sync_playwright() as pw:
                    webkit = "--webkit" in sys.argv
                    browser = (
                        pw.webkit.launch()
                        if webkit
                        else pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
                    )
                    ride(browser, url)
                    print("PASS: tank map, seat, sound and day/night presentation", flush=True)
                    lookout(browser, url)
                    print("PASS: walking to all three overlooks, keyboard and night mode", flush=True)
                    if not webkit:
                        quiet_camp(browser, url)
                        print("PASS: quiet campsite, sound cue cancellation and tent exit", flush=True)
                        gallery(browser, url)
                        print("PASS: touch on all three prints, pinch, orbit and return", flush=True)
                        sizes(browser, url)
                        print("PASS: keyboard, 27 layouts, history, WebGL restore and driveway", flush=True)
                    flat(browser, url)
                    print("PASS: static photo navigation", flush=True)
                    browser.close()
            finally:
                server.shutdown()


if __name__ == "__main__":
    main()

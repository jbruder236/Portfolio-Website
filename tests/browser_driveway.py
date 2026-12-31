"""Touch, keyboard, GL recovery and fallback tests on the public driveway export."""

import sys
from base64 import b64encode
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import time

from browser_portfolio import RESULTS, PreviewServer, Static, build
from playwright.sync_api import expect, sync_playwright


def listen(page):
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text)
            if m.type == "error" and ("THREE." in m.text or "Shader Error" in m.text) else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: requests.append(r.url))
    page.set_default_timeout(30000)
    return errors, requests


def stop(page, key):
    expect(page.locator("#driveway")).to_have_attribute("data-stop", key, timeout=16000)
    expect(page.locator("body.outdoors:not(.yard-error)")).to_be_visible(timeout=30000)
    page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")


def touch_input(page):
    client = page.context.new_cdp_session(page)

    def finger(event, *points, when=None):
        params = {
            "type": "touch" + event,
            "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(points)],
        }
        if when is not None:
            params["timestamp"] = when
        client.send("Input.dispatchTouchEvent", params)

    def double_tap(x, y):
        # Use event time, as a phone does. On a software renderer one
        # synchronous protocol round trip can exceed the double-tap window.
        start = time()
        for delta in (0, 0.194):
            finger("Start", (x, y), when=start + delta)
            finger("End", when=start + delta + 0.067)

    return finger, double_tap


def phone(browser, url):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, reduced_motion="reduce"
    )
    errors, requests = listen(page)
    finger, double_tap = touch_input(page)

    def pin(key):
        return page.locator(f'#yard-pins a[href="#driveway/{key}"]')

    page.goto(url)
    page.wait_for_selector("body.ready")
    assert not any(r.endswith(("yard.js", "idle.mp3", "looking-in.webp")) for r in requests)
    finger("Start", (44, 365))
    finger("Move", (160, 365))
    finger("Move", (275, 365))
    finger("End")
    door = page.locator('[data-project="driveway"]')
    expect(door).to_be_visible()
    inside = door.get_attribute("style")
    door.tap()
    stop(page, "driveway")
    expect(pin("rv")).to_be_visible()
    expect(pin("volvo")).to_be_visible()
    expect(page.locator("#yard-pins a[href='#home']")).to_be_hidden()
    page.screenshot(path=RESULTS / "driveway-mobile.png")

    # Start a drag on a real pin. The release must not open the vehicle.
    b = pin("volvo").bounding_box()
    original = pin("volvo").get_attribute("style")
    x, y = b["x"] + 25, b["y"] + 25
    finger("Start", (x, y))
    finger("Move", (x + 30, y))
    finger("Move", (x + 60, y))
    finger("End")
    stop(page, "driveway")
    pose = pin("volvo").get_attribute("style")
    assert pose != original
    pin("volvo").tap()
    stop(page, "volvo")
    assert not any(r.endswith("idle.mp3") for r in requests)
    expect(page.locator("#yard-pins a:visible")).to_have_count(3)
    with page.expect_response("**/idle.mp3"):
        page.tap("#ignition")
    expect(page.locator("#ignition")).to_have_attribute("aria-pressed", "true")
    page.screenshot(path=RESULTS / "driveway-volvo.png")
    pin("volvo/spark").tap()
    stop(page, "spark")
    page.tap("#next-stop")
    stop(page, "intake")
    page.tap("#next-stop")
    stop(page, "cooling")
    page.tap("#driveway .return")
    stop(page, "volvo")
    expect(page.locator("#ignition")).to_have_attribute("aria-pressed", "true")
    page.tap("#driveway .return")
    stop(page, "driveway")
    expect(page.locator("#ignition")).to_have_attribute("aria-pressed", "false")
    expect(pin("volvo")).to_have_attribute("style", pose)

    # The next tap after a two-finger pinch must still navigate.
    finger("Start", (91, 299), (261, 299))
    finger("Move", (67, 299), (285, 299))
    finger("End")
    stop(page, "driveway")
    double_tap(108, 115)
    expect(pin("volvo")).to_have_attribute("style", original)
    pin("rv").tap()
    stop(page, "rv")
    pin("rv/frame").tap()
    stop(page, "frame")
    wood = page.locator("#garage").screenshot()
    page.tap('#repair [data-layer="before"]')
    expect(page.locator("#driveway p")).to_contain_text("Water got behind")
    before = page.locator("#garage").screenshot()
    assert image_change(page, wood, before) > 0.5
    page.tap("#cladding")
    expect(page.locator("#cladding")).to_have_attribute("aria-pressed", "true")
    assert image_change(page, page.locator("#garage").screenshot(), wood) > 0.5
    page.tap('#repair [data-layer="frame"]')
    expect(page.locator('#repair [aria-pressed="true"]')).to_have_count(1)
    assert image_change(page, page.locator("#garage").screenshot(), wood) < 0.5
    page.tap("#next-stop")
    stop(page, "house")
    pin("rv/aisle").tap()
    stop(page, "aisle")
    # Interior windows should reveal the actual street through every layer
    # of the wall, including the tile over the sink.
    view = page.evaluate("""async () => {
      const {coachmen} = await import("./portfolio/outside/coach.js");
      const {Raycaster, Vector3} = await import("./web/vendor/three.module.min.js");
      const model = coachmen(), parts = [];
      model.select("aisle");
      model.root.updateMatrixWorld();
      model.root.traverseVisible(o => { if(o.isMesh) parts.push(o); });
      const rays = [
        [[0,2.15,-0.39],[1,0,0]],
        [[0,2.1,-0.27],[-1,0,0]],
        [[0,2.22,0.83],[-1,0,0]],
        [[0.1,2.1,-2.89],[0,0,-1]],
      ];
      return rays.map(([a,b])=>{
        const hits = new Raycaster(new Vector3(...a),new Vector3(...b)).intersectObjects(parts,false);
        return hits.map(hit=>hit.object.material.transparent?"glass":"wall");
      });
    }""")
    assert view == [["glass"]] * 4, view
    page.tap("#cabin-light")
    expect(page.locator("#cabin-light")).to_have_attribute("aria-pressed", "false")
    pin("rv/galley").tap()
    stop(page, "galley")
    page.tap("#cabin-light")
    expect(page.locator("#cabin-light")).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#repair")).to_have_accessible_name("Galley restoration stage")
    expect(page.locator('#repair [aria-pressed="true"]')).to_have_text("Finish")
    # Comparing stages must not reset the camera or leave two cases visible.
    finger("Start", (174, 332))
    finger("Move", (198, 337))
    finger("End")
    page.wait_for_timeout(200)
    kitchen = page.locator("#garage").screenshot()
    last = kitchen
    for layer in ("stripped", "primer", "galley"):
        button = page.locator(f'#repair [data-layer="{layer}"]')
        button.tap()
        expect(button).to_have_attribute("aria-pressed", "true")
        expect(page.locator('#repair [aria-pressed="true"]')).to_have_count(1)
        view = page.locator("#garage").screenshot()
        assert image_change(page, last, view) > 1, layer
        last = view
    assert image_change(page, last, kitchen) < 0.5
    page.tap('#repair [data-layer="primer"]')
    page.tap("#next-stop")
    stop(page, "power")
    expect(page.locator("#yard-pins a:visible")).to_have_count(4)
    page.screenshot(path=RESULTS / "driveway-wiring.png")
    for key in ("battery", "inverter", "breakers", "monitor"):
        pin("rv/" + key).tap()
        stop(page, key)
        if key == "monitor":
            # Both sides of the panel drive the same samples. A finger
            # can also hit just to the left of the tiny switch stem.
            page.touchscreen.tap(163, 264)
            expect(page.locator("#driveway p")).to_contain_text("grey water")
            page.touchscreen.tap(154, 320)
            expect(page.locator("#driveway p")).to_contain_text("charging")
            # The printed switches between the LEDs and the right bezel work too.
            page.touchscreen.tap(315, 318)
            expect(page.locator("#driveway p")).to_contain_text("fresh water")
            page.touchscreen.tap(315, 352)
            expect(page.locator("#driveway p")).to_contain_text("propane")
            for index in range(1, 6):
                page.tap("#panel-test")
                expect(page.locator("#driveway p")).to_contain_text(f"Sample {index} of 5")
        page.tap("#driveway .return")
        stop(page, "power")
    for key in ("rv", "driveway"):
        page.tap("#driveway .return")
        stop(page, key)

    # The entrance is also an object on the far side of the cars.
    for turn in range(2):
        finger("Start", (336, 265))
        finger("Move", (191, 265))
        finger("Move", (62, 265))
        finger("End")
        if turn == 0:
            # The Coachmen blocks the line of sight to the Volvo.
            expect(pin("volvo")).to_be_hidden()
            expect(pin("rv")).to_be_visible()
    expect(pin("volvo")).to_be_visible()
    page.screenshot(path=RESULTS / "driveway-return.png")
    page.tap("#yard-pins a[href='#home']")
    expect(door).to_be_visible(timeout=20000)
    expect(door).to_have_attribute("style", inside)

    # The pair of drivers and the label printer share a shortcut to the
    # wiring under the dinette. No extra marker floats above the worktop.
    page.locator("#garage").press("Home")
    finger("Start", (92, 402))
    finger("Move", (141, 395))
    finger("Move", (191, 387))
    finger("End")
    page.screenshot(path=RESULTS / "driveway-tools.png")
    page.touchscreen.tap(186, 395)
    stop(page, "power")
    page.go_back()
    expect(page.locator("#home")).to_be_visible()

    # Turn to the car on the sill. A drag that starts on the miniature
    # must keep exploring. A deliberate tap goes straight to the engine.
    page.locator("#garage").press("Home")
    finger("Start", (301, 397))
    finger("Move", (204, 397))
    finger("Move", (105, 397))
    finger("End")
    finger("Start", (195, 484))
    finger("Move", (247, 484))
    finger("Move", (195, 484))
    finger("End")
    assert not page.locator("body.outdoors").count()
    page.screenshot(path=RESULTS / "driveway-miniature.png")
    page.touchscreen.tap(195, 484)
    stop(page, "volvo")
    assert all(r.startswith(url) for r in requests), requests
    assert not errors, errors
    page.close()


def desktop(browser, url):
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    errors, requests = listen(page)
    page.goto(url + "#driveway/rv/power")
    stop(page, "power")
    assert not any(r.endswith(".mp3") for r in requests)
    canvas = page.locator("#garage")
    pin = page.locator('#yard-pins a[href="#driveway/rv/inverter"]')
    original = pin.get_attribute("style")
    canvas.press("ArrowRight")
    expect(pin).not_to_have_attribute("style", original)
    canvas.press("Home")
    expect(pin).to_have_attribute("style", original)
    pin.press("Enter")
    stop(page, "inverter")
    page.keyboard.press("Escape")
    stop(page, "power")
    page.go_back()
    stop(page, "inverter")
    page.go_forward()
    stop(page, "power")
    # A context loss must leave only links that can still do something.
    canvas.evaluate("""el => {
      window.handle=el.getContext('webgl2').getExtension('WEBGL_lose_context');
      handle.loseContext()
    }""")
    page.wait_for_selector("body.static")
    expect(page.locator("#cabin-light")).to_be_hidden()
    expect(page.locator("#next-stop")).to_be_visible()
    page.evaluate("handle.restoreContext()")
    stop(page, "power")
    expect(pin).to_be_visible()
    assert canvas.evaluate('el=>el.getContext("webgl2").getError()===0')
    page.click(".brand")
    page.wait_for_selector("body.ready:not(.outdoors)")
    expect(page.locator('[data-project="lights"]')).to_be_visible(timeout=20000)
    page.click("#menu")
    page.click('nav a[href="#driveway"]')
    stop(page, "driveway")
    page.click('#yard-pins a[href="#driveway/volvo"]')
    stop(page, "volvo")
    page.wait_for_selector("#yard-pins a:visible")
    page.click("#driveway .return")
    stop(page, "driveway")
    page.wait_for_selector("#yard-pins a:visible")
    page.screenshot(path=RESULTS / "driveway-desktop.png")
    assert not errors, errors
    page.close()


def nissan(browser, url):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, has_touch=True, reduced_motion="reduce"
    )
    errors, requests = listen(page)
    page.goto(url + "#driveway")
    stop(page, "driveway")
    # A short turn toward the left reveals the third car behind the Volvo.
    for _ in range(5):
        page.locator("#garage").press("ArrowLeft")
    marker = page.locator('#yard-pins a[href="#driveway/300zx"]')
    expect(marker).to_be_visible()
    marker.tap()
    stop(page, "300zx")
    page.evaluate("localStorage.setItem('garage-seven.v1.vehicle', JSON.stringify('ranger'))")
    lights = page.locator("#popups")
    expect(lights).to_have_attribute("aria-pressed", "false")
    page.touchscreen.tap(261, 346)
    expect(lights).to_have_attribute("aria-pressed", "true")
    page.touchscreen.tap(330, 328)
    expect(lights).to_have_attribute("aria-pressed", "false")
    lights.tap()
    expect(lights).to_have_attribute("aria-pressed", "true")
    page.wait_for_timeout(350)
    page.screenshot(path=RESULTS / "driveway-300zx.png")
    assert any(r.endswith("actuator.mp3") for r in requests)
    page.tap("#next-stop")
    expect(page.locator("#game[open] .model")).to_have_text("300ZX", timeout=25000)
    assert page.url.endswith("#arcade/drive/300zx")
    expect(page.locator(".leave")).to_have_attribute("aria-label", "Back to driveway")
    page.tap(".leave")
    stop(page, "300zx")
    expect(lights).to_have_attribute("aria-pressed", "true")
    page.go_forward()
    expect(page.locator("#game[open] .model")).to_have_text("300ZX")
    page.go_back()
    stop(page, "300zx")
    page.click("#driveway .return")
    stop(page, "driveway")
    expect(marker).to_be_visible()
    page.goto(url + "#arcade/drive")
    expect(page.locator("#game[open] .model")).to_have_text("Ranger XLT")
    page.keyboard.press("Escape")
    expect(page.locator("#game")).to_be_hidden()
    assert page.url.endswith("#arcade")
    assert not errors, errors
    page.close()


def flat(browser, url):
    page = browser.new_page(viewport={"width": 320, "height": 568})
    errors, _ = listen(page)
    page.add_init_script("""{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind==='webgl2'?null:get.call(this,kind,...args);
      };
    }""")
    page.goto(url + "#driveway")
    page.wait_for_selector("body.static")
    expect(page.locator("#find-z")).to_be_in_viewport()
    page.click("#find-z")
    expect(page.locator("#driveway h2")).to_contain_text("Nissan 300ZX")
    expect(page.locator("#popups")).to_be_hidden()
    expect(page.locator("#next-stop")).to_be_hidden()
    page.click("#driveway .return")
    page.click("#next-vehicle")
    expect(page.locator("#driveway h2")).to_contain_text("Freedom")
    page.click("#next-stop")
    expect(page.locator("#cladding")).to_be_visible()
    expect(page.locator("#driveway h2")).to_contain_text("Above the cab")
    for layer in ("before", "skin", "frame"):
        button = page.locator(f'#repair [data-layer="{layer}"]')
        button.click()
        expect(button).to_have_attribute("aria-pressed", "true")
        backdrop = page.locator(".stage").evaluate("el => getComputedStyle(el).backgroundImage")
        assert "/views/" + layer + "-tall.webp" in backdrop
    page.set_viewport_size({"width": 1100, "height": 680})
    backdrop = page.locator(".stage").evaluate("el => getComputedStyle(el).backgroundImage")
    assert "/views/frame.webp" in backdrop
    for key in ("house", "aisle", "galley"):
        page.click("#next-stop")
        expect(page.locator("#driveway")).to_have_attribute("data-stop", key)
    for layer in ("stripped", "primer", "galley"):
        page.click(f'#repair [data-layer="{layer}"]')
        backdrop = page.locator(".stage").evaluate("el => getComputedStyle(el).backgroundImage")
        assert "/views/" + layer + ".webp" in backdrop
    expect(page.locator("#cabin-light")).to_be_hidden()
    page.goto(url + "#driveway/rv/frame")
    expect(page.locator('#repair [aria-pressed="true"]')).to_have_text("Frame")
    expect(page.locator("#repair")).to_have_accessible_name("Cab-over repair stage")
    page.click(".brand")
    expect(page.locator("#home .flat")).to_be_visible()
    assert not errors, errors
    page.close()


def image_change(page, a, b):
    # Use the browser's PNG decoder so no separate imaging library is needed.
    # GPU dithering can change individual channels by a single code value.
    if a == b:
        return 0
    return page.evaluate(
        """async encoded=>{
      const data=await Promise.all(encoded.map(async str=>{
        const image=new Image();
        image.src="data:image/png;base64,"+str;
        await image.decode();
        const canvas=document.createElement("canvas");
        canvas.width=image.width; canvas.height=image.height;
        const ctx=canvas.getContext("2d");
        ctx.drawImage(image,0,0);
        return ctx.getImageData(0,0,image.width,image.height).data;
      }));
      let diff=0;
      for(let i=0;i<data[0].length;i++) diff+=Math.abs(data[0][i]-data[1][i]);
      return diff/(data[0].length*.75);
    }""",
        [b64encode(image).decode("ascii") for image in (a, b)],
    )


def presentation(browser, url):
    """A DOM check alone won't catch a compositor still showing the preceding frame."""
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, reduced_motion="reduce", has_touch=True, is_mobile=True
    )
    errors, _ = listen(page)
    page.goto(url + "#driveway")
    stop(page, "driveway")
    page.evaluate("document.fonts.ready")
    last = None
    for path in (
        "300zx",
        "volvo",
        "volvo/spark",
        "rv",
        "rv/house",
        "rv/aisle",
        "rv/galley",
        "rv/power",
        "rv/monitor",
    ):
        page.goto(url + "#driveway/" + path)
        stop(page, path.split("/")[-1])
        clip = {"x": 15, "y": 146, "width": 360, "height": 340}
        page.wait_for_timeout(300)
        first = page.screenshot(clip=clip)
        page.locator("#garage").press("Home")
        page.wait_for_timeout(300)
        if last:
            assert image_change(page, first, last) > 10, path
        confirmed = page.screenshot(clip=clip)
        difference = image_change(page, first, confirmed)
        if difference > 0.4:
            name = browser.browser_type.name + "-" + path.replace("/", "-")
            (RESULTS / (name + "-first.png")).write_bytes(first)
            (RESULTS / (name + "-confirmed.png")).write_bytes(confirmed)
            raise AssertionError(f"stale scene at {path}, mean channel difference {difference}")
        last = first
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
                with sync_playwright() as playwright:
                    if "--webkit" in sys.argv:
                        browser = playwright.webkit.launch()
                        presentation(browser, url)
                        browser.close()
                        print("PASS: WebKit frame presentation at nine stops")
                        return
                    browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
                    phone(browser, url)
                    desktop(browser, url)
                    nissan(browser, url)
                    flat(browser, url)
                    presentation(browser, url)
                    browser.close()
            finally:
                server.shutdown()
    print("PASS: two-way garage, touch, ignition, camper, wiring, history, WebGL restoration and fallback")


if __name__ == "__main__":
    main()

"""Exercise the real cabinet, both race modes, linked cameras and mobile inputs."""

import base64
import re
from argparse import ArgumentParser
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from browser_portfolio import RESULTS, PreviewServer, Static, build
from playwright.sync_api import expect, sync_playwright


def capture(browser, url, mobile):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}
        if mobile
        else {"width": 1440, "height": 900},
        has_touch=mobile,
        reduced_motion="reduce",
    )
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on(
        "request", lambda r: errors.append(r.url) if not r.url.startswith(url) else None
    )
    page.on(
        "console",
        lambda m: (
            errors.append(m.text)
            if m.type == "error"
            or m.text.startswith(
                (
                    "Cabinet ambient lighting",
                    "Could not start",
                    "Unable to load",
                    "Static bench",
                )
            )
            else None
        ),
    )
    page.goto(url if not mobile else url + "#arcade")
    expect(page.locator("body.ready")).to_be_visible(timeout=25000)
    return page, errors


def state(page, name):
    expect(page.locator("#game")).to_have_attribute("data-state", name, timeout=25000)


def click(page, action):
    page.locator(f'[data-action="{action}"]:visible').first.click()


def shot(page, name):
    page.screenshot(path=RESULTS / f"arcade-{name}.png")


def car_clearance(page):
    # Use real canvas textures and the same geometry that goes to the GPU.
    # The reflection makes even a small extension below the floor visible.
    reports = page.evaluate("""async () => {
        const { Box3 } = await import("./web/vendor/three.module.min.js");
        const { car } = await import("./portfolio/arcade/cars.js");
        const { fleet } = await import("./portfolio/arcade/simulation.js");
        const { tyres } = await import("./portfolio/arcade/tyres.js");
        const lowest = obj => new Box3().setFromObject(obj, true).min.y;
        return fleet.filter(spec => spec.kind !== "bike").map(spec => {
          const {body, wheels} = car(spec);
          const contact = tyres(spec);
          const errors = wheels.map(({hub,rotor,front}, i) => {
            const patch = contact[i];
            hub.rotation.y = front ? 0.48 : 0;
            rotor.rotation.x = 0.325;
            return Math.max(Math.abs(hub.position.x + patch.across),
              Math.abs(hub.position.z - patch.forward), Math.abs(lowest(hub)));
          });
          return {name: spec.name, floor: lowest(body), errors};
        });
    }""")
    assert len(reports) == 3
    for item in reports:
        assert item["floor"] > 0.05, item
        assert len(item["errors"]) == 4 and max(item["errors"]) < 0.001, item


def desktop(browser, url):
    page, errors = capture(browser, url, False)
    garage = page.locator("#garage")
    # Turn the room to face the driveway. Aim just above the HTML marker.
    page.mouse.move(740, 450)
    page.mouse.down()
    page.mouse.move(980, 450, steps=6)
    page.mouse.up()
    page.wait_for_timeout(1100)
    shot(page, "aisle")
    pin = page.locator('[data-project="arcade"]').bounding_box()
    page.mouse.click(pin["x"] + 25, pin["y"] - 50)
    expect(page.locator("#arcade")).to_be_visible()
    page.wait_for_timeout(1500)
    shot(page, "cabinet")
    # Check camera drag, mouse zoom, expansion and keyboard orbit.
    before = page.screenshot()
    page.mouse.move(1133, 452)
    page.mouse.down()
    page.mouse.move(513, 492, steps=5)
    page.mouse.up()
    page.mouse.wheel(0, -91)
    page.wait_for_timeout(560)
    assert before != page.screenshot()
    page.locator("#inspect-full").click()
    expect(page.locator("main")).to_be_hidden()
    garage.press("ArrowRight")
    garage.press("Home")
    page.keyboard.press("Escape")
    expect(page.locator("#arcade")).to_be_visible()
    for part in ("pedals", "rear", "shell"):
        button = page.locator(f'[data-part="{part}"]')
        button.click()
        expect(button).to_have_attribute("aria-pressed", "true")
        page.wait_for_timeout(600)
        shot(page, part)
    # Aim at the subassemblies on the actual service shelf.
    for x, y, tooltip, story in (
        (855, 553, "PC & cooling", "compact PC"),
        (1073, 575, "Controller board", "small board"),
    ):
        page.locator('[data-part="rear"]').click()
        page.wait_for_timeout(460)
        page.mouse.move(x, y)
        expect(page.locator("#piece")).to_have_text(tooltip)
        page.mouse.click(x, y)
        expect(page.locator("#part-story")).to_contain_text(story)
    page.locator('[data-part="shell"]').click()
    page.wait_for_timeout(500)
    # No HTML overlay is used for these clicks.
    page.mouse.move(927, 457)
    expect(page.locator("#piece")).to_have_text("Steering & shifter")
    page.mouse.click(927, 457)
    expect(page.locator('[data-part="controls"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    page.mouse.move(1280, 710)
    page.wait_for_timeout(750)
    shot(page, "controls")
    page.mouse.move(1200, 465)
    expect(page.locator("#piece")).to_have_text("Gear selector")
    page.mouse.click(1200, 465)
    expect(page.locator("#part-story")).to_contain_text("lever")
    page.wait_for_timeout(450)
    shot(page, "shifter")
    page.locator('[data-part="controls"]').click()
    page.wait_for_timeout(700)
    before = page.screenshot()
    page.keyboard.down("ArrowLeft")
    page.keyboard.down("e")
    page.wait_for_timeout(450)
    shot(page, "steering")
    assert before != page.screenshot()
    page.keyboard.up("ArrowLeft")
    page.keyboard.up("e")
    page.mouse.click(939, 430)
    state(page, "select")
    expect(page.locator(".fleet button")).to_have_count(7)
    page.wait_for_timeout(700)
    shot(page, "garage")
    page.keyboard.press("i")
    state(page, "inspect")
    expect(page.locator(".driver")).to_be_hidden()
    page.wait_for_timeout(250)
    shot(page, "inspect")
    page.mouse.move(630, 448)
    page.mouse.wheel(0, -180)
    expect(page.locator('[data-action="fit"]')).not_to_have_text("1×")
    page.keyboard.press("Home")
    expect(page.locator('[data-action="fit"]')).to_have_text("1×")
    page.keyboard.down("Space")
    expect(page.locator(".blip")).to_contain_text("rpm")
    page.keyboard.up("Space")
    page.keyboard.press("]")
    expect(page.locator(".studio-title strong")).to_have_text("240")
    expect(page.locator(".blip")).to_have_text("Hold to rev")
    page.keyboard.press("[")
    page.keyboard.press("Escape")
    state(page, "select")
    expect(page.locator(".model")).to_have_text("300ZX")
    for name in (
        "240",
        "Ranger XLT",
        "ST4",
        "GS1150ES",
        "250 XCF-W",
        "KLR650",
        "300ZX",
    ):
        page.keyboard.press("ArrowRight")
        expect(page.locator(".model")).to_have_text(name)
    page.keyboard.press("Shift+Digit7")
    expect(page.locator(".model")).to_have_text("KLR650")
    page.keyboard.press("1")
    click(page, "help")
    state(page, "help")
    page.keyboard.press("Escape")
    state(page, "select")
    page.keyboard.press("m")
    expect(page.locator('[data-action="sound"]')).to_have_attribute(
        "aria-pressed", "false"
    )
    expect(page.locator(".driver .shift-pref")).to_have_attribute("aria-pressed", "false")
    page.keyboard.press("t")
    expect(page.locator(".driver .shift-pref")).to_have_attribute("aria-pressed", "true")
    page.keyboard.press("t")
    expect(page.locator(".driver .shift-pref")).to_have_attribute(
        "aria-pressed", "false"
    )
    click(page, "start")
    state(page, "drive")
    # Keyboard users can reach the real HUD controls while driving.
    expect(page.locator("#game")).to_be_focused()
    expect(page.locator(".clock output")).to_have_attribute("aria-live", "off")
    expect(page.locator(".sectors")).to_have_role("group")
    page.locator('[data-action="sound"]').focus()
    page.keyboard.press("Enter")
    expect(page.locator('[data-action="sound"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    page.keyboard.press("Enter")
    expect(page.locator('[data-action="sound"]')).to_have_attribute(
        "aria-pressed", "false"
    )
    page.keyboard.down("ArrowUp")
    page.wait_for_function('Number(document.querySelector(".speed").textContent) > 20')
    page.keyboard.press("e")
    expect(page.locator(".gear")).to_have_text("2")
    page.keyboard.up("ArrowUp")
    page.keyboard.down("ArrowRight")
    page.keyboard.press("v")
    expect(page.locator('[data-action="cabinet"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    page.wait_for_timeout(600)
    shot(page, "live-cabinet")
    page.keyboard.up("ArrowRight")
    page.keyboard.press("c")
    expect(page.locator('[data-action="cabinet"]')).to_have_attribute(
        "aria-pressed", "false"
    )
    page.keyboard.press("c")
    expect(page.locator("#game")).to_have_class(re.compile(r"\bdriver-view\b"))
    shot(page, "driver")
    page.keyboard.press("c")
    page.keyboard.press("c")
    page.keyboard.press("c")
    expect(page.locator("#game")).not_to_have_class(re.compile(r"\bdriver-view\b"))
    page.keyboard.press("m")
    page.keyboard.press("t")
    page.keyboard.down("w")
    page.wait_for_timeout(850)
    shot(page, "race")
    expect(page.locator('[data-action="sound"]')).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.locator('[data-action="cabinet"]')).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.locator('[data-action="pause"]')).to_be_focused()
    page.keyboard.press("Enter")
    state(page, "pause")
    page.keyboard.up("w")
    before = page.locator(".clock output").text_content()
    page.wait_for_timeout(300)
    assert page.locator(".clock output").text_content() == before
    # Reduced motion opens on a still frame. Seek, play and change lenses.
    page.keyboard.press("v")
    state(page, "replay")
    expect(page.locator(".transport")).to_have_attribute("data-playing","false")
    expect(page.locator(".camera-view")).to_contain_text("Chase")
    page.keyboard.press("c")
    expect(page.locator(".camera-view")).to_contain_text("Driver")
    page.keyboard.press("c")
    expect(page.locator(".camera-view")).to_contain_text("Trackside")
    page.keyboard.press("Space")
    page.wait_for_function('document.querySelector(".trace input").valueAsNumber > 0.24')
    page.keyboard.press("p")
    expect(page.locator(".transport")).to_have_attribute("data-playing", "false")
    page.keyboard.press("ArrowLeft")
    expect(page.locator(".trace input")).to_have_value("0")
    shot(page, "trackside")
    page.keyboard.press("Escape")
    state(page, "pause")
    assert page.locator(".clock output").text_content() == before
    click(page, "resume")
    state(page, "drive")
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    state(page, "pause")
    page.keyboard.press("r")
    state(page, "drive")
    expect(page.locator(".speed")).to_have_text("0")
    page.keyboard.press("Escape")
    page.keyboard.press("q")
    state(page, "select")
    controller(page)
    click(page, "exit")
    expect(page.locator("#game")).not_to_be_visible()
    expect(page.locator("#arcade")).to_be_visible()
    assert page.evaluate(
        'Array.from(document.querySelectorAll("#garage, .video")).every(el => el.getContext("webgl2").getError() === 0)'
    )
    car_clearance(page)
    assert not errors, errors
    page.close()


def controller(page):
    """Replay the button numbers used by the Arduino's forced menu profile."""
    page.evaluate("""() => {
      window.testPad = {
        connected:true, index:0, mapping:"standard", axes:[0,0],
        buttons:Array.from({length:16},()=>({value:0,pressed:false}))
      };
      Object.defineProperty(navigator,"getGamepads",{value:()=>[testPad]});
      dispatchEvent(new Event("gamepadconnected"));
    }""")

    def tap_button(number):
        page.evaluate(
            """n=>new Promise(resolve=>{
          const b=testPad.buttons[n]; b.pressed=true;b.value=1;
          requestAnimationFrame(()=>requestAnimationFrame(()=>{
            b.pressed=false;b.value=0;requestAnimationFrame(()=>resolve());
          }));
        })""",
            number,
        )

    expect(page.locator(".show-controls span")).to_contain_text("A to start")
    tap_button(13)
    expect(page.locator(".model")).to_have_text("240")
    tap_button(1)
    expect(page.locator('[data-mode="trial"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    tap_button(0)
    state(page, "drive")
    page.evaluate("testPad.buttons[7].value=.82")
    page.wait_for_function('Number(document.querySelector(".speed").textContent)>12')
    tap_button(13)
    expect(page.locator(".gear")).to_have_text("2")
    page.keyboard.press("f")
    expect(page.locator(".legend")).to_contain_text("LT Gas")
    tap_button(0)
    state(page, "pause")
    expect(page.locator(".pad-info")).to_be_visible()
    shot(page, "controller")
    click(page, "pedals")
    tap_button(0)
    state(page, "drive")
    page.evaluate(
        "testPad.connected=false;dispatchEvent(new Event('gamepaddisconnected'))"
    )
    state(page, "pause")
    expect(page.locator(".pad-info")).to_be_hidden()
    click(page, "select")
    state(page, "select")


def mobile(browser, url):
    page, errors = capture(browser, url, True)
    # On the 390px capture the real metal pads both fit under a thumb.
    # The close-ups are frozen in reduced motion, so compare the linkage at
    # rest, held and released. Turning the rim must not launch the game.
    client = page.context.new_cdp_session(page)
    def handle(event, *points):
        client.send("Input.dispatchTouchEvent", {
            "type": event,
            "touchPoints": [{"x": x, "y": y, "id": i + 1} for i, (x,y) in enumerate(points)]
        })
    def detail(clip):
        page.wait_for_timeout(425)
        frame = page.screenshot(clip=dict(zip(("x","y","width","height"),clip)))
        return base64.b64encode(frame).decode("ascii")

    def delta(a, b):
        # Ignore subpixel dithering after an extra compositing pass. Measure
        # actual changes in the cropped assembly instead of matching PNG bytes.
        return page.evaluate("""async ([a,b]) => {
            async function pixels(frame){
                const image = new Image();
                image.src = "data:image/png;base64," + frame;
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(image,0,0);
                return ctx.getImageData(0,0,canvas.width,canvas.height).data;
            }
            const [x,y] = await Promise.all([pixels(a),pixels(b)]);
            let sum=0;
            for(let i=0;i<x.length;i++)sum+=Math.abs(x[i]-y[i]);
            return sum/x.length;
        }""", [a,b])
    def returned(clip, original, held):
        difference = delta(original,held)
        after = delta(original,detail(clip))
        assert difference > 0.6 and after < difference / 4, (clip, difference, after)

    page.locator('[data-part="pedals"]').tap()
    page.wait_for_timeout(900)
    gas, brake = (317,319), (266,324)
    pads = (235,277,114,85)
    rest = detail(pads)
    handle("touchStart",gas)
    one = detail(pads)
    handle("touchStart",gas,brake)
    both = detail(pads)
    assert delta(rest, one) > 0.25 and delta(both, one) > 0.25
    handle("touchEnd")
    returned(pads, rest, both)
    page.locator('[data-part="controls"]').tap()
    rim = (119,212,107,98)
    page.wait_for_timeout(500)
    rest = detail(rim)
    handle("touchStart",(174,259))
    handle("touchMove",(222,259))
    turned = detail(rim)
    handle("touchEnd")
    returned(rim, rest, turned)
    page.touchscreen.tap(307,197)
    expect(page.locator("#part-story")).to_contain_text("lever")
    knob = (164,121,85,145)
    page.wait_for_timeout(500)
    rest = detail(knob)
    handle("touchStart",(212,184))
    handle("touchMove",(212,236))
    pulled = detail(knob)
    handle("touchCancel")
    returned(knob, rest, pulled)
    page.locator("#play").tap()
    state(page, "select")
    page.locator('.fleet [data-index="3"]').last.tap()
    expect(page.locator(".model")).to_have_text("ST4")
    page.locator('[data-mode="trial"]').tap()
    page.wait_for_timeout(430)
    shot(page, "phone-picker")
    # Pinch directly on the bike. Both fingers must survive the change of
    # view. Releasing the second one must not trigger another tap.
    handle("touchStart", (137, 193), (253, 193))
    state(page, "inspect")
    handle("touchMove", (79, 193), (311, 193))
    handle("touchEnd")
    expect(page.locator('[data-action="fit"]')).to_have_text("2×")
    page.touchscreen.tap(181, 406)
    expect(page.locator('[data-action="fit"]')).to_have_text("1×")
    page.wait_for_timeout(300)
    shot(page, "phone-inspect")
    handle("touchStart", (156, 412))
    handle("touchMove", (212, 476))
    handle("touchCancel")
    page.locator('[data-action="closeInspect"]').tap()
    state(page, "select")
    expect(page.locator(".model")).to_have_text("ST4")
    expect(page.locator(".driver .race-start")).to_contain_text("Start time trial")
    click(page, "start")
    state(page, "drive")
    expect(page.locator(".rank")).to_be_hidden()
    # Before green the controls are live but the clutch is disengaged.
    gas = page.locator('[data-input="gas"]').bounding_box()
    handle("touchStart", (gas["x"] + gas["width"] / 2, gas["y"] + gas["height"] / 2))
    page.wait_for_function('parseFloat(document.querySelector(".rpm").style.strokeDasharray) > 47')
    expect(page.locator(".speed")).to_have_text("0")
    expect(page.locator(".clock output")).to_have_text("0:00.000")
    handle("touchEnd")
    page.wait_for_function('document.querySelector(".count").textContent === "GO"')
    touches = []
    for i, key in enumerate(["gas", "right"]):
        button = page.locator(f'[data-input="{key}"]')
        box = button.bounding_box()
        touches.append(
            {
                "x": box["x"] + box["width"] / 2,
                "y": box["y"] + box["height"] / 2,
                "id": i,
            }
        )
        client.send(
            "Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": touches}
        )
        expect(button).to_have_class("pressed")
    page.wait_for_function('Number(document.querySelector(".speed").textContent) > 12')
    shot(page, "phone-race")
    # Slide both thumbs across centre without lifting. A vertical swipe on
    # the gas pad should also change gear without releasing the steering.
    page.wait_for_timeout(800)  # A held pedal must not time out before the flick.
    def flick(dy):
        touches[0]["y"] += dy
        client.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": touches})
    flick(-102)
    expect(page.locator(".gear")).to_have_text("2")
    flick(102)
    expect(page.locator(".gear")).to_have_text("2")
    page.wait_for_timeout(370)
    flick(-102)
    expect(page.locator(".gear")).to_have_text("3")
    touches[0]["x"] -= box["width"]
    touches[1]["x"] -= box["width"]
    client.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": touches})
    expect(page.locator('[data-input="left"]')).to_have_class("pressed")
    expect(page.locator('[data-input="brake"]')).to_have_class("pressed")
    client.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    expect(page.locator(".touch .pressed")).to_have_count(0)
    click(page, "camera")
    expect(page.locator("#game.driver-view")).to_be_visible()
    assert page.locator(".speedometer").evaluate("""el =>
        parseFloat(getComputedStyle(el.querySelector('small')).fontSize) <
        parseFloat(getComputedStyle(el.querySelector('.speed')).fontSize)
    """)
    shot(page, "phone-driver")
    click(page, "pause")
    state(page, "pause")
    expect(page.locator(".pause-map")).to_be_visible()
    expect(page.locator(".pause-status")).to_contain_text("ST4")
    expect(page.locator(".pause-status")).to_contain_text("Time trial")
    original = page.locator(".speedometer small").text_content()
    click(page, "units")
    updated = "mph" if original == "km/h" else "km/h"
    assert page.locator(".speed-unit").all_text_contents() == [updated] * 3
    assert page.evaluate("JSON.parse(localStorage['garage-seven.v1.mph'])") == (updated == "mph")
    click(page,"review")
    state(page,"replay")
    scrub=page.locator(".trace input")
    area=scrub.bounding_box()
    page.touchscreen.tap(area["x"]+area["width"]*0.78,area["y"]+area["height"]/2)
    page.wait_for_function('document.querySelector(".trace input").valueAsNumber > 0.25')
    click(page,"camera")
    click(page,"camera")
    expect(page.locator(".camera-view")).to_contain_text("Trackside")
    shot(page,"phone-replay")
    click(page,"backToRace")
    state(page,"pause")
    click(page, "select")
    for width, height in [(320, 568), (844, 390), (768, 1024), (1440, 900)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(300)
        assert page.evaluate(
            "game.scrollWidth<=innerWidth && game.scrollHeight<=innerHeight"
        )
        expect(page.locator(".driver .race-start")).to_be_in_viewport()
        shot(page, f"picker-{width}")
    click(page, "exit")
    expect(page.locator("#game")).to_be_hidden()
    assert not errors, errors
    page.close()


def motion(browser, url):
    """Replay phone sensor samples, permission outcomes and real touch swipes."""
    page, errors = capture(browser, url, True)
    client = page.context.new_cdp_session(page)
    # Isolate this scripted stream from Chromium's "no physical device"
    # event. The browser_sensor check below uses the native pipeline.
    page.evaluate("""()=>{
      window.addEventListener("deviceorientation", e=>{
        if (e.isTrusted) e.stopImmediatePropagation();
      }, true);
      Object.defineProperty(screen.orientation, "angle", {get:()=>window.degrees || 0});
      window.sample=(beta,gamma)=>dispatchEvent(new DeviceOrientationEvent("deviceorientation",{beta,gamma}));
      window.consent="denied";
      window.prompts=0;
      DeviceOrientationEvent.requestPermission=async()=>{
        prompts++;
        if(!navigator.userActivation.isActive)throw Error("No user gesture");
        return consent;
      };
    }""")
    page.locator("#play").tap()
    state(page, "select")
    assert page.evaluate("prompts") == 0
    expect(page.locator(".circuit")).to_contain_text("Monterey Ridge")
    for i, title in enumerate(["300ZX", "240", "Ranger XLT"]):
        page.locator(f"[data-index='{i}']").tap()
        expect(page.locator(".model")).to_have_text(title)
    page.locator('[data-index="1"]').tap()
    page.locator('[data-mode="trial"]').tap()
    click(page, "tracks")
    state(page, "tracks")
    expect(page.locator("[data-track]")).to_have_count(3)
    shot(page, "tracks")
    page.locator('[data-track="hills"]').tap()
    expect(page.locator(".circuit")).to_contain_text("Orchard Hills")
    click(page, "tilt")
    state(page, "tilt")
    expect(page.locator(".motion-status")).to_contain_text("Motion access is off")
    expect(page.locator("[data-action=accept]")).to_be_disabled()
    click(page, "buttons")
    state(page, "select")
    page.evaluate("consent='granted'")
    click(page, "tilt")
    page.evaluate("sample(null,null)")
    expect(page.locator("[data-action=accept]")).to_be_disabled()
    expect(page.locator(".motion-status")).to_contain_text(
        "No motion data", timeout=6000
    )
    click(page, "buttons")
    page.locator(".driver .tilt-pref").tap()
    page.evaluate("sample(34,0)")
    expect(page.locator("[data-action=accept]")).to_be_enabled()
    page.evaluate("sample(25,7)")
    expect(page.locator(".calibration .power")).to_contain_text("gas")
    assert page.locator(".calibration p").first.evaluate(
        "el => el.getBoundingClientRect().width > innerWidth * 0.8"
    )
    shot(page, "tilt-setup")
    page.evaluate("sample(34,0)")
    click(page, "accept")
    state(page, "select")
    expect(page.locator(".driver .tilt-pref")).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".driver .shift-pref b")).to_have_text("Auto")
    click(page, "assist")
    expect(page.locator(".driver .shift-pref b")).to_have_text("Manual")
    click(page, "start")
    state(page, "drive")
    expect(page.locator(".touch [data-input=gas]")).to_be_hidden()
    expect(page.locator(".gear")).to_be_visible()
    expect(page.locator(".calibrate .power")).to_have_text("Neutral")
    page.evaluate("sample(18,0)")
    page.wait_for_function("Number(document.querySelector('.speed').textContent)>15")
    expect(page.locator(".calibrate .power")).to_have_text("gas 100%")
    page.evaluate("sample(null,null)")
    expect(page.locator(".calibrate .power")).to_have_text("Neutral")
    page.evaluate("sample(18,0)")
    expect(page.locator(".calibrate .power")).to_have_text("gas 100%")
    click(page, "center")
    expect(page.locator(".calibrate .power")).to_have_text("Neutral")
    page.evaluate("sample(18,17)")
    page.wait_for_function(
        "parseFloat(document.querySelector('.calibrate .tilt-gauge').style.getPropertyValue('--steer'))>12"
    )
    page.evaluate("sample(18,-16)")
    page.wait_for_function(
        "parseFloat(document.querySelector('.calibrate .tilt-gauge').style.getPropertyValue('--steer'))< -12"
    )
    page.evaluate("sample(18,0)")

    def swipe(x, dy):
        def touch(action, y):
            client.send(
                "Input.dispatchTouchEvent",
                {
                    "type": action,
                    "touchPoints": [] if action == "touchEnd" else [{"x": x, "y": y}],
                },
            )

        touch("touchStart", 361)
        touch("touchMove", 361 + dy)
        touch("touchMove", 361 + dy * 1.3)
        touch("touchEnd", 0)
        page.wait_for_timeout(340)

    swipe(53, -97)
    expect(page.locator(".gear")).to_have_text("2")
    swipe(332, -106)
    expect(page.locator(".gear")).to_have_text("3")
    swipe(60, 120)
    expect(page.locator(".gear")).to_have_text("2")
    swipe(331, 90)
    expect(page.locator(".gear")).to_have_text("1")
    page.evaluate("sample(8,5)")
    expect(page.locator(".calibrate .power")).to_contain_text("gas")
    shot(page, "tilt-phone")
    page.evaluate("sample(35,0)")
    expect(page.locator(".calibrate .power")).to_contain_text("brake")
    expect(page.locator(".gear")).to_have_text("R", timeout=6500)
    page.set_viewport_size({"width": 844, "height": 390})
    page.evaluate(
        "degrees=90;screen.orientation.dispatchEvent(new Event('change'));sample(0,-32)"
    )
    state(page, "tilt")
    expect(page.locator("[data-action=accept]")).to_be_enabled()
    click(page, "accept")
    state(page, "drive")
    page.evaluate("sample(0,-16)")
    page.wait_for_function("Number(document.querySelector('.speed').textContent)>36")
    expect(page.locator(".gear")).to_have_text("1")
    shot(page, "tilt-landscape")
    page.evaluate("sample(null,null)")
    state(page, "tilt")
    expect(page.locator(".motion-status")).to_contain_text("Motion data stopped")
    click(page, "buttons")
    state(page, "drive")
    click(page, "pause")
    state(page, "pause")
    click(page, "tilt")
    page.evaluate("sample(0,-32)")
    expect(page.locator("[data-action=accept]")).to_be_enabled()
    click(page, "buttons")
    state(page, "pause")
    click(page, "resume")
    state(page, "drive")
    expect(page.locator(".calibrate")).to_be_hidden()
    expect(page.locator(".touch [data-input=gas]")).to_be_visible()
    page.evaluate(
        "degrees=0;screen.orientation.dispatchEvent(new Event('change'));sample(55,0)"
    )
    state(page, "drive")
    click(page, "pause")
    click(page, "select")
    click(page, "tracks")
    page.locator('[data-track="ridge"]').tap()
    click(page, "start")
    state(page, "drive")
    click(page, "pause")
    click(page, "select")
    click(page, "tracks")
    page.locator('[data-track="cape"]').tap()
    click(page, "start")
    state(page, "drive")
    click(page, "pause")
    click(page, "select")
    click(page, "exit")
    assert page.evaluate("prompts") == 4
    assert not errors, errors
    page.close()


def browser_sensor(browser, url):
    """Exercise Chromium's own sensor pipeline without a JS event shim."""
    page, errors = capture(browser, url, True)
    client = page.context.new_cdp_session(page)
    page.context.grant_permissions(["accelerometer", "gyroscope"], origin=url)

    def sample(beta, gamma):
        client.send(
            "DeviceOrientation.setDeviceOrientationOverride",
            {"alpha": 0, "beta": beta, "gamma": gamma},
        )

    page.locator("#play").tap()
    state(page, "select")
    page.locator('[data-index="2"]').tap()
    sample(37, 0)
    page.locator(".driver .tilt-pref").tap()
    expect(page.locator('[data-action="accept"]')).to_be_enabled()
    click(page, "accept")
    click(page, "start")
    state(page, "drive")
    expect(page.locator(".rank span")).to_contain_text("3")
    sample(17, 0)
    expect(page.locator(".calibrate .power")).to_have_text("gas 100%", timeout=10000)
    page.wait_for_function("Number(document.querySelector('.speed').textContent)>35")
    shot(page, "sensor-gas")
    sample(49, 11)
    expect(page.locator(".calibrate .power")).to_contain_text("brake")
    shot(page, "sensor-brake")
    click(page, "center")
    expect(page.locator(".calibrate .power")).to_have_text("Neutral")
    click(page, "pause")
    click(page, "select")
    click(page, "exit")
    assert not errors, errors
    page.close()


def timed_lap(browser, url):
    """Drive all the way round, then reopen the site on the same origin."""
    page, errors = capture(browser, url, True)
    page.set_viewport_size({"width": 960, "height": 600})
    page.locator("#play").click()
    click(page, "tracks")
    page.locator("[data-track=cape]").click()
    page.locator("[data-mode=trial]").click()
    page.locator('.fleet [data-index="5"]').click()
    click(page, "assist")
    # Read the driver's pose from the same module as the game. Supply the
    # entire lap via an emulated analog controller, including every turn.
    fixture = Path(__file__).with_name("driver-inputs.mjs").read_text(encoding="utf8")
    page.evaluate("""async () => {
      const {Session}=await import("./portfolio/arcade/simulation.js");
      const tick=Session.prototype.tick;
      let state;
      Session.prototype.tick=function (input) {
        state=this;
        tick.call(this,input);
      };
      """ + fixture.replace("export function", "function") + """
      const axis=(v,d)=>Math.sign(v)*(d+(1-d)*Math.abs(v));
      const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
      Object.defineProperty(navigator, 'getGamepads', {value:()=>{
        const inp=state ? lapInput(state.player,state.circuit,.78,.62) : {gas:1,brake:0,steer:0};
        buttons[6].value=axis(inp.brake,.045);
        buttons[7].value=axis(inp.gas,.045);
        return [{index:0,mapping:'standard',connected:true,axes:[axis(inp.steer,.2)],buttons}];
      }});
    }""")
    click(page, "start")
    state(page, "drive")
    expect(page.locator("#game")).to_have_attribute(
        "data-state", "finish", timeout=260000
    )
    expect(page.locator(".result")).to_contain_text("New best lap!")
    shot(page, "finish")
    expect(page.locator(".sector-results b")).to_have_count(3)
    second = page.locator(".sector-results button").nth(1)
    start = float(second.get_attribute("data-film-start"))
    second.click()
    state(page, "replay")
    expect(page.locator(".film-point")).to_contain_text("S2")
    assert abs(float(page.locator(".trace input").input_value()) - start) < 0.002
    expect(page.locator(".film-pace")).to_be_hidden()
    page.keyboard.press("Comma")
    expect(page.locator(".film-point")).to_contain_text("S1")
    page.keyboard.press("Period")
    expect(page.locator(".film-point")).to_contain_text("S2")
    click(page,"backToRace")
    state(page,"finish")
    expect(second).to_be_focused()
    click(page, "review")
    state(page,"replay")
    page.locator(".trace input").focus()
    page.keyboard.press("End")
    expect(page.locator(".film-clock span")).to_have_text(page.locator(".lap-heading strong").inner_text())
    page.keyboard.press("ArrowLeft")
    shot(page,"finish-review")
    click(page,"backToRace")
    state(page,"finish")
    record = page.evaluate("JSON.parse(localStorage['garage-seven.v1.grip2.cape.trial.ktm'])")
    assert record["clean"] and len(record["sectors"]) == 3
    assert abs(record["time"] * 10 - len(record["samples"])) < 1.1
    assert record["samples"][-1][0] > 2645
    assert len(record["speeds"]) == len(record["samples"]) + 1
    assert record["speeds"][0] == 0 and record["speeds"][-1] > 0
    assert page.url.endswith("#arcade/drive")
    page.reload()
    expect(page.locator("#game")).to_be_visible(timeout=25000)
    state(page, "select")
    expect(page.locator(".model")).to_have_text("250 XCF-W")
    expect(page.locator(".record")).to_contain_text("Personal best")
    expect(page.locator(".circuit")).to_contain_text("Cape Meridian")
    click(page, "tracks")
    page.locator("[data-track=hills]").click()
    expect(page.locator(".record")).to_be_empty()
    click(page, "tracks")
    page.locator("[data-track=cape]").click()
    expect(page.locator(".record")).to_contain_text("Personal best")
    page.locator("[data-mode=race]").click()
    expect(page.locator(".record")).to_be_empty()
    page.locator("[data-mode=trial]").click()
    click(page, "start")
    state(page, "drive")
    page.wait_for_function(
        'document.querySelector(".clock output").textContent.startsWith("0:01.")'
    )
    shot(page, "replay")
    expect(page.locator(".speed")).to_have_text("0")
    expect(page.locator(".sectors .gap")).to_contain_text("PB +")
    click(page, "pause")
    click(page, "review")
    state(page, "replay")
    expect(page.locator(".film-pace")).to_contain_text("PB  0")
    expect(page.locator(".film-point")).to_contain_text("PB")
    click(page, "backToRace")
    state(page, "pause")
    click(page, "units")
    click(page, "resume")
    assert page.evaluate("JSON.parse(localStorage['garage-seven.v1.grip2.cape.trial.ktm'])") == record
    page.keyboard.press("r")
    expect(page.locator(".sectors .gap")).to_be_hidden()
    assert not errors, errors
    page.close()


def red_bike(browser, url):
    page = browser.new_page(
        viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, reduced_motion="reduce"
    )
    page.goto(url)
    bike = page.locator('[data-project="st4"]')
    expect(page.locator("body.ready")).to_be_visible(timeout=25000)
    expect(bike).to_be_hidden()
    for _ in range(3):
        page.locator("#garage").press("ArrowLeft")
    expect(bike).to_be_visible()
    before = bike.get_attribute("style")
    box = bike.bounding_box()
    # Tap the body just below the marker, then use the marker on a second visit.
    page.touchscreen.tap(box["x"] + 25, box["y"] + 56)
    state(page, "select")
    expect(page.locator(".model")).to_have_text("ST4")
    expect(page.locator(".leave")).to_have_attribute("aria-label", "Back to garage")
    page.locator(".leave").tap()
    expect(bike).to_be_visible()
    expect(bike).to_have_attribute("style", before)
    bike.tap()
    state(page, "select")
    expect(page.locator(".model")).to_have_text("ST4")
    page.go_back()
    expect(bike).to_be_visible()
    page.close()


def race_bookmark(browser, url):
    """The cold game can use its wheel without fetching the full garage."""
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    failures, requests = [], []
    page.on("pageerror", lambda error: failures.append(str(error)))
    page.on("request", lambda request: requests.append(request.url))
    page.goto(url + "#arcade/drive")
    state(page, "select")
    expect(page.locator("body")).not_to_have_class(re.compile(r"\bready\b"))
    # The last showroom image used to stay on screen under the first
    # countdown light. Check that we submit the track behind the load card.
    page.evaluate("""() => {
        const gl = document.querySelector("#game canvas.video").getContext("webgl2");
        const fence = gl.fenceSync.bind(gl);
        window.gridSubmitted = false;
        gl.fenceSync = (...args) => {
            if (document.querySelector("#game").dataset.state === "load")
                window.gridSubmitted = true;
            return fence(...args);
        };
    }""")
    click(page, "start")
    state(page, "drive")
    assert page.evaluate("window.gridSubmitted")
    page.keyboard.press("v")
    expect(page.locator('[data-action="cabinet"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    client = page.context.new_cdp_session(page)
    pedal = page.locator('[data-input="gas"]')
    box = pedal.bounding_box()
    touches = [{"x": box["x"] + box["width"] / 2, "y": box["y"] + 20, "id": 1}]
    def dispatch(phase):
        client.send("Input.dispatchTouchEvent", {"type": phase, "touchPoints": touches})
    dispatch("touchStart")
    page.wait_for_function('Number(document.querySelector(".speed").textContent)>8', timeout=25000)
    # Pull the rim round to three o'clock. A vertical component to the
    # stroke on this part of the canvas must not trigger a gear change.
    touches.append({"x": 186, "y": 477, "id": 2})
    dispatch("touchStart")
    expect(page.locator("#game.turning")).to_be_visible()
    for x, y in [(252, 503), (285, 571)]:
        touches[1].update(x=x, y=y)
        dispatch("touchMove")
    expect(page.locator(".gear")).to_have_text("1")
    expect(pedal).to_have_class("pressed")
    shot(page, "bookmark-cabinet")
    touches.clear()
    dispatch("touchCancel")
    expect(page.locator("#game.turning, #game .touch .pressed")).to_have_count(0)
    page.set_viewport_size({"width": 844, "height": 390})
    page.wait_for_timeout(250)
    touches.append({"x": 412, "y": 337, "id": 3})
    dispatch("touchStart")
    expect(page.locator("#game.turning")).to_be_visible()
    page.keyboard.press("c")
    expect(page.locator("#game.turning")).to_have_count(0)
    touches.clear()
    dispatch("touchEnd")
    # Losing the context must pause the real session and drop listeners
    # while the old GL objects are still owned by their renderer. Stale
    # deletes can otherwise show up only when closing the entire game.
    video = page.locator("#game .video")
    video.evaluate("""el => {
        window.lostDisplay = el.getContext('webgl2').getExtension('WEBGL_lose_context');
        el.addEventListener('webglcontextrestored', () => window.gridBack = true, {once: true});
        window.lostDisplay.loseContext();
    }""")
    state(page, "pause")
    frozen = page.locator(".clock output").text_content()
    page.evaluate("window.lostDisplay.restoreContext()")
    page.wait_for_function("window.gridBack")
    assert page.locator(".clock output").text_content() == frozen
    click(page, "resume")
    state(page, "drive")
    page.wait_for_timeout(400)
    assets = ("visibility.webp", "corners.bin", "side.webp", "bench.webp", "bench-tall.webp")
    assert not [file for file in requests if file.endswith(assets)]
    page.goto(url + "#arcade")
    expect(page.locator("body.ready #play")).to_be_visible(timeout=25000)
    expect(page.locator("#game")).to_be_hidden()
    expect(video).to_have_attribute("width", "1")
    assert video.evaluate("el => el.getContext('webgl2').getError() === 0")
    assert any(file.endswith("visibility.webp") for file in requests)
    assert not failures, failures
    page.close()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument(
        "--full-lap",
        action="store_true",
        help="Include a real-time lap, storage and replay check.",
    )
    args = parser.parse_args()
    RESULTS.mkdir(exist_ok=True)
    with TemporaryDirectory() as directory, sync_playwright() as pw:
        build(Path(directory) / "portfolio")
        with PreviewServer(
            ("127.0.0.1", 0), partial(Static, directory=directory)
        ) as server:
            url = f"http://127.0.0.1:{server.server_port}/portfolio/"
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
                checks = [race_bookmark, red_bike, desktop, mobile, motion, browser_sensor]
                if args.full_lap:
                    checks.append(timed_lap)
                for check in checks:
                    check(browser, url)
                    print("PASS", check.__name__, flush=True)
                browser.close()
            finally:
                server.shutdown()
    print(
        "PASS: arcade cabinet, keyboard, driving, views, pause, restart, touch, tilt, swipes, circuits and responsive garage"
    )


if __name__ == "__main__":
    main()

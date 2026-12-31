"""Check the Pages folder and copy it for an isolated preview or test."""

import argparse
import shutil
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT / "docs"
DIST = PROJECT / "dist" / "portfolio"
FILES = (
    ".nojekyll",
    "CNAME",
    "index.html",
    "robots.txt",
    "sitemap.xml",
    "portfolio/share.jpg",
    "portfolio/site.css",
    "portfolio/site.js",
    "portfolio/stills.js",
    "portfolio/mixer.js",
    "portfolio/effects.js",
    "portfolio/scene.js",
    *(
        f"portfolio/stills/{view}.webp"
        for view in ("controller", "notebook", "motorcycle", "assembled", "mail", "controls", "pedals", "rear")
    ),
    "portfolio/bodywork.js",
    "portfolio/paper.js",
    "portfolio/pages.js",
    "portfolio/card.js",
    "portfolio/paper.mp3",
    "portfolio/fieldnotes.js",
    "portfolio/fir.js",
    "portfolio/look.js",
    "portfolio/drafting.js",
    "portfolio/mail.js",
    "portfolio/James-Bruder.vcf",
    "portfolio/controller.js",
    "portfolio/supplies.js",
    "portfolio/road/journal.js",
    "portfolio/road/road.css",
    "portfolio/road/pass.webp",
    "portfolio/road/pass-tall.webp",
    "portfolio/road/rock.webp",
    "portfolio/road/rock-tall.webp",
    "portfolio/road/pines.webp",
    "portfolio/road/pines-tall.webp",
    "portfolio/road/trip.js",
    "portfolio/road/sky.js",
    "portfolio/road/falls.mp3",
    "portfolio/road/ridge.mp3",
    "portfolio/road/trail.mp3",
    "portfolio/road/brush.js",
    "portfolio/road/camp.js",
    "portfolio/road/ridge.js",
    "portfolio/road/redrock.js",
    "portfolio/road/outcrops.js",
    "portfolio/road/nature.js",
    "portfolio/road/terrain.js",
    "portfolio/road/bike.js",
    "portfolio/outside/notes.js",
    "portfolio/outside/threshold.js",
    "portfolio/outside/gesture.js",
    "portfolio/outside/film.js",
    "portfolio/outside/outside.css",
    "portfolio/outside/yard.js",
    "portfolio/outside/street.js",
    "portfolio/outside/neighborhood.js",
    "portfolio/outside/through-door.js",
    "portfolio/outside/z31.js",
    "portfolio/outside/actuator.mp3",
    "portfolio/outside/volvo.js",
    "portfolio/outside/redblock.js",
    "portfolio/outside/coach.js",
    "portfolio/outside/cabover.js",
    "portfolio/outside/coach-shell.js",
    "portfolio/outside/pressings.js",
    "portfolio/outside/tracer.js",
    "portfolio/outside/cabin.js",
    "portfolio/outside/refit.js",
    "portfolio/outside/wiring.js",
    "portfolio/outside/idle.mp3",
    "portfolio/outside/evening.webp",
    "portfolio/outside/evening-tall.webp",
    "portfolio/outside/looking-in.webp",
    *(
        f"portfolio/outside/views/{stop}{suffix}.webp"
        for stop in (
            "300zx", "volvo", "spark", "intake", "cooling", "rv", "before", "frame", "skin",
            "house", "aisle", "stripped", "primer", "galley", "power", "battery", "inverter", "breakers", "monitor",
        )
        for suffix in ("", "-tall")
    ),
    "portfolio/evening.mp3",
    "portfolio/switches.mp3",
    "portfolio/movement.mp3",
    "portfolio/arcade/trackside.mp3",
    "portfolio/arcade/combustion.mp3",
    "portfolio/arcade/arcade.css",
    "portfolio/arcade/cabinet.js",
    "portfolio/arcade/cape.webp",
    "portfolio/arcade/card.webp",
    "portfolio/arcade/cars.js",
    "portfolio/arcade/body-panels.js",
    "portfolio/arcade/glazing.js",
    "portfolio/arcade/ranger.js",
    "portfolio/arcade/sedan.js",
    "portfolio/arcade/coupe.js",
    "portfolio/arcade/finishes.js",
    "portfolio/arcade/wheels.js",
    "portfolio/arcade/circuit.js",
    "portfolio/arcade/tyres.js",
    "portfolio/arcade/traces.js",
    "portfolio/arcade/controller.js",
    "portfolio/arcade/corners.bin",
    "portfolio/arcade/display.js",
    "portfolio/arcade/driving-view.js",
    "portfolio/arcade/vehicle-camera.js",
    "portfolio/arcade/electronics.js",
    "portfolio/arcade/engine.js",
    "portfolio/arcade/fallback.webp",
    "portfolio/arcade/game.js",
    "portfolio/arcade/gloves.js",
    "portfolio/arcade/graphics.js",
    "portfolio/arcade/header.webp",
    "portfolio/arcade/hills.webp",
    "portfolio/arcade/inspect.js",
    "portfolio/arcade/instruments.js",
    "portfolio/arcade/ghost.js",
    "portfolio/arcade/readouts.js",
    "portfolio/arcade/car-dash.js",
    "portfolio/arcade/car-interior.js",
    "portfolio/arcade/bike-dash.js",
    "portfolio/arcade/klr-face.js",
    "portfolio/arcade/lod.js",
    "portfolio/arcade/motorcycles.js",
    "portfolio/arcade/rider.js",
    "portfolio/arcade/occlusion.js",
    "portfolio/arcade/paddock.js",
    "portfolio/arcade/parts.js",
    "portfolio/arcade/play-cabinet.js",
    "portfolio/arcade/plates.webp",
    "portfolio/arcade/ridge.webp",
    "portfolio/arcade/upright.js",
    "portfolio/arcade/replay.js",
    "portfolio/arcade/routes.js",
    "portfolio/arcade/scenery.js",
    "portfolio/arcade/water.js",
    "portfolio/arcade/paving.js",
    "portfolio/arcade/sunlight.js",
    "portfolio/arcade/side.webp",
    "portfolio/arcade/simulation.js",
    "portfolio/arcade/tilt.js",
    "portfolio/arcade/timing.js",
    "portfolio/arcade/track.js",
    "portfolio/arcade/visibility.webp",
    "portfolio/examples.js",
    "portfolio/bench.js",
    "portfolio/audio.js",
    "portfolio/bench.webp",
    "portfolio/bench-tall.webp",
    "portfolio/mark.svg",
    "portfolio/garage.json",
    "portfolio/app-180.png",
    "portfolio/app-192.png",
    "portfolio/app-512.png",
    "portfolio/workbench.mp3",
    "portfolio/fonts/dm-sans.woff2",
    "portfolio/fonts/dm-sans-LICENSE.txt",
    "portfolio/fonts/space-grotesk.woff2",
    "portfolio/fonts/space-grotesk-LICENSE.txt",
    "web/garage.js",
    "web/resources.js",
    "web/workshop.js",
    "web/bikes.js",
    "web/gs.js",
    "web/gs-frame.js",
    "web/gs-dimensions.js",
    "web/gs-preview.js",
    "web/gs-parts.js",
    "web/gs-paint.webp",
    "web/tourer.js",
    "web/helmet.js",
    "web/details.js",
    "web/desk.js",
    "web/lighting.js",
    "web/visible.js",
    "web/model.js",
    "web/storage.js",
    "web/street.js",
    "web/vendor/three.module.min.js",
    "web/vendor/three.core.min.js",
    "web/vendor/three.LICENSE",
)


def check():
    # GitHub Pages publishes the whole directory, including files that are
    # never referenced by the app. Catch accidental additions before merging.
    actual = set()
    for path in ROOT.rglob("*"):
        if path.is_symlink():
            raise ValueError(f"Unexpected link inside docs: {path}")
        if path.is_file():
            actual.add(path.relative_to(ROOT).as_posix())
    missing = sorted(set(FILES) - actual)
    extra = sorted(actual - set(FILES))
    if missing or extra:
        raise ValueError(f"Missing public files: {missing}. Unlisted public files: {extra}.")


def build(destination=DIST):
    check()
    for name in FILES:
        target = destination / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the public file list without copying it.")
    if parser.parse_args().check:
        check()
        print(f"Checked {len(FILES)} public files")
    else:
        build()
        print(f"Built {len(FILES)} static files in {DIST}")

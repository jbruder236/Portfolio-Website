# James Bruder · Software Engineer

[Explore the garage at jamesbruder.com](https://jamesbruder.com/)

[![The garage, a racing cabinet and a workbench lit by the audio display](docs/portfolio/share.jpg)](https://jamesbruder.com/)

Turn toward the workbench, open the notebook or sit down at the arcade.
The open door leads to a Volvo engine bay, a red Z and the Coachmen restoration.
The prints on the wall open onto three motorcycle trips.

| Scene | Live | Guide |
| --- | --- | --- |
| Workbench, sound and projects | [Garage](https://jamesbruder.com/) | [Room controls and code](guide/portfolio.md) |
| Arcade conversion | [Inspect the cabinet](https://jamesbruder.com/#arcade) or [play Garage Seven](https://jamesbruder.com/#arcade/drive) | [Arcade controls and tools](guide/arcade.md) |
| Volvo 240, Nissan 300ZX and Coachmen Freedom | [Driveway](https://jamesbruder.com/#driveway) | [Models and wiring](guide/driveway.md) |
| High Pass, Red Rock and Pine Ridge | [Open road](https://jamesbruder.com/#road) | [Cameras, terrain and sound](guide/road.md) |

## Preview the portfolio

Run from the root of this repository with Python 3.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [the workbench](http://127.0.0.1:8080/). Edit the files in `docs/`
and refresh. The site uses native JavaScript modules, Three.js and Web Audio.
It runs as static files and needs no package installation or server API.

On a phone, open the [HTTPS site](https://jamesbruder.com/). Drag to turn,
pinch to zoom and tap the **+** markers. Sound starts with the first gesture
and respects the saved mute setting. The menu includes a project list and,
where supported, a fullscreen toggle. **Add to Home Screen** launches the
portfolio in a standalone window on supported devices. It needs a connection.

## Make a change

- Edit the bio, public email and project links in [index.html](docs/index.html).
- [portfolio/](docs/portfolio/) contains the navigation, sound, scene modules,
  models and artwork. [web/](docs/web/) contains the garage renderer, lighting,
  shared geometry and the vendored Three.js modules.
- Keep private references and development files outside `docs/`. GitHub
  Pages publishes this entire folder. Add intentional assets to the file list
  in [build_portfolio.py](tools/build_portfolio.py).
- Check the publish directory and run the Node tests before merging.

```sh
python tools/build_portfolio.py --check
npm test
```

The unit tests use the Node test runner. They have no npm dependencies.
To make a local copy for a separate static host, run
`python tools/build_portfolio.py` and use `dist/portfolio/`.

## Browser tests

In a Python virtual environment, install Playwright and its test browsers.

```sh
python -m pip install playwright
python -m playwright install chromium webkit
python tests/browser_portfolio.py
python tests/browser_arcade.py
python tests/browser_driveway.py
python tests/browser_road.py
python tests/browser_driveway.py --webkit
python tests/browser_road.py --webkit
```

Each test serves a temporary export on loopback. Screenshots go to
`test-results/`. Add `--full-lap` to the arcade test for a timed finish
and a replay saved across reloads.

## Publishing

GitHub Pages serves **main → /docs** at [jamesbruder.com](https://jamesbruder.com/).
Merging a change into `main` updates the site. Keep [CNAME](docs/CNAME)
and `.nojekyll` at the root of that folder. Check the Pages deployment
and load the main scenes after publishing. To undo a change, revert it on
`main` and let Pages redeploy.

This repository contains the whole portfolio. The Sound Lighting project is
linked from the bench for visitors who want to see its source. No hardware
connection or separate checkout is needed.

Three.js retains its [MIT license](docs/web/vendor/three.LICENSE). Space Grotesk
and DM Sans retain their [SIL Open Font Licenses](docs/portfolio/fonts/).

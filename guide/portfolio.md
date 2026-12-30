# Inside the garage

Start with the [preview commands](../README.md#preview-the-portfolio). The site serves the files in `docs/` directly. All paths are relative, including the manifest. Use HTTPS for clipboard
and motion support. Opening the HTML from disk can block ES modules.

On a phone, open the hosted `index.html` in your browser. The scene fills the
viewport. For a launch icon and a standalone window, use **Add to Home Screen**
in Safari's Share menu or the install option in Chrome where available. You can
also use **Full screen** inside the portfolio menu in browsers that support it.
The site needs a network connection. There is no service worker.

The portfolio has no connection to the Pi, SSH, microphones or Studio API.

## Explore

Drag anywhere in the room, including over a marker. Pinch or scroll to zoom.
A marker gets a label when it approaches the center of the screen or when you
hover over it. Select the object itself or its **+**. Returning to the garage
keeps your view. Select **JB** to face the workbench again.

| Landmark | What to try | Link |
| --- | --- | --- |
| Portrait monitor | Choose a palette and listen for the six bands that drive the LEDs. | `#lights` |
| Upright in the aisle or little CRT | [Inspect the conversion and drive Garage Seven](arcade.md). | `#arcade` |
| Notebook on the green cutting mat | Enter up to nine letters to see the sorted rotations and last column of a Burrows–Wheeler transform. | `#compression` |
| Open garage door | [Explore the Volvo and the RV rebuild](driveway.md). | `#driveway` |
| Three framed prints | [Take the loaded trail bike to the mountains, sandstone arch or falls](road.md). | `#road` |
| Bikes | Read about James. | `#about` |
| Mail by the back door | Get in touch. | `#contact` |

The menu has a direct list at `#projects`. With the scene focused, use arrow
keys to turn, + or − to zoom and Home to reset. Tab to the markers or use
the menu. Escape closes the menu, leaves a project or resets the garage.
Reduced motion removes camera transitions, momentum and animated lighting.
Without WebGL 2, a rendered image replaces the scene and the list still works.
Without JavaScript the page presents the sections in reading order.

## Sound

The first tap, drag release or key interaction starts the mix. A saved mute
takes priority. The volume and position of the bench music change as you turn
towards the open door. Open the monitor for an unobstructed stereo mix.
The room fades out when the tab is hidden or the driving game is active.

The original instrumental, the evening loop and the switch sounds are Sound
generations. Only the instrumental enters the six-band analyser. Browsers
with MP3 playback but no Web Audio API get the evening ambience in the garage
and a single wind or waterfall track outdoors on the road.

## Edit and test

- [index.html](../docs/index.html) contains the bio, project summaries, contact address and links.
- [site.js](../docs/portfolio/site.js) handles navigation. [scene.js](../docs/portfolio/scene.js)
  sets the cameras, targets and render loop. [look.js](../docs/portfolio/look.js) maps gestures.
- [drafting.js](../docs/portfolio/drafting.js) builds the desk and travel prints.
  [bench.js](../docs/portfolio/bench.js) paints the CRT and notebook in the texture atlas.
- [audio.js](../docs/portfolio/audio.js) mixes the room. [examples.js](../docs/portfolio/examples.js)
  maps levels to the preview and provides the notebook example.
- [arcade/](../docs/portfolio/arcade/) contains the cabinet, 360° camera, seven
  vehicles and the racing game. The [arcade guide](arcade.md) covers
  the controls, artwork, lighting bake and standalone model export.
- [build_portfolio.py](../tools/build_portfolio.py) lists the public files.
  Include new assets there. The vendored Three.js modules retain their MIT
  license. DM Sans and Space Grotesk are Latin variable fonts from Fontsource
  with their SIL Open Font Licenses in [fonts](../docs/portfolio/fonts/).

Run the graphics tests with a recent Node.js. The browser tests use the
[Playwright environment](../README.md#browser-tests) and a temporary static
server on loopback. They save screenshots under the ignored `test-results/` directory.

```sh
node tests/portfolio.mjs
node tests/garage.mjs
node tests/arcade.mjs
node tests/driveway.mjs
node tests/road.mjs
python tests/browser_portfolio.py
python tests/browser_arcade.py
python tests/browser_driveway.py
python tests/browser_road.py
```

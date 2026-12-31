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
hover over it. On a phone, hold a finger on an object to read its label.
Lift to open it or drag away to keep exploring. Select the object itself
or its **+**. Returning to the garage
keeps your view. Select **JB** to face the workbench again. Tap the headphones
on the chair to switch the room sound on or off. The same setting is available
at the top of the screen.

| Landmark | What to try | Link |
| --- | --- | --- |
| Portrait monitor or Pi | Tap a band to hear it in isolation and watch its color take over the bench. | `#lights` |
| Upright in the aisle or little CRT | [Inspect the conversion and drive Garage Seven](arcade.md). | `#arcade` |
| Keyboard or notebook on the cutting mat | Enter up to nine letters. Sort the rotations, rank the bytes, pack them and decode the word. | `#compression` |
| Open garage door or the tools next to the CRT | [Start the Volvo, raise the Z’s lights or explore the RV rebuild](driveway.md). | `#driveway` |
| Three framed prints | [Take the loaded trail bike to the mountains, sandstone arch or falls](road.md). | `#road` |
| Bare Suzuki | Read about James, assemble the GS and ride it in Garage Seven. | `#about` |
| Red Ducati by the door | Select the headlight or fairing to put the ST4 on the turntable in Garage Seven. | `#arcade/drive/st4` |
| Mail by the back door | Open the letter, copy the email address or save a contact. | `#contact` |

The menu has a direct list at `#projects`. With the scene focused, use arrow
keys to turn, + or − to zoom and Home to reset. Tab to the markers or use
the menu. Escape closes the menu, leaves a project or resets the garage.
Reduced motion removes camera transitions, momentum and animated lighting.
If WebGL 2 is unavailable, open **Explore projects**. You can still follow
a letter through the notebook, read any of the 100 LED groups, inspect four
views of the arcade, fit the Suzuki’s bodywork and open the business card.
The [lightweight views](../docs/portfolio/stills.js) use the same artwork,
input handling and audio as the room. The race needs WebGL 2. Without
JavaScript the page presents the sections in reading order.

The garage, driveway and road share one WebGL context. When a visitor
leaves a scene, [the renderer](../docs/web/resources.js) releases the mesh
buffers and textures on the GPU. The browser keeps the geometry and artwork
so it can draw them again without another download. Garage Seven has a
separate context. Closing it releases the course, mirrors and cabinet screen
and shrinks its hidden drawing buffer to one pixel. If the browser loses a
graphics context, a running race pauses. The notebook selection, lighting
controls and road camera are still there when the context returns.

### The card in the envelope

On the contact page, tap the envelope to pull out a printed card. Scan it
to open [jamesbruder.com](https://jamesbruder.com/) on a phone. Tap the card
or press Escape to put it away. **Save contact** downloads a
[vCard 3.0](https://www.rfc-editor.org/rfc/rfc2426) with just the public name,
title, email and website. The link works without the 3D scene. When changing
the email, update [the contact file](../docs/portfolio/James-Bruder.vcf)
along with the page. The publication tests compare them.

### From the garage to the starting grid

In About, tap the bike or **Fit bodywork**. Seven parts fit the exposed rails
and four exhaust ports, including separate side panels and the front mudguard.
Select **Show frame** to reverse the animation, even before it finishes.
**Ride it** opens the same machine in Garage Seven. Back returns to the
assembly. The fitted parts stay in the garage for the rest of this visit,
including the view through the open door where 3D is available.

The red and white 1984 GS1150ES comes from my Suzuki workshop model
(revision `97c3c47`). Its pod filters, four-into-one exhaust and
ES fairing follow my bike. The website uses simplified geometry for display.
The workshop, photo library and scanned manuals stay separate.

[The room](../docs/web/workshop.js) draws the parked frame with a lightweight
mesh. About loads the detailed frame, seven moving groups and paint atlas.
The preview sits at the end of the room’s index buffer so the renderer can
hide it when the detailed frame arrives. Garage Seven uses the same parts
with the stand folded, the front mudguard on the fork and both wheels free
to spin. The smaller meshes are also used for the view through the door.

The exported meshes in `gs-preview.js` and `gs-parts.js` store a palette,
vertex count, vertex data and triangle indices per group. The export
maps workshop coordinates in millimetres to (Z, Y, −X), removes hidden
internals and simplifies the remaining meshes with meshoptimizer.
[The decoder](../docs/web/gs-frame.js) restores metres, normals, paint
and UVs. After a model change, regenerate the still views with
`python tools/render_views.py closeups`.

## Build notes

Open the book on any project for a short interactive explanation and its
source. The links `#lights/notes`, `#arcade/notes` and `#compression/notes`
also work as starting points. Close the note to return to the same demo.

- Vary the spread of packet arrivals to see a 60 Hz queue miss its deadlines.
  The sequence is illustrative. The measurements in the text come from the
  linked test log.
- Move the 10-bit steering input past 523 to see the offset and dead zone
  compensation in the cabinet sketch. The driving game uses a separate,
  continuous steering model.
- Compare repeated and distinct letters in the compression example. The bars
  use the same encoder as the notebook. Editing the test word leaves the
  original word on the desk.

The compact keyboard uses the [Keychron K6 aluminum frame](https://www.keychron.com/products/keychron-k6-wireless-mechanical-keyboard?variant=41844930412633) for its 317 × 107 mm footprint. The 68 individual keys, mouse, tumbler and socket rail share the garage mesh. Their small legends and plots use the existing drawer label texture.

## Compression notebook

The [M-SEC project](https://github.com/jbruder236/M-SEC_Compression_Algorithm)
is a Python file compressor. The notebook shows a small example using its
byte ranks and stable Huffman merge order. The dollar sign stands for the
reserved terminator, byte 17. **Pack** shows the payload including the final
stop code, before byte padding or storage of the decoding tree. For these
short words the file overhead can outweigh the savings. **Unpack** decodes
the bits, reverses move-to-front and reconstructs the sorted rows.

Tap a row on the left page, or drag down the column to change rows. With
the scene focused, Up and Down change the selection and Enter clears it.
Swipe across the paper, tap its folded corner or use Left and Right to turn
the page. Try row six of BANANA. The middle A becomes rank 3, then the
code 110 across bits 15 through 17. On the last page the highlight returns
to the fourth letter. The $ leaves the word during decoding.

The pages bend about the binding in [paper.js](../docs/portfolio/paper.js).
Their two faces use separate spreads. Updating a row leaves the surrounding
workshop lighting in place. Reduced motion skips the turn. The page and pencil
effects were cut and mixed from original Sound foley.

## Sound Lighting

Tap the monitor or the board under it. Select one of six meters to listen through that
band and light the whole strip in its color. Select the same meter to
return to the mix. Slide across several meters to audition them, then lift
your finger to restore your previous mix. White marks hold the peaks briefly.
The dimmer changes the lights independently of volume.
Read the tabletop preview from left to right, starting at the top. Each square
represents one group on the real strip. The thin strip under the controls shows
the same 100 colors in wiring order, beginning at the bench. I based the
model on the [Pi 4 Model B mechanical drawing](https://pip-assets.raspberrypi.com/categories/545-raspberry-pi-4-model-b/documents/RP-008341-DS-1-raspberry-pi-4-datasheet.pdf#page=8).
The display base and 10 × 10 grid are my way of showing the full run on a phone.
Touch any square to see its group number and live RGB hex code. Slide across
the grid or focus the scene and use the arrow keys. Home and End jump to
the first and last groups. The white marker under the meters follows along.

With audio running, **See monitor** shows twelve frequency columns per band.
Tap the graph or focus the scene and use 1 through 6 to solo a band.
The seven lines under the graph sketch the selected effect in Python.
At the bass end several columns can share a single FFT bin. **See controller**
returns to the board. Choose **Full room** or open `#lights/room` to see
the same colors run above the workbench, across the ceiling and down
the far wall. Drag or use the arrow keys to follow the strip. **Mixer** or
Escape returns to the controls. The track, solo settings, motion, palette
and brightness stay with you. The main garage keeps its own viewing angle.

The [hardware project](https://github.com/jbruder236/Sound-Lighting-Project/tree/feature/aurora-web-studio)
splits the audio on the laptop and renders the colors on a Pi. Here a
[Web Audio analyser](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getFloatFrequencyData)
takes a 2,048-sample window at the device sample rate. The display is upstream
of the listening filters. You still see all six bands when you solo one.

Choose a motion in either view to return to the full mix. **Prism** follows
the [Pi programs](https://github.com/jbruder236/Sound-Lighting-Project/tree/feature/aurora-web-studio/RpiLightStripCodes)
with their original six hues. You can also try any motion in Ember, Aurora
or Sunset. These run locally. The browser controls no hardware.

| Motion | What to look for |
| --- | --- |
| Flow | Each color spreads or contracts as its band rises above or falls below its own three-second average. |
| Punch | The six bands respond quickly to hits and overlap along the strip. |
| Warble | Ripples travel out from the center. Higher frequencies speed them up. |
| Sections | Each new color enters at the bench. One trip down the strip takes ten seconds. |

The demo keeps a history for Sections while the other programs are playing
in the same palette. Changing palettes or replacing the track resets it.
The [renderer tests](../tests/portfolio.mjs) compare RGB values with reference
frames from Python at irregular time steps. The browser measures its own
audio, fades between motions and dims the strip during silence.

With sound enabled, **Use a track** plays an audio file from this device. It
streams through a local object URL. Nothing gets uploaded or stored.
Tap pause to hold the current spectrum. Drag along the LED preview to
choose where to resume. **Garage mix** releases the file, as does
leaving the project. Reduced motion keeps the
preview still between adjustments. Without Web Audio, the meter buttons choose
colors and the device plays the original loop if it supports MP3 playback.

## Sound

The first tap, drag release or key interaction starts the mix. A saved mute
takes priority. The volume and position of the bench music change as you turn
towards the open door. Open the monitor for an unobstructed stereo mix.
The room fades out when the tab is hidden or the driving game is active.

Sound generated the original instrumental, evening loop, switch clicks and
motion cues. Only the instrumental or your chosen local file reaches the analyser. Browsers
with MP3 playback but no Web Audio API get the evening ambience in the garage
and a single wind or waterfall track outdoors on the road.

## Opening view

The phone and landscape covers are renders from the two starting cameras.
The stylesheet includes a small, soft view of each so the name and room
stay in place on a slow connection. The selected image stays behind the
canvas until the first frame fades in. Links into the driveway and trails
skip those covers and load the one for the destination.

The room starts compiling its lighting shaders while JavaScript builds the
workshop. The screen, reflections and strip all use the same camera depth
when the view moves. Both sides of the garage door share a single cabinet
design with a compact print sheet. Opening the arcade loads the full-size
prints, cabinet controls, working service bay and contact shadows.

## Edit and test

- [index.html](../docs/index.html) contains the bio, project summaries, contact address and links.
- [site.js](../docs/portfolio/site.js) handles navigation. [scene.js](../docs/portfolio/scene.js)
  sets the cameras, targets and render loop. [look.js](../docs/portfolio/look.js) maps gestures.
- [drafting.js](../docs/portfolio/drafting.js) builds the desk and travel prints.
  [bench.js](../docs/portfolio/bench.js) paints the CRT and notebook in the texture atlas.
  [pages.js](../docs/portfolio/pages.js) handles notebook gestures and
  [card.js](../docs/portfolio/card.js) prints the business card in both views.
- [audio.js](../docs/portfolio/audio.js) mixes the room. [examples.js](../docs/portfolio/examples.js)
  maps levels to the preview and provides the notebook example.
  [mixer.js](../docs/portfolio/mixer.js) updates the meters and listening controls.
  [effects.js](../docs/portfolio/effects.js) paints the 100 groups.
- [arcade/](../docs/portfolio/arcade/) contains the cabinet, 360° camera, seven
  vehicles and the racing game. The [arcade guide](arcade.md) covers
  the controls, artwork, lighting bake and standalone model export.
- [build_portfolio.py](../tools/build_portfolio.py) lists the public files.
  Include new assets there. The vendored Three.js modules retain their MIT
  license. DM Sans and Space Grotesk are Latin variable fonts from Fontsource
  with their SIL Open Font Licenses in [fonts](../docs/portfolio/fonts/).

After changing a workshop model, render the landing views, the tabletop
demos and the view from the driveway. The overhead camera dimensions in
[closeups.js](../tools/closeups.js) register the two live canvases with
their backgrounds. Keep them in sync with the rules for `.still` in
[site.css](../docs/portfolio/site.css).

```sh
python tools/render_views.py garage closeups
```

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

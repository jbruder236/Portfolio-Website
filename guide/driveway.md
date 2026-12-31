# Outside the garage

The driveway is part of the [immersive garage](portfolio.md).
Use the [preview commands](../README.md#preview-the-portfolio), turn toward
the open door and tap **Step outside**. The menu offers the same shortcut.
[Start at the cars](http://127.0.0.1:8080/#driveway) after starting the server.

## Look around

Drag to orbit, including over a **+**. Pinch to zoom or drag with two fingers to
pan. Double-tap an empty part of the view to reset it. A mouse wheel zooms,
Shift-drag or right-drag pans. With the scene focused, the arrow keys turn the
camera, Shift and the arrows pan, + and − zoom and Home resets the view.
Tab to a marker and press Enter to open it.

Tap the object, use its marker or follow the text link below the description.
The back link and Escape move up one level and restore the preceding overview.
Browser Back retraces your visits. Turn all the way around in the driveway
and aim for the open garage, or tap **JB** to face the bench. On the way around,
the RV hides the Volvo's marker as it passes in front of it. Look past the
garage jamb and the two motorcycles shift in perspective as you move.

A second route hides in the workshop. Look for a scale model beside the plant
on the windowsill. Tap the little Volvo to open the hood of the one outside.

## Nissan 300ZX

Turn past the Volvo toward the red coupe or open the
[1986 Nissan](https://jamesbruder.com/#driveway/300zx). Tap either headlight
or use **Lights on**. Look for the split reflector at rest, the hinged lids,
the light on the pavement and the rear running lamps. Reduced motion takes
the lamps straight to their end stops. Sound generated the switch and motor
effects. They use the garage mute setting.

Choose **Drive the Z** to take the same body and wheels into
[Garage Seven](arcade.md). Returning restores the camera and lamp position.
The [1986 manual](https://www.xenonzcar.com/z31/files/ownersmanuals/1986300zxownersmanual.pdf#page=39)
and [exterior photos of a 1986 example](https://bringatrailer.com/listing/1986-nissan-300zx-94/)
informed the lamp motion, roof, trim and wheel design. The geometry is built
in code. The colors, timing and light spread are artistic choices.

## Volvo 240

![The open engine bay and the three inspection points](images/driveway-volvo.webp)

Open the [engine bay](http://127.0.0.1:8080/#driveway/volvo) and try **Start engine**.
The starter runs into an idle, and the pulley train and fan turn until you stop
the engine or leave the Volvo. The engine is a sound effect generated with Sound.
It is independent of the music analyser and respects the garage mute setting.
Reduced motion keeps the moving parts still.

| Part | Fragment |
| --- | --- |
| Four plug leads and distributor | `#driveway/volvo/spark` |
| Intake pipe, plenum and runners | `#driveway/volvo/intake` |
| Hoses, pulleys, radiator and fan | `#driveway/volvo/cooling` |

The body shares the arcade sedan geometry, with an optional hinged hood and
a new engine bay modeled in Three.js. References included [Volvo's 1992
model-year press kit](https://www.volvoclub.org.uk/press/pdf/presskits/1992MY-PressKit.pdf#page=31)
and the [engine photographs of a 1991 244 GL](https://www.biddershighway.com/en/auctions/1991-volvo-244-887-gl-240-gxn345).
[The 1992 owner’s manual](https://volvotips.com/brochures/240-260/instruction-books/Volvo-240-owners-manual-USA-Canada-1992.pdf#page=93)
shows the bay and accessory locations. See also the [drive belt illustration](https://volvotips.com/brochures/240-260/instruction-books/Volvo-240-owners-manual-USA-Canada-1992.pdf#page=101)
and [engine specifications](https://volvotips.com/brochures/240-260/instruction-books/Volvo-240-owners-manual-USA-Canada-1992.pdf#page=151).
The [lamp diagrams and photographs](https://volvotips.com/brochures/240-260/instruction-books/Volvo-240-owners-manual-USA-Canada-1992.pdf#page=119)
in the same manual informed the corner lamps and two rows of lenses on the sedan.
In the arcade, the lower outside lamps brighten under braking.

The result is a visual interpretation of the longitudinal B230F. The belts
follow external tangents, with pulley speeds set by their relative radii.
While the engine runs, the selected assembly shows a slow highlight along
the actual cable or hose. The four plug leads light up in firing order.
The pace is for visualization and the model is not to service tolerances.

## Coachmen Freedom

[Open the RV](http://127.0.0.1:8080/#driveway/rv). The three markers lead to the
cab-over, house and electrical bay. Choose **Before**, **Frame** or **Skin**
to compare the separated veneers, rebuilt curve and exterior. Switching
stages keeps your viewing angle and zoom.

![Exposed framing over the cab](images/driveway-frame.webp)

| View | Fragment |
| --- | --- |
| Cab-over damage, framing and outer skin | `#driveway/rv/frame` |
| Side cutaway | `#driveway/rv/house` |
| Interior from the cab | `#driveway/rv/aisle` |
| Stripped cabinets, primer and finished galley | `#driveway/rv/galley` |
| Wiring under the seats and behind the cabinets | `#driveway/rv/power` |
| House battery and shunt | `#driveway/rv/battery` |
| Phoenix inverter | `#driveway/rv/inverter` |
| Open breaker enclosure | `#driveway/rv/breakers` |
| Tank monitor and board | `#driveway/rv/monitor` |

![The electrical cutaway, with four selectable assemblies](images/driveway-power.webp)

From the aisle, turn toward the screen door and look through the windows.
The openings reveal the driveway in 3D. The sketchbook on the dinette
shows the cab-over.

At the [galley](http://127.0.0.1:8080/#driveway/rv/galley), select **Bare**
to see behind the drawer slides. **Primer** leaves the wood visible through
the openings. Return to **Finish** to see the double sink and green tile.
The light switch, viewing angle and zoom stay where you left them.

Open **House power** to trace a cable from the battery bay to the ceiling.
Toggle the lights off and on to replay the highlight. It stays still with
reduced motion. Select one of four assemblies to examine it on the cutting
mat. The shape of the Phoenix enclosure follows [Victron's 12/1200 drawing](https://www.victronenergy.com/upload/documents/Inverter-VE.Direct-12V-1200VA.pdf).
Lower the camera and turn to see the vented ends. The bench view leaves a
divider off so you can see the terminals.

On the tank monitor, tap the printed label or the corresponding switch on the
circuit board. The lights on both sides show the same sample. **Test panel**
cycles through all five readings.

The frame, finishes and component choices draw on personal restoration photos.
The site uses original geometry and procedural textures. It includes no private
photos or album URLs. Locations, routes and readings are illustrative. This is
a portfolio model, with no live telemetry or installation specifications.

## Development

The [outside modules](../docs/portfolio/outside/) load on first visit, apart from
the menu text, styling and small silhouette in the garage. The two scenes share
one renderer. Turning back toward the open door builds a simplified version
of the room, using the same workshop, bikes, prints and lighting positions.
Direct links to the engine or wiring can skip that work. Software rendering
uses a still image for the door. Entering the room loads its full renderer.
The exterior returns screen-sized buffers when you leave. The engine, framing
and interior assemblies are built on demand.

The [static exporter](../tools/build_portfolio.py) includes the outdoor modules
and preview images. On devices without WebGL 2, each stop has its own
portrait and landscape render. Both the cab-over and kitchen comparisons
work without a 3D renderer. Controls that need live geometry stay hidden.

After changing the lighting or models, regenerate the stills with Playwright.
The generator renders the real cameras, keeps HTML out of the images and
stages all views in a temporary folder before replacing any public file.

```sh
python tools/render_views.py driveway details
```

Use `--channel chrome` to render with installed Chrome. The other groups
are `garage` and `road`.

Run these after [setting up the browser tests](../README.md#browser-tests).
The optional WebKit check needs the Playwright WebKit browser as well.

```sh
node --test tests/driveway.mjs tests/portfolio.mjs tests/garage.mjs tests/arcade.mjs
python tests/browser_driveway.py
python tests/browser_driveway.py --webkit
python tests/browser_portfolio.py
python tests/browser_arcade.py
```

The driveway check covers a full touch tour, drags starting on markers, sample
readings, camera restoration, keyboard and history, context loss, static links
and a comparison of rendered frames at nine stops.

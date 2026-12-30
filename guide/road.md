# From the road

The `explore/open-road` branch includes the [garage](portfolio.md) and
[driveway](driveway.md). Start the [local preview](../README.md#preview-the-portfolio)
and find the three framed prints on the wall opposite the drafting table.
The smaller postcards on the board above the notebook also work.
**About me** includes a shortcut for visitors using the menu.

![The three prints, a paper route map on the bike, and the campsite at night](images/road-mobile.webp)

## Three stops

| Print | Direct link on the preview server | Try this |
| --- | --- | --- |
| High Pass | [`#road`](http://127.0.0.1:8080/#road) | Take a seat and look across the reservoir. Turn around to see the luggage behind you. |
| Red Rock | [`#road/rock`](http://127.0.0.1:8080/#road/rock) | Switch to night and look through the arch at the moon. Orbit to see the balancing rock in profile. |
| Pine Ridge | [`#road/pines`](http://127.0.0.1:8080/#road/pines) | Face the falls, then tap the bike and look for the green tent. Turn on night mode to light the lantern. |

Drag to orbit the bike. A pinch or the mouse wheel zooms. Use two fingers,
Shift-drag or the right mouse button to pan the view. With the scene in focus,
the arrow keys rotate, Shift and the arrows pan, + and − zoom, and Home resets.

Tap the **+** or the bike itself to sit down. Now a drag turns your head.
The little paper map on the tank takes you to the next stop. The destination
link does the same thing from either view. **Step off** and **Garage** go back
one level at a time, as does Escape. Double-tap empty space to reset the view.
Tab reaches the marker, the day/night control and the destination link.

## How it works

These are imagined places based on travel and camping photographs. The
landscape and props are original geometry. The site contains no album files,
coordinates or links to the album. The folding map is illustrative.

- [trip.js](../docs/portfolio/road/trip.js) owns the two cameras and the day/night
  transition. The road, driveway and room share a WebGL context. Scene modules
  load on first visit. The desert and campsite meshes are built on their first use.
- [bike.js](../docs/portfolio/road/bike.js) dresses the trail bike from the arcade
  with a new cockpit, soft luggage and a map sleeve. Two small rear-facing
  renders supply the round mirrors.
- [terrain.js](../docs/portfolio/road/terrain.js) models the full ridgeline and
  projects a reflected view onto the water. [sky.js](../docs/portfolio/road/sky.js)
  shades the cloud layers, stars and Milky Way.
- [redrock.js](../docs/portfolio/road/redrock.js) builds the arch along a curved
  centreline. [ridge.js](../docs/portfolio/road/ridge.js) divides the stream into
  curtains of water and spray. [camp.js](../docs/portfolio/road/camp.js) builds
  the open tent, lantern and folding table.
- [audio.js](../docs/portfolio/audio.js) fades the garage mix out on the road.
  The stereo wind and falls are original Sound effects prepared as loops.
  The falls shift as the camera turns. The first interaction enables audio
  unless the visitor has already muted the site.

The falls only animate while in view on an accelerated renderer. Reduced
motion keeps the water still and makes the light change immediate. If WebGL
is unavailable, rendered views keep all three stops accessible. The bike,
night button and other controls that need 3D disappear.

## Checks

Use the [Playwright environment](../README.md#browser-tests). These checks
exercise the exported site over loopback, including touch on the prints,
the map, the first sound gesture, the two cameras, small screens, history,
context restoration and the fallback images. The WebKit check needs the
WebKit browser installed in that environment.

```sh
node --test tests/road.mjs
python tests/browser_road.py
python tests/browser_road.py --webkit
```

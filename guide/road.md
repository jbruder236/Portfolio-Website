# From the road

Start in the [garage](https://jamesbruder.com/) or open a
[local preview](../README.md#preview-the-portfolio). Find the three framed prints on the wall opposite the drafting table.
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

Tap a place name or its landmark to walk to the overlook. From there,
turn around to find the bike. **Back to bike** restores the original view.
The next destination keeps you at the overlook and preserves the light.

At Pine Ridge, face the campsite from the saddle and tap the tent for a view out
through the open fly. Tap the lantern on the table or the moon to change
the light. The door muffles the sound of the waterfall.

Tap the **+** or the bike itself to sit down. Now a drag turns your head.
The little paper map on the tank takes you to the next stop. The destination
link works from every viewpoint. The sign on the spur also points the way. **Step off** and **Garage** go back
one level at a time, as does Escape. Double-tap empty space to reset the view.
Use Tab and Enter to reach the same views without a pointer.

## How it works

These are imagined places based on travel and camping photographs. The
landscape and props are original geometry. The site contains no album files,
coordinates or links to the album. The folding map is illustrative.

- [trip.js](../docs/portfolio/road/trip.js) switches views and controls the day/night
  transition. The road, driveway and room share a WebGL context. Scene modules
  load on first visit. The desert and campsite meshes are built on their first use.
- [bike.js](../docs/portfolio/road/bike.js) dresses the trail bike from the arcade
  with a new cockpit, soft luggage and a map sleeve. Two small rear-facing
  renders supply the round mirrors.
- [terrain.js](../docs/portfolio/road/terrain.js) models the full ridgeline and
  projects a reflected view onto the water. [sky.js](../docs/portfolio/road/sky.js)
  shades the cloud layers, stars and Milky Way.
- [redrock.js](../docs/portfolio/road/redrock.js) sweeps a stone surface
  between the inner and outer contours of the arch. The
  [Utah Geological Survey's view of Delicate Arch](https://geology.utah.gov/potd-march-23-2016-delicate-arch-arches-national-park-grand-county-utah/)
  and the [National Park Service's description of Balanced Rock](https://www.nps.gov/arch/planyourvisit/balancedrock.htm)
  informed the silhouettes and different rates of erosion. [ridge.js](../docs/portfolio/road/ridge.js) divides the stream into
  curtains of water and spray. [camp.js](../docs/portfolio/road/camp.js) builds
  the open tent, lantern and folding table.
- [audio.js](../docs/portfolio/audio.js) fades the garage mix out on the road.
  Wind and falling water loop separately. Short recordings made with
  Sound cover steps on the trail, the stand and the tent fly.
  The falls shift as the camera turns. The first interaction enables audio
  unless the visitor has already muted the site.

The waterfall and the ripples at the High Pass overlook animate in view
on an accelerated renderer. Only a moving camera or a change in lighting
requires a new reflected view. Reduced
motion keeps the water still and makes the light change immediate. If WebGL
is unavailable, rendered views keep all three stops accessible. The bike,
night button and other controls that need 3D disappear.

## Checks

Use the [Playwright environment](../README.md#browser-tests). These checks
exercise the exported site over loopback, including touch on the prints,
the map, the first sound gesture, the tent, the overlooks, small screens, history,
context restoration and the fallback images. The WebKit check needs the
WebKit browser installed in that environment.

```sh
node --test tests/road.mjs
python tests/browser_road.py
python tests/browser_road.py --webkit
```

// The working bike and the seven removable groups share a single export.
// Load the close-up data only when opening About or the vehicle viewer.
import * as T from "./vendor/three.module.min.js";
import { clearScreen } from "./tourer.js";
import { unpack } from "./gs-frame.js";
import { panels as shells, distant } from "./gs-parts.js";
export { frame } from "./gs-parts.js";

export const livery = new T.Texture();
if (typeof Image !== "undefined") {
  const image = new Image();
  image.src = new URL("./gs-paint.webp", import.meta.url).href;
  await image.decode();
  livery.image = image;
  livery.anisotropy = 4;
  livery.needsUpdate = true;
}

export const gsScreen = () => clearScreen(unpack(shells.shield), "GS1150ES");

function panel(name, offset, delay, options) {
  return {
    offset,
    delay,
    ...options,
    build(m) {
      m.append(unpack((m.draft ? distant : shells)[name]));
    },
  };
}

export const panels = [
  panel("exhaust", [0, -0.079, 0.118], 0),
  panel("fender", [0, 0.153, 0.134], 0.087, { steers: true }),
  panel("right", [-0.307, 0.038, -0.003], 0.151),
  panel("left", [0.307, 0.038, -0.003], 0.151),
  panel("tank", [0, 0.329, 0.014], 0.293),
  panel("saddle", [0, 0.287, -0.17], 0.387),
  panel("cowl", [0, 0.154, 0.337], 0.502, { shield: true }),
];

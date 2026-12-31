import { bumper, formedBox as box } from "./body-panels.js";
import { disc, half, ring, rod } from "./parts.js";
import { badge, lens, plate } from "./finishes.js";

function bumpers(parent, m, d) {
  const { w, l } = d;
  for (const end of [-1, 1]) {
    // A raised rub bar and two narrow ribs under the bright top edge.
    const run = bumper(parent, d, end, w + 0.044, 0.15, 0.096, end > 0 ? 0.322 : 0.37);
    run(
      m.rubber,
      [
        [-0.067, 0.267],
        [-0.024, 0.267],
        [-0.009, 0.274],
        [-0.005, 0.288],
        [-0.005, 0.291],
        [0, 0.296],
        [0, 0.385],
        [-0.006, 0.389],
        [-0.007, 0.395],
        [0, 0.398],
        [0, 0.413],
        [-0.006, 0.416],
        [-0.006, 0.422],
        [0, 0.425],
        [-0.005, 0.441],
        [-0.012, 0.45],
        [-0.026, 0.455],
        [-0.106, 0.455],
        [-0.134, 0.44],
        [-0.134, 0.282],
        [-0.067, 0.267],
      ],
      true,
    );
    run(
      m.chrome,
      [
        [-0.018, 0.447],
        [-0.009, 0.451],
        [-0.009, 0.464],
        [-0.016, 0.47],
        [-0.072, 0.47],
        [-0.078, 0.462],
      ],
      true,
    );
    run(
      m.black,
      [
        [-0.052, 0.469],
        [-0.048, 0.476],
        [-0.053, 0.481],
        [-0.117, 0.481],
        [-0.118, 0.453],
      ],
      true,
    );
  }
  // Apron and the two intake slits tuck behind the black bumper.
  const dam = bumper(parent, d, 1, w - 0.002, 0.116, 0.099, 0.29);
  dam(
    m.body,
    [
      [-0.061, 0.188],
      [-0.013, 0.181],
      [0.003, 0.184],
      [0.006, 0.194],
      [-0.003, 0.206],
      [-0.009, 0.29],
      [-0.028, 0.308],
      [-0.121, 0.292],
      [-0.114, 0.201],
      [-0.061, 0.188],
    ],
    true,
  );
  box(parent, m.black, 0, 0.233, l + 0.107, 0.741, 0.058, 0.014, 0.006, 1);
  for (let i = -7; i <= 7; i++)
    box(parent, m.body, i * 0.049, 0.233, l + 0.116, 0.013, 0.059, 0.011, 0.003, 1);
  box(parent, m.body, 0, 0.232, l + 0.117, 0.748, 0.009, 0.009);
  for (const s of [-1, 1]) {
    box(parent, m.black, s * 0.575, 0.232, l + 0.106, 0.211, 0.076, 0.031, 0.012, 1);
    lens(parent, m.clear, s * 0.575, 0.232, l + 0.125, 0.168, 0.055, 0.012, 0.006);
  }
  plate(parent, m, 0.374, l + 0.177, "240");
}

function grille(parent, m, l) {
  box(parent, m.chrome, 0, 0.666, l + 0.028, 0.621, 0.367, 0.087, 0.029);
  box(parent, m.black, 0, 0.664, l + 0.078, 0.573, 0.321, 0.018, 0.007);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.0358;
    box(parent, m.trim, x, 0.664, l + 0.09, 0.016, 0.318, 0.013);
    box(parent, m.chrome, x - 0.002, 0.664, l + 0.098, 0.0038, 0.312, 0.005);
  }
  for (let i = -2; i <= 2; i++) box(parent, m.trim, 0, 0.664 + 0.054 * i, l + 0.087, 0.564, 0.003, 0.004);
  // The slash runs behind the square plaque and the small ring.
  box(parent, m.black, 0, 0.664, l + 0.104, 0.616, 0.029, 0.009, 0.004, 1).rotation.z = 0.532;
  box(parent, m.chrome, 0, 0.666, l + 0.109, 0.616, 0.021, 0.008, 0.003, 1).rotation.z = 0.532;
  box(parent, m.chrome, 0, 0.666, l + 0.119, 0.143, 0.143, 0.026, 0.009, 1);
  box(parent, m.black, 0, 0.666, l + 0.128, 0.136, 0.136, 0.012, 0.005, 1);
  ring(parent, m.chrome, 0, 0.666, l + 0.136, 0.049, 0.007, 24, 6);
  rod(parent, m.chrome, [0.032, 0.698, l + 0.138], [0.056, 0.722, l + 0.138], 0.005, 7);
  for (const [x, y] of [
    [0.039, 0.722],
    [0.056, 0.705],
  ])
    rod(parent, m.chrome, [0.056, 0.722, l + 0.138], [x, y, l + 0.138], 0.004, 7);
  badge(parent, 0, 0.666, l + 0.145, 0.129, 0.032, "VOLVO", "#fff", "#1f3258");
}

export function volvo(parent, m, d) {
  const { w, l } = d;
  bumpers(parent, m, d);
  grille(parent, m, l);
  const marking = badge(parent, w + 0.002, 0.672, 1.068, 0.11, 0.029, "VOLVO", "#eceff2", "#201f22");
  marking.rotation.y = half;
  const other = marking.clone();
  other.rotation.y = -half;
  other.position.x *= -1;
  parent.add(other);
  for (const s of [-1, 1]) {
    box(parent, m.chrome, s * 0.541, 0.663, l + 0.025, 0.444, 0.345, 0.098, 0.026);
    box(parent, m.rubber, s * 0.54, 0.67, l + 0.065, 0.409, 0.291, 0.041, 0.013);
    lens(parent, m.lamp, s * 0.54, 0.67, l + 0.084, 0.398, 0.28, 0.033, 0.014);
    box(parent, m.black, s * 0.812, 0.666, l, 0.111, 0.332, 0.154, 0.018);
    lens(parent, m.clear, s * 0.812, 0.744, l + 0.009, 0.099, 0.144, 0.158, 0.012);
    lens(parent, m.indicator, s * 0.812, 0.59, l + 0.009, 0.099, 0.145, 0.158, 0.012);
    for (const y of [0.591, 0.744]) {
      const side = lens(parent, m.indicator, s * 0.87, y, l, 0.139, 0.133, 0.012, 0.005);
      side.rotation.y = s * half;
    }
    for (const y of [0.538, 0.797]) disc(parent, m.chrome, s * 0.815, y, l + 0.091, 0.006, 0.011, 8);
    rod(parent, m.rubber, [s * 0.371, 0.516, l + 0.099], [s * 0.666, 0.532, l + 0.106], 0.008, 8);
    box(parent, m.rubber, s * 0.816, 0.666, l + 0.087, 0.097, 0.013, 0.011);
    // US sedan, viewed from behind. Top row from the plate outwards:
    // fog, reversing lamp, turn signal. The outer bottom unit brightens
    // under braking, along with the high central lamp in the rear glass.
    box(parent, m.black, s * 0.623, 0.67, -l - 0.015, 0.449, 0.259, 0.097, 0.018);
    for (let i = 0; i < 3; i++) {
      const x = s * (0.483 + i * 0.142);
      lens(parent, [m.tail, m.clear, m.indicator][i], x, 0.729, -l - 0.071, 0.137, 0.107, 0.029, 0.007);
      lens(parent, i === 2 ? m.stop : m.tail, x, 0.611, -l - 0.071, 0.137, 0.107, 0.029, 0.007);
    }
    // Both tiers wrap round the corner to meet the belt moulding.
    box(parent, m.black, s * (w - 0.008), 0.67, -l + 0.021, 0.032, 0.257, 0.183, 0.009, 1);
    for (const [material, y] of [
      [m.indicator, 0.729],
      [m.stop, 0.611],
    ]) {
      const corner = lens(parent, material, s * (w + 0.009), y, -l + 0.023, 0.166, 0.107, 0.011, 0.005);
      corner.rotation.y = s * half;
    }
    box(parent, m.chrome, s * 0.622, 0.798, -l - 0.049, 0.445, 0.011, 0.044, 0.005, 1);
    box(parent, m.black, s * 0.398, 0.667, -l - 0.042, 0.004, 0.271, 0.006);
  }
  // Trunk edge, lock cylinder and lamp hood above the plate.
  box(parent, m.black, 0, 0.801, -l - 0.029, 1.577, 0.008, 0.013, 0.002, 1);
  box(parent, m.body, 0, 0.644, -l - 0.012, 0.796, 0.314, 0.067, 0.022);
  box(parent, m.black, 0, 0.77, -l - 0.052, 0.381, 0.049, 0.047, 0.01, 1);
  box(parent, m.chrome, 0, 0.788, -l - 0.065, 0.37, 0.008, 0.028, 0.004, 1);
  for (const x of [-0.116, 0.116]) box(parent, m.clear, x, 0.745, -l - 0.061, 0.073, 0.007, 0.019);
  disc(parent, m.chrome, 0, 0.767, -l - 0.079, 0.02, 0.009, 14);
  disc(parent, m.black, 0, 0.767, -l - 0.085, 0.011, 0.005, 14);
  box(parent, m.rim, 0, 0.767, -l - 0.088, 0.004, 0.015, 0.002);
  plate(parent, m, 0.625, -l - 0.076, "240");
  badge(parent, 0.591, 0.862, -l - 0.034, 0.222, 0.043, "VOLVO", "#e2e6e6", "transparent", true);
  badge(parent, -0.644, 0.862, -l - 0.034, 0.127, 0.04, "240", "#e4e6e6", "transparent", true);
}

// The pit buildings sit on a straight foundation. The track beside them
// curves, climbs and banks, so the apron joins the surveyed rail at each end.
import * as T from "../../web/vendor/three.module.min.js";
import { drawing, seed, mesh, box, rod, plane, group, cylinder, half } from "./parts.js";

const stalls = 20,
  pitch = 7.7,
  depth = 10.6,
  setback = 18.25;
const span = pitch * stalls;

// A single sheet for the small painted details. The bays themselves are
// open on the front, with recessed cabinets, shutters, light bars and wheels.
function sheet(title, accent) {
  const tiles = {};
  const map = drawing(1024, 1024, (c) => {
    function tile(name, x, y, w, h) {
      tiles[name] = [x + 2, y + 2, w - 4, h - 4];
      c.setTransform(1, 0, 0, 1, x, y);
    }
    const fill = (color, x, y, w, h) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    function fade(w, h, ...stops) {
      const gradient = c.createLinearGradient(0, 0, 0, h);
      stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color));
      fill(gradient, 0, 0, w, h);
    }
    function text(label, x, y, px, color, width = 1000) {
      c.fillStyle = color;
      c.font = "italic 900 " + px + "px Arial, sans-serif";
      c.textAlign = "center";
      c.fillText(label, x, y, width);
    }
    tile("shutter", 0, 0, 512, 336);
    fade(512, 336, "#252831", "#70727a", "#8c8a8b", "#55555c");
    for (let j = 7; j < 333; j += 12) {
      fill("#1d1e2a9a", 0, j, 512, 3);
      fill("#ffffff38", 0, j + 3, 512, 1.5);
    }
    for (let j = 0; j < 6; j++) {
      fill("#b7afb1", 32 + j * 77, 125, 65, 36);
      fill("#212533", 35 + j * 77, 128, 59, 30);
      fill("#405160", 38 + j * 77, 132, 53, 9);
    }
    fill("#21202a", 0, 316, 512, 20);
    tile("wall", 512, 0, 512, 336);
    fade(512, 336, "#151725", "#636672", "#888792", "#353846", "#161723");
    for (let j = 7; j < 512; j += 46) fill("#00000040", j, 0, 1.6, 336);
    fill("#171a26", 0, 176, 512, 67);
    text("GARAGE  /  7", 256, 222, 37, "#dad4c9");
    fill(accent, 0, 242, 512, 10);
    tile("doors", 0, 336, 512, 200);
    fade(512, 200, "#101822", "#455265", "#1d283b");
    for (let i = 0; i < 4; i++) {
      fill("#141620", i * 128, 0, 6, 200);
      fill("#8799b7", i * 128 + 7, 0, 2, 200);
      fill("#f7efce", i * 128 + 26, 33, 69, 3);
      fill("#06081580", i * 128 + 13, 109, 42, 36);
      fill("#d7ecd133", i * 128 + 14, 109, 39, 8);
    }
    fill("#0d101a", 0, 148, 512, 13);
    tile("box", 512, 336, 256, 200);
    fade(256, 200, "#191b27", "#e03c1d", "#a72014", "#720f16");
    for (let j = 18; j < 182; j += 26) {
      fill("#191824", 7, j, 242, 12);
      fill("#cec3a7", 20, j + 3, 216, 4);
    }
    tile("data", 768, 336, 256, 200);
    fill("#171a26", 0, 0, 256, 200);
    fill("#245463", 12, 14, 232, 32);
    text("  S1    S2    S3   ", 128, 40, 23, "#ecf4ff");
    const random = seed(88);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        fill(
          ["#82dabb", "#f5b458", "#afafbe", "#ec738b"][Math.floor(random() * 4)],
          18 + 58 * j,
          60 + i * 16,
          17 + random() * 27,
          6,
        );
      }
    for (let i = 0; i < stalls; i++) {
      tile("bay" + i, (i % 10) * 102, 536 + Math.floor(i / 10) * 118, 102, 118);
      fill("#121725", 0, 0, 102, 118);
      fill("#f1eada", 5, 5, 92, 108);
      text(String(i + 1).padStart(2, "0"), 50, 82, 68, "#141723", 83);
      fill(accent, 5, 92, 92, 21);
    }
    tile("name", 0, 772, 768, 128);
    fill("#111724", 0, 0, 768, 128);
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(19 + j * 21, 105);
      c.transform(1, 0, -0.39, 1, 0, 0);
      fill(j === 2 ? "#ff642f" : accent, 0, -84, 15, 84);
      c.restore();
    }
    text(title, 420, 91, 79, "#e8e7dd", 611);
    // False-color highlights are baked here, not a second light pass.
    tile("floor", 0, 900, 256, 124);
    fade(256, 124, "#22242c", "#4a4b56", "#444553", "#656371");
    for (let i = 0; i < 4; i++) fill("#1b1d2830", 32 + 64 * i, 0, 1.2, 124);
    for (let i = 0; i < 4; i++) fill("#1b1d2830", 0, 20 + 31 * i, 256, 1);
    for (const x of [15, 241]) {
      const spill = c.createRadialGradient(x, 109, 7, x, 109, 62);
      spill.addColorStop(0, "#11121ce8");
      spill.addColorStop(1, "#11121c00");
      fill(spill, 0, 0, 256, 124);
    }
    for (const x of [88, 157]) fill("#18131526", x, 46, 12, 78);
    for (let j = 0; j < 2; j++) {
      tile(j ? "marked" : "slick", 256 + j * 256, 900, 256, 124);
      fade(256, 124, "#0c0e18", "#444853", "#282d3a", "#282d3a", "#212631", "#090a13");
      for (const y of [33, 56, 74, 95]) fill("#10121c", 0, y, 256, 4);
      if (j) fill("#e6ab4e", 0, 59, 256, 12);
    }
    tile("vent", 768, 772, 256, 144);
    fade(256, 144, "#908b91", "#646572", "#333a44");
    for (let i = 0; i < 9; i++) fill("#181b29", 13, 11 + 14 * i, 230, 9);
    tile("flat", 768, 916, 256, 108);
    fill("#ffffff", 0, 0, 256, 108);
  });
  // Group these surfaces with vertex tint so work lights don't need an
  // additional pass or a separate material for every bay number.
  const paint = new T.MeshBasicMaterial({ map, vertexColors: true });
  return (o, name = "flat", color = 0xffffff, amount = 1) => {
    o.material = paint;
    const [x, y, w, h] = tiles[name];
    const { uv } = o.geometry.attributes;
    const rgb = new T.Color(color);
    const colors = new Float32Array(3 * uv.count);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + w * uv.getX(i)) / 1024, 1 - (y + h * (1 - amount * uv.getY(i))) / 1024);
      rgb.toArray(colors, i * 3);
    }
    o.geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    return o;
  };
}

// The narrow gutter is the inside edge. The yellow speed line and the
// wide marked service strip stay parallel to the doors, even on the crest.
function apron(pivot, circuit, station) {
  pivot.updateWorldMatrix(true, false);
  const local = new T.Matrix4().copy(pivot.matrixWorld).invert();
  const width = span / 2 + 1.9;
  const vertices = [],
    colors = [],
    indices = [];
  const strips = [
    [0, 0x343741],
    [0.062, 0x343741],
    [0.062, 0xe6e3ce],
    [0.092, 0xe6e3ce],
    [0.092, 0x6a6769],
    [0.54, 0x747177],
    [0.54, 0xffad21],
    [0.574, 0xffad21],
    [0.574, 0x77787d],
    [0.966, 0x646268],
    [0.966, 0xf6dfa0],
    [1, 0xf6dfa0],
  ];
  const n = Math.ceil(width);
  for (let i = 0; i <= n; i++) {
    const u = 1 - (i * 2) / n;
    const { x, y, z } = circuit.road(station - u * width, 10.17);
    const rail = new T.Vector3(x, y - 0.065, z).applyMatrix4(local);
    for (const [j, [t, tone]] of strips.entries()) {
      const k = vertices.length / 3;
      vertices.push(
        rail.x * (1 - t) + setback * t,
        rail.y * (1 - t) + t * 0.125,
        rail.z * (1 - t) + width * u * t,
      );
      colors.push(...new T.Color(tone).toArray());
      if (i && j && t !== strips[j - 1][0]) {
        const back = k - strips.length;
        indices.push(back - 1, back, k - 1, k - 1, back, k);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  mesh(pivot, new T.MeshLambertMaterial({ vertexColors: true }), g);
}

export function pitLane(pivot, m, circuit, station, title) {
  const { dark, roof, silver, red, glass } = m;
  const paint = sheet(title, "#" + red.color.getHexString());
  const row = group(pivot, setback, 0, 0);
  const panel = (x, y, z, w, h, name, c, angle = -half, crop = 1) => {
    const item = plane(row, dark, x, y, z, w, h);
    item.rotation.y = angle;
    return paint(item, name, c, crop);
  };
  const block = (x, y, z, w, h, d, c) => paint(box(row, dark, x, y, z, w, h, d), "flat", c);
  apron(pivot, circuit, station);
  // Continuous foundation, rear wall and concrete slab above the stalls.
  box(row, silver, depth / 2, -1.14, 0, depth, 2.53, span + 3.8);
  box(row, dark, depth - 0.14, 2.42, 0, 0.28, 4.75, span + 3.8);
  box(row, roof, 4.82, 4.89, 0, depth + 2.57, 0.46, span + 4.68);
  box(row, red, -1.795, 4.78, 0, 0.132, 0.25, span + 4.78);
  box(row, silver, 5.82, 6.84, 0, depth - 1.02, 3.44, span + 3.7);
  box(row, glass, 5.17, 7.1, 0, 9.82, 2.9, span + 3.84);
  box(row, dark, 5.19, 8.67, 0, 12.36, 0.32, span + 4.2);
  box(row, red, -1.009, 8.67, 0, 0.16, 0.31, span + 4.31);
  // The pit suites look over the lane through a glazed wall behind a balustrade.
  for (const y of [5.54, 6.08]) box(row, silver, -1.607, y, 0, 0.081, 0.074, span + 3.88);
  for (let i = 0; i <= stalls; i++) {
    const z = (i - stalls / 2) * pitch;
    box(row, roof, 0.056, 2.39, z, 0.71, 4.55, 0.71);
    box(row, red, -0.127, 1.07, z, 0.416, 1.96, 0.754);
    box(row, silver, 5.04, 2.39, z, 10.52, 4.55, 0.38);
    box(row, silver, -1.605, 5.635, z, 0.095, 1.08, 0.096);
    box(row, roof, 0.21, 6.84, z, 0.32, 3.48, 0.201);
    if (i === stalls) break;
    const mid = z + pitch / 2;
    box(row, silver, 0.15, 7.04, mid, 0.235, 2.94, 0.111);
    box(row, silver, -1.605, 5.626, mid, 0.064, 1.05, 0.067);
    panel(0.214, 7.136, mid, 7.51, 2.72, "doors", i % 4 === 0 ? 0xadaeb7 : 0xf0eeff);
    // Roller guide, rolled shutter, door number and diagonal bracket.
    box(row, dark, 0.1, 4.28, mid, 0.65, 0.755, 7.09);
    box(row, red, -0.304, 4.29, mid, 0.184, 0.476, 7.11);
    for (const side of [-1, 1]) {
      box(row, silver, 0.07, 2.01, mid + side * 3.365, 0.26, 3.89, 0.13);
    }
    const h = [0.42, 3.86, 0.22, 0.11, 1.37, 0.62, 3.86, 0.17, 0.23, 0.11][i % 10];
    panel(-0.058, 4.005 - h / 2, mid, 6.68, h, "shutter", 0xffffff, -half, h / 3.86);
    block(-0.067, 4 - h, mid, 0.12, 0.125, 6.74, 0x222431);
    box(row, dark, -0.818, 3.22, z, 1.14, 0.144, 0.15);
    box(row, dark, -1.11, 3.49, z, 0.119, 0.5, 0.156);
    const angle = -0.354;
    box(row, dark, -1.112, 2.76, z, 0.89, 1.095, 0.112).rotation.y = angle;
    panel(-1.142, 2.76, z + 0.068, 0.876, 1.075, "bay" + (stalls - 1 - i), 0xffffff, angle);
    panel(-1.082, 2.76, z - 0.068, 0.876, 1.075, "bay" + (stalls - 1 - i), 0xffffff, angle + Math.PI);
    if (h > 3.7) continue;

    // Walls and interior light fixtures. Keep one shared material and avoid
    // computing dozens of local light intersections in the driving cameras.
    for (const dir of [-1, 1]) {
      panel(
        5.46,
        2.391,
        mid + dir * 3.624,
        9.74,
        4.51,
        "wall",
        i % 3 === 0 ? 0xffe4bf : 0xe6efff,
        dir > 0 ? Math.PI : 0,
      );
      block(4.87, 4.284, mid + dir * 1.62, 7.71, 0.123, 0.131, 0xfff2ce);
    }
    panel(10.28, 2.33, mid, 7.24, 4.38, "shutter", 0x7b8696);
    const floor = panel(5.17, 0.141, mid, 7.26, 10.21, "floor");
    floor.rotation.set(-half, -half, 0, "YXZ");
    const side = i % 2 ? -1 : 1;
    const z0 = mid + side * 2.43;
    const x0 = [1.55, 2.37, 0.66, 0.93, 3.24][i % 5];
    const bench = group(row, x0, 0.137, z0);
    const height = [0.82, 1, 0.63, 0.84, 0.9][i % 5];
    const steel = i % 4 === 0 || i % 5 === 1;
    const drawer = (x, y, z, w, h, d, c) => paint(box(bench, dark, x, y, z, w, h, d), "flat", c);
    drawer(0, 0.143, 0, 0.72, 0.28, 1.44, 0x161824);
    drawer(0, 1.065, 0, 0.804, 1.781, 1.616, steel ? 0x2b2e3a : 0x671d21);
    drawer(0, 1.97, 0, 0.875, 0.105, 1.693, 0xb7b6ba);
    paint(plane(bench, dark, -0.413, 1.068, 0, 1.602, 1.762), "box", steel ? 0x69a7e7 : 0xeaddd2).rotation.y =
      -half;
    for (const y of [0.69, 1.55]) drawer(-0.02, y, 0.821, 0.57, 0.129, 0.034, 0x1c1b23);
    bench.rotation.y = 0.16 * side;
    bench.scale.set(1, height, 0.89);
    if (i % 4 !== 1 && i % 3 !== 0) {
      const y = height * 2.022 + 0.137;
      box(row, dark, x0, y + 0.252, z0, 0.091, 0.52, 0.11);
      box(row, dark, x0, y + 0.62, z0, 0.099, 0.779, 1.161).rotation.y = 0.22;
      panel(x0 - 0.061, y + 0.62, z0 + 0.014, 1.14, 0.751, "data", 0xeeeeee, -half + 0.22);
    }
    const px = 0.63 + (i % 4) * 0.55;
    const pz = mid - side * 2.62;
    const tires = 3 + (i % 3);
    for (let j = 0; j < tires; j++) {
      const y = 0.294 + 0.302 * j;
      const shell = mesh(row, dark, new T.CylinderGeometry(0.43, 0.43, 0.298, 12, 1, true), px, y, pz);
      paint(shell, j === 1 ? "marked" : "slick");
      if (j === tires - 1) {
        const rim = mesh(row, dark, new T.RingGeometry(0.217, 0.43, 12), px, y + 0.148, pz);
        paint(rim, "flat", 0x3a3d47).rotation.x = -half;
        paint(cylinder(row, dark, px, y + 0.124, pz, 0.224, 0.039, 12), "flat", 0x10111b);
      }
    }
  }
  for (const side of [-1, 1]) {
    const edge = side * (span / 2 + 1.9);
    box(row, roof, depth / 2, 2.38, edge - side * 0.936, depth, 4.53, 1.874);
    box(row, red, depth / 2, 0.815, edge, depth, 1.45, 0.107);
    panel(depth / 2, 3.05, edge + 0.032 * side, 9.44, 1.52, "name", 0xffffff, side > 0 ? 0 : Math.PI);
    for (let n = 0; n < 3; n++)
      panel(1.86 + 3.39 * n, 6.84, edge + 0.043 * side, 2.91, 1.81, "vent", 0xcccfdb, side > 0 ? 0 : Math.PI);
  }
  // Race control and its roof aerials above the last pair of boxes.
  const end = -span / 2 + 8;
  for (let i = 0; i < 2; i++) {
    box(row, glass, 5, 10.09 + 2.83 * i, end, 10, 2.78, 16.33);
    box(row, silver, 4.72, 11.5 + 2.83 * i, end, 11, 0.38, 17.01);
    for (let j = -3; j <= 3; j++)
      box(row, silver, -0.06, 10.09 + 2.83 * i, end + j * 2.45, 0.142, 2.74, 0.136);
    for (const dir of [-1, 1]) box(row, dark, 0, 10.12 + 2.83 * i, end + 8.1 * dir, 0.32, 2.93, 0.21);
  }
  box(row, dark, -0.65, 8.51, end, 1.31, 2.42, 16.35);
  panel(-1.327, 8.51, end, 15.65, 2.39, "name");
  for (let i = 0; i < 3; i++) {
    rod(row, silver, [7, 14.4, end - i * 3.78], [7, 20.3 - i * 0.85, end - i * 3.78], 0.071, 7);
    box(row, roof, 7.02, 19.07 - i * 0.85, end - i * 3.78, 0.274, 1.125, 0.287);
  }
  for (const x of [2.3, 7.62])
    for (let i = 0; i < 4; i++) {
      const z = -34 + 31 * i;
      box(row, silver, x, 9.331, z, 2.92, 1.13, 4.04);
      panel(x - 1.48, 9.33, z, 3.76, 1.06, "vent", 0xababb1);
    }
}

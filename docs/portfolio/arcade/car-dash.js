// The analogue instrument faces are printed once. Only pivots turn and
// only the small trip wheel strip changes. Coordinates run towards the driver.
import * as T from "../../web/vendor/three.module.min.js";
import { box, disc, drawing, extrude, group, luminous, mesh, plane, ring, turn } from "./parts.js";
import { counter, shiftLamp, gear } from "./readouts.js";

const z = -0.784;
const y = -0.279;
const PI = Math.PI;
const mph = 3600 / 1609.344;
const ivory = "#f3efdb";

function label(g, value, x, y, size, ink = ivory) {
  g.font = "bold " + size + "px Arial";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = ink;
  g.fillText(value, x, y);
}

function arc(g, a, b, r, thickness, pen) {
  g.beginPath();
  g.arc(0, 0, r, a, b);
  g.strokeStyle = pen;
  g.lineWidth = thickness;
  g.stroke();
}

function ticks(g, a, b, n, w = 5, ink = ivory, r = 224) {
  for (let i = 0; i <= n; i++) {
    const t = a + ((b - a) * i) / n;
    const thick = !(i % w);
    g.save();
    g.rotate(t);
    g.fillStyle = ink;
    g.fillRect(r - (thick ? 31 : 17), thick ? -4.5 : -2, thick ? 31 : 17, thick ? 9 : 4);
    g.restore();
  }
}

function register(base, m, x, h, r, print) {
  const map = drawing(480, 480, (g) => {
    g.translate(240, 240);
    const fade = g.createLinearGradient(0, -240, 0, 240);
    fade.addColorStop(0, "#080a0e");
    fade.addColorStop(0.53, "#23262b");
    fade.addColorStop(1, "#111317");
    g.fillStyle = fade;
    g.fillRect(-240, -240, 480, 480);
    print(g);
  });
  disc(base, m.rubber, x, h, z - 0.007, r + 0.004, 0.012, 48);
  ring(base, m.charcoal, x, h, z + 0.002, r + 0.001, 0.0021, 48, 6);
  mesh(base, luminous(0xffffff, { map }), new T.CircleGeometry(r, 56), x, h, z);
}

function needle(base, moving, m, x, h, r, pigment = m.red, level = 0.006) {
  const stick = group(moving, x, h, z + level);
  const len = r * 0.91;
  extrude(
    stick,
    pigment,
    [
      [-0.2 * len, -0.00265],
      [len, -0.00087],
      [len, 0.00087],
      [-0.2 * len, 0.00265],
    ],
    0.0013,
  );
  if (level === 0.003) return (radians) => (stick.rotation.z = -radians);
  disc(base, m.rubber, x, h, z + 0.011, 0.007, 0.006, 18);
  disc(base, m.charcoal, x, h, z + 0.015, 0.004, 0.002, 16);
  return (radians) => (stick.rotation.z = -radians);
}

// Numbers of miles per hour on the outside and kilometres per hour
// on the shorter inner scale. The centre remains free for the register.
function speedo(base, moving, m, truck) {
  const a = PI * 0.806,
    b = PI * 2.194,
    r = truck ? 0.076 : 0.065;
  const ink = truck ? "#effff0" : ivory;
  const accent = truck ? "#74d7c3" : "#f9c754";
  register(base, m, 0, y, r, (g) => {
    ticks(g, a, b, 60, 5, ink);
    for (let i = 0; i <= 12; i++) {
      const t = a + ((b - a) * i) / 12;
      label(g, i * 10, 159 * Math.cos(t), 159 * Math.sin(t), 38, ink);
    }
    for (let v = 20; v <= 180; v += 20) {
      const t = a + ((b - a) * v) / 1.609344 / 120;
      label(g, v, 108 * Math.cos(t), 108 * Math.sin(t), 19, accent);
    }
    label(g, "MPH", 0, 78, 24, ink);
    label(g, "km/h", 0, 106, 16, accent);
    label(g, "TRIP", 0, -35, 13, "#abb7b4");
  });
  const point = needle(base, moving, m, 0, y, r, truck ? luminous(0xff7126) : m.red);
  const trip = counter(base, 0, y + 0.016, z + 0.0015);
  return (p) => {
    point(a + (b - a) * Math.min(1, (Math.abs(p.speed) * mph) / 120));
    trip(p);
  };
}

function quartz(base, moving, m) {
  const r = 0.049,
    x = -0.127;
  register(base, m, x, y, r, (g) => {
    ticks(g, 0, turn, 60);
    for (let i = 1; i <= 12; i++) {
      const t = (turn * i) / 12 - PI / 2;
      label(g, i, 154 * Math.cos(t), 154 * Math.sin(t), 41);
    }
    label(g, "QUARTZ", 0, 79, 23, "#d7cbb9");
  });
  const hour = needle(base, moving, m, x, y, r * 0.69, m.red, 0.003);
  const minute = needle(base, moving, m, x, y, r, m.red, 0.007);
  // The light never leaves late afternoon. Use elapsed simulation time so
  // the hands follow a rewind and stay put when the race is paused.
  return (seconds) => {
    const minutes = 17 * 60 + 9 + seconds / 60;
    hour((minutes * turn) / 720 - PI / 2);
    minute((minutes * turn) / 60 - PI / 2);
  };
}

function secondary(base, m, x, h, from, to, unit, frac) {
  const start = 1.22 * PI,
    end = 1.78 * PI;
  register(base, m, x, h, 0.032, (g) => {
    arc(g, start, end, 203, 10, ivory);
    ticks(g, start, end, 4, 2);
    arc(g, to === "H" ? end - 0.21 : start, to === "H" ? end : start + 0.21, 209, 25, "#e35839");
    label(g, from, -164, 1, 58);
    label(g, to, 164, 1, 58);
    label(g, unit, 0, 102, 42, "#d1d7ce");
  });
  needle(base, base, m, x, h, 0.032)(start + (end - start) * frac);
}

function conventional(base, moving, m, truck) {
  const speed = speedo(base, moving, m, truck);
  const time = truck ? null : quartz(base, moving, m);
  const x = truck ? 0.139 : 0.128;
  secondary(base, m, x, y + 0.036, "C", "H", "TEMP", 0.49);
  secondary(base, m, x, y - 0.036, "E", "F", "FUEL", 0.72);
  if (truck) {
    secondary(base, m, -x, y + 0.036, "L", "H", "OIL", 0.55);
    secondary(base, m, -x, y - 0.036, "8", "18", "V", 0.6);
  }
  const indicate = gear(base, m, 0.085, y, z + 0.005, 0.022);
  return (p, seconds) => {
    speed(p);
    indicate(p);
    time?.(seconds);
  };
}

// Seven-segment numerals and a rising, curved tachometer for the Z.
// Keep the grid, scale and side gauges in a static texture.
const green = "#68ffc5";
function number(g, value, x, y, size) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.transform(1, 0, -0.087, 1, 0, 0);
  for (const c of String(value).padStart(3, " ")) {
    // Bit order runs from the top clockwise and ends at the middle.
    let n = c === " " ? 0 : [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][c];
    g.lineCap = "square";
    g.lineWidth = 3;
    for (const [x1, y1, x2, y2] of [
      [4, 0, 18, 0],
      [21, 3, 21, 15],
      [21, 21, 21, 33],
      [4, 36, 18, 36],
      [1, 21, 1, 33],
      [1, 3, 1, 15],
      [4, 18, 18, 18],
    ]) {
      g.strokeStyle = n & 1 ? green : "#162d29";
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      n >>= 1;
    }
    g.translate(28, 0);
  }
  g.restore();
}

const depth = (i) => Math.round(17 + 66 * Math.exp(-(((i - 31) / 15) ** 2)));
function display(base, m, rpm) {
  const bezel = drawing(1040, 384, (g, w, h) => {
    g.fillStyle = "#181b22";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#343b42";
    for (let i = 0; i < w; i += 28) g.fillRect(i, 0, 1.9, h);
    for (let i = 0; i < h; i += 28) g.fillRect(0, i, w, 1.9);
    g.fillStyle = "#7b858d";
    g.fillRect(8, 147, 1024, 3);
    g.fillStyle = "#070c0e";
    g.fillRect(36, 166, 132, 156);
    label(g, "FUEL", 98, 116, 29);
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i >= 7 ? "#172a24" : green;
      g.fillRect(57, 298 - 13 * i, 52, 9);
    }
    label(g, "F", 138, 186, 26, green);
    label(g, "E", 138, 298, 26, green);
    label(g, "SPEED", 293, 66, 26);
    label(g, "TACH", 260, 193, 26);
    g.fillStyle = "#091111";
    g.fillRect(828, 166, 196, 156);
    ["°F", "OIL", "V"].forEach((t, j) => {
      const x = 866 + j * 59;
      label(g, t, x, 116, 23);
      g.fillStyle = "#284d43";
      g.fillRect(x - 4, 180, 8, 127);
      g.fillStyle = green;
      g.fillRect(x - 18, 247 - j * 15, 36, 13);
    });
    for (let i = 0; i < 8; i++) label(g, i, 220 + (600 * i) / 7, 351, 24, i < 6 ? ivory : "#ff9163");
    label(g, "×1000 r/min", 928, 353, 23);
  });
  plane(base, luminous(0xffffff, { map: bezel }), 0, y, z, 0.354, 0.131);
  const speed = drawing(308, 124, () => {}),
    tach = drawing(604, 130, () => {});
  const indicator = gear(base, m, 0.077, y + 0.04, z + 0.004, 0.027);
  plane(base, luminous(0xffffff, { map: speed }), 0.001, y + 0.04, z + 0.001, 0.113, 0.046);
  plane(base, luminous(0xffffff, { map: tach }), 0, y - 0.022, z + 0.001, 0.206, 0.044);
  const miles = counter(base, -0.145, y - 0.054, z + 0.001);
  let prev = -1,
    prevRev = -1;
  let scale;
  return (p, time, units) => {
    const v = units.speed(p.speed);
    if (prev !== v || scale !== units.label) {
      scale = units.label;
      const g = speed.image.getContext("2d");
      g.fillStyle = "#070e10";
      g.fillRect(0, 0, 308, 124);
      number(g, v, 26, 18, 2.39);
      label(g, scale.toUpperCase(), 257, 83, units.miles ? 33 : 29, green);
      speed.needsUpdate = true;
      prev = v;
    }
    const bars = Math.round(((p.revs * rpm) / 7000) * 42);
    if (prevRev !== bars) {
      const g = tach.image.getContext("2d");
      g.fillStyle = "#080c11";
      g.fillRect(0, 0, 604, 130);
      for (let i = 0; i < 42; i++) {
        const h = depth(i);
        g.fillStyle = i >= bars ? "#193431" : i > 36 ? "#ff6a33" : green;
        g.fillRect(i * 14 + 11, 120 - h, 10, h);
        g.fillStyle = "#f39b55";
        g.fillRect(i * 14 + 9, 110 - h, 14, 5);
      }
      tach.needsUpdate = true;
      prevRev = bars;
    }
    indicator(p);
    miles(p);
  };
}

export function carDash(base, moving, m, spec, rpm) {
  const cluster =
    spec.id === "z31" ? display(base, m, rpm) : conventional(base, moving, m, spec.id === "ranger");
  const light = shiftLamp(base, m, 0, y + 0.083, z + 0.009);
  return (p, time, units) => {
    cluster(p, time, units);
    light(p.revs);
  };
}

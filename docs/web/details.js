import * as T from "./vendor/three.module.min.js";
import { deskPrint } from "./desk.js";
import { tourerMark } from "./tourer.js";
import { randomSequence } from "./model.js";

// Seven-line sketches of each light program for the small portrait editor.
const pages = {
  flow: [
    "def update(dt, bands):",
    "    total = sum(bands)",
    "    if not total:",
    "        return fade(dt)",
    "    for i, b in enumerate(bands):",
    "        follow(i, b / total, dt)",
    "    return frame()",
  ],
  punch: [
    "def pixel(x, bands):",
    "    weights = []",
    "    for i, b in enumerate(bands):",
    "        t = (x - i/5) / width",
    "        w = blur(exp(-t*t))",
    "        weights.append(w * b)",
    "    return color_mix(weights)",
  ],
  warble: [
    "def ripple(i, phase):",
    "    x = 2*i / 99 - 1",
    "    r = 2*abs(x) - phase",
    "    wave = sin(tau*r)",
    "    shift = wave * depth * 10",
    "    pos = i + sign(x) * shift",
    "    return sample(pos)",
  ],
  sections: [
    "def scroll(dt, hue):",
    "    global phase",
    "    phase += dt * 10",
    "    while phase >= 1:",
    "        push(hue)",
    "        phase -= 1",
    "    return blend(history, phase)",
  ],
};

function monitorLabel(g, value, x, y, size, color) {
  g.save();
  g.translate(x, y);
  g.scale(1, 0.63);
  g.font = "bold " + size + "px monospace";
  g.fillStyle = color;
  g.fillText(value, 0, 0);
  g.restore();
}
function editor(g, program) {
  g.fillStyle = "#0b1421";
  g.fillRect(0, 285, 512, 201);
  g.fillStyle = "#1d3547";
  g.fillRect(0, 285, 512, 28);
  monitorLabel(g, program + ".py", 24, 305, 24, "#89dacc");
  monitorLabel(g, "100 GROUPS", 348, 304, 21, "#86aabd");
  pages[program].forEach((line, i) => {
    const y = 338 + i * 21;
    const token = line.match(/^\s*\w+/)[0];
    monitorLabel(g, String(i + 1), 21, y, 18, "#5c6b7d");
    monitorLabel(g, token, 57, y, 21, "#d79075");
    monitorLabel(g, line.slice(token.length), 57 + token.length * 12.65, y, 21, "#93acc7");
  });
}

export function paintProgram(map, program) {
  const g = map.image.getContext("2d");
  g.save();
  g.translate(512, 0);
  editor(g, program);
  g.restore();
  map.needsUpdate = true;
}

// Painted details on electronics, stationery and tools. All marks are drawn
// locally, without putting any photographed screens or plates into the app.
export function details() {
  const random = randomSequence(4214);
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1536;
  const g = c.getContext("2d");
  const rect = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  function text(value, x, y, size, color) {
    g.font = "bold " + size + "px sans-serif";
    g.textAlign = "center";
    g.fillStyle = color;
    g.fillText(value, x, y);
  }
  function tile(id, bg, fn) {
    g.save();
    g.translate((id % 4) * 512, Math.floor(id / 4) * 512);
    g.beginPath();
    g.rect(0, 0, 512, 512);
    g.clip();
    rect(0, 0, 512, 512, bg);
    fn();
    g.restore();
  }
  tile(0, "#cbc7bd", () => {
    for (const [x, y, w, h, angle, radius, ink, copy] of [
      [78, 91, 131, 114, -0.16, 11, "#9e3326", "1150"],
      [199, 96, 106, 151, 0.11, 60, "#293540", "★"],
      [366, 72, 193, 75, -0.09, 22, "#273948", "OVERDRIVE"],
      [421, 187, 122, 132, 0.19, 45, "#db5125", "FM"],
      [269, 204, 164, 101, -0.118, 6, "#859683", "250"],
      [93, 212, 122, 121, 0.055, 55, "#295d79", "◆"],
      [99, 344, 148, 86, -0.18, 10, "#30282e", "RIDE"],
      [242, 357, 94, 143, 0.063, 54, "#9b2223", "S"],
      [398, 334, 171, 118, 0.073, 7, "#302b2b", "16V"],
      [412, 445, 129, 71, -0.187, 11, "#276584", "KLR"],
      [192, 457, 199, 75, 0.05, 20, "#af6629", "ST4"],
    ]) {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, radius);
      g.strokeStyle = "#f5e8d6";
      g.lineWidth = 11;
      g.stroke();
      g.fillStyle = ink;
      g.fill();
      const size = Math.min(h * 0.65, (w * 1.25) / copy.length);
      text(copy, 0, size * 0.31, size, "#fcf3dc");
      g.restore();
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++)
        rect(j * 12 + 22, i * 18 + 423, 12, 18, (i + j) % 2 ? "#2b2c2c" : "#e9e0d1");
  });
  tile(1, "#0b1421", () => {
    // The graph and output strip are drawn by the live shader. Keep the
    // static screen art at the monitor's aspect ratio, even in the atlas.
    rect(0, 0, 512, 38, "#1a3243");
    rect(14, 45, 484, 201, "#070d19");
    rect(14, 252, 484, 21, "#080d12");
    for (let i = 0; i < 6; i++) rect(44, 56 + i * 31, 410, 1, "#172733");
    const label = (...args) => monitorLabel(g, ...args);
    label("SOUND LIGHTING", 25, 25, 29, "#a6dedb");
    label("FFT / 2048", 335, 24, 24, "#81a8bb");
    ["BASS", "BODY", "MIDS", "LEAD", "AIR", "SHINE"].forEach((key, i) => {
      label(key, 44 + i * 70.6, 232, 18, "#7499ba");
    });
    editor(g, "flow");
    rect(0, 486, 512, 26, "#214956");
    label("PYTHON", 22, 504, 21, "#92bfca");
    label("RASPBERRY PI 4", 305, 504, 21, "#9ac4bd");
  });
  tile(2, "#a49a88", () => {
    rect(11, 16, 490, 481, "#dbcda5");
    rect(22, 34, 468, 66, "#365894");
    text("GS · 84", 256, 335, 121, "#223349");
    rect(54, 389, 407, 32, "#914645");
  });
  tile(3, "#18191d", () => {
    rect(7, 16, 498, 478, "#d9a242");
    rect(16, 39, 480, 432, "#1c1b1b");
    text("CYCLE", 256, 312, 128, "#e8b64b");
    rect(54, 371, 404, 24, "#f2e8d3");
    rect(55, 98, 404, 20, "#f2e8d3");
  });
  tile(4, "#dbd5c2", () => {
    rect(0, 21, 512, 72, "#354365");
    rect(0, 107, 512, 137, "#a83d28");
    text("WORKS", 256, 201, 95, "#f4eac6");
    for (let i = 0; i < 7; i++) rect(73, 277 + i * 21, 214 + random() * 163, 8, "#2e3244");
    rect(0, 464, 512, 39, "#354365");
  });
  tile(5, "#131b27", () => {
    text("ENDURANCE", 255, 91, 69, "#eed0ad");
    rect(29, 116, 446, 8, "#a54938");
    for (let j = 0; j < 6; j++) rect(21, 160 + j * 37, 311 - j * 28, 25, "#b82b31");
    for (const x of [122, 364]) {
      g.strokeStyle = "#afb8b8";
      g.lineWidth = 7;
      g.beginPath();
      g.arc(x, 343, 72, 0, 2 * Math.PI);
      g.stroke();
    }
    text("24", 376, 293, 167, "#efe1cd");
    text("MOTOR CLUB", 256, 475, 38, "#a2a9a3");
  });
  tile(6, "#dcceb4", () => {
    rect(14, 17, 484, 83, "#2d455d");
    rect(23, 398, 464, 49, "#803934");
    text("ST4", 256, 332, 182, "#27374e");
  });
  tile(7, "#162024", () => {
    for (let i = 0; i < 17; i++) {
      g.save();
      g.translate(256, 250);
      g.rotate(0.369 * i);
      rect(0, -226, 11, 123, i % 2 ? "#ae7841" : "#d7cead");
      g.restore();
    }
    text("S", 256, 325, 212, "#f0bd57");
  });
  tile(8, "#111111", () => tourerMark(g));
  tile(9, "#07161d", () => {
    for (let i = 0; i < 28; i++) rect(0, 18 * i, 512, 5, "#0d2b31");
    text("FM", 64, 79, 42, "#e6b35c");
    text("STEREO", 386, 76, 36, "#72c7c9");
  });
  tile(10, "#ebe2c6", () => {
    for (let i = 0; i < 14; i++) rect(21, 49 + i * 32, 470, 3, "#8dabb5");
    rect(46, 0, 2, 512, "#bd8380");
    for (let j = 0; j < 7; j++) {
      const line = 91 + j * 32;
      g.strokeStyle = "#514b4d";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(73, line);
      for (let x = 0; x < 13 + (j % 4) * 4; x++) g.lineTo(73 + x * 14, line + random() * 12);
      g.stroke();
    }
    g.save();
    g.translate(366, 382);
    g.rotate(-0.22);
    g.strokeStyle = "#38547e";
    g.lineWidth = 7;
    g.strokeRect(-91, -53, 182, 101);
    g.beginPath();
    g.arc(-36, 1, 28, 0, Math.PI * 2);
    g.stroke();
    for (let x = 0; x < 5; x++) rect(12 + x * 13, -34, 5, 51, "#38547e");
    g.restore();
  });
  tile(11, "#242529", () => deskPrint(g));
  const map = new T.CanvasTexture(c);
  map.flipY = false;
  map.anisotropy = 4;
  return map;
}

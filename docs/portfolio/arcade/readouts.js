import { box, disc, drawing, luminous, plane } from "./parts.js";

// The simulated speed stays in metres per second, including in stored
// replays. Share one scale between the race, digital dashes and playback.
export function speedScale(saved, locale = "") {
  return {
    miles: typeof saved === "boolean" ? saved : /-(US|GB)($|-)/i.test(locale),
    get label() {
      return this.miles ? "mph" : "km/h";
    },
    get metreCount() {
      return this.miles ? 1609.344 : 1000;
    },
    speed(value) {
      return Math.round((Math.abs(value) * 3600) / this.metreCount);
    },
  };
}

// Mechanical trip register, warning lights and segmented gear repeater
// shared by the driver and rider views.
// Update only the narrow mechanical counter strip between the dial and
// the hand. Travel is part of the recorded sample, including on rewind.
export function counter(base, x, y, z) {
  const map = drawing(160, 42, () => {});
  plane(base, luminous(0xffffff, { map }), x, y, z, 0.043, 0.012);
  let prev = -1;
  return (p) => {
    const v = Math.floor(Math.abs(p.travel) / 160.9344);
    if (prev === v) return;
    prev = v;
    const g = map.image.getContext("2d");
    g.fillStyle = "#07090e";
    g.fillRect(0, 0, 160, 42);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 37px monospace";
    const str = String(v % 10000).padStart(4, "0");
    for (let i = 0; i < 4; i++) {
      const light = i === 3;
      g.fillStyle = light ? "#bbbda5" : "#141517";
      g.fillRect(4 + i * 39, 1, 34, 40);
      g.fillStyle = light ? "#131611" : "#e9e9dd";
      g.fillText(str.charAt(i), 21 + i * 39, 23);
    }
    map.needsUpdate = true;
  };
}

export function shiftLamp(base, m, x, y, z) {
  const lamp = luminous(0x343022);
  for (let i = -1; i <= 1; i++) disc(base, lamp, x + i * 0.013, y, z, 0.0045, 0.005, 14);
  return (value) => lamp.color.setHex(value > 0.929 ? 0xff4b1d : value > 0.77 ? 0xeeb72d : 0x343022);
}
export function gear(base, m, x, y, z, h) {
  const map = drawing(512, 80, (c, w, height) => {
    c.fillStyle = "#a5b68e";
    c.fillRect(0, 0, w, height);
    c.textBaseline = "middle";
    c.textAlign = "center";
    c.font = "bold 69px monospace";
    c.fillStyle = "#152017";
    [..."R123456N"].forEach((s, i) => c.fillText(s, i * 64 + 32, 42));
  });
  map.repeat.x = 1 / 8;
  box(base, m.rubber, x, y, z - 0.005, h * 0.89, h * 1.31, 0.009, 0.005);
  plane(base, luminous(0xffffff, { map }), x, y, z + 0.001, h * 0.697, h);
  return (p) => (map.offset.x = (p.speed < -0.075 ? 0 : p.gear) / 8);
}

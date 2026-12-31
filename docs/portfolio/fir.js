import { drawing } from "./arcade/parts.js";
const { sin, pow } = Math;

// The prints and the circuits share these trees. Fine branchlets run down
// the sides of each bough. The gaps between them survive the alpha test.
export function fir(
  random,
  green = ["#171d24", "#20242c", "#1b2b2e", "#243333", "#30403c", "#445240", "#5f633f"],
) {
  return drawing(320, 640, (g, w, h) => {
    const x = w * 0.5;
    g.fillStyle = "#302b2d";
    g.beginPath();
    g.moveTo(x - 5, h);
    g.lineTo(x, 16);
    g.lineTo(x + 6, h);
    g.fill();
    for (let j = 202; j >= 0; j--) {
      const fraction = (j + 1) / 211;
      const y = 7 + fraction * (483 + 11 * random());
      const s = j % 2 ? 1 : -1;
      const level = 0.91 + 0.15 * sin(j * 0.287);
      const l = (0.22 + 0.78 * random()) * (6 + 157 * pow(fraction, 0.822)) * level;
      const drop = l * (0.273 + random() * 0.476);
      const bend = 0.21 + 0.407 * random();
      const dy = drop * bend;
      g.strokeStyle = green[j % 4];
      g.lineWidth = 0.96 + l * 0.0125;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + l * s * 0.38, y + drop, l * s + x, y + drop - dy);
      g.stroke();
      const tone = random() > 0.828 ? 3 : random() < 0.611 ? 0 : 1;
      for (let k = 0; k < 18; k++) {
        const t = (k + 1) / 19;
        const px = x + l * s * t,
          py = y + drop * t * (2 - t) - dy * t * t;
        const wid = 0.74 + (1 - 0.59 * t) * l * 0.045;
        const len = wid * (1.68 + random() * 2.759);
        g.fillStyle = green[tone + ((random() * 4) | 0)];
        g.beginPath();
        g.moveTo(px - wid * s, py - 2);
        g.lineTo(px + s * (wid + 1), py - 3);
        g.lineTo(px + len * s, py + len * (0.98 + random() * 0.52));
        g.lineTo(px, py + wid);
        g.fill();
        g.strokeStyle = green[((j + k) % 3) + tone];
        g.lineWidth = 0.78 + random() * 1.34;
        g.beginPath();
        g.moveTo(px, py - 1.64);
        g.lineTo(px + len * s * 0.9, py + len * (1.226 + random() * 0.962));
        g.stroke();
      }
    }
    for (let i = 0; i < 39; i++) {
      g.strokeStyle = green[i % 5];
      g.lineWidth = 1.62;
      g.beginPath();
      g.moveTo(x, 5 + i * 1.8);
      g.lineTo(x + (i % 2 ? 1 : -1) * (2 + random() * 0.52 * i), 8 + i * 1.94);
      g.stroke();
    }
  });
}

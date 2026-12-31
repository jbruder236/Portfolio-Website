import { drawing, turn } from "./parts.js";

// The same numbered dials sit in the campsite bike and in the race.
export function klrFace(index, parked = true) {
  const speed = index === 1,
    tach = index === 0;
  const total = speed ? 12 : tach ? 10 : 2;
  return drawing(448, 448, (g) => {
    g.translate(224, 224);
    let face = g.createLinearGradient(-167, -128, 113, 157);
    face.addColorStop(0, "#3f403f");
    face.addColorStop(0.5, "#1b2023");
    face.addColorStop(1, "#111417");
    g.fillStyle = face;
    g.fillRect(-224, -224, 448, 448);
    g.lineWidth = 9;
    g.strokeStyle = "#716e64";
    g.beginPath();
    g.arc(0, 0, 217, 0, turn);
    g.stroke();
    const start = (speed || tach ? 0.75 : 1.14) * Math.PI;
    const range = (speed || tach ? 1.494 : 0.721) * Math.PI;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (tach) {
      g.strokeStyle = "#b83021";
      g.lineWidth = 55;
      g.beginPath();
      g.arc(0, 0, 177, start + 0.735 * range, start + range);
      g.stroke();
    }
    for (let i = 0; i <= total * 5; i++) {
      const angle = start + (range * i) / (total * 5);
      const long = i % 5 === 0;
      const x = Math.cos(angle),
        y = Math.sin(angle);
      g.lineWidth = long ? 4.4 : 2.34;
      g.strokeStyle = "#ebe7ce";
      g.beginPath();
      g.moveTo(201 * x, 201 * y);
      g.lineTo((long ? 181 : 191) * x, (long ? 181 : 191) * y);
      g.stroke();
      if (long) {
        g.font = "bold " + (speed ? 24 : tach ? 31 : 39) + "px Arial";
        g.fillStyle = "#ece8ce";
        g.fillText(speed ? String(i * 2) : tach ? String(i / 5) : ["C", "", "H"][i / 5], 156 * x, 156 * y);
      }
    }
    if (speed) {
      g.fillStyle = "#bab7a6";
      g.font = "16px Arial";
      for (let i = 20; i < 200; i += 20) {
        const a = start + (range * i) / (120 * 1.609344);
        g.fillText(String(i), 111 * Math.cos(a), 111 * Math.sin(a));
      }
      for (const [y, val] of [
        [-62, "043904"],
        [81, "0000"],
      ]) {
        if (!parked && y > 0) continue;
        for (let j = 0; j < val.length; j++) {
          const x = (j - (val.length - 1) * 0.5) * 25;
          g.fillStyle = "#090910";
          g.fillRect(x - 12, y - 17, 23, 35);
          g.fillStyle = "#efe6d7";
          g.font = "bold 27px monospace";
          g.fillText(val[j], x, y);
        }
      }
    }
    g.font = "bold " + (speed ? 27 : 19) + "px Arial";
    g.fillStyle = "#e9e4cc";
    g.fillText(speed ? "mph" : tach ? "x1000 r/min" : "TEMP", 0, speed ? 144 : 86);
    if (!parked) return;
    g.rotate(start);
    g.fillStyle = "#eb4535";
    g.beginPath();
    g.moveTo(-45, -7);
    g.lineTo(189, -2);
    g.lineTo(189, 2);
    g.lineTo(-45, 6);
    g.fill();
    g.fillStyle = "#23242b";
    g.beginPath();
    g.arc(0, 0, 18, 0, turn);
    g.fill();
  });
}

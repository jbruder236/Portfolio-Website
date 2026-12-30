import { paint, PI } from "../web/model.js";

// Use one continuous spread for the rotation table and set the pen
// alongside it, leaving the last column visible when the camera moves in.
export function notebook({ panel, rod }) {
  panel(0, 0.014, 0, 0.258, 0.18, paint.note, [-PI / 2, 0, 0]);
  rod([-0.108, 0.004, 0.118], [0.038, 0.004, 0.132], 0.006, 0x121322);
  rod([0.038, 0.004, 0.132], [0.058, 0.004, 0.134], 0.007, 0xc0c5c9);
}

export function paintWord(map, rows, result) {
  const ctx = map.image.getContext("2d");
  ctx.save();
  ctx.translate(1024, 1024);
  ctx.scale(1, 512 / 360);
  ctx.fillStyle = "#ece5cd";
  ctx.fillRect(0, 0, 512, 360);
  ctx.fillStyle = "#b4c4c7";
  for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 28 + 51, 512, 1.5);
  ctx.fillStyle = "#b79b86";
  ctx.fillRect(254, 0, 4, 360);
  ctx.fillStyle = "#a32d20";
  ctx.font = "bold 22px monospace";
  ctx.fillText("01 / ROTATIONS", 18, 39);
  ctx.fillText("02 / LAST COLUMN", 275, 39);
  ctx.fillStyle = "#1c294a";
  ctx.font = "bold 24px monospace";
  rows.forEach((row, i) => {
    ctx.fillStyle = "#1c294a";
    ctx.fillText(row.slice(0, -1), 32, i * 28 + 73);
    ctx.fillStyle = "#ad2214";
    ctx.fillText(row.at(-1), 32 + ctx.measureText(row.slice(0, -1)).width, i * 28 + 73);
  });
  ctx.fillStyle = "#173266";
  ctx.font = "bold 30px monospace";
  ctx.fillText(result, 284, 185);
  ctx.strokeStyle = "#992622";
  ctx.lineWidth = 3;
  ctx.strokeRect(275, 149, 214, 54);
  ctx.restore();
  map.needsUpdate = true;
}

// Paint the arcade project onto the curved glass of the existing bench CRT.
// This tile is part of the room's emissive pass, so it casts a little bloom.
export function paintArcade(map, steering) {
  const ctx = map.image.getContext("2d");
  ctx.save();
  ctx.translate(512, 1024);
  ctx.scale(4, 512 / 96);
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 52);
  sky.addColorStop(0, "#120b47");
  sky.addColorStop(0.56, "#a436ad");
  sky.addColorStop(1, "#ff8547");
  rect(0, 0, 128, 96, sky);
  for (let i = 0; i < 37; i++) rect((i * 83) % 128, (i * 61) % 26, 1, 1, "#fff3f2");
  for (let i = -19; i < 20; i++) {
    const r = Math.round(Math.sqrt(400 - i * i));
    if (i < 0 || i % 4) rect(64 - r, 30 + i, 2 * r, 1, i < 0 ? "#ffe49a" : "#ff6b42");
  }
  for (let x = 0; x < 128; x++) {
    const h = Math.round(5 + (1 + Math.sin(x * 0.23)) * Math.abs(x - 64) * 0.15);
    rect(x, 51 - h, 1, h, "#291752");
  }
  rect(0, 51, 128, 45, "#5e227d");
  for (let i = 0; i < 45; i++) {
    const r = 4 + i * 1.56;
    rect(0, 51 + i, 128, 1, i % 6 === 0 ? "#fc5cbb" : "#4d2469");
    rect(63 - r, 51 + i, 2 * r + 2, 1, "#81ebff");
    rect(64 - r, 51 + i, 2 * r, 1, "#18152e");
    if (i % 9 < 5) rect(63, 51 + i, 2, 1, "#f6bc53");
  }
  ctx.translate(Math.round(steering * 0.21), 0);
  rect(43, 69, 42, 14, "#110f21");
  rect(49, 63, 30, 12, "#f42f4f");
  rect(51, 65, 26, 6, "#251635");
  rect(44, 71, 40, 9, "#dd1840");
  rect(44, 71, 40, 2, "#ff8861");
  for (const x of [46, 71]) rect(x, 74, 11, 3, "#ffe6a6");
  ctx.translate(-Math.round(steering * 0.21), 0);
  for (let i = 0; i < 96; i += 2) rect(0, i, 128, 0.55, "#03031275");
  ctx.restore();
  map.needsUpdate = true;
}

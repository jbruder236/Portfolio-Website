import { paint, PI } from "../web/model.js";

// Use one continuous spread for the rotation table and set the pen
// alongside it, leaving the last column visible when the camera moves in.
export function notebook({ panel, rod, box, ring, oval }) {
  panel(0, 0.014, 0, 0.258, 0.18, paint.note, [-PI / 2, 0, 0], 0xffffff, "book");
  // Sawn edges, binding thread and a folded index tab sit above the sleeve.
  box(0.14, 0.009, -0.043, 0.028, 0.0007, 0.03, 0xcd5125, paint.paper);
  box(-0.132, 0.009, 0.013, 0.038, 0.0007, 0.03, 0x658ca0, paint.paper);
  for (const side of [-1, 1]) {
    for (const y of [0.004, 0.006, 0.01]) {
      box(0.1411 * side, y, 0, 0.0004, 0.00035, 0.198, 0x926549, paint.paper);
      box(0, y, 0.1006 * side, 0.281, 0.00035, 0.0004, 0x926549, paint.paper);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.018;
    ring(0, 0.011, z, 0.006, 0.0009, 0x816039, paint.metal, [], PI, 12);
    for (const x of [-0.005, 0.005]) oval(x, 0.014, z, 0.0025, 0.0004, 0.0025, 0x725c42);
  }
  const ink = 0x153e51,
    chrome = 0xd6d5c8;
  const tip = (x, h = 0) => [x, h, 0.131 + x * 0.137];
  rod(tip(-0.114), tip(0.014), 0.0058, ink, paint.lacquer, 20);
  for (const x of [-0.113, -0.085, -0.081, 0.014, 0.042])
    rod(tip(x), tip(x + 0.002), 0.0062, chrome, paint.metal, 16);
  rod(tip(-0.119), tip(-0.114), 0.0043, chrome, paint.metal);
  rod(tip(-0.109, 0.006), tip(-0.107, 0.009), 0.0017, chrome, paint.metal);
  rod(tip(-0.107, 0.009), tip(-0.074, 0.008), 0.0015, chrome, paint.metal);
  rod(tip(0.014), tip(0.043), 0.0059, 0x282732, paint.rubber);
  for (let i = 0; i < 6; i++) {
    const x = 0.02 + 0.003 * i;
    rod(tip(x), tip(x + 0.001), 0.006, 0x51505a, paint.rubber);
  }
  for (let j = 0; j < 7; j++) {
    const x = 0.043 + j * 0.0018;
    rod(tip(x), tip(x + 0.00186), 0.0058 - j * 0.00078, chrome, paint.metal, 16);
  }
  rod(tip(0.055), tip(0.058), 0.00063, 0x23212c, paint.metal);
}

export function paintWord(map, { rows, result, ranks, codes, bits, restored }, step = 0) {
  const ctx = map.image.getContext("2d");
  ctx.save();
  ctx.translate(1024, 1024);
  ctx.scale(1, 512 / 360);
  drawSpread(ctx, { rows, result, ranks, codes, bits, restored }, step);
  ctx.restore();
  map.needsUpdate = true;
}

// The small atlas version stays on the desk between visits. During a
// close-up, the two sides of the turning leaf use the same drawing code.
export function drawSpread(
  ctx,
  { rows, result, ranks, codes, bits, restored },
  step,
  trace = null,
  live = false,
) {
  const page = ctx.createLinearGradient(0, 0, 512, 0);
  for (const [pos, tone] of [
    [0, "#efe9cd"],
    [0.44, "#f6efda"],
    [0.5, "#c4aa7f"],
    [0.56, "#f9f0d7"],
    [1, "#f0e5c6"],
  ])
    page.addColorStop(pos, tone);
  ctx.fillStyle = page;
  ctx.fillRect(0, 0, 512, 360);
  ctx.fillStyle = "#abbfcc";
  for (let i = 0; i < 11; i++) ctx.fillRect(0, i * 28 + 51, 512, 1.4);
  const dark = "#142d5a",
    pen = "#a13322";
  // Individual strokes leave a little ink outside the printed letters.
  function swipe(x, y, w, h = 23) {
    ctx.fillStyle = "#3ed6bda6";
    ctx.beginPath();
    ctx.moveTo(x - 3, y - h * 0.78);
    ctx.lineTo(x + w + 2, y - h * 0.84);
    ctx.lineTo(x + w + 4, y + h * 0.14);
    ctx.lineTo(x - 2, y + h * 0.2);
    ctx.fill();
  }
  function line(value, x, y, size = 23, color = dark) {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px monospace";
    ctx.fillText(value, x, y);
  }
  function heading(left, right) {
    line(left, 16, 38, 21, pen);
    line(right, 280, 38, 21, pen);
  }
  function mark(value, y = 178, size = 27, letter = -1) {
    ctx.strokeStyle = pen;
    ctx.lineWidth = 3;
    ctx.strokeRect(277, y - 35, 218, 48);
    if (letter >= 0 && letter < value.length) swipe(290 + letter * size * 0.602, y, size * 0.602, size);
    line(value, 290, y, size, dark);
  }
  if (!restored) {
    heading("01 / ROTATIONS", "LAST COLUMN");
    line("WRITE A WORD", 28, 125, 22, pen);
    line("A TO Z", 28, 164);
    line("UP TO 9", 28, 205);
    mark("…");
    return;
  }
  if (step === 0) {
    heading("01 / ROTATIONS", "LAST COLUMN");
    rows.forEach((row, i) => {
      if (trace?.index === i) swipe(29, 73 + i * 28, 12 + row.length * 13.85);
      line(row.slice(0, -1), 33, 73 + i * 28);
      line(row.at(-1), 33 + ctx.measureText(row.slice(0, -1)).width, 73 + i * 28, 23, pen);
    });
    mark(result, 178, 27, trace?.index);
    line("$ = END", 290, 238, 19, pen);
    if (live && restored)
      line(trace ? "ROW " + (trace.index + 1) + " → " + trace.symbol : "TAP A ROW", 290, 285, 21);
  } else if (step === 1) {
    heading("02 / MOVE FRONT", "LIST POSITION");
    let n = 0;
    ranks.forEach((rank, i) => {
      if (trace?.index === i) swipe(30, 73 + i * 28, 166);
      line(result[i] + "  →  " + String(rank).padStart(2, " "), 35, 73 + i * 28, 23, rank === 0 ? pen : dark);
      n += rank === 0;
    });
    line(trace ? "SYMBOL  " + trace.symbol : "REPEATS", 290, 92, 20, pen);
    line("↓", 315, 123);
    mark("RANK " + (trace?.rank ?? 0), 168);
    line(n + " ZERO" + (n === 1 ? "" : "S"), 290, 238, 22, pen);
    if (live && restored && !trace) line("TAP A ROW", 290, 285, 21);
  } else if (step === 2) {
    heading("03 / HUFFMAN", "PAYLOAD");
    let n = 0;
    for (const [value, code] of codes) {
      if (trace?.rank === value) swipe(15, 70 + n * 26, 184);
      line(
        (value === 17 ? "END" : String(value).padStart(3, " ")) + " → " + code,
        16,
        70 + n++ * 26,
        22,
        value === 17 ? pen : dark,
      );
    }
    if (trace) {
      for (let i = trace.offset; i < trace.offset + trace.code.length; i++)
        swipe(290 + (i % 8) * 15.65, 85 + Math.floor(i / 8) * 29, 15.65, 26);
      line(trace.symbol + " → " + trace.code, 290, 236, 22, pen);
    }
    bits.match(/.{1,8}/g).forEach((byte, i) => line(byte, 290, 85 + i * 29, 26));
    mark(bits.length + " BITS", 285, 26);
  } else {
    heading("04 / DECODE", "RESTORED");
    line("UNPACK", 23, 89, 21, pen);
    line(bits.length + " BITS", 23, 126);
    line("↓", 50, 160);
    line("UNDO RANKS", 23, 198, 21, pen);
    if (trace) swipe(23 + trace.index * 13.85, 235, 13.85);
    line(result, 23, 235);
    line("↓", 50, 269);
    line("UNDO SORT", 23, 307, 21, pen);
    mark(restored, 178, 27, trace?.origin);
    if (trace) line(trace.symbol === "$" ? "DROP $" : "LETTER " + (trace.origin + 1), 290, 102, 20, pen);
    line("EXACT MATCH", 290, 241, 21, pen);
  }
  if (live && restored) {
    const next = ["RANK", "PACK", "UNPACK", "SORT"][step];
    line(next + " →", 474 - 13 * next.length, 339, 20, pen);
    ctx.fillStyle = "#cda673";
    ctx.beginPath();
    ctx.moveTo(484, 360);
    ctx.lineTo(512, 332);
    ctx.lineTo(512, 360);
    ctx.fill();
    ctx.fillStyle = "#fff8e7";
    ctx.beginPath();
    ctx.moveTo(484, 360);
    ctx.lineTo(484, 332);
    ctx.lineTo(512, 332);
    ctx.fill();
  }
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

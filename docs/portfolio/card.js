// QR Model 2, version 2-M, for the canonical URL https://jamesbruder.com/.
// One bit per module. The quiet zone is blank stock, with no analytics URL.
const stamp = [
  0x1fdec7f, 0x1057841, 0x1750e5d, 0x174b95d, 0x175d15d, 0x104c841, 0x1fd557f, 0xfd00, 0x13fb297, 0x1a14e3e,
  0x4fbac9, 0x9a135f, 0x2d7261, 0x12a4f12, 0x1f7f39f, 0x12923ed, 0x1371bf6, 0x1b916, 0x1fd7151, 0x1051b11,
  0x175d7f0, 0x1755ec3, 0x174229f, 0x104c677, 0x1fd1549,
];
export function printCard() {
  const paper = document.createElement("canvas");
  paper.width = 1440;
  paper.height = 792;
  const g = paper.getContext("2d");
  const ink = "#15151d",
    orange = "#f06426";
  g.fillStyle = "#fff8ea";
  g.fillRect(0, 0, paper.width, paper.height);
  // Keep the type opaque over the very fine flecks in the letterpress stock.
  let state = 291;
  function rand() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  for (let i = 0; i < 39000; i++) {
    g.fillStyle = i % 2 ? "#a3674116" : "#ffffff7a";
    g.fillRect(rand() * 1440, rand() * 792, 1.7, 1.5);
  }
  g.fillStyle = ink;
  g.font = "italic 950 95px DM, sans-serif";
  g.fillText("JB", 77, 132);
  g.fillStyle = orange;
  g.fillRect(190, 113, 19, 19);
  g.fillStyle = ink;
  g.fillRect(81, 185, 1278, 4);
  // The six rising and falling bars are the same motif as the audio control.
  g.fillStyle = orange;
  for (let i = 0; i < 6; i++) {
    const h = [23, 46, 75, 40, 61, 18][i];
    g.fillRect(1233 + 23 * i, 100 - h / 2, 10, h);
  }
  g.fillStyle = ink;
  g.font = "700 123px Space, sans-serif";
  g.letterSpacing = "-5px";
  g.fillText("James Bruder", 73, 372, 772);
  const dot = Math.min(772, g.measureText("James Bruder").width);
  g.fillStyle = orange;
  g.beginPath();
  g.arc(91 + dot, 360, 13, 0, Math.PI * 2);
  g.fill();
  g.letterSpacing = "5px";
  g.fillStyle = "#a23c11";
  g.font = "820 43px DM, sans-serif";
  g.fillText("SOFTWARE ENGINEER", 82, 458, 774);
  g.letterSpacing = "0px";
  g.fillStyle = ink;
  g.font = "620 58px DM, sans-serif";
  g.fillText(document.querySelector('#contact a[href^="mailto:"]').textContent.trim(), 80, 620, 788);
  g.fillText("jamesbruder.com", 80, 696);
  stamp.forEach((row, y) => {
    for (let x = 0; x < 25; x++) if (row & (1 << (24 - x))) g.fillRect(949 + x * 16, 288 + y * 16, 16, 16);
  });
  g.fillStyle = orange;
  g.fillRect(0, 770, 1440, 22);
  return paper;
}

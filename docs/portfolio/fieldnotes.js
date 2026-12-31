import { encodeWord } from "./examples.js";

// The input represents the measured arrival spread. The illustrative
// sequence underneath follows one ordered connection. A late delivery
// can hold the messages behind it until they arrive in a cluster.
export function timing(spread) {
  const delay = Math.max(17, Math.min(83, spread + 4));
  let previous = -1;
  const frames = [0, 0.06, 0.12, 1, 0.48, 0.1, 0.05, 0.03, 0.19, 0.64, 0.07, 0.04, 0.21, 0.07, 0.1, 0].map(
    (fraction, i) => {
      const sent = (i * 1000) / 60;
      const arrival = Math.max(previous + 2, sent + spread * fraction);
      previous = arrival;
      return { arrival, due: sent + delay };
    },
  );
  return { delay, frames };
}

// Match the integer assignment and both map() calls in arcade.ino.
// The displayed output is in the sketch's ±350 XInput calibration units.
export function steering(raw) {
  const mapped = Math.trunc((raw * 1000) / 1023) - 500;
  const adjusted = Math.trunc(mapped - 12.5);
  const stick =
    adjusted < 0 ? Math.trunc(((adjusted + 500) * 440) / 500) - 500 : Math.trunc((adjusted * 440) / 500) + 60;
  return Math.max(-350, Math.min(350, stick));
}

const $ = (selector) => document.querySelector(selector);
function line(x1, y1, x2, y2, stroke, opacity = 1, width = 1) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" opacity="${opacity}" stroke-width="${width}"/>`;
}
function text(x, y, words) {
  return `<text x="${x}" y="${y}">${words}</text>`;
}
const cream = "#faebce",
  orange = "#ff8046",
  green = "#7be1cd",
  red = "#ff6563";
function plotTiming() {
  const spread = $("#spread").valueAsNumber;
  const { delay, frames } = timing(spread);
  $("#delay").textContent = delay + " ms buffer";
  $("#network").textContent = spread + " ms";
  $("#spread").setAttribute("aria-valuetext", spread + " milliseconds");
  let paths = text(1, 26, "In") + text(1, 84, "Due");
  let bars = "";
  let missed = 0;
  for (let i = 0; i <= 20; i++) {
    const x = 47 + i * 18.5;
    paths += line(x, 4, x, 94, cream, i % 5 === 0 ? 0.21 : 0.092);
  }
  for (const { arrival, due } of frames) {
    const late = arrival > due;
    if (late) missed++;
    const a = 47 + arrival * 1.11;
    const b = 47 + due * 1.11;
    paths += line(a, 31, b, 66, late ? red : cream, late ? 0.9 : 0.4, 1.4);
    bars += line(a, 11, a, 31, late ? red : orange, 1, 3);
    bars += line(b, 66, b, 86, late ? red : green, 1, 4);
  }
  $("#timeline").innerHTML = paths + bars;
  $("#punctual").textContent = missed
    ? missed + " of 16 updates arrived late."
    : "All 16 updates arrived on time.";
}

function plotSteering() {
  const raw = $("#wheel-reading").valueAsNumber;
  const stick = steering(raw);
  const norm = stick / 350;
  const amount = Math.round(Math.abs(norm) * 100);
  $("#analog").textContent = raw;
  $("#stick").textContent = (stick > 0 ? "+" : "") + stick + " / 350";
  $("#wheel-reading").setAttribute(
    "aria-valuetext",
    raw + ", " + amount + " percent " + (norm > 0 ? "right" : "left"),
  );
  const x = (n) => 9 + Math.round((n / 1023) * 2870) / 10;
  const y = (v) => 57 - v / 8;
  let shape = "";
  for (let i = 0; i < 9; i++)
    shape += line(x((i * 1023) / 8), 5, x((i * 1023) / 8), 109, cream, i === 4 ? 0.45 : 0.13);
  for (let i = -2; i <= 2; i++) shape += line(4, 57 + i * 22, 302, 57 + i * 22, cream, i === 0 ? 0.47 : 0.15);
  const points = [];
  for (let i = 0; i <= 1023; i++) {
    if (i % 8 === 0 || i === 1023 || (i > 518 && i < 531)) points.push(x(i) + "," + y(steering(i)));
  }
  shape += '<polyline stroke="' + orange + '" stroke-width="3" points="' + points.join(" ") + '"/>';
  shape += line(x(raw), 5, x(raw), 109, green, 0.9, 1.8);
  shape += `<circle cx="${x(raw)}" cy="${y(stick)}" r="5.5" fill="${green}" stroke="#112229" stroke-width="2"/>
    <g transform="translate(372 57) rotate(${norm * 118})" stroke="${cream}">
      <circle r="43" stroke-width="6"/><path stroke-width="6" d="M-41 -6L0 0 41 -6M0 0V41"/>
      <circle r="11" fill="#15252a" stroke-width="4"/><path d="M-4 -43 H4" stroke="${orange}" stroke-width="8"/>
    </g>`;
  $("#transfer").innerHTML = shape;
  $("#wheel-note").textContent =
    amount + "% " + (norm > 0 ? "right" : "left") + " on the controller’s left stick.";
}

function plotBits() {
  const field = $("#try-word");
  const word = field.value
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 9);
  if (field.value !== word) field.value = word;
  const { bits, restored } = encodeWord(word);
  const original = word.length * 8;
  const packed = word.length ? bits.length : 0;
  $("#payload").textContent = original + " → " + packed + " bits";
  let plot = text(1, 31, "Input") + text(1, 80, "Coded");
  for (let n = 0; n < 72; n++) {
    const x = 72 + 4.35 * n + Math.floor(n / 8) * 4.1;
    plot += line(x, 11, x, 39, cream, n < original ? 1 : 0.12, 3.1);
    plot += line(x, 60, x, 88, orange, n < packed ? 1 : 0.12, 3.1);
  }
  $("#bit-count").innerHTML = plot;
  $("#restored").textContent = word
    ? "Decoded back to " + restored + " · " + (word === restored ? "Exact match" : "Mismatch")
    : "Type up to nine letters.";
}

export function fieldNotes() {
  const dialog = $("#field-notes");
  const pages = [...dialog.querySelectorAll("article")];
  const projectNames = {
    lights: "Sound Lighting",
    arcade: "Arcade Conversion",
    compression: "M-SEC Compression",
  };
  const key = () => pages.find((p) => location.hash === "#" + p.dataset.notes + "/notes")?.dataset.notes;
  let oldTitle;
  function show(name) {
    if (!name) {
      if (dialog.open) {
        dialog.close();
        document.title = oldTitle;
      }
      return;
    }
    for (const [i, p] of pages.entries()) {
      p.hidden = p.dataset.notes !== name;
      if (!p.hidden) $("#folio").textContent = "0" + (i + 1) + " / Build notes";
    }
    $("#notebook-title").textContent = projectNames[name];
    if (!dialog.open) {
      oldTitle = document.title;
      dialog.showModal();
    }
    document.title = projectNames[name] + " · Build notes · James Bruder";
    if (name === "compression") {
      $("#try-word").value = $("#word").value || "BANANA";
      plotBits();
    } else if (name === "arcade") plotSteering();
    else plotTiming();
    dialog.scrollTop = 0;
  }
  function back() {
    const name = key();
    if (!name) return;
    if (history.state?.fromProject === name) history.back();
    else location.replace("#" + name);
  }
  $("#spread").oninput = plotTiming;
  $("#wheel-reading").oninput = plotSteering;
  $("#try-word").oninput = plotBits;
  $("#try-word").onfocus = (e) => e.target.select();
  $("#try-word").onkeydown = (e) => {
    if (e.key === "Enter") e.target.blur();
  };
  $("#close-notes").onclick = back;
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    back();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) back();
  });
  return {
    key,
    show,
    get open() {
      return dialog.open;
    },
  };
}

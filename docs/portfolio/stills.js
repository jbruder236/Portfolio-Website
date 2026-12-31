import { drawSpread } from "./bench.js";
import { readPages } from "./pages.js";
import { printCard } from "./card.js";

const $ = (selector) => document.querySelector(selector);

// Proportions of each 3:2 still to fit between the header and the text.
// The bench and the walls continue into the bleed around the subject.
const crop = {
  controller: [0.705, 0.69],
  notebook: [0.716, 0.78],
  motorcycle: [0.69, 0.745],
  assembled: [0.69, 0.745],
  mail: [0.66, 0.61],
  shell: [0.56, 0.91],
  controls: [0.772, 0.84],
  pedals: [0.822, 0.997],
  rear: [0.684, 0.977],
};

function board(g, { colors, probe }) {
  // The diffuser softens the center of each square but leaves a dark
  // channel between rows. The meter displays the raw transmitted RGB.
  g.fillStyle = "#141821";
  g.fillRect(0, 0, 400, 400);
  colors.forEach((ink, i) => {
    const x = (i % 10) * 40,
      y = Math.floor(i / 10) * 40;
    const selected = probe === i;
    g.globalAlpha = probe < 0 || selected ? 1 : 0.64;
    g.fillStyle = ink;
    g.fillRect(x + 5, y + 5, 30, 30);
    g.fillStyle = "#ebded841";
    g.fillRect(x + 5, y + 5, 30, 30);
    g.fillStyle = "#ffffff25";
    g.fillRect(x + 9, y + 9, 22, 22);
    g.fillStyle = ink + "58";
    g.fillRect(x, y, 40, 40);
    if (selected) {
      g.strokeStyle = "#000";
      g.lineWidth = 6;
      g.strokeRect(x + 6, y + 6, 28, 28);
      g.strokeStyle = "#fff";
      g.lineWidth = 4;
      g.strokeRect(x + 3, y + 3, 34, 34);
    }
  });
  g.globalAlpha = 1;
}

function sheet(name, width, height, label) {
  const element = document.createElement("canvas");
  element.className = name;
  element.tabIndex = 0;
  element.setAttribute("aria-label", label);
  element.width = width;
  element.height = height;
  return element;
}

export function stills({ mixer, mark, sound, overview }) {
  const body = document.body;
  const area = $(".stage");
  const header = $("header");
  const frame = document.createElement("div");
  frame.className = "still";
  frame.hidden = true;
  area.append(frame);
  const fit = $("#bodywork");
  const main = $("#part-story");
  const choices = [...document.querySelectorAll(".assembly [data-part]")];
  const captions = {
    shell: overview,
    controls:
      "I mapped the wheel to the left stick and corrected the center in code. The shifter closes a switch in each direction.",
    pedals:
      "Each pedal has its own sensor. I mapped them to separate triggers, so the PC can read brake and throttle at the same time.",
    rear: "The PC sits in the white case. I wired the controls to the Arduino on the right so one USB cable carries every input.",
  };
  let page, kind, section, open, card;
  const enabled = (key) => page === key && body.classList.contains("static");

  function layout() {
    if (!kind) return;
    const box = section.getBoundingClientRect();
    const w = area.clientWidth,
      h = area.clientHeight;
    const top = header.getBoundingClientRect().bottom + 3;
    const left = w <= h ? 0 : box.right + 6;
    const right = w <= h ? w : w * 0.98;
    const bottom = w <= h ? box.top - 2 : h - top * 0.46;
    const [width, height] = crop[kind];
    const size = Math.min((right - left) / width, ((bottom - top) * 1.5) / height, 1944);
    area.style.setProperty("--study-edge", (w <= h ? box.top : box.right) + "px");
    frame.style.left = (left + right) / 2 + "px";
    frame.style.top = (top + bottom) / 2 + "px";
    frame.style.width = Math.max(size, 0) + "px";
  }
  const resize = new ResizeObserver(layout);
  function photo(id) {
    kind = id;
    const path = id === "shell" ? "./arcade/fallback.webp" : "./stills/" + id + ".webp";
    area.style.setProperty("--still", "url(" + new URL(path, import.meta.url).href + ")");
    layout();
  }

  // The glass is 100 mm square on a 420 by 280 mm field, offset
  // 61 mm right and 1.1 mm down. See tools/closeups.js.
  const grid = sheet(
    "pixels",
    400,
    400,
    "LED controller. Tap a square or use the arrow keys to read its color.",
  );
  const leds = grid.getContext("2d");
  const resetProbe = mixer.connect(
    grid,
    () => enabled("lights"),
    (e) => {
      const r = grid.getBoundingClientRect();
      const x = Math.floor((10 * (e.clientX - r.left)) / r.width);
      const y = Math.floor((10 * (e.clientY - r.top)) / r.height);
      return x < 0 || x > 9 || y < 0 || y > 9 ? -1 : x + y * 10;
    },
  );

  const paper = sheet("spread", 1024, 720, "");
  const pen = paper.getContext("2d");
  pen.scale(2, 2);
  const reader = readPages({
    canvas: paper,
    sound,
    mark,
    enabled: () => enabled("compression"),
    point(e) {
      const r = paper.getBoundingClientRect();
      return { x: (512 * (e.clientX - r.left)) / r.width, y: (360 * (e.clientY - r.top)) / r.height };
    },
    paint(example, step, selection) {
      drawSpread(pen, example, step, selection, true);
      // The overhead ink layer also covers the metal binding.
      pen.save();
      pen.lineCap = "round";
      for (let y = 36; y <= 324; y += 36) {
        for (const x of [245, 267]) {
          pen.fillStyle = "#624027";
          pen.beginPath();
          pen.arc(x, y, 3.7, 0, 2 * Math.PI);
          pen.fill();
        }
        for (const [offset, width, color] of [
          [2, 5, "#59331d55"],
          [0, 3.5, "#624622"],
          [-0.6, 1.4, "#ffd982"],
        ]) {
          pen.strokeStyle = color;
          pen.lineWidth = width;
          pen.beginPath();
          pen.moveTo(245, y + offset);
          pen.lineTo(267, y + offset);
          pen.stroke();
        }
      }
      pen.restore();
    },
  });

  function inspect(id) {
    main.textContent = captions[id];
    for (const btn of choices) btn.setAttribute("aria-pressed", String(btn.dataset.part === id));
    frame.setAttribute("aria-label", choices.find((btn) => btn.dataset.part === id).textContent);
    photo(id);
  }
  for (const button of choices) {
    button.addEventListener("click", () => {
      if (enabled("arcade")) inspect(button.dataset.part);
    });
  }
  function bike() {
    if (enabled("about")) photo(fit.getAttribute("aria-pressed") === "true" ? "assembled" : "motorcycle");
  }
  frame.onclick = (e) => {
    if (!enabled("about")) return;
    const r = frame.getBoundingClientRect();
    if (
      Math.abs((e.clientX - r.left) / r.width - 0.5) < 0.31 &&
      Math.abs((e.clientY - r.top) / r.height - 0.5) < 0.32
    )
      fit.click();
  };

  const letter = document.createElement("button");
  letter.className = "still-mail";
  letter.append($("#letter .pin").cloneNode(true));
  function showCard(value) {
    open = value;
    letter.setAttribute("aria-expanded", String(open));
    letter.setAttribute("aria-label", open ? "Put business card back" : "View business card");
    if (open && !card) {
      card = printCard();
      card.setAttribute("aria-hidden", "true");
      letter.prepend(card);
    }
    if (card) card.hidden = !open;
  }
  letter.onclick = () => {
    showCard(!open);
    sound.paper(open ? 1 : -1);
  };

  function hide() {
    const state = page === "arcade" ? { part: kind } : page === "contact" ? { card: open } : null;
    resetProbe();
    reader.reset();
    resize.disconnect();
    frame.hidden = true;
    frame.replaceChildren();
    frame.removeAttribute("role");
    frame.removeAttribute("aria-label");
    area.style.removeProperty("--still");
    area.style.removeProperty("--study-edge");
    body.classList.remove("studying");
    page = kind = section = null;
    return state;
  }
  return {
    hide,
    bike,
    dismiss() {
      if (!enabled("contact") || !open) return false;
      letter.click();
      return true;
    },
    write(example, stage, selection) {
      if (enabled("compression")) reader.write(example, stage, selection);
    },
    select(key, example, stage, selection) {
      hide();
      if (!["lights", "arcade", "compression", "about", "contact"].includes(key)) return;
      page = key;
      section = document.getElementById(key);
      frame.hidden = false;
      body.classList.add("studying");
      if (key === "lights") {
        frame.append(grid);
        photo("controller");
        mixer.fallback((data) => board(leds, data));
      } else if (key === "compression") {
        frame.append(paper);
        paper.setAttribute("aria-label", $("#garage").getAttribute("aria-label"));
        reader.write(example, stage, selection, true);
        photo("notebook");
      } else if (key === "arcade") {
        frame.setAttribute("role", "img");
        inspect(choices.find((btn) => btn.getAttribute("aria-pressed") === "true").dataset.part);
      } else if (key === "about") {
        fit.hidden = false;
        bike();
      } else {
        frame.append(letter);
        showCard($("#letter").getAttribute("aria-expanded") === "true");
        photo("mail");
      }
      for (const el of [section, header, area]) resize.observe(el);
    },
  };
}

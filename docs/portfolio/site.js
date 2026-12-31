import { fieldNotes } from "./fieldnotes.js";
import { openPrint, tripKey } from "./road/journal.js";
import { encodeWord, traceByte } from "./examples.js";
import { describe, outsideKey } from "./outside/notes.js";
import { setupSound } from "./audio.js";
import { createMixer } from "./mixer.js";

const $ = (selector) => document.querySelector(selector);
const body = document.body;
const sections = [...document.querySelectorAll("main section")];
const sound = setupSound($("#sound"));
const canvas = $("#garage"),
  menu = $("#index");
// These four surfaces use pointer events for taps, drags and pinches. A
// browser fling on a non-scrolling canvas can otherwise consume the
// next tap (even on a different button). Leave native controls alone.
function takeGesture(event) {
  if (event.cancelable && body.matches(".ready:not(.static)")) event.preventDefault();
}
for (const surface of [canvas, $(".pins"), $("#yard-pins"), $("#road-pins")]) {
  surface.addEventListener("touchstart", takeGesture, { passive: false });
}
const closeMenu = () => menu.close();
let page,
  scene,
  views,
  game,
  launching = false,
  inspecting = false,
  retryGame = false,
  launchId = 0;
const drives = new Map([
  ["#arcade/drive", { back: "#arcade" }],
  ["#arcade/drive/300zx", { back: "#driveway/300zx", vehicle: "z31" }],
  ["#arcade/drive/gs", { back: "#about", vehicle: "gs" }],
  ["#arcade/drive/st4", { back: "#home", vehicle: "st4" }],
]);
const isDrive = (hash = location.hash) => drives.has(hash);

const overview = $("#part-story").textContent.trim();
const fit = $("#bodywork");
fit.onclick = () => {
  if (page !== "about") return;
  const fitted = fit.getAttribute("aria-pressed") !== "true";
  fit.setAttribute("aria-pressed", String(fitted));
  fit.querySelector("span").textContent = fitted ? "Show frame" : "Fit bodywork";
  fit.setAttribute(
    "aria-label",
    fitted ? "Show frame of the Suzuki GS1150ES" : "Fit bodywork to the Suzuki GS1150ES",
  );
  $("#ride-gs").hidden = !fitted;
  if (scene) scene.fitBodywork(fitted);
  else sound.mechanical();
  views?.bike();
};

const notes = fieldNotes();
const mixer = createMixer(sound, () => scene?.light());
$("#menu").onclick = () => menu.showModal();
$("#dismiss").onclick = closeMenu;
menu.addEventListener("click", (e) => {
  if (e.target === menu && e.clientX < menu.getBoundingClientRect().left) closeMenu();
});
function setFull(value) {
  body.classList.toggle("full", value);
  $("#inspect-full").setAttribute("aria-label", value ? "Collapse cabinet" : "Expand cabinet");
  $("#inspect-full use").setAttribute("href", value ? "#shrink" : "#expand");
}
$("#inspect-full").onclick = () => {
  setFull(!body.classList.contains("full"));
  scene?.reframe();
};
const full = $("#fullscreen");
if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  full.hidden = false;
  full.onclick = async () => {
    closeMenu();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      full.hidden = true;
    }
  };
  document.addEventListener("fullscreenchange", () => {
    const on = !!document.fullscreenElement;
    full.querySelector("span").textContent = on ? "Exit full screen" : "Full screen";
    full.querySelector("use").setAttribute("href", on ? "#shrink" : "#expand");
  });
}

// Keep bookmarks to the previous portfolio useful after the move.
const oldSections = new Map([
  ["#resume", "#about"],
  ["#skills", "#projects"],
  ["#interests", "#road"],
]);
function navigate(recenter = false) {
  const destination = oldSections.get(location.hash);
  if (destination) history.replaceState(history.state, "", destination);
  const drive = isDrive();
  if (!drive) document.documentElement.classList.remove("grid-entry");
  const leaving = launching && launching !== location.hash;
  if (leaving) {
    closeGame();
    // Keep the opened cabinet and control view, including full screen.
    if (inspecting && location.hash === "#arcade") return;
  }
  if (drive && scene && page === "arcade" && !leaving && !notes.open && !menu.open) {
    startGame(true);
    return;
  }
  const note = notes.key();
  // Opening a note from the page should leave the demonstrator alone.
  // In particular, keep the selected track, camera and control positions.
  const sameProject = note === page || (notes.open && location.hash === "#" + page);
  if (page && sameProject && !leaving && !launching && !body.classList.contains("light-room")) {
    notes.show(note);
    return;
  }
  if (notes.open) notes.show();
  const room = location.hash === "#lights/room";
  body.classList.toggle("light-room", room);
  const name = drive
    ? "arcade"
    : note || (room ? "lights" : tripKey() ? "road" : outsideKey() ? "driveway" : location.hash.slice(1));
  const section = sections.find((el) => el.id === name) || sections[0];
  if (name === "driveway") describe(section);
  if (name === "road") openPrint(section);
  if (menu.open) closeMenu();
  const previous = page;
  page = section.id;
  body.dataset.page = page;
  document.documentElement.classList.remove("workshop");
  sound.visit(outsideKey() || tripKey() || page);
  mixer.select(page === "lights");
  sound.orient(tripKey() || page, 0);
  body.classList.toggle("detail", section.classList.contains("detail"));
  for (const el of sections) el.hidden = el !== section;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + (body.classList.contains("detail") ? "projects" : page))
      link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const title = section.querySelector("h1,h2");
  document.title =
    page === "home"
      ? "James Bruder · Software Engineer"
      : title.textContent.trim().replace(/\.$/, "") + " · James Bruder";
  if (previous) {
    body.classList.add("navigated");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  section.scrollTop = 0;
  setFull(false);
  canvas.tabIndex = ["home", "lights", "arcade", "compression", "driveway", "road"].includes(page) ? 0 : -1;
  if (room && previous && scene) canvas.focus({ preventScroll: true });
  canvas.setAttribute(
    "aria-label",
    room
      ? "Sound Lighting in the garage. Drag or use arrows to look around, pinch or press plus or minus to zoom. Escape returns to the mixer."
      : page === "compression"
        ? "Notebook. Tap a row or use up and down to follow one letter. Swipe or use left and right to turn the page. Press Enter to clear the highlight."
        : page === "lights"
          ? "Sound Lighting. Tap a square or use the arrow keys to read its color. In monitor view, tap the graph or press 1 to 6 to solo a band."
          : page === "road"
            ? "On the road. Drag or use arrows to look around, double-tap empty space or press Home to reset. Select the motorcycle to take a seat. Select the place name for the overlook. At Pine Ridge, select the tent to look out from camp."
            : page === "driveway"
              ? "Driveway. Drag or use arrow keys to orbit. Pinch or use plus and minus to zoom. Home resets the view. Tab to explore a vehicle."
              : page === "about"
                ? "Suzuki GS1150ES in the workshop. Select the bike to fit or remove its bodywork."
                : page === "arcade"
                  ? "3D arcade cabinet. Drag or use arrows to orbit. Shift and drag to pan. Plus and minus to zoom. Home to reset. Enter to play."
                  : "3D garage. Drag or use arrow keys to look around. Pinch or press plus or minus to zoom. Home resets the view. Tab to highlighted objects or open the menu for the project list.",
  );
  if (drive) startGame(false);
  else if (scene) scene.select(page, recenter);
  else mountScene();
  if (body.classList.contains("static")) showStills();
  if (note) notes.show(note);
}

let resetOnEntry = false;
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (isDrive(link.hash) && !event.altKey) {
    event.preventDefault();
    play(link.hash);
    return;
  }
  if (link.matches(".read-notes") && !event.altKey) {
    event.preventDefault();
    history.pushState({ fromProject: page }, "", link.hash);
    navigate();
    return;
  }
  resetOnEntry = link.matches(".brand,nav a[href='#home']");
  if (menu.open) closeMenu();
  if (link.hash === location.hash || (!location.hash && link.hash === "#home")) {
    event.preventDefault();
    if (resetOnEntry) navigate(true);
    resetOnEntry = false;
  } else if (link.id === "next-print" && !event.altKey) {
    // This anchor changes its own href after every stop. In WebKit a
    // second, quick tap can otherwise reuse the preceding destination.
    event.preventDefault();
    location.hash = link.hash;
  }
});
window.addEventListener("keydown", (e) => {
  if (launching || menu.open || notes.open || e.key !== "Escape") return;
  if (body.classList.contains("full")) $("#inspect-full").click();
  else if (body.classList.contains("light-room")) location.hash = "lights";
  else if (page === "road" && body.matches(".seated,.camping,.looking")) $("#road .return").click();
  else if (page === "contact" && views?.dismiss()) return;
  else if (
    page === "contact" &&
    !body.classList.contains("static") &&
    $("#letter").getAttribute("aria-expanded") === "true"
  )
    $("#letter").click();
  else if (page === "driveway") location.hash = $("#driveway .return").hash;
  else if (page !== "home") location.hash = "home";
  else scene?.select("home", true);
});
window.addEventListener("hashchange", () => {
  navigate(resetOnEntry);
  resetOnEntry = false;
});

const copy = $("#copy");
const address = $('#contact a[href^="mailto:"]').textContent.trim();
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(address);
    copy.textContent = "Email copied";
  } catch {
    const range = new Range();
    range.selectNodeContents($('#contact a[href^="mailto:"]'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    copy.textContent = "Address selected";
  }
  setTimeout(() => (copy.textContent = "Copy email address"), 2200);
};

const word = $("#word"),
  stages = [...document.querySelectorAll("#stages button")];
let stage = 0,
  row = -1,
  example;
const walkthrough = [
  "Burrows–Wheeler sorts the rotations. Read down the last column. The $ marks the end.",
  "Record each byte’s rank and move it to the front. An immediate repeat gets rank zero.",
  "Huffman coding gives common ranks fewer bits. This count includes the stop marker. The table costs extra.",
  "Decode the ranks, undo each move and rebuild the rows. The one ending in $ holds your word.",
];
function writeWord() {
  word.value = word.value
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 9);
  if (example?.restored !== word.value) {
    row = -1;
    example = encodeWord(word.value);
  }
  const { result, ranks, bits, restored } = example;
  const selection = traceByte(example, row);
  if (!word.value) stage = 0;
  stages.forEach((button, i) => {
    button.setAttribute("aria-pressed", String(i === stage));
    button.disabled = !word.value;
  });
  $("#process").textContent = selection
    ? selection.explanation[stage]
    : word.value
      ? walkthrough[stage]
      : "Type up to nine letters to begin.";
  const out = $(".transform output");
  out.textContent = [result, ranks.join(" "), bits.match(/.{1,8}/g).join(" "), restored][stage];
  if (selection) {
    const { index, origin, offset, rank, code } = selection;
    // Display spaces every eight bits. A single code can span two bytes.
    const bit = (i) => i + Math.floor(i / 8);
    const start = [index, index ? ranks.slice(0, index).join(" ").length + 1 : 0, bit(offset), origin][stage];
    const count = [1, String(rank).length, bit(offset + code.length - 1) - bit(offset) + 1, 1][stage];
    const value = out.textContent;
    if (start < value.length) {
      const mark = document.createElement("mark");
      mark.textContent = value.slice(start, start + count);
      out.replaceChildren(value.slice(0, start), mark, value.slice(start + count));
    }
  }
  $(".transform").dataset.stage = stage;
  scene?.write(example, stage, selection);
  views?.write(example, stage, selection);
}
word.oninput = writeWord;
word.onfocus = () => word.select();
stages.forEach((button, index) => {
  const choose = () => {
    if (stage === index || button.disabled) return;
    stage = index;
    writeWord();
  };
  // A fast swipe on the paper can suppress the next touch click. A
  // release inside the same control is sufficient. An ensuing click
  // is harmless because choosing the active page is a no-op.
  button.onpointerup = (e) => {
    if (
      e.isPrimary &&
      e.pointerType === "touch" &&
      button.contains(document.elementFromPoint(e.clientX, e.clientY))
    )
      choose();
  };
  button.onclick = choose;
});
writeWord();

const launchButton = $("#play");
function closeGame() {
  launchId++;
  launching = false;
  document.title = $("#arcade h2").textContent.trim().replace(/\.$/, "") + " · James Bruder";
  game?.close();
  body.classList.remove("launching", "playing");
  scene?.suspend(false);
  sound.pause(false);
  launchButton.lastChild.textContent = "Play Garage Seven";
  launchButton.disabled = false;
  if (page === "arcade" && document.hasFocus())
    (body.classList.contains("full") ? $("#garage") : launchButton).focus({ preventScroll: true });
}
function play(hash = "#arcade/drive") {
  if (launching || !scene) return;
  history.pushState({ fromDrive: location.hash }, "", hash);
  // A failed module import can remain rejected for the lifetime of the page.
  if (retryGame) location.reload();
  else navigate();
}
function exitGame() {
  if (!launching) return;
  if (typeof history.state?.fromDrive === "string") history.back();
  else location.replace(drives.get(launching).back);
}
async function startGame(fromCabinet) {
  if (launching || !isDrive()) return;
  const id = ++launchId;
  launching = location.hash;
  inspecting = fromCabinet;
  const { vehicle } = drives.get(launching);
  launchButton.disabled = true;
  const wait = fromCabinet && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 780 : 0;
  try {
    body.classList.add("launching");
    if (fromCabinet) scene.zoomIn();
    else document.documentElement.classList.add("grid-entry");
    sound.pause(true);
    const [{ createGame }] = await Promise.all([
      import("./arcade/game.js"),
      new Promise((res) => setTimeout(res, wait)),
    ]);
    if (id !== launchId || launching !== location.hash) return;
    game ??= createGame($("#game"), exitGame, scene?.cabinet);
    scene?.suspend(true);
    game.open(sound.muted, vehicle);
    document.title = "Garage Seven · James Bruder";
    body.classList.add("playing");
  } catch (error) {
    if (id !== launchId) return;
    console.warn("Could not start Garage Seven", error);
    closeGame();
    history.replaceState(null, "", "#arcade");
    navigate();
    retryGame = true;
    launchButton.lastChild.textContent = "Retry Garage Seven";
  }
}
launchButton.onclick = () => play();

function mark(index) {
  row = index;
  writeWord();
}
let loadingStills;
async function showStills() {
  if (!views && !["lights", "compression", "arcade", "about", "contact"].includes(page)) return;
  try {
    if (!views) {
      loadingStills ??= import("./stills.js");
      const { stills } = await loadingStills;
      if (!body.classList.contains("static")) return;
      views ??= stills({ mixer, mark, sound, overview });
    }
    views.select(page, example, stage, traceByte(example, row));
  } catch (error) {
    console.warn("Workbench stills unavailable", error);
    views?.hide();
  }
}
function fallback() {
  mixer.fallback();
  setFull(false);
  body.classList.remove("ready", "outdoors");
  body.classList.add("static");
  showStills();
}

// A race bookmark opens independently. Wait until the visitor backs out
// before creating a second GL context or loading the physical cabinet.
let mounting = false;
function mountScene() {
  if (mounting) return;
  mounting = true;
  import("./scene.js")
    .then(({ startScene }) => {
      if (isDrive()) {
        mounting = false;
        return;
      }
      scene = startScene({
        initial: page,
        sound,
        mixer,
        fallback,
        word: example,
        mark,
        resume() {
          return views?.hide();
        },
        play,
      });
      if (!scene) fallback();
      else if (stage || row >= 0) scene.write(example, stage, traceByte(example, row));
    })
    .catch((error) => {
      console.warn("Using the static workbench", error);
      fallback();
    });
}
navigate();

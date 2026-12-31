import { openPrint, tripKey } from "./road/journal.js";
import { transform } from "./examples.js";
import { describe, outsideKey } from "./outside/notes.js";
import { setupSound } from "./audio.js";

const $ = (selector) => document.querySelector(selector);
const body = document.body;
const sections = [...document.querySelectorAll("main section")];
const sound = setupSound($("#sound"));
const canvas = $("#garage"),
  menu = $("#index");
const closeMenu = () => menu.close();
let page,
  scene,
  game,
  launching = false;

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
  const name = tripKey() ? "road" : outsideKey() ? "driveway" : location.hash.slice(1);
  const section = sections.find((el) => el.id === name) || sections[0];
  if (name === "driveway") describe(section);
  if (name === "road") openPrint(section);
  if (launching && section.id !== "arcade") closeGame();
  if (menu.open) closeMenu();
  const previous = page;
  page = section.id;
  body.dataset.page = page;
  sound.visit(outsideKey() || tripKey() || page);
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
  canvas.tabIndex = ["home", "arcade", "driveway", "road"].includes(page) ? 0 : -1;
  canvas.setAttribute(
    "aria-label",
    page === "road"
      ? "On the road. Drag or use arrows to look around, double-tap empty space or press Home to reset. Select the motorcycle to take a seat."
      : page === "driveway"
        ? "Driveway. Drag or use arrow keys to orbit. Pinch or use plus and minus to zoom. Home resets the view. Tab to explore a vehicle."
        : page === "arcade"
          ? "3D arcade cabinet. Drag or use arrows to orbit. Shift and drag to pan. Plus and minus to zoom. Home to reset. Enter to play."
          : "3D garage. Drag or use arrow keys to look around. Pinch or press plus or minus to zoom. Home resets the view. Tab to highlighted objects or open the menu for the project list.",
  );
  scene?.select(page, recenter);
}

let resetOnEntry = false;
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='#']");
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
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
  if (launching || menu.open || e.key !== "Escape") return;
  if (body.classList.contains("full")) $("#inspect-full").click();
  else if (page === "road" && body.classList.contains("seated")) $("#seat").click();
  else if (page === "driveway") location.hash = $("#driveway .return").hash;
  else if (page !== "home") location.hash = "home";
  else scene?.select("home", true);
});
window.addEventListener("hashchange", () => {
  navigate(resetOnEntry);
  resetOnEntry = false;
});
navigate();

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

const word = $("#word");
function writeWord() {
  word.value = word.value
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 9);
  const { rows, result } = transform(word.value);
  $(".transform output").textContent = result;
  scene?.write(rows, result);
}
word.oninput = writeWord;

const launchButton = $("#play");
function closeGame() {
  launching = false;
  game?.close();
  body.classList.remove("launching", "playing");
  scene?.suspend(false);
  sound.pause(false);
  launchButton.lastChild.textContent = "Play Garage Seven";
  launchButton.disabled = false;
  if (page === "arcade" && document.hasFocus())
    (body.classList.contains("full") ? $("#garage") : launchButton).focus({ preventScroll: true });
}
async function play() {
  if (launching || !scene) return;
  launching = true;
  launchButton.disabled = true;
  const wait = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 780;
  try {
    body.classList.add("launching");
    scene.zoomIn();
    sound.pause(true);
    const [{ createGame }] = await Promise.all([
      import("./arcade/game.js"),
      new Promise((res) => setTimeout(res, wait)),
    ]);
    if (!launching || page !== "arcade") return;
    game ??= createGame($("#game"), closeGame, scene.cabinet);
    scene.suspend(true);
    game.open(sound.muted);
    body.classList.add("playing");
  } catch (error) {
    console.warn("Could not start Garage Seven", error);
    closeGame();
    launchButton.lastChild.textContent = "Retry Garage Seven";
  }
}
launchButton.onclick = play;

for (const button of document.querySelectorAll(".palettes button")) {
  button.onclick = () => {
    for (const other of button.parentElement.children)
      other.setAttribute("aria-pressed", String(other === button));
    scene?.light(button.dataset.light);
  };
}

function fallback() {
  setFull(false);
  body.classList.remove("ready", "outdoors");
  body.classList.add("static");
}

// The content, links and sound are usable independently of the 3D renderer.
import("./scene.js")
  .then(({ startScene }) => {
    scene = startScene({
      initial: page,
      sound,
      fallback,
      word: transform(word.value),
      play,
    });
    if (!scene) fallback();
  })
  .catch((error) => {
    console.warn("Using the static workbench", error);
    fallback();
  });

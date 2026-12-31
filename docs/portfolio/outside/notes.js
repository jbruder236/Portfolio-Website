// Shareable stops work with browser Back and the project menu. Keep the
// text available when a small device can't create the WebGL scene.
const stops = {
  driveway: ["The driveway", "Lift the Volvo’s hood, step inside the RV or turn to find the red Z."],
  "300zx": [
    "Nissan 300ZX",
    "My ’86 Z has a five-speed and a naturally aspirated V6. Tap a headlight to raise the pair, then take it out on track.",
  ],
  volvo: [
    "Volvo 240",
    "Start the B230F and pick a part. I slowed the highlights down so you can follow the spark, air and coolant.",
  ],
  spark: [
    "The spark",
    "One coil feeds the orange distributor. Follow the four leads in firing order, 1 → 3 → 4 → 2. Cylinder 1 is closest to the radiator.",
  ],
  intake: [
    "Air & fuel",
    "Air enters through the ribbed hose and divides between four aluminum runners. Look for an injector where each runner meets the head.",
  ],
  cooling: [
    "Cooling",
    "Hot coolant flows out through the upper hose and returns through the lower one. The twin belts turn the water pump and alternator.",
  ],
  rv: [
    "Freedom",
    "I took this Coachmen Freedom apart from the cab-over to the dinette. Peel back the skin or look under the seats to see what went back in.",
  ],
  frame: [
    "Above the cab",
    "I cut new plywood to follow the curve of the nose. Compare the original damage, the new framing and the skin from the same angle.",
  ],
  house: [
    "Inside the RV",
    "The bed, fridge and stove all share one narrow aisle. I used the space under the two benches for the house battery and inverter.",
  ],
  aisle: [
    "Down the aisle",
    "On the table is a sketch of the cab-over. Lift the dinette cushions for a look at the electrical work underneath.",
  ],
  power: [
    "House power",
    "Watch the red cable light up from the dinette to the ceiling. Pick a part to inspect it on the bench.",
  ],
  battery: [
    "The battery bay",
    "A LiFePO₄ house battery, two bus bars and a shunt share the service bay with the plumbing. The shunt measures the battery current.",
  ],
  inverter: [
    "The inverter",
    "The blue Victron Phoenix 12/1200 turns battery power into AC. Rotate down to see the outlet at one end and the battery cables at the other.",
  ],
  breakers: [
    "Behind the panel",
    "The six handles on the front hide most of the work. Turn the enclosure to see the cable entries and the two rows of screw terminals.",
  ],
  monitor: [
    "Tank monitor",
    "Tap a switch on the bare board or its label on the cover. The same four LEDs show tank level or battery status.",
  ],
  galley: [
    "The galley",
    "I wrapped the green tile around the corner of the counter. The window sits just above the double sink.",
  ],
};
// Some browsers can display renders of the model but cannot
// turn it or operate its switches. Keep each stop useful in that case.
const captions = {
  driveway: "My Volvo 240 and Nissan 300ZX share the driveway with the Coachmen I rebuilt.",
  "300zx":
    "On my ’86 Z you can still see the tops of the headlights when they’re folded down. Under the hood is a naturally aspirated V6.",
  volvo:
    "The B230F is a four-cylinder redblock. Its intake runners curve along one side of the valve cover, and the exhaust manifold sits on the other.",
  rv: "Above the windshield of my Coachmen, the plywood follows a tight curve. I had to rebuild the structure beneath the skin.",
  aisle:
    "My drawing of the replacement cab-over sits on the dinette table. The battery and inverter fit under the benches.",
  power:
    "The dinette hides a run of cables. One crosses the aisle, passes through the panel and climbs the wall to the ceiling light.",
  inverter:
    "The Victron Phoenix 12/1200 converts the house battery’s DC power to AC. It fits under the opposite bench.",
  breakers:
    "Six breakers share the enclosure with two rows of screw terminals. The wiring comes in along the bottom edge.",
  monitor:
    "The switch labels line up with the contacts on the green board. Four LEDs serve as a gauge for every tank and the battery.",
};

const projects = {
  frame: ["Cab-over repair stage", ["before", "Before"], ["frame", "Frame"], ["skin", "Skin"]],
  galley: ["Galley restoration stage", ["stripped", "Bare"], ["primer", "Primer"], ["galley", "Finish"]],
};
const stories = {
  stripped: "Once the countertop came off, I could see how much of that little cabinet the plumbing took up.",
  primer:
    "I primed the cabinet faces in place. Look through the rounded openings and you can see the original wood inside.",
  galley: stops.galley[1],
  before:
    "Water got behind the skin. The plywood separated at the curved ends and the underside came apart in strips.",
  frame: stops.frame[1],
  skin: "The skin wraps around the new plywood ends. The thin strip of trim follows that curve all the way under the overhang.",
};
export const equipment = ["battery", "inverter", "breakers", "monitor"];
const walk = {
  "300zx": ["300zx"],
  volvo: ["volvo", "spark", "intake", "cooling"],
  rv: ["rv", "frame", "house", "aisle", "galley", "power", ...equipment],
};
export const vehicle = (key) => Object.keys(walk).find((model) => walk[model].includes(key)) || "";
export const route = (key) => {
  if (key === "home") return "#home";
  const parent = vehicle(key);
  return "#driveway" + (parent ? "/" + parent : "") + (parent && key !== parent ? "/" + key : "");
};
export function outsideKey(hash = location.hash) {
  if (!/^#driveway(?:$|\/)/.test(hash)) return "";
  const key = hash.split("/").pop();
  return Object.hasOwn(stops, key) && hash === route(key) ? key : "driveway";
}
// Only the loading screen and the WebGL fallback use these URLs. Setting
// a custom property alone does not fetch the picture during a live visit.
function preview(key) {
  const name = key === "driveway" ? "evening" : "views/" + key;
  for (const size of ["", "-tall"]) {
    const url = new URL("./" + name + size + ".webp", import.meta.url);
    document.body.style.setProperty("--outside" + size, 'url("' + url.href + '")');
  }
}
function comparison(section, note, key) {
  const menu = section.querySelector("#repair");
  const [title, ...labels] = projects[key];
  menu.setAttribute("aria-label", title);
  const steps = menu.querySelectorAll("button");
  function select(stage) {
    for (const button of steps) button.setAttribute("aria-pressed", String(button.dataset.layer === stage));
    note.textContent = stories[stage];
    section.dataset.layer = stage;
    preview(stage);
  }
  steps.forEach((button, i) => {
    const [stage, label] = labels[i];
    button.textContent = label;
    button.dataset.layer = stage;
    button.onclick = () => select(stage);
  });
  select(key);
}
export function describe(section) {
  const key = outsideKey(),
    type = vehicle(key),
    main = key === type;
  const [title, story] = stops[key];
  const back = section.querySelector(".return");
  const parent = equipment.includes(key)
    ? "power"
    : ["aisle", "galley"].includes(key)
      ? "house"
      : main
        ? "driveway"
        : type;
  back.href = parent ? route(parent) : "#home";
  back.querySelector("span").textContent = main ? "Driveway" : parent ? stops[parent][0] : "Garage";
  section
    .querySelector("h2")
    .replaceChildren(title, Object.assign(document.createElement("span"), { textContent: "." }));
  const note = section.querySelector("p");
  const compare = Object.hasOwn(projects, key);
  note.setAttribute("aria-live", key === "monitor" || compare ? "polite" : "off");
  if (compare) comparison(section, note, key);
  else {
    delete section.dataset.layer;
    preview(key);
    note.textContent = story;
    if (captions[key]) {
      note.replaceChildren(
        Object.assign(document.createElement("span"), { className: "live-note", textContent: story }),
        Object.assign(document.createElement("span"), {
          className: "still-note",
          textContent: captions[key],
        }),
      );
    }
  }
  const cycle = walk[type] || walk.volvo;
  const next = cycle[(cycle.indexOf(key) + 1) % cycle.length];
  const link = section.querySelector("#next-stop");
  link.href = key === "300zx" ? "#arcade/drive/300zx" : route(next);
  const labels = {
    driveway: "Volvo 240",
    "300zx": "Drive the Z",
    rv: "See the frame",
    frame: "Inside",
    galley: "Power",
    volvo: "Trace the spark",
    monitor: "Exterior",
    cooling: "Engine bay",
  };
  link.querySelector("span").textContent = labels[key] || stops[next][0];
  section.querySelector("#repair").hidden = !compare;
  section.querySelector("#panel-test").hidden = key !== "monitor";
  section.querySelector("#popups").hidden = key !== "300zx";
  section.querySelector("#find-z").hidden = !!type;
  section.querySelector("#ignition").hidden = type !== "volvo";
  section.querySelector("#cabin-light").hidden = !["house", "aisle", "galley", "power"].includes(key);
  section.querySelector("#next-vehicle").hidden = !!type;
  section.dataset.stop = key;
}

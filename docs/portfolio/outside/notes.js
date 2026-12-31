// Shareable stops work with browser Back and the project menu. Keep the
// text available when a small device can't create the WebGL scene.
const stops = {
  driveway: ["The driveway", "Lift the hood of my Volvo or step inside the RV rebuild."],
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
    "I wrapped the dark green tile around the corner of the sink. Try the light switch and watch the reflection change in the steel and glass.",
  ],
};
export const frameStory = {
  before:
    "Water got behind the skin. The plywood separated at the curved ends and the underside came apart in strips.",
  frame: stops.frame[1],
  skin: "The trim follows the rebuilt curve. Look under the window to see where the new lower rail disappears behind the skin.",
};
export const equipment = ["battery", "inverter", "breakers", "monitor"];
const walk = {
  volvo: ["volvo", "spark", "intake", "cooling"],
  rv: ["rv", "frame", "house", "aisle", "galley", "power", ...equipment],
};
export const vehicle = (key) => (walk.volvo.includes(key) ? "volvo" : walk.rv.includes(key) ? "rv" : "");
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
  section.querySelector("p").textContent = story;
  const cycle = walk[type] || walk.volvo;
  const next = cycle[(cycle.indexOf(key) + 1) % cycle.length];
  const link = section.querySelector("#next-stop");
  link.href = route(next);
  const labels = {
    driveway: "Volvo 240",
    rv: "See the frame",
    frame: "Inside",
    volvo: "Trace the spark",
    monitor: "Exterior",
    cooling: "Engine bay",
  };
  link.querySelector("span").textContent = labels[key] || stops[next][0];
  section.querySelector("#repair").hidden = key !== "frame";
  section.querySelector("#panel-test").hidden = key !== "monitor";
  section.querySelector("#ignition").hidden = type !== "volvo";
  section.querySelector("#cabin-light").hidden = !["house", "aisle", "galley", "power"].includes(key);
  section.querySelector("#next-vehicle").hidden = !!type;
  section.dataset.stop = key;
}

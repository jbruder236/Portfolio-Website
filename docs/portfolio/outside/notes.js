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
    "A Coachmen rebuild, from the curved frame over the cab to the wiring hidden under the seats.",
  ],
  frame: [
    "Above the cab",
    "The old skin came off to expose water damage. New wood follows the curve of the nose and ties the overhang back into the sidewalls.",
  ],
  house: [
    "Inside the RV",
    "The fridge hides the edge of the bed. Look down the aisle for the green tile and under the dinette for the wiring.",
  ],
  aisle: [
    "Down the aisle",
    "From the cab, the dinette sits on the left. The galley shares the right wall with the cabinets, all the way back to the bed.",
  ],
  power: [
    "House power",
    "The finished panels hide most of the build. Pick a component to follow the wiring in this cutaway.",
  ],
  battery: [
    "The battery bay",
    "A LiFePO₄ house battery, two bus bars and a shunt share the service bay with the plumbing. The shunt measures the battery current.",
  ],
  inverter: [
    "The inverter",
    "The blue Victron Phoenix 12/1200 converts battery power to AC. Its orange stripe makes it easy to find among the cables.",
  ],
  breakers: [
    "Behind the panel",
    "The breaker handles are all you normally see. Inside the enclosure, the conductors curve back to two rows of screw terminals.",
  ],
  monitor: [
    "Tank monitor",
    "Five buttons share four indicator lights. Test the panel to see sample tank levels and battery readings.",
  ],
  galley: [
    "The galley",
    "Green tile catches the light above the stainless sink. The cabinets conceal the last few feet of the wiring.",
  ],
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
    volvo: "Trace the spark",
    monitor: "Exterior",
    cooling: "Engine bay",
  };
  link.querySelector("span").textContent = labels[key] || stops[next][0];
  section.querySelector("#cladding").hidden = key !== "frame";
  section.querySelector("#panel-test").hidden = key !== "monitor";
  section.querySelector("#ignition").hidden = type !== "volvo";
  section.querySelector("#cabin-light").hidden = !["house", "aisle", "galley", "power"].includes(key);
  section.querySelector("#next-vehicle").hidden = !!type;
  section.dataset.stop = key;
}

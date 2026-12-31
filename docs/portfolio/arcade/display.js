import { fleet, stopwatch, opponents } from "./simulation.js";
import { circuits } from "./circuit.js";
import { referenceClock, times, playback, playbackMarkup } from "./timing.js";
import { courseMap, routeIcon } from "./routes.js";

const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const keys = (cap, name) => "<span><kbd>" + cap + "</kbd> " + name + "</span>";
const instructions = [
  ["↑", "Accelerate"],
  ["↓", "Brake / reverse"],
  ["← →", "Steer"],
  ["Q E", "Shift down / up"],
  ["C", "Camera"],
  ["V", "Cabinet view"],
  ["T", "Gearbox"],
  ["R", "Recover"],
  ["Esc", "Pause / resume"],
  ["M", "Sound"],
];
const button = (action, name, content, cls = "") =>
  '<button type="button" class="' +
  cls +
  '" data-action="' +
  action +
  '" aria-label="' +
  name +
  '" title="' +
  name +
  '">' +
  content +
  "</button>";
const pedal = (action, label) =>
  '<button type="button" data-input="' + action + '" aria-label="' + action + '">' + label + "</button>";

const phoneIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2" transform="rotate(20 12 12)"/><path d="M2 11q-1-5 5-8M22 13q1 5-5 8"/><path d="M2 6v5l3-2m17 9v-5l-3 2"/></svg>`;
const tiltGauge = `<div class="tilt-gauge" aria-hidden="true">
 <div class="axes"><i></i><b></b><em></em></div>
 <span class="power">Neutral</span>
</div>`;
const tiltSwitch = () => button("tilt", "Set up tilt driving", phoneIcon + "Tilt <b>Off</b>", "tilt-pref");
const distance = (track) => (track.length / 1000).toFixed(2) + " km";
const terrain = {
  ridge: "Golden slopes · Corkscrew",
  hills: "Alpine lake · Uphill esses",
  cape: "Coast · Twin bridges",
};
export function buildDisplay(dialog, units) {
  const $ = (s) => dialog.querySelector(s);
  const all = (s) => [...dialog.querySelectorAll(s)];
  const help = instructions.map((pair) => keys(...pair)).join("");
  dialog.innerHTML = `
   <canvas class="video" aria-label="Garage Seven 3D racing view"></canvas>
   <div class="wash"></div>
   <div class="game-top">
     ${button("exit", "Back to cabinet", icon("back") + "<span>Cabinet</span>", "leave")}
     ${button("closeInspect", "Back to vehicle selection", icon("shrink") + "<span>My garage</span>", "return-garage")}
     <div class="studio-title">
       ${button("priorModel", "Inspect previous vehicle", icon("back"))}
       <div aria-live="polite" aria-atomic="true"><small></small><strong></strong></div>
       ${button("laterModel", "Inspect next vehicle", icon("forward"))}
     </div>
     <div class="race-logo" aria-label="Garage Seven">GARAGE <b>7</b></div>
     <div class="film-heading"><b>Replay</b><span class="film-title"></span><span class="film-point"></span></div>
     <div class="game-tools">
       ${button("sound", "Engine sound", "<svg viewBox='0 0 24 24'><path d='M11 4 5.5 9H2v6h3.5L11 20Z'/><path class='off' d='m16 9 6 6m0-6-6 6'/><path class='on' d='M15 8q4 4 0 8m3-11q7 7 0 14'/></svg>")}
       ${button("help", "How to play", "<span>Controls</span><kbd>?</kbd>", "help")}
       ${button("camera", "Change camera", icon("camera") + "<span></span>", "camera-view")}
       ${button("cabinet", "Cabinet view (V)", icon("drive"), "cab-view")}
       ${button("backToRace", "Close replay", "<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M5 5l14 14M19 5 5 19'/></svg>", "close-film")}
       ${button("pause", "Pause race", "<svg viewBox='0 0 24 24'><path d='M8 5v14m8-14v14' stroke-width='4'/></svg>", "pause")}
     </div>
   </div>
   <div class="select">
     <div class="driver">
       <div class="garage-kicker">My garage <i></i> <output class="index"></output></div>
       <div class="identity" aria-live="polite">
         <div class="make"></div>
         <h2 class="model"></h2>
         <div class="build"></div>
       </div>
       <div class="format" role="group" aria-label="Game mode">
         <button data-mode="race">Circuit race</button>
         <button data-mode="trial">Time trial</button>
       </div>
       <button type="button" class="circuit" data-action="tracks" aria-label="Choose circuit"></button>
       <div class="preferences">
         <button class="shift-pref" data-action="assist">Shifts <b></b></button>
         ${tiltSwitch()}
       </div>
       <div>
       ${button("start", "Start race", icon("drive") + "<span>Start race</span><kbd>SPACE</kbd>", "race-start")}
       </div>
       <div class="record" aria-live="polite"></div>
     </div>
     <div class="show-controls">
       ${button("prev", "Previous vehicle", icon("back"))}
       ${button("inspect", "Inspect vehicle (I)", icon("expand") + "Inspect", "inspect-vehicle")}
       <span></span>
       ${button("next", "Next vehicle", icon("forward"))}
     </div>
     <div class="fleet" aria-label="Vehicles" role="group">
       ${fleet.map(({ year, make, name, color }, i) => `<button data-index="${i}" style="--paint:#${color.toString(16).padStart(6, "0")}" aria-label="${year} ${make} ${name}"><small>${make}</small><strong>${name}</strong></button>`).join("")}
     </div>
   </div>
   <div class="studio">
     <div class="studio-hint">${icon("orbit")}<span>Drag to rotate</span><i></i><span class="zoom-tip">Tap a detail to zoom</span></div>
     <div class="studio-tools">
       <div role="group" aria-label="Vehicle zoom">
         ${button("reduce", "Zoom out", icon("minus"))}
         ${button("fit", "Reset view (Home)", "1×")}
         ${button("enlarge", "Zoom in", icon("plus"))}
       </div>
       ${button("rev", "Hold to rev engine (Space)", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18a10 10 0 1 1 18 0M5.8 7.2l1.5 1.5M12 4v2m6.4 1.2-1.6 1.5M3 14h2m14 0h2"/><path d="m12 15 4-5"/><circle cx="12" cy="15" r="1.5"/></svg><span>Hold to rev</span><i></i>', "blip")}
     </div>
   </div>
   <div class="race-hud">
     <div class="timing">
       <div class="rank"><small>Position</small><strong></strong><span></span></div>
       <div class="lap"><small>Lap</small><strong></strong><span></span></div>
       <div class="clock"><small>Lap time</small><output aria-live="off"></output></div>
       <div class="sectors" role="group" aria-label="Sector times"><i></i><i></i><i></i><output></output><span class="gap" role="group" aria-label="Gap to personal best in seconds" hidden></span></div>
     </div>
     <div class="timed"><span>Best lap</span> <output aria-live="off"></output></div>
     <div class="course-map"><canvas width="456" height="400" aria-label="Track map"></canvas></div>
     <div class="speedometer">
       <svg class="rev" viewBox="0 0 200 200" aria-hidden="true">
         <path class="base" d="M26 152 A90 90 0 1 1 174 152" pathLength="100"/>
         <path class="rpm" d="M26 152 A90 90 0 1 1 174 152" pathLength="100"/>
         <path class="redline" d="M26 152 A90 90 0 1 1 174 152" pathLength="100"/>
       </svg>
       <div class="gear-box"><span>Gear</span><b class="gear"></b></div><strong class="speed"></strong><small class="speed-unit"></small>
       <span class="drive-mode"></span>
     </div>
     <div class="swipe-guide" aria-hidden="true">${["left", "right"].map(() => "<div><b>⌃</b>+<i></i>−<b>⌄</b></div>").join("")}</div>
     <div class="count" role="status"></div>
     <div class="warning"></div>
     ${button("recover", "Recover vehicle", "Recover <kbd>R</kbd>", "reset-car")}
     <div class="flash" role="status"></div>
     <div class="legend">
       ${keys("↑", "Gas")}${keys("↓", "Brake")}${keys("← →", "Steer")}${keys("Q E", "Shift")}${keys("C", "View")}${keys("V", "Cabinet")}${keys("P", "Pause")}
     </div>
     <div class="touch">
       <div data-axis="steer">${pedal("left", icon("back"))}${pedal("right", icon("forward"))}</div>
       <div>${button("down", "Shift down", "−")}${button("up", "Shift up", "+")}</div>
       <div data-axis="pedals">${pedal("brake", "Brake")}${pedal("gas", "Gas")}</div>
       <div class="motion-tools">
         ${button("tilt", "Set up tilt driving", phoneIcon + "Tilt", "quick-tilt")}
         ${button("center", "Recenter tilt", tiltGauge + "<span>Center</span>", "calibrate")}
       </div>
     </div>
   </div>
   ${playbackMarkup}
   <div class="overlay">
     <div class="sheet" role="group" aria-labelledby="sheet-title">
       <div class="garage-kicker venue"></div>
       <h2 id="sheet-title" tabindex="-1"></h2>
       <canvas class="pause-map" width="456" height="400" aria-label="Race positions on the circuit"></canvas>
       <div class="pause-status"><strong></strong><em></em><b></b></div>
       <div class="result"></div>
       <div class="track-list">
         ${circuits
           .map(
             (track, i) => `<button type="button" data-track="${track.id}">
          <span><small>0${i + 1} &nbsp; / &nbsp; ${distance(track)}</small><strong>${track.name}</strong><em>${terrain[track.id]}</em></span>
          ${routeIcon(track)}
         </button>`,
           )
           .join("")}
         ${button("select", "Back to garage", icon("back") + " My garage")}
       </div>
       <div class="tilt-sheet">
         <div class="calibration">
          ${tiltGauge}
          <div>
           <p>Lean left or right to steer.</p>
           <p>Tip forward for gas and back for brake.</p>
           <p>Swipe up to shift up, down to shift down. Either thumb works.</p>
          </div>
         </div>
         <p class="motion-status" role="status"></p>
         <div class="tilt-actions">${button("accept", "Set neutral", "Set neutral", "race-start")}${button("buttons", "Use touch buttons", "Use buttons")}</div>
       </div>
       <div class="how">
         <div>${help}</div>
         <p>Brake while you’re straight. Ease off as you turn in, then feed in the throttle as you unwind the wheel. The car holds its heading when you let go.</p>
         <p>WASD also works. Hold brake at a stop to reverse. Press R to recover. A reset, a rail hit or a shortcut costs you the lap record.</p>
         <p class="phone-help">Slide across the arrows to steer and between the pedals to vary pressure. Swipe up or down with either thumb to shift.</p>
         <p class="phone-help">With Tilt on, lean to steer. Tip forward for gas and back for brake. Hold brake at a stop to reverse.</p>
         <div class="preferences">${tiltSwitch()}<button class="shift-pref" data-action="assist">Shifts <b></b></button><button type="button" class="unit-pref" data-action="units"><b class="speed-unit"></b></button></div>
         <p class="pad-info" hidden><output></output> <button type="button" data-action="pedals">Swap pedals (F)</button></p>
       </div>
       <div class="choices">
         ${button("resume", "Resume race", "Resume", "race-start")}
         ${button("restart", "Restart race", "Restart")}
         ${button("recover", "Recover vehicle", "Recover")}
         ${button("review", "Watch replay", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8Z"/></svg>Replay', "review-choice")}
         ${button("select", "Choose vehicle", "Vehicles")}
         ${button("closeHelp", "Back to selection", "Got it", "race-start")}
         ${button("exit", "Return to cabinet", "Exit")}
       </div>
     </div>
   </div>
   <div class="preparing" role="status"><div></div></div>
 `;
  const rotate = $(".show-controls span"),
    legend = $(".legend");
  const defaultLegend = legend.innerHTML;
  function controller(profile, swap) {
    const drive = profile === "drive";
    const padInfo = $(".pad-info");
    padInfo.hidden = !profile;
    if (!profile) {
      rotate.textContent = "";
      legend.innerHTML = defaultLegend;
      return;
    }
    const throttle = swap ? "LT" : "RT",
      brake = swap ? "RT" : "LT";
    const start = drive ? "Start" : "A",
      view = drive ? "Back" : "B",
      lever = drive ? "B X" : "↑ ↓";
    rotate.textContent = start + " to start · " + view + " to change event";
    legend.innerHTML =
      keys("L", "Steer") +
      keys(throttle, "Gas") +
      keys(brake, "Brake") +
      keys(lever, "Shift − / +") +
      keys(view, "View") +
      keys(start, "Pause");
    $(".pad-info output").textContent = throttle + " gas · " + brake + " brake · " + lever + " shift";
    $(".pad-info button").setAttribute("aria-pressed", String(swap));
  }
  function showUnits() {
    for (const field of all(".speed-unit")) field.textContent = units.label;
    const change = units.miles ? "Switch speed to km/h" : "Switch speed to mph";
    const button = $(".unit-pref");
    button.title = change;
    button.setAttribute("aria-label", "Speed in " + units.label + ". " + change);
  }
  showUnits();
  const drawMap = courseMap($(".course-map canvas"));
  const drawPauseMap = courseMap($(".pause-map"));
  function venue(track) {
    $(".venue").innerHTML = track.name + " <i></i> " + distance(track);
  }
  function select(i, mode, auto, best, track) {
    venue(track);
    const action = $('.driver [data-action="start"]');
    const caption = mode === "trial" ? "Start time trial" : "Start race";
    action.title = action.querySelector("span").textContent = caption;
    action.setAttribute("aria-label", caption);
    const v = fleet[i];
    $(".preparing > div").innerHTML =
      routeIcon(track) +
      "<span>" +
      track.name +
      "</span><small>" +
      v.make +
      " " +
      v.name +
      " · " +
      distance(track) +
      "</small>";
    for (const b of all("[data-track]")) b.setAttribute("aria-pressed", String(b.dataset.track === track.id));
    $(".index").textContent = "0" + (i + 1) + " / 07";
    $(".make").textContent = v.year + " " + v.make;
    $(".model").textContent = v.name;
    $(".studio-title small").textContent = v.year + " " + v.make;
    $(".studio-title strong").textContent = v.name;
    $(".build").textContent = v.detail;
    $(".driver").classList.toggle("long-name", v.name.length > 7);
    $(".circuit").setAttribute("aria-label", "Choose circuit, " + track.name);
    $(".circuit").innerHTML =
      routeIcon(track) +
      "<span><strong>" +
      track.name +
      "</strong><small>" +
      distance(track) +
      " · " +
      (mode === "race" ? "2 laps · " + (opponents(i, track).length + 1) + " drivers" : "1 lap · Solo") +
      "</small></span>" +
      icon("forward");
    assist(auto);
    $(".record").textContent = best ? "Personal best  " + stopwatch(best.time) : "";
    for (const btn of all("[data-mode]")) btn.setAttribute("aria-pressed", String(mode === btn.dataset.mode));
    for (const tab of all(".fleet button"))
      tab.setAttribute("aria-pressed", String(i === Number(tab.dataset.index)));
    const picked = $(".fleet [aria-pressed=true]");
    const strip = $(".fleet");
    strip.scrollLeft = picked.offsetLeft - (strip.clientWidth - picked.offsetWidth) / 2;
  }
  function assist(auto) {
    for (const button of all(".shift-pref")) {
      button.querySelector("b").textContent = auto ? "Auto" : "Manual";
      button.title = auto ? "Switch to manual shifting" : "Switch to automatic shifting";
      button.setAttribute("aria-pressed", String(auto));
    }
  }
  function tilt(enabled) {
    dialog.classList.toggle("tilting", enabled);
    for (const b of all(".tilt-pref")) {
      b.setAttribute("aria-pressed", String(enabled));
      b.querySelector("b").textContent = enabled ? "On" : "Off";
    }
  }
  function motionStatus(status, message) {
    $(".motion-status").textContent =
      message ||
      (status === "ready"
        ? "Hold your phone in a comfortable driving position, then set neutral."
        : status === "rotate"
          ? "Adjusting to the new screen orientation…"
          : "Waiting for motion access…");
    $('[data-action="accept"]').disabled = status !== "ready";
    $(".calibration").hidden = status === "error";
  }
  const preview = $(".calibration .tilt-gauge"),
    feedback = $(".calibrate .tilt-gauge");
  function gauge({ steer, gas, brake }, setup = false) {
    const gauge = setup ? preview : feedback;
    const power = gas - brake;
    gauge.style.setProperty("--steer", (steer * 50).toFixed(2) + "%");
    gauge.style.setProperty("--pedal", (-power * 50).toFixed(2) + "%");
    gauge.style.setProperty("--level", Math.abs(power * 50).toFixed(2) + "%");
    const reading = Math.round(Math.abs(power) * 100);
    const type = reading < 1 ? "idle" : power > 0 ? "gas" : "brake";
    const label = type === "idle" ? "Neutral" : type + " " + reading + "%";
    const out = gauge.lastElementChild;
    if (gauge.dataset.pedal !== type) gauge.dataset.pedal = type;
    if (out.textContent !== label) out.textContent = label;
  }
  function overlay(state, session, best, reference, filmStart) {
    $("#sheet-title").textContent =
      state === "tilt"
        ? "Tilt driving"
        : state === "tracks"
          ? "Choose circuit"
          : state === "help"
            ? "How to drive"
            : state === "pause"
              ? "Paused"
              : session.mode === "trial"
                ? "Lap complete"
                : session.place === 1
                  ? "First place"
                  : ["", "1st", "2nd", "3rd", "4th"][session.place] + " place";
    const recover = $('.choices [data-action="recover"]');
    const noReset = state !== "pause" || !session?.time || !!session.recovery;
    recover.hidden = noReset;
    const noFilm = !session || session.time < 0.5;
    $(".review-choice").hidden = noFilm;
    $(".choices").classList.toggle("no-reset", noReset);
    $(".choices").classList.toggle("no-film", noFilm);
    if (state === "pause" || state === "finish") {
      const trial = session.mode === "trial";
      const retry = $('.choices [data-action="restart"]');
      retry.textContent = state === "pause" ? "Restart" : trial ? "Another lap" : "Race again";
      retry.setAttribute("aria-label", (retry.title = trial ? "Restart time trial" : "Restart race"));
    }
    if (state === "pause") {
      drawPauseMap(session);
      const { player, time, lapStart, place, laps, splits, clean } = session;
      $(".pause-status strong").textContent = player.spec.name;
      $(".pause-status em").textContent =
        laps > 1 ? "P" + place + " · Lap " + (splits.length + 1) + "/" + laps : "Time trial";
      $(".pause-status b").textContent = stopwatch(time - lapStart);
      $(".pause-status b").classList.toggle("invalid", !clean);
    }
    if (state === "finish") $(".result").innerHTML = times(session, best, reference, filmStart);
    if (state === "tracks") $(".venue").textContent = "Garage Seven";
    $(".overlay").scrollTop = 0;
    $("#sheet-title").focus({ preventScroll: true });
  }
  const dial = $(".rpm"),
    clock = $(".clock output"),
    speed = $(".speed"),
    gear = $(".gear"),
    rank = $(".rank strong"),
    lap = $(".lap strong"),
    guide = $(".warning"),
    count = $(".count"),
    mode = $(".drive-mode"),
    reset = $(".reset-car"),
    timing = $(".timing"),
    section = $(".sectors output"),
    gap = $(".sectors .gap"),
    markers = all(".sectors i"),
    steering = $('[data-axis="steer"]'),
    pedals = $('[data-axis="pedals"]');
  let lastSector, run, arrival, shown;
  const narrow = matchMedia("(pointer: coarse), (max-width: 760px)");
  function progress(session, best) {
    if (run !== session) {
      run = session;
      arrival = session.mode === "trial" ? referenceClock(best, session.circuit.length) : null;
      shown = null;
    }
    const current = session.lastSector;
    if (current !== lastSector) {
      lastSector = current;
      for (let i = 0; i < 3; i++) {
        const time = session.sectors[i];
        const reference = best?.sectors[i];
        markers[i].dataset.time =
          time == null ? "" : !reference ? "done" : time <= reference ? "ahead" : "behind";
      }
      section.textContent = "";
      if (current && current.sector < 3 && current.clean) {
        const delta = current.elapsed - (best?.sectors[current.sector - 1] ?? 0);
        section.dataset.delta = !best ? "" : delta <= 0 ? "ahead" : "behind";
        section.textContent =
          "S" +
          current.sector +
          "  " +
          (!best ? stopwatch(current.elapsed) : (delta > 0 ? "+" : "−") + Math.abs(delta).toFixed(3));
      }
    }
    section.hidden = !current || session.time - current.time > 4 || !session.clean;
    // While the sector comparison is on screen it owns the row. In
    // between gates show time gained or lost at the same place on track.
    gap.hidden =
      !arrival ||
      !section.hidden ||
      !session.clean ||
      session.time < 0.6 ||
      session.player.s < 0 ||
      !!session.player.finished;
    if (!gap.hidden) {
      const hundredths = Math.round((session.time - arrival(session.player.s)) * 100);
      if (hundredths !== shown) {
        shown = hundredths;
        const sign = hundredths < 0 ? "−" : hundredths > 0 ? "+" : "±";
        gap.dataset.delta = hundredths < 0 ? "ahead" : hundredths > 0 ? "behind" : "";
        gap.textContent = "PB " + sign + (Math.abs(hundredths) / 100).toFixed(2);
      }
    }
    timing.classList.toggle("invalid", !session.clean);
  }
  function meter(session, countdown, best) {
    const p = session.player;
    progress(session, best);
    if (narrow.matches) {
      steering.style.setProperty("--axis", (50 + p.steer * 43).toFixed(1) + "%");
      pedals.style.setProperty("--axis", (50 + (p.gas - p.brake) * 43).toFixed(1) + "%");
    }
    $(".rank").hidden = !session.rivals.length;
    rank.textContent = session.place;
    $(".rank span").textContent = " / " + (session.rivals.length + 1);
    lap.textContent = Math.min(session.laps, session.splits.length + 1);
    $(".lap span").textContent = " / " + session.laps;
    clock.textContent = stopwatch(p.finished ? session.splits.at(-1) : session.time - session.lapStart);
    $(".timed output").textContent = best ? stopwatch(best.time) : "–:––.–––";
    speed.textContent = units.speed(p.speed);
    const nextGear = p.speed < 0 ? "R" : String(p.gear);
    if (gear.textContent !== nextGear) {
      gear.textContent = nextGear;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        gear.animate?.([{ transform: "scale(1.34)", background: "#fff" }, { transform: "scale(1)" }], {
          duration: 220,
        });
    }
    dialog.classList.toggle("grid", countdown > 0 || session.time < 2.25);
    mode.textContent = session.auto && !p.override ? "Auto" : "Manual";
    dial.style.strokeDasharray = 100 * Math.min(1, p.revs) + " 100";
    dial.style.stroke = p.revs > 0.9 ? "#ff3823" : "#ff8a42";
    const light = countdown > 0 ? String(Math.min(3, Math.ceil(countdown))) : session.time < 0.73 ? "GO" : "";
    if (count.textContent !== light) count.textContent = light;
    const wrong = Math.cos(p.heading) < 0;
    const trouble = wrong || (Math.abs(p.speed) < 5 && p.gravel);
    reset.hidden = !trouble || !!session.recovery;
    const shift = p.revs > 0.934 && (!session.auto || p.override) && p.gear < p.spec.gears && p.speed > 0;
    gear.classList.toggle("upshift", !!shift);
    guide.textContent =
      session.recovery > 0
        ? "Hold  " + Math.ceil(session.recovery)
        : wrong
          ? "Wrong way"
          : p.impact > 0.64
            ? "Contact"
            : p.gravel
              ? "Off track"
              : shift
                ? narrow.matches
                  ? "Shift ↑"
                  : "Shift up · E"
                : "";
    drawMap(session);
  }
  const rev = $(".blip"),
    rpm = $(".blip span"),
    tip = $(".zoom-tip"),
    zoom = $('[data-action="fit"]');
  return {
    canvas: $(".video"),
    inspect(scale) {
      const amount = Number(scale.toFixed(1)) + "×";
      if (zoom.textContent !== amount) zoom.textContent = amount;
      const hint = scale > 1.12 ? "Tap to zoom out" : "Tap a detail to zoom";
      if (tip.textContent !== hint) tip.textContent = hint;
    },
    rev(speed, level) {
      rev.classList.toggle("revving", !!speed);
      rev.style.setProperty("--revs", String(level || 0));
      rpm.textContent = speed ? Math.round(speed / 10) * 10 + " rpm" : "Hold to rev";
    },
    playback: playback(dialog, units),
    showUnits,
    select,
    assist,
    tilt,
    motionStatus,
    gauge,
    controller,
    meter,
    overlay,
    flash(text) {
      $(".flash").textContent = text;
    },
    sound(on) {
      $('[data-action="sound"]').setAttribute("aria-pressed", String(on));
    },
    state(value) {
      dialog.dataset.state = value;
      $(".game-top").inert = !["drive", "select", "replay", "inspect"].includes(value);
      $(".studio").inert = value !== "inspect";
      $(".select").inert = value !== "select";
      $(".race-hud").inert = value !== "drive";
    },
  };
}

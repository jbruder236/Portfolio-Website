import { stopwatch } from "./simulation.js";

// Index the first forward crossing of each new distance. A clean drive
// can still include a stop or a reverse. Interpolate within the crossing
// segment itself, so lost time after a stop stays at that spot on the lap.
export function referenceClock(lap, length) {
  if (!lap?.clean || !Array.isArray(lap.samples) || lap.samples.length < 2) return null;
  const times = [],
    points = [];
  let record = 0;
  for (let i = 1; i < lap.samples.length; i++) {
    const s = lap.samples[i][0];
    if (s <= record) continue;
    const reached = s >= length;
    const t = reached ? lap.time : i / 10;
    points.push(Math.min(s, length));
    times.push([lap.samples[i - 1][0], (i - 1) / 10, t]);
    record = s;
    if (reached) break;
  }
  const last = lap.samples.length - 1;
  if (record < length) {
    points.push(length);
    times.push([lap.samples[last][0], last / 10, lap.time]);
  }
  return (s) => {
    if (s <= 0) return 0;
    if (s >= length) return lap.time;
    let left = 0,
      right = points.length - 1;
    while (left < right) {
      const mid = (left + right) >>> 1;
      if (points[mid] < s) left = mid + 1;
      else right = mid;
    }
    const [x, t, end] = times[left];
    return t + ((s - x) * (end - t)) / (points[left] - x);
  };
}

const sectorTime = (lap, i) => lap.sectors[i] - (lap.sectors[i - 1] || 0);
function interval(delta) {
  const ms = Math.round(delta * 1000);
  return (
    '<span class="interval" data-improved="' +
    (ms < 0) +
    '">' +
    (ms > 0 ? "+" : ms < 0 ? "−" : "") +
    (Math.abs(ms) / 1000).toFixed(3) +
    "</span>"
  );
}

// Race time includes both laps, even if only one qualified for a record.
// Always compare against the reference from BEFORE this run.
export function times(session, best, reference, filmStart) {
  const race = session.laps > 1;
  const spec = session.player.spec;
  let html =
    '<div class="result-heading"><span>' +
    spec.make +
    " " +
    spec.name +
    "</span>" +
    (race ? "<b>Total &nbsp;" + stopwatch(session.time) + "</b>" : "") +
    "</div>";
  const first = session.rivals
    .filter((p) => p.finished && p.finished < session.time)
    .sort((a, b) => a.finished - b.finished)[0];
  if (race && first) {
    html +=
      '<div class="race-margin">+' +
      (session.time - first.finished).toFixed(3) +
      " s behind <strong>" +
      first.spec.make +
      " " +
      first.spec.name +
      "</strong></div>";
  } else if (race && session.player.finished && session.rivals.length) {
    const second = session.rivals.reduce((a, b) => (a.s > b.s ? a : b));
    const metres = Math.max(0, session.circuit.length * session.laps - second.s);
    const lead = second.finished
      ? (second.finished - session.time).toFixed(3) + " s"
      : metres.toFixed(1) + " m";
    html +=
      '<div class="race-margin">' +
      lead +
      " ahead of <strong>" +
      second.spec.make +
      " " +
      second.spec.name +
      "</strong></div>";
  }
  let origin = 0;
  session.lapHistory.forEach((lap, n) => {
    const record = lap.clean && best?.time === lap.time && (!reference || lap.time < reference.time);
    const delta = lap.clean && reference;
    const label = record ? "New best lap!" : lap.clean ? "Clean lap" : "No record";
    html +=
      '<div class="lap-entry"><div class="lap-heading"><span>' +
      (race ? "Lap " + (n + 1) + " &nbsp; " : "") +
      '<span data-lap="' +
      (record ? "record" : lap.clean ? "clean" : "invalid") +
      '">' +
      label +
      "</span></span>" +
      "<strong>" +
      stopwatch(lap.time) +
      '</strong></div><div class="sector-results">';
    for (let i = 0; i < 3; i++) {
      const split = sectorTime(lap, i);
      const start = origin + (lap.sectors[i - 1] || 0);
      const available = filmStart != null && start >= filmStart;
      const label = "Replay lap " + (n + 1) + ", sector " + (i + 1) + ", " + split.toFixed(3) + " seconds";
      const tag = available
        ? '<button type="button" data-film-start="' + start + '" aria-label="' + label + '">'
        : "<div>";
      html +=
        tag +
        "S" +
        (i + 1) +
        " <b>" +
        split.toFixed(3) +
        "</b>" +
        (delta ? interval(split - sectorTime(reference, i)) : "") +
        (available ? "</button>" : "</div>");
    }
    origin += lap.time;
    html += "</div></div>";
  });
  if (reference)
    html += '<div class="reference-time">Previous best &nbsp; ' + stopwatch(reference.time) + "</div>";
  return html;
}

// Align the two drives by distance, not by the time they happened to
// reach a bend. The same first-crossing clock drives the live split.
export function replayTiming(session, reference) {
  const length = session.circuit.length;
  const arrival = referenceClock(reference, length);
  const speeds = reference?.speeds;
  const hasPace =
    !!arrival &&
    Array.isArray(speeds) &&
    speeds.length === reference.samples.length + 1 &&
    speeds.every(Number.isFinite);
  let elapsed = 0;
  const laps = [...session.lapHistory];
  if (laps.length < session.laps) laps.push({ time: Infinity, sectors: session.sectors });
  const timeline = laps.map(({ time, sectors }) => {
    const begin = elapsed;
    elapsed += time;
    return { begin, end: elapsed, sectors };
  });
  return (time, position) => {
    // Compare absolute times to keep a jump to a sector on its start
    // line even after adding and subtracting a 50 ms playback step.
    const now = time + 1e-9;
    let i = 0;
    while (i + 1 < timeline.length && now >= timeline[i].end) i++;
    const { begin, sectors } = timeline[i];
    const local = time - begin;
    const sector = now >= begin + sectors[1] ? 3 : now >= begin + sectors[0] ? 2 : 1;
    const distance = position - length * i;
    const t = arrival && distance >= -0.02 ? arrival(distance) : null;
    let pace = null;
    if (hasPace && t != null) {
      const j = Math.min(speeds.length - 2, Math.floor(t * 10));
      const span = Math.min(0.1, reference.time - j / 10);
      const f = span > 1e-8 ? Math.max(0, Math.min(1, (t - j / 10) / span)) : 1;
      pace = (speeds[j] + (speeds[j + 1] - speeds[j]) * f) * 0.1;
    }
    return { lap: i + 1, sector, pace, delta: t == null ? null : local - t };
  };
}

export const playbackMarkup = `
 <div class="playback" aria-label="Replay controls" role="group">
   <div class="readout">
     <button class="transport" type="button" data-action="transport" aria-label="Play replay">
       <svg viewBox="0 0 24 24" aria-hidden="true">
         <path class="start-film" d="M7 4l13 8-13 8Z"/>
         <path class="stop-film" d="M6 4h4v16H6zm8 0h4v16h-4z"/>
       </svg>
     </button>
     <div class="film-clock"><span></span><small></small></div>
     <div class="film-speed"><small hidden class="film-pace"></small><b></b> <span class="speed-unit"></span> <em></em></div>
     <div class="film-inputs"><span>Gas <i></i></span><span>Brake <i></i></span></div>
   </div>
   <div class="trace">
     <canvas width="1536" height="88" aria-hidden="true"></canvas>
     <input type="range" aria-label="Replay time" step="0.001">
   </div>
 </div>`;

// Use the actual speed trace as the seek bar. The orange marks are braking
// zones. Dotted rules mark sectors. Solid rules separate laps.
function trace(canvas, recording, session, compare) {
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  const { begin, end } = recording;
  const xAt = (t) => ((t - begin) / (end - begin)) * w;
  const level = (speed) =>
    (1 - Math.min(1, (3.6 * Math.abs(speed)) / session.player.spec.top)) * (h - 12) + 5;
  const line = new Path2D();
  let segment;
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  for (let i = 0; i <= w; i += 2) {
    const t = begin + ((end - begin) * i) / w;
    const p = recording.at(t).player;
    const y = level(p.speed);
    const { lap, pace } = compare(t, p.s);
    if (pace == null) segment = null;
    else {
      if (segment !== lap) line.moveTo(i, level(pace));
      else line.lineTo(i, level(pace));
      segment = lap;
    }
    if (p.brake) {
      ctx.fillStyle = "rgba(255,98,44," + p.brake * 0.72 + ")";
      ctx.fillRect(i, y, 2, h - y);
    }
    ctx.lineTo(i, y);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#fff9f2";
  ctx.stroke();
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fillStyle = "#fffaf024";
  ctx.fill();
  ctx.strokeStyle = "#75e4ff";
  ctx.lineWidth = 3.2;
  ctx.setLineDash([15, 6]);
  ctx.stroke(line);
  ctx.setLineDash([]);
  let elapsed = 0;
  for (const lap of [...session.lapHistory, { sectors: session.sectors, time: 0 }]) {
    lap.sectors.forEach((time, i) => {
      const x = xAt(time + elapsed);
      ctx.fillStyle = "#fffaf094";
      if (i === 2) ctx.fillRect(x, 0, 4, h);
      else for (let j = 0; j < h; j += 15) ctx.fillRect(x, j, 3, 8);
    });
    elapsed += lap.time;
  }
}

export function playback(dialog, units) {
  const get = (key) => dialog.querySelector(key);
  const time = get(".film-clock span"),
    total = get(".film-clock small");
  const speed = get(".film-speed b"),
    gear = get(".film-speed em"),
    range = get(".trace input");
  const [gas, brake] = dialog.querySelectorAll(".film-inputs i");
  const title = get(".film-title"),
    cam = get(".camera-view span"),
    play = get(".transport");
  const ruler = get(".trace"),
    split = get(".film-point"),
    prior = get(".film-pace");
  let compare;
  return {
    range,
    load(recording, session, reference) {
      range.min = recording.begin;
      range.max = recording.end.toFixed(3);
      total.textContent = " / " + stopwatch(recording.end);
      title.textContent = session.player.spec.name;
      compare = replayTiming(session, reference);
      trace(get(".trace canvas"), recording, session, compare);
      play.focus({ preventScroll: true });
    },
    update(frame, playing, view) {
      const p = frame.player;
      range.value = frame.time;
      range.setAttribute("aria-valuetext", stopwatch(frame.time));
      ruler.style.setProperty(
        "--played",
        (100 * (frame.time - Number(range.min))) / (range.max - range.min) + "%",
      );
      time.textContent = stopwatch(frame.time);
      const { lap, sector, pace, delta } = compare(frame.time, p.s);
      const gap = delta == null ? "" : Math.round(delta * 100);
      const margin =
        gap === "" ? "" : "   PB " + (gap < 0 ? "−" : gap > 0 ? "+" : "±") + (Math.abs(gap) / 100).toFixed(2);
      split.textContent = "L" + lap + " · S" + sector + margin;
      prior.hidden = pace == null;
      if (pace != null) prior.textContent = "PB  " + units.speed(pace) + " " + units.label;
      speed.textContent = units.speed(p.speed);
      gear.textContent = p.speed < 0 ? "R" : p.gear;
      gas.style.setProperty("--pressed", 100 * p.gas + "%");
      brake.style.setProperty("--pressed", 100 * p.brake + "%");
      cam.textContent = { trackside: "Trackside", chase: "Chase", nose: "Driver" }[view];
      play.dataset.playing = String(playing);
      play.setAttribute("aria-label", playing ? "Pause replay" : "Play replay");
    },
  };
}

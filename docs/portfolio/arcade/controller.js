// Standard browser gamepad layout. The conversion sketch has two driving
// profiles and a forced menu profile. Start, View and the lever have different
// button numbers in each, but the wheel and pedal axes are shared.
export function sampleController(device, previous, state, swap) {
  if (!device || device.mapping !== "standard" || !device.connected) return null;
  const scaled = (value, deadZone) => Math.min(1, Math.max(0, (Math.abs(value) - deadZone) / (1 - deadZone)));
  const mask = device.buttons.reduce((bits, b, i) => bits | (b.pressed && i < 16 ? 1 << i : 0), 0);
  const changed = mask & ~(previous?.mask || 0);
  const pressed = (i) => !!(changed & (1 << i));
  const axis = device.axes[0] || 0;
  // The cabinet firmware inserts a small offset on each side of center.
  const steer = Math.sign(axis) * scaled(axis, 0.2);
  const left = scaled(device.buttons[6]?.value || 0, 0.045);
  const right = scaled(device.buttons[7]?.value || 0, 0.045);
  const input = { steer, gas: swap ? left : right, brake: swap ? right : left };
  let profile = previous?.profile ?? "menu";
  if (pressed(0) || pressed(12) || pressed(13)) profile = "menu";
  if (pressed(2) || pressed(8) || pressed(9)) profile = "drive";
  const primary = pressed(0) || pressed(9);
  const view = pressed(8) || (profile === "menu" && pressed(1));
  const down = pressed(12) || pressed(4) || (profile === "drive" && pressed(1));
  const up = pressed(13) || pressed(5) || pressed(2);
  // Require a return through centre before another vehicle change.
  const edge = Math.abs(steer) > 0.61 ? Math.sign(steer) : Math.abs(steer) < 0.25 ? 0 : previous?.edge || 0;
  const turn = edge && !previous?.edge ? edge : 0;
  let action;
  if (state === "select") {
    if (primary) action = "start";
    else if (view) action = "event";
    else if (down || pressed(14) || turn < 0) action = "prev";
    else if (up || pressed(15) || turn > 0) action = "next";
    else if (pressed(3)) action = "assist";
    else if (pressed(10)) action = "inspect";
  } else if (state === "inspect") {
    if (primary || view) action = "closeInspect";
    else if (pressed(4) || pressed(14)) action = "priorModel";
    else if (pressed(5) || pressed(15)) action = "laterModel";
    else if (pressed(12)) action = "enlarge";
    else if (pressed(13)) action = "reduce";
    else if (pressed(10)) action = "fit";
  } else if (state === "drive") {
    if (primary) action = "pause";
    else if (pressed(10)) action = "recover";
    else if (view) action = "camera";
    else if (down) action = "down";
    else if (up) action = "up";
    else if (pressed(3)) action = "assist";
  } else if (state === "replay") {
    if (primary) action = "transport";
    else if (view) action = "backToRace";
    else if (pressed(3)) action = "camera";
    else if (down || pressed(14)) action = "earlier";
    else if (up || pressed(15)) action = "later";
  } else if (state === "help" && (primary || view)) action = "closeHelp";
  else if (state === "pause" || state === "finish") {
    if (primary) action = state === "finish" ? "restart" : "resume";
    else if (view) action = "select";
    else if (pressed(3)) action = "review";
  }
  return { profile, input, action, mask, edge, index: device.index };
}

export function pollController(previous, state, swap) {
  try {
    const pads = navigator.getGamepads?.();
    if (!pads) return null;
    const pad = previous
      ? pads[previous.index]
      : Array.from(pads).find((d) => d?.connected && d.mapping === "standard");
    return sampleController(pad, previous, state, swap);
  } catch {
    // Gamepads may be blocked in an embedded preview.
    return null;
  }
}

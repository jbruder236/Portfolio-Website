// Offline lap fixture shared by Node and Playwright. Only public controller
// inputs leave this file. This helper is excluded from the Pages build.
export function lapInput(p, c, pace = 0.858, delay = 0.54) {
  const along = Math.max(1, p.speed),
    ahead = 5 + along * delay;
  const grip = p.asphaltGrip;
  const speed = c.safeSpeed(p.s + Math.max(4, along * 0.32), grip) * pace;
  const target = c.road(p.s + ahead),
    at = c.road(p.s, p.offset);
  const alpha = at.yaw - p.heading - Math.atan2(target.x - at.x, target.z - at.z);
  const steer = Math.max(
    -1,
    Math.min(1, (((2 * Math.sin(alpha)) / ahead) * (along * along + 15)) / (grip * 1.28) - p.yawRate * 0.12),
  );
  return {
    steer,
    gas: Math.min(1, Math.max(0, (speed - p.speed) * 0.42 + 0.2)),
    brake: Math.min(1, Math.max(0, (p.speed - speed) * 0.36)),
  };
}

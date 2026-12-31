// Use a single aspect-correct projection for the picker, HUD and live markers.
export function projectRoute({ bounds }) {
  const scale = Math.min(394 / bounds.x.span, 340 / bounds.z.span);
  return ({ x, z }) => [228 + (x - bounds.x.mid) * scale, 200 + (z - bounds.z.mid) * scale];
}

export function routeIcon(circuit) {
  const project = projectRoute(circuit);
  const points = circuit.mapPoints.filter((_, i) => i % 2 === 0).map((p) => project(p).map(Math.round));
  const [x, y] = points[0];
  return `<svg class="route" viewBox="0 0 456 400" aria-hidden="true"><path d="M${points.join("L")}Z"/><circle cx="${x}" cy="${y}" r="20"/></svg>`;
}

export function courseMap(map) {
  const ctx = map.getContext("2d");
  const track = document.createElement("canvas");
  track.width = map.width;
  track.height = map.height;
  const c = track.getContext("2d");
  let project, current;
  function trace(circuit) {
    current = circuit;
    project = projectRoute(circuit);
    c.clearRect(0, 0, track.width, track.height);
    c.beginPath();
    for (const point of circuit.mapPoints) c.lineTo(...project(point));
    c.closePath();
    c.lineJoin = "round";
    c.strokeStyle = "#080815c9";
    c.lineWidth = 21;
    c.stroke();
    c.strokeStyle = "#fffefaed";
    c.lineWidth = 10;
    c.stroke();
    const start = circuit.road(0);
    c.save();
    c.translate(...project(start));
    c.rotate(-start.yaw);
    c.fillStyle = "#ff773d";
    c.fillRect(-18, -5, 36, 10);
    c.restore();
  }
  return (session) => {
    if (current !== session.circuit) trace(session.circuit);
    ctx.clearRect(0, 0, map.width, map.height);
    ctx.drawImage(track, 0, 0);
    for (const rival of [...session.rivals, session.player]) {
      if (rival.retired) continue;
      const [x, y] = project(current.road(rival.s, rival.offset));
      const main = rival === session.player;
      ctx.beginPath();
      ctx.arc(x, y, main ? 17 : 11, 0, Math.PI * 2);
      ctx.fillStyle = main ? "#ff6330" : "#dffbff";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#11131a";
      ctx.stroke();
    }
  };
}

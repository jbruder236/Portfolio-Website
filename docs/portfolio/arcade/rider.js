import * as T from "../../web/vendor/three.module.min.js";
import { createModel, paint, PI, TAU, vec } from "../../web/model.js";
import { helmet } from "../../web/helmet.js";
import { group, mesh } from "./parts.js";

const { leather, rubber, metal } = paint;
const black = 0x191b20,
  slate = 0x32343b,
  offwhite = 0xe7e8e4;
const clamp = T.MathUtils.clamp;
const ease = T.MathUtils.smoothstep;

// The sleeve runs down the local y axis. The joints control the length
// and the amount of bend, without changing its cross section.
function sleeve(m, length, forearm, jacket, accent) {
  const { rod, surface } = m;
  const cuff = forearm ? 0.043 : 0.061;
  const upper = forearm ? 0.066 : 0.082;
  const profile = (t, a, d = 0) => {
    const y = t * length;
    const crease = forearm ? t : 1 - t;
    const seam = 0.0023 * Math.sin(3 * a + 7 * t) + 0.0021 * Math.cos(4 * a - 6 * t);
    const r =
      T.MathUtils.lerp(upper, cuff, t) +
      0.008 * Math.sin(PI * t) +
      seam +
      0.0038 * Math.sin(t * 33 + 0.85 * Math.cos(2 * a)) * (1 - crease) +
      d;
    return [r * Math.sin(a), y, r * 0.891 * Math.cos(a)];
  };
  const band = (a, b, c, finish = leather, count = 2) =>
    surface(14, count, (u, v) => profile(a + (b - a) * v, u * TAU), c, finish);
  // Share the boundary on each panel. Overlapping bands shimmer at a distance.
  if (forearm) {
    m.oval(0, 0.001, 0, 0.071, 0.072, 0.072, black, rubber);
    band(0, 0.32, slate, leather, 6);
    band(0.32, 0.376, offwhite);
    band(0.376, 0.688, jacket, leather, 7);
    band(0.688, 0.731, accent);
    band(0.731, 1, black, rubber, 5);
  } else {
    m.oval(0, 0.014, 0, 0.086, 0.081, 0.081, accent, leather);
    band(0, 0.297, accent, leather, 5);
    band(0.297, 0.341, black, rubber);
    band(0.341, 0.466, offwhite);
    band(0.466, 0.826, jacket, leather, 8);
    band(0.826, 1, slate, rubber, 4);
  }
  rod([0, length - 0.026, 0], [0, length + 0.009, 0], cuff, black, leather, 12);
}

function glove(m, side, color) {
  const { oval, rod, box } = m;
  oval(0, 0.007, 0, 0.055, 0.039, 0.052, black, leather);
  box(0, 0.034, 0.008, 0.086, 0.025, 0.056, slate, rubber, [0.156, 0, 0], 0.01);
  for (let i = 0; i < 4; i++) {
    const x = side * (i - 1.5) * 0.022;
    const z = 0.039 - i * 0.004;
    rod([x, 0.031, z - 0.017], [x, 0.012, z + 0.011], 0.012, black, leather, 7);
    rod([x, 0.012, z + 0.009], [x, -0.022, z * 0.76], 0.011, black, leather, 7);
    rod([x, 0.038, z - 0.021], [x, 0.033, z - 0.007], 0.009, color, rubber, 6);
  }
  rod([-side * 0.033, 0.009, -0.016], [-side * 0.044, -0.021, 0.02], 0.017, slate, leather, 8);
}

// A single curved jacket from the waist to the shoulder yoke. Reflective
// strips and panel seams sample that surface so they move with the fabric.
function jacket(m, coat, accent, trail) {
  const { rod, pipe, surface, oval } = m;
  const length = 0.509;
  const path = new T.CatmullRomCurve3(
    [
      vec(0.154, 0.018, 0.129),
      vec(0.172, 0.086, 0.139),
      vec(0.161, 0.174, 0.116),
      vec(0.172, 0.251, 0.119),
      vec(0.19, 0.347, 0.131),
      vec(0.207, 0.432, 0.126),
      vec(0.195, 0.468, 0.11),
      vec(0.12, 0.492, 0.083),
      vec(0.063, 0.501, 0.062),
    ],
    false,
    "catmullrom",
    0.43,
  );
  const garment = (u, v, d = 0) => {
    const p = path.getPoint(v);
    const a = u * TAU;
    const folds =
      0.003 * Math.cos(6 * a + 14 * v) + 0.005 * Math.sin(46 * v + Math.cos(a) * 2) * Math.sin(PI * v);
    const smooth = Math.sin(v * PI);
    const r = p.x + d + folds;
    return [Math.sin(a) * r, p.y, Math.cos(a) * (p.z + folds + d) - 0.025 * smooth];
  };
  const stripe = (a, b, low, high, color, d = 0.005) => {
    surface(
      18,
      9,
      (u, v) => garment(T.MathUtils.lerp(a, b, u), T.MathUtils.lerp(low(u), high(u), v), d),
      color,
      leather,
    );
  };
  surface(36, 31, garment, coat, leather);
  for (const s of [-1, 1]) {
    const side = (a, b, lo, hi, tint, d) => stripe(a * s, b * s, lo, hi, tint, d);
    side(
      0.189,
      0.321,
      (u) => 0.156,
      (u) => 0.713 + 0.066 * Math.sin(u * PI),
      slate,
    );
    side(
      0.141,
      0.328,
      (u) => 0.57 + 0.042 * u,
      (u) => 0.677 + 0.04 * u,
      accent,
      0.011,
    );
    side(
      0.323,
      0.49,
      (u) => 0.671 - 0.144 * u,
      (u) => 0.744 - 0.138 * u,
      accent,
      0.008,
    );
    side(
      0.315,
      0.49,
      (u) => 0.644 - 0.144 * u,
      (u) => 0.664 - 0.144 * u,
      offwhite,
      0.009,
    );
    side(
      0.025,
      0.211,
      (u) => 0.595 + 0.056 * u,
      (u) => 0.618 + 0.056 * u,
      offwhite,
      0.008,
    );
    side(
      0.314,
      0.422,
      (u) => 0.196 + 0.11 * u,
      (u) => 0.219 + 0.11 * u,
      accent,
    );
    side(
      0.424,
      0.448,
      (u) => 0.196,
      (u) => 0.523,
      slate,
      0.01,
    );
    // Folded collar and shoulder pads.
    oval(s * 0.151, 0.451, -0.006, 0.085, 0.056, 0.079, accent, leather);
    if (!trail)
      pipe(
        Array.from({ length: 11 }, (_, i) =>
          garment(s * (0.405 + (0.069 * i) / 10), 0.524 + i * 0.022, 0.012),
        ),
        0.0062,
        black,
        rubber,
        12,
      );
  }
  stripe(
    0,
    1,
    () => 0.113,
    () => 0.162,
    black,
  );
  stripe(
    0.361,
    0.639,
    (u) => 0.171,
    (u) => 0.195,
    slate,
  );
  pipe(
    Array.from({ length: 18 }, (_, i) => garment(0, 0.11 + 0.046 * i, 0.006)),
    0.0068,
    black,
    rubber,
    20,
  );
  rod([0, 0.448, 0], [0, length + 0.013, 0.018], 0.096, black, leather, 18);
  rod([0, length - 0.005, 0.016], [0, length + 0.012, 0.021], 0.099, slate, rubber, 19);
  rod([0, 0.473, 0.011], [0, 0.61, 0.059], 0.077, black, leather, 15);
}

// Feet sit on the rearsets. Fit the knees around the sides of the tank,
// with hem panels and sliders facing outward.
function legs(m, hip, spec, accent) {
  const { rod, oval, shell, box, surface } = m;
  const trail = spec.trail;
  const hipPoint = hip.toArray();
  oval(...hipPoint, 0.193, 0.123, 0.148, black, leather, [0.331, 0, 0]);
  for (const s of [-1, 1]) {
    const knee = vec(s * (trail ? 0.228 : 0.242), hip.y - (trail ? 0.298 : 0.248), trail ? 0.172 : 0.061);
    const ankle =
      spec.id === "gs"
        ? vec(s * 0.291, 0.401, -0.359)
        : vec(s * (trail ? 0.207 : 0.241), trail ? 0.52 : 0.446, trail ? -0.15 : -0.309);
    function span(a, b, r0, r1) {
      const axis = b.clone().sub(a).normalize(),
        out = axis
          .clone()
          .cross(vec(0, 1, 0))
          .normalize(),
        across = axis.clone().cross(out);
      const skin = (t, v, d = 0) => {
        const radius =
          r0 + (r1 - r0) * v + d + 0.0045 * Math.sin(43 * v + 3 * Math.cos(t)) + 0.008 * Math.sin(v * PI);
        return a
          .clone()
          .lerp(b, v)
          .addScaledVector(out, radius * Math.cos(t) * 0.92)
          .addScaledVector(across, radius * Math.sin(t))
          .toArray();
      };
      surface(17, 22, (u, v) => skin(TAU * u, v), 0x252831, leather);
      return skin;
    }
    const thigh = span(hip.clone().add(vec(s * 0.098, 0, 0)), knee, 0.116, 0.083);
    const edge = s > 0 ? PI : 0;
    for (const [offset, width, finish] of [
      [0, 0.341, slate],
      [0.262, 0.063, offwhite],
    ]) {
      surface(
        5,
        16,
        (u, v) => thigh(edge + s * (offset + width * (2 * u - 1)), 0.096 + 0.785 * v, 0.004 + offset * 0.013),
        finish,
        leather,
      );
    }
    span(knee, ankle, 0.082, 0.06);
    oval(...knee, 0.083, 0.082, 0.086, black, leather);
    oval(knee.x + s * 0.057, knee.y + 0.004, knee.z + 0.01, 0.043, 0.074, 0.068, slate, rubber);
    oval(knee.x + s * 0.087, knee.y, knee.z + 0.017, 0.019, 0.053, 0.046, trail ? black : accent, rubber);
    // Reinforced shins, ankle buckles, toe caps and a sole over the peg.
    const foot = ankle.toArray();
    const upper = ankle.clone().lerp(knee, 0.52);
    rod(ankle, upper, 0.082, black, leather, 15);
    rod(ankle.clone().lerp(knee, 0.426), upper, 0.084, slate, rubber, 15);
    for (const t of [0.158, 0.394]) {
      const p = ankle.clone().lerp(knee, t);
      box(s * (Math.abs(p.x) + 0.078), p.y, p.z, 0.014, 0.027, 0.078, slate, rubber, [0.91, 0, 0], 0.004);
      box(s * (Math.abs(p.x) + 0.084), p.y, p.z, 0.011, 0.014, 0.045, 0x878993, metal, [0.91, 0, 0], 0.002);
    }
    m.group(foot, [0, s * 0.043, 0], () => {
      shell(
        [
          [-0.069, 0, 0.031, 0.036, 0.034],
          [-0.042, -0.009, 0.061, 0.074, 0.047],
          [0.013, -0.003, 0.063, 0.078, 0.051],
          [0.089, -0.018, 0.061, 0.048, 0.037],
          [0.162, -0.031, 0.061, 0.027, 0.025],
          [0.203, -0.04, 0.04, 0.016, 0.012],
        ],
        black,
        leather,
        0.646,
        14,
      );
      box(0, -0.063, 0.064, 0.125, 0.025, 0.274, 0x23252b, rubber, [], 0.01);
      box(0, -0.001, 0.119, 0.109, 0.025, 0.041, slate, rubber, [0.254, 0, 0], 0.009);
    });
  }
}

const up = vec(0, 1, 0);
const upperLength = 0.303,
  lowerLength = 0.303;

// Intersect shoulder and wrist spheres to get the elbow circle, then
// project an outward, downward guide onto that circle's plane. This
// keeps the elbow on the same side even when the bars reverse at rest.
export function elbowPosition(shoulder, grip, s, out, axis) {
  axis.subVectors(grip, shoulder);
  const d = Math.max(1e-6, axis.length());
  axis.multiplyScalar(1 / d);
  const along = (d * d + upperLength ** 2 - lowerLength ** 2) / (2 * d);
  const radius = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
  out.set(0.54 * s, -1, -0.541);
  return out
    .addScaledVector(axis, -axis.dot(out))
    .normalize()
    .multiplyScalar(radius)
    .addScaledVector(axis, along)
    .add(shoulder);
}

function segment(node, from, to, length, scratch) {
  scratch.subVectors(to, from);
  node.position.copy(from);
  node.scale.y = scratch.length() / length;
  node.quaternion.setFromUnitVectors(up, scratch.normalize());
}

// Keep the pose a pure function of the current simulation sample. Seeking
// in replay, reversing direction and swapping bikes all use the same rig.
export function outfit(body, front, spec, mat, geometry) {
  const rider = group(body);
  rider.name = "Rider";
  function part(name, build) {
    const m = createModel();
    build(m);
    const result = mesh(rider, mat, geometry(m));
    result.name = name;
    return result;
  }
  const trail = !!spec.trail,
    klr = spec.id === "klr";
  const accent = klr ? 0x4c5156 : spec.color;
  const coat = klr ? 0xc7c8c6 : 0x242730;
  const gs = spec.id === "gs";
  const hip = trail ? vec(0, 1.016, -0.178) : gs ? vec(0, 0.935, -0.358) : vec(0, 0.919, -0.303);
  part("Leathers", (m) => legs(m, hip, spec, accent));
  const back = part("Jacket", (m) => jacket(m, coat, accent, trail));
  back.position.copy(hip);
  const head = part("Helmet", (m) =>
    m.group([0, 0, 0], [], () => helmet(m, klr ? 0xeaece7 : offwhite, accent, true, trail), 0.958),
  );
  const arms = [-1, 1].map((s) => ({
    s,
    top: part("Upper arm", (m) => sleeve(m, upperLength, false, coat, accent)),
    fore: part("Gauntlet", (m) => sleeve(m, lowerLength, true, coat, accent)),
    fist: part("Glove", (m) => glove(m, s, klr ? slate : accent)),
    grip: vec(
      s * (trail ? 0.307 : gs ? 0.278 : 0.292),
      trail ? 1.138 : gs ? 0.953 : 0.992,
      trail ? 0.349 : gs ? 0.343 : front.hub.position.z - 0.316,
    ).sub(front.hub.position),
  }));
  const local = new T.Quaternion(),
    shoulder = vec(),
    elbow = vec(),
    axis = vec();
  function pose(p) {
    const speed = Math.abs(p.speed);
    const tuck = ease(speed, 8, 53) * (1 - 0.84 * ease(-p.acceleration, 2.5, 10.5));
    const turn = clamp(p.lean, -0.88, 0.88);
    const yaw = clamp(-p.wheel * 0.502 - turn * 0.072, -0.34, 0.34);
    let pitch = trail ? 0.267 + 0.19 * tuck : 0.637 + 0.277 * tuck;
    local.copy(body.quaternion).invert();
    for (const { grip, fist } of arms) {
      fist.position
        .copy(grip)
        .applyQuaternion(front.hub.quaternion)
        .add(front.hub.position)
        .applyQuaternion(local);
      fist.quaternion.copy(local).multiply(front.hub.quaternion);
    }
    // Reach forward from the hips at low-speed steering lock. This
    // preserves the actual sleeve lengths even on the longest bars.
    for (let i = 0; i < 5; i++) {
      back.rotation.set(pitch, yaw, (trail ? 0.076 : 0.174) * turn, "YZX");
      let reach = 0;
      for (const { s, fist } of arms) {
        shoulder
          .set(s * 0.186, 0.426, 0)
          .applyQuaternion(back.quaternion)
          .add(hip);
        reach = Math.max(reach, shoulder.distanceTo(fist.position));
      }
      const stretch = reach - (upperLength + lowerLength - 0.017);
      if (stretch < 0.001) break;
      pitch += stretch * 2.64;
    }
    // Counter-roll the helmet and look into the turn.
    head.position.set(0, 0.605, 0.069).applyQuaternion(back.quaternion).add(hip);
    head.position.y += 0.049;
    head.rotation.set(0.023 + 0.047 * tuck, yaw * 1.55 - turn * 0.182, -0.448 * turn, "YXZ");
    for (const { s, top, fore, fist } of arms) {
      shoulder
        .set(s * 0.186, 0.426, 0)
        .applyQuaternion(back.quaternion)
        .add(hip);
      elbowPosition(shoulder, fist.position, s, elbow, axis);
      segment(top, shoulder, elbow, upperLength, axis);
      segment(fore, elbow, fist.position, lowerLength, axis);
    }
  }
  rider.visible = false;
  return { rider, pose, helmet: head };
}

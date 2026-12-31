// Bodywork shared between the parked ST4, the showroom and the race.
// Dimensions are visual estimates in metres. Z runs towards the headlamp.
import * as T from "./vendor/three.module.min.js";
import { createModel, PI, TAU, paint, vec } from "./model.js";

const { metal, lacquer, glass, rubber } = paint;
const red = 0xc0171c,
  dark = 0x6f0b12,
  black = 0x18191e,
  iron = 0x42444b;
const alloy = 0xa9a7a2,
  chrome = 0xe8e9ea;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const signed = (x, power) => Math.sign(x) * Math.abs(x) ** power;

export function onStand(m, build) {
  m.group([-0.165, 0.0004, -1.82], [0, -0.295, -0.137], build);
}

function screen(u, v) {
  const a = 2 * u - 1;
  const w = 0.129 + 0.026 * Math.sin(v * PI * 0.71);
  return [
    a * w,
    0.958 + 0.254 * v + 0.012 * a * a - 0.038 * a * a * v + 0.008 * Math.sin(PI * v),
    0.782 - 0.23 * v - 0.127 * a * a + 0.017 * Math.sin(v * PI),
  ];
}

// The opaque room pass writes the depth of its nearest surface. The same
// transparent screen can then be drawn over the dials in all three views.
export function windscreen(parked = false) {
  return clearScreen(screen, "ST4", parked);
}

export function clearScreen(profile, model, parked = false) {
  const m = createModel();
  const shape = () => m.surface(22, 10, profile, 0xffffff, glass);
  if (parked) onStand(m, shape);
  else shape();
  const material = new T.ShaderMaterial({
    uniforms: { visibility: { value: 1 } },
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    vertexShader: `
     varying vec3 point,axis;
     void main(){
       axis=mat3(modelMatrix)*normal;
       vec4 p=modelMatrix*vec4(position,1.);
       point=p.xyz;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
    fragmentShader: `
     varying vec3 point,axis;
     uniform float visibility;
     void main(){
       vec3 n=normalize(axis), v=normalize(cameraPosition-point);
       vec3 r=reflect(-v,n);
       float fresnel=pow(1.-min(1.,abs(dot(v,n))),3.);
       float glow=pow(max(0.,dot(r,normalize(vec3(-.64,.68,.28)))),15.);
       float rail=1.-smoothstep(.011,.061,abs(abs(r.x+.061*r.y)-.435));
       float sky=smoothstep(.08,.94,r.y);
       vec3 shade=mix(vec3(.045,.087,.128),vec3(.45,.60,.79),sky);
       vec3 tint=mix(shade,vec3(.91,.96,1.),rail*.42+glow*.49);
       gl_FragColor=vec4(tint,visibility*min(.82,.31+.42*fresnel+.09*sky+glow*.194+rail*.128));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  });
  const shield = new T.Mesh(m.finish(), material);
  shield.name = model + " windscreen";
  return shield;
}

// The projector and the fluted high beam share one pressed cover. Filter
// its narrow ribs away on distant bikes and on smaller render targets.
export const optic = `
 vec3 touringLens(vec2 coordinates,vec3 eye){
   vec2 p=(coordinates-.5)*vec2(4.,2.);
   vec2 q=p-vec2(.655,.028);
   float d=length(q);
   float aa=clamp(.55*fwidth(d),.014,.23);
   float ribs=sin(73.*p.x+1.7*p.y);
   float detail=1.-smoothstep(.019,.108,fwidth(p.x));
   float band=.56+.4*sin(7.5*p.y+1.57*eye.y-1.2*p.x);
   float floorLine=smoothstep(-.685,-.564,p.y);
   vec3 chrome=vec3(.566,.608,.677)+vec3(.36,.327,.221)*band;
   chrome*=.51+.49*floorLine;
   vec2 cup=p+vec2(.83,-.015);
   float farSide=1.-smoothstep(.615,.69,length(cup));
   chrome=mix(chrome, vec3(.697,.75,.82)*(.85+.24*sin(cup.y*11.+eye.y*2.91)+.09*cos(cup.x*31.)*detail),farSide);
   chrome+=(.147*ribs+.193*pow(max(0.,sin(73.*p.x+2.34)),6.))*detail;
   float ring=1.-smoothstep(.615-aa,.615+aa,d);
   chrome=mix(chrome,vec3(.884,.86,.779)*(.85+.17*cos(q.y*15.)),ring);
   vec2 b=q+.12*eye.xy;
   float rim=smoothstep(.381,.514,d);
   vec3 lens=vec3(.119,.152,.196)+vec3(.23,.238,.265)*pow(1.-min(1.,d*1.84),2.)+rim*vec3(.19,.185,.16);
   lens+=vec3(.113,.124,.171)*smoothstep(.05,.17,b.y);
   lens+=vec3(.52,.56,.611)*exp(-dot(b+vec2(.162,-.188),b+vec2(.162,-.188))*61.);
   lens+=vec3(.27,.185,.092)*exp(-pow(abs(b.y+.078)*21.,2.));
   vec3 glass=mix(lens,chrome,smoothstep(.515-aa,.515+aa,d));
   return min(glass,vec3(1.07));
 }
`;

function headlamp(m) {
  const { surface, pipe, rod } = m;
  const lens = (u, r, depth = 0) => {
    const a = signed(Math.cos(TAU * u), 0.74) * r;
    const b = signed(Math.sin(TAU * u), 0.713) * r;
    return [
      0.13 * a * (1 + 0.071 * b),
      0.82 + 0.063 * b - 0.006 * a * a,
      0.914 - 0.035 * a * a - 0.016 * b - 0.011 * b * b + depth,
      0.5 + 0.5 * a,
      0.5 + 0.5 * b,
    ];
  };
  const lip = (u, r, offset) => lens(u, r, offset).slice(0, 3);
  surface(52, 9, (u, v) => lens(u, 0.0001 + 0.9999 * v), 0xe8e0d5, paint.projector);
  surface(52, 1, (u, v) => lip(u, 0.992 + 0.035 * v, -0.0007), 0x9c9791, metal);
  surface(
    52,
    3,
    (u, v) => lip(u, 1.025 + 0.063 * v, -0.0018 - 0.005 * v + 0.0015 * Math.sin(v * PI)),
    black,
    rubber,
  );
  // Sweep the nose from the gasket back to the steering head.
  // The opening and the lens share a contour, including the bevel.
  const paths = new Map();
  const fairingPoint = (u, t) => {
    if (!paths.has(u)) {
      const a = u * TAU;
      const x = signed(Math.cos(a), 0.766);
      const y = signed(Math.sin(a), 0.794);
      const section = (z, w, h, up, lo) => vec(w * x, h + y * (y > 0 ? up : lo), z);
      const first = vec(...lip(u, 1.082, -0.0058));
      const points = [
        first,
        section(0.876 - 0.032 * x * x - 0.029 * Math.max(0, y), 0.185, 0.811, 0.111, 0.102),
        section(0.759, 0.239, 0.814, 0.152, 0.153),
        section(0.645, 0.248, 0.805, 0.099, 0.136),
        section(0.532, 0.236, 0.746, 0.065, 0.084),
        section(0.403, 0.231, 0.707, 0.058, 0.066),
        section(0.257, 0.196, 0.672, 0.036, 0.043),
        section(0.131, 0.135, 0.662, 0.008, 0.017),
      ];
      paths.set(u, new T.CatmullRomCurve3(points, false, "catmullrom", 0.42));
    }
    return paths
      .get(u)
      .getPoint(t / 7)
      .toArray();
  };
  surface(52, 28, (u, v) => fairingPoint(u, 7 * v), red, lacquer);
  // The intake follows the lower contour, with two proud metal vanes.
  const intake = (u, v, d = 0) => {
    const x = 2 * u - 1;
    const rib = 0.75 + Math.asin(0.541 * x) / TAU;
    const p = fairingPoint(rib, 0.21 + (1 - v) * 0.768 - 0.09 * x * x * (1 - v));
    p[1] -= 0.0028 + d * 0.72;
    p[2] += 0.0035 + d * 0.75;
    return p;
  };
  surface(22, 3, (u, v) => intake(u, v), 0x0c0c12, rubber);
  for (const k of [0.33, 0.69]) {
    surface(22, 1, (u, v) => intake(0.029 + 0.942 * u, k + 0.071 * v, 0.004 + 0.006 * (1 - v)), iron, metal);
    if (!m.draft)
      pipe(
        Array.from({ length: 12 }, (_, i) => intake(0.029 + (0.942 * i) / 11, k, 0.0106)),
        0.00125,
        alloy,
        metal,
        15,
      );
  }
  for (const u of [0.068, 0.311, 0.689, 0.932])
    rod(intake(u, 0.14, 0.003), intake(u, 0.93, 0.003), 0.0025, iron, metal, 5);
  // Bend the indicator over the shoulder of the same shell.
  for (const s of [-1, 1]) {
    const turn = (t, v, depth = 0) => {
      const edge = 2 * v - 1;
      const w = 0.032 * (1.31 - 0.64 * t) * Math.sin(t * PI) ** 0.56;
      const a = 0.005 - 0.044 * (t - 0.5) + w * edge;
      const p = fairingPoint(s > 0 ? a : 0.5 - a, 2.93 - 1.79 * t);
      const k = 0.0038 + depth + (0.0053 * (1 - edge * edge) * w) / 0.04;
      p[0] += s * k;
      p[2] += k * t;
      return p;
    };
    surface(16, 6, (u, v) => turn(u, v, -0.0035), 0x4e2825, rubber);
    surface(8, 6, (u, v) => turn(0.009 + 0.454 * u, 0.051 + v * 0.898), 0xb96325, paint.reflector);
    surface(8, 6, (u, v) => turn(0.463 + 0.531 * u, 0.051 + v * 0.898), 0xb9bab7, paint.reflector);
    if (!m.draft)
      for (let j = 1; j < 14; j++) {
        pipe(
          [0.08, 0.5, 0.91].map((v) => turn(j / 14, v, 0.0006)),
          0.00091,
          j > 6 ? alloy : 0xffbf68,
          metal,
          5,
        );
      }
    if (!m.draft) {
      const edge = Array.from({ length: 17 }, (_, i) => {
        const n = i / 16;
        // Run the joint just below the indicator.
        const p = fairingPoint((s > 0 ? 1 : 0.5) - s * (0.097 - 0.041 * n), 1.35 + 3.69 * n);
        p[0] += 0.0014 * s;
        return p;
      });
      pipe(edge, 0.0022, dark, rubber, 24);
    }
  }
}
// Roll the side skin around an open duct. Both loops run from the
// leading edge over the top and back along the sill. Each ring under
// the lip turns into the dark airbox behind it.
function sidePanel(m, s) {
  const { surface, pipe, rod } = m;
  const contour = (path) =>
    new T.CatmullRomCurve3(
      path.map(([x, y, z]) => vec(x * s, y, z)),
      true,
      "catmullrom",
      0.32,
    );
  const outline = contour([
    [0.213, 0.679, 0.734],
    [0.242, 0.697, 0.653],
    [0.258, 0.721, 0.511],
    [0.253, 0.726, 0.377],
    [0.231, 0.705, 0.249],
    [0.219, 0.661, 0.152],
    [0.196, 0.614, 0.054],
    [0.188, 0.565, -0.023],
    [0.18, 0.523, -0.062],
    [0.189, 0.482, -0.066],
    [0.206, 0.414, 0.015],
    [0.231, 0.371, 0.094],
    [0.238, 0.332, 0.219],
    [0.23, 0.332, 0.327],
    [0.219, 0.4, 0.445],
    [0.218, 0.529, 0.594],
  ]);
  const duct = contour([
    [0.244, 0.541, 0.411],
    [0.247, 0.579, 0.378],
    [0.243, 0.613, 0.331],
    [0.234, 0.629, 0.284],
    [0.225, 0.611, 0.22],
    [0.218, 0.585, 0.154],
    [0.211, 0.559, 0.09],
    [0.207, 0.536, 0.049],
    [0.209, 0.512, 0.043],
    [0.212, 0.491, 0.075],
    [0.221, 0.465, 0.137],
    [0.224, 0.45, 0.199],
    [0.229, 0.434, 0.252],
    [0.236, 0.441, 0.3],
    [0.242, 0.467, 0.354],
    [0.244, 0.507, 0.392],
  ]);
  const skin = (u, v) => {
    const p = duct.getPoint(u).lerp(outline.getPoint(u), v);
    p.x += s * (0.005 * Math.sin(v * PI) + 0.001 * Math.sin(v * TAU));
    const w =
      T.MathUtils.smoothstep(p.y, 0.52, 0.578) *
      (1 - T.MathUtils.smoothstep(Math.abs(p.z - 0.538), 0.129, 0.18));
    p.x += (s * 0.258 - p.x) * w;
    return p.toArray();
  };
  surface(48, 9, skin, red, lacquer);
  surface(
    48,
    1,
    (u, v) => {
      const p = duct.getPoint(u);
      p.x -= s * v * 0.021;
      p.y += (p.y - 0.55) * 0.07 * v;
      p.z += (p.z - 0.233) * 0.07 * v;
      return p.toArray();
    },
    dark,
    lacquer,
  );
  surface(
    48,
    1,
    (u, v) => {
      const p = duct.getPoint(u);
      p.y += (p.y - 0.55) * (0.07 + 0.04 * v);
      p.z += (p.z - 0.233) * (0.07 + 0.04 * v);
      p.x -= s * (0.021 + 0.112 * v);
      return p.toArray();
    },
    0x222329,
    rubber,
  );
  // The thin return at the leading edge faces the front wheel.
  surface(
    48,
    1,
    (u, v) => {
      const p = outline.getPoint(u);
      p.x -= s * v * (p.z > 0.52 ? 0.036 : 0.022);
      p.y -= 0.002 * v;
      return p.toArray();
    },
    dark,
    lacquer,
  );
  // The underside rolls towards the sump, while the top joins the
  // shoulder. Use the same edge samples on adjoining panels.
  surface(
    14,
    4,
    (u, v) => {
      const p = outline.getPoint(0.621 + 0.277 * u);
      const end = vec(s * (0.147 + 0.069 * Math.sin(u * PI)), 0.274, -0.055 + 0.426 * u);
      p.lerp(end, v);
      p.x += s * 0.006 * Math.sin(v * PI);
      return p.toArray();
    },
    red,
    lacquer,
  );
  surface(
    21,
    4,
    (u, v) => {
      const p = outline.getPoint((0.959 + 0.431 * u) % 1);
      p.x -= s * 0.087 * v;
      p.y += v * (0.042 - 0.029 * u);
      return p.toArray();
    },
    red,
    lacquer,
  );
  if (!m.draft) {
    const seam = Array.from({ length: 16 }, (_, i) => outline.getPoint(0.617 + (0.265 * i) / 15));
    pipe(seam, 0.0025, dark, rubber, 22);
    const strip = Array.from({ length: 12 }, (_, i) => skin(0.028 + i * 0.033, 1));
    pipe(strip, 0.0022, 0x4a0c10, rubber, 24);
    for (const t of [0.106, 0.213, 0.343, 0.509, 0.749, 0.925]) {
      const p = vec(...skin(t, 0.88));
      rod(p, p.clone().add(vec(0.004 * s, 0, 0)), 0.0056, chrome, metal, 8);
    }
  }
}

function fairing(m) {
  const { shell, box, rod, pipe, surface } = m;
  // Main radiator and the lower pan wrapping under the exhaust.
  box(0, 0.552, 0.393, 0.36, 0.294, 0.062, 0x14161b, rubber, [0.276, 0, 0], 0.021);
  if (!m.draft)
    for (let i = 0; i < 17; i++) {
      const y = 0.425 + i * 0.0157;
      box(0, y, 0.428 + (y - 0.545) * 0.283, 0.353, 0.0035, 0.008, 0x545356, metal);
    }
  if (!m.draft)
    for (let i = -8; i <= 8; i++)
      rod([0.019 * i, 0.421, 0.397], [0.019 * i, 0.68, 0.468], 0.0016, 0x383a40, metal, 4);
  shell(
    [
      [-0.157, 0.224, 0.101, 0.013, 0.018],
      [-0.096, 0.255, 0.161, 0.043, 0.087],
      [0.001, 0.264, 0.195, 0.113, 0.104],
      [0.152, 0.281, 0.234, 0.133, 0.101],
      [0.25, 0.289, 0.233, 0.107, 0.098],
      [0.327, 0.302, 0.219, 0.085, 0.088],
      [0.38, 0.277, 0.201, 0.051, 0.044],
      [0.384, 0.272, 0.123, 0.028, 0.022],
    ],
    red,
    lacquer,
    0.625,
    20,
  );

  for (const s of [-1, 1]) {
    // Fins, side frames, the suspension pickup and the rear subframe.
    const pivot = [s * 0.144, 0.488, -0.104],
      top = [s * 0.158, 0.651, -0.182],
      neck = [s * 0.157, 0.837, 0.392],
      tail = [s * 0.152, 0.742, -0.536];
    rod(pivot, neck, 0.018, alloy);
    rod([s * 0.145, 0.588, 0.072], top, 0.016, alloy);
    rod(pivot, top, 0.017, iron);
    rod(pivot, [s * 0.152, 0.672, 0.078], 0.017, alloy);
    rod(top, [s * 0.151, 0.541, -0.237], 0.014, alloy);
    rod([s * 0.151, 0.541, -0.237], tail, 0.015, iron);
    rod(top, tail, 0.017, alloy);
    rod(pivot, [s * 0.151, 0.541, -0.237], 0.017, chrome);
    const front = [s * 0.169, 0.675, 0.286];
    rod(front, [s * 0.162, 0.664, 0.002], 0.013, alloy);
    rod(front, neck, 0.013, alloy);
    const rear = [s * 0.143, 0.58, -0.449];
    rod([s * 0.161, 0.708, -0.356], rear, 0.012, alloy);
    rod([s * 0.157, 0.721, -0.534], rear, 0.012, alloy);
    rod(rear, [s * 0.221, 0.58, -0.449], 0.009, iron);

    sidePanel(m, s);
  }
  // Core under the tank. Leave light through the trellis, and tie both
  // ends of the damper to the crossmembers.
  box(0, 0.612, 0.15, 0.347, 0.205, 0.429, 0x23252a, rubber, [0.212, 0, 0], 0.064);
  box(0, 0.669, -0.289, 0.252, 0.129, 0.298, 0x21212a, rubber, [-0.125, 0, 0], 0.026);
  rod([-0.115, 0.932, 0.552], [-0.106, 0.862, 0.603], 0.014, iron);
  rod([0.115, 0.932, 0.552], [0.106, 0.862, 0.603], 0.014, iron);
  rod([-0.152, 0.609, -0.382], [0.152, 0.609, -0.382], 0.03, iron);
  rod([-0.136, 0.308, -0.213], [0.136, 0.308, -0.213], 0.027, alloy);
}
function shields(m) {
  const { surface, pipe, rod } = m;
  // The leading edge meets the painted lip above the projector. A U-shaped
  // gasket separates the clear bubble from the fairing, with a free top edge.
  surface(
    22,
    6,
    (u, v) => {
      const seat = screen(u, 0),
        a = 2 * u - 1;
      const q = mix(seat, [a * 0.158, 0.893 - 0.026 * a * a, 0.856 - 0.058 * a * a], v);
      q[2] += 0.004 * Math.sin(PI * v);
      return q;
    },
    red,
    lacquer,
  );
  const row = (v) => Array.from({ length: 17 }, (_, i) => screen(i / 16, v));
  pipe(row(0), 0.0068, black, rubber, 19);
  pipe(row(1), 0.0029, alloy, metal, 21);
  for (const [s, u] of [
    [-1, 0],
    [1, 1],
  ]) {
    const edge = (v) => screen(u, v);
    const frame = (t) => {
      const a = edge(t);
      const b = [
        s * (0.217 - 0.056 * t),
        a[1] - 0.127 * (1 - t * t) - 0.009,
        a[2] - 0.069 * (1 - t) + 0.014 * t,
      ];
      return [a, b];
    };
    surface(
      6,
      14,
      (t, v) => {
        const [a, b] = frame(v);
        const p = mix(a, b, t);
        p[0] += s * 0.009 * Math.sin(t * PI);
        return p;
      },
      red,
      lacquer,
    );
    const posts = Array.from({ length: 10 }, (_, i) => frame(i / 9));
    pipe(
      posts.map(([a]) => a),
      0.0063,
      black,
      rubber,
      14,
    );
    pipe(
      posts.map(([, b]) => b),
      0.007,
      red,
      lacquer,
      15,
    );
    for (const v of [0.091, 0.413, 0.768]) {
      const [a, b] = frame(v),
        p = mix(a, b, 0.513);
      rod(
        [p[0] + s * 0.003, p[1], p[2]],
        [p[0] + s * 0.013, p[1] + 0.002, p[2] + 0.003],
        0.0046,
        alloy,
        metal,
        8,
      );
    }
    // Continue the lower corners of the screen into the red nose.
    surface(
      9,
      6,
      (u, v) => {
        const p = screen(0.5 + s * (0.23 + u * 0.27), 0);
        return mix(p, [s * (0.094 + 0.127 * u), 0.889 - 0.048 * u, 0.799 - 0.167 * u], v);
      },
      red,
      lacquer,
    );
    // Tapered rubber boots, die-cast arms and rear-facing mirror lenses.
    const joint = [s * 0.34, 1.089, 0.493];
    const stem = (a, b, r0, r1, color) => {
      const along = vec(...b)
          .sub(vec(...a))
          .normalize(),
        right = along
          .clone()
          .cross(vec(0, 0, 1))
          .normalize(),
        up = along.clone().cross(right);
      surface(
        12,
        5,
        (x, y) =>
          vec(...mix(a, b, y))
            .addScaledVector(right, Math.cos(TAU * x) * (r0 + (r1 - r0) * y))
            .addScaledVector(up, Math.sin(TAU * x) * (r0 + (r1 - r0) * y) * 1.06)
            .toArray(),
        color,
        rubber,
      );
    };
    stem([s * 0.168, 0.92, 0.633], joint, 0.032, 0.014, black);
    stem([s * 0.151, 0.892, 0.648], [s * 0.207, 0.957, 0.604], 0.042, 0.031, 0x24252b);
    m.group([s * 0.405, 1.103, 0.483], [0.064, -s * 0.155, s * 0.04], () => {
      const form = (a, r, z) => {
        const x = signed(Math.cos(a * TAU), 0.86) * r,
          y = signed(Math.sin(a * TAU), 0.85) * r;
        return [0.094 * x, 0.049 * y * (1 - 0.12 * s * x) + 0.003 * x * s, z];
      };
      surface(
        22,
        7,
        (a, t) => form(a, Math.cos(t * 1.566), -0.029 + 0.093 * Math.sin(t * 1.566)),
        red,
        lacquer,
      );
      surface(22, 3, (a, t) => form(a, 1 - 0.106 * t, -0.031 - 0.005 * t), black, rubber);
      surface(22, 4, (a, t) => form(a, 0.912 * t, -0.044 + 0.009 * t * t), 0x96adc3, glass);
    });
  }
}

function cockpit(m, fork) {
  const { group, box, rod, ring, pipe } = m;
  // Gauge faces sit behind the screen, angled towards the rider.
  group([0, 0.965, 0.554], [0.606, 0, 0], () => {
    box(0, 0, 0, 0.302, 0.126, 0.084, black, rubber, [], 0.031);
    for (const s of [-1, 1]) {
      const x = s * 0.058,
        y = s * 0.011;
      rod([x, y, 0.018], [x, y, -0.076], 0.058, 0x2b2e34, rubber, 24);
      rod([x, y, -0.077], [x, y, -0.079], 0.046, 0x161a1f, glass, 26);
      ring(x, y, -0.078, 0.05, 0.002, 0x7c848c, metal, [], TAU, 22);
      if (!m.draft) {
        for (let i = 0; i <= 10; i++) {
          const a = i * 0.529 - 2.698;
          const p = (d) => [x + Math.sin(a) * d, y + Math.cos(a) * d, -0.0805];
          rod(p(0.038), p(0.043), 0.0011, s === 1 ? chrome : i > 8 ? 0xef713f : 0x99d65f, paint.light, 4);
        }
        rod(
          [x, y, -0.082],
          [x + s * 0.015, y - 0.029, -0.082],
          0.0016,
          s === 1 ? chrome : 0x67dc62,
          paint.light,
          5,
        );
      }
    }
    box(-0.018, -0.062, -0.048, 0.079, 0.058, 0.038, black, rubber, [], 0.006);
    box(-0.018, -0.062, -0.068, 0.068, 0.039, 0.002, 0x555948, glass);
  });
  for (const s of [-1, 1]) {
    const x = s * 0.222;
    fork.rod([x, 0.995, 0.444], [x, 1.029, 0.45], 0.005, chrome);
    fork.rod([x, 1.02, 0.445], [x, 1.055, 0.445], 0.022, 0xd3b886, rubber, 12);
    fork.rod([x, 1.055, 0.445], [x, 1.062, 0.445], 0.024, black, rubber, 12);
    // Route the lines under the dials.
    fork.pipe(
      [
        [s * 0.208, 0.973, 0.431],
        [s * 0.135, 0.949, 0.433],
        [s * 0.082, 0.918, 0.489],
        [s * 0.05, 0.85, 0.517],
      ],
      0.0051,
      black,
      rubber,
      10,
    );
    fork.pipe(
      [
        [s * 0.157, 0.776, 0.457],
        [s * 0.168, 0.849, 0.461],
        [s * 0.15, 0.898, 0.451],
        [s * 0.179, 0.988, 0.432],
      ],
      0.0056,
      iron,
      rubber,
      9,
    );
  }
}

// Use the cylindrical UVs on both faces of the rotor. Keep the drillings
// open so a spoke can be seen passing through them. On small tyres the
// dimmer unresolved rings replace the holes to limit shimmer.
export const discFinish = `
 float rotorTone(vec2 st){
   vec2 q=vec2(31.*st.x-.62*st.y,2.*st.y);
   float detail=1.-smoothstep(.12,.54,max(fwidth(q.x),fwidth(q.y)));
   float d=length(fract(q)-.5);
   if(d<.123*detail)discard;
   float drill=smoothstep(.09,.162,d);
   return .82+.09*smoothstep(.13,.27,abs(st.y-.48))+.045*detail*sin(st.y*44.)-.31*detail*(1.-drill);
 }
`;

export function twinDisc(m, fixed, x, height) {
  const { surface, rod } = m;
  const s = Math.sign(x);
  // A thin double-sided annulus with a brushed outer lip.
  const point = (a, r, d) => [x + s * d, height + r * Math.sin(a), r * Math.cos(a)];
  const disc = (u, v, d) => point(u * TAU, 0.108 + 0.052 * v, d);
  for (const side of [-1, 1]) {
    if (m.draft && side < 0) continue;
    surface(46, 1, (u, v) => disc(u, v, side * 0.0025), 0xd6d4ce, paint.disc);
  }
  if (!m.draft) {
    for (const q of [0, 1]) surface(46, 1, (u, v) => disc(u, q, 0.005 * v - 0.0025), alloy, metal);
  }
  // Y-shaped stays leave a window through to the hub and spokes.
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10,
      k = i % 2 === 0 ? 1 : -1;
    const gold = 0xc99d4e;
    if (m.draft) {
      rod(point(a + k * 0.28, 0.033, 0), point(a, 0.114, 0), 0.009, gold, metal, 5);
      continue;
    }
    rod(point(a, 0.109, 0), point(a + TAU / 10, 0.109, 0), 0.006, gold, metal, 6);
    const mid = point(a + k * 0.265, 0.079, 0);
    rod(point(a, 0.113, 0), mid, 0.007, gold, metal, 6);
    rod(mid, point(a + k * 0.22, 0.039, 0), 0.008, gold, metal, 6);
    rod(point(a, 0.11, -0.006), point(a, 0.11, 0.006), 0.01, chrome, metal, 9);
    rod(point(a, 0.11, 0.006), point(a, 0.11, 0.007), 0.0052, iron, metal, 6);
    if (k === 1)
      rod(point(a + k * 0.24, 0.053, -0.008), point(a + k * 0.24, 0.053, 0.009), 0.0066, alloy, metal, 6);
  }
  // The caliper stays on the fork as the hub turns.
  fixed.group([s * 0.075, height + 0.057, -0.129], [-0.394, 0, 0], () => {
    fixed.box(0, 0, 0, 0.049, 0.155, 0.058, 0x967344, metal, [], 0.019);
    if (!m.draft) {
      for (const y of [-0.056, -0.026, 0.026, 0.056]) {
        const width = Math.abs(y) > 0.049 ? 0.014 : 0.026;
        fixed.rod([s * 0.02, y, 0.004], [s * 0.026, y, 0.004], width, 0xb59460, metal, 12);
        if (width < 0.02) fixed.rod([s * 0.024, y, 0.004], [s * 0.029, y, 0.004], 0.0068, iron, metal, 6);
      }
    }
  });
}

export function mudguard(m) {
  const { rod, surface, pipe } = m;
  // A front lip that narrows towards the centre of the tyre, and a
  // deeper return at each side where the guard mounts to the fork.
  const guard = (t, v) => {
    const q = 2 * t - 1;
    const a = -0.8 + 0.226 * q * q + v * (2.026 - 0.332 * q * q);
    const crown = 0.351 - 0.043 * q * q - 0.01 * Math.cos(a * 2.046);
    const half = 0.094 + 0.013 * Math.cos(a * 3.01) - 0.021 * Math.abs(a);
    return [q * half, 0.306 + crown * Math.cos(a), -crown * Math.sin(a)];
  };
  surface(14, 25, guard, red, lacquer);
  if (!m.draft) {
    for (const v of [0, 1]) {
      surface(
        14,
        1,
        (u, t) => {
          const p = guard(u, v);
          p[1] -= 0.006 * t;
          return p;
        },
        dark,
        lacquer,
      );
    }
  }
  for (const [q, s] of [
    [0, -1],
    [1, 1],
  ]) {
    const edge = (v) => guard(q, v);
    // The stays flare out around the stanchions. Both fasteners sit on
    // the raised edge in front of the axle casting.
    const left = [
      edge(0.004),
      [s * 0.105, 0.552, 0.131],
      [s * 0.114, 0.512, 0.079],
      [s * 0.12, 0.466, 0.036],
      [s * 0.123, 0.41, 0.036],
      [s * 0.124, 0.356, 0.057],
      [s * 0.123, 0.333, 0.046],
    ];
    const right = [
      edge(0.396),
      [s * 0.094, 0.568, -0.029],
      [s * 0.095, 0.507, -0.027],
      [s * 0.11, 0.457, -0.018],
      [s * 0.117, 0.413, -0.013],
      [s * 0.123, 0.356, 0.012],
      [s * 0.123, 0.333, 0.03],
    ];
    const path = (points) =>
      new T.CatmullRomCurve3(
        points.map((p) => vec(...p)),
        false,
        "catmullrom",
        0.457,
      );
    const a = path(left),
      b = path(right);
    surface(
      9,
      15,
      (u, v) => {
        const p = a.getPoint(v).lerp(b.getPoint(v), u);
        p.x += s * 0.004 * Math.sin(u * PI);
        const base = vec(...edge(0.004 + u * 0.392));
        return p.lerp(base, (1 - v) ** 3 * Math.sin(u * PI)).toArray();
      },
      red,
      lacquer,
    );
    if (m.draft) continue;
    pipe(
      Array.from({ length: 17 }, (_, i) => edge(i / 16)),
      0.0037,
      red,
      lacquer,
      25,
    );
    for (const [y, z] of [
      [0.349, 0.032],
      [0.423, 0.009],
    ]) {
      rod([s * 0.103, y, z], [s * 0.103, y, -(y - 0.306) * 0.451], 0.0099, iron);
      rod([s * 0.093, y, z], [s * 0.13, y, z], 0.01, black, rubber, 10);
      rod([s * 0.128, y, z], [s * 0.132, y, z], 0.0066, alloy, metal, 6);
    }
  }
}

export function frontEnd(m, s) {
  const { rod, box, pipe } = m;
  const x = s * 0.102;
  const fork = (y, k = 0) => [x + k * s, y, -0.455 * (y - 0.306)];
  const sleeve = (lo, hi, r, c) => rod(fork(lo), fork(hi), r, c, metal, 14);
  sleeve(0.284, 0.404, 0.033, alloy);
  sleeve(0.399, 0.598, 0.023, chrome);
  sleeve(0.565, 0.961, 0.031, alloy);
  sleeve(0.952, 0.981, 0.033, chrome);
  sleeve(0.556, 0.57, 0.036, black);
  sleeve(0.562, 0.608, 0.038, 0xc8c0b4);
  rod([s * 0.091, 0.306, 0], [s * 0.137, 0.306, 0], 0.028, alloy, metal, 8);
  rod([s * 0.129, 0.306, 0], [s * 0.14, 0.306, 0], 0.019, iron, metal, 8);
  rod([s * 0.141, 0.306, 0], [s * 0.14, 0.306, 0], 0.013, black, metal, 8);
  for (const y of [0.336, 0.403]) {
    const a = fork(y);
    rod(a, [x, y, a[2] - 0.073], 0.016, alloy, metal, 6);
    rod([s * 0.084, y, a[2] - 0.073], [s * 0.117, y, a[2] - 0.073], 0.009, iron, metal, 6);
  }
  if (m.draft) return;
  // A bar end, lever, hydraulic union and switch block on each clip-on.
  sleeve(0.389, 0.406, 0.035, 0xc9b888);
  sleeve(0.618, 0.621, 0.032, iron);
  sleeve(0.981, 0.987, 0.023, iron);
  sleeve(0.986, 0.992, 0.014, alloy);
  rod([s * 0.349, 0.992, -0.332], [s * 0.386, 0.992, -0.342], 0.018, alloy, metal, 12);
  rod([s * 0.378, 0.992, -0.34], [s * 0.388, 0.992, -0.343], 0.011, iron, metal, 10);
  rod([s * 0.209, 0.99, -0.292], [s * 0.239, 0.99, -0.302], 0.03, black, rubber, 12);
  box(s * 0.215, 1.019, -0.303, 0.033, 0.012, 0.027, s > 0 ? dark : iron, metal, [], 0.003);
  box(s * 0.227, 0.996, -0.328, 0.018, 0.012, 0.009, 0x8b8c85, rubber);
  pipe(
    [
      [s * 0.191, 0.992, -0.29],
      [s * 0.201, 1.006, -0.237],
      [s * 0.237, 0.999, -0.218],
      [s * 0.314, 0.985, -0.234],
      [s * 0.377, 0.969, -0.242],
    ],
    0.0057,
    alloy,
    metal,
    12,
  );
  rod([s * 0.37, 0.97, -0.242], [s * 0.384, 0.968, -0.244], 0.0093, chrome, metal, 7);
}

function fuelTank(m) {
  const { rod, box, ring, shell } = m;
  // Deep scallop where the rider's knees meet the trellis.
  shell(
    [
      [-0.222, 0.785, 0.029, 0.044, 0.032],
      [-0.177, 0.811, 0.164, 0.138, 0.129],
      [-0.119, 0.84, 0.188, 0.169, 0.184],
      [-0.061, 0.857, 0.18, 0.161, 0.195],
      [-0.006, 0.868, 0.17, 0.158, 0.168],
      [0.119, 0.887, 0.221, 0.146, 0.143],
      [0.228, 0.914, 0.227, 0.105, 0.117],
      [0.309, 0.894, 0.196, 0.086, 0.09],
      [0.369, 0.905, 0.143, 0.048, 0.065],
      [0.379, 0.898, 0.08, 0.016, 0.025],
    ],
    red,
    lacquer,
    0.629,
    28,
  );
  shell(
    [
      [-0.179, 0.683, 0.141, 0.027, 0.025],
      [-0.066, 0.662, 0.149, 0.019, 0.027],
      [0.074, 0.706, 0.179, 0.031, 0.019],
      [0.269, 0.774, 0.202, 0.029, 0.021],
      [0.363, 0.836, 0.129, 0.025, 0.011],
    ],
    0x202124,
    rubber,
    0.718,
    16,
  );
  shell(
    [
      [0.251, 1.002, 0.036, 0.015, 0.03],
      [0.304, 0.977, 0.096, 0.015, 0.023],
      [0.369, 0.948, 0.122, 0.021, 0.029],
      [0.392, 0.894, 0.153, 0.031, 0.023],
      [0.403, 0.876, 0.121, 0.018, 0.023],
    ],
    black,
    rubber,
    0.69,
    16,
  );
  m.group([0, 1.031, 0.167], [0.108, 0, 0], () => {
    rod([0, -0.014, 0], [0, 0.006, 0], 0.067, iron, metal, 26);
    rod([0, 0.004, 0], [0, 0.007, 0], 0.064, chrome, metal, 28);
    if (m.draft) return;
    rod([0, 0.007, 0], [0, 0.01, 0], 0.045, alloy, metal, 24);
    ring(0, 0.01, 0, 0.044, 0.0018, iron, metal, [PI / 2, 0, 0], TAU, 26);
    for (let j = 0; j < 6; j++) {
      const x = Math.cos((TAU * j) / 6) * 0.054,
        z = Math.sin((TAU * j) / 6) * 0.054;
      rod([x, 0.007, z], [x, 0.008, z], 0.0045, iron, metal, 6);
    }
    box(0, 0.011, 0.006, 0.037, 0.006, 0.057, 0x656467, metal, [], 0.003);
    box(0, 0.0135, -0.005, 0.023, 0.003, 0.006, black, rubber);
  });
}

// The shoulder lettering shares one layout in the workshop atlas and
// on the transparent showroom decal.
export function tourerMark(ctx) {
  ctx.save();
  ctx.scale(1, 1.77);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f1ebe2";
  ctx.font = "900 118px Arial,sans-serif";
  ctx.fillText("DUCATI", 11, 139, 490);
  ctx.font = "100px Arial,sans-serif";
  ctx.fillText("ST4", 13, 251, 300);
  ctx.restore();
}

export function tourerBody(m, fork) {
  fuelTank(m);
  fairing(m);
  headlamp(m);
  shields(m);
  if (!m.draft) cockpit(m, fork);
  else m.box(0, 0.965, 0.554, 0.286, 0.126, 0.084, black, rubber, [0.606, 0, 0]);
}

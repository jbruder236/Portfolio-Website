import * as T from "../../web/vendor/three.module.min.js";
import { mesh, turn } from "../arcade/parts.js";
import { air } from "./sky.js";
import { noise } from "./terrain.js";

const { cos, sin, abs, pow } = Math;
const { lerp } = T.MathUtils;
const square = (x, exponent) => Math.sign(x) * pow(abs(x), exponent);

// The arch and the rock at the falls share a mesh builder. Each ring can
// move, change thickness and turn with respect to its neighbours.
export function sculpt(root, material, steps, sides, point) {
  const v = [],
    indices = [];
  for (let j = 0; j <= steps; j++) {
    for (let i = 0; i < sides; i++) {
      const t = j / steps,
        a = (turn * i) / sides;
      v.push(...point(t, a));
      if (j) {
        const k = j * sides + i,
          next = j * sides + ((i + 1) % sides);
        indices.push(k - sides, k, next - sides, next - sides, k, next);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const s = mesh(root, material, g);
  s.layers.enable(2);
  return s;
}

// A profile consists of [height, radius, offset]. Build one continuous
// piece, bevel its top, and add smaller ledges along the exposed faces.
export function pillar(parent, mat, x, y, z, w, h, d, profile, shape = 0.82, tilt = 0, sides = 31) {
  const cuts = sides < 17 ? 1 : sides < 25 ? 2 : 3;
  const obj = sculpt(parent, mat, (profile.length - 1) * cuts, sides, (t, a) => {
    const i = t * (profile.length - 1),
      j = Math.min(Math.floor(i), profile.length - 2);
    const [u, r, o = 0] = profile[j],
      [v, s, p = 0] = profile[j + 1];
    const q = lerp(u, v, i - j),
      base = lerp(r, s, i - j);
    const c = square(cos(a), shape),
      b = square(sin(a), shape);
    const layer = (noise(q * 17.3 + z * 0.09, 12 + x * 0.36) - 0.53) * 0.157;
    const ridges = noise(3.64 * c + x + q * 0.846, 3.38 * b + z + 0.57 * q) - 0.46;
    const fine = noise(8.7 * c + z + q * 4.07, 9.2 * b + x + 2.2 * q) - 0.5;
    const radius = base * (1 + layer + 0.333 * ridges + 0.115 * fine);
    const X = radius * c + lerp(o, p, i - j),
      Z = radius * b;
    const Y = q + 0.059 * base * (noise(2.31 * X + x, 2.14 * Z + z) - 0.46) + tilt * X;
    return [x + w * X, y + h * Y, z + d * Z];
  });
  return obj;
}
export const ledge = [
  [0, 0],
  [0.044, 0.845],
  [0.183, 1.02],
  [0.48, 0.974],
  [0.74, 1.032],
  [0.899, 1],
  [0.987, 0.839],
  [1, 0.626],
  [1, 0],
];

export function strata(u) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: `
      varying vec3 pos,N;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        N=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:
      air +
      `
      varying vec3 pos,N;
      void main(){
        vec3 view=pos-cameraPosition;
        vec3 d=normalize(view);
        float distanceToStone=length(view);
        vec3 n=normalize(N);
        vec2 p=vec2(pos.x*.98+pos.z*.63,pos.y);
        float ripple=noise2(p*vec2(2.3,1.12));
        float shelf=pos.y+.14*noise2(pos.xz*.41)+.041*pos.z+.018*pos.x;
        float seams=texture2D(weather,vec2(shelf*13.,.89)/256.).b;
        float bands=noise2(vec2(p.x*.792,shelf*11.3));
        float erosion=noise2(p*vec2(1.,.69)+.81*bands);
        float patina=noise2(p*vec2(4.21,.39)+.12*ripple);
        float detail=texture2D(weather,p*.073).r;
        vec3 red=mix(vec3(.215,.04,.028),vec3(.983,.279,.081),smoothstep(.322,.664,erosion));
        red+=vec3(.138,.094,.063)*smoothstep(.451,.776,bands);
        float varnish=smoothstep(.527,.819,patina+.14*ripple)*smoothstep(.68,.93,1.-n.y);
        red*=1.-.68*varnish;
        red*=.864+.23*smoothstep(.269,.72,detail);
        // Fresh wet edges, fissures and alternating courses of dark slate.
        float joint=noise2(vec2(pos.x*.67+pos.z*.72+patina*.102,shelf*2.764));
        float fissure=1.-smoothstep(.009,.097,abs(fract(shelf*3.447+joint*.763)-.5));
        float wet=smoothstep(.73,1.16,.611*patina+.47*detail+.45*(1.-abs(n.y)));
        vec3 shale=mix(vec3(.014,.021,.026),vec3(.236,.194,.146),smoothstep(.129,.83,joint));
        shale*=.579+.597*erosion+.257*seams;
        shale*=1.-.421*wet-.247*fissure;
        shale=mix(shale,vec3(.078,.13,.033),smoothstep(.46,.88,n.y)*smoothstep(.37,.74,patina));
        vec3 face=normalize(cross(dFdx(pos),dFdy(pos)));
        n=normalize(mix(n,face,forest*.59));
        vec3 base=mix(red,shale,forest);
        base*=.409+.501*seams+.39*bands+.429*detail;
        n=normalize(n+vec3(.39*(ripple-.46),.89*(bands-.49),.38*(detail-.51)));
        float sky=.69+.42*n.y;
        float lit=smoothstep(-.044,.86,dot(n,sun));
        float edge=pow(max(0.,1.-abs(dot(n,d))),3.);
        float toward=pow(max(0.,dot(d,sun)),17.);
        vec3 indirect=mix(vec3(.425,.392,.518),vec3(.523,.692,.797),forest);
        vec3 color=base*(indirect*sky+lit*vec3(1.884,1.258,.76));
        color+=vec3(1.,.526,.255)*toward*(.043+.41*edge);
        color+=mix(vec3(.023,.011,.034),vec3(.004,.006,.009),forest)*(1.-lit);
        color+=forest*wet*smoothstep(.063,.799,n.y)*vec3(.023,.047,.076);
        vec3 moon=base*(sky*vec3(.061,.126,.291)+lit*vec3(.235,.381,.587))+
          vec3(.009,.017,.045)*(1.+edge*toward);
        color=mix(color,moon,night);
        float dust=1.-exp(-max(0.,distanceToStone-11.)*.0042);
        color=mix(color,haze(d),dust*.532);
        gl_FragColor=vec4(color,1.);
      }`,
  });
}

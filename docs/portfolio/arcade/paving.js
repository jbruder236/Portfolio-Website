import * as T from "../../web/vendor/three.module.min.js";
import { seed, drawing } from "./parts.js";
import { HALF_ROAD } from "./circuit.js";
import { noise } from "./scenery.js";

const { clamp, smoothstep } = T.MathUtils;

// Paint directly onto the asphalt so the two surfaces cannot fight at
// distance or separate when the road drops away over a crest.
function asphalt() {
  const rnd = seed(816701);
  const coarse = noise(16, rnd),
    tar = noise(64, rnd);
  const map = drawing(1024, 1024, (c, w, h) => {
    const img = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = x / w,
          v = y / h;
        const i = 4 * (y * w + x);
        const stripe = tar(u * 192, v * 4);
        const paint = Math.abs(Math.min(u, 1 - u) * HALF_ROAD * 2 - 0.264) < 0.091;
        const grain = (rnd() - 0.5) * 46 + (rnd() - 0.5) * 21;
        const value =
          91 +
          grain +
          22 * (coarse(u * 8, v * 16) - 0.5) +
          14 * (tar(u * 64, v * 64) - 0.5) +
          11 * (stripe - 0.5);
        const shade = paint && rnd() > 0.011 ? 173 + value * 0.68 : value;
        img.data[i] = shade * (paint ? 1 : 0.947);
        img.data[i + 1] = shade;
        img.data[i + 2] = shade * (paint ? 0.936 : 1.073);
        img.data[i + 3] = 255;
      }
    c.putImageData(img, 0, 0);
    for (let i = 0; i < 23; i++) {
      const x = 29 + rnd() * (w - 58),
        y = rnd() * h;
      c.fillStyle = i % 3 ? "#29263415" : "#d8d2c60e";
      c.fillRect(x, y, rnd() * 7, 35 + rnd() * 247);
    }
    for (let i = 0; i < 42; i++) {
      c.strokeStyle = "#17162148";
      c.lineWidth = 0.3 + rnd() * 1.4;
      c.beginPath();
      let x = rnd() * w,
        y = rnd() * h;
      c.moveTo(x, y);
      for (let j = 0; j < 18; j++) {
        x += rnd() * 19 - 8;
        y += rnd() * 9;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 4100; i++) {
      c.fillStyle = i % 3 ? "#eee3ca55" : "#1a132366";
      c.fillRect(rnd() * w, rnd() * h, 1.12, 2.1);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// Rubber builds up unevenly where tyres scrub, especially at turn-in. Vary
// the lateral position with the shape of a section, with two softer bands
// where its wheel tracks overlap. These attributes are visual only.
export function pavement(software) {
  const map = asphalt();
  if (software) map.anisotropy = 2;
  const material = new T.MeshPhongMaterial({ map, specular: 0x292628, shininess: 29 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec3 wear; varying vec3 rubber;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n rubber=wear;");
    shader.fragmentShader =
      "varying vec3 rubber;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      float lateral=(vMapUv.x-.5)*${(2 * HALF_ROAD).toFixed(2)};
      float dx=lateral-rubber.x;
      vec2 patchUV=vec2(.5+dx*.029,vMapUv.y*.234);
      float rubberNoise=texture2D(map,patchUV).g;
      float scrub=smoothstep(.024,.248,rubberNoise);
      float width=abs(abs(dx)-.819);
      float passes=1.-smoothstep(.0,1.496,width);
      float build=1.-smoothstep(.473,3.671,abs(dx));
      float brake=1.-smoothstep(.017,.218+scrub*.273,width);
      float track=(.179*passes+.16*build+.211*brake*rubber.z)*rubber.y;
      // A few seams left behind by the paver.
      float seam=abs(abs(lateral)-2.524);
      float seal=1.-smoothstep(.006,.052,seam);
      float fade=1.-smoothstep(43.,157.,length(vViewPosition));
      diffuseColor.rgb*=1.-track*(.51+.74*scrub)-.24*seal*fade;
    `,
      );
  };
  return material;
}

export function deposits(g, { road, length }) {
  const count = g.attributes.position.count / 2 - 1;
  const wear = new T.BufferAttribute(new Float32Array((count + 1) * 6), 3);
  for (let i = 0; i <= count; i++) {
    const at = (length * i) / count;
    const curve = (d) => road(at + d).bend * 89;
    const here = (curve(-22) + 2 * curve(0) + curve(22)) * 0.25;
    const coming = (curve(39) + curve(66) + curve(91)) / 3;
    const past = (curve(-39) + curve(-66) + curve(-91)) / 3;
    const x = clamp(3.28 * Math.tanh(here) - 1.92 * Math.tanh(coming) - 1.67 * Math.tanh(past), -4.39, 4.39);
    const brake = smoothstep(Math.abs(coming) - 0.55 * Math.abs(here), 0.22, 1.28);
    const load = 0.281 + 0.75 * smoothstep(Math.abs(here) + 0.67 * Math.abs(coming), 0.096, 1.41);
    for (const j of [2 * i, 2 * i + 1]) wear.setXYZ(j, x, load, brake);
  }
  g.setAttribute("wear", wear);
}

function aggregate(seedValue, software, detail, width = 256, height = 512) {
  const rnd = seed(seedValue);
  const map = drawing(width, height, (c, w, h) => {
    const img = c.createImageData(w, h);
    const field = noise(64, rnd);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const grit = rnd() - 0.5;
        const v =
          202 + grit * 62 + field((x * 8) / w, (y * 16) / h) * 35 + field((x * 32) / w, (y * 64) / h) * 15;
        const i = 4 * (x + y * w);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    c.putImageData(img, 0, 0);
    detail(c, w, h, rnd);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = software ? 1 : 4;
  return new T.MeshLambertMaterial({ map });
}

export function kerbs(software) {
  return aggregate(398, software, (c, w, h, rnd) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 4 ? "#17172943" : "#17152685";
      c.fillRect(0, (i * h) / 8, w, i % 4 ? 3 : 5);
      c.fillStyle = "#fff8c752";
      c.fillRect(0, (i * h) / 8 + 4, w, 3);
    }
    for (let i = 0; i < 914; i++) {
      const x = w * rnd() ** 2;
      c.fillStyle = i % 4 ? "#1c1d2342" : "#0909132c";
      c.fillRect(x, rnd() * h, 1 + rnd() * 4, 2 + rnd() * 17);
    }
    const edge = c.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, "#332b36bb");
    edge.addColorStop(0.23, "#211c2200");
    edge.addColorStop(0.71, "#161a2800");
    edge.addColorStop(1, "#161a2891");
    c.fillStyle = edge;
    c.fillRect(0, 0, w, h);
  });
}

export function runoff(software, bridge = false) {
  return aggregate(423, software, (c, w, h, rnd) => {
    if (!bridge) {
      const field = noise(64, rnd);
      for (let i = 0; i < 2581; i++) {
        const x = rnd() * w,
          y = rnd() * h;
        if (x / w < 0.16 + 0.027 * field(0.45, (y * 14) / h)) continue;
        const size = 0.7 + rnd() ** 2 * 2.13;
        c.fillStyle = i % 3 ? "#170f1655" : "#fff7e6ab";
        c.fillRect(x, y, size, size * 0.68);
      }
      c.fillStyle = "#21192452";
      c.fillRect(w * 0.147, 0, 1.67, h);
    } else {
      c.fillStyle = "#453b363c";
      c.fillRect(0, 0, w, 2.7);
      c.fillRect(w * 0.413, 0, 1.27, h);
      c.fillRect(w * 0.779, 0, 1.94, h);
    }
    // Drain grate in the narrow concrete band just outside the paint.
    c.fillStyle = "#433f43";
    c.fillRect(6, 74, 22, 46);
    for (let i = 0; i < 10; i++) {
      c.fillStyle = "#1b1b27";
      c.fillRect(8, 76 + i * 4.3, 18, 2.66);
      c.fillStyle = "#817978";
      c.fillRect(8, 79 + i * 4.3, 18, 1);
    }
    // Dirt and the soft contact shadow under the barrier.
    const outer = c.createLinearGradient(0, 0, w, 0);
    outer.addColorStop(0, "#201a2277");
    outer.addColorStop(0.096, "#20191d06");
    outer.addColorStop(0.53, "#291b1d03");
    outer.addColorStop(0.825, "#261d2465");
    outer.addColorStop(0.872, "#1511199c");
    outer.addColorStop(1, "#35293325");
    c.fillStyle = outer;
    c.fillRect(0, 0, w, h);
  });
}

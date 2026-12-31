// The workshop exports in mm with +X aft and +Z to the rider's left.
// Packed vertices are already turned into our +Z forward coordinate system.
import * as T from "./vendor/three.module.min.js";
import { paint } from "./model.js";
import { preview } from "./gs-preview.js";
import { gsFront, gsRear, gsReach } from "./gs-dimensions.js";

export const gsParked = (wallOffset = 0) => ({
  at: [-1.035 - wallOffset, 0.0002, 0.823],
  rotation: [0, 2.84, -0.103],
});

function bytes(text) {
  return Uint8Array.fromBase64
    ? Uint8Array.fromBase64(text)
    : Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

// Positions in 1/24 mm units, signed normals and one palette index.
// Only tyres and painted graphics need the two extra UV words.
export function unpack([palette, count, vertices, indices]) {
  const g = new T.BufferGeometry();
  const src = new DataView(bytes(vertices).buffer);
  const positions = new Float32Array(count * 3),
    normals = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 4),
    uv = new Float32Array(count * 2);
  for (let i = 0, p = 0; i < count; i++) {
    for (let j = 0; j < 3; j++) {
      positions[3 * i + j] = src.getInt16(p + j * 2, true) / 24000;
      normals[3 * i + j] = src.getInt8(p + 6 + j) / 127;
    }
    const rgba = palette[src.getUint8(p + 9)];
    const kind = rgba >>> 24;
    colors[i * 4] = rgba >>> 16;
    colors[i * 4 + 1] = rgba >>> 8;
    colors[i * 4 + 2] = rgba;
    colors[i * 4 + 3] = kind;
    p += 10;
    if (kind === paint.tread || kind === paint.livery || kind === paint.lens) {
      uv[i * 2] = src.getUint16(p, true) / 65535;
      uv[i * 2 + 1] = src.getUint16(p + 2, true) / 65535;
      p += 4;
    }
  }
  g.setAttribute("position", new T.BufferAttribute(positions, 3));
  g.setAttribute("normal", new T.BufferAttribute(normals, 3));
  g.setAttribute("paint", new T.BufferAttribute(colors, 4));
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(indices).buffer), 1));
  return g;
}

export function gsFrame(m, parts = preview, rolling, fork = m) {
  m.append(unpack(parts.frame));
  m.append(unpack(rolling ? parts.prop : parts.stand));
  fork.append(unpack(parts.fork));
  // Garage Seven indexes contact patches rear first.
  for (const front of [false, true]) {
    const z = front ? gsReach : -gsReach;
    const wheel = unpack(front ? parts.front : parts.rear);
    // Race hubs already include the fore/aft offset. Their rotor mesh
    // subtracts axle height so that only the wheel and discs spin.
    if (rolling) rolling(front, z, front ? gsFront : gsRear).append(wheel.translate(0, 0, -z));
    else m.append(wheel);
  }
}

export function parkedFrame(m, wallOffset, parts) {
  const { at, rotation } = gsParked(wallOffset);
  m.group(at, rotation, () => gsFrame(m, parts));
}

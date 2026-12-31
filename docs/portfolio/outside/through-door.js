import * as T from "../../web/vendor/three.module.min.js";
import { buildWorkshop, heaterCenter } from "../../web/workshop.js";
import { lot } from "../../web/street.js";
import { paint } from "../../web/model.js";
import { fitOut } from "../drafting.js";
import { placement } from "../arcade/cabinet.js";
import { box, batch, disc, extrude, finish, group, half, mesh, hose, ring } from "../arcade/parts.js";
import { vinyl } from "../arcade/graphics.js";

// A single forward pass on the room's existing low-detail mesh and shared
// print atlas. No copy of the deferred renderer or separate WebGL context.
const vertex = `
attribute vec4 paint;
varying vec3 p,n;
varying vec4 ink;
varying vec2 tile;
void main(){
  p=position;
  n=normal;
  ink=vec4(paint.rgb/255.,paint.a);
  tile=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const fragment = `
varying vec3 p,n;
varying vec4 ink;
varying vec2 tile;
uniform sampler2D atlas;
uniform vec3 heater;
uniform vec3 eye;
vec3 light(vec3 source,vec3 color,vec3 normal,vec3 r,float polish){
  vec3 d=source-p;
  float atten=1./(.42+dot(d,d));
  d=normalize(d);
  float spec=pow(max(0.,dot(r,d)),19.);
  return color*atten*(.21+max(0.,dot(normal,d))+polish*spec);
}
void main(){
  int id=int(ink.w+.5);
  vec3 color=ink.rgb;
  if((id>=MAT_STICKERS && id<MAT_SKY) || (id>=MAT_PASS && id<=MAT_ENVELOPE)){
    float cell=float(id>=MAT_PASS ? id-MAT_PASS+12 : id-MAT_STICKERS);
    vec2 st=vec2(mod(cell,4.),floor(cell/4.));
    vec2 grid=vec2(textureSize(atlas,0))/512.;
    color*=texture2D(atlas,(st+mix(vec2(.004),vec2(.996),vec2(tile.x,1.-tile.y)))/grid).rgb;
  }
  vec3 nameplate=pow(max(color,vec3(0.)),vec3(2.12));
  vec3 normal=normalize(n+vec3(.00001));
  vec3 r=reflect(normalize(p-eye),normal);
  bool gloss=id==MAT_LACQUER || id==MAT_GLASS || id==MAT_METAL;
  float k=gloss?2.7:.05;
  vec3 illumination=vec3(.12,.145,.242)*(.97+.41*normal.y);
  illumination+=light(heater,vec3(2.7,.86,.33),normal,r,k);
  illumination+=light(vec3(-1.93,1.84,.26),vec3(.32,.69,2.6),normal,r,k);
  illumination+=light(vec3(1.2,1.73,-1.28),vec3(1.6,.52,.34),normal,r,k);
  illumination+=light(vec3(-.57,1.96,-2.98),vec3(.76,1.02,1.7),normal,r,k);
  illumination+=light(vec3(1.1,2.36,3.63),vec3(2.2,1.54,.8),normal,r,k);
  vec3 result=nameplate*illumination;
  if(gloss){
    result+=vec3(.18,.24,.38)*pow(1.-abs(dot(normal,normalize(p-eye))),3.);
    result+=vec3(.094,.12,.19)*max(0.,r.y)*smoothstep(.76,.935,r.y);
  }
  if(id==MAT_SLAB){
    vec2 d=(p.xz-vec2(-.12,-1.86))*vec2(1.74,.72);
    vec2 f=(p.xz-vec2(1.02,-2.43))*vec2(2.24,1.51);
    vec2 g=(p.xz-vec2(-1.19,.83))*vec2(2.05,.83);
    vec2 a=(p.xz-vec2(.04,-2.51))*vec2(6.,3.);
    vec2 b=(p.xz-vec2(-.96,.11))*vec2(6.,3.);
    result*=.47*(1.-.94*exp(-dot(d,d)))*(1.-.9*exp(-dot(f,f)))*(1.-.92*exp(-dot(g,g)));
    result*=(1.-.96*exp(-dot(a,a)))*(1.-.96*exp(-dot(b,b)));
  }
  if(id==MAT_HEATER || id==MAT_LIGHT || id==MAT_SCREEN || id==MAT_MONITOR)result+=nameplate*.78;
  gl_FragColor=vec4(result,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function coinOp(parent, refresh) {
  const p = group(parent, placement.x, 0, placement.z);
  p.rotation.y = placement.yaw;
  p.scale.setScalar(0.001);
  const ivory = finish(0xe7e2d4, 0.49),
    shell = finish(0x24262b),
    trim = finish(0x171922),
    post = finish(0x9c9587, 0.52, 0.41);
  for (const side of [-1, 1]) {
    const cheek = extrude(
      p,
      ivory,
      [
        [-405, 140],
        [-405, 1345],
        [-70, 1603],
        [364, 1836],
        [407, 1812],
        [244, 1130],
        [241, 932],
        [345, 782],
        [235, 685],
        [229, 364],
        [403, 51],
        [-328, 51],
      ],
      18,
      2,
    );
    cheek.rotation.y = -half;
    cheek.position.x = side * 327;
    box(p, trim, side * 332, 715, -395, 23, 1261, 23);
    for (const z of [-293, 286]) disc(p, trim, side * 241, 39, z, 39, 39, 12).rotation.y = half;
  }
  box(p, shell, 0, 168, 0, 633, 226, 659);
  box(p, shell, 0, 851, -18, 635, 977, 739);
  box(p, trim, 0, 1580, 7, 649, 52, 862).rotation.x = -0.55;
  box(p, post, 0, 117, -389, 605, 37, 43);
  box(p, post, 0, 329, -285, 602, 27, 191);
  for (let i = 0; i < 2; i++) {
    const plate = box(p, ivory, -91 + i * 184, 1228, -391, 132, 51, 13);
    for (let j = 0; j < 3; j++) box(p, shell, plate.position.x, 1214 + j * 12, -399, 113, 6, 9);
  }
  box(p, post, 68, 211, -282, 187, 175, 154);
  const board = finish(0x215340);
  box(p, board, -142, 226, -332, 133, 134, 14);
  for (let i = 0; i < 6; i++) box(p, trim, -194 + i * 21, 234, -347, 14, 81, 19);
  for (let i = 0; i < 3; i++)
    hose(
      p,
      [ivory, trim, finish(0xd33125)][i],
      [
        [96, 204, -336],
        [114, 318, -371],
        [-124, 380 + i * 22, -422],
        [-158, 231, -353],
      ],
      6,
    );
  ring(p, trim, 0, 862, 376, 147, 16, 24, 6);
  for (const x of [-215, 201]) box(p, trim, x, 46, 12, 53, 43, 443);
  const art = new T.TextureLoader().load(new URL("../arcade/side.webp", import.meta.url).href, refresh);
  art.colorSpace = T.SRGBColorSpace;
  art.anisotropy = 4;
  vinyl(p, art, true);
  batch(p);
}
export function throughDoor(scene, atlas, refresh) {
  const room = group(scene, ...lot.garage);
  room.scale.set(...lot.scale);
  const geometry = buildWorkshop(true, null, fitOut, false);
  const eye = new T.Vector3();
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    defines: Object.fromEntries(Object.entries(paint).map(([name, id]) => ["MAT_" + name.toUpperCase(), id])),
    uniforms: {
      atlas: { value: atlas },
      eye: { value: eye },
      heater: { value: new T.Vector3(...heaterCenter) },
    },
    side: T.DoubleSide,
  });
  const inside = mesh(room, material, geometry);
  inside.onBeforeRender = (_renderer, _scene, camera) => room.worldToLocal(eye.copy(camera.position));
  coinOp(room, refresh);
  return room;
}

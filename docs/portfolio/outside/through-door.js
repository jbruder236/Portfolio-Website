import * as T from "../../web/vendor/three.module.min.js";
import { buildWorkshop, heaterCenter } from "../../web/workshop.js";
import { lot } from "../../web/street.js";
import { paint } from "../../web/model.js";
import { discFinish, optic, windscreen } from "../../web/tourer.js";
import { fitOut } from "../drafting.js";
import { workshopCabinet } from "../arcade/upright.js";
import { group, mesh } from "../arcade/parts.js";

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
uniform sampler2D atlas,plates,livery;
uniform vec3 heater;
uniform vec3 eye;
${optic}
${discFinish}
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
  if(id==MAT_LIGHTBOX || id==MAT_DECAL) color*=texture2D(plates,tile).rgb;
  if(id==MAT_LIVERY || id==MAT_LENS){
    vec4 mark=texture2D(livery,tile);
    if(mark.a<.42)discard;
    color*=mark.rgb;
    id=id==MAT_LENS ? MAT_GLASS : MAT_LACQUER;
  }
  if(id==MAT_DISC){color*=rotorTone(tile);id=MAT_METAL;}
  if(id==MAT_TANK && color.r<.32)discard;
  if(id==MAT_PROJECTOR)color=touringLens(tile,normalize(eye-p));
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
  if(id==MAT_LIGHTBOX || id==MAT_HEATER || id==MAT_LIGHT || id==MAT_SCREEN || id==MAT_MONITOR)result+=nameplate*.78;
  gl_FragColor=vec4(result,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function throughDoor(scene, { atlas, bodywork }, refresh) {
  const room = group(scene, ...lot.garage);
  room.scale.set(...lot.scale);
  const geometry = buildWorkshop(true, null, fitOut, false);
  const eye = new T.Vector3();
  const cabinet = workshopCabinet(refresh);
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    defines: Object.fromEntries(Object.entries(paint).map(([name, id]) => ["MAT_" + name.toUpperCase(), id])),
    uniforms: {
      atlas: { value: atlas },
      livery: { value: null },
      plates: { value: cabinet.art },
      eye: { value: eye },
      heater: { value: new T.Vector3(...heaterCenter) },
    },
    side: T.DoubleSide,
  });
  const inside = mesh(room, material, geometry);
  inside.onBeforeRender = (_renderer, _scene, camera) => room.worldToLocal(eye.copy(camera.position));
  cabinet.mesh.material = material;
  cabinet.mesh.onBeforeRender = inside.onBeforeRender;
  room.add(cabinet.mesh, windscreen(true));
  let fitted;
  room.userData.syncBike = () => {
    const kit = bodywork();
    if (kit && !fitted) {
      material.uniforms.livery.value = kit.livery;
      fitted = group(room);
      const added = mesh(fitted, material, kit.geometry);
      added.onBeforeRender = inside.onBeforeRender;
      fitted.add(kit.shield);
    }
    if (fitted) fitted.visible = !!kit;
  };
  return room;
}

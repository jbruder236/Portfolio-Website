import * as T from "../../web/vendor/three.module.min.js";
import { seed, vec } from "../arcade/parts.js";

// Tileable smooth noise. The same four channels are used by the cloud banks,
// the terrain and the small-scale ripples on the water.
function weather() {
  const n = 256,
    rand = seed(61753);
  const values = new Uint8Array(n * n * 4);
  for (let i = 0; i < values.length; i++) values[i] = rand() * 256;
  const map = new T.DataTexture(values, n, n, T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
export const air = `
  uniform sampler2D weather;
  uniform vec3 sun;
  uniform float night;
  uniform float desert;
  uniform float forest;
  uniform float elapsed;
  float n2(vec2 p) {return texture2D(weather,(p+.5)/256.).r;}
  float noise2(vec2 p) {
    mat2 spin=mat2(1.69,1.292,-1.292,1.69);
    float sum=.517*n2(p);p*=spin;
    sum+=.26*n2(p);p*=spin;
    sum+=.13*n2(p);p*=spin;
    sum+=.062*n2(p);p*=spin;
    return sum+.031*n2(p);
  }
  vec3 haze(vec3 d){
    float toward=pow(max(0.,dot(d,sun)),5.);
    vec3 sunlit=mix(vec3(.97,.62,.43),vec3(1.59,.792,.335),toward);
    sunlit=mix(sunlit,vec3(1.19,.55,.35),desert*.56);
    sunlit=mix(sunlit,vec3(.83,.89,.98),forest*.68);
    return mix(sunlit,vec3(.057,.115,.221)+vec3(.167,.075,.049)*toward,night);
  }
  vec3 sky(vec3 d) {
    float up=max(0.,d.y);
    float sep=distance(d,sun);
    vec3 high=mix(vec3(.044,.127,.305),vec3(.17,.14,.34),desert);
    high=mix(high,vec3(.102,.294,.511),forest);
    vec3 blue=vec3(.228,.45,.715);
    blue=mix(blue,vec3(.445,.304,.519),desert*.87);
    vec3 color=mix(blue,high,smoothstep(.181,.76,up));
    vec3 dark=mix(vec3(.019,.046,.121),vec3(.002,.003,.024),smoothstep(.0,.72,up));
    color=mix(color,dark,night);
    color=mix(color,haze(d),exp(-pow(up*4.35,1.38)));
    float glow=exp(-3.99*sep)*.54+exp(-11.*sep)*1.451+exp(-42.*sep)*2.2;
    vec3 tint=mix(vec3(1.,.63,.277),vec3(.184,.322,.784),night);
    color+=tint*glow*(1.-night*.74);
    return color;
  }
`;
const fragment =
  air +
  `
  varying vec3 ray;
  float stars(vec3 d,float scale,float r) {
    // Cube projection keeps stars the same size from the horizon to the pole.
    vec3 p=abs(d);
    vec2 u=p.z>=max(p.x,p.y)?d.xy/p.z:p.x>=p.y?d.yz/p.x:d.xz/p.y;
    u*=scale;
    vec4 cell=textureLod(weather,(floor(u)+.5)/256.,0.);
    vec2 v=fract(u)-.5-(cell.xy-.5)*.54;
    float t=length(v)/(r*(.48+cell.z));
    return smoothstep(.81,.99,cell.w)*(exp(-5.*t*t)+.039*exp(-2.*t));
  }
  void main(){
    vec3 d=normalize(ray);
    vec3 color=sky(d);
    float r=distance(d,sun);
    if(night>.001){
      vec3 band=normalize(vec3(.766,-.59,-.29));
      vec2 u=d.xy*6.+d.z*vec2(.71,1.33);
      float dust=noise2(u*2.37);
      float streak=dot(band,d)+.149*(dust-.5);
      float gal=exp(-68.*streak*streak)*smoothstep(.275,.762,dust);
      gal*=.28+.81*noise2(u*15.);
      float grains=.75*stars(d,222.,.139)+.5*stars(d,104.,.101)+1.33*stars(d,47.,.069);
      color+=night*smoothstep(-.03,.31,d.y)*(grains*vec3(.74,.83,1.13)+
        gal*(vec3(.21,.25,.37)+vec3(.31,.169,.064)*smoothstep(.43,.86,dust)));
    }
    float rad=mix(.026,.019,night);
    float disc=1.-smoothstep(rad-.0015,rad+.0015,r);
    color+=disc*mix(vec3(6.,5.,3.13),vec3(1.5,1.64,2.151),night);
    // Layers at different altitudes use horizontal coordinates so their
    // scale grows toward the zenith and their undersides catch the last sun.
    vec2 map=d.xz/(max(.018,d.y)+.074);
    float wind=elapsed*.0032;
    vec2 cirrus=map*vec2(.802,3.315)+vec2(wind*.5,109.4);
    cirrus.y+=2.06*noise2(map*1.27);
    float veil=smoothstep(.475,.738,noise2(cirrus));
    float clouds=smoothstep(-.026,.22,d.y)*(1.-night*.935);
    color=mix(color,vec3(1.62,.835,.521),veil*clouds*.38);
    vec2 pos=map*1.522+vec2(wind,74.1);
    float h=noise2(pos+vec2(0.,n2(pos*.73)*.54));
    h+=.057*(noise2(pos*13.)-.5);
    float cover=smoothstep(.541,.652,h);
    vec3 silver=mix(vec3(.531,.472,.524),vec3(1.27,.681,.432),exp(-r*2.7));
    silver=mix(silver,vec3(.92,1.,1.11),forest*.81);
    vec3 shadow=mix(vec3(.173,.197,.317),vec3(.216,.236,.296),forest);
    vec3 cotton=mix(silver,shadow,smoothstep(.565,.803,h));
    cotton+=exp(-r*7.1)*vec3(1.72,.82,.3)*(1.-smoothstep(.548,.61,h));
    color=mix(color,cotton,clouds*cover*.93);
    gl_FragColor=vec4(color,1.);
  }
`;
export function atmosphere(scene) {
  const uniforms = {
    weather: { value: weather() },
    sun: { value: vec(-0.211, 0.207, -1).normalize() },
    night: { value: 0 },
    desert: { value: 0 },
    forest: { value: 0 },
    elapsed: { value: 0 },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(1200, 48, 26),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
      void main(){ray=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}`,
      fragmentShader: fragment,
    }),
  );
  dome.renderOrder = -59;
  dome.layers.enable(2);
  dome.frustumCulled = false;
  scene.add(dome);
  return uniforms;
}

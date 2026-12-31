import * as T from "./vendor/three.module.min.js";
import { visibleRuns } from "./visible.js";
import { parkScene, releaseScene } from "./resources.js";
import { discFinish, optic } from "./tourer.js";
import { trees, lot } from "./street.js";
import { paint, randomSequence } from "./model.js";
import { route, wallOffset, heaterCenter } from "./workshop.js";

const materials = Object.fromEntries(
  Object.entries(paint).map(([name, id]) => ["MAT_" + name.toUpperCase(), id]),
);

// Only the camera-dependent pass samples the shadows and surface materials.
// Four MRT layers cache the task lighting and three independent contributions
// from the live LED tape. Their alpha channels index the strip in wire order.
const vertex = `
  attribute vec4 paint;
  varying vec4 ink;
  varying vec3 axis;
  varying vec2 tile;
  void main(){
    axis=normal;
    ink=vec4(paint.rgb/255.,paint.a);
    tile=uv;
    // The workshop is authored in world space. Removable parts use the
    // same rest coordinates and translate along their installation path.
    gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`;
// Store only the nearest visible surface per pixel. Complex shading and
// shadow filtering run once at that pixel, even through rails and spokes.
const surfaces = `
  layout(location=1) out vec4 surface;
  varying vec4 ink;
  varying vec3 axis;
  varying vec2 tile;
  uniform sampler2D atlas, tree, plates;
  #ifdef LOOSE
    uniform sampler2D livery;
    uniform float coverage;
  #endif
  ${discFinish}
  void main(){
    #ifdef LOOSE
      // A screen door fade keeps depth, IDs and occlusion intact while
      // detached parts appear. Discard nothing on the installed mesh.
      if(coverage<1. && coverage<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
    #endif
    vec3 n=normalize(axis+1e-7);
    n/=dot(abs(n),vec3(1.));
    if(n.z<.0)n.xy=(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(.0,n.xy));
    vec3 color=ink.rgb;
    int kind=int(ink.a+.5);
    if(kind==MAT_TREE) {
      vec4 leaf=texture2D(tree,vec2(tile.x,1.-tile.y));
      if(leaf.a<.36) discard;
      color=leaf.rgb;
    } else if(kind==MAT_LIGHTBOX || kind==MAT_DECAL) {
      color*=texture2D(plates,tile).rgb;
    } else if((kind>=MAT_STICKERS && kind<MAT_SKY) || (kind>=MAT_PASS && kind<=MAT_ENVELOPE)){
      float id=float(kind>=MAT_PASS ? kind-MAT_PASS+12 : kind-MAT_STICKERS);
      vec2 st=vec2(mod(id,4.),floor(id/4.));
      vec2 grid=vec2(textureSize(atlas,0))/512.;
      color*=texture2D(atlas,(st+mix(vec2(.004),vec2(.996),vec2(tile.x,1.-tile.y)))/grid).rgb;
    }
    #ifdef LOOSE
      if(kind==MAT_TREAD){
        color=texture2D(livery,tile).rgb;
        kind=MAT_RUBBER;
      } else if(kind==MAT_LIVERY || kind==MAT_LENS){
        vec4 texel=texture2D(livery,tile);
        if(texel.a<.42)discard;
        color*=texel.rgb;
        kind=kind==MAT_LENS ? MAT_GLASS : MAT_LACQUER;
      }
    #endif
    if(kind==MAT_DISC){color*=rotorTone(tile);kind=MAT_METAL;}
    if(kind==MAT_TANK && color.r<.32)discard;
    gl_FragColor=vec4(color,float(kind)/255.);
    surface=vec4(.5*n.xy+.5,tile);
  }`;
const quadVertex = `
  varying vec2 at;
  void main(){ at=uv; gl_Position=vec4(position.xy,0.,1.); }
`;
// Start the fixed light bloom from visible emitters at half resolution.
// The heater follows the angle of its grating and disappears correctly
// behind the surfboard. Nothing in this mask comes from live LED commands.
const emitters = `
  varying vec2 at;
  uniform sampler2D image;
  void main() {
    ivec2 size=textureSize(image,0);
    ivec2 xy=ivec2(gl_FragCoord.xy)*2;
    vec3 sum=vec3(0.);
    for (int i=0;i<4;i++) {
      vec4 texel=texelFetch(image,min(xy+ivec2(i%2,i/2),size-1),0);
      int kind=int(texel.a*255.+.5);
      if(kind==MAT_HEATER) sum+=vec3(1.,.128,.029);
      if(kind==MAT_LIGHT || kind==MAT_PORCH) sum+=texel.rgb*(kind==MAT_LIGHT?.742:.237);
      if(kind==MAT_MONITOR || kind==MAT_SCREEN) sum+=texel.rgb*.291;
      if(kind==MAT_LIGHTBOX) sum+=texel.rgb*(texel.b<.29?.23:.098);
    }
    gl_FragColor=vec4(sum*.25,1.);
  }`;
const fragment = `
  precision highp float;
  layout(location=1) out vec4 overhead;
  layout(location=2) out vec4 benchLamp;
  layout(location=3) out vec4 windowLamp;
  varying vec2 at;
  uniform sampler2D pattern, yardDepth, benchDepth, beamDepth, tree;
  uniform sampler2D surface, image, depthMap, emit;
  uniform float blurLevel;
  uniform bool moving;
  uniform bool furnished;
  vec3 pool(float level) {
    vec2 d=vec2(.487*exp2(level))/vec2(textureSize(emit,0));
    return .25*(textureLod(emit,at+d,level).rgb+textureLod(emit,at-d,level).rgb+
                textureLod(emit,at+vec2(d.x,-d.y),level).rgb+textureLod(emit,at+vec2(-d.x,d.y),level).rgb);
  }
  uniform mat4 inverseClip;
  uniform vec2 lens;
  // xyz are world coordinates. w is distance along the installed strip.
  uniform vec4 runs[5];
  uniform vec3 heaterSource;
  uniform float wallOffset;
  vec4 closestOnRun(vec3 p, vec4 start, vec4 finish) {
    vec3 delta=finish.xyz-start.xyz;
    float t=clamp(dot(p-start.xyz,delta)/dot(delta,delta),0.,1.);
    return mix(start,finish,t);
  }

  vec3 dropLight(vec3 d, vec3 n, vec3 r, vec3 tint, float spec, float edge, bool polished) {
    float d2=dot(d,d);
    vec3 dir=normalize(d);
    float diffuse=(.40+.81*max(.0,dot(n,dir)))*1.114/(.273+d2);
    float shine=pow(max(0.,dot(r,dir)),polished?35.:7.);
    return tint*diffuse+spec*(shine*1.311+.24*edge)*3.78/(1.531+d2);
  }
  vec3 unproject(vec2 uv, float depth) {
    vec4 point=inverseClip*vec4(uv*2.-1.,depth*2.-1.,1.);
    return point.xyz/point.w;
  }
  float ambient(vec3 p, vec3 n, float z) {
    // Keep contact shadows while dragging. Cover the same radius at both
    // budgets and normalize by the actual number of samples.
    int samples=moving?10:18;
    vec2 scale=lens/max(z,.35);
    float a=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.283;
    vec2 v=vec2(cos(a),sin(a));
    float occlusion=0.;
    for(int i=0;i<samples;i++){
      float t=(float(i)+.5)/float(samples);
      vec2 uv=at+scale*v*(.015+.185*t*t);
      vec3 d=unproject(uv,textureLod(depthMap,uv,0.).r)-p;
      float distance=length(d);
      float slope=(dot(n,d)-.003)/(.001+distance);
      occlusion+=max(.0,slope-.055)*(1.-smoothstep(.045,.338,distance));
      v=mat2(-.73737,-.67549,.67549,-.73737)*v;
    }
    return max(.22,1.-2.96*occlusion/float(samples));
  }
  uniform mat4 yardMatrix, benchMatrix, beamMatrix;
  float noise(vec2 p) {return texture2D(pattern, p/512.).r;}
  float sq(float v){return v*v;}
  float sat(float v){return clamp(v,0.,1.);}
  float blob(vec2 p, vec2 scale) {
    vec2 d=p/scale;
    return exp(-dot(d,d));
  }
  float contact(vec2 point,vec3 parking,vec2 size){
    vec2 d=point-parking.xy;
    float c=cos(parking.z),s=sin(parking.z);
    vec2 local=mat2(c,s,-s,c)*d;
    vec2 q=local/size;
    vec2 footprint=q*q;
    return 1.-.884*exp(-1.22*dot(footprint,footprint));
  }
  float shadow(sampler2D tex,mat4 mat,vec3 p,float bias,float radius){
    vec4 h=mat*vec4(p,1.);
    vec3 at=h.xyz/h.w*.5+.5;
    if(h.w<.0 || any(lessThan(at,vec3(.0))) || any(greaterThan(at,vec3(1.)))) return .35;
    // Fade at shadow map boundaries so the frustum never leaves a
    // hard diagonal seam across the studs or garage door.
    vec2 d=abs(at.xy-.5);
    float coverage=1.-smoothstep(.429,.5,max(d.x,d.y));
    float tested=at.z-bias;
    int taps=moving?5:9;
    float s=0.;
    // Vogel disk with screen-space rotation to soften penumbrae.
    float a=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.283;
    vec2 v=vec2(cos(a),sin(a))*radius;
    for(int i=0;i<taps;i++){
      float z=textureLod(tex,at.xy+v*sqrt(float(i)/float(taps-1)),0.).r;
      s+=step(tested,z);
      v=mat2(-.73737,-.67549,.67549,-.73737)*v;
    }
    return mix(.35,s/float(taps),coverage);
  }

  float wood(vec2 p,float broad){
    vec2 q=p*vec2(1.6,8.3);
    vec2 knot=fract(q*.36)-.5;
    float knotDist=length(knot*vec2(3.4,1.16));
    float curl=sign(knot.y)*exp(-knotDist*6.);
    float wave=noise(q*.82)*.77+noise(q*vec2(.6,2.8))*.18;
    float cuts=p.y*164.+3.*wave+curl*8.+broad*20.*wave;
    float lines=sin(cuts+1.7*sin(cuts*.56));
    float detail=noise(vec2(p.x*3.8,cuts*1.6))-.5;
    return .84+.12*wave+.09*lines+.31*detail+.16*(noise(q*vec2(2.,9.))-.5)
       -.5*exp(-knotDist*21.)+.11*curl*sin(knotDist*65.);
  }
  // Long highlights in the metal come from the bay, timber roof, heater
  // and rows of shelving. The eye and the reflected ray are in world space.
  vec3 reflections(vec3 p,vec3 r,float smoothness) {
    vec3 env=vec3(.027,.031,.046);
    float turn=atan(r.x,r.z);
    if(r.z<-.01) {
      vec2 hit=p.xy+r.xy*(p.z+3.34)/(-r.z);
      float face=blob(hit-vec2(0.,1.26),vec2(1.52,1.16));
      env+=vec3(.39,.577,.89)*face;
      env+=vec3(.32,.36,.58)*exp(-sq((abs(hit.x)-1.36)/.113))*face;
      env+=vec3(.12,.13,.21)*exp(-sq(r.y*5.));
    }
    float strip=exp(-sq((r.y-.34-.061*cos(turn*6.))*(8.+30.*smoothness)));
    env+=vec3(.45,.481,.579)*strip;
    env+=vec3(.37,.411,.49)*exp(-sq((r.y+.114*sin(3.*turn)-.72)*47.));
    env+=vec3(.12,.16,.178)*smoothstep(.0,.65,r.y);
    env+=vec3(1.13,.44,.153)*pow(max(0.,dot(r,normalize(heaterSource-p))),30.+44.*smoothness);
    env+=vec3(.35,.38,.46)*pow(max(0.,dot(r,normalize(vec3(-1.7-wallOffset,1.76,.8)-p))),46.);
    env+=vec3(.15,.088,.09)*smoothstep(0.,.72,r.y)*(.52+.46*sin(turn*5.));
    env+=vec3(.22,.18,.14)*exp(-sq((r.y+.2)*20.))*max(.0,r.x);
    return env;
  }

  // A glimpse of the cabin through polarized reflections. The windshield
  // uses its own local coordinates so trim stays put as the sky moves.
  vec3 autoGlass(vec2 uv,vec3 r,float edge) {
    float u=uv.x,v=uv.y;
    vec2 skyUV=vec2(.47+r.x*.543+v*.154,.08+v*.45-.088*r.x);
    vec4 branches=texture2D(tree,skyUV);
    float canopy=branches.a*.68+.32*noise(skyUV*19.);
    vec3 sky=mix(vec3(.277,.413,.568),vec3(.063,.081,.115),canopy);
    sky*=.57+.52*smoothstep(.15,.92,v);
    float seat=blob(vec2(abs(u-.5)-.256,v-.147),vec2(.147,.362));
    vec3 inside=vec3(.121,.142,.196)*(1.-.49*smoothstep(.32,.58,seat));
    float mirror=blob(vec2(u-.5,v-.765),vec2(.071,.062));
    inside*=1.-.8*smoothstep(.14,.23,mirror);
    float tint=.58+.42*smoothstep(.01,.099,min(min(u,1.-u), min(v,1.-v)));
    float line=exp(-sq((u-.217+.198*v-r.x*.25)*42.))+.57*exp(-sq((u-.28+.198*v-r.x*.25)*70.));
    return (inside*.65+sky*(.724+edge*.4)+.062*line)*tint;
  }
  ${optic}
  vec3 lensGlass(vec3 p,vec3 r,vec3 base) {
    float rib=.83+.17*cos(p.x*324.);
    float line=exp(-sq((r.y-.035)*9.));
    return rib*base*(vec3(.23,.31,.43)+vec3(.55,.55,.53)*line);
  }
  void main(){
    float depth=texture2D(depthMap,at).r;
    if(depth>=1.) discard;
    vec3 p=unproject(at,depth);
    vec4 ink=texture2D(image,at);
    vec4 data=texture2D(surface,at);
    vec2 tile=data.zw;
    float x=p.x,y=p.y,z=p.z;
    vec3 eye=normalize(cameraPosition-p);
    vec2 code=data.xy*2.-1.;
    vec3 n=vec3(code,1.-dot(abs(code),vec2(1.)));
    if(n.z<.0)n.xy=(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(.0,n.xy));
    n=normalize(n);
    n*=dot(n,eye)<.0 ? -1.:1.;
    vec3 r=reflect(-eye,n);
    float facing=sat(dot(n,eye));
    float edge=pow(1.-facing,2.7);
    vec3 base=ink.rgb;
    int kind=int(ink.a*255.+.5);
    vec2 uv=abs(n.y)>.65?p.xz:abs(n.x)>.65?p.zy:p.xy;
    float pixel=noise(gl_FragCoord.xy*1.61)-.5;
    float grain=noise(uv*520.)-.5;
    bool throughWindow=x>2.294 && z>=-3.388;
    bool outside=z< -3.481 || throughWindow;
    bool polished=kind==MAT_METAL || kind==MAT_LACQUER || kind==MAT_GLASS;
    float spec=kind==MAT_METAL?.93:kind==MAT_LACQUER?.607:kind==MAT_GLASS?.86:kind==MAT_LEATHER?.2:.047;
    if(kind==MAT_TIMBER || kind==MAT_PLY) {
      if(kind==MAT_TIMBER && abs(n.y)<.65 && (abs(x)>1.93+wallOffset || z< -3.1) && y<2.34) uv=uv.yx;
      if(kind==MAT_PLY && abs(n.y)<.65) uv=uv.yx;
      if(abs(n.y)>.65 && x>1.2) uv=uv.yx;
      base*=wood(uv+3.3*dot(n,p),kind==MAT_PLY?1.:.0)+grain*.103;
    }
    if(kind==MAT_QUILT) {
      vec2 q=vec2(tile.x*8.,tile.y*9.56+.288*sin(tile.x*2.91+tile.y*7.));
      float hem=abs(fract(q.y+.5)-.5);
      base*=.63+.49*smoothstep(.006,.075,hem)+.141*cos(q.y*6.283);
      spec=.11;
    }
    if(kind==MAT_CLOTH || kind==MAT_LEATHER || kind==MAT_MAT || kind==MAT_QUILT){
      base*=.96+.28*grain+.12*sin(uv.y*601.)*sin(uv.x*558.);
      spec+=.055*edge;
    }
    if(kind==MAT_TREAD || kind==MAT_RUBBER) {
      base*=1.+.189*grain;
      if(kind==MAT_TREAD) {
        float shoulder=abs(tile.y-.25);
        float pitch=fract(tile.x*33.+.452*cos(shoulder*12.)+1.37*shoulder);
        float cut=1.-smoothstep(.049,.127,abs(pitch-.5));
        cut*=1.-smoothstep(.116,.19,shoulder);
        cut+=1.-smoothstep(.003,.008,abs(shoulder-.045));
        base*=1.204-.59*cut;
      }
      spec=.072+.084*edge;
    }
    if(kind==MAT_GLASS) base*=.53;
    if(kind==MAT_FOAM){
      // Light breaks up over the stippled deck pad and the embedded stringer.
      vec2 weave=(tile-.5)*vec2(92.,341.);
      base*=.94+.102*grain+.047*sin(weave.x*6.28)*cos(weave.y*6.28);
      if(base.r<base.g){
        vec2 point=(tile-vec2(.5,.641))*vec2(1.,11.83);
        float mark=length(point);
        float wave=abs(point.y+.064*sin(point.x*13.)+.016);
        if(abs(mark-.346)<.012 || abs(mark-.294)<.006 || (mark<.265 && wave<.019))
          base=mix(base,vec3(.879,.847,.766),.49);
      }
      spec=.104;
    }
    if(kind==MAT_PEG) {
      vec2 hole=fract(uv*28.)-.5;
      base*=.17+.83*smoothstep(.087,.151,length(hole));
    }
    if(kind==MAT_BRICK) {
      vec2 b=uv*vec2(4.79,13.4);
      b.x+=mod(floor(b.y),2.)*.5;
      vec2 grout=fract(b);
      base*=.66+.43*noise(floor(b)+.5)+.12*grain;
      base+=vec3(.095)*(1.-smoothstep(.04,.065,min(grout.x,grout.y)));
    }
    if(kind==MAT_SIDING) base*=.72+.28*fract(y*7.);
    if(kind==MAT_FOLIAGE) base*=.72+.46*noise(uv*8.)+.24*grain;
    vec3 world=p*vec3(${lot.scale})+vec3(${lot.garage});
    vec3 directLeaf;
    if(kind==MAT_SKY || kind==MAT_TREE) {
      if(kind==MAT_TREE) {
        directLeaf=base+vec3(.04,.06,.102)*sat((-p.z-10.)*.08);
      } else {
        vec2 skyPoint=throughWindow ? p.zy : p.xy;
        float clouds=noise(skyPoint*vec2(.3,.693))*.68+noise(skyPoint*vec2(.46,2.66))*.32;
        float sky=smoothstep(1.,17.,p.y+1.8*clouds);
        directLeaf=mix(vec3(1.,.641,.475),vec3(.187,.22,.376),sky)+.115*(clouds-.5);
        float line=2.84+sin(x*.68)*.619+.44*sin(x*1.13)+.49*noise(p.xy*4.12);
        directLeaf=mix(vec3(.354,.299,.419),directLeaf,smoothstep(line,line+.093,p.y));
        float wood=1.79+.315*cos(x*.487)+.418*noise(p.xy*4.73);
        directLeaf=mix(vec3(.165,.169,.264),directLeaf,smoothstep(wood,wood+.08,p.y));
      }
      if(throughWindow)directLeaf=mix(directLeaf*.684,vec3(.05,.084,.154),.183);
      gl_FragColor=vec4(directLeaf+.019*pixel,1.);
      overhead=benchLamp=windowLamp=vec4(0.);
      return;
    }
    vec3 direct=vec3(0.),beam=vec3(0.),desk=vec3(0.),sill=vec3(0.);
    float along=0.;
    float start=0.,end=0.;
    if(outside) {
      vec3 sun=normalize(vec3(-.36,.63,-.32));
      float sky=.52+.34*max(0.,n.y)+.23*max(0.,dot(n,sun));
      direct=base*vec3(.597,.642,.874)*sky;
      float throwLight=exp(-sq((world.z-5.64)*.159)-sq((world.x+2.61)*.166));
      direct+=base*vec3(.61,.367,.235)*throwLight*(.52+.48*n.z);
      direct*=.74+.26*smoothstep(0.,.46,world.y);
      if(polished) {
        // Faint amber spill reflected from the bench, cold sky along the roof.
        float haze=sat(.5+.6*r.y-.32*noise(r.xz*5.6+vec2(r.y*3.41))-.08*noise(r.xz*22.));
        float band=exp(-sq((r.y-.077+.071*sin(5.*r.x))*16.));
        float glint=pow(max(.0,dot(r,normalize(vec3(1.55,1.23,.27)-p))),44.);
        vec3 reflection=vec3(.321,.436,.684)*haze+vec3(.373,.421,.481)*band
                        +vec3(.383,.203,.092)*glint;
        direct+=spec*(.21+.78*edge)*reflection;
        if(kind==MAT_GLASS) direct=mix(direct,reflection,.32);
        if(kind==MAT_LACQUER) direct*=.72+.28*smoothstep(.13,1.,p.y);
      }
      if(kind==MAT_WINDSHIELD) direct=autoGlass(tile,r,edge);
      if(kind==MAT_REFLECTOR) direct=lensGlass(p,r,base);
      if(kind==MAT_PORCH) {
        float blinds=.876+.124*sin(y*63.);
        direct=base*blinds*(.69+.31*noise(p.xy*3.)+.119*noise(p.xy*21.));
        if(world.y>3.4 && world.z>-11.)direct=base;
      }
      if(world.z<-18.) {
        float lamp=blob(p.xy-vec2(-4.116,1.513),vec2(.922,1.473));
        direct=direct*.79+vec3(.297,.144,.063)*lamp;
      }
      direct+=vec3(.029,.035,.067)*sat((-z-3.)*.067);
      if(throughWindow){
        vec3 hit=cameraPosition+(p-cameraPosition)*((2.083-cameraPosition.x)/max(.01,p.x-cameraPosition.x));
        vec3 mirror=reflect(-eye,vec3(-1.,0.,0.));
        float smudge=.06*noise(hit.yz*41.)+.13*noise(hit.yz*2.);
        float falloff=sat(1.123-.032*(p.x-2.));
        float highlight=pow(max(.0,dot(normalize(heaterSource-hit),mirror)),41.);
        direct=mix(direct*falloff,vec3(.081,.104,.167),.21+smudge)*vec3(.711,.769,.896);
        if(kind==MAT_PORCH)direct+=vec3(.25,.109,.039);
        direct+=vec3(.472,.198,.095)*highlight+vec3(.103,.13,.194)*sq(1.-eye.x*eye.x);
        direct+=vec3(.21,.188,.189)*exp(-sq(81.*(mirror.y-.35)));
      }
      if(kind==MAT_ROAD) {
        vec2 v=world.xz;
        float rough=.618+.21*noise(v*72.)+.19*noise(v*13.)+.18*grain;
        direct=vec3(.28,.288,.355)*rough;
        if(v.y< -10.6)direct*=.68;
        else{
          vec2 cell=abs(fract(vec2((v.x+2.08)/4.03,(v.y+10.65)/4.06)+.5)-.5);
          direct*=.77+.23*smoothstep(.002,.006,min(cell.x,cell.y));
          direct+=vec3(.381,.227,.141)*throwLight*rough;
          direct*=contact(v,vec3(${lot.volvo}),vec2(1.106,2.681));
          direct*=contact(v,vec3(${lot.coupe}),vec2(1.074,2.563));
          if(furnished) direct*=contact(v,vec3(${lot.rv}),vec2(1.438,4.082));
          direct*=1.-.917*blob(v-vec2(1.15,2.218),vec2(.482,.241));
        }
      }
    } else {
      vec3 window=vec3(-.43,1.237,-3.53)-p;
      vec3 heater=heaterSource-p;
      heater.x-=clamp(heater.x,-.44,.44);
      vec4 across=closestOnRun(p,runs[1],runs[2]);
      vec4 bench=closestOnRun(p,runs[0],runs[1]);
      vec4 wall=closestOnRun(p,runs[3],runs[4]);
      vec4 turn=closestOnRun(p,runs[2],runs[3]);
      // The two walls both reach the center of the room. Blend the
      // window return into its drop instead of cutting on a diagonal.
      float corner=smoothstep(-.52,.52,distance(wall.xyz,p)-distance(turn.xyz,p));
      vec3 top=across.xyz-p;
      along=across.w;
      start=bench.w;
      end=mix(wall.w,turn.w,corner);
      vec3 off=p+n*.007;
      float open=shadow(yardDepth,yardMatrix,off,.00085,.0065);
      float warm=shadow(benchDepth,benchMatrix,off,.00029,.009);
      float vis=shadow(beamDepth,beamMatrix,off,.00031,.012);
      float b2=dot(top,top),w2=dot(window,window);
      float diffuse=.14+.86*max(.0,dot(n,normalize(top)));
      float line=(.32+.68*vis)*(.26+diffuse)*1.42/(.36+b2);
      float bounce=.13+.36*max(.0,n.y);
      vec3 sky=vec3(.123,.163,.244)*(.51+.15*n.x+bounce);
      vec3 fill=vec3(.081,.042,.033)*(.57+.43*max(0.,-n.y));
      float bay=(.23+.77*open)*(.204+.932*max(0.,dot(n,normalize(window)))) * 6.29/(3.57+w2*.415);
      vec3 fromDoor=vec3(.46,.702,.979)*bay;
      float work=(.075+.925*warm)*(.28+max(.0,dot(n,normalize(heater))))/(.29+dot(heater,heater));
      vec3 orange=vec3(1.205,.301,.089)*work;
      vec3 screen=vec3(1.73+wallOffset,1.48,.546)-p;
      vec3 task=vec3(1.65+wallOffset,1.22,.244)-p;
      vec3 windowLight=vec3(-1.963-wallOffset,1.529,.935)-p;
      vec3 soft=vec3(.985,.519,.201)*(.016+.061*max(.0,dot(n,normalize(task))))/(.039+dot(task,task));
      vec3 sideWindow=vec3(1.923+wallOffset,1.514,-1.813)-p;
      soft+=vec3(.212,.347,.489)*(.047+.42*max(.0,dot(n,normalize(sideWindow))))/(.48+dot(sideWindow,sideWindow));
      soft+=vec3(.17,.266,.31)*.081/(.084+dot(screen,screen));
      soft+=vec3(.093,.178,.283)*(.11+max(0.,dot(n,normalize(windowLight))))/(.3+dot(windowLight,windowLight));
      if(furnished){
        // Light from the marquee grazes the display bezel. The LCD
        // throws cooler light onto the wheel rim and the player's side.
        if(z< -1.09 && x>-.08){
          vec3 sign=vec3(.827,1.632,-1.928)-p;
          vec3 lcd=vec3(.843,1.219,-2.027)-p;
          vec3 spill=vec3(1.,.724,.407)*(.072+.12*max(.0,dot(n,normalize(sign))))/(.112+dot(sign,sign));
          spill+=vec3(.585,.712,1.)*(.048+.072*max(.0,dot(n,normalize(lcd))))/(.096+dot(lcd,lcd));
          vec3 rim=vec3(.594,1.551,-1.395)-p;
          spill+=vec3(.764,.695,.622)*(.121+.34*max(.0,dot(n,normalize(rim))))/(.25+dot(rim,rim));
          soft+=spill*smoothstep(-.08,.59,x)*(1.-smoothstep(-1.73,-1.09,z));
        }
        // The reflector and the light share the draft lamp's tilted axis.
        // Its shade prevents the bulb from bleaching the pinboard behind it.
        vec3 lamp=vec3(1.767,1.45,3.27)-p;
        float cone=smoothstep(.2,.67,dot(normalize(lamp),vec3(-.141,.876,.462)));
        soft+=vec3(1.,.63,.305)*(.13+.49*cone)*(.47+.68*max(0.,dot(n,normalize(lamp))))/(.085+dot(lamp,lamp));
        vec3 porch=vec3(.747,2.16,3.966)-p;
        soft+=vec3(1.,.59,.24)*.32/(.12+dot(porch,porch));
        vec3 slot=vec3(.633,1.764,3.638)-p;
        soft+=vec3(.818,.592,.371)*(.081+.316*max(0.,dot(n,normalize(slot))))/(.164+dot(slot,slot));
        vec3 drop=vec3(1.798,1.643,1.53)-p;
        soft+=vec3(1.,.664,.352)*(.071+.266*max(0.,dot(n,normalize(drop))))/(.057+dot(drop,drop));
        vec3 handTools=vec3(1.81,1.465,-1.011)-p;
        soft+=vec3(.985,.78,.55)*(.11+.19*max(.0,dot(n,normalize(handTools))))/(.13+dot(handTools,handTools));
        // A warm batten below the steel shelf, cool light spilling onto
        // the front wheel from the adjacent row of framed photographs.
        if (z>2.18 && x<1.07){
          float nearRack=smoothstep(2.18,3.138,z)*(1.-smoothstep(.0,1.07,x));
          vec3 shop=vec3(clamp(x,-1.769,-.923),1.25,3.875)-p;
          soft+=vec3(1.,.767,.482)*(.083+.297*max(.0,dot(n,normalize(shop))))*
            nearRack*(.16+.84*(1.-smoothstep(1.273,1.335,y)))/(.111+dot(shop,shop));
          vec3 rim=vec3(-.862,2.26,3.74)-p;
          soft+=vec3(.543,.734,1.)*nearRack*(.183+.447*max(.0,dot(n,normalize(rim))))/(.323+dot(rim,rim));
        }
        // A narrow work lamp fills the window-side bike. Shape its
        // reflection with the same length and tilt as the physical diffuser.
        if(x<.4 && z>-.97 && z<2.85 && y<2.2){
          vec3 source=vec3(-.797,2.185,clamp(z,.568,1.254))-p;
          float into=max(0.,dot(normalize(source),vec3(.321,.947,0.)));
          float key=smoothstep(.57,.952,into)*smoothstep(-.97,-.1,z)*(1.-smoothstep(1.86,2.85,z));
          key*=(1.-smoothstep(2.,2.168,y))*(1.-smoothstep(.0,.4,x));
          vec3 lightTint=vec3(1.,.889,.724);
          soft+=lightTint*key*(.348+1.27*max(0.,dot(n,normalize(source))))/(.313+dot(source,source));
          float projected=dot(source.xy,r.xy)/max(.001,dot(r.xy,r.xy));
          source.z=clamp(z+projected*r.z,.568,1.254)-z;
          // Light reflected off the bench picks up the low fork and crankcase.
          vec3 bounce=vec3(.12,1.14,.48)-p;
          soft+=vec3(.82,.71,.6)*key*(.18+.72*max(0.,dot(n,normalize(bounce))))/(.52+dot(bounce,bounce));
          soft+=lightTint*key*spec*.91*pow(max(0.,dot(r,normalize(source))),112.);
        }
        vec3 boards=vec3(-1.82,1.94,2.91)-p;
        soft+=vec3(.59,.82,1.)*.38/(.12+dot(boards,boards));
      }
      float bounceLight=.73+.27*smoothstep(.0,.4,y);
      direct=base*(sky+fill+fromDoor+orange+soft)*bounceLight;
      direct=direct/(1.+.59*direct);
      vec3 tint=base+.039;
      if(polished) {
        if(kind==MAT_METAL){
          float silver=.28+.72*base.r;
          tint*=.36;
          direct*=.59;
          // The cool concrete acts as a broad bounce card under the bikes.
          // A narrow grazing highlight picks out bare rims and alloy tubing.
          float floorLight = (1.-smoothstep(.27,1.43,y))*smoothstep(-.11,.7,-r.y);
          direct+=base*(.32*floorLight*vec3(.68,.81,1.)+.065)*silver;
          direct+=vec3(.12,.136,.15)*silver*exp(-sq((r.y+.31)*7.));
          spec*=silver;
        } else if (kind==MAT_LACQUER){
          direct*=vec3(1.16,.92,.97);
          tint*=.87;
        } else tint*=.39;
        direct+=spec*(.665+edge*.63)*reflections(p,r,1.);
        direct+=spec*pow(max(0.,dot(r,normalize(window))),16.)*vec3(.49,.72,1.)*open;
        direct+=vec3(.21,.34,.516)*edge*max(.0,dot(n,normalize(window))+.32);
      } else {
        direct+=spec*reflections(p,r,.2)+vec3(.053,.078,.117)*edge;
      }
      // Reflect a continuous run on pipes and glossy paint. A finite line
      // has a long highlight, even when the nearest LED is out of the ray.
      float t=dot(top.yz,r.yz)/max(.001,dot(r.yz,r.yz));
      vec3 point=top;
      point.x=clamp(p.x+max(.0,t)*r.x,runs[2].x,runs[1].x)-x;
      float reflected=pow(max(0.,dot(r,normalize(point))),polished?109.:6.);
      if(polished) along=mix(along,closestOnRun(p+point,runs[1],runs[2]).w,reflected);
      beam=tint*line+spec*(reflected*1.45+.19*edge)*4.1/(1.82+b2);
      desk=dropLight(bench.xyz-p,n,r,tint,spec,edge,polished)*smoothstep(-1.32,.39,x);
      sill=mix(dropLight(wall.xyz-p,n,r,tint,spec,edge,polished),
               dropLight(turn.xyz-p,n,r,tint,spec,edge,polished),corner)*smoothstep(-1.32,.39,-x);
      if(kind==MAT_WINDSHIELD)direct=autoGlass(tile,r,edge)*.746;
      if(kind==MAT_REFLECTOR) direct=direct*.42+lensGlass(p,r,base)*.49;
      if(kind==MAT_TAILLENS){
        float rib=sin(x*991.)*cos(y*644.);
        direct+=base*(.183+.061*rib+.054*cos(x*153.));
        direct+=vec3(.104,.031,.014)*pow(max(0.,r.y),3.);
        beam*=.48; desk*=.5; sill*=.5;
      }

      if(kind==MAT_SLAB) {
        vec2 v=p.xz;
        float fleck=.294*noise(v*vec2(11.,103.))+.32*noise(v*vec2(28.,49.))+.224*noise(v*293.)+.162*noise(v*7.31);
        float score=.719+.325*fleck+.11*grain+.044*pixel+.076*noise(v*4.);
        float sun=exp(-sq((x-.013)/1.39))*exp(-sq((z+2.97)/4.87));
        float bayReflect=exp(-sq((x-.19+.32*(fleck-.5))/.741));
        direct=vec3(.107,.119,.151)+vec3(.164,.281,.414)*sun*(.27+.73*open)
          +vec3(.156,.203,.268)*(fleck+.071)*bayReflect*sun
          +vec3(.182,.061,.033)*warm*exp(-sq((z-.7)/1.39))*smoothstep(-1.,1.6,x);
        vec2 joint=sin(1.021*v+vec2(.19,.14)+.003*fleck);
        score*=.64+.36*smoothstep(.002,.008,min(abs(joint.x),abs(joint.y)));
        float crack=.027*noise(v*17.)+.059*noise(v*7.)+.016*grain;
        float vein=abs(x+.61+.184*sin(z*2.13)+.16*noise(v*1.76)+crack);
        score*=1.-.347*(1.-smoothstep(.002,.008,vein))*(1.-smoothstep(.86,2.31,abs(z+.166)));
        float dirt=blob(v-vec2(-1.12-wallOffset,.357),vec2(.98,1.29))*noise(v*19.);
        score*=1.-.29*dirt;
        // Contact across the tires, the swivel chair and the tools under the bench.
        float shade=(.57+.43*vis)*(.81+.19*warm);
        if(furnished) shade*=contact(v, vec3(1.015,-2.43,-.37), vec2(.358,.416));
        shade*=1.-.88*blob(vec2(x+1.035+wallOffset+(z-.823)*.31,z-.823),vec2(.439,1.02));
        shade*=1.-.86*blob(vec2(x+.165+(z+1.82)*.317,z+1.82),vec2(.389,.979));
        shade*=1.-.81*blob(v-vec2(.961+wallOffset,1.221),vec2(.448,.528));
        shade*=1.-.81*blob(v-vec2(1.74+wallOffset,-.143),vec2(.45,2.036));
        shade*=1.-.79*blob(v-vec2(-1.856-wallOffset,-.719),vec2(.34,1.266));
        shade*=contact(v,vec3(-1.35,4.024,.0),vec2(.668,.342));
        shade*=contact(v,vec3(-.288,4.026,.063),vec2(.354,.249));
        vec2 ladder=vec2(x+1.461+wallOffset,abs(z+2.175)-.215);
        shade*=1.-.79*blob(ladder,vec2(.082,.064));
        shade*=1.-.84*blob(v-vec2(-1.567-wallOffset,-1.724),vec2(.196,.207));
        shade*=.55+.45*smoothstep(.0,.43,2.04+wallOffset-abs(x));
        float streak=1.38*(fleck-.45)+grain*.4;
        vec3 hit=p+r*((runs[1].y-y)/max(.05,r.y));
        float stripe=exp(-sq((hit.z-runs[1].z+streak)*.95))*exp(-sq(hit.x*.43));
        beam=vec3((.097+.21*fleck)*exp(-sq((z-.57)/2.67))+stripe*(.177+.42*fleck))*(.58+.42*vis);
        float pool=exp(-sq((abs(x+streak*.58)-1.426-wallOffset)*1.75));
        vec3 wallTint=vec3((.121+.297*fleck)*pool)*shade*score;
        desk=wallTint*smoothstep(-.51,.51,x);
        sill=wallTint-desk;
        direct*=score*shade;
        beam*=shade*score;
      }
      // The flex lamp lands on the board. The enclosure stands 3 mm
      // off the bench and casts a narrow penumbra around its footprint.
      if(furnished && y>.88 && y<1.087 && x>1.326 && z>-.08 && z<1.36){
        vec2 d=p.xz-vec2(1.608+wallOffset,.534);
        // Feather the task light, including along the bottle and cables.
        float mask=smoothstep(.88,.918,y)*(1.-smoothstep(.975,1.087,y));
        mask*=smoothstep(-.08,.08,z)*(1.-smoothstep(1.02,1.36,z))*smoothstep(1.326,1.49,x);
        float worktop=blob(d,vec2(.33,.36))*mask;
        float factor=1.-.46*worktop;
        if(kind==MAT_TIMBER && n.y>.7) {
          float gap=length(max(abs(d-vec2(-.001,.003))-vec2(.078,.128),vec2(.0)));
          factor*=1.-.56*exp(-sq(gap/.009))-.168*exp(-sq(gap/.036));
          vec2 keys=p.xz-vec2(1.705,.96);
          keys=mat2(.99568,.09287,-.09287,.99568)*keys;
          float distance=length(max(abs(keys)-vec2(.052,.157),vec2(.0)));
          factor*=1.-.47*exp(-sq(distance/.008))-.21*exp(-sq(distance/.021));
          factor*=1.-.68*blob(p.xz-vec2(1.869,.761),vec2(.047));
        } else if(kind==MAT_CLOTH){
          factor*=1.-.86*blob(p.xz-vec2(1.715,1.236),vec2(.056,.034));
        }
        direct=(direct+vec3(.047,.086,.123)*base*worktop)*factor/(1.-.27*worktop);
        desk*=factor;
        beam*=factor;
      }
      if(furnished && kind==MAT_TIMBER && y>.92 && y<.938 && x>1.46 && z<-.174){
        vec2 v=p.xz;
        float matte=contact(v, vec3(1.759,-1.316,.418), vec2(.058,.086));
        matte*=contact(v,vec3(1.779,-1.026,.544),vec2(.036,.047));
        matte*=contact(v,vec3(1.687,-1.556,.391),vec2(.091,.128));
        matte*=contact(v,vec3(1.588,-1.13,0.),vec2(.034,.164));
        matte*=contact(v,vec3(1.689,-.486,.451),vec2(.146,.194));
        direct*=matte;
        beam*=matte;
        desk*=matte;
      }
      if(kind==MAT_MAT) {
        direct*=.55+.45*vis;
        direct*=1.-.76*blob(p.xz-vec2(.941,1.229),vec2(.423,.412));
      }
    }
    if(!outside){
      float occ=ambient(p,n,length(p-cameraPosition));
      direct*=occ;
      beam*=occ;
      desk*=occ;
      sill*=occ;
    }
    if(kind==MAT_LIGHT || kind==MAT_HEATER || kind==MAT_MONITOR || kind==MAT_SCREEN) {
      direct=base;
      desk=sill=beam=vec3(.0);
    }
    if(kind==MAT_PROJECTOR){
      direct=touringLens(tile,eye)*vec3(.76,.818,.932)+.073*direct;
      beam*=.29;desk*=.25;sill*=.25;
    }
    if(kind==MAT_DECAL){
      // A continuous wash from the aisle across the printed vinyl.
      direct+=vec3(.164,.162,.143)*base;
    }
    if(kind==MAT_LIGHTBOX) {
      float glow=1.-smoothstep(.0,.53,length((tile-vec2(.5,.078))*vec2(1.,2.8)));
      direct=tile.y<.155 ? base*vec3(1.12,1.025,.863)+vec3(.141,.073,.014)*glow : base*.938;
      desk=sill=beam=vec3(.0);
    }
    // Reserve UV for the two physical screens in the room.
    float flag=1.;
    if(kind==MAT_MONITOR || kind==MAT_SCREEN){
      along=tile.x; start=tile.y;
      flag=kind==MAT_MONITOR?.25:.5;
    }
    if(kind==MAT_PIXELS){
      flag=.75;
      along=tile.x;start=tile.y;
      desk=sill=beam=vec3(0.);
    }
    direct+=.59*pool(blurLevel-1.314)+.97*pool(blurLevel)+1.47*pool(blurLevel+1.485);
    direct+=.016*pixel;
    gl_FragColor=vec4(direct,flag);
    overhead=vec4(beam*.46,along);
    benchLamp=vec4(desk*.46,start);
    windowLamp=vec4(sill*.46,end);
  }`;

export function bakedRoom(renderer, model, atlas, software, upright, camera) {
  const rng = randomSequence(819);
  const pattern = new T.DataTexture(
    Uint8Array.from({ length: 512 * 512 }, () => Math.round(255 * rng())),
    512,
    512,
    T.RedFormat,
  );
  pattern.wrapS = pattern.wrapT = T.RepeatWrapping;
  pattern.minFilter = pattern.magFilter = T.LinearFilter;
  pattern.needsUpdate = true;
  const heat = new T.Vector3(...heaterCenter);
  heat.y -= 0.065;
  const uniforms = {
    wallOffset: { value: wallOffset },
    heaterSource: { value: heat },
    runs: { value: route.map(([u, x, y, z]) => new T.Vector4(x, y, z, u)) },
    pattern: { value: pattern },
    atlas: { value: null },
    plates: { value: upright?.art ?? null },
    tree: { value: null },
  };
  const room = new T.Scene();
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide });
  const mesh = new T.Mesh(undefined, depth);
  room.add(mesh);
  const prop = upright?.mesh;
  if (prop) {
    prop.material = depth;
    room.add(prop);
  }
  const shadows = [];
  function shadow(name, eye, target, angle) {
    const source = angle
      ? new T.PerspectiveCamera(angle, 1, 0.16, 10)
      : new T.OrthographicCamera(-3.21, 3.21, 3.21, -3.21, 0.5, 17);
    source.position.set(...eye);
    source.lookAt(...target);
    const bake = new T.WebGLRenderTarget(1024, 1024, { depthTexture: new T.DepthTexture(1024, 1024) });
    const render = () => {
      renderer.setRenderTarget(bake);
      renderer.render(room, source);
      renderer.setRenderTarget(null);
    };
    source.updateMatrixWorld();
    shadows.push({ bake, render });
    uniforms[name + "Matrix"] = {
      value: new T.Matrix4().multiplyMatrices(source.projectionMatrix, source.matrixWorldInverse),
    };
    uniforms[name + "Depth"] = { value: bake.depthTexture };
  }
  shadow("yard", [-1.91, 3.66, -9.23], [0, 0.08, 0.381]);
  shadow("bench", [heat.x, heat.y - 0.048, heat.z], [0.618 + wallOffset, 0.019, 0.179], 141);
  shadow("beam", [0.057, 2.22, 0.189], [0.035, 0.001, 0.216], 148);
  const surfaceMaterials = [
    new T.ShaderMaterial({
      defines: materials,
      vertexShader: vertex,
      fragmentShader: surfaces,
      uniforms,
      side: T.DoubleSide,
    }),
  ];
  const screen = new T.WebGLRenderTarget(1, 1, {
    count: 2,
    depthTexture: new T.DepthTexture(1, 1),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const mask = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const glow = new T.Scene();
  const layer = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      defines: materials,
      vertexShader: quadVertex,
      fragmentShader: emitters,
      uniforms: { image: { value: screen.textures[0] } },
      depthWrite: false,
      depthTest: false,
    }),
  );
  layer.frustumCulled = false;
  glow.add(layer);
  const lighting = new T.Scene();
  const shading = {
    ...uniforms,
    emit: { value: mask.texture },
    blurLevel: { value: 0 },
    image: { value: screen.textures[0] },
    surface: { value: screen.textures[1] },
    depthMap: { value: screen.depthTexture },
    inverseClip: { value: new T.Matrix4() },
    lens: { value: new T.Vector2() },
    moving: { value: false },
    furnished: { value: false },
  };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      defines: materials,
      vertexShader: quadVertex,
      fragmentShader: fragment,
      uniforms: shading,
      // Average color and irradiance in the existing targets. Each alpha
      // encodes an address or material tag, never an average of two IDs.
      blending: T.NoBlending,
      blendSrc: T.ConstantAlphaFactor,
      blendDst: T.OneMinusConstantAlphaFactor,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.ZeroFactor,
      depthWrite: false,
      depthTest: false,
    }),
  );
  quad.frustumCulled = false;
  lighting.add(quad);

  // Compile for the off-screen target's colour space. Avoid asking the
  // driver for a link result until after the mesh and textures are ready.
  renderer.setRenderTarget(screen);
  renderer.compile(lighting, camera);
  renderer.compile(glow, camera);
  mesh.material = [depth, ...surfaceMaterials];
  renderer.compile(room, camera);
  renderer.setRenderTarget(null);
  renderer.getContext().flush();
  const geometry = model();
  const draft = software ? model(true) : null;
  uniforms.atlas.value = atlas();
  shading.furnished.value = uniforms.atlas.value.image.height >= 2048;
  uniforms.tree.value = trees();
  const visible = visibleRuns(geometry);
  const preview = draft && visibleRuns(draft);
  let relight = false;
  function castShadows() {
    relight = false;
    mesh.geometry = geometry;
    mesh.material = depth;
    if (prop) {
      prop.material = depth;
      prop.visible = true;
    }
    room.overrideMaterial = depth;
    for (const { render } of shadows) render();
    room.overrideMaterial = null;
    if (prop) prop.material = surfaceMaterials[0];
    mesh.material = surfaceMaterials;
  }
  castShadows();
  return {
    depth: screen.depthTexture,
    mount(parts, { chassis, livery }) {
      for (const roomMesh of [geometry, draft]) {
        if (!roomMesh) continue;
        roomMesh.setDrawRange(0, roomMesh.userData.parts.gs.start);
      }
      relight = true;
      for (const part of [chassis, ...parts]) {
        part.material = new T.ShaderMaterial({
          defines: { ...materials, LOOSE: 1 },
          vertexShader: vertex,
          fragmentShader: surfaces,
          uniforms: { ...uniforms, livery: { value: livery }, coverage: { value: 1 } },
          side: T.DoubleSide,
        });
        room.add(part);
      }
      // Rebuild the shadows once the pieces are at rest, including after
      // an interrupted animation. Do the work on the next accepted frame.
      return () => {
        relight = true;
      };
    },
    park(lost = false) {
      screen.dispose();
      mask.dispose();
      for (const { bake } of shadows) bake.dispose();
      relight = true;
      if (lost) {
        releaseScene(room, lighting, glow);
        depth.dispose();
      } else parkScene(room);
      if (mesh.geometry !== geometry) geometry.dispose();
      if (mesh.geometry !== draft) draft?.dispose();
    },
    release() {
      this.park(true);
    },
    restore: castShadows,
    bake(camera, cache, moving, pass, inspecting) {
      if (relight) castShadows();
      if (prop) prop.visible = !inspecting;
      mesh.geometry = moving && draft ? draft : geometry;
      camera.updateMatrixWorld();
      if (moving && preview) preview(camera);
      else visible(camera);
      screen.setSize(cache.width, cache.height);
      renderer.setRenderTarget(screen);
      renderer.render(room, camera);
      shading.inverseClip.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      const mat = camera.projectionMatrix.elements;
      shading.lens.value.set(mat[0] * 0.5, mat[5] * 0.5);
      shading.moving.value = moving;
      mask.setSize(Math.ceil(cache.width / 2), Math.ceil(cache.height / 2));
      shading.blurLevel.value = Math.max(1.32, Math.log2(Math.min(mask.width, mask.height) * 0.038));
      renderer.setRenderTarget(mask);
      renderer.render(glow, camera);
      renderer.setRenderTarget(cache);
      quad.material.blending = pass ? T.CustomBlending : T.NoBlending;
      quad.material.blendAlpha = 1 / (pass + 1);
      renderer.autoClear = pass === 0;
      renderer.render(lighting, camera);
      renderer.autoClear = true;
      renderer.setRenderTarget(null);
    },
  };
}

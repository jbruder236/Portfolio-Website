import * as T from "../../web/vendor/three.module.min.js";

// Static shadows are baked once for the whole circuit. For the four moving
// vehicles, project the silhouette on the road itself. Road fragments know
// their exact height on the bank, apron or kerb. A surface already in the
// shade of the bridge or a tree keeps its skylight.
const projection = `
varying vec3 pavementPoint;
uniform vec4 footprint[4], coach[4], glass[4], beam[4];
uniform mat4 localRoad[4];

// Sweep a rectangle from the shadow of its lower face to its upper face.
// The support lines have just three normals, regardless of sun direction.
float bodyShadow(vec2 p, vec2 rise, vec2 radius, float r){
  vec2 axis=vec2(-rise.y,rise.x)/max(length(rise),.0001);
  radius-=r;
  vec2 gap=abs(p)-radius-abs(rise);
  float across=abs(dot(p,axis))-dot(abs(axis),radius);
  float d=max(max(gap.x,gap.y),across)-r;
  return 1.-smoothstep(-.048,.066,d);
}
// The four sloping corners connect the wider window sill to the roof.
// Test the support line along each corner to get one continuous silhouette.
float cabinShadow(vec2 p,vec2 slope,vec4 size,vec4 ends){
  vec2 low=vec2(0.,(ends.w+ends.z)*.5)-slope*size.z;
  vec2 high=vec2(0.,(ends.x+ends.y)*.5)-slope*size.w;
  vec2 a=vec2(size.x-.117,(ends.w-ends.z)*.5-.063);
  vec2 b=vec2(size.x-.236,(ends.y-ends.x)*.5-.063);
  vec2 edges=max(min(p-low-a,p-high-b),min(low-p-a,high-p-b));
  float d=max(edges.x,edges.y);
  for(int k=0;k<4;k++){
    vec2 corner=vec2(k<2?-1.:1.,k==0||k==2?-1.:1.);
    vec2 side=high-low+(b-a)*corner;
    vec2 n=vec2(-side.y,side.x)/max(.0001,length(side));
    vec2 e=vec2(dot(p-low,n),dot(p-high,n));
    vec2 support=vec2(dot(abs(n),a),dot(abs(n),b));
    vec2 upper=e-support,lower=-e-support;
    d=max(d,max(min(upper.x,upper.y),min(lower.x,lower.y)));
  }
  return 1.-smoothstep(-.037,.173,d);
}
float tubeShadow(vec2 p,vec2 a,vec2 b,float r){
  vec2 line=b-a;
  float t=clamp(dot(p-a,line)/max(dot(line,line),.00001),0.,1.);
  return 1.-smoothstep(r-.046,r+.05,length(p-a-t*line));
}
float vehicleShadow(){
  float shade=0.;
  for(int j=0;j<4;j++){
    vec4 source=footprint[j];
    vec3 delta=pavementPoint-source.xyz;
    if(source.w<.001 || dot(delta,delta)>175.)continue;
    vec3 ray=(localRoad[j]*vec4(pavementPoint,1.)).xyz;
    vec2 slope=beam[j].xy;
    vec2 p=ray.xz-ray.y*slope;
    vec4 size=coach[j];
    float mask=0.;
    if(size.x>0.){
      float low=(.127+size.z)*.5;
      float halfHeight=(size.z-.127)*.5;
      mask=bodyShadow(p+slope*low,slope*halfHeight,vec2(size.x,size.y),.128);
      mask=max(mask,cabinShadow(p,slope,size,glass[j]));
    }else{
      // The wheels, rider and helmet follow the actual lean of the frame.
      vec2 up=beam[j].zw;
      vec2 back=vec2(0.,size.z),front=vec2(0.,size.w);
      mask=tubeShadow(p,back+.292*up,front+.313*up,.164);
      mask=max(mask,tubeShadow(p,back+.712*up,front*.711+up*.941,.217));
      vec2 waist=up*.917+vec2(0.,-.174);
      vec2 helmet=glass[j].xy;
      vec2 neck=mix(waist,helmet,.7);
      mask=max(mask,tubeShadow(p,waist,neck,.234));
      mask=max(mask,tubeShadow(p,neck,helmet,.147));
      mask=max(mask,tubeShadow(p,neck,front*.674+1.087*up,.086));
      mask=max(mask,tubeShadow(p,back,back*.628+up*.744,.136));
      mask=max(mask,tubeShadow(p,front,front*.65+up*.951,.108));
      // Resolve the side profile by tracing the point back to the plane
      // of the wheels. Near edge-on, the tubes above provide the thickness.
      float sideAmount=smoothstep(.061,.41,abs(up.x));
      if(sideAmount>0.){
        float altitude=p.x/up.x;
        vec2 side=vec2(p.y-altitude*up.y,altitude);
        float wheel=length(vec2(min(abs(side.x-size.z),abs(side.x-size.w)),side.y-.337));
        float tyre=(1.-smoothstep(.292,.371,wheel))*(.321+.679*smoothstep(.181,.252,wheel));
        float engine=tubeShadow(side,vec2(-.123,.414),vec2(.115,.831),.24);
        float tank=tubeShadow(side,vec2(-.592,.782),vec2(.282,.923),.14);
        vec2 shoulder=mix(vec2(-.174,.917),glass[j].zw,.714);
        float seat=tubeShadow(side,vec2(-.172,.81),shoulder,.187);
        float head=tubeShadow(side,shoulder,glass[j].zw,.147);
        float body=max(max(engine,tank),max(tyre,max(seat,head)));
        mask=max(mask,sideAmount*body);
      }
    }
    shade=max(shade,mask*source.w);
  }
  return 1.-.937*shade;
}
`;
export function sunlight(sun) {
  const pack = (Item = T.Vector4) => Array.from({ length: 4 }, () => new Item());
  const footprint = pack(),
    coach = pack(),
    glass = pack(),
    beam = pack(),
    localRoad = pack(T.Matrix4);
  const dir = new T.Vector3(),
    head = new T.Vector3();
  function pose(vehicles) {
    for (let i = 0; i < 4; i++) {
      const model = vehicles[i];
      footprint[i].w = 0;
      if (!model || (i && !model.holder.visible)) continue;
      const { holder, root, dimensions: d, wheels } = model;
      const opacity =
        1 - T.MathUtils.smoothstep(vehicles[0].holder.position.distanceTo(holder.position), 58, 104);
      if (!opacity) continue;
      footprint[i].set(holder.position.x, holder.position.y, holder.position.z, opacity);
      holder.updateMatrix();
      localRoad[i].copy(holder.matrix).invert();
      dir.copy(sun).transformDirection(localRoad[i]);
      const x = dir.x / Math.max(0.16, dir.y),
        z = dir.z / Math.max(0.16, dir.y);
      const tilt = root.rotation.z;
      beam[i].set(x, z, -Math.sin(tilt) - x * Math.cos(tilt), -z * Math.cos(tilt));
      if (d) {
        coach[i].set(d.w, d.l, d.belt, d.top);
        glass[i].set(d.roofBack, d.roofFront, d.tail, d.windscreen);
      } else {
        const a = wheels[0].hub.position.z,
          b = wheels[1].hub.position.z;
        coach[i].set(0, 0, Math.min(a, b), Math.max(a, b));
        // Use the otherwise idle roof uniform for the tucked head, first
        // projected onto the road and then in the plane of the wheels.
        head.copy(model.helmet.position).applyQuaternion(model.body.quaternion);
        const height = head.y;
        head.applyQuaternion(root.quaternion).add(root.position);
        glass[i].set(head.x - x * head.y, head.z - z * head.y, head.z, height);
      }
    }
  }
  function receiver(m) {
    const compile = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "-vehicle-shadow";
    m.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      for (const [name, value] of Object.entries({ footprint, coach, glass, beam, localRoad }))
        shader.uniforms[name] = { value };
      shader.vertexShader =
        "varying vec3 pavementPoint;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            pavementPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          #else
            pavementPoint=position;
          #endif`,
        );
      shader.fragmentShader =
        projection +
        shader.fragmentShader.replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          float exposure=vehicleShadow();
          reflectedLight.directDiffuse*=exposure;
          reflectedLight.directSpecular*=exposure;`,
        );
    };
    return m;
  }
  return { pose, receiver };
}

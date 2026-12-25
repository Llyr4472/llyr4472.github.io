export const COMMON=/* glsl */`
precision highp float;
uniform float uTime,uDay; uniform vec3 uLight; uniform sampler2D uNoise,uWind; uniform vec3 uGust; uniform vec4 uClear; uniform vec2 uWC,uSS; uniform sampler2D uFog;
#ifdef PAINT
uniform sampler2DShadow uSh;
#endif
 uniform mat4 uSM;
const vec3 INK=vec3(.115,.125,.21);
vec4 windAt(vec2 xz){vec2 u=(xz-uWC)/640.+.5; float m=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.); vec4 w=texture2D(uWind,clamp(u,0.,1.))*m; w.b=max(w.b,uClear.w*smoothstep(uClear.z*1.7,uClear.z*.7,length(xz-uClear.xy))); return w;}   // mist also parts around the place you are coming to
vec3 hazeCol(vec3 dir){
  vec3 n=mix(vec3(.36,.49,.64),vec3(.955,.87,.71),uDay);
  float s=pow(max(dot(normalize(vec3(dir.x,0.,dir.z)),normalize(vec3(.8,0.,-.6))),0.),1.7);
  return mix(n,mix(vec3(.96,.63,.42),vec3(1.,.83,.55),uDay),s*.9);
}
vec3 atmos(vec3 c,vec3 wp){
  vec3 v=wp-cameraPosition; float d=length(v);
  float f=1.-exp(-pow(max(d-110.,0.)/820.,1.25));
  f*=mix(1.,.42,smoothstep(20.,210.,wp.y));
  return mix(c,hazeCol(v/d),clamp(f,0.,.93));
}
float fogN(vec2 p){return textureLod(uNoise,p/420.+vec2(uTime*.0016,uTime*.0006),2.5).r*.7+textureLod(uNoise,p/150.+vec2(-uTime*.0022,uTime*.0014),2.5).r*.3;}
float lifted(vec2 p){return smoothstep(.10,.34,uDay)*(1.-smoothstep(330.,800.,length(p-cameraPosition.xz)));}   // the sun burns the mist off the city, then keeps it along the valley's far edge
float fogH(vec2 p){vec4 w=windAt(p);float k=lifted(p);return 2.+fogN(p-w.xy*.10)*22.*(1.-.5*k)-k*(8.6+3.4*smoothstep(.42,.75,uDay))-smoothstep(.1,.8,w.b)*12.*(1.-.6*k);}
vec3 fogCol(float t){return mix(mix(vec3(.36,.45,.63),vec3(.64,.76,.80),uDay),mix(vec3(.88,.77,.75),vec3(1.,.965,.885),uDay),smoothstep(0.,1.,t));}
float streak(vec2 q,float k){vec2 wr=texture2D(uNoise,q*.0031*k+uTime*.0012).rg-.5;return texture2D(uNoise,vec2(q.x*.0038,q.y*.0105)*k+wr*.16+vec2(uTime*.0028,0.)).r;}
// the same, read from the small map of the valley (see mist.js): height of the mist, how far it has parted, the wind. Beyond the valley it is worked out here
vec4 fogMap(vec2 p){return textureLod(uFog,p/1600.+.5,0.);}
float fogTop(vec2 p){vec2 a=abs(p);if(max(a.x,a.y)<796.)return fogMap(p).r;return fogH(p);}
#ifdef PAINT
float mistK=0.;
float streakAt(vec2 q,float l){vec2 wr=textureLod(uNoise,q*.0031+uTime*.0012,max(l-1.2,0.)).rg-.5;return textureLod(uNoise,vec2(q.x*.0038,q.y*.0105)+wr*.16+vec2(uTime*.0028,0.),l).r;}
vec3 mist(vec3 c,vec3 wp){vec2 dx=dFdx(wp.xz),dy=dFdy(wp.xz);if(wp.y>27.)return c;vec4 f=fogMap(wp.xz);mistK=smoothstep(4.6,.2,wp.y-f.r)*(1.-smoothstep(.12,.7,f.g));if(mistK<.004){mistK=0.;return c;}
 return mix(c,fogCol(.52+(streakAt(wp.xz-f.ba*.14,max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-9)+1.2))-.5)*.95),mistK);}
// 1 in the sun, 0 in a shadow; the map is drawn once, since the painted sun never moves
// the card itself compares four points of the map and blends them, in one look
float sunAt(vec3 p,vec3 n){vec3 q=(uSM*vec4(p+n*.30,1.)).xyz*.5+.5;if(min(q.x,q.y)<.002||max(q.x,q.y)>.998||q.z>1.)return 1.;return smoothstep(.15,.85,textureLod(uSh,vec3(q.xy,q.z-.00022),0.));}
vec3 pigment(vec3 base,vec3 n,float grain,float sun){
  float l=dot(n,uLight)*.5+.5+(grain-.5)*.10;
  float b=(smoothstep(.40,.50,l)*.5+smoothstep(.66,.74,l)*.5)*(.10+.90*sun);
  vec3 sh=mix(vec3(.37,.45,.71),vec3(.57,.62,.79),uDay);
  vec3 li=mix(vec3(.86,.76,.76),vec3(1.10,1.02,.88),uDay);
  return base*mix(sh,li,b);
}
#endif
`;
export const COMMON=/* glsl */`
precision highp float;
uniform float uTime,uDay; uniform vec3 uLight; uniform sampler2D uNoise,uWind; uniform vec3 uGust; uniform vec4 uClear; uniform vec2 uWC,uSS; uniform sampler2D uSh; uniform mat4 uSM;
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
float mistK=0.;
vec3 mist(vec3 c,vec3 wp){if(wp.y>27.)return c;vec4 w=windAt(wp.xz);mistK=smoothstep(4.6,.2,wp.y-fogH(wp.xz))*(1.-smoothstep(.12,.7,w.b));return mix(c,fogCol(.52+(streak(wp.xz-w.xy*.14,1.)-.5)*.95),mistK);}
// 1 in the sun, 0 in a shadow; the map is drawn once, since the painted sun never moves
float sunAt(vec3 p,vec3 n){vec3 q=(uSM*vec4(p+n*.30,1.)).xyz*.5+.5;if(min(q.x,q.y)<.002||max(q.x,q.y)>.998||q.z>1.)return 1.;q.z-=.00022;vec2 t=q.xy*uSS-.5,f=fract(t),b=(floor(t)+.5)/uSS,e=1./uSS;
  vec4 s=step(vec4(q.z),vec4(textureLod(uSh,b,0.).r,textureLod(uSh,b+vec2(e.x,0.),0.).r,textureLod(uSh,b+vec2(0.,e.y),0.).r,textureLod(uSh,b+e,0.).r));return smoothstep(.15,.85,mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y));}
vec3 pigment(vec3 base,vec3 n,float grain,float sun){
  float l=dot(n,uLight)*.5+.5+(grain-.5)*.10;
  float b=(smoothstep(.40,.50,l)*.5+smoothstep(.66,.74,l)*.5)*(.10+.90*sun);
  vec3 sh=mix(vec3(.37,.45,.71),vec3(.57,.62,.79),uDay);
  vec3 li=mix(vec3(.86,.76,.76),vec3(1.10,1.02,.88),uDay);
  return base*mix(sh,li,b);
}
`;
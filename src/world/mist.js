// The height of the mist and the wind over the whole valley, worked out once a frame on a small square, so that everything standing in it reads one point instead of seven.
import * as THREE from 'three';
export function mistMap(coarse,COMMON,uniforms,camera){
  const N=coarse?256:384,t=new THREE.WebGLRenderTarget(N,N,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  // three.js sets cameraPosition only from the camera in use, and here that is a flat one: the eye is handed over by name
  const m=new THREE.ShaderMaterial({uniforms:{...uniforms,uEye:{value:camera.position}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform vec3 uEye;\n#define cameraPosition uEye\n'+COMMON+'varying vec2 v;void main(){vec2 p=v*800.;vec4 w=windAt(p);gl_FragColor=vec4(fogH(p),w.b,w.xy);}'});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const q=new THREE.Mesh(g,m),s=new THREE.Scene(),eye=new THREE.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;s.add(q);
  return {scene:s,eye,texture:t.texture,draw(R){R.setRenderTarget(t);R.render(s,eye)}}}

import {Mesh,ShaderMaterial,PlaneGeometry} from 'three';
import {env} from '../shaders.js';

const apron=new PlaneGeometry(1,1);
function beam(house,applause){
  // A single soft pool under the awning. Three close rows of sockets
  // blend at pavement height, while the outer row chases the sign.
  return new ShaderMaterial({
    uniforms:{uNight:env.uNight,uTime:env.uTime,house:{value:house?1:0},applause},
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`
      varying vec2 at;
      varying float range;
      void main(){
        at=uv;
        vec4 view=modelViewMatrix*vec4(position,1.);
        range=-view.z;gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float uNight,uTime,house,applause;
      varying vec2 at;
      varying float range;
      void main(){
        vec2 p=vec2(2.*abs(at.x-.5),1.-at.y);
        float w=1.-smoothstep(.45,1.,p.x);
        float throwLight=w*(1.-smoothstep(.03,.99,p.y));
        float ring=house*smoothstep(.002,.17,applause);
        float footlights=1.+.073*sin(25.*p.x-3.54*uTime)*p.x;
        float intensity=mix(.107,.382,uNight)*footlights;
        intensity+=ring*.169*(1.5-smoothstep(.9,1.93,applause));
        float fade=1.-smoothstep(43.,88.,range);
        gl_FragColor=vec4(mix(vec3(.167,.108,.085),vec3(1.,.657,.267),uNight),
          intensity*throwLight*fade);
      }`
  });
}

export function underLights(applause){
  const mats=[];
  return function place(mesh,{style,w,deep}){
    const key=Number(style===0);
    const spill=new Mesh(apron,mats[key]??=beam(key,applause));
    spill.rotation.x=-Math.PI/2;
    spill.name='Marquee • footlights';
    spill.scale.set(2*w+4.11,deep+2.79,1);
    spill.position.set(0,.026,.03+spill.scale.y/2);
    spill.renderOrder=-2;
    mesh.add(spill);
  };
}

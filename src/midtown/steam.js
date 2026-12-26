import * as T from 'three';
import {env} from '../shaders.js';

// Puffs rise from the centre of the slotted covers, not from the camera.
// Two independently sheared plumes. Fade their base below the snow line.
export function vapour(parent,centre,sources=null){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{time:env.uTime,night:env.uNight},
    vertexShader:`
      attribute vec3 vent;
      attribute float offset;
      varying vec2 tc;
      varying float phase,fade;
      uniform float time;
      void main(){
        vec4 source=modelMatrix*vec4(vent,1.);
        float rise=uv.y;
        float depth=length(cameraPosition-source.xyz);
        float t=offset+time*.544;
        float drift=rise*(.39+.21*sin(t*2.1+rise*2.8));
        vec3 world=source.xyz+vec3(.866,.0,.484)*drift;
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        world+=right*(uv.x-.5)*(1.01+1.59*rise);
        world.y+=rise*(2.48+.42*cos(offset));
        tc=uv;phase=t;
        fade=smoothstep(1.1,2.9,depth)*(1.-smoothstep(23.,54.,depth));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec2 tc;varying float phase,fade;
      uniform float night;
      float h(vec2 a){
        vec3 p=fract(a.xyx*.1017);
        p+=dot(p,p.yzx+29.46);return fract((p.x+p.y)*p.z);
      }
      float fog(vec2 p){
        vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+1.),f.x),f.y);
      }
      void main(){
        vec2 q=tc+vec2(.3*cos(.3*phase),-.346*phase);
        float bend=fog(2.98*q);
        vec2 p=q*vec2(3.,4.4)+vec2(bend,.19*sin(phase*2.)+bend);
        float v=fog(p)*.56+fog(p*2.4)*.28+fog(p*5.)*.16;
        float edge=smoothstep(.0,.48,.5-abs(tc.x-.5));
        float height=smoothstep(.0,.079,tc.y)*(1.-smoothstep(.11,1.,tc.y));
        float density=(v*v*.56+.034)*edge*height*fade;
        gl_FragColor=vec4(mix(vec3(.889,.927,.956),vec3(.818,.76,.713),night),density);
      }`
  });
  const a=[],uv=[],seed=[],p=[],ix=[];
  const anchors=sources??[-153,-126,-91,-58,-33,3,38,63].map(x=>[x,.027,-centre(x)+1.7]);
  for(const [i,[x,y,z]] of anchors.entries()){
    let k=uv.length/2;
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
      p.push(x+u-.5,y+v,z);
      a.push(x,y,z);seed.push(i*10.32);uv.push(u,v);
    }
    ix.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  const g=new T.BufferGeometry();
  for(const [attr,item,n] of [['position',p,3],['vent',a,3],['uv',uv,2],['offset',seed,1]])
    g.setAttribute(attr,new T.Float32BufferAttribute(item,n));
  g.setIndex(ix);
  const vapour=new T.Mesh(g,mat);vapour.name='Warm air • iron grates';g.computeBoundingSphere();g.boundingSphere.radius+=3;vapour.renderOrder=8;
  parent.add(vapour);
}

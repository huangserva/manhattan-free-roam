// The remote street and park edges are an aerial detail. They never
// extend the drivable network, place map pins or replace a tidal area.
import * as T from 'three';
import {Earcut} from 'three/src/extras/Earcut.js';
import {COMMON,env} from '../../shaders.js';
import {atlas} from './optics.js';

export function avenues({parks,streets}){
  const pos=[],info=[],ids=[];
  for(const park of parks){
    const flat=[],holes=[],start=pos.length/3;
    for(const ring of park){
      if(flat.length)holes.push(flat.length>>1);
      for(let j=0;j<ring.length;j+=2){
        pos.push(ring[j],0,ring[j+1]);
        flat.push(ring[j],ring[j+1]);
        info.push(0,0,0);
      }
    }
    for(const i of Earcut.triangulate(flat,holes,2))ids.push(i+start);
  }
  for(const edge of streets){
    const level=edge[0]/255;
    const radius=5.6+level*level*6.7;
    let x=edge[1]*.5,z=edge[2]*.5,along=0;
    for(let j=3;j<edge.length;j+=2){
      const dx=edge[j]*.5,dz=edge[j+1]*.5,len=Math.hypot(dx,dz);
      if(!len)continue;
      const nx=dz/len,nz=-dx/len,i=pos.length/3;
      const cap=Math.min(2.75,.12*len);
      for(const s of [-1,1])for(const v of [-1,1]){
        const u=s<0?-cap:len+cap;
        pos.push(x-nz*u+v*nx*radius,.025,z+nx*u+v*nz*radius);
        info.push(along+u,v,level);
      }
      ids.push(i,i+2,i+3,i,i+3,i+1);
      along+=len;x+=dx;z+=dz;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(ids);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('aLane',new T.Float32BufferAttribute(info,3));
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,depthTest:false,uniforms:{...env},
    vertexShader:`
      attribute vec3 aLane;
      varying vec3 point,lane;
      void main(){
        point=position;lane=aLane;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:COMMON+atlas+`
      varying vec3 point,lane;
      void main(){
        float d=distance(cameraPosition,point);
        float classId=lane.z,t=lane.x,side=abs(lane.y);
        float grain=vnoise(point.xz*.033);
        vec2 uv=chartUV(point.xz);
        float shade=1.-.4*smoothstep(5.,36.,heightAt(textureLod(uHarbor,uv,1.87).r));
        vec2 ray=uSunDir.xz/max(.1,uSunDir.y);
        float blocker=heightAt(textureLod(uHarbor,chartUV(point.xz+ray*24.),.68).r);
        shade*=1.-.42*smoothstep(15.,32.,blocker);
        vec3 ground=vec3(.186,.295,.151)*(.69+.52*grain),evening=vec3(.022,.045,.039);
        if(classId>.01){
          float aa=max(.006,fwidth(side)*.63);
          float major=smoothstep(.3,.85,classId);
          float kerb=smoothstep(.621+.15*major-aa,.648+.15*major+aa,side);
          float line=(1.-smoothstep(.009,.023+aa,side))*(1.-smoothstep(.14,.52,aa));
          float stripe=(1.-smoothstep(.01,.019+aa,abs(side-.394)))*step(.52,fract(t*.087));
          vec3 blacktop=mix(vec3(.176,.175,.172),vec3(.254,.262,.275),grain);
          ground=mix(blacktop,vec3(.558,.514,.46),kerb);
          ground+=major*(line*vec3(.447,.324,.126)+stripe*(1.-smoothstep(.08,.26,aa))*.29);
          float pool=.32+.68*max(0.,cos(t*.187+lane.y*1.3));
          vec3 glow=mix(vec3(.591,.566,.484),vec3(1.,.554,.195),classId);
          evening=vec3(.045,.046,.062)+glow*(.052+.52*classId*classId)*(.49+side*pool);
        }
        ground=mix(ground,vec3(.76,.796,.806),uSnow*(classId>.01?.21:.9))*shade;
        gl_FragColor=vec4(applyFog(mix(ground,evening,uNight),d),1.);
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Beyond the ferry • streets and lawns';
  mesh.renderOrder=-47.5;
  mesh.matrixAutoUpdate=false;
  return mesh;
}

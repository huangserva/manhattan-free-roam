import * as T from 'three';
import {GLINT} from './winter-light.js';

// One buffer per run of windows. Coordinates on a pane are independent of
// its neighbour. Rooms have a stable address rather than one switch per floor.
export class Glass {
  constructor(){this.pos=[];this.uv=[];this.ids=[];this.index=[];}
  pane(x,y,z,w,h,seed,on){
    const k=this.pos.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      this.pos.push(x+(u-.5)*w,y+(v-.5)*h,z);
      this.uv.push(u,v);this.ids.push(seed,on);
    }
    this.index.push(k,k+1,k+2,k,k+2,k+3);
  }
  build(root,mat,transparent=false){
    if(!this.pos.length)return;
    const geo=new T.BufferGeometry();
    for(const [s,data,d] of [['position',this.pos,3],['uv',this.uv,2],['room',this.ids,2]])geo.setAttribute(s,new T.Float32BufferAttribute(data,d));
    geo.setIndex(this.index);
    const mesh=new T.Mesh(geo,mat);
    mesh.name=transparent?'Shopfront glazing':'Individual rooms';
    if(transparent)mesh.renderOrder=3;
    mesh.layers.enable(GLINT);root.add(mesh);return mesh;
  }
}
export function glazing(kit,shop=false){
  return new T.ShaderMaterial({uniforms:kit.uniforms,transparent:shop,depthWrite:!shop,
    side:shop?T.DoubleSide:T.FrontSide,defines:shop?{GROUND:1}:{},vertexShader:`
      varying vec2 pane,id;
      varying vec3 vP,ray,N;
      attribute vec2 room;
      void main(){
        pane=uv;id=room;
        vP=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*vec3(0.,0.,1.);
        vec3 r=cameraPosition-vP;
        ray=vec3(dot(r,modelMatrix[0].xyz),r.y,dot(r,N));
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
      }`,fragmentShader:`
      uniform float night,snow;
      varying vec2 pane,id;
      varying vec3 vP,ray,N;
      float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float inside(vec2 a,vec2 b){vec2 p=abs(a)-b;return 1.-smoothstep(-.006,.002,max(p.x,p.y));}
      void main(){
        float r0=id.x,r1=fract(r0*23.84),r2=fract(r0*65.2),r3=fract(r0*117.53);
        vec3 r=normalize(ray);vec2 v=r.xy/max(.095,abs(r.z));
        vec2 q=pane-.5;
        float edge=max(abs(q.x),abs(q.y));
        float fres=pow(1.-abs(r.z),3.);
        // The reflected silhouette belongs to the street, so it lines up
        // across all of the panes as the viewer moves.
        vec3 ref=reflect(normalize(vP-cameraPosition),normalize(N));
        vec3 city=vP+ref*min(131.,19.1/max(abs(r.z),.08));
        vec2 block=vec2(dot(city.xz,vec2(.8746,.4848)),city.y);
        float b=hash(vec2(floor(block.x/11.),41.));
        float row=mod(block.x,11.);
        float skyline=smoothstep(20.+b*35.,21.+b*35.,block.y);
        vec2 a=block/vec2(2.24,3.1),f=fract(a)-.5;
        float cell=hash(floor(a));
        float lit=inside(f,vec2(.29,.30))*step(.58,cell);
        float skyCover=.18+.82*smoothstep(.0,.65,ref.y);
        vec3 backdrop=mix(vec3(.218,.301,.417),vec3(.665,.782,.912),skyline);
        backdrop+=skyCover*vec3(.092,.126,.154)*(.5+.5*b);
        backdrop*=.818+.182*hash(floor(a));
        backdrop+=lit*vec3(.146,.146,.158);
        backdrop=mix(backdrop,vec3(.054,.096,.15)+vec3(1.,.735,.448)*lit*(1.-skyline)*cell,night);
        #ifdef GROUND
          float dirt=hash(floor(vec2(vP.y*590.,(vP.x+vP.z)*280.)));
          float rim=pow(smoothstep(.398,.51,edge),2.)*snow*(.16+.4*dirt);
          vec3 cover=mix(backdrop,vec3(.73,.829,.88),rim);
          float opacity=clamp(.117+.59*fres+rim*.6,.08,.83);
          gl_FragColor=vec4(cover,opacity);
        #else
          // Intersect rays with the ceiling, side walls, rear wall and floor.
          // Room contents move at a different rate from the front curtains.
          vec2 slope=-vec2(.81,.68)*v;
          vec2 travel=(.5*sign(slope)-q)/(slope+vec2(.000012));
          float depth=min(1.,min(abs(travel.x),abs(travel.y)));
          vec2 side=q+slope*depth,p=q-.38*v;
          vec3 lamp=mix(vec3(1.,.603,.284),vec3(.98,.899,.713),r2);
          if(r3<.13)lamp=vec3(.61,.786,.94);
          float back=inside(p,vec2(.5));
          float shade=.86+.14*cos(p.x*5.);
          float desk=inside(p-vec2(.01,-.30),vec2(.34,.064))+.8*inside(p-vec2(-.19,-.19),vec2(.102,.08));
          float lightSpot=inside(side-vec2(r1*.48-.24,.254),vec2(.116,.064));
          float trim=inside(side-vec2(.0,-.361),vec2(.5,.02));
          float roof=smoothstep(.493,.501,side.y);
          float bright=.288+.423*back+.268*smoothstep(-.36,.43,side.y)+.26*exp(-11.*dot(p,p));
          bright+=.212*roof+.37*lightSpot-.121*trim;
          bright*=mix(.72,1.14,depth);
          bright*=1.-.22*step(.495,abs(side.x));
          bright*=shade*(1.-.74*desk);
          float blind=step(.49-.74*pow(r1,4.),q.y)*step(.4,r3);
          bright=mix(bright,.34+.06*cos(q.y*84.),blind);
          float curtain=smoothstep(.21+r2*.23,.32+r2*.18,abs(q.x-.08*v.x))*step(.23,r1);
          bright*=1.-curtain*(.59+.10*sin(q.x*59.));
          bright*=.57+.43*(1.-smoothstep(.37,.51,edge));
          vec3 room=mix(vec3(.091,.144,.189),vec3(.025,.039,.061),night);
          room+=lamp*id.y*bright*mix(.31,1.32,night);
          vec3 rgb=mix(room,backdrop,mix(.547,.234,night)+.37*fres);
          float fog=hash(floor(190.*q))*.3;
          rgb=mix(rgb,vec3(.64,.72,.76),smoothstep(.435,.52,edge)*fog*.22*snow);
          rgb+=vec3(.124,.15,.194)*(1.-night)*smoothstep(-.32,.31,q.y);
          gl_FragColor=vec4(mix(rgb,mix(vec3(.64,.77,.85),vec3(.112,.15,.236),night),smoothstep(39.,231.,length(ray))*.41),1.);
        #endif
      }`});
}

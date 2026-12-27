import { DataTexture, RGBAFormat, FloatType, Vector4 } from 'three';

// A metre grid, locked to the city rather than the camera. Each occupied
// texel stores the closest point of a real footprint edge relative to its
// centre, that wall's height, and the top of any nearby tree canopy.
// It is shared by glazing and the fleet. No cubemap renders or readbacks.
const size=144, half=size/2, range=6;
const field=new Float32Array(size*size*4);
const map=new DataTexture(field,size,size,RGBAFormat,FloatType);
map.name='Street reflections • walls and tree crowns';
map.generateMipmaps=false;
map.needsUpdate=true;
const zone=new Vector4();
export const streetUniforms={uStreetFacing:{value:map},uStreetOrigin:{value:zone}};

function edge(x,z,X,Z,h){
  const ux=X-x,uz=Z-z, len=ux*ux+uz*uz;
  if(len<.004)return;
  const l=Math.max(0,Math.floor(Math.min(x,X)-range)),r=Math.min(size,Math.ceil(Math.max(x,X)+range));
  const b=Math.max(0,Math.floor(Math.min(z,Z)-range)),t=Math.min(size,Math.ceil(Math.max(z,Z)+range));
  if(l>=r||b>=t)return;
  for(let j=b;j<t;j++){
    const f=z-j-.5;
    for(let i=l,k=(j*size+l)*4;i<r;i++,k+=4){
      const a=x-i-.5, u=Math.max(0,Math.min(1,-(a*ux+f*uz)/len));
      const dx=a+ux*u, dz=f+uz*u, d=dx*dx+dz*dz;
      if(d>range*range)continue;
      if(field[k+2]>0){
        const other=field[k]*field[k]+field[k+1]*field[k+1];
        if(d>other+.0001||(d>=other-.0001&&field[k+2]>=h))continue;
      }
      field[k]=dx;field[k+1]=dz;field[k+2]=h;
    }
  }
}

function crown(x,z,h){
  if(!(h>1.45))return;
  const w=Math.min(8.25,h*.35),w2=w*w;
  const l=Math.max(0,Math.floor(x-w)),r=Math.min(size,Math.ceil(x+w));
  const b=Math.max(0,Math.floor(z-w)),t=Math.min(size,Math.ceil(z+w));
  for(let j=b;j<t;j++)for(let i=l;i<r;i++){
    const k=(j*size+i)*4+3;
    const d=((i+.5-x)**2+(j+.5-z)**2)/w2;
    if(d<1)field[k]=Math.max(field[k],h*(.627+.373*Math.sqrt(1-d)));
  }
}

export function streetProbe({colliders,trees}={}){
  const seen=new Set();
  let ox=Infinity,oz=Infinity;
  return function focus(cam){
    if(!colliders || cam.y>40){zone.w=0;return;}
    if(Math.abs(cam.x-ox)<=14&&Math.abs(cam.z-oz)<=14){zone.w=1;return;}
    ox=Math.round(cam.x/16)*16;oz=Math.round(cam.z/16)*16;
    const x0=ox-half, z0=oz-half;
    zone.set(x0,z0,size,1);
    field.fill(0);seen.clear();
    // The same spatial index as collision. Sampling more densely than its
    // 40 m cells visits the whole tile, including edges of large buildings.
    for(let x=x0-8;x<=x0+size+8;x+=32)for(let z=z0-8;z<=z0+size+8;z+=32){
      const bucket=colliders._cell(x,z);
      if(!bucket)continue;
      for(const id of bucket){
        if(seen.has(id))continue;
        seen.add(id);
        const b=colliders.items[id],p=b.p;
        if(b.y1<1.55||b.y0>4||b.x1<x0-6||b.z1<z0-6||b.x0>x0+size+6||b.z0>z0+size+6)continue;
        for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
          edge(p[j]-x0,p[j+1]-z0,p[i]-x0,p[i+1]-z0,b.y1);
        }
      }
    }
    if(trees?.cells&&trees.sprays){
      for(const i of trees.nearby(ox,oz,half+9)){
        crown(trees.data[3*i]-x0,trees.data[3*i+1]-z0,trees.heights[i]);
      }
    }
    map.needsUpdate=true;
  };
}

// Ray/footprint intersection, projected back to the closest actual wall
// plane. Windows, materials and leaves are procedural at reflection scale.
// skyColour is the caller's sky in the reflected direction.
export const streetFragment=/* glsl */`
  uniform highp sampler2D uStreetFacing;
  uniform vec4 uStreetOrigin;
  vec3 streetReflection(vec3 worldPosition,vec3 unitReflectionRay,vec3 skyColour,
                        float night,float snow,float autumn){
    vec2 from=worldPosition.xz-uStreetOrigin.xy;
    float normXZ=max(.06,length(unitReflectionRay.xz));
    vec2 dir=unitReflectionRay.xz/normXZ;
    float pitch=unitReflectionRay.y/normXZ;
    vec3 ground=mix(vec3(.227,.211,.205),vec3(.083,.072,.066),night);
    ground+=snow*vec3(.275,.295,.352)*(.85-.38*night);
    vec3 envColour=mix(ground,skyColour,smoothstep(-.16,.15,unitReflectionRay.y));
    if(uStreetOrigin.w<.5 || pitch< -1.32 || pitch>7.2)return envColour;
    float run=1.14;
    float crown=0.,sunlit=.5;
    for(int j=0;j<8;j++){
      vec2 loc=from+dir*run;
      vec2 pixel=floor(loc);
      float height=worldPosition.y+pitch*run;
      if(min(pixel.x,pixel.y)<0.||max(pixel.x,pixel.y)>=uStreetOrigin.z||height<.025||run>36.)break;
      vec4 data=texelFetch(uStreetFacing,ivec2(pixel),0);
      if(data.w>0.){
        float leaves=smoothstep(.26*data.w,.63*data.w,height)*(1.-smoothstep(.83*data.w,data.w+.1,height));
        if(leaves>crown){
          crown=leaves;
          vec2 pt=loc+uStreetOrigin.xy;
          sunlit=.49+.25*sin(pt.x*3.7+height*2.6)+.26*cos((pt.y-height)*4.9);
        }
      }
      if(data.z<.5){run+=4.5;continue;}
      float distanceToWall=length(data.xy);
      vec2 toward=data.xy/max(.001,distanceToWall);
      float incidence=dot(toward,dir);
      vec2 delta=pixel+.5+data.xy-loc;
      float gap=dot(delta,toward);
      float u=gap/(abs(incidence)>.075?incidence:1.);
      if(abs(incidence)>.075 && u> -1.37 && u<2.25 && run+u>1.03){
        float t=run+u, y=worldPosition.y+pitch*t;
        if(y>0.&&y<data.z+.27){
          vec2 crossing=worldPosition.xz+dir*t;
          // Along-wall coordinates, invariant under a change of edge winding.
          vec2 tangent=vec2(-toward.y,toward.x);
          float along=dot(crossing,tangent);
          float row=floor(y*.311);
          vec2 panes=abs(fract(vec2(along*.438,(y-.27)*.311))-.5);
          float window=1.-smoothstep(.181,.282,max(panes.x,panes.y*.752));
          float sill=1.-smoothstep(.297,.350,panes.y);
          // A step may stop just short of or just beyond the wall.
          // Use the same lit side across that half-texel boundary.
          float beam=.5+.5*dot(toward*sign(incidence),vec2(.564,.82));
          float random=fract((row*7.14+floor(abs(along)*.438)*.743)*.337);
          vec3 brick=mix(vec3(.27,.152,.104),vec3(.433,.409,.368),smoothstep(8.,29.,data.z));
          vec3 tone=brick*(.61+.61*beam+.15*sill)+.043;
          vec3 glass=mix(vec3(.056,.073,.115),vec3(.219,.259,.308),random);
          vec3 room=mix(vec3(.079,.072,.082),vec3(.989,.734,.412),smoothstep(.45,.71,random));
          // Paired sashes with a horizontal meeting rail and recessed reveals.
          float frame=smoothstep(.009,.035,panes.y)*smoothstep(.003,.016,panes.x);
          float bevel=smoothstep(.174,.198,max(panes.x,panes.y*.752));
          float fillet=smoothstep(.314,.331,panes.y)*(1.-smoothstep(.336,.371,panes.y));
          tone+=.06*fillet;
          vec3 masonry=mix(tone,.283*tone,night);
          vec3 glazing=mix(glass,room,night)*(.862+.31*panes.y);
          vec3 facade=mix(masonry,mix(masonry*.714,glazing,frame*(1.-.221*bevel)),window);
          float roof=smoothstep(data.z-.31,data.z+.24,y);
          envColour=mix(facade,envColour,max(roof,.42*smoothstep(19.,36.,t)));
          break;
        }
        if(y>data.z)break;
      }
      run+=clamp(distanceToWall*.92,.74,4.75);
    }
    if(crown>0.){
      vec3 leaves=mix(vec3(.108,.163,.092),vec3(.321,.171,.047),autumn);
      leaves=mix(leaves,vec3(.297,.308,.32),snow);
      leaves*=.51+.93*sunlit;
      envColour=mix(envColour,leaves*(1.-.716*night),crown*(.62+.3*sunlit));
    }
    return envColour;
  }
`;

import * as T from 'three';
import { Batch, frame } from '../midtown/batch.js';
import { env } from '../shaders.js';

// The face and hand share a 240° arc, clockwise from the lower left.
// Read the wheel speed in km/h, including when backing up.
export const dialAngle = speed => (1 - Math.min(70,Math.abs(speed)*3.6)/35) * 120*Math.PI/180;
const tau = Math.PI*2;
const radius=.0465, tilt=.68, height=.75, depth=.119;
const sin=Math.sin(tilt), cos=Math.cos(tilt);

// Print the dial once, with ten odometer glyphs on a separate strip. No
// font download or canvas updates while riding. Node geometry probes have
// no canvas and inspect the pivots and case directly.
function printFace() {
  if (typeof document==='undefined') return null;
  const paper=document.createElement('canvas');
  paper.width=512;paper.height=640;
  const ctx=paper.getContext('2d');
  const ink='#102c35',amber='#be532b',faded='#92754c';
  ctx.save();
  ctx.translate(256,256);
  const paperTone=ctx.createRadialGradient(-29,-34,19,0,0,260);
  paperTone.addColorStop(0,'#fff6d8');paperTone.addColorStop(.83,'#fceac1');
  paperTone.addColorStop(.94,'#d8ba88');paperTone.addColorStop(1,'#705335');
  ctx.fillStyle=paperTone;ctx.fillRect(-256,-256,512,512);
  const arc=(r,a,b,color,w)=>{
    ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  };
  arc(238,0,tau,ink,4);arc(230,0,tau,faded,2);
  const angle=km=>-dialAngle(km/3.6)-Math.PI/2;
  arc(170,angle(0),angle(70),faded,2);
  arc(219,angle(52),angle(70),amber,13);
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(let km=0;km<=70;km++){
    const a=angle(km),x=Math.cos(a),y=Math.sin(a);
    const major=km%10===0,half=km%5===0;
    const start=major?177:half?190:205;
    ctx.lineWidth=major?10:half?7:3;
    ctx.strokeStyle=km<52?ink:amber;
    ctx.beginPath();ctx.moveTo(start*x,start*y);
    ctx.lineTo(225*x,225*y);ctx.stroke();
    if(major) {
      ctx.fillStyle=km>=60?amber:ink;
      const end=km===0||km===70;
      ctx.font=end?'bold 39px Georgia,serif':'bold 47px Georgia,serif';
      ctx.fillText(String(km),end?147*x:136*x,end?37:136*y+1);
    }
  }
  // Winged diamond, engraved units and a recessed mechanical counter.
  ctx.fillStyle='#17685e';
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    ctx.beginPath();ctx.moveTo(sign*14,-61+i*7);
    ctx.lineTo(sign*(53-i*10),-64+i*7);ctx.lineTo(sign*14,-56+i*7);ctx.fill();
  }
  ctx.save();ctx.translate(0,-54);ctx.rotate(Math.PI/4);
  ctx.fillRect(-9,-9,18,18);ctx.restore();
  ctx.fillStyle=ink;ctx.font='bold 27px sans-serif';ctx.fillText('km/h',0,51);
  ctx.fillStyle=faded;ctx.fillRect(-99,78,198,59);
  ctx.fillStyle=ink;ctx.fillRect(-94,82,188,51);
  ctx.font='bold 21px Georgia,serif';ctx.fillText('TRIP   KM',0,167);
  for(const x of [-75,75]){
    ctx.fillStyle=faded;ctx.beginPath();ctx.arc(x,166,7,0,tau);ctx.fill();
    ctx.fillStyle=ink;ctx.fillRect(x-5,165,10,2);
  }
  ctx.restore();
  ctx.fillStyle=ink;ctx.fillRect(0,512,512,128);
  ctx.fillStyle='#fff5d9';ctx.font='bold 56px monospace';ctx.textBaseline='middle';ctx.textAlign='center';
  for(let i=0;i<10;i++)ctx.fillText(String(i),(i+.5)*51.2,578);
  const texture=new T.CanvasTexture(paper);
  texture.anisotropy=2;
  return texture;
}

function instrumentFace(trip,angle) {
  return new T.ShaderMaterial({
    uniforms:{paper:{value:printFace()},trip,angle,night:env.uNight},
    vertexShader:`
      varying vec2 coords;
      void main(){
        coords=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coords;
      uniform sampler2D paper;
      uniform float trip,angle,night;
      void main(){
        vec3 color=texture2D(paper,vec2(coords.x,.2+.8*coords.y)).rgb;
        vec2 px=vec2(coords.x,1.-coords.y)*512.-256.;
        if(abs(px.x)<91.&&abs(px.y-107.)<25.){
          float cell=(px.x+91.)/45.5;
          float place=floor(cell);
          float value=mod(floor(trip/pow(10.,3.-place)),10.);
          vec2 uv=vec2((value+fract(cell))*.1,.1-(px.y-107.)*.0022);
          color=texture2D(paper,uv).rgb;
          if(place>1.5)color=mix(vec3(.78,.26,.09),vec3(1.,.93,.75),color.r);
          color*=.67+.33*smoothstep(.0,.1,fract(cell));
          if(abs(px.x)<4.)color=vec3(.035,.08,.11);
          if(length(px-vec2(.0,122.))<4.1)color=vec3(1.,.95,.82);
        }
        vec2 ray=vec2(-sin(angle),-cos(angle));
        vec2 d=px-vec2(4.,6.);
        float shadow=length(d-ray*clamp(dot(d,ray),-50.,202.));
        color*=1.-.39*(1.-smoothstep(5.,21.,shadow));
        color*=mix(vec3(.96,.97,1.),vec3(.94,.81,.61),night);
        gl_FragColor=vec4(color,1.);
      }`
  });
}

function crystal(wet) {
  // A shallow spherical cap above the hand. Sky and a narrow arc of
  // warm light track the reflection as the handlebars turn.
  const R=.218, edge=radius+.0004;
  const dome=new T.SphereGeometry(R,48,6,0,tau,0,Math.asin(edge/R))
    .rotateX(Math.PI/2).translate(0,0,.006-Math.sqrt(R*R-edge*edge));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{night:env.uNight,wet},
    vertexShader:`
      varying vec3 n,eye,local;
      void main(){
        n=mat3(modelMatrix)*normal;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n,eye,local;
      uniform float night,wet;
      void main(){
        vec3 normal=normalize(n),view=normalize(eye),R=reflect(-view,normal);
        float rim=smoothstep(.037,.048,length(local.xy));
        float ledge=exp(-abs(R.y-.68)*64.);
        vec2 p=local.xy/.0465;
        float pane=p.y-.19*p.x+.19*R.x;
        float sweep=smoothstep(.33,.39,pane)*(1.-smoothstep(.46,.75,pane));
        float arc=exp(-abs(length(p)-.9)*52.)*smoothstep(.34,1.,p.y-p.x);
        float flare=exp(-abs(length(p+vec2(.025,.02))-.876)*125.)
                    *smoothstep(.52,.99,p.y-p.x);
        float gloss=pow(1.-max(0.,dot(view,normal)),3.);
        float sky=smoothstep(.48,.96,R.y);
        vec3 tint=mix(vec3(.68,.87,1.),vec3(1.,.79,.46),ledge*.8);
        float alpha=.021+.09*sky+.065*wet+.23*ledge+.17*rim+.5*gloss+.35*sweep+.88*arc+.88*flare;
        gl_FragColor=vec4(tint,min(.91,alpha*mix(.88,.55,night)));
      }`
  });
  const mesh=new T.Mesh(dome,mat);
  mesh.renderOrder=5;
  return mesh;
}

export function speedometer(bars,stem,finish) {
  const place=(x,y,z)=>[x,height+y*cos+z*sin,depth-y*sin+z*cos];
  // Pressed steel back, rolled brass bezel, dark rubber gasket and lugs.
  const cylinder=(a,b,r,color,metal,k=1)=>
    bars.tube(...place(0,0,a),...place(0,0,b),r,color,0,metal,48,k);
  cylinder(-.042,-.024,.035,0x1e363b,.32,1.42);
  cylinder(-.024,-.006,.05,0x175456,.38);
  cylinder(-.007,-.001,.0525,0xd8943f,.48);
  const rim=(r,w,z,color,m)=>bars.solid(new T.TorusGeometry(r,w,8,56),
    ...place(0,0,z),1,1,1,color,0,m,[-tilt,0,0]);
  rim(.0486,.0038,.002,0xb3672b,.61);
  rim(.0501,.00088,.0053,0xffc67c,.68);
  rim(.0477,.00064,.0057,0x794526,.35);
  rim(.0459,.0017,.003,0x192523,.14);
  rim(.0507,.0018,-.012,0xf3bd66,.45);
  for(let i=0;i<4;i++){
    const a=Math.PI*(.25+i*.5);
    const x=.0487*Math.sin(a),y=.0487*Math.cos(a);
    bars.tube(...place(x,y,.004),...place(x,y,.0068),.00173,0xe6b270,0,.56,12);
    bars.tube(...place(x,y,.0068),...place(x,y,.007),.00084,0x452719,0,.21,6);
  }
  for(const s of [-1,1]){
    bars.tube(s*.03,.674,.085,...place(s*.026,-.015,-.036),.007,0x303e47,0,.37);
    bars.tube(...place(s*.043,-.002,-.025),...place(s*.054,-.002,-.025),.005,0xd99239,0,.41,8);
  }
  const base=frame(stem,0,height,depth);
  base.name='Mechanical speedometer';base.rotation.x=-tilt;
  const trip={value:0}, angle={value:dialAngle(0)};
  const face=new T.Mesh(new T.CircleGeometry(radius,64),instrumentFace(trip,angle));
  face.name='Ivory enamel • 0–70 km/h';
  const glass=crystal(finish.wet);
  glass.name='Domed crystal';
  for(const part of [face,glass]){
    part.layers.enable(6);base.add(part);
  }
  const hand=new Batch();
  hand.tube(0,-.011,.002,0,.0395,.002,.00245,0xae230e,.21,.11,8,.34);
  hand.tube(0,.002,.003,0,.0395,.003,.00158,0xff3812,1.15,.04,8,.36);
  hand.tube(0,-.014,.002,0,-.009,.002,.0027,0x182933,0,.33);
  hand.tube(0,0,.001,0,0,.004,.0056,0x192932,0,.12,24);
  hand.tube(0,0,.004,0,0,.005,.0034,0xf9bd5e,.05,.49,18);
  const needle=finish.mount(hand,base,'Luminous speed hand');
  needle.rotation.z=angle.value;
  return {base,needle,face,glass,trip,
    update(speed,distance) {
      angle.value=needle.rotation.z=dialAngle(speed||0);
      trip.value=Math.floor((distance||0)/10)%10000;
    }
  };
}

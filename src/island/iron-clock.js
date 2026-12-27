// A moving, two-sided instrument in the glass prow. Several independently
// wound parts run on one spindle; the same model is seen from either street.
import * as T from 'three';
import { Kit } from './icons-kit.js';
import { COMMON,env } from '../shaders.js';
import { streetFragment,streetUniforms } from '../cycle/street-probe.js';
import { move } from './iron-plan.js';

const gold=0xe6b769,light=0xffde92,dark=0x292424,bronze=0x6e4827,lapis=0x193944;
const tau=2*Math.PI;
function glazing(lines) {
  const pos=[],norm=[],idx=[];
  for(let i=0;i<lines.length;i++){
    const [x,z]=lines[i],[u,v]=lines[(i+1)%lines.length];
    const dist=Math.hypot(u-x,v-z),a=pos.length/3;
    pos.push(x,.469,z,u,.469,v,u,4.976,v,x,4.976,z);
    for(let j=0;j<4;j++)norm.push((z-v)/dist,0,(u-x)/dist);
    idx.push(a,a+1,a+2,a,a+2,a+3);
  }
  const g=new T.BufferGeometry();
  for(const [key,list] of [['position',pos],['normal',norm]])g.setAttribute(key,new T.Float32BufferAttribute(list,3));
  g.setIndex(idx);g.computeBoundingSphere();
  const m=new T.ShaderMaterial({
    uniforms:{...env,...streetUniforms},depthWrite:false,transparent:true,
    vertexShader:`
      varying vec3 wp,wn;
      void main(){
        wp=position;wn=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:COMMON+streetFragment+`
      uniform float uAutumn;
      varying vec3 wp,wn;
      void main(){
        vec3 n=normalize(wn),dir=normalize(wp-cameraPosition),r=reflect(dir,n);
        float edge=pow(1.-clamp(-dot(n,dir),0.,1.),3.);
        vec3 sky=mix(vec3(.29,.46,.66),vec3(.053,.107,.19),uNight);
        vec3 walls=streetReflection(wp,r,sky,uNight,uSnow,uAutumn);
        float lamp=pow(max(.0,dot(r,uSunDir)),126.);
        float grit=vnoise(vec2(wp.x+wp.z,wp.y)*vec2(41.,4.));
        vec3 col=mix(walls,sky,.136)+lamp*vec3(.94,.77,.56)*(1.-uNight);
        gl_FragColor=vec4(applyFog(col,length(wp-cameraPosition)),.134+.653*edge+.068*grit+.21*lamp);
      }`,
  });
  const pane=new T.Mesh(g,m);pane.name='Reflecting bay';return pane;
}

// Mount parts in local XY, with the axle through Z. Rims use continuous
// rings; each spoke meets the hub and a point on the same rim.
function wheel(k,R,z,t,spokes,colour,lamp=.26){
  const at=(j,r)=>[r*Math.cos(tau*j/48),r*Math.sin(tau*j/48),z];
  for(let i=0;i<48;i++)k.pipe(at(i,R),at(i+1,R),t,colour,lamp,.26,6);
  if(!spokes)return;
  for(let i=0;i<spokes;i++)k.pipe(at((i+.5)*48/spokes,R*.069),at(i*48/spokes,R),.012,gold,.37,.22,5);
  k.pipe([0,0,z-.086],[0,0,z+.086],R*.089,colour,lamp,.45,14);
}
function part(material,centre,height,angle,build){
  const kit=new Kit({id:'escapement',x:centre[0],z:centre[1],n:'Clockwork',angle:0},null,material,null);
  build(kit);
  const {root}=kit.build();
  root.position.y=height;
  root.rotation.y=angle;
  root.children[1].layers.disable(1);
  return root;
}
function dial(k,R){
  wheel(k,R,0,.034,0,gold,.66);
  wheel(k,R*.879,0,.023,0,light,.42);
  for(let i=0;i<60;i++){
    const big=!(i%5),a=tau*i/60,s=Math.sin(a),c=Math.cos(a);
    k.pipe([s*R*.89,c*R*.89,0],[s*R*(big?1.1:.973),c*R*(big?1.1:.973),0],
      big?.026:.018,big?light:gold,.62,.23,6);
  }
}
function bicycle(k){
  const bar=(u,v,x,y,r=.042,c=0xce3021)=>k.pipe([u,v,0],[x,y,0],r,c,.62,.24,7);
  bar(-.851,0,-.36,.87);
  bar(-.851,0,-.061,0);bar(-.061,0,-.36,.87);
  bar(-.061,0,.554,.765);bar(-.381,.809,.548,.811);
  bar(.835,0,.48,1.055,.039,light);bar(.698,1.078,.378,1.046,.027,bronze);
  bar(.678,1.069,.748,.91,.031,bronze);
  bar(-.383,.815,-.44,1.012,.032,light);
  bar(-.605,1.029,-.255,.98,.058,dark);
  k.pipe([-.061,0,-.095],[-.061,0,.095],.139,gold,.39,.31,16);
  for(const j of [-1,1])k.pipe([-.061,0,j*.093],[j*.15-.06,-.13*j,j*.102],.03,bronze,.22,.44,6);
}
// A small rising skyline between the two dials. The windows and bulbs are
// part of the mechanism. Channel 10 is a lamp with a start time in seconds.
function skyline(k){
  for(let j=-5;j<=5;j++){
    const x=j*.239,h=[.54,.77,.613,.857,1.186,.507,.693,.833,.621,1.042,.66][j+5];
    k.box(x,h/2,0,.226,h,.162,j%2?0x133443:0x27515c,.34,.24);
    k.box(x,h,0,.212,.032,.181,light,.24,.27);
    if(h>1){
      k.box(x,h+.086,0,.163,.172,.134,gold,.42,.26);
      k.box(x,h+.184,0,.09,.071,.089,bronze,.69,.18);
      k.round(x,h+.18,0,.018,.211,light,.43,.15,6,.39);
    }
    for(let row=0;row*.111+.114<h;row++){
      for(const col of [-1,1]){
        const on=.07*Math.abs(j)+.088*row+(j%2?.22:.1);
        const l=(row+col+j*3)%3===0;
        k.box(x+col*.052,row*.111+.089,0,.05,.059,.17,l?0xe7884a:0xffdb86,on,10);
      }
    }
  }
  k.box(0,-.043,0,2.77,.091,.229,bronze,.16,.14);
}

function disc(k,night) {
  if(!night){
    k.pipe([0,0,-.064],[0,0,.064],.308,0xff9f39,.246,10,39);
    for(let j=0;j<18;j++){
      const a=j*tau/18;
      const p=r=>[Math.cos(a)*r,Math.sin(a)*r,0];
      k.pipe(p(.348),p(j%2?.459:.541),.049,light,.416+j*.04,10,6,.235);
    }
  }else{
    // Two arcs meeting at the tips. Both sides of the window see
    // an actual cut-out against the building across the street.
    for(let j=0;j<32;j++){
      const p=(i,r,a,x)=>[x+r*Math.cos(a+i*(tau-2*a)/32),r*Math.sin(a+i*(tau-2*a)/32),.019];
      const a=1.196,R=.435,dx=.245;
      const b=Math.atan2(R*Math.sin(a),R*Math.cos(a)-dx),r=R*Math.sin(a)/Math.sin(b);
      k.panel([p(j,R,a,0),p(j+1,R,a,0),p(j+1,r,b,dx),p(j,r,b,dx)].filter((_,i)=>!(j===31&&i===2)&&!(j===0&&i===3)),0xffde87,.43,10);
    }
    for(const [x,y,r] of [[.17,.031,.147],[.441,.208,.066],[.394,-.31,.046]]){
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        k.pipe([x,y,0],[x+Math.sin(a)*r,y+Math.cos(a)*r,0],.29*r,0xbfefff,.66+y,10,5,.09);
      }
    }
  }
}

const ease=(x,a,b)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
function handsAt(k,minute){
  // The minute and hour hands travel on different concentric shafts.
  for(const z of [-.093,.093]){
    const f=minute?z:Math.sign(z)*.043;
    k.pipe([0,-.093,f],[0,minute?.54:.404,f],minute?.037:.059,
      minute?light:0xf67c45,1.11,.28,7,.73);
  }
  if(!minute)k.sphere(0,0,0,.072,.072,.147,bronze,.19,.14);
}

function drive(gallery,shaft,material){
  const frame=shaft(0,1.912,bicycle);
  const wheels=[-.851,.835].map(x=>shaft(x,1.912,p=>{
    wheel(p,.695,0,.048,16,bronze);
    wheel(p,.641,.011,.027,0,light,1.32);
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      p.sphere(.624*Math.sin(a),.624*Math.cos(a),0,.03,.03,.034,0xffbe45,i*.047,10,4);
    }
  }));
  const hands=[];
  for(const side of [-1,1]){
    shaft(2.26*side,3.17,p=>dial(p,.72));
    for(const minute of [true,false])hands.push(shaft(2.26*side,3.17,p=>handsAt(p,minute)));
  }
  const sky=[false,true].map(dark=>shaft(0,3.45,p=>disc(p,dark)));
  const city=shaft(0,1.045,skyline);
  const pistons=shaft(0,1.912,p=>{
    for(const x of [-.851,.835])p.round(x,-.582,0,.031,.581,light,.48,.26);
  });
  let t=0,age=Infinity,turn=0,night=false;
  const origin=[0,0,0,0];
  gallery.visible=false;
  const run=(active,dt)=>{
    gallery.visible=active;
    if(!active){age=Infinity;material.uniforms.uEscapement.value=-1;return;}
    dt=Math.max(0,Math.min(.1,dt||0));
    t+=dt;
    age+=dt;
    const rising=ease(age,.211,1.61),fall=ease(age,4.25,5.27);
    const lift=rising-fall,spin=ease(age,0,1.23)-ease(age,3.3,5.05);
    material.uniforms.uEscapement.value=age<5.28?age:-1;
    frame.position.y=pistons.position.y=1.912+.433*lift;
    turn=(turn+dt*(1.062+spin*6.21))%tau;
    for(const q of wheels){
      q.position.y=frame.position.y;
      q.rotation.z=-turn;
    }
    for(let i=0;i<4;i++){
      const phase=i%2===0?.46:.074;
      const h=hands[i],s=i<2?1:-1,base=(i%2?-1.48:0)*s;
      const rest=base-s*t*phase;
      if(age>=5.27)h.rotation.z=rest;
      else {
        const end=base-s*(t-age+5.27)*phase;
        const pos=origin[i]-ease(age,.058,1.848)*(origin[i]+tau*s*(i%2?1:2));
        h.rotation.z=pos+ease(age,3.51,5.27)*(rest-Math.round(end/tau)*tau);
      }
    }
    const opened=ease(age,.89,1.95)-ease(age,4.022,4.91);
    for(let i=0;i<2;i++){
      const q=sky[i];
      q.visible=opened>.001&&i===Number(night);
      if(!q.visible)continue;
      q.scale.setScalar(opened);
      q.rotation.z=night?-.24-.204*(1-opened):1.49*t;
      q.position.y=2.92+.835*opened;
    }
    city.visible=lift>.005;
    city.scale.y=Math.max(.002,.487*lift);
  };
  run.trigger=dusk=>{
    if(age<5.27||!gallery.visible)return false;
    for(let i=0;i<hands.length;i++)origin[i]=hands[i].rotation.z%tau;
    age=0;night=dusk;
    return true;
  };
  return run;
}

export function cutGlass(k,plan,profile){
  const {booth,prow}=plan;
  const {centre,display,panes,span}=booth;
  const n=prow.normal,A=move(centre,n,-span*.47);
  const angle=Math.atan2(n[0],n[1])+Math.PI/2;
  const align=(p,fn)=>k.at(p[0],p[1],angle,fn);
  profile(k,display,[
    [-.08,.063],[.12,.064,dark],[.178,.026,bronze],[.43,.026,dark],[.478,.069,gold,.21,.28],
    [.517,.06,dark],[.535,-.059,bronze]]);
  profile(k,display,[
    [4.762,-.111],[4.779,.043,gold,.37],[4.88,.053,dark],[4.986,.136,bronze],
    [5.031,.157,dark],[5.483,.157,dark],[5.522,.232,gold,.26],[5.575,.367,dark],
    [5.644,.368,bronze],[5.697,.221,dark],[5.763,.12,bronze]]);
  profile(k,display,[[4.514,-.04],[4.533,.04,bronze],[4.612,.04,dark],[4.621,-.04,gold]]);
  k.panel(display(.056).map(([x,z])=>[x,.51,z]),lapis,.19,.13);
  k.panel(display(.11).map(([x,z])=>[x,4.801,z]),0x765639,.37);
  k.panel(display(.12).map(([x,z])=>[x,5.764,z]),0x3f3932);
  for(const s of panes){
    k.at(...s.mid,s.angle,()=>{
      for(const u of [0,.181,.832,1]){
        const x=(u-.5)*s.w;
        k.box(x,2.65,0,.091,4.62,.11,dark);
        k.box(x,2.65,.064,.014,4.59,.021,gold,.167,.21);
      }
      k.label(0,5.258,.165,6.83,.463,'T H E   H O U R   •   F L A T I R O N','#ffda87','#28201b','bold 63px Georgia');
      for(let j=0;j<6;j++){
        k.box((j/5-.5)*s.w,5.836,.01,.124,.223,.136,dark);
        k.sphere((j/5-.5)*s.w,5.986,.01,.097,.178,.097,bronze,.061,.28,6);
      }
    });
  }
  for(const [x,z] of [display(0)[5],display(0)[10]])k.round(x,.43,z,.044,4.55,dark);
  // Broad gallery plinth, brass supports, lamps and suspended weights.
  align(A,()=>{
    k.box(0,.754,0,7.068,.445,1.49,0x21434c,.26);
    k.box(0,.994,0,7.214,.089,1.55,gold,.39,.3);
    for(const x of [-.851,.835]){
      k.round(x,1,0,.043,.93,bronze,.21,.27);
      k.round(x,.99,0,.146,.085,gold,.19,.27);
    }
    for(let j=0;j<11;j++){
      const x=(j-5)*.807;
      k.round(x,4.436,0,.016,.407,bronze);
      k.sphere(x,4.397,0,.093,.116,.103,light,Math.abs(j-5)*.114,10);
    }
    for(const x of [-2.26,2.26]){
      k.round(x,1.016,0,.044,1.443,gold,.45,.31);
      k.round(x,3.884,0,.035,.89,gold,.45,.31);
      for(const y of [2.403,3.938])k.round(x,y,0,.094,.07,bronze,.38,.32);
      // Transparent front and back. A narrow, dark enamel disc gives
      // the two hands contrast against reflected sunlit façades.
      k.pipe([x,3.17,-.014],[x,3.17,.014],.707,lapis,.099,.086,42);
      k.round(x,1,0,.146,.16,bronze);
      k.round(x,1.623,0,.127,.79,light,.17,.33);
      for(let j=0;j<7;j++)k.round(x,1.701+j*.093,0,.145,.027,bronze,.12,.24);
    }
  });
  return {add(root,near){
    const gallery=new T.Group();gallery.name='The Hour';
    const shaft=(x,y,build)=>{
      const q=part(k.material,move(A,n,-x),y,angle,build);
      gallery.add(q);return q;
    };
    near.add(gallery);
    near.add(glazing(display(.014)));
    return drive(gallery,shaft,k.material);
  }};
}

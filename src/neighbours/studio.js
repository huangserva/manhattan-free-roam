import * as T from 'three';
import {preparePrint} from './impression.js';
import {seeded} from '../midtown/batch.js';
import {env} from '../shaders.js';
import {properties,shade,pulse,white,glass,gold,ink,red,wood,smooth,tau,v} from './props.js';

// A new little gouache for each easel. Kept as a pair of tiles so
// revealing the second coat never needs a texture upload mid-ride.
function easelPainting(root,site,album){
  const rand=seeded(site.seed);
  const cv=document.createElement('canvas');cv.width=768;cv.height=320;
  const c=cv.getContext('2d');
  const tile=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const disk=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();};
  const palette=[['#6084a1','#d4d0af','#e6be6a'],['#927a9b','#f3bca1','#efd7a9'],['#3f7283','#ccddd2','#db976b']][site.seed%3];
  const sky=c.createLinearGradient(0,0,0,237);
  sky.addColorStop(0,palette[0]);sky.addColorStop(1,palette[1]);
  tile(0,0,384,320,sky);disk(109+132*rand(),101,44,'#ffe5a3');
  for(let i=0;i<62;i++)tile(rand()*368,rand()*140,rand()*40,2+rand()*3,'#ffffff28');
  for(let j=0;j<2;j++)for(let x=0;x<384;){
    const w=11+Math.floor(rand()*28),h=22+rand()*(j===1?57:139),y=229-h;
    tile(x,y,w+1,h,j===0?'#527077':'#2c4442');
    tile(x,y,.29*w,h,j===0?'#ae8770':'#884b31');
    if(h>100){tile(x+4,y-11,w-8,11,'#496064');tile(x+w*.5,y-36,1.6,25,'#394453');}
    for(let u=x+4;u<x+w-2;u+=6)for(let v=y+7;v<226;v+=9)if(rand()<.35)tile(u,v,2.5,3.8,palette[2]);
    x+=w;
  }
  tile(0,228,384,94,'#47767a');
  for(let i=0;i<190;i++)tile(rand()*382,229+rand()*90,9+rand()*28,1+rand()*3,rand()<.52?'#92a588':'#295b61');
  for(let i=0;i<58;i++)tile(43+rand()*205,229+rand()*64,4+rand()*12,1.8,palette[2]);
  c.save();c.translate(384,0);c.drawImage(cv,0,0,384,320,0,0,384,320);
  // The second layer picks up a bridge in the foreground.
  for(let x=0;x<384;x+=4){
    const y=141+56*Math.abs(Math.cos((x+19)*Math.PI/193));
    tile(x,y,4.6,3,'#25313a');if(x%12===0)tile(x,y,2,206-y,'#2e3038');
  }
  for(const x of [78,271]){
    tile(x-10,136,25,96,'#3b3234');tile(x-11,132,27,6,'#524332');
    tile(x-7,152,4,53,palette[1]);tile(x+3,152,4,53,palette[1]);
    disk(x+2,131,3,'#ffd394');
  }
  tile(0,202,384,7,'#292325');
  for(let x=0;x<380;x+=28)disk(x,201,2.4,'#ffd687');
  c.restore();
  const art=new T.CanvasTexture(cv);art.flipY=false;
  const fill={value:0};
  const mat=new T.ShaderMaterial({
    uniforms:{art:{value:art},fill,uNight:env.uNight},
    vertexShader:`varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D art; uniform float fill,uNight;varying vec2 v;
      void main(){
        float w=smoothstep(v.x-.04,v.x+.04,fill+.047*sin(v.y*53.));
        vec3 a=texture2D(art,vec2(v.x*.49,v.y)).rgb;
        vec3 b=texture2D(art,vec2(.5+v.x*.49,v.y)).rgb;
        gl_FragColor=vec4(mix(a,b,w)*(.942-.33*uNight),1.);
      }`
  });
  const canvas=new T.Mesh(new T.PlaneGeometry(.594,.486),mat);
  canvas.name='Easel • second wash';canvas.userData={owned:true,art};
  canvas.position.set(-.674,1.271,.22);root.add(canvas);
  let source=null,sketch=null,cancel,preparing=false;
  art.addEventListener('dispose',()=>cancel?.());
  return function reveal(age,line){
    if(album?.negative&&source!==album.negative){
      cancel?.();
      source=album.negative;sketch=null;preparing=true;
      cancel=preparePrint(source,site,(data,image)=>{
        preparing=false;
        if(!data)return;
        // Keep the actual print uncropped, with an ivory mat on the easel.
        tile(384,0,384,320,'#fff1d2');
        c.drawImage(image,384,30,378,260);
        art.needsUpdate=true;
        sketch=data;
      });
    }
    if(sketch)fill.value=age<0?-.11:1.22*smooth((age-.044)/.514)-.11;
    else fill.value=age<0||age>7.4?.1+.1*line:smooth((age-.19)/1.41)*(1.-smooth((age-6)/1.4));
    return {wash:fill.value,sketch,preparing};
  };
}

export function painter(root,site,body,album){
  const prop=properties(root,'Plein air');
  const board=prop(b=>{
    for(const x of [-1,1]){
      b.tube(-.674,.057,.118,-.674+.282*x,.021,.218,.019,wood);
      b.tube(-.674+.265*x,0,.205,-.674,1.62,.059,.022,wood);
    }
    b.tube(-.674,0,-.241,-.674,1.59,.081,.023,wood);
    b.box(-.674,1.271,.176,.635,.523,.069,white);
    b.box(-.674,1.,.188,.679,.051,.167,wood);
    for(let i=0;i<4;i++){
      const x=-.921+i*.081;
      b.tube(x,1.029,.214,x,1.08,.214,.031,white);
      b.tube(x,1.081,.214,x,1.098,.214,.03,[red,glass,site.paint,gold][i]);
    }
    b.box(-.674,1.537,.192,.111,.082,.09,wood);
  });
  board.name='Wooden tripod and gouache jars';
  shade(root,-.67,.05,.479,.282);
  const reveal=easelPainting(root,site,album);
  const brush=prop(b=>{
    b.tube(0,-.091,0,0,.125,0,.008,gold,.05,.2,8);
    b.tube(0,.125,0,0,.161,0,.009,glass,0,.53,8);
    b.tube(0,.161,0,0,.188,0,.011,ink,0,.07,8,.56);
  });
  const palette=prop(b=>{
    b.orb(0,0,0,.128,.017,.097,0xc69155,0,0,16);
    for(let j=0;j<6;j++)b.orb(Math.cos(j)*.091,.018,.058*Math.sin(j),.018,.009,.015,[ink,red,white,gold,glass,site.paint][j]);
  });
  return function paint({t,age,gaze}){
    const look=pulse(age,.44,1.86,.65),u=Math.sin(4*t);
    const reach=.5+.5*Math.cos(t*2.3);
    const line=.56+.365*Math.sin(1.115*t);
    body.pose(t,{turn:-.41+.46*look,lean:-.09,tilt:.061,gaze:-.548*(1-look)+gaze*look,nod:.066-.109*look,
      right:[-.336-.112*reach*(1-look),1.126+.149*line+.301*look,.284,-.52,.38,.481],
      left:[.114,.987+.038*u,.261,-.39,.31,1]});
    brush.position.copy(body.hands[0]);brush.rotation.z=.93-.63*look+.18*u;
    brush.rotation.x=-.149-.129*reach;
    palette.position.copy(body.hands[1]);palette.rotation.set(.35,0,-.148);
    return reveal(age,line);
  };
}

function makeFold(root,col){
  const geo=new T.BufferGeometry();
  const vertices=[],colors=[];
  const face=(a,b,c,k)=>{
    vertices.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push((k>>16)/255,((k>>8)&255)/255,(k&255)/255);
  };
  const nose=[0,.051,.257],spine=[0,-.059,-.115];
  for(const side of [-1,1]){
    const inside=[side*.027,.028,-.115],tip=[side*.208,.081,-.149],fold=[side*.193,.053,-.14];
    face(inside,spine,nose,0xbda991);face(nose,inside,fold,white);face(fold,tip,nose,col);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{uNight:env.uNight},
    vertexShader:`varying vec3 pigment;
      void main(){pigment=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 pigment;
      uniform float uNight;void main(){gl_FragColor=vec4(pigment*(.97-.49*uNight),1.);}`});
  const paper=new T.Mesh(geo,mat);paper.userData.owned=true;root.add(paper);return paper;
}
export function airMail(root,site,body){
  const prop=properties(root,'Folding desk');
  const bag=prop(b=>{
    b.box(0,.128,0,.337,.248,.197,wood);
    b.box(0,.223,0,.376,.109,.221,0x723731);
    b.box(0,.183,.116,.044,.048,.015,gold,.14,.61);
    for(let i=0;i<6;i++)b.box(.037*i-.124,.319-.009*(i%3),.015,.096,.189,.024,white,0,0,[.096,i*.29,-i*.064]);
  });
  bag.position.set(.319,0,-.169);shade(root,.32,-.169,.263,.211);
  const plane=makeFold(root,site.paint),shadow=shade(root,0,0,.268,.155);
  let last=-100,start=-100;
  const launch=v(),ahead=v();
  function point(out,u){
    const a=u*tau;
    // Wind takes the light paper on a banked circuit along the kerb.
    return out.set(launch.x+1.87*Math.sin(a),launch.y+.918*(1-Math.cos(a))+.14*Math.sin(3.*a),
      launch.z+2.085*(1-Math.cos(a)));
  }
  return function fly({t,dt,age,gaze,sound}){
    if(age>=0&&age<.44&&t-last>4.4){last=t;start=t+.41;}
    const u=(t-start)/3.46;
    const flying=u>=0&&u<1;
    const wind=pulse(age,.339,3.91,.56);
    const wave=.23*Math.sin(t*2.2)*(.99-wind);
    body.pose(t,{turn:.075*wave-.164*wind,gaze:flying?Math.sin(u*tau)*.43:gaze,nod:.03-.41*wind,
      right:[-.287+wave*.136,1.104+wave*.414+.361*wind,.287,0,.361,1],left:[.164,.956,.183,0,.33,1]});
    if(!flying){
      launch.copy(body.hands[0]);launch.y+=.042;
      plane.rotation.set(.124*wave,-.406*wind-.293,.35*wave);
      plane.position.copy(launch);
    }else{
      if(t-start<dt)sound('gust',.51);
      point(plane.position,u);
      point(ahead,u+.001).sub(plane.position);
      plane.rotation.set(-.33*wind,Math.atan2(ahead.x,ahead.z),-.49+.128*Math.cos(u*2*tau),'YXZ');
    }
    shadow.position.x=plane.position.x;shadow.position.z=plane.position.z;
    return {flying};
  };
}

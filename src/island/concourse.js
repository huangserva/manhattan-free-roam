// 200 Park Avenue. Three tiers follow the game's surveyed footprint.
// Only the street corner, concourse and its window installations are
// interpreted. They don't add another shop to the address directory.
import {Group,InstancedMesh,Mesh,Object3D,PlaneGeometry,ShapeUtils,Vector2,Vector4} from 'three';
import {Kit,PI,signAtlas} from './icons-kit.js';
import {site,place,local} from './park-arch-plan.js';
import {street,axis,bay,wall,soffit,postDepth,piers} from './concourse-plan.js';
import {plazaMaterial,entranceGlass} from './concourse-glass.js';

const chalk=0xe4dcc7, buff=0xb8a889, trim=0xdead6b, rail=0x483527;
const iron=0x24343c, teal=0x194543, silver=0xada99f, light=0xffdfab;
const front=wall-street, radius=45.3;
const atlasSite={x:0,z:0,angle:0,id:'metlife',n:'200 Park Avenue'};

// All rings run clockwise, so a bay's positive Z points to the street.
function wrap(k,ring,top,wallFace){
  const roof=ring.map(([x,z])=>new Vector2(x,z));
  for(const face of ShapeUtils.triangulateShape(roof,[])){
    k.panel(face.reverse().map(i=>[ring[i][0],top,ring[i][1]]),silver,.022,.1);
  }
  ring.forEach(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length],w=Math.hypot(u-x,v-z);
    if(w<.04)return;
    k.at((u+x)*.5,(z+v)*.5,-Math.atan2(v-z,u-x),()=>wallFace(w,i===ring.length-1));
  });
}
function office(k,w,y,h){
  const r=w*.5;
  k.panel([[-r,y,0],[r,y,0],[r,y+h,0],[-r,y+h,0]],iron,0,9);
}

function upper(k,{base,deck,tower}){
  const podium=base.map(([x,z],i)=>i===0||i===base.length-1?[x,street]:[x,z]);
  wrap(k,podium,30,(w,north)=>{
    office(k,w,soffit,30-soffit);
    const n=Math.max(1,Math.round(w/3.28));
    for(let i=0;i<n;i++){
      const c=i*w/n-w*.5;
      k.box(c,18.34,0,north&&i%3===0?.42:.237,23.32,.59,chalk,0,8);
      k.close(()=>k.box(c+w/(2*n),18.34,.04,.061,23.32,.22,rail,.01,.42));
    }
    for(let i=1;i<=5;i++){
      const y=6.83+i*3.85;
      k.box(0,y,.031,w,1.029,.211,i===3?buff:0x655e53,.016,.32);
      k.close(()=>k.box(0,y+.493,.141,w,.089,.198,silver,.012,.39));
    }
    for(const h of [7.11,29.46]){
      k.box(0,h,.15,w+.024,1.07,.76,chalk,0,8);
      k.box(0,h+.57,.27,w+.047,.115,.7,buff,.017,.36);
    }
  });
  wrap(k,deck,38,w=>{
    k.box(0,34,-.15,w,8,.3,iron,.031,.25);
    for(let j=0;j<8;j++)k.box(0,30.4+j,.06,w,.45,.28,silver,.013,.25);
  });
  wrap(k,tower,246,w=>{
    office(k,w,38,208);
    const n=Math.max(1,Math.round(w/3.22));
    for(let i=0;i<n;i++){
      const t=i/n-.5;
      k.box(t*w,142,-.1,i?.398:.811,208,.78,0xb5ae9f,.012,.14);
      k.close(()=>k.box(t*w+w/(2*n),142,0,.086,208,.275,silver,.023,.4));
    }
    // Aluminium belts in front of the spandrels and two dark plant decks.
    for(const y of [39,102,178,244]){
      k.box(0,y,0,w,3.89,.745,iron,.023,.33);
      for(const j of [-1.56,-.98,.93,1.5])k.box(0,y+j,.36,w,.244,.254,chalk,.016,.39);
    }
    for(let j=1;j<52;j++){
      if(j===16||j===35)continue;
      k.box(0,38+j*4,.03,w,.842,.279,0x938f88,.018,.22);
    }
  });
  k.at(axis,97.73,PI,()=>{
    k.label(-1.5,244,.59,20.3,2.68,'MetLife','#fefefd','#25333c','bold 91px Arial');
  });
}

// At each end a glazed return covers the shop's service wall. Behind
// the stone posts a level floor connects both pavements without a lip.
function returns(k,base){
  wrap(k,base,soffit-.06,(w,north)=>{
    if(north)return;
    office(k,w,0,soffit);
    k.box(0,.37,0,w,.74,.14,rail,.023,.33);
    k.box(0,5.91,0,w,1.56,.21,chalk,0,8);
    const n=Math.max(1,Math.round(w/4.91));
    for(let i=0;i<n;i++){
      const x=(i/n-.5)*w;
      k.box(x,3.29,0,.52,soffit,.38,chalk,0,8);
      if(w>2)k.close(()=>{
        k.box(x+w/(2*n),2.84,.028,.079,4.72,.11,rail,.041,.41);
        k.box(x+w/(2*n),4.01,.09,w/n,.118,.12,trim,.091,.38);
      });
    }
  });
  for(const x of piers){
    k.box(x,soffit/2,postDepth,1.64,soffit,1.5,chalk,0,8);
    k.box(x,.132,postDepth,1.69,.264,1.55,iron,.048,.34);
    k.close(()=>{
      for(const y of [.28,6.42])k.box(x,y,postDepth,1.692,.057,1.552,trim,.2,.46);
      for(const side of [-1,1]){
        k.box(x+.825*side,3.27,postDepth,.024,6.08,.128,rail,.089,.34);
        k.box(x+.849*side,3.27,postDepth,.03,5.81,.04,light,1.061,.17);
      }
    });
  }
}
function canopy(k){
  k.box(0,5.72,front+1.23,32.4,.48,2.46,rail,.053,.36);
  k.box(0,5.77,front+2.48,32.4,.28,.114,iron,.097,.35);
  k.label(0,5.748,front+2.547,5.7,.453,'2 0 0    P A R K    A V E N U E','#ffdda1','#1e2928','bold 72px Arial');
  for(const y of [5.504,5.953])k.box(0,y,front+2.46,32.4,.046,.19,trim,.181,.42);
  k.close(()=>{
    for(let i=-9;i<=9;i++){
      const x=i*1.69;
      k.box(x,5.46,front+1.22,.056,.04,2.36,light,.95);
      if(i%3===0){
        k.pipe([x,5.96,front+2.24],[x,7.26,front+.319],.036,rail,.08,.44);
      }
    }
  });
}
function glasshouse(k){
  k.box(0,-.008,front*.5,radius*2,.067,front+.12,0xcbc6b9,0,11);
  k.box(0,6.638,front*.5,radius*2,.146,front+.42,rail,.074,.17);
  for(let i=-13;i<=13;i++){
    const x=i*bay/3;
    k.box(x,6.475,2.98,.313,.145,4.96,iron,.097,.35);
    k.box(x,6.39,2.98,.167,.032,4.73,light,1.63);
  }
  k.close(()=>{
    for(let j=0;j<28;j++)k.box(0,6.525,.227*j+.122,90.52,.063,.133,0xa37544,.134,.29);
  });
  // Keep the real sheet of glazing centred on its contact plane.
  for(const [y,h,c] of [[.164,.24,rail],[3.876,.122,rail],[4.8,.41,teal],[6.33,.56,rail]]){
    k.box(0,y,0,90.6,h,.23,c,.14,.37);
  }
  const step=bay/6;
  for(let j=0;j<55;j++){
    const x=(j-27)*step;
    k.box(x,3.25,0,j%3?.084:.17,6.5,.193,rail,.127,.4);
    k.close(()=>{
      k.box(x,3.25,.105,.025,6.35,.034,trim,.22,.38);
      for(const y of [.31,4.57,5.05])k.box(x+step/2,y,.117,step,.037,.032,trim,.18,.25);
    });
  }
  // Entry pylons and brushed bronze doors on the office side.
  for(const dir of [-1,1]){
    const x=dir*4.925;
    k.box(x,2,-.664,3.29,3.91,.54,iron,.06,.38);
    for(const j of [-1,1]){
      k.box(x+.806*j,1.97,-.343,1.49,3.69,.127,rail,.175,.45);
      k.box(x+.806*j,2.18,-.264,1.33,2.93,.067,teal,.055,.36);
      k.round(x+j*.244,.889,-.171,.035,.966,trim,.24,.53,8);
    }
    k.label(x,3.24,-.179,2.45,.32,'200   /   PARK','#e6c488','#163e3b','66px Arial');
  }
}

// Shelves and table legs live behind the glazing, not in the bike lane.
function pendants(k,x,z,n){
  for(let i=0;i<n;i++){
    const a=x+(i-(n-1)*.5)*2.1,y=3.22+.22*(i%2);
    k.round(a,y,z,.019,6.48-y,rail,.069,.31,6);
    k.round(a,y-.064,z,.376,.27,trim,.43,.36,12,.28);
    k.sphere(a,y-.173,z,.227,.214,.227,light,1.5,0,10);
  }
}
function cafe(k){
  k.box(0,1.06,-3.76,14.2,2.04,.85,teal,.31);
  k.box(0,2.08,-3.76,14.36,.12,1.03,chalk,.48);
  k.label(0,4.83,.126,7.3,.44,'P A R K    •    C O F F E E','#ffe6be','#163e3b','75px Georgia');
  k.close(()=>{
    k.box(0,3.25,-6.04,10.92,1.58,.25,iron,.311);
    k.label(0,3.5,-5.88,6.1,.64,'BAKERY    /    ESPRESSO','#f3d6a7','#17282f');
    for(const side of [-1,1]){
      k.box(3.72*side,2.412,-3.79,1.48,.55,.61,0xb44e35,.33,.41);
      for(let i=0;i<5;i++)k.round(3.72*side+(i-2)*.212,2.7,-3.78,.064,.102,chalk,.414,.12,8);
    }
    for(let i=-2;i<=2;i++){
      const x=i*3.26;
      k.round(x,.09,-1.548,.056,.81,rail,.15,.32,6);
      k.round(x,.9,-1.548,.542,.093,chalk,.46,.063,14);
      for(const s of [-1,1]){
        const a=x+s*.745;
        k.round(a,.559,-1.48,.272,.11,0x994733,.376,.029,10);
        k.box(a+s*.264,.794,-1.48,.054,.522,.443,0x93412b,.363);
        for(const j of [-1,1])k.box(a,.329,-1.48+.139*j,.071,.47,.06,rail,.105,.31);
      }
      k.round(x-.07,.997,-1.4,.078,.108,chalk,.56,.08,9);
    }
    pendants(k,0,-1.76,9);
  });
}
function bookshop(k){
  k.label(0,4.83,.126,7.1,.448,'C R O S S T O W N    B O O K S','#f8e4c6','#163e3b','bold 70px Georgia');
  const jackets=[0x284556,0xb45535,0x913840,0xf3cd86,0x375854,0xeee0c8,0xaa8760,0x4c685d];
  k.close(()=>{
    for(let i=-3;i<=3;i++){
      const x=i*2.42;
      k.box(x,1.912,-2.83,2.361,3.8,.54,rail,.21);
      for(let j=0;j<=5;j++){
        const y=.316+j*.594;
        k.box(x,y,-2.54,2.334,.07,.48,buff,.42);
        for(let b=0;b<9;b++){
          const m=(b*(j+3)+i*19+j*j+96)%8,h=.282+m*.029;
          k.box(x+(b-4)*.25,y+h/2+.043,-2.482,.223,h,.222,jackets[m],.52);
        }
      }
    }
    for(const s of [-1,1]){
      const a=4.85*s;
      k.box(a,.554,-1,4.46,.99,.82,0x613e32,.19);
      k.box(a,1.069,-1,4.58,.055,.9,buff,.52);
      for(let j=-4;j<=4;j++){
        const x=a+.425*j,c=jackets[j+4]??teal;
        k.box(x,1.317,-.965,.373,.456,.082,c,.514);
        k.box(x,1.383,-.919,.229,.039,.014,chalk,.57);
      }
    }
    pendants(k,0,-1.494,7);
  });
}
// Bronze grilles and small framed maps break up the service partitions.
// The ribs are perpendicular to the glazing, visible when passing by.
function screens(k){
  for(const m of [-4.5,-2.5,2.5,4.5]){
    const x=bay*m;
    k.box(x,3.31,-3.834,.254,6.5,7.68,0x4f382d,.09,.15);
    k.close(()=>{
      for(const dir of [-1,1]){
        if(Math.abs(m)>3&&m*dir>0)continue;
        k.at(x+.129*dir,-3.83,dir*PI*.5,()=>{
          for(let i=-18;i<=18;i++){
            k.box(i*.204,3.32,.028,.068,6.41,.066,i%4?0x7b4a2d:trim,.106,.21);
          }
          k.box(0,2.51,.098,7.6,.091,.073,trim,.158,.38);
          for(let i=-1;i<=1;i++){
            const cx=2.16*i;
            k.box(cx,2.414,.147,1.84,2.47,.102,trim,.24,.31);
            k.box(cx,2.414,.218,1.728,2.36,.091,teal,.31);
            k.pipe([cx+.293,2.861,.258],[cx+.293,2.861,.286],.33,0xfab96b,.62,.21,22);
            for(let j=0;j<7;j++){
              const col=[0xb6794b,0xe1b670,0x90513a,0xcdc2a0][j%4];
              const h=.253+.877*(.52+.41*Math.sin(j*2.3+i*4));
              k.box(cx+.211*(j-3),1.56+h/2,.285,.182,h,.058,col,.35);
            }
          }
        });
      }
    });
  }
}
function rooms(k){
  k.box(0,.021,-3.95,90.5,.076,7.91,buff,.393,.19);
  k.box(0,3.344,-7.8,90.56,6.65,.28,0x926643,.272);
  k.box(0,6.536,-3.94,90.48,.129,7.91,rail,.291);
  screens(k);
  for(let i=-9;i<=9;i++)k.box(i*4.84,6.39,-3.75,.132,.123,6.93,light,1.18);
  k.at(-bay*3.5,0,0,()=>cafe(k));
  k.at(bay*3.5,0,0,()=>bookshop(k));
  k.box(0,2.78,-4.75,46.86,4.97,.45,teal,.203);
  k.box(0,1.03,-2.87,7.142,1.95,1.02,rail,.21,.21);
  k.box(0,2.02,-2.87,7.314,.14,1.135,buff,.57);
  k.label(0,4.83,.126,6.4,.448,'G R A N D    C E N T R A L','#ffdaa3','#163e3b','75px Arial');
  k.close(()=>{
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const x=s*(7.81+3.61*i);
        k.box(x,.584,-2.1,3.2,1.04,1.15,0x765344,.33);
        for(let j=0;j<7;j++)k.box(x+(j-3)*.393,.584,-1.498,.068,.85,.078,trim,.376,.3);
      }
      pendants(k,s*14,-2.731,8);
      k.round(2.55*s,2.09,-2.71,.032,.54,trim,.31,.29,8);
      k.round(2.55*s,2.49,-2.71,.25,.171,teal,.49,.16,12,.77);
    }
  });
}

// A pair of mechanical skylines in the window. The front and back
// faces describe the same buildings at dusk and after dark. One
// draw per group of matching blades rather than one per window.
function silhouette(k,h,side,type){
  const sky=side>0?0xb15333:0x122638;
  k.at(0,0,side>0?0:PI,()=>{
    k.box(0,0,.033,.367,1.984,.045,sky,.23,10);
    k.box(0,-.974+h/2,.064,.339,h,.037,side>0?0x1b373e:0xae762e,side>0?0:.41,10);
    if(type===3){
      k.box(0,h-.924,.064,.173,.116,.032,trim,.32,10);
      k.box(0,h-.741,.064,.036,.326,.023,light,.47,10);
    }
    for(let j=0;j<Math.floor(h/.235);j++){
      k.box((j%2)*.128-.064,-.867+j*.235,.087,.075,.068,.018,
        side>0?trim:light,side>0?.31:1.44,10);
    }
    k.box(0,-.959,.099,.368,.062,.023,trim,.52,10);
  });
}

function skyline(stage,mat){
  const groups=[],pivot=new Object3D();
  const heights=[.501,.79,1,1.52,1.273,.67,.887];
  const outline=[0,1,2,1,0,4,2,6,4,2,1,3,2,6,1,6,0,5,2,6,4,1,1,2,0,1,6,1,4,3,4,2,5,6,1,2,0,6,5];
  for(const [type,h] of heights.entries()){
    const part=new Kit(atlasSite,null,mat,null),slots=[];
    for(const s of [-1,1]){
      for(let j=0;j<outline.length;j++)if(outline[j]===type)slots.push(s*(14.74+.384*(j-19)));
      silhouette(part,h,s,type);
    }
    const mesh=new InstancedMesh(part.main.geometry(),mat,slots.length);
    mesh.name='Day and night / '+type;
    stage.add(mesh);
    groups.push({mesh,slots});
  }
  function turn(t,reduced,last){
    for(const {mesh,slots} of groups){
      slots.forEach((x,i)=>{
        const time=Math.max(0,Math.min(1,(t-(x+21.9)*.1)/.81));
        const f=t<0?0:reduced?1:time*time*(3-2*time);
        pivot.position.set(x,2.39,-1.06);
        pivot.rotation.y=PI*(last+f);
        pivot.updateMatrix();
        mesh.setMatrixAt(i,pivot.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
      if(!mesh.boundingSphere){
        mesh.computeBoundingSphere();
        mesh.boundingSphere.radius+=.35;
      }
    }
  }
  turn(-1,false,0);
  return turn;
}

export function buildConcourse(plan){
  const arrival=new Vector4(-1,0,0,0),mat=plazaMaterial(arrival);
  const k=new Kit(atlasSite,null,mat,signAtlas());
  k.at(site.x,site.z,-site.angle,()=>{
    upper(k,plan);
    returns(k,plan.base);
    k.at(axis,wall,PI,()=>{
      canopy(k);
      glasshouse(k);
      rooms(k);
      for(const s of [-1,1]){
        k.label(s*14.76,4.83,.126,6.14,.434,'4 5 T H    /    N I G H T F A L L','#f5dcad','#163e3b','75px Arial');
        k.box(s*14.74,1.336,-1.065,15.23,.083,.489,trim,.36,.34);
        k.box(s*14.74,3.458,-1.065,15.23,.09,.491,trim,.29,.34);
      }
    });
  });
  const {root,near}=k.build(),mesh=root.getObjectByName('Structure'),shape=mesh.geometry;
  shape.computeBoundingBox();
  mesh.name='metlife';mesh.userData.portraitBounds=shape.boundingBox.clone();
  const stage=new Group(),[x,z]=place(axis,wall);
  stage.position.set(x,0,z);stage.rotation.y=PI-site.angle;
  const glass=new Mesh(new PlaneGeometry(2*radius,6.5),entranceGlass());
  glass.position.y=3.25;glass.name='Glazing';
  stage.add(glass);near.add(stage);
  const turn=skyline(stage,mat);
  function approach(eye){
    if(!eye||!Number.isFinite(eye.x+eye.y+eye.z)||eye.y>5.38||
      Math.abs(eye.x-x)>64||Math.abs(eye.z-z)>65)return false;
    const [u,v]=local(eye.x,eye.z);
    return v>=33&&v<=wall+.04&&Math.abs(u-axis)<47.5;
  }
  function ring(eye,reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    if(!approach(eye)||arrival.x>=0)return false;
    arrival.set(0,Number(!!reduced),arrival.z+1,0);
    return true;
  }
  function update(eye,dt){
    const dd=(eye.x-x)**2+(eye.z-z)**2+Math.max(0,eye.y-190)**2;
    root.visible=dd<3140**2;near.visible=dd<230**2;
    if(arrival.x<0||dt<=0)return;
    arrival.x+=dt;
    const done=!near.visible||arrival.x>5.52;
    turn(done?8:arrival.x,arrival.y,(arrival.z-1)%2);
    if(done)arrival.x=-1;
  }
  function view(attempt=0){
    const [x,z]=place([29.2,30.4,28.1][attempt],55.85);
    return {x,z,yaw:site.angle-PI/2,orbit:-.514,pitch:-.129,opening:103};
  }
  return {shape,plan,root,near,view,arrival,approach,ring,update};
}

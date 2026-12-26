import * as T from 'three';
import {Batch,Bulbs,seeded,frame} from './batch.js';
import {directory} from './addresses.js';
import {Glass} from './glasshouse.js';
import {GLINT} from './winter-light.js';
import {carMaterial} from '../shaders.js';
import {parts} from './elevation.js';
import {title} from './signage.js';
import {dress} from './merchandise.js';
import {marquee,brownstone} from './frontages.js';
import {print} from './printshop.js';
const ink=0x1c2122,iron=0x29292e,brass=0xbd853e,gold=0xf0ba66,linen=0xe6d8bc,concrete=0xbdb19e,wood=0x5a3424;

function lantern(b,l,x,y,z){
  b.box(x,y+.31,z-.09,.056,.048,.235,iron);
  b.box(x,y,z-.188,.146,.392,.032,iron);
  b.box(x,y,z,.142,.312,.14,0xffce83,1.02);
  for(const s of [-1,1]){
    b.box(x,y+s*.19,z,.208,.065,.197,ink,0,.16);
    for(const h of [-1,1])b.box(x+s*.081,y,z+h*.077,.018,.35,.018,iron);
  }
  b.tube(x,y+.217,z,x,y+.317,z,.161,iron,.01,.15,4,.26);
  l.dot(x,y,z+.14,.49,.48,0xffbc61);
}
function canopy(b,l,x,y,w,id,colour,kind,block){
  if(kind==='cinema'||kind==='hotel'){
    const d=kind==='hotel'?2.31:1.97;
    b.box(x,y,zCenter(d),w,.234,d,colour,.01,.24);
    function zCenter(d){return d/2;}
    for(const k of [0,.15,.27])b.box(x,y+k,d,w+.063,.054,.103,k===.15?0xdf9541:brass,k===.15?.22:.02,.36);
    for(const s of [-1,1]){
      const a=x+(w*.5-.064)*s;
      b.tube(a,y+.1,d,a,y+1.09,.11,.026,ink);
      b.box(a,y+.13,d*.5,.09,.344,d,colour);
      for(let t=.13;t<d;t+=.16)l.dot(a+s*.07,y+.14,t,.141,.85);
    }
    for(let u=-w*.5+.16;u<w*.5;u+=.221)for(const v of [.47,d-.52,d-.13]){
      b.orb(x+u,y-.133,v,.037,.056,.037,0xffde9f,.62,0,5);
      l.dot(x+u,y-.188,v,.164,.92);
    }
    if(kind==='cinema')for(let j=0;j<2;j++)for(let a=-w/2+.08;a<w*.5;a+=.168)l.dot(x+a,y-.062+j*.286,d+.062,.144,1.16);
    block('marquee',x,y-.205,d/2,w,.52,d);return;
  }
  const d=1.088,a=.367,st=kind==='cafe'||kind==='patisserie'||kind==='florist';
  let n=st?Math.round(w/.252):1;
  if(st&&n%2===0)n++;
  for(let i=0;i<n;i++){
    const tx=x-w/2+w*(i+.5)/n,c=i%2?linen:colour;
    b.box(tx,y+.069,d*.5,w/n+.001,.072,d*1.081,c,.02,.007,[a,0,0]);
    b.box(tx,y-.231,d,w/n+.001,.204,.055,c,.02);
    if(st)b.orb(tx,y-.32,d,w/(2*n),.064,.028,c,.02,0,8);
  }
  if(!st)b.box(x,y-.294,d+.031,w,.018,.011,gold,.23,.17);
  for(const s of [-1,1])b.tube(x+s*(w/2-.039),y-.129,d,x+s*(w/2-.039),y-.56,.112,.017,ink);
  block('awning',x,y-.36,d*.5,w,.69,d);
}
function garland(b,l,x,y,w,z,rng){
  const n=Math.ceil(w*7.5);
  for(let i=0;i<=n;i++){
    const u=i/n,tx=x+w*(u-.5),h=y-.135*Math.abs(Math.sin(u*Math.PI*2))+.056*rng();
    b.orb(tx,h,z,.112,.063+rng()*.035,.091,rng()>.52?0x194530:0x213a26,.061,0,5);
    for(let k=0;k<6;k++){
      const ty=h+(rng()-.53)*.273,px=tx+.155*(i>n*.5?1:-1)+.053*rng();
      b.tube(tx,h,z+.031,px,ty,z+.056+.074*rng(),.037+rng()*.021,
        [0x345429,0x235239,0x274231,0x355a33][k%4],.082,.025,4,.011);
    }
    if(i%6===0)b.orb(tx,h-.052,z+.078,.061,.071,.061,i%12?0xae1d1a:0xc88f3c,.043,.31,6);
    if(i%2===1){
      const y0=h-.043+rng()*.089;
      const c=[0xffcf81,0xf7bd67,0xffd67c,0xfff5d6,0xff8a42][i%5];
      b.orb(tx,y0,z+.147,.018,.018,.018,c,1.144,0,5);
      l.dot(tx,y0,z+.17,.128,1.066,c);
    }
  }
}
function clock(b,l,x,y,z,r){
  b.tube(x,y,z-.13,x,y,z,r+.069,ink,.04,.24,24);
  b.tube(x,y,z,x,y,z+.03,r+.041,brass,0,.45,24);
  b.tube(x,y,z+.032,x,y,z+.058,r,0xfde0a5,.61,0,32);
  for(let i=0;i<12;i++){
    const a=Math.PI*i/6;
    b.box(x+.835*r*Math.sin(a),y+.835*r*Math.cos(a),z+.063,.021,r*.141,.017,ink,0,0,[0,0,-a]);
  }
  for(const [a,u] of [[.79,.74],[-1.14,.56]]){
    b.tube(x,y,z+.094,x+Math.sin(a)*r*u,y+Math.cos(a)*r*u,z+.094,.021,ink,0,0,6);
  }
  l.dot(x,y,z+.1,.126,.3);
}
function pilaster(b,x,h,tone,decorated){
  b.box(x,h/2,.069,.34,h,.353,tone,-3);
  b.box(x,.304,.12,.447,.596,.369,0x5c5143,-3);
  for(const [dy,d,w] of [[.63,.38,.382],[h-.35,.394,.407],[h-.22,.44,.462],[h-.136,.51,.504]]){
    b.box(x,dy,.096,w,.104,d,tone,-3);
  }
  if(decorated)for(const dx of [-.075,0,.075])b.box(x+dx,h*.53,.247,.032,h-.99,.037,0xc6af8d,-3);
}
function leaf(b,x,w,h,col,glass=true,level=.036){
  b.box(x,level+h*.5,-.064,w,h,.076,col,-4,.097);
  const width=(w-.17);
  if(glass)b.box(x,level+h*.642,-.016,width,h*.54,.046,0x3b3227,.29,.21);
  for(const left of [-1,1]){
    const x1=x+width*.232*left;
    b.box(x1,level+h*.189,-.017,width*.419,h*.277,.044,0x231e1b);
    b.box(x1,level+h*.189,.013,width*.419-.054,h*.277-.056,.053,col,-4,.087);
    if(!glass){
      b.box(x1,level+h*.637,-.022,width*.419,h*.566,.052,ink);
      b.box(x1,level+h*.637,.017,width*.419-.05,h*.566-.051,.048,col,-4,.088);
    }
    b.box(x+left*(w/2-.035),level+h/2,.006,.066,h,.083,col,-4,.06);
  }
  b.box(x,level+h*.346,.033,w,.059,.077,col,-4,.1);
  b.box(x+w*.281,level+.991,.064,.079,.389,.014,brass,.01,.58);
  b.orb(x+w*.281,level+1.01,.143,.061,.061,.064,gold,0,.58,8);
  b.box(x,level+.066,.051,w-.112,.101,.02,brass,0,.39);
}
function doors(root,kit,id,w,colour,block,interactive,seed,ctx){
  // A split pair of fully glazed pocket doors. Both the aperture and glass
  // move, and a closed shop remains solid right up to the display pane.
  const lefts=[],c=ctx.c,s=ctx.s,range=w*.5;
  for(const side of [-1,1]){
    const half=range-.006;
    const leaf=frame(root,side*half/2,0,.03);
    const b=new Batch(),g=new Glass();
    for(const u of [-1,1])b.box(u*(half/2-.019),1.354,.0,.043,2.66,.057,brass,0,.36);
    for(const y of [.107,2.638,1.045])b.box(0,y,0,half,.081,.065,colour,.04,.19);
    b.tube(-side*.213,1.029,.074,-side*.213,1.45,.074,.022,gold,.015,.55);
    g.pane(0,1.36,0,half,2.61,.3,0);g.build(leaf,kit.shop,true);
    parts(b,leaf,kit,'Sliding brass and glass door',false);
    lefts.push([leaf,side]);
  }
  const room={x:ctx.x,z:ctx.z,seed,id,progress:0,open(X,Z){
    if(!ctx.parent.visible)return false;
    const dx=X-ctx.x,dz=Z-ctx.z;
    const u=Math.abs(dx*c-dz*s),v=dx*s+dz*c;
    return v> -4.19&&v<.18&&u<ctx.width*.5-.205&&(v<-.21||u<range*room.progress-.016);
  }};
  ctx.player.colliders.doors.push(room);
  const leaves=[];
  for(const side of [-1,1])leaves.push(block('glass door',side*range*.5,.039,0,range,2.65,.095));
  interactive.push({room,update(){
    const p=ctx.player.pos,dx=p.x-ctx.x,dz=p.z-ctx.z,along=dx*c-dz*s,depth=dx*s+dz*c;
    const near=ctx.player.mode==='walk'&&p.y<4.4&&Math.abs(along)<1.61&&depth> -3.42&&depth<2.143;
    const now=kit.uniforms.time.value;
    const dt=Math.min(.06,Math.max(.0,now-(room.time??now-.03)));room.time=now;
    room.progress=T.MathUtils.clamp(room.progress+(near?1:-1)*dt*3.56,0,1);
    const t=T.MathUtils.smoothstep(room.progress,0,1);
    for(let i=0;i<2;i++){
      const [leaf,side]=lefts[i],u=side*range*(.5+t);
      leaf.position.x=u;leaves[i].x=ctx.x+c*u;leaves[i].z=ctx.z-s*u;
    }
  }});
}


export function boutique(root,kit,id,w,h,ctx){
  const [name,,kind,colour,style,,model]=directory[id],rng=seeded(72982+id);
  const b=new Batch(),l=new Bulbs(),f=new Batch(),glass=new Glass();
  const {c,s,x:wx,z:wz,heading}=ctx;
  const block=(label,x,y,z,width,height,depth,rot=0)=>{
    return ctx.field.box(label,wx+c*x+s*z,y,wz-s*x+c*z,width,height,depth,heading+rot,ctx.parent);
  };
  const open=[1,4,10].includes(id),stoop=kind==='stoop',awning=['patisserie','cafe','florist'].includes(kind),
    hotel=kind==='hotel',theatre=kind==='cinema',clockshop=kind==='clock';
  const panel=style==='deco'?0xd9c5a6:style==='stone'?0xbdac92:style==='loft'?0x634b39:0xaa8a69;
  const edge=w*.5-.345,doorW=open?1.948:stoop?1.62:hotel?2.56:1.53;
  const centre=open||hotel||theatre||stoop||clockshop||w<6;
  const doorX=centre?0:(id%2?1:-1)*(edge-doorW*.5-.19);
  const sections=[];
  const signZ=.296,signY=3.678;
  // The west row is a shallow historic lot. Its rear polygon is 4.57 m
  // back; keep shelving entirely inside it, out of the next OSM building.
  const depth=open?4.323:2.174;
  const interactive=ctx.doors;
  // Deep shop shell and recessed thresholds, with enclosed end walls.
  b.box(0,.032,-depth*.5,w,.062,depth+.186,wood,-4);
  b.box(0,h-.342,-depth*.5,w,.278,depth+.051,0x745137,.08);
  b.box(0,1.88,-depth,w,3.85,.163,kind==='books'?0x482518:colour,.145);
  if(open){
    block('stockroom wall',0,0,-depth+.04,w,4.38,.14);
    block('shop ceiling',0,3.51,-depth*.5,w,.89,depth+.1);
    // plank joints stop at the doorway
    for(let u=-edge;u<edge;u+=.27)f.box(u,.064,-depth*.5,.011,.004,depth,0x231913);
  }
  for(const d of [-1,1]){
    b.box(d*(w*.5-.081),h/2,-depth*.5,.16,h,depth,panel,-3);
    if(open)block('party wall',d*(w*.5-.081),0,-depth*.5,.16,h,depth);
    pilaster(b,d*(w*.5-.181),h,panel,hotel||theatre||style==='stone');
    block('pier',d*(w*.5-.181),0,.084,.36,h,.39);
  }
  b.box(0,h-.163,.116,w,.233,.477,panel,-3);
  b.box(0,h-.008,.168,w,.127,.673,concrete,-3);
  b.box(0,h-.26,.215,w,.05,.432,0x6d513a,.01,.218);
  if(!stoop){
  b.box(0,3.72,.017,w-.643,1.155,.353,colour,.024,.094);
  for(const d of [-1,1]){
    b.box(0,3.71+d*.478,.16,w-.535,.085,.27,colour,.02,.189);
    b.box(0,3.71+d*.413,.282,w-.618,.025,.033,brass,.028,.53);
  }
    const signWidth=Math.min(w-1.514,hotel?5.02:theatre?5.67:4.51);
    title(root,kit,id,0,signY+.031,signZ,signWidth,.758);
    for(const d of [-1,1]){
      const u=d*(w*.5-.763);
      if(Math.abs(u)>signWidth*.5+.26){
        for(let r=-1;r<=1;r++)b.box(u,3.712,.231,.213,.038,.021,gold,.26,.34,[0,0,r*Math.PI/3]);
      }
    }
  }
  if(!stoop&&!theatre&&!hotel&&id%3!==2&&w>7){
    const sx=(id%2?1:-1)*(w*.5-.61);
    b.tube(sx,3.89,.14,sx,3.89,1.391,.036,ink,.014,.28);
    b.tube(sx,4.139,.14,sx,3.89,.904,.024,brass,.01,.39);
    for(const z of [.601,1.16])b.tube(sx,3.912,z,sx,3.601,z,.018,brass,.02,.37);
    b.box(sx,3.365,.899,.109,.572,.979,colour,.061,.079);
    for(const d of [-1,1])title(root,kit,id,sx+.057*d,3.365,.899,.94,.543,d*Math.PI/2,true);
    block('blade sign',sx,3.056,.899,.13,.61,.99);
  }
  if(hotel||theatre)canopy(b,l,0,3.011,w*.724,id,colour,kind,block);
  if(clockshop||id===3){
    clock(b,l,0,4.489,.451,hotel?.47:.521);
    block('clock',0,3.917,.434,1.18,1.15,.254);
  }
  const slab=.947;
  if(stoop){
    for(const d of [-1,1]){
      const tx=d*(edge+doorW*.5)*.5;
      b.box(tx,1.87,-.16,edge-doorW*.5,3.736,.539,panel,-2);
      b.box(tx,1.902,.144,1.26,2.23,.17,ink);
      glass.pane(tx,1.938,.242,1.12,1.975,.271,.72);
      b.box(tx,.807,.232,1.451,.17,.34,concrete,-3);
      b.box(tx,3.087,.217,1.478,.211,.32,panel,-3);
      for(const k of [-.29,0,.29])b.box(tx+k,1.941,.254,.034,2,.036,colour);
      for(const k of [-.48,.07,.61])b.box(tx,1.92+k,.254,1.173,.044,.039,colour);
      for(let k=0;k<=8;k++)b.box(tx-.6+k*.15,1.08,.445,.021,.772,.023,iron);
      b.box(tx,1.447,.434,1.32,.041,.049,iron);
      block('brownstone',tx,0,.104,edge-.62,3.31,.277);
    }
    for(let n=0;n<3;n++){
      const height=.18*(3-n)+.035;
      b.box(0,height*.5,.217+n*.315,2.02,height,.321,panel,-3);
      b.box(0,height+.011,.232+n*.315,2.074,.041,.367,0xb4aa97,-3);
      block('step',0,0,.217+n*.315,2.02,height+.031,.32);
    }
    for(const d of [-1,1]){
      for(let k=0;k<5;k++)b.tube(d*slab,.27,.107+k*.204,d*slab,1.492-k*.128,.107+k*.204,.022,ink);
      b.tube(d*slab,1.492,.107,d*slab,.96,.954,.043,ink);
      b.orb(d*slab,.994,.954,.071,.071,.071,brass,0,.34);
      block('handrail',d*slab,.05,.54,.079,1.21,.91);
    }
    b.box(0,1.872,.117,1.635,2.525,.338,id===5?0x7e1e1f:colour,-4,.123);
  }else{
    for(const [x0,x1] of [[-edge,doorX-doorW*.5-.079],[doorX+doorW*.5+.079,edge]]){
      const span=x1-x0;if(span<.34)continue;
      const mid=(x0+x1)*.5;
      sections.push({x:mid,w:span});
      b.box(mid,.218,.069,span,.427,.24,colour,-4,.05);
      b.box(mid,.421,.157,span,.087,.241,brass,0,.173);
      const n=Math.ceil(span/(kind==='toys'?2.813:1.916));
      for(let i=0;i<=n;i++){
        const ux=x0+i*span/n;
        b.box(ux,1.794,.021,.079,2.935,.131,colour,-4,.118);
        b.box(ux,1.795,.091,.021,2.938,.021,brass,.029,.313);
        if(i<n)glass.pane(ux+span/n*.5,1.835,.053,span/n-.047,2.853,rng(),1);
      }
      for(const dy of [.52,2.735,3.132])b.box(mid,dy,.064,span,.068,.126,colour,-4,.13);
      if(awning)canopy(b,l,mid,3.084,span-.011,id,colour,kind,block);
      if(open&&(id===1||id===4)&&span>2.2&&mid>0){
        print(kit,root,id===1?'reading':'railway',x0+.5*span/n,1.682,.062,.89,.481,0,.32,[512,256],true);
      }
      if(!hotel&&!theatre&&w>6)garland(f,l,mid,awning?2.672:2.93,span-.2,awning?1.106:.2,rng);
      block('display window',mid,.0,.043,span+.118,3.354,.195);
    }
    if(open)doors(root,kit,id,doorW,colour,block,interactive,ctx.seed,ctx);
    else{
      leaf(b,doorX,doorW,2.643,colour,true);
      glass.pane(doorX,1.72,.038,doorW-.165,1.427,.315,.75);
      block('door',doorX,0,0,doorW,3.31,.173);
    }
    b.box(doorX,.047,.169,doorW,.09,.371,0x857a67,-3);
    b.box(doorX,2.978,-.036,doorW,.456,.149,0x6b4c27,.41);
    for(let u=-.37;u<.5;u+=.247)b.box(doorX+doorW*u,2.961,.071,.032,.453,.045,brass,0,.31);
  }
  for(const d of [-1,1]){
    b.box(doorX+d*(doorW*.5+.029),1.625,.065,.123,3.23,.183,colour,-4,.163);
    const u=centre?doorX+d*(doorW*.5+.06):d*(w/2-.201);
    const v=centre?stoop?.567:.372:.494;
    lantern(b,l,u,centre?2.171:2.155,v);
    block('wall lantern',u,1.949,v,.231,.545,.244);
  }
  b.box(doorX,2.704+.454*Number(stoop),.138,doorW+.316,.119,.321,colour,-4,.16);
  const displays=[];
  dress({id,root,b,f,l,sections,depth,kind,colour,block,kit,open,w,hotel,theatre,stoop,model,rng,doorX,displays});
  if(theatre||hotel)marquee({root,kit,id,b,f,l,block,w,colour,hotel,theatre,sections});
  if(stoop)brownstone({root,kit,id,b,f,l,w,panel,colour,doorW,block,displays});
  const main=parts(b,root,kit,name+' • casing and lights'),small=parts(f,root,kit,name+' • merchandise and garlands',true,false);
  if(l.s.length)l.build(root,.28,.56);
  glass.build(root,kit.shop,true);
  const pieces=[];
  for(const {file,x,y,z,height,maxW,maxD,angle} of displays){
    const prop=ctx.props.get('xmas_'+file+'_hd.glb');
    if(!prop)continue;
    const t=Math.abs(Math.cos(angle)),u=Math.abs(Math.sin(angle));
    const scale=Math.min(height/prop.size.y,maxW/(prop.size.x*t+prop.size.z*u),maxD/(prop.size.z*t+prop.size.x*u));
    let mat=kit.models.get(prop.file);
    if(!mat){mat=carMaterial(prop.map,.24,.626,0,prop.bump);kit.models.set(prop.file,mat);}
    const mesh=new T.Mesh(prop.geo,mat);
    mesh.name='Meshy • '+prop.file;mesh.position.set(x,y,z);mesh.rotation.y=angle;
    mesh.scale.setScalar(scale);root.add(mesh);pieces.push(mesh);mesh.layers.enable(7);
    if(open)block('display '+file,x,y,z,prop.size.x*scale,prop.size.y*scale,prop.size.z*scale,angle);
  }
  return distance=>{
    if(small)small.visible=distance<45;
    for(const o of pieces)o.visible=distance<36;
  };
}

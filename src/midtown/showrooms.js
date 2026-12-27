// Small, walk-in businesses. Coarse furniture and its collision are created
// together; the close-up fittings are batched only on the first approach.
import {Batch,seeded} from './batch.js';
import {parts} from './elevation.js';
import {title} from './signage.js';
import {print} from './printshop.js';
import {fitCounter} from './wares.js';

const brass=0xb78848,honey=0xdcb879,cream=0xc6b297,oak=0x603a23,walnut=0x41231b,
  iron=0x201b1c,claret=0x772128,fern=0x184435,shade=0x201812;

function coffer(f,x,y,z,w,h,colour){
  f.box(x,y,z,w,h,.079,brass,.082,.26);
  f.box(x,y,z+.029,w-.052,h-.056,.037,colour,-4);
}
function desk(b,f,block,x,z,floor,w,tone,kind){
  const marble=['hotel','stoop','clock','patisserie'].includes(kind);
  const top=marble?0x95816c:0x885938;
  block('service desk',x,floor,z,w,.948,.752);
  b.box(x,floor+.468,z,w-.148,.892,.652,tone,-4);
  b.box(x,floor+.056,z,w-.034,.112,.722,walnut,-4);
  b.box(x,floor+.896,z,w,.104,.752,top,marble?-3:-4);
  b.box(x,floor+.809,z,w-.034,.067,.702,brass,.015,.43);
  f.box(x,floor+.14,z,w-.055,.031,.707,brass,.025,.36);
  for(const d of [-1,1]){
    for(let j=-1;j<=1;j++){
      const u=x+d*(w*.5-.172)+j*.043;
      f.tube(u,floor+.144,z+.318,u,floor+.804,z+.318,.019,brass,.061,.35);
    }
    const px=x+d*(w*.5-.297)*.485;
    if(kind==='books'||kind==='clock'){
      for(let row=-1;row<2;row++){
        const h=floor+.464+row*.181;
        f.box(px,h,z+.331,(w-.633)*.488,.16,.061,row?walnut:tone,-4);
        f.box(px,h,z+.369,.169,.067,.012,brass,.068,.27);
        f.box(px,h+.014,z+.381,.11,.022,.026,cream,.043,.11);
      }
    }else if(kind==='cafe'||kind==='patisserie'){
      const steps=Math.floor((w-.572)/.232);
      for(let i=0;i<steps;i++){
        const u=x+d*(i+.5)*(w-.572)*.5/steps;
        f.box(u,floor+.452,z+.311,.048,.608,.069,kind==='cafe'?oak:0x9e4b31,-4);
      }
    }else if(kind==='hotel'){
      for(let i=-2;i<=2;i++){
        const h=.213+.084*(2-Math.abs(i));
        f.box(px+i*.144,floor+.439,z+.333,.109,h*1.21,.042,tone,-4,.22);
        f.box(px+i*.144,floor+.439,z+.36,.019,h,.014,brass,.05,.356);
      }
    }else{
      coffer(f,px,floor+.475,z+.339,(w-.55)*.48,.503,tone);
      if(kind==='cinema'){
        for(let j=0;j<3;j++)f.box(px,floor+.422+j*.075,z+.391,.394-.073*j,.025,.016,brass,.097,.343);
      }else f.box(px,floor+.475,z+.386,.112,.112,.019,brass,.063,.27,[0,0,Math.PI/4]);
    }
  }
  // A narrow shadow below the projecting slab and at the plinth.
  f.box(x,floor+.765,z+.332,w-.165,.038,.044,shade);
  f.box(x,floor+.006,z,w+.106,.01,.846,shade);
}
function rug(f,x,d,floor,tone,kind){
  const wide=kind==='cinema'||kind==='hotel'?1.931:1.485;
  f.box(x,floor+.011,-d*.5,wide,.018,d-.083,tone,.074);
  for(const v of [-1,1]){
    for(const t of [.058,.101])f.box(x+v*(wide*.5-t),floor+.023,-d*.5,t<.09?.018:.009,.005,d-.176,brass,.098);
    f.box(x,floor+.023,-d*.5+v*(d*.5-.088),wide-.116,.005,.023,brass,.096);
  }
  for(let j=.29;j<d-.21;j+=.293)for(const v of [-1,1]){
    f.box(x+v*(wide*.5-.175),floor+.024,-j,.061,.006,.061,brass,.079,0,[0,Math.PI/4,0]);
  }
}
function table(b,f,block,x,z,floor,tone,k){
  // Two stools share a pedestal table. Give each its own rounded footprint.
  b.tube(x,floor,z,x,floor+.083,z,.275,iron,.032,.36,12);
  b.tube(x,floor+.054,z,x,floor+.702,z,.048,brass,.059,.47,10);
  b.tube(x,floor+.69,z,x,floor+.75,z,.453,oak,-4,.065,16);
  b.tube(x,floor+.75,z,x,floor+.782,z,.438,cream,-3,.044,16);
  block('cafe table',x,floor,z,.852,.782,.852);
  block('table flowers',x,floor+.775,z,.203,.389,.196);
  for(const d of [-1,1]){
    const u=x+d*.754;
    b.tube(u,floor,z,u,floor+.447,z,.036,brass,.079,.35,8);
    b.tube(u,floor,z,u,floor+.061,z,.185,iron,.04,.22,10);
    f.tube(u,floor+.438,z,u,floor+.501,z,.211,tone,.166,.09,12);
    block('stool',u,floor,z,.42,.501,.42);
    f.tube(x+d*.251,floor+.78,z,x+d*.251,floor+.804,z,.119,cream,.104,0,12);
    f.tube(x+d*.251,floor+.801,z,x+d*.251,floor+.908,z,.054,tone,.121,.096,10,1.17);
  }
  f.tube(x,floor+.782,z,x,floor+.956,z,.047,k%2?fern:brass,.124,.183,8,.75);
  for(let i=-1;i<=1;i++){
    f.tube(x,floor+.948,z,x+i*.07,floor+1.123,z,.007,fern);
    f.orb(x+i*.07,floor+1.118,z,.048,.052,.048,i?0xc83e2c:cream,.114);
  }
}
function vitrine(b,f,block,x,z,floor,tone,kind,id,model,displays){
  const large=kind==='toys',side=x<0?-1:1;
  const top=large?.48:.702,d=large?1.293:1.031;
  b.box(x,floor+top*.5,z,d-.126,top,d-.112,tone,-4);
  b.box(x,floor+.065,z,d-.05,.104,d-.057,walnut,-4);
  f.box(x,floor+top-.08,z,d-.044,.025,d-.044,brass,.148,.285);
  b.box(x,floor+top,z,d,.06,d,cream,-3);
  block('display plinth',x,floor,z,d,top+.03,d);
  let file=model;
  if(large&&side>0)file=id===19?'ornaments':id===29?'ice_castle':id===13?'nutcracker':'gift_tower';
  if(kind==='hotel')file=side>0?'gift_tower':id===20?'liberty':'nutcracker';
  displays.push({file,x,y:floor+top+.03,z,height:large?1.78:1.231,maxW:d-.065,maxD:d-.065,angle:-side*.854});
}
function postWall(b,f,block,w,rear,floor,id,colour,displays,kit,root){
  const y=floor,wide=w*.5-.251;
  b.box(0,y+1.45,rear,w-.38,2.921,.158,id===5?0x795041:0x56463c,-2);
  for(const d of [-1,1]){
    const u=d*1.716;
    b.box(u,y+1.485,rear+.149,1.395,1.605,.192,walnut,-4);
    // Apartment mail is sorted by floor. The same 3A–1B labels appear
    // on the six cast doors in the lobby and on the mail-sorting board.
    if(d===(id===5?-1:1)){
      b.box(u,y+1.485,rear+.212,1.25,1.19,.116,brass,.08,.314);
      for(let j=0;j<2;j++)for(let k=0;k<3;k++){
        const dx=u+(j-.5)*.6,dy=y+1.105+k*.38;
        f.box(dx,dy,rear+.264,.579,.357,.058,j?0x205c55:0x214c54,.065,.137);
        f.box(dx,dy+.093,rear+.298,.409,.038,.012,iron);
        f.box(dx,dy+.118,rear+.312,.431,.017,.034,brass,.078,.324);
        f.tube(dx+.214,dy-.088,rear+.282,dx+.214,dy-.088,rear+.314,.028,brass,.082,.462);
        f.box(dx+.214,dy-.088,rear+.315,.006,.026,.005,iron);
        if((j+id+k)%3===1)f.box(dx,dy+.059,rear+.31,.244,.058,.016,cream,.064,0,[-.144,.015,0]);
      }
      print(kit,root,'mail-tags',u,y+1.485,rear+.311,1.2,1.14,0,.114,[400,384],true);
    }else{
      f.box(u,y+1.487,rear+.25,1.236,1.384,.039,colour,-4);
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const dx=u+j*.376,dy=y+1.485+k*.401;
        f.box(dx,dy,rear+.268,.346,.362,.064,walnut,-4);
        f.box(dx,dy+.127,rear+.299,.14,.037,.01,cream,.071);
        if((k+id+j)%4){
          f.tube(dx,dy+.062,rear+.272,dx,dy+.062,rear+.345,.014,brass,.086,.264,6);
          f.box(dx,dy-.027,rear+.328,.037,.173,.022,honey,.12,.287);
          f.box(dx+.018,dy-.091,rear+.328,.056,.034,.022,honey,.12,.287);
          f.orb(dx,dy+.034,rear+.329,.045,.046,.019,brass,.077,.34);
        }
      }
    }
    f.tube(u-.537,y+2.358,rear+.358,u+.537,y+2.358,rear+.358,.036,brass,.26,.29,12);
    b.box(d*(wide-.123),y+1.29,-1.62,.176,2.562,2.412,colour,-4);
    block('lobby panels',d*(wide-.123),y,-1.62,.354,2.562,2.412);
    for(let i=0;i<5;i++)f.box(d*(wide-.245),y+1.31,-.713-i*.446,.095,2.314,.048,brass,.05,.24);
  }
  const u=id===5?-1:1;
  const x=u*(wide-.67),z=-2.171;
  b.box(x,y+.246,z,.815,.425,1.272,colour,-4);
  b.box(x,y+.464,z,.84,.127,1.377,claret,.148);
  b.box(x+u*.363,y+.711,z,.168,.554,1.378,claret,.146);
  block('lobby seat',x,y,z,.897,1.052,1.386);
  vitrine(b,f,block,-x,z,y,colour,'stoop',id,id===5?'nutcracker':'snowman',displays);
  b.box(0,y+1.295,rear+.162,1.72,2.615,.193,colour,-4);
  for(const d of [-1,1])coffer(f,d*.405,y+1.225,rear+.262,.754,2.312,walnut);
  title(root,kit,id,0,y+2.526,rear+.306,1.427,.227);
  for(const d of [-1,1])f.box(d*.089,y+1.291,rear+.337,.038,.511,.057,brass,.097,.499);
}
function theatre(b,f,l,block,w,rear,id,colour,root,kit){
  // Small box-office proscenium. The side drapes are pleated geometry.
  const width=Math.min(w-1.49,8.27),front=rear+.874;
  const velvet=id===7?claret:0x203755;
  b.box(0,.302,rear+.56,width,.581,1.109,walnut,-4);
  b.box(0,.61,rear+.56,width+.047,.059,1.143,brass,.068,.293);
  block('proscenium',0,0,rear+.56,width,3.333,1.195);
  b.box(0,1.961,rear+.42,width,2.667,.233,iron);
  for(const d of [-1,1]){
    for(let j=0;j<14;j++){
      const x=d*(1.215+j*.196),z=front+Math.cos(j*2.68)*.104;
      b.tube(x,.635,z,x,3.309,z,.144,j%2?velvet:colour,.089,.034,9,.78);
    }
    b.box(0,1.985+d*1.292,front-.061,width+.17,.13,.127,brass,.09,.33);
    for(let i=0;i<33;i++)l.dot((i-16)*.239,1.985+d*1.307,front+.039,.121,.59);
  }
  print(kit,root,'subway',0,2.185,front-.25,2.253,1.595,0,.146,[768,540]);
  for(const d of [-1,1]){
    const tx=d*(width*.5+.13);
    b.box(tx,1.97,front,.245,2.747,.296,velvet,-4);
    for(const k of [-1,1])f.box(tx+k*.075,1.97,front+.16,.027,2.573,.042,brass,.112,.23);
  }
}
function sidePanels(f,w,depth,floor,colour){
  const n=Math.ceil((depth-1.38)/1.38),space=(depth-1.38)/n;
  for(const d of [-1,1]){
    const x=d*(w*.5-.184);
    for(let k=0;k<n;k++){
      const z=-1.37-(k+.5)*space;
      f.box(x,1.204+floor,z,.087,2.404,space-.024,walnut,-4);
      f.box(x-d*.041,1.344+floor,z,.063,1.804,space-.112,colour,-4);
      f.box(x-d*.071,1.394+floor,z,.042,1.512,space-.22,0x94582e,-4,.082);
    }
    f.box(x,2.444+floor,-(depth+1.38)*.5,.208,.131,depth-1.38,oak,-4);
  }
}
// Dim deep wall returns and upward-facing highlights once in vertex
// colours. This leaves the three original postal stops, street lighting,
// daylight shadow map, reflections and window glow alone.
function balance(batch,w,depth){
  const {p,n,c,fx}=batch;
  for(let i=0,j=0;i<p.length;i+=3,j+=2){
    if(p[i+2]>-.194||p[i+1]>3.645||fx[j]>.481)continue;
    const wall=Math.min(1,Math.max(0,Math.min(w*.5-Math.abs(p[i]),depth+p[i+2])));
    const lift=Math.max(0,Math.min(p[i+1]-.16,1));
    const light=(.68+.14*wall+.069*lift)*(1-.083*Math.max(0,n[i+1]));
    c[i]*=light;
    c[i+1]*=light+.059;
    c[i+2]*=light+.114;
  }
}
// These small items disappear with distance, but their collision volumes
// stay put. Keep an orbiting camera out of the hardware on top of the desk.
function hardware(block,x,y,z,width,kind){
  const high={toys:.577,clock:.63,books:.74,florist:.92,patisserie:.742,
    cinema:.808,cafe:.876,stoop:.724,hotel:.787}[kind];
  block('counter display',x,y,z,width-.221,high,.568);
}
function detailsAt(root,kit,model){
  let piece;
  return distance=>{
    if(!piece&&distance<13.4){
      const f=new Batch();
      fitCounter(f,model,seeded(98211+model.id*1063));
      balance(f,model.w,model.depth);
      piece=parts(f,root,kit,'Counter fittings • '+root.name,false,false);
    }
    if(piece)piece.visible=distance<15.4;
  };
}
export function showroom({id,root,b,f,l,kind,colour,block,kit,w,hotel,theatre:venue,stoop,model,displays,depth,desk:z,doorX:x,floor}){
  const rear=-depth+.269,wide=w*.5;
  const width=id===12?1.583:kind==='florist'?1.838:stoop?1.705:hotel?2.761:2.29;
  const tone=id===18?fern:kind==='patisserie'?0x762f26:colour;
  const carpet=kind==='cafe'||kind==='patisserie'?fern:kind==='books'||id%4===1?0x204754:claret;
  rug(f,x,-z+.044,floor,carpet,kind);
  desk(b,f,block,x,z,floor,width,tone,kind);
  hardware(block,x,floor+.948,z,width,kind);
  if(stoop)postWall(b,f,block,w,rear,floor,id,colour,displays,kit,root);
  else{
    sidePanels(f,w,depth,floor,colour);
    if(venue)theatre(b,f,l,block,w,rear,id,colour,root,kit);
    else{
      const sz=Math.min(3.076,w-1.027),u=Math.max(-wide+sz*.5+.4,Math.min(x,wide-sz*.5-.4));
      const dz=rear+.384;
      coffer(b,u,2.75,dz,sz,.652,colour);
      title(root,kit,id,u,2.755,dz+.057,sz-.226,.516);
    }
    for(const d of [-1,1]){
      const extent=wide-d*x;
      if(extent<3.014)continue;
      const v=depth<4?-1.957:depth<5?-2.631:-3.214;
      if(kind==='cafe'||kind==='patisserie'){
        if(extent>3.802)table(b,f,block,d*(wide-1.665),v,floor,tone,id);
      }else if((kind==='toys'||hotel||kind==='books')&&extent>3.447){
        vitrine(b,f,block,d*(wide-1.281),v,floor,tone,kind,id,model,displays);
      }
    }
  }
  // Wall shelves, cases and gallery boards never extend through the depth
  // of the adjacent building, even on the short L-shaped corner parcel.
  block('shop shelving',0,floor,rear+.208,w-.33,3.14,.441);
  // Shallow lots need a closed cupboard behind the sales desk. A narrow
  // slot there could otherwise trap a visitor against the back shelving.
  const gap=-rear+z-.762;
  if(gap>0&&gap<.79){
    b.box(x,floor+.377,rear+.38+gap*.5,width-.189,.754,gap+.045,walnut,-4);
    block('under-counter storage',x,floor,rear+.38+gap*.5,width-.189,.754,gap+.045);
  }
  for(const d of [-1,1]){
    const u=x+d*(width*.5-.166),y=stoop?3.126:2.692;
    b.tube(u,3.995,z,u,y+.164,z,.013,brass,.064,.272);
    block('pendant',u,y-.158,z,.391,.419,.391);
    b.tube(u,y,z,u,y+.233,z,.194,colour,-4,.1,12,.47);
    f.tube(u,y-.021,z,u,y+.023,z,.197,brass,.084,.387,12);
    b.orb(u,y-.041,z,.106,.111,.106,honey,.68,0,8);
    l.dot(u,y-.071,z+.069,.285,.46,honey);
  }
  balance(b,w,depth);balance(f,w,depth);
  return detailsAt(root,kit,{id,kind,x,z,y:floor+.948,width,tone,w,rear,floor,depth});
}

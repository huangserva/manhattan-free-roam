import * as T from 'three';
import { env, carMaterial } from '../shaders.js';
import { frame, Batch, Bulbs, seeded } from './batch.js';
import { contacts } from './footing.js';
import { panes, paving } from './surfaces.js';

const gild=0xc58b47, brass=0x825328, stone=0xb8a992, lightStone=0xd5c5ad,
      slate=0x202528, ebony=0x201b18, cedar=0x4f281b, fir=0x143e31;
const names=['WINTER  POST','HOLLIS','FIFTH & FIR','NORTHLIGHT',
  'VELVET','THE  CARRIAGE','JUNIPER','A.  BELL',
  'THE  ARCADE','BIRCH  HOUSE','VERNE  &  CO.','EVERGREEN',
  'WREN','MAISON  ÉTOILE','WEST  &  CO.','BRASS  LANE'];
const inks=[0x112e2a,0x482026,0x162634,0x1e3026,0x3f1721,0x2d211d,0x182e2a,0x141c2d];
function typeMaterial(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=2048;
  const c=canvas.getContext('2d');
  c.fillStyle='#ffe2a6';c.strokeStyle='#d5a35c';
  for(let i=0;i<16;i++){
    c.save();c.translate(512,i*128+64);c.textBaseline='middle';c.textAlign='center';
    c.font='500 62px Georgia, "Times New Roman", serif';
    const s=names[i],track=11;
    const widths=Array.from(s,a=>c.measureText(a).width+track);
    const w=widths.reduce((a,b)=>a+b)-track;
    let x=-w/2;
    for(let j=0;j<s.length;j++){c.fillText(s[j],x+(widths[j]-track)/2,3);x+=widths[j];}
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      c.lineWidth=2;c.beginPath();c.moveTo(w/2+42,0);c.lineTo(445,0);c.stroke();
      c.translate(467,0); c.rotate(Math.PI/4); c.strokeRect(-10,-10,20,20);
      c.fillRect(-4,-4,8,8);c.restore();
    }
    c.restore();
  }
  const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;
  return new T.ShaderMaterial({uniforms:{atlas:{value:tex},night:env.uNight},
    vertexShader:`varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 t;uniform sampler2D atlas;uniform float night;
      void main(){vec4 gold=texture2D(atlas,t);if(gold.a<.08)discard;
        gl_FragColor=vec4(gold.rgb*(.82+.52*night),gold.a);}`,transparent:true,depthWrite:false});
}

function labelGeometry(root,labels,type){
  const pos=[],uv=[],idx=[];
  for(const [x,y,z,w,i] of labels){
    const b=pos.length/3, h=w/8, lo=1-(i+1)/16;
    pos.push(x-w/2,y-h/2,z,x+w/2,y-h/2,z,x+w/2,y+h/2,z,x-w/2,y+h/2,z);
    uv.push(0,lo,1,lo,1,lo+1/16,0,lo+1/16);idx.push(b,b+1,b+2,b,b+2,b+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const obj=new T.Mesh(g,type);obj.renderOrder=4;obj.name='Gold leaf shop lettering';root.add(obj);
}
function chandelier(b,l,x,y,z,tone=0xffd48a) {
  b.tube(x,y+.14,z,x,3.09,z,.009,brass,0,.62,5);
  b.tube(x,y-.08,z,x,y+.13,z,.175,tone,.59,.10,10,.55);
  b.tube(x,y-.1,z,x,y-.08,z,.174,brass,0,.7,10);
  l.dot(x,y-.12,z,.16,.6);
}

function firTree(b,l,x,z,height,rng,y=.46){
  b.tube(x,y,z,x,y+.20,z,.18,0x764328,0,.10,8,1.28);
  for(let j=0;j<6;j++){
    const h=(.1+j*.126)*height, r=(.265-j*.034)*height;
    b.tube(x,y+h,z,x,y+h+height*(.29-j*.004),z,r,j%2?0x144339:0x1a4c36,0,.04,11,.08);
    for(let k=0;k<7-j*.6;k++){
      const a=k*2.4+j;
      l.dot(x+r*.97*Math.cos(a),y+h+.036*rng(),z+r*.97*Math.sin(a),.046+rng()*.025,.45+rng()*.65);
    }
    const a=j*2.41;
    b.orb(x+r*Math.cos(a),y+h,z+r*Math.sin(a),.061,.067,.061,j%2?0xae191b:gild,.1,.67,5);
  }
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    b.tube(x,y+height+.067,z,x+.132*Math.sin(a),y+height+.067+.132*Math.cos(a),z,.038,gild,.48,.42,5,.04);
  }
  l.dot(x,y+height+.09,z,.095,1.05);
}
function stock(b,l,root,displays,cx,w,id,rng){
  const baseColor=id%3===1?0x913a32:id%3===0?0x24574a:0x6b432b;
  const toy=(name,x,y,z,h,yaw=0,cap=2.0)=>{
    displays.push({root,name,x,y,z,h,yaw,cap});
  };
  const flip=id%2?1:-1;
  // Joinery and the back-lit ceiling are behind the glazing, in the original
  // building footprint. Passing the window reveals the sides of the displays.
  b.box(cx,1.81,-1.78,w,3.62,.095,baseColor,.06);
  b.box(cx,3.20,-.81,w,.16,1.97,0x92785e);
  b.box(cx,.17,-.85,w,.21,1.94,cedar);
  for(const x of [cx-w*.5,cx+w*.5])b.box(x,1.75,-.825,.14,3.5,1.88,cedar);
  for(let k=-2;k<=2;k++){
    const x=cx+k*w*.18;
    b.box(x,1.52,-1.69,w*.169,2.45,.055,id%2?0x2e211c:0x47281e);
    b.box(x,1.5,-1.65,w*.152,2.33,.054,baseColor,.18);
    b.box(x,1.49,-1.62,w*.144,2.23,.02,id%3===0?0x365949:id%3===1?0x623c30:0x874128,.18);
    if(k%2===0)chandelier(b,l,x,2.52+rng()*.14,-1.18);
  }
  // The two side curtains are pleated to pick up changing highlights.
  for(const d of [-1,1]){
    for(let i=0;i<6;i++){
      b.box(cx+d*(w*.49-.084*i),1.74,-.60+Math.sin(i*2)*.08,.14,2.82,.18,
        i%2?0x722229:0x490f1c,.08,.08,d*(i%2?.3:-.3));
    }
  }
  const table=cx+flip*.82;
  const side=cx-flip*w*.288;
  b.box(table,.475,-.85,2.42,.293,1.11,0x46251c);
  // Local pools of light below the pendants and gilt fan motifs in the backdrop.
  if([0,2,4,8,11,12,14].includes(id)){
    const disk=new T.TorusGeometry(.683,.019,4,34);
    b.solid(disk,table,1.539,-1.58,1,1,1,gild,.34,.41);
    for(let j=-11;j<=11;j++){
      const a=j*.113;
      b.tube(table,1.35,-1.575,table+1.14*Math.sin(a),1.35+1.14*Math.cos(a),-1.575,.013,gild,.32,.42,4,.53);
    }
  }
  for(let j=0;j<5;j++){
    const hx=cx+(j-2)*.85;
    const hy=2.2+.223*Math.cos(j*1.18+id);
    b.tube(hx,hy,-1.348,hx,3.11,-1.348,.005,brass,.13,.28,4);
    b.orb(hx,hy,-1.348,.069,.081,.069,j%2?0xad2225:0xd4a961,.22,.59);
    l.dot(hx-.024,hy+.015,-1.272,.04,.56);
  }
  b.box(table,.636,-.85,2.49,.054,1.14,gild,0,.61);
  b.box(table,.685,-.85,2.5,.06,1.18,0x65262a);
  if(id%4===2||id===7||id===15)firTree(b,l,side,-.96,1.92+rng()*.34,rng);
  else {
    // Staggered books on real shelves with books in staggered heights and a shaded lamp.
    for(const dx of [-.722,.722]){
      b.box(side+dx,1.229,-.938,.09,1.71,.618,cedar,.11);
      b.box(side+dx,1.229,-.626,.021,1.71,.025,brass,.06,.38);
    }
    b.box(side,2.09,-.923,1.53,.079,.629,cedar);
    for(let r=0;r<3;r++){
      const top=.68+r*.478;
      b.box(side,top-.044,-.86,1.44,.08,.52,cedar);
      for(let j=0;j<10;j++){
        const height=.215+.199*rng();
        const x=side-.612+j*.131, z=-.765+rng()*.07;
        b.box(x,top+height*.5,z,.107,height,.26,[0x5d2927,0x2c4a4a,0x8d643a,0xa95a45,0x43405a][(j+r)%5],.13);
        b.box(x,top+height*.78,z+.133,.082,.019,.012,gild,.15,.38);
      }
    }
  }
  if(id===1||id===11) toy('nutcracker',table,.72,-.91,1.72,Math.PI/4);
  if(id===2||id===12) toy('toy_train',table,.72,-.93,1.26,.025,2.32);
  if(id===0||id===14) toy('gingerbread_house',table,.72,-.91,1.23,.04);
  if(id===4||id===10) toy('gift_box',table,.72,-.91,1.03,.13);
  if(id===13) toy('snowman',table,.72,-.92,1.47,-.10);
  if(![0,1,2,4,10,11,12,13,14].includes(id)){
    // The base is at display height, so the tree does not pierce the plinth.
    firTree(b,l,table,-.96,1.58+rng()*.32,rng,.718);
  }
  for(let j=0;j<5;j++){
    const h=.17+rng()*.32, size=.23+rng()*.11;
    const x=table+(j<3?1:-1)*(.69+.26*(j%3)),z=-.41-rng()*.25;
    b.box(x,.73+h*.5,z,size,h,size,[0xab2d2e,0xd09e43,0x2e6652][j%3],.12,.12);
    b.box(x,.73+h*.5,z,size*.17,h+.009,size+.009,gild,.15,.45);
  }
}


function arcade(b,l,root,displays,c,w,id,labels,glass,rng){
  const edge=w/2-.24, wood=inks[id%8];
  stock(b,l,root,displays,c,w,id,rng);
  b.box(c,.29,-.76,w,.32,1.94,slate);
  b.box(c,.42,-.755,w,.047,2.,brass,.01,.72);
  b.box(c,.12,.09,w,.24,.38,slate);
  b.box(c,3.62,-.16,w,1.03,.48,ebony);
  b.box(c,3.615,.146,w-.245,.634,.161,wood);
  labels.push([c,3.61,.236,Math.min(w*.73,5.2),id]);
  for(const y of [3.294,3.94])b.box(c,y,.21,w-.21,.036,.103,gild,0,.66);
  b.box(c,4.07,.093,w,.18,.64,lightStone);
  b.box(c,4.198,.08,w,.088,.82,stone);
  b.box(c,4.285,.09,w,.099,.81,0xb5af9a);
  const d=id%2?1:-1;
  const door=c+d*(edge-.663);
  const win=c-d*.66;
  const span=2*edge-1.32;
  glass.push([win,1.82,.083,span,2.77],[door,1.65,-.16,1.24,2.82]);
  b.box(door,1.61,-.35,1.27,3.13,.10,wood);
  b.box(door,1.78,-.26,1.03,1.89,.107,0x684327,.26,.18);
  b.box(door,1.8,-.197,.945,1.73,.02,0x261e1c);
  for(const x of [door-.59,door+.59,door]){
    b.box(x,1.59,-.11,.06,2.88,.13,brass,0,.46);
    if(x===door)for(const s of [-1,1])b.tube(x+s*.109,1.08,.006,x+s*.109,1.49,.006,.022,gild,.0,.81);
  }
  if(id%2===0 || id%3===0){
    const wreath=new T.TorusGeometry(.291,.082,6,17);
    b.solid(wreath,door,1.97,.011,1,1,1,fir,.07,.04);
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7, x=door+Math.sin(a)*.29,y=1.97+Math.cos(a)*.29;
      l.dot(x,y,.109,.045,.75);
      if(i%3===0)b.orb(x,y,.095,.052,.052,.047,0xc52231,.23,.28,5);
    }
    for(const s of [-1,1])b.box(door+s*.076,1.599,.113,.081,.25,.042,0xad2121,.13,.075,[0,0,s*.3]);
  }
  b.box(door,.096,.055,1.4,.19,.65,stone);
  b.box(door,.36,.061,1.25,.32,.401,wood);
  b.box(door,.26,.27,1.20,.11,.028,brass,0,.7);
  // A projecting, bronze-framed transom and deep reveals.
  for(const x of [c-edge,c+edge,door- d*.662]){
    b.box(x,1.66,-.084,.122,3.26,.52,wood);
    b.box(x,1.67,.18,.035,3.21,.04,gild,.0,.6);
  }
  for(let j=1;j<3;j++){
    const x=win+span*(j/3-.5);
    b.box(x,1.812,.107,.037,2.77,.11,ebony);
    b.box(x,1.812,.17,.019,2.77,.029,brass,0,.63);
  }
  for(let j=1;j<12;j++)b.box(win+span*(j/12-.5),2.958,.12,.022,.41,.07,brass,0,.37);
  for(const y of [2.75,3.14]){
    b.box(c,y,.157,2*edge,.056,.17,slate);
    b.box(c,y+.021,.244,2*edge,.023,.032,gild,.05,.7);
  }
  b.box(c,3.223,.337,2*edge+.17,.13,.852,wood);
  b.box(c,3.174,.735,2*edge+.21,.058,.12,brass,.1,.56);
  b.box(c,3.133,.431,2*edge,.015,.042,0xffdc93,.87);
  for(let j=0;j<11;j++)l.dot(c+edge*(2*(j+.5)/11-1),3.136,.758,.057,.78,0xffdd94);
  if(id%3!==1){
    for(let j=0;j<27;j++){
      const a=j/26, x=c+edge*(a*2-1),y=3.125-Math.abs(Math.sin(a*Math.PI*2))*.27;
      b.orb(x,y,.669,.169,.091+.04*rng(),.119,j%2?0x18402a:0x0c3121,.02,.016,5);
      l.dot(x+.05*rng(),y+.09*rng()-.078,.79,.041+.022*rng(),.48+rng()*.63);
      if(j%4===1)b.orb(x,y-.074,.778,.063,.069,.063,j%3?0xba2223:0xdaab54,.11,.45,5);
    }
  }
}
function limestone(b,l,x){
  b.box(x,2.035,.09,.431,4.065,.54,stone);
  b.box(x,.36,.181,.54,.71,.59,slate);
  b.box(x,.73,.15,.524,.086,.61,lightStone);
  for(let j=0;j<6;j++)b.box(x,1.004+.475*j,.326,.409,.458,.123,j%2?0xb8aa98:0xc0b09b);
  b.box(x,3.939,.213,.532,.185,.61,stone);
  // Tapered brass lantern with a ribbed opal lens.
  b.box(x,2.3,.446,.264,1.13,.17,slate);
  b.box(x,2.31,.57,.175,.83,.18,0xffd08a,.65);
  for(const s of [-1,0,1])b.box(x+s*.095,2.31,.671,.014,.87,.023,brass,0,.66);
  for(const y of [1.868,2.75])b.box(x,y,.561,.272,.058,.318,gild,.03,.4);
  l.dot(x,2.33,.71,.39,.33,0xffc473);
}
function upper(b,w,num){
  const stride=w/num;
  const ash=0x8e8373;
  for(let i=0;i<num;i++){
    let c=stride*(i+.5);
    for(let j=0;j<5;j++){
      const y=4.3+j*3.3;
      b.box(c,y+.565,.098,stride*.546,.113,.232,ash);
      b.box(c,y+.66,.11,stride*.554,.067,.28,0x9e9e9b);
      if(j<4)b.box(c,y+2.751,.07,stride*.54,.132,.199,ash);
    }
    if(i>0){
      const x=stride*i;
      b.box(x,12.,.086,.25,15.31,.188,0x766d62);
      for(let j=-1;j<=1;j++)b.box(x+j*.11,11.991,.207,.069,15.2,.121,0x958970);
      b.box(x,4.61,.11,.503,.476,.442,ash);
      for(let j=-2;j<=2;j++)b.box(x+j*.064,4.678,.33,.024,.201-.036*Math.abs(j),.023,gild,.32,.5);
    }
  }
  b.box(w/2,19.67,.12,w,.28,.44,0x817767);
  b.box(w/2,19.92,.169,w,.17,.54,0xa6a59f);
}
function gardens(root){
  const beds=[],obstacles=[];
  root.userData.obstacles=obstacles;
  root.userData.contacts=(field)=>{
    for(const [x,z] of beds)field.box('fir planter',465+.8746*x-.4848*z,0,-239.5+.4848*x+.8746*z,3.69,.73,.862,-Math.atan2(.4848,.8746),root);
  };
  root.userData.blocked=(x,y,z)=>{
    if(y<-.5||y>.73)return false;
    x-=465;z+=239.5;
    const e=x*.8746+z*.4848, n=z*.8746-x*.4848;
    if(Math.abs(Math.abs(n)-5.21)>.716 || e<27 || e>75)return false;
    for(const [e0,n0] of beds)if(Math.abs(e-e0)<2.16&&Math.abs(n-n0)<.716)return true;
    return false;
  };
  const g=frame(root,465,0,-239.5,-Math.atan2(.4848,.8746));
  paving(g);
  const b=new Batch(),l=new Bulbs(),rng=seeded(1207);
  for(const side of [-1,1]){
    const row=side<0?[29.5,38.5,47,55.5,61.5,70.5]:[30,38.5,47,55.5,64,72.5];
    for(const x of row){
      const z=side*5.21;
      beds.push([x,z]);
      for(let n=-1;n<=1;n++){
        const u=x+n*1.24;
        obstacles.push(465+.8746*u-.4848*z,-239.5+.4848*u+.8746*z,.856);
      }
      b.box(x,.165,z,3.6,.328,.77,0x272f39);
      b.box(x,.314,z,3.69,.079,.862,brass,0,.43);
      b.box(x,.348,z,3.55,.11,.76,0x101914);
      for(let j=0;j<18;j++){
        const x1=x-1.64+j*.194,y=.484+rng()*.095;
        b.orb(x1,y,z,.237,.18+rng()*.068,.307,j%2?0x214535:0x174033,.02,.03,5);
        if(j%4!==0)b.orb(x1,y+.13,z+.116*(rng()-.5),.219,.093,.24,0x949eaf,.02,.01,5);
        l.dot(x1,y+.04*rng(),z-side*.32,.038+rng()*.043,.33+rng()*.52,0xffc574);
      }
      b.box(x,.268,z-side*.388,3.32,.027,.034,0xfbd291,.36);
    }
  }
  b.build(g,'Channel Gardens • snow-capped evergreen beds');l.build(g);
}
export function promenade(faces) {
  const main=new T.Group(), type=typeMaterial();
  main.name='Channel Gardens • Advent windows';
  const displays=[];
  for(const face of faces){
    const {x0,z0,x1,z1,geometry,start}=face;
    const length=Math.hypot(x0-x1,z0-z1), bay=geometry.attributes.aUv.getX(start+1);
    const root=frame(main,x1,0,z1,Math.atan2(z1-z0,x0-x1));
    const no=(x1>x0?8:0)+(length>30?4:0);
    const b=new Batch(), l=new Bulbs(), glass=[],signs=[],rng=seeded(931+no);
    const w=length/4;
    for(let i=0;i<4;i++)arcade(b,l,root,displays,w*(i+.5),w,no+i,signs,glass,rng);
    for(let i=0;i<=4;i++)if(length<30 || (x1>x0 ? i!==4:i!==0))limestone(b,l,i*w);
    upper(b,length,bay);
    b.build(root,'Limestone, bronze and holiday windows');
    l.build(root);panes(root,glass);labelGeometry(root,signs,type);
  }
  gardens(main);
  main.userData.shadows=contacts(main);
  // Only the display pieces depend on the Christmas scene. Reuse the actual
  // models when ready, keeping slow texture downloads out of this module.
  main.userData.stock = props => {
    const fine=[];
    for(const {root,name,x,y,z,h,yaw,cap} of displays){
      const prop=props.get('xmas_'+name+'_hd.glb');
      if(!prop)continue;
      const model=new T.Mesh(prop.geo,carMaterial(prop.map,.16,.60,0,prop.bump));
      const sx=Math.abs(Math.sin(yaw)),co=Math.abs(Math.cos(yaw));
      const scale=Math.min(h/prop.size.y,cap/(prop.size.x*co+prop.size.z*sx),1.22/(prop.size.x*sx+prop.size.z*co));
      model.name='Window • '+prop.file;model.position.set(x,y,z);model.rotation.y=yaw;
      model.scale.setScalar(scale);root.add(model);fine.push(model);
    }
    main.updateMatrixWorld(true);
    const centers=fine.map(o=>o.getWorldPosition(new T.Vector3()));
    const facing=fine.map(o=>new T.Vector3(0,0,1).applyQuaternion(o.parent.quaternion));
    const to=new T.Vector3();
    main.userData.detail=(_,eye)=>{
      for(let i=0;i<fine.length;i++){
        to.subVectors(eye,centers[i]);
        // Do not render hidden gifts through the back or at grazing angles.
        fine[i].visible=to.lengthSq()<24*24 && to.dot(facing[i])>.231*to.length();
      }
    };
  };
  return main;
}

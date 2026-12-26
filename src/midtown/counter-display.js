// Mechanical displays fitted to the existing brass stands. Artwork is printed
// once. Moving parts use the same world coordinates and lighting as the room.
import {Batch,frame} from './batch.js';
import {L} from '../lang.js';

const gold=0xf4c577, steel=0x293342, ruby=0xaf2734, cream=0xffe5ac;
const progress=(x)=>Math.max(0,Math.min(1,x));

function printPlate(plate,id,won=false) {
  const ink=plate.material.uniforms.map.value;
  const paper=ink.image,c=paper.getContext('2d');
  c.save();c.scale(paper.width/482,paper.height/292);
  const gradient=c.createLinearGradient(0,0,0,292);
  gradient.addColorStop(0,id===1?'#651b2d':id===4?'#174642':'#12394d');
  gradient.addColorStop(1,'#0f1c29');
  c.fillStyle=gradient;c.fillRect(0,0,482,292);
  c.strokeStyle='#dda965';c.lineWidth=2;
  c.strokeRect(7,7,468,278);c.strokeRect(11,11,460,270);
  c.fillStyle='#ffe7b3';c.textAlign='center';
  c.font='bold 21px Georgia, serif';
  c.fillText(id===1?'HART & HILL':id===4?'MILO   •   50TH ST.':'PINE & CO.',241,40);
  if(id===4){
    for(let i=1;i<44;i++)c.fillRect(24+((71*i)%432),55+((53*i)%99),2.3,2.3);
    for(let i=0;i<19;i++){
      const x=20+i*23.25,h=33+(41*i)%69;
      c.fillStyle=i%3===1?'#13242f':'#122b38';c.fillRect(x,202-h,22,h);
      c.fillStyle='#f0bf68';
      for(let j=0;j<5;j++)if((i+j)%4)c.fillRect(x+4+((i*j)%3)*5,208-h+j*6,3,4);
    }
  }
  c.fillStyle='#ffdf9e';c.font='600 20px system-ui, sans-serif';
  const label=id===1?L('←  →   选书      Q   翻开月牙','←  →   CHOOSE      Q   OPEN THE MOON')
    :id===4?L('按住 Q 上发条，满格松开','HOLD Q   •   RELEASE WHEN FULL')
    :L('指针对准金色区域时按 Q','PRESS Q IN THE GOLD BAND');
  c.fillText(won?L('—   已 盖 章   —','—   POSTMARKED   —'):label,241,267,424);
  c.restore();ink.needsUpdate=true;
}

// Three gilt editions with individual hinges. The cover swings clear to
// reveal an illustrated bookplate when the reader finds the right volume.
function bookshop(root){
  const books=[];
  for(let i=0;i<3;i++){
    const book=frame(root,(i-1)*.142,-.008,.006),cover=frame(book,-.056,0,.016);
    const b=new Batch(),f=new Batch(),hide=[0x972b34,0x175445,0x214070][i];
    b.box(0,0,.007,.108,.139,.014,cream,.31);
    b.tube(-.054,-.072,.01,-.054,.072,.01,.009,hide,.26,.1);
    b.box(0,0,.015,.084,.113,.001,ruby,.12);
    b.orb(0,.018,.016,.023,.023,.002,gold,.58,.2,18);
    for(let j=0;j<3;j++)b.box(0,-.018-j*.009,.016,.055-j*.008,.003,.002,cream,.45);
    b.build(book,'Bookplate');
    f.box(.056,0,.002,.11,.145,.004,hide,.25);
    for(const sign of [-1,1]){
      f.box(.056,sign*.065,.005,.095,.002,.002,gold,.43,.19);
      f.box(.056+sign*.047,0,.005,.002,.13,.002,gold,.43,.19);
    }
    if(i===0)for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5,b=a+4*Math.PI/5;
      f.tube(.056+.035*Math.sin(a),.035*Math.cos(a),.006,.056+.035*Math.sin(b),.035*Math.cos(b),.006,.0036,gold,.6);
    }
    if(i===1){
      for(let j=0;j<3;j++)f.tube(.056,.007-.017*j,.006,.056,.041-.017*j,.006,.017+j*.006,gold,.57,.1,8,.04);
      f.box(.056,-.034,.006,.008,.018,.009,gold,.57);
    }
    if(i===2){
      f.orb(.056,0,.007,.031,.031,.002,cream,.52,.12,24);
      f.orb(.069,.012,.009,.026,.026,.002,hide,.24,0,24);
    }
    f.build(cover,'Gilt cover');
    books.push({book,cover});
  }
  const cursor=new Batch();
  cursor.box(0,0,0,.115,.007,.006,cream,1.13,.36);
  const bar=cursor.build(root,'Reading light');
  return game=>{
    books.forEach(({book,cover},i)=>{
      const selected=game.selected===i;
      book.position.z=selected?.037:.006;
      book.position.y=selected?.004:-.008;
      book.rotation.z=selected&&game.retry?.038*Math.sin(game.age*32):0;
      cover.rotation.y=selected&&game.won?-2.21*(1-Math.pow(1-progress(game.age/.6),3)):0;
    });
    bar.position.set((game.selected-1)*.142,-.088,.014);
  };
}

function railway(root){
  const train=frame(root,-.13,-.028,.014),b=new Batch(),station=new Batch();
  for(let i=-10;i<=10;i++)station.box(i*.02,-.058,.012,.01,.014,.024,0xa27244,.24);
  station.box(0,-.048,.015,.422,.007,.037,gold,.43,.37);
  station.box(0,-.088,.002,.4,.012,.004,steel,.4);
  station.build(root,'Milo rail');
  b.box(0,0,.006,.129,.012,.041,ruby,.28);
  b.box(-.042,.029,.006,.043,.049,.039,ruby,.36);
  b.box(-.042,.033,.027,.029,.024,.003,cream,.75);
  b.box(-.042,.055,.006,.053,.009,.048,steel,.28,.24);
  b.tube(-.024,.026,.006,.056,.026,.006,.02,0x287366,.35,.19,14);
  for(const x of [-.018,.02,.054])b.tube(x,.026,.006,x+.005,.026,.006,.022,gold,.38,.29,14);
  b.tube(.041,.04,.006,.041,.066,.006,.008,steel,.27,.16,12,1.4);
  b.orb(.059,.027,.012,.007,.007,.012,cream,1.17);
  const wheels=[];
  for(const x of [-.045,-.006,.039]){
    b.tube(x,-.005,.012,x,-.005,.035,.015,steel,.28,.23,14);
    const wheel=new Batch();
    wheel.tube(0,0,0,0,0,.004,.011,ruby,.46,.17,14);
    wheel.box(0,0,.005,.005,.022,.002,gold,.59,.26);
    wheels.push(wheel.build(frame(train,x,-.005,.035),'Spoked wheel'));
  }
  b.build(train,'Clockwork locomotive');
  const key=new Batch(),meter=new Batch();
  key.box(0,0,0,.064,.007,.007,gold,.6,.25);
  for(const x of [-.031,.031])key.tube(x,0,0,x,0,.005,.011,gold,.45,.37,12);
  const spring=key.build(frame(train,-.042,.082,.03),'Winding key');
  meter.box(.2,0,0,.4,.012,.004,gold,.83,.22);
  const fuel=meter.build(frame(root,-.2,-.088,.008),'Wind indicator');
  const plume=new Batch();
  for(let i=0;i<5;i++){
    const r=.007+.002*i;
    plume.orb(-.012*i,.007*i,0,r,r*.83,r,cream,.58,.08);
  }
  const steam=plume.build(train,'Steam');
  return game=>{
    const t=game.won?progress(game.age/1.04):0;
    const travel=t*t*(3-2*t);
    steam.visible=t>0&&t<1;
    if(steam.visible){
      steam.position.set(.041-.02*travel,.071+.051*t,.008);
      steam.scale.setScalar(Math.sin(t*Math.PI));
    }
    train.position.x=-.13+.26*travel;
    train.position.y=-.028+(game.winding?.0018*Math.sin(game.age*30):0);
    spring.rotation.z=(-game.wind+travel)*Math.PI*2;
    wheels.forEach(w=>w.rotation.z=-.26*travel/.015);
    fuel.scale.x=Math.max(.001,game.wind-travel);
  };
}

function printshop(root){
  const press=new Batch(),mark=new Batch(),cursor=new Batch(),ribbon=new Batch();
  for(const side of [-1,1]){
    press.box(0,side*.071,.01,.406,.009,.016,gold,.31,.35);
    press.box(side*.205,0,.013,.017,.166,.027,ruby,.41,.15);
    for(let i=-9;i<=9;i++)press.box(i*.02,side*.058,.008,.002,.01,.004,cream,.46);
  }
  press.build(root,'Letterpress chase');
  ribbon.box(0,0,.007,.4,.128,.01,0xd2923c,.45,.12);
  const band=ribbon.build(root,'Registration band');
  const head=frame(root,0,0,.026);
  cursor.box(0,0,0,.009,.16,.009,cream,1.13,.32);
  cursor.tube(0,0,.001,0,0,.017,.03,ruby,.46,.17,24);
  cursor.tube(0,0,.018,0,0,.021,.02,gold,.66,.23,24);
  cursor.build(head,'Press carriage');
  for(let i=0;i<3;i++)mark.tube(0,.011-i*.024,.015,0,.058-i*.024,.015,.021+.011*i,0x10402b,.24,.11,12,.016);
  mark.box(0,-.041,.015,.014,.023,.015,0x10402b,.24);
  const imprint=mark.build(root,'Pine engraving');
  return game=>{
    band.scale.x=game.tolerance*2;
    imprint.visible=game.won&&game.age>.14;
    head.position.x=.4*(game.position-.5);
    if(game.won){
      head.position.x*=1-progress(game.age/.14);
      const t=progress((game.age-.28)/.49);
      head.position.x+=.161*t*t*(3-2*t);
    }
    head.position.z=.033-(game.won?.011*Math.sin(progress(game.age/.28)*Math.PI):0);
  };
}

export function counterDisplay(site){
  const plate=site.root.getObjectByName('Printed • stamp-'+site.id);
  if(!plate)return ()=>{};
  printPlate(plate,site.id);
  const root=frame(plate,0,0,0);
  const animate=(site.id===1?bookshop:site.id===4?railway:printshop)(root);
  let stamped=false;
  return game=>{
    if(game.won&&!stamped){
      printPlate(plate,site.id,true);
      stamped=true;
    }
    animate(game);
  };
}

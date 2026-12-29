import {CanvasTexture,Group,Mesh,PlaneGeometry,ShaderMaterial} from 'three';
import {Batch} from '../midtown/batch.js';
import {env} from '../shaders.js';
import {foldedEdition} from './edition.js';
import {stops} from './delivery-stops.js';

// A small removable dispatch board. Four impressions share one texture,
// including the cancelled ticket after the last household. The route,
// the arrows and the press use the same in-game address book.
const navy=0x162b32,green=0x145952,brass=0xbe8739,hide=0x713924,stitched=0xe2b982;
export function routePrint(){
  if(typeof document==='undefined')return null;
  const sheet=document.createElement('canvas');
  sheet.width=512;sheet.height=384*(stops.length+1);
  const c=sheet.getContext('2d');
  for(let i=0;i<=stops.length;i++){
    const stop=stops[i],side=stop?.side;
    c.save();c.translate(0,384*i);
    const paper=c.createLinearGradient(10,0,0,384);
    paper.addColorStop(0,'#c29762');paper.addColorStop(.18,'#ffedc9');paper.addColorStop(.55,'#fff5d9');paper.addColorStop(1,'#efd8ac');
    c.fillStyle=paper;c.fillRect(0,0,512,384);
    c.fillStyle='#143d42';c.fillRect(12,14,488,61);
    c.fillStyle='#f7e7c3';c.textAlign='center';c.font='bold 35px Georgia,serif';
    c.fillText('P E R R Y    S T',256,58);
    c.fillStyle='#142e38';c.font='bold 265px Georgia,serif';
    if(stop){
      c.fillText(String(stop.number),256-78*side,300,291);
      c.save();c.translate(256+154*side,208);c.scale(side,1);
      c.fillStyle='#aa301f';c.beginPath();
      for(const [x,y] of [[-78,-23],[-11,-23],[-11,-77],[78,0],[-11,77],[-11,23],[-78,23]])c.lineTo(x,y);
      c.closePath();c.fill();c.restore();
    }else{
      c.fillStyle='#176052';c.font='bold 204px Georgia,serif';
      c.fillText(stops.length+'/'+stops.length,256,274,389);
    }
    for(let j=0;j<stops.length;j++){
      const left=22+158*j;
      c.fillStyle=j<i?'#175747':j===i?'#b13b22':'#c6b28e';
      c.fillRect(left,333,146,27);
    }
    c.restore();
  }
  const texture=new CanvasTexture(sheet);texture.anisotropy=4;
  return texture;
}

function board(stem,finish){
  const part=new Group();part.name='Perry Street • route clip';stem.add(part);
  const rail=new Batch();
  // Two metal collars go around the straight section just outboard of
  // the instrument. The right brake lever remains outside both mounts.
  for(const [x,y,z] of [[.072,.667,.085],[.136,.675,.099]]){
    rail.tube(x-.004,y,z,x+.004,y,z,.0159,brass,.06,.44,14);
    rail.tube(x,y+.006,z,x,.739,.156,.0045,navy,.02,.4);
  }
  const link=finish.mount(rail,part,'Dispatch • removable brackets');
  link.layers.disable(1);
  const clip=new Group();part.add(clip);
  clip.position.set(.114,.75,.161);clip.rotation.x=-.677;
  const stock=new Batch();
  stock.box(0,0,0,.107,.082,.005,hide,0,.18);
  stock.box(0,0,.0027,.104,.079,.0015,brass,.07,.39);
  stock.box(0,.038,.006,.039,.009,.006,navy,.12,.3);
  stock.tube(-.021,.037,.009,.021,.037,.009,.0021,brass,.16,.49,12);
  for(const s of [-1,1])stock.orb(s*.015,.037,.011,.0015,.0015,.0015,stitched,.1,.53,8);
  finish.mount(stock,clip,'Dispatch • brass clip and leather back');
  const sheet=new Mesh(new PlaneGeometry(.101,.0758),new ShaderMaterial({
    uniforms:{paper:{value:routePrint()},row:{value:0},night:env.uNight,rows:{value:stops.length+1}},
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 coord;uniform float night,row,rows;uniform sampler2D paper;void main(){vec3 ink=texture2D(paper,vec2(coord.x,1.-(row+1.-coord.y)/rows)).rgb;ink*=mix(vec3(.98,.98,1.),vec3(.96,.83,.69),night);gl_FragColor=vec4(ink,1.);}'
  }));
  sheet.name='Perry Street • delivery ticket';sheet.position.z=.00365;clip.add(sheet);
  return {part,row:sheet.material.uniforms.row};
}

// The waxed canvas tray rests on the bike's existing carrier. Two
// copies cradle the third, with just enough room for the rubber bands.
// Keep the rear hoop and lamp clear. No extra collision surface or rider.
function tray(bank,finish,press){
  const group=new Group();group.name='Perry Street • morning papers';bank.add(group);
  const b=new Batch();
  b.box(0,.752,.562,.394,.012,.266,navy,.015,.12);
  for(const sign of [-1,1]){
    const z=.562+sign*.124;
    b.box(0,.803,z,.39,.09,.012,green,.03,.05);
    b.box(0,.849,z,.394,.007,.014,hide,0,.24);
    b.box(0,.84,z+sign*.0064,.373,.0017,.001,stitched,0,.05);
    const x=sign*.19;
    b.box(x,.79,.562,.012,.072,.247,green,0,.09);
    b.box(x,.826,.562,.014,.008,.24,hide,.035,.22);
    for(const side of [-1,1]){
      const X=sign*.129;
      b.box(X,.806,.562+side*.131,.022,.097,.007,hide,.015,.13);
      b.orb(X,.824,.562+side*.136,.0043,.0043,.002,brass,.09,.51,10);
      b.orb(X,.779,.562+side*.136,.0034,.0034,.002,brass,.09,.51,10);
      b.tube(sign*.097,.739,.562+side*.084,sign*.097,.751,.562+side*.084,.011,brass,.05,.27);
    }
  }
  b.box(0,.805,.696,.102,.046,.006,brass,.09,.55);
  b.box(0,.805,.7,.095,.041,.002,navy,0,.09);
  for(let i=0;i<4;i++)b.box(-.019,.819-i*.008,.7014,i===3?.028:.042,.004,.0006,stitched,.06,.03);
  b.box(.024,.805,.7016,.03,.029,.001,stitched,.02,.04);
  const carrier=finish.mount(b,group,'Perry Street • waxed cotton and bindings');
  const geo=foldedEdition(),mat=press.wrapper();
  const rolls=[[.891,.562],[.807,.512],[.807,.612]].map(([y,z],i)=>{
    const roll=new Mesh(geo,mat);
    roll.name='Morning edition • '+stops[i].number;
    roll.position.set(0,y,z);roll.rotation.x=.35*i-.24;
    roll.layers.enable(6);group.add(roll);
    return roll;
  });
  return {group,rolls,carrier};
}

export function dispatchKit(stem,bank,finish,parcel,press){
  const {part,row}=board(stem,finish),{group,rolls}=tray(bank,finish,press);
  let last=-1;
  return {
    group,part,rolls,row,
    set(stop,handed){
      part.visible=group.visible=true;
      if(parcel)parcel.visible=false;
      const change=stop*2+Number(handed);
      if(last===change)return;
      last=change;
      for(let i=0;i<rolls.length;i++)rolls[i].visible=i>=stop+Number(handed);
      row.value=stop;
    },
    stow(){
      part.visible=group.visible=false;
      if(parcel)parcel.visible=true;
    }
  };
}

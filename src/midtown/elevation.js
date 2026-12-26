import {Batch,Bulbs,seeded} from './batch.js';
import {Glass} from './glasshouse.js';
import {GLINT,CAST} from './winter-light.js';
const iron=0x24272a, trim=0xc2ac8e, basalt=0x514c47;
const masonry=[0x874534,0x58463d,0xcbbea7,0x994932,0x674339,0xb29479,0x795341,0x96604b,0x993d30,0xa59a89,0x704539,0x7d3c2b];
const rails=[0x182322,0x373533,0x3c3533,0x24262b];

export function parts(b,root,kit,label,cast=true,mirror=true){
  const o=b.build(root,label);
  if(!o)return null;
  o.material=kit.mat;
  if(cast)o.layers.enable(CAST);
  if(mirror)o.layers.enable(GLINT);
  return o;
}
function escape(b,x,y,h,width,index,block){
  block('fire escape platform',x,y-.118,.625,width+.066,1.122,1.134);
  if(index===0)block('ladder',x+width/2-.35,y-2.268,1.202,.596,2.37,.104);
  else {
    // A stepped band follows the actual incline, including the return rail.
    const dir=index%2===0?1:-1;
    for(let j=0;j<8;j++){
      const u=(j+.5)/8;
      block('fire stair',x+dir*(u-.5)*(width-.64),y-h+h*u-.197,.61,(width-.56)/8,1.117,.688);
    }
  }
  const z=1.13,w=width*.5;
  // Steel floor joists, vertical pickets, return rails and diagonal braces.
  b.box(x,y-.046,.64,width,.12,1.04,iron,0,.29);
  b.box(x,y-.045,z,width,.17,.067,0x242224,0,.24);
  for(const d of [-1,1]){
    b.tube(x-w*d,y-.74,.094,x-w*d,y-.07,z,.045,iron,0,.24,5);
    b.tube(x-w*d,y+.975,.08,x-w*d,y+.975,z,.033,iron,0,.27,6);
    for(let u=.19;u<z;u+=.17)b.box(x-w*d,y+.46,u,.027,.97,.027,iron,.02,.25);
  }
  for(const dy of [.19,.88,.976])b.box(x,y+dy,z,width,.036,.055,iron,.02,.25);
  const n=Math.floor(width/.177);
  for(let j=0;j<=n;j++)b.box(x-w+width*j/n,y+.497,z,j%6?.025:.046,1,.031,iron,.02,.18);
  const dir=index%2===0?1:-1;
  if(index>0){
    for(const d of [.36,.88]){
      b.tube(x-(w-.32)*dir,y-h,d,x+(w-.32)*dir,y,d,.074,iron,0,.16,5);
      b.tube(x-(w-.32)*dir,y-h+.8,d,x+(w-.32)*dir,y+.8,d,.023,iron,0,.21,5);
    }
    for(let i=0;i<16;i++){
      const t=i/16,tx=x+dir*(t-.5)*(width-.64),ty=y-h+h*t;
      b.box(tx,ty,.62,.274,.044,.61,iron,0,.23);
      if(i%3===0)b.box(tx,ty+.398,.86,.024,.84,.024,iron);
    }
  }else{
    const a=x+w-.35;
    for(const dx of [-.255,.255])b.box(a+dx,y-1.11,z+.067,.046,2.29,.05,iron,.02,.24);
    for(let k=1;k<=7;k++)b.box(a,y-k*.31,z+.067,.53,.036,.056,iron,0,.27);
  }
}
function airbox(b,x,y,z){
  b.box(x,y,z,.68,.36,.41,0xa6a49a,0,.13);
  b.box(x-.12,y,z+.209,.403,.267,.018,0x373837);
  for(let i=-3;i<=3;i++)b.box(x-.115,y+i*.034,z+.223,.409,.014,.035,0xaba99b);
  for(let i=0;i<3;i++)b.box(x+.184+i*.037,y,z+.212,.017,.21,.02,0x6c6f69);
}
export function elevation(root,kit,id,w,top,style,ground,ctx){
  const block=(name,x,y,z,width,height,depth)=>ctx.field.box(name,
    ctx.x+ctx.c*x+ctx.s*z,y,ctx.z-ctx.s*x+ctx.c*z,width,height,depth,ctx.heading,ctx.parent);
  block('cornice',0,top-.74,.233,w,.71,.721);
  const lights=new Bulbs(),b=new Batch(),f=new Batch(),glass=new Glass(),rng=seeded(4357+id*382);
  const stone=style==='stone',dec=style==='deco',loft=style==='loft',row=style==='house';
  const hue=masonry[id%masonry.length],trimCol=dec?0xd8ccb6:stone?0xc4b097:row?0x9e7761:trim;
  const stoneTone=dec?0xd9c9b2:stone?0xbdae9b:hue;
  const face=dec||stone?-3:-2,rail=rails[id%4];
  const floorCount=Math.round((top-ground-.55)/(loft?3.37:3.01));
  const story=(top-ground-.5)/floorCount;
  const columns=Math.max(2,Math.round(w/(loft?3.9:dec?2.05:2.79)));
  const bay=(w-.72)/columns,ww=bay*(loft?.846:dec?.68:row?.47:.552);
  const windowH=story*(loft?.718:dec?.84:row?.64:.607);
  const wall=(x,y,width,h,z=-.079,c=stoneTone,s=face,d=.29)=>{
    if(width>0&&h>0)b.box(x,y,z,width,h,d,c,s);
  };
  const light=(dec?.44:row?.32:.31)+.191*rng();
  for(let k=0;k<floorCount;k++){
    const low=ground+k*story,cy=low+story*.503,bot=cy-windowH*.5,head=cy+windowH*.5;
    wall(0,(low+bot)*.5,w,bot-low+.002);
    wall(0,(head+low+story)*.5,w,low+story-head+.002);
    let last=-w/2;
    let streak=0;
    for(let i=0;i<columns;i++){
      const x=-w*.5+.36+bay*(i+.5),l=x-ww*.5;
      wall((last+l)*.5,cy,l-last+.002,windowH+.002);last=l+ww;
      const on=streak<2&&rng()<light;streak=on?streak+1:0;
      glass.pane(x,cy,-.152,ww+.008,windowH+.008,rng(),on?.576+rng()*.476:0);
      for(const s of [-1,1]){
        b.box(x+s*(ww*.5-.038),cy,-.08,.083,windowH,.146,rail,0,.12);
        b.box(x,cy+s*(windowH*.5-.034),-.08,ww,.065,.157,rail,0,.17);
      }
      if(loft||dec||i%3===1)b.box(x,cy,-.061,.049,windowH,.117,rail,.01,.21);
      if(loft)for(const off of [-.234,.234])b.box(x+ww*off,cy,-.06,.038,windowH,.112,rail,.01,.19);
      b.box(x,cy+windowH*(loft?.19:-.043),-.056,ww,.054,.118,rail,.013,.18);
      if(row||dec||loft)b.box(x,cy+windowH*.324,-.06,ww,.031,.11,rail);
      b.box(x,bot-.034,.069,ww+.20,.117,.36,trimCol,0,.025);
      if(!dec){
        b.box(x,head+.094,.072,ww+.295,.19,.227,trimCol,-3);
        if(!loft){
          b.box(x,head+.211,.108,ww+.36,.065,.283,row?0x946f5b:trimCol);
          f.box(x,head+.1,.184,.21,.233,.102,trimCol,-3);
        }
        if(stone||row)for(const dir of [-1,1])b.box(x+dir*(ww*.5+.066),cy,.067,.115,windowH,.177,trimCol,-3);
      }
      // A few of the lower apartments have window gardens and painted
      // shutters. Their proportions follow the opening on this building.
      if(row&&k<4&&(k+i+id)%3!==1){
        const roomWidth=Math.min(ww+.34,bay-.36);
        f.box(x,bot-.04,.356,roomWidth,.227,.316,rail,.026,.214);
        f.box(x,bot+.064,.372,roomWidth+.036,.049,.343,trimCol,-3);
        for(let j=-5;j<=5;j++){
          const lx=x+roomWidth*j*.085,ly=bot+.16+.056*Math.cos(j*32.82+i);
          f.tube(lx,bot+.049,.309,lx+.046,ly+.177,.45,.11,j%3?0x294731:0x365b3f,.01,0,5,.12);
          if((j+i+k)%4===1)lights.dot(lx,ly,.473,.122,.684,0xffc579);
        }
      }
      if((stone||row)&&k===0&&(id+1)%3>0){
        const half=ww*.5+.11;
        block('balcony',x,bot-.138,.339,ww+.322,.772,.626);
        f.box(x,bot-.069,.32,ww+.322,.126,.572,trimCol,-3);
        f.box(x,bot+.603,.614,ww+.272,.044,.047,rail,0,.23);
        for(const s of [-1,1])f.tube(x+s*half,bot+.602,.594,x+s*half,bot+.602,.061,.021,rail,0,.21,6);
        const div=Math.floor((ww+.25)/.142);
        for(let j=0;j<=div;j++){
          const bx=x-half+j*(2*half/div);
          f.box(bx,bot+.287,.609,.026,.628,.033,rail,.02,.226);
          if(j%2===0)f.orb(bx,bot+.41,.608,.038,.053,.039,rail,.066,.242,5);
        }
      }
      if(!dec&&rng()<.13){
        airbox(f,x-ww*.098,bot+.19,.186);
        block('AC unit',x-ww*.098,bot,.186,.689,.391,.424);
      }
    }
    wall((last+w*.5)*.5,cy,w*.5-last+.002,windowH+.002);
    if(dec||stone&&k===1)b.box(0,low+.03,.077,w,.104,.195,trimCol);
  }
  if(dec){
    const height=top-ground;
    for(const side of [-1,1]){
      const dx=side*(w*.5-.214);
      for(const j of [-.08,.08])b.box(dx+j,ground+height*.5,.318,.039,height-.624,.084,0xd19a48,.24,.37);
      for(let i=0;i<4;i++){
        const h=1.47-i*.26,tx=dx-side*(i+.36)*.21;
        b.box(tx,top-.961+h*.5,.469,.165,h,.232,0xbda875,-3,.214);
        b.box(tx,top-.99+h*.5,.59,.042,h-.172,.04,0xffc779,.59,.15);
      }
    }
    for(let i=0;i<columns;i++){
      const x=-w*.5+.36+bay*(i+.5);
      for(let k=0;k<2;k++){
        const y=ground+(k+1)*story+.014;
        f.box(x,y,.099,bay*.81,.338,.088,0x374649,.025,.33);
        for(let u=-3;u<=3;u++){
          f.box(x+u*bay*.103,y,.159,.057,.237-.04*Math.abs(u),.064,0xcf9854,.15,.34);
        }
      }
    }
  }
  if(dec||loft)for(let i=0;i<=columns;i++){
    const x=-w*.5+.36+i*bay;
    const high=top-ground;
    b.box(x,ground+high*.5,.127,.212,high,.29,dec?0xd1c0ab:stoneTone,face);
    b.box(x,top-.56,.159,.35,.33,.31,trimCol,-3);
    if(dec)b.box(x,ground+high*.5,.274,.066,high,.032,0xbc9473,0,.15);
  }
  const corn=top-.43;
  wall(0,corn+.19,w,.541);
  for(const [y,d,h] of [[-.31,.36,.12],[-.09,.62,.241],[.127,.818,.088],[.238,.947,.131],[.343,1.024,.102]]){
    b.box(0,corn+y,.064,w-.006,h,d,dec?trimCol:loft?0x423831:trimCol,0,.039);
  }
  for(let x=-w/2+.22;x<w/2;x+=.411)f.box(x,corn-.21,.221,.119,.37,.27,loft?0x4b423c:trimCol);
  if(!dec&& !stone && w>7){
    const x=w*.5-.235;
    b.tube(x,ground,.172,x,top,.172,.076,basalt,0,.32);
    for(let k=0;k<floorCount;k++)f.box(x,ground+story*k+1,.158,.188,.093,.221,iron,0,.21);
  }
  if((loft||style==='brick')&&w>6.7){
    const width=Math.min(5.7,bay*1.64);
    const x=columns%2===1?-bay*.5:0;
    for(let k=0;k<floorCount;k++)escape(f,x,ground+k*story+.337,story,width,k,block);
  }
  const main=parts(b,root,kit,'Masonry and recessed sash'),metal=parts(f,root,kit,'Fire stairs, cornice brackets and ironwork',true,false);
  glass.build(root,kit.rooms);
  if(lights.s.length)lights.build(root,.31,.71);
  return distance=>{if(metal)metal.visible=distance<77;};
}

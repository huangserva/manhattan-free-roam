import {Parts} from '../venues/parts.js';
import {bills,panel} from './billboard.js';

// Low-voltage tubes on clips, a painted steel casing, a letter board and
// individual sockets. Coordinates are in the same units as the door below.
const metal=1,glass=2,sign=3,lamp=4,strip=5,under=6;
const gold=0xb48248,edge=0x4a3723,bright=0xffca71,ink=0x241c1c;
const sides=[-1,1];
const strokes={
 A:['0006498680','0484'], C:['8879190801107081'],E:['89090080','0585'],
 F:['890900','0585'],H:['0009','0585','8089'],I:['0989','4940','0080'],L:['090080'],
 M:['0009458980'], N:['00098089'],O:['107081887919080110'],
 R:['00097988867505','4580'],S:['89190806157584817000'],T:['0989','4940'],
 V:['094089'],W:['0920456089']
};
// Each pair of digits is a point in an eight-by-nine sign writer's grid.
// Paths are laid out upright and read from the top of each blade.
function letter(b,kind,y,h,w,c,face){
  const points=strokes[kind];
  for(const path of points){
    let last;
    for(let k=0;k<path.length;k+=2){
      const x=(Number(path[k])/8-.5)*w,Y=y+(Number(path[k+1])/9-.5)*h;
      if(last){
        b.tube(last[0],last[1],face-.031,x,Y,face-.031,.062,ink,metal,5);
        b.tube(last[0],last[1],face,x,Y,face,.038,c,sign,6);
      }
      b.ball(x,Y,face,.037,.037,.035,c,sign,5);
      last=[x,Y];
    }
  }
}

function upright(b,word,deep,body,rim,neon){
  const dz=deep*.5+.08,d=deep-.305;
  b.box(0,7.482,dz,.305,3.877,d,body);
  for(const y of [6.052,8.942]){
    b.box(0,y,.12,.431,.274,.17,edge,metal);
    b.box(0,y,.19,.255,.127,.18,gold,metal);
    for(const s of sides)b.tube(.169*s,y,.049,.169*s,y+.221,.526,.031,gold,metal);
  }
  for(const s of sides){
    for(const z of [-1,1]){
      b.box(.145*s,7.464,dz+z*d*.49,.076,3.834,.067,gold,metal);
      b.box(.174*s,7.438,dz+z*(d*.5-.109),.018,3.615,.043,rim,strip);
    }
    b.frame(0,0,dz,s*Math.PI/2,()=>{
      for(let j=0;j<word.length;j++){
        const line=3.44/word.length;
        letter(b,word[j],7.49+((word.length-1)*.5-j)*line,line*.668,Math.min(line*.72,d*.49),neon,.181);
      }
    });
  }
  // A split crown leaves a thin vertical strip visible head-on.
  for(let k=0;k<3;k++){
    b.box(0,9.435+k*.127,dz,.404-.065*k,.123,d*(1.015-.224*k),k%2?rim:gold,k%2?strip:metal);
  }
  b.box(0,7.447,deep-.054,.109,3.724,.037,neon,strip);
  b.box(0,9.835,dz,.184,.073,.614,rim,strip);
}

export function frontPieces({style,tall,deep,w}){
  const b=new Parts(),[word,,,,,body,rim,neon]=bills[style];
  const skirt=style===0?3.57:w,brim=deep;
  // All supporting ironwork stays above the existing transom.
  b.box(0,4.389,brim*.498,w*2-.17,.407,brim*.984,ink,metal);
  for(let k=-3;k<=3;k++){
    b.box(k*(w-.22)/3,4.204,brim*.5,.093,.092,brim-.12,gold,metal);
  }
  for(const s of sides){
    b.box((w-.122)*s,4.964,.133,.207,1.147,.255,body);
    b.box((w-.093)*s,4.843,.257,.119,1.025,.024,neon,strip);
    b.box((w-.378)*s,4.56,brim*.484,.091,.17,brim*.919,edge,metal);
    b.tube((w-.46)*s,5.454,.065,(w-.46)*s,4.501,brim-.36,.036,gold,metal);
  }
  for(const face of [0,-1,1]){
    const side=face!==0,span=side?deep:w*2;
    b.frame(face*(w-.051),0,side?deep*.5:deep-.056,face*Math.PI/2,()=>{
      b.box(0,4.877,.002,span-.069,1.212,.101,body);
      b.plate(0,4.891,.056,span-.174,.723,panel(style,side),glass);
      for(const s of sides){
        b.box(0,4.878+s*.39,.052,span-.062,.052,.039,gold,metal);
        b.box(0,4.878+s*.621,.018,span-.092,.098,.075,gold,metal);
        b.box(0,4.878+s*.637,.056,span-.075,.029,.018,rim,strip);
        const count=Math.floor(span/.155);
        for(let i=0;i<count;i++){
          const x=(i-(count-1)*.5)*(span-.065)/count;
          b.ball(x,4.878+s*.501,.056,.048,.048,.044,bright,lamp,5);
        }
      }
    });
  }
  // The sockets face down. Physical lamps remain visible from the pavement.
  for(let j=0;j<3;j++){
    for(let k=-12;k<=12;k++){
      b.ball(k*(skirt-.18)/12,4.165,.485+j*(deep-.77)/2,.054,.034,.054,bright,under,5);
    }
  }
  if(tall)upright(b,word,deep,body,rim,neon);
  return b.finish();
}

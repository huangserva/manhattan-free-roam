// Original travelling matte for the lantern on Wall Street. Draw in metres
// on the central plane of the colonnade. The actual projection is attached
// to the stone geometry, so the image also bends around the flutes.
import {smooth,tau} from './props.js';
import {seeded} from '../midtown/batch.js';

const blue='#0c1a40', violet='#3e2963', sea='#087c95', mint='#66eddf';
const paper='#fff2b1', gold='#ffbe42', blush='#fe5c38', dark='#080e29';
export const runningTime=26;
const wipe=(t,a,b)=>smooth((t-a)/(b-a));
export function curtain(t){
  return t<0?0:wipe(t,.32,1.67)*(1-wipe(t,runningTime-1.56,runningTime));
}
export function act(t){
  return t<0||t>=runningTime?-1:t<7.37?0:t<16.68?1:2;
}
export function lanternArt(g){
  const rand=seeded(90067);
  const stars=Array.from({length:106},()=>[rand()*31-15.5,rand()*14+4,rand()*.061+.011,rand()*6]);
  const sparks=Array.from({length:62},(_,i)=>[tau*i/62+rand()*.035,.24+rand()*.82,rand()*.83]);
  const town=[];
  for(let i=0;i<2;i++){
    let x=-16.14;
    while(x<16){
      const w=.85+rand()*1.79;
      const h=1.54+rand()*6.72+1.98*Math.cos(x*.4)+i*.96;
      town.push({x,w,h,i,offset:rand()*2});
      x+=w;
    }
  }
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function dot(x,y,r,c){
    if(r<=0)return;
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function path(v,c,w=0){
    g.beginPath();g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  function arc(x,y,r,c,w=.043,start=0,end=tau){
    g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function star(x,y,r,c){
    path([x-r,y,x-.16*r,y+.12*r,x,y+r*1.3,x+.16*r,y+.12*r,x+r,y,x+.16*r,y-.12*r,
      x,y-r*1.3,x-.16*r,y-.12*r],c);
  }
  function rosette(t,shake){
    const s=wipe(t,.42,3.92);
    if(!s)return;
    // The little sun remains in the pediment above all three reels.
    g.save();g.translate(0,16.63);g.scale(s,s);
    for(let i=0;i<46;i++){
      const a=Math.PI*(i+.5)/46;
      const x=Math.cos(a),y=Math.sin(a);
      path([x*.766,y*.766,x*14,y*2.33],i%2?mint:gold,.044);
    }
    const r=.79+.138*shake;
    dot(0,0,r,paper);
    arc(0,0,r+.14,gold);arc(0,0,r+.31,paper,.071);
    g.rotate(.7*t);
    for(let i=0;i<12;i++){g.rotate(tau/12);dot(1.27,0,.085,paper);}
    g.restore();
  }
  function clock(t){
    const a=wipe(t,.65,2.82)*(1-wipe(t,6.3,8.32));
    if(!a)return;
    g.save();g.translate(0,8.43);g.scale(a,a);
    dot(0,0,5.99,blue);
    for(const r of [2.85,4.91,5.23,5.97,6.26])arc(0,0,r,r<5?mint:gold,.088);
    g.save();g.rotate(1.98*wipe(t,.71,6.63));
    for(let i=0;i<60;i++){
      g.rotate(tau/60);
      const notch=i%5===0;
      box(5.28,notch?-.068:-.039,notch?.65:.27,notch?.136:.078,notch?paper:gold);
      if(!notch)continue;
      path([.66,.13,4.83,-.24],mint,.058);
      path([.66,-.13,4.83,.24],gold,.043);
      dot(4.48,0,.13,paper);
    }
    g.restore();g.rotate(4.11-2.54*t);
    box(-1,-.119,6.21,.238,paper);
    dot(0,0,.96,blush);dot(0,0,.483,paper);
    g.restore();
  }
  function skyline(t){
    const reveal=wipe(t,3.37,7.88);
    const dusk=wipe(t,11.89,17.92);
    if(!reveal)return;
    const d=5.04*reveal;
    dot(-4.8,7.17+3.59*dusk,d,blush);
    for(let i=0;i<7;i++)box(-5.04-4.8,7.17+3.59*dusk-.6*i,10.08,.044+i*.041,violet);
    for(const {x,w,h,i,offset} of town){
      const rise=wipe(t,3.63+offset,7.17+offset);
      const y=3.41+rise*h;
      const bg=i?dark:'#294987';
      const c=i?gold:mint;
      if(!rise)continue;
      box(x,2.9,w,y-2.9,bg);
      box(x+.121*w,y,.758*w,.34,bg);
      box(x+.266*w,y+.33,w*.468,.131,bg);
      box(x+.49*w,y+.33,.04,offset*.44,c);
      box(x+.05,y+.02,w-.1,.057,c);
      for(let j=0;j<4;j++){
        const X=x+w*(j+.13)*.25;
        box(X,3.01,.027,y-3,c);
        for(let k=0;k<(y-3.71)/.446;k++){
          const u=offset*179+j*3.39+k*3.03;
          if(Math.sin(u)+.45*dusk<.08)continue;
          box(X+.051,3.39+k*.446,w*.132,.23,k%5===2?paper:c);
        }
      }
    }
  }
  function ferry(t){
    const x=-21+2.69*(t-5.27);
    if(Math.abs(x)>20.5)return;
    g.save();g.translate(x,3.84+.052*Math.cos(t*3));g.rotate(.013*Math.sin(2*t));
    path([-3.5,-.2,2.52,-.2,3.88,.76,-3.93,.58],dark);
    path([-3.76,.248,3.23,.29,3.44,.44,-3.81,.39],blush);
    box(-2.83,.57,5.48,.995,paper);
    box(-3.1,1.53,6,.143,gold);
    box(.3,1.66,1.47,.761,blush);
    box(.11,2.39,1.88,.144,gold);
    for(let j=0;j<9;j++)box(-2.58+j*.57,.81,.39,.512,sea);
    box(.5,1.86,1.07,.352,paper);
    box(-1.32,1.66,.49,1.01,dark);box(-1.34,2.37,.53,.174,blush);
    box(-2.42,1.64,.066,1.86,paper);
    path([-2.42,3.53,-3.69,3.33,-2.42,3.04],gold);
    for(let k=0;k<5;k++){
      const f=(t*.52+k*.20)%1;
      g.globalAlpha=.58*(1-f);
      dot(-1.08-2.88*f,2.75+1.19*f,.12+.61*f,paper);
    }
    g.globalAlpha=1;dot(3.44,.76,.131,paper);g.restore();
  }
  function bridge(t){
    const s=wipe(t,12.94,16.12);
    if(!s)return;
    g.save();g.translate(0,(s-1)*15);
    box(-16,5.19,32,.62,dark);
    box(-16,5.79,32,.133,paper);
    for(const side of [1,-1]){
      g.save();g.scale(side,1);
      for(let j=0;j<32;j++){
        const x=j/2,y=x<9.25?6.48+6.21*(x/9.25)**2:12.69-.87*(x-9.25);
        box(x,5.84,.057,y-5.84,mint);
        dot(x,y,.103,j%2?gold:paper);
      }
      for(const x of [8.31,9.78]){
        box(x,3.13,.45,9.66,dark);
        box(x+.077,3.17,.119,9.62,gold);
        path([9.28,11.74,x+.227,11.03,x+.227,12.79,9.28,12.79],paper);
      }
      box(8.23,12.731,2.11,.31,blush);
      g.restore();
    }
    const x=2.45*(t-20.7);
    for(const v of [-.782,.782]){
      dot(x+v,6.495,.62,dark);arc(x+v,6.495,.58,gold,.105);
      for(let a=0;a<8;a++){
        let q=a*tau/8-4.23*t;
        path([x+v,6.495,x+v+Math.cos(q)*.54,6.495+Math.sin(q)*.54],paper,.037);
      }
    }
    path([x-.782,6.495,x-.299,7.376,x+.56,7.239,x,6.495,x-.782,6.495,
      x-.299,7.376,x,6.495,x+.56,7.239,x+.782,6.495],blush,.103);
    path([x-.36,7.416,x-.02,8.21,x+.579,7.53],paper,.22);
    dot(x+.12,8.592,.312,gold);
    const d=t*7.08;
    for(let j=0;j<2;j++){
      const X=Math.cos(d+j*Math.PI)*.272,Y=Math.sin(d+j*Math.PI)*.272;
      path([x-.36,7.416,x+.196+X*.821,6.98+Y*.91,x+X,6.586+Y],paper,.133);
    }
    path([x,8.20,x-.9,8.47+Math.sin(t*7)*.12,x-2.38,8.13+Math.cos(t*8)*.22],blush,.199);
    g.restore();
  }
  function burst(t,x,y,r,c){
    if(t<=0||t>2.6)return;
    g.save();g.translate(x,y);
    const flare=g.createRadialGradient(0,0,.03,0,0,r);
    flare.addColorStop(0,c+'af');flare.addColorStop(1,c+'00');
    g.globalAlpha=(1-wipe(t,.09,.96))*.91;
    dot(0,0,r,flare);
    for(const [a,v,j] of sparks){
      const u=t-j*.13,fade=1-wipe(u,.91+j*.681,1.82+j*.74);
      if(u<=0||!fade)continue;
      const d=r*v*(1-Math.exp(-u*2.91)),X=d*Math.cos(a),Y=d*Math.sin(a)-u*u*1.41;
      g.globalAlpha=fade;
      path([X*.811,Y*.811+.24*u,X,Y],c,.066+.079*j);
      star(X,Y,.068+j*.139,paper);
    }
    g.restore();
  }
  return (t,bells)=>{
    // World Y points up. The lower edge is the pavement at Wall Street.
    g.setTransform(g.canvas.width/32,0,0,-g.canvas.height/20,g.canvas.width/2,g.canvas.height);
    const sky=g.createLinearGradient(0,2,0,17);
    sky.addColorStop(0,sea);sky.addColorStop(.53,violet);sky.addColorStop(1,blue);
    box(-16,0,32,20,sky);
    for(let i=-20;i<=20;i++){
      const a=i*.077+.032*Math.sin(t*.95);
      path([0,2,Math.sin(a)*23,Math.cos(a)*23+2,Math.sin(a+.037)*23,Math.cos(a+.037)*23+2],
        i%2?'#20558d':'#55308a');
    }
    for(const [x,y,r,q] of stars)star(x,y,r*(1.43+.53*Math.sin(q+t*2.94)),paper);
    skyline(t);clock(t);
    const wave=wipe(t,5.41,7.51);
    if(wave){
      box(-16,0,32,3.78*wave,blue);
      for(let i=0;i<67;i++){
        const x=((i*19.24+t*1.7)%33.7)-17.9;
        const y=wave*(.07+(i*5.9)%3.56)+.12*Math.sin(.91*x+t*3.3);
        box(x,y,1.74+.56*Math.sin(i),.082,i%5?mint:gold);
      }
      ferry(t);bridge(t);
    }
    for(let i=0;i<8;i++)burst(t-17.21-i*.944,[-6.9,5.7,-1.9,10.63,-10.4,2.21,6.7,-5.2][i],
      10+i%3,4.2+i%2,[blush,mint,gold][i%3]);
    for(const e of bells)burst(t-e.t,e.x,e.y,5.63,e.colour?gold:mint);
    rosette(t,bells.length?1-wipe(t,bells.at(-1).t,bells.at(-1).t+.825):0);
  };
}

import {CanvasTexture, RepeatWrapping} from 'three';

// One small, mipmapped field of original wear marks. Each colour channel
// carries a different mask. Variation along and across a ribbon comes from
// the street, so nearby crossings never need their own texture or geometry.
let masks;
export function roadMasks(){
  if(masks)return masks;
  if(typeof document==='undefined')return null;
  const paper=document.createElement('canvas');
  paper.width=1024;paper.height=512;
  const ctx=paper.getContext('2d',{alpha:false});
  ctx.globalCompositeOperation='lighter';
  ctx.lineCap='round';
  let seed=0x183ab54;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const signed=()=>2*rnd()-1;

  // A filled fissure narrows towards both ends. Wander on three scales
  // and leave occasional gaps where the aggregate obscures the repair.
  function fissure(x,y,length,angle,weight,branches=false){
    const steps=Math.ceil(length/6);
    let turn=0;
    for(let i=0;i<steps;i++){
      const t=i/steps, w=weight*(.35+.65*Math.sin(t*Math.PI));
      const l=3+6*rnd();
      turn=turn*.75+.31*signed();
      const a=angle+turn+.51*signed();
      const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;
      if(rnd()>.04){
        ctx.strokeStyle='rgb('+(80+Math.floor(rnd()*162))+',0,0)';
        ctx.lineWidth=w*(.59+1.14*rnd());
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.lineTo((x+X)/2+signed()*1.25,(y+Y)/2+signed()*1.25);
        ctx.lineTo(X,Y);ctx.stroke();
      }
      if(branches&&rnd()<.098)
        fissure(x,y,23+rnd()*95,a+(rnd()>.5?1:-1)*(.4+rnd()*.83),w*.63);
      x=X;y=Y;
    }
  }
  fissure(89,176,612,.19,2.68,true);
  fissure(650,105,229,.33,1.62,true);
  fissure(727,418,199,-.44,2.25,true);
  fissure(197,373,240,-.39,2.12,true);
  fissure(396,76,184,.79,1.71,true);

  // Small dark stains, broken edges and tiny islands of tar.
  function blot(x,y,w,h,shade){
    ctx.fillStyle='rgb(0,'+Math.floor(shade)+',0)';
    ctx.beginPath();
    let j=1;
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      j=.43+.57*j+signed()*.21;
      ctx.lineTo(x+w*j*Math.cos(a),y+h*j*Math.sin(a));
    }
    ctx.closePath();ctx.fill();
  }
  for(let i=0;i<7;i++){
    const x=77+(i%4)*231+89*rnd(),y=96+Math.floor(i/4)*237+88*rnd();
    const w=11+36*rnd(),h=w*(.4+.39*rnd());
    blot(x,y,w*1.17,h*1.17,35);
    blot(x,y,w,h,39+rnd()*128);
    for(let k=0;k<31;k++){
      const a=rnd()*6.283,r=.94+1.68*rnd(),size=.48+3.73*rnd();
      blot(x+w*r*Math.cos(a),y+h*r*Math.sin(a),size*1.2,size,31+131*rnd());
    }
  }

  // Eight independent strips of curled leaves. Blue stores the individual
  // hue; these gather on the static gutter only, never in the cycle wake.
  for(let j=0;j<8;j++)for(let i=0;i<7;i++){
    const x=i*145+73+signed()*40,y=j*64+20+10*signed();
    const amount=3+Math.floor(rnd()*25);
    for(let k=0;k<amount;k++){
      const u=x+signed()*40,v=y+signed()*18;
      if(v<j*64+4||v>j*64+59||u<7||u>1017)continue;
      const a=rnd()*Math.PI, R=2.3+4.1*rnd();
      ctx.fillStyle='rgb(0,0,'+Math.floor(64+174*rnd())+')';
      ctx.beginPath();
      for(const [p,q] of [[-1,0],[-.6,-.06],[-.67,-.47],[-.26,-.34],[-.26,-.82],[.17,-.55],[.28,-.2],[1,0],[.28,.31],[.1,.67],[-.26,.51],[-.51,.68],[-.46,.15]]){
        ctx.lineTo(u+R*(p*Math.cos(a)-q*Math.sin(a)),v+R*(p*Math.sin(a)+q*Math.cos(a)));
      }
      ctx.closePath();ctx.fill();
    }
  }
  masks=new CanvasTexture(paper);
  masks.wrapS=masks.wrapT=RepeatWrapping;
  masks.anisotropy=2;
  return masks;
}

import {CanvasTexture} from 'three';

// The original shows share a hand-set changeable letter board. No raster
// lettering, font files or advertisements are fetched during play.
export const bills=[
  ['ELM','THE LAST CUP','A WEST 42ND STREET STORY','ONE NIGHT ONLY','ELM',0x441821,0xf5bb6a,0xf6482a],
  ['FILM','SOUTHBOUND','A PICTURE IN THREE ACTS','LAST SHOW   10 15','ADMIT ONE',0x162c35,0x95e3d1,0xff6336],
  ['LIVE','ON THE LANDING','AN EVENING WITH OUR NEIGHBORS','BOX OFFICE','STAGE',0x53202a,0xe9ab62,0xff5054],
  ['CINE','TWENTY BLOCKS','FROM THE PARK TO THE RIVER','DOUBLE BILL','MATINEE',0x112638,0xffcc70,0x52d8ce],
  ['ARTS','THE BLUE HOUR','LETTERS FROM THE EAST SIDE','TONIGHT  8 PM','TICKETS',0x22403c,0xebb260,0xff9137],
  ['SHOW','SUNDAY PAPERS','A MANHATTAN COMEDY','CURTAIN  7 30','STAGE',0x3d2337,0xefa471,0xff84a4],
];
export const panel=(style,side)=>[side?728:0,style*85,side?296:728,85];
function line(ctx,str,cx,y,width,size,weight=700){
  const letters=[...str],step=Math.min(size*.92,width/letters.length);
  ctx.font=weight+' '+size+'px "Arial Narrow",Helvetica,sans-serif';
  letters.forEach((c,i)=>ctx.fillText(c,cx+(i-(letters.length-1)*.5)*step,y,step*.94));
}
export function programme(){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [i,[,feature,theme,time,side]] of bills.entries()){
    ctx.save();ctx.translate(0,i*85);
    ctx.fillStyle='#ffecc1';ctx.fillRect(0,0,1024,85);
    ctx.fillStyle='#d6bf99';
    for(let y=5;y<84;y+=13)ctx.fillRect(0,y,1024,.74);
    ctx.fillStyle='#321c1b';
    line(ctx,feature,364,32,601,47,900);
    line(ctx,theme,364,67,607,17,650);
    line(ctx,time,876,29,273,22,900);
    line(ctx,side,876,62,251,29,800);
    for(const x of [40,688]){
      ctx.fillStyle=i%2===0?'#a53225':'#25585a';
      ctx.beginPath();
      for(let j=0;j<16;j++){
        const t=j*Math.PI/8,r=j%2?6:j%4?11:19;
        ctx.lineTo(x+r*Math.cos(t),43+r*Math.sin(t));
      }
      ctx.fill();
    }
    ctx.restore();
  }
  const t=new CanvasTexture(canvas);
  t.name='Six programmes • Elm';
  t.anisotropy=6;
  return t;
}

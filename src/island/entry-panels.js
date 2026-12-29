import {muted,wedge} from './stonework.js';

// The block batch carries one material number and two one-byte UV axes.
// Use separate UV ranges for the old paired-door atlas, painted wood,
// rubbed brass, transom and coir. No per-door texture or material.
export const leafUV={wood:2,brass:4,transom:6,mat:8,roundel:10};

// One four-sided mitred bevel. Each trapezoid retains the normal of
// its actual slope. Shorten the far edge *along* the existing plane.
function edge(g,x,y,z,dx,dy,cut,dz,colour,id){
  const sx=Math.sign(dx),sy=Math.sign(dy);
  g.quad(x,y,z,dx,dy,0,(sx-sy)*cut,(sx+sy)*cut,dz,colour,id);
  const k=(g.count-2)*3;
  g.p[k]-=g.a*sx*cut*2;
  g.p[k+1]-=sy*cut*2;
  g.p[k+2]-=g.b*sx*cut*2;
}
export function bevel(g,x,y,w,h,z,cut,dz,colour,id=0){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
  edge(g,l,b,z,w,0,cut,dz,colour,id);
  edge(g,r,b,z,0,h,cut,dz,colour,id);
  edge(g,r,t,z,-w,0,cut,dz,colour,id);
  edge(g,l,t,z,0,-h,cut,dz,colour,id);
}

function moulding(g,x,y,width,height,paint){
  bevel(g,x,y,width,height,.088,.021,.029,muted(paint,1.42));
  bevel(g,x,y,width-.042,height-.042,.117,.027,-.029,muted(paint,.72));
}

// Fit the mouldings *around* the hardware. The letter opening owns the
// mid rail, the base has a kick plate and only solid leaves get upper
// fields. All vertices fall inside the range rotated by passage.hinge.
export function doorPanels(g,x,y,w,paint,glazed){
  if(w<.69)return;
  const type=((paint>>8)&255)%3;
  const split=w>1.04&&(glazed||type!==1);
  const outer=w-.247;
  const panel=(mid,h)=>{
    if(split){
      const rail=.118;
      for(const sign of [-1,1])moulding(g,x+sign*(outer+rail)/4,y+mid,
        (outer-rail)/2,h,paint);
    }else moulding(g,x,y+mid,outer,h,paint);
  };
  panel(.502,.558);
  if(!glazed){
    if(type===2&&split){
      panel(1.374,.506);panel(1.924,.347);
    }else panel(1.597,.967);
    if(type===1&&w>1.04){
      // The oval from the old painted panel now has a real return
      // behind the brass ring and stays clear of the lever to the right.
      const trim=muted(paint,1.47),arc=Math.PI/8;
      for(let i=0;i<16;i++)
        wedge(g,x,y+1.56,.111,.023,.206,.295,.029,i*arc,(i+1)*arc,trim);
    }
  }
  g.face(x,y+.113,.109,w-.217,.119,type===1?0x9f7042:0x795739,19,leafUV.brass);
}

export function landingMat(g,x,y,w,seed){
  if(y<.512||w<1.04||seed%5<2)return;
  const colour=[0x755444,0x71352a,0x30443e][seed%3];
  // Below the threshold and the fixed height of the shoe contact pass.
  g.quad(x-w*.369,y+.005,.456,w*.738,0,0,0,0,-.313,colour,19,leafUV.mat);
}

export function mailSlot(g,x,y,w,metal){
  const width=w*.293,mid=y+.905;
  // Leave a genuine opening between the brass rails. A floating black
  // rectangle 2 mm in front of a plate used to flicker at riding range.
  g.face(x,mid,.092,width+.04,.127,0x211915);
  bevel(g,x,mid,width+.04,.127,.095,.025,.029,metal,1);
  g.quad(x-width*.468,mid+.002,.147,width*.936,0,0,0,.038,-.025,muted(metal,1.17),1);
}

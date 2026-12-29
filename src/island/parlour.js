// A canted parlour bay and small front gardens. These extend into the
// measured recess of a brownstone, not the walkable strip by the kerb.
import {mixSeed,muted} from './stonework.js';
import {wing,projection,glassHeight,bayCode} from './bay-glass.js';

export const bayDepth=.592;
export function parlour(B,x,base,width,key,stone,iron,sash){
  const {g}=B;
  const edge=width*.5,front=edge-wing;
  const profile=[[-edge,.083],[-front,.083+projection],[front,.083+projection],[edge,.083]];
  const high=base+glassHeight;
  const frame=(key&8)?iron:sash;
  const lamp=key&0xffffff;
  for(let i=0;i<3;i++){
    const [ax,az]=profile[i],[bx,bz]=profile[i+1];
    const dx=bx-ax,dz=bz-az;
    const strip=(y,h,out,paint,id=0,pad=0,code=0)=>{
      g.quad(x+ax-dx*pad,y,az+out-dz*pad,
        dx*(1+2*pad),0,dz*(1+2*pad),0,h,0,paint,id,code);
    };
    // A solid dressed base carries all three panels down to the paving.
    strip(.008,base,0,stone,10);
    strip(.061,.144,.028,muted(stone,.76),15);
    strip(base-.133,.14,.047,stone,15);
    strip(base-.178,.05,.031,muted(stone,.51),15);
    strip(base,glassHeight,0,lamp,11,0,bayCode(width,i));
    strip(base+.018,.062,.022,frame);
    // A closed meeting rail. Its top and underside are visible from
    // different heights, especially on the two diagonal lights.
    strip(base+.994,.069,.043,frame);
    g.quad(x+ax,base+1.063,az+.043,dx,0,dz,0,0,-.043,muted(frame,1.32),1);
    g.quad(x+ax,base+.994,az,dx,0,dz,0,0,.043,muted(frame,.68));
    strip(high-.452,.055,.024,frame);
    strip(high-.066,.072,.024,frame);
    strip(high,.18,.013,stone,15);
    strip(high+.042,.048,.043,muted(stone,.6),15);
    strip(high+.131,.061,.074,stone,15,.024);
    strip(high+.19,.054,.08,iron,1,.028);
    // Horizontal returns. Offsets run from the projecting edge to the wall.
    for(const [y,z,depth,c] of [[base,.048,.066,stone],[high+.241,.08,.103,iron]]){
      g.quad(x+ax,y,az+z,dx,0,dz,0,0,-depth,c);
    }
  }
  for(const [u,z] of profile){
    g.box(x+u,base+1.028,z+.054,.098,2.073,.108,frame,0,true);
    g.box(x+u,high-.025,z+.068,.128,.123,.133,frame,0,true);
    g.box(x+u,base+.073,z+.068,.127,.13,.131,frame,0,true);
  }
  for(const side of [-1,1]){
    const u=x+side*front*.47;
    g.box(u,high-.213,.548,.03,.411,.048,frame,0,true);
    if(key%3)g.box(u,base+.813,.53,.019,1.634,.039,frame,0,true);
  }
  g.taperedTop(x,high+.242,.524,.052,front,edge,iron);
  if(base>1.088){
    g.face(x,base*.47,.502,front*1.54,base*.403,0x463e35,3);
    g.face(x,base*.47,.513,front*1.54,base*.403,iron,12);
    g.box(x,base*.698,.546,front*1.7,.061,.09,stone);
  }else g.face(x,.454,.503,front*1.5,.155,muted(stone,.77),15);
  B.solid('parlour bay',x,0,bayDepth/2,width+.136,high+.245,bayDepth);
  B.stats.parlours=(B.stats.parlours||0)+1;
}

// Irregular terracotta planters, each lying entirely inside the existing
// fenced collider. Different pot sizes and leaf spreads break up a row.
export function frontGarden(g,x,w,d,seed){
  if(d<.897||w<1.47||seed%7===5)return;
  const length=w-.61;
  const count=Math.min(4,1+Math.floor(length/1.51));
  for(let i=0;i<count;i++){
    const k=mixSeed(seed+i*533),X=x-length/2+length*(.27+.44*(k%47)/47+i)/count;
    const z=d-.218-(k%8)*.006;
    const ceramic=[0x964e35,0x707267,0x4e3830,0x905032][k%4];
    const y=.182,R=.131+(k%29)*.001;
    const h=.176+.021*(k%5),green=k%3;
    g.lathe(X,z,7,[[y,R*.64,ceramic],[y+h,R,ceramic],[y+h+.049,R,0x382c1d],[y+h+.049,0,0]]);
    const plantY=y+h+.052;
    const colours=[[0x426342,0x538359,0x80a864],[0x475a36,0x839549,0xa5a569],[0x283b34,0x3a6351,0x517356]][green];
    const height=.181+((k>>>8)%29)*.013;
    for(let n=0;n<10;n++){
      const a=n*2.4+k%7,c=Math.cos(a),s=Math.sin(a);
      const L=height*(1-.043*n),r=.036+n*.012,A=.161;
      const X0=X+r*c*.19,Z=z+r*s*.19;
      g.quad(X0-s*A*.5,plantY,Z+c*A*.5,s*A,0,-c*A,c*r,L,s*r,colours[n%3],14);
      g.quad(X0+s*A*.5,plantY,Z-c*A*.5,-s*A,0,c*A,c*r,L,s*r,colours[n%3],14);
      if(n%3===0&&green!==2)g.face(X0+c*r,plantY+L-.046,Z+s*r,.134,.122,((k%2)<<16)|(green<<8),14);
    }
  }
}

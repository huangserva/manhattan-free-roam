// Measured in metres in the street-facing frame. A wider flight must fit
// between both neighbouring bays, in front of the trees and inside the
// pedestrian envelope. Keep the old stairs if either side fails.
import {muted} from './stonework.js';

export const tread=.267,riser=.171,porch=.512,podium=1.136;
export const capWidth=.298,cheek=.246;
const both=[-1,1],brass=0xb08046;
const storey=[7,6,8,8,7,6,8,5];

// The face of a riser is set back from the projecting nose. Each tread
// must extend to that face, or the pavement shows through a 21 mm slot.
// The collider and the landing point of a newspaper stay on the old grid.
const overhang=.021;
export function stoneStep(g,x,width,front,depth,level,top,wide,stone,cap,flag){
  const y=level*riser,back=top?0:front-depth-overhang;
  const edge=front-overhang;
  // The lower stone carries the whole newel. Higher treads terminate
  // inside the two stringers instead of sticking out through their backs.
  const buried=wide&&level>1;
  const span=buried?width-capWidth:width;
  g.face(x,y-(riser+.055)*.5,edge,span,riser-.055,stone,15,2);
  g.top(x,y,(front+back)/2,span,front-back,flag,250);
  g.face(x,y-.021,front,span,.042,cap,15);
  g.quad(x-span/2,y-.055,edge,span,0,0,0,.013,overhang,muted(stone,.65),15);
  if(buried)return;
  for(const sign of both){
    const u=x+sign*span/2;
    g.quad(u,0,sign<0?back:edge,0,0,-sign*(edge-back),0,y,0,stone,15);
    g.quad(u,y-.055,sign<0?edge:front,0,0,-sign*overhang,0,.055,0,cap,15);
  }
}

export function raisedFlight(n,room,bay,seed,check){
  if(n<4||bay<2.423)return;
  const order=(seed>>>13)%12;
  if(order>=storey.length)return;
  const width=Math.min(order%2?2.368:2.224,bay-.328);
  const high=Math.min(Math.max(n,storey[order]),Math.floor((room-porch)/tread)+1);
  for(let count=high;count>=n;count--){
    const rise=count*riser,flight=(count-1)*tread;
    const fits=length=>length<=room&&check(width+.105,length,rise+1.123);
    // Alternate a high stoop with a long stone landing. Preserve the
    // first 267 mm tread, including the newspaper target on that stone.
    const recess=order%3===1&&fits(flight+podium);
    const run=flight+(recess?podium:porch);
    if(recess||fits(run))return {n:count,width,run,order};
  }
}

// The side of the stringer is a true trapezoid. The exposed cap and
// slim upper rail follow the same rake. A quad's last two vertices are
// lowered to the pavement without changing its outward normal.
function rake(g,x,w,y,z,Y,Z,col,h=0){
  const left=x-w/2;
  g.quad(left,y,z,0,Y-y,Z-z,w,0,0,col,15);
  if(h)g.quad(left,y-h,z,w,0,0,0,Y-y,Z-z,col);
  for(const sign of both){
    const u=x+sign*w/2;
    const a=sign>0;
    const height=a?y:Y,other=a?Y:y;
    g.quad(u,a?y:Y,a?z:Z,0,other-height,a?Z-z:z-Z,0,-(h||height),0,col,15,h?0:4);
    if(!h)g.p[3*(g.count-2)+1]=0;
  }
  g.face(x,Y-(h||Y)/2,Z,w,h||Y,col,15);
}

function plinth(g,x,z,h,stone,cap,iron,style){
  const light=muted(cap,1.103),lip=muted(stone,.746);
  const sq=(height,side,th,c)=>g.box(x,height,z+side/2,side,th,side,c,15,true);
  const top=h-.231;
  sq(.091,.282,.171,stone);
  sq(.18,.291,.047,cap);
  sq(.208,.244,.031,lip);
  sq(.2+(top-.2)*.5,.236,top-.191,stone);
  const span=top-.32;
  g.face(x,.261+span*.5,z+.119,.171,span,lip,15);
  g.face(x,.261+span*.5,z+.12,.134,span-.046,stone,15);
  sq(top-.018,.254,.046,lip);sq(top+.011,.275,.039,cap);
  sq(top+.053,capWidth,.061,light);sq(top+.089,.226,.033,cap);
  if(style){
    // Bronze collar and an octagonal cap on a dressed stone base.
    g.lathe(x,z,8,[[top+.094,.087,iron],[top+.118,.091,iron],[top+.142,.046,brass],
      [top+.159,.071,iron],[top+.217,.071,iron],[top+.255,.038,brass],[top+.281,0,0]]);
  }else{
    sq(top+.137,.209,.081,stone);
    sq(top+.186,.242,.047,cap);
    sq(top+.218,.18,.033,light);
  }
}

export function townhouseRails(B,x,width,n,run,stone,cap,iron,order){
  const g=B.g,base=run-(n-1)*tread,y=n*riser;
  const pale=muted(stone,1.123),lip=muted(stone,.611),bead=muted(cap,.894);
  const solid=order===0||order===3||order===6;
  const up=solid?.505:.334;
  const footing=run-capWidth*.5-.006;
  const anchor=base-.047;
  const depth=footing-anchor;
  const high=y+up,low=riser+up+.055;
  const height=y+.919;
  for(const sign of both){
    const u=x+sign*(width/2-capWidth/2);
    rake(g,u,cheek-.042,high-.079,anchor,low-.079,footing,stone);
    rake(g,u,cheek-.022,high-.061,anchor,low-.061,footing,lip,.025);
    rake(g,u,cheek,high,anchor,low,footing,bead,.062);
    // The cap runs flat behind the last tread. Stop at the facade.
    for(const face of both){
      const side=u+face*(cheek-.042)*.5;
      g.quad(side,0,face>0?anchor:.096,0,0,-face*(anchor-.096),0,high-.079,0,stone,15,4);
    }
    g.box(u,high-.047,anchor,cheek,.094,anchor-.091,bead,15);
    const head=solid?muted(cap,.79):iron;
    const thin=solid?.126:.062;
    const toe=1.102;
    rake(g,u,thin,height,anchor,toe,footing,head,thin*.851);
    if(!solid)rake(g,u,.022,height+.009,anchor,toe+.009,footing,order%3===0?brass:pale,.011);
    g.box(u,height-thin*.4255,anchor+.007,thin,thin*.851,anchor-.091,head,1,true);
    const pitch=solid?.293:.162;
    const bars=Math.max(3,Math.round((depth-.217)/pitch));
    const size=solid?.086:.029;
    for(let i=0;i<=bars;i++){
      const d=i/bars*(depth-.217),t=d/depth;
      const h=height+(toe-height)*t-thin*.82;
      const rest=high+(low-high)*t-.011;
      const z=anchor+d;
      if(solid){
        // Turned sandstone between the two sloping caps. Sink both ends
        // into the rake so the downhill edge never floats above its base.
        const belly=order===3?.067:.061;
        g.lathe(u,z,6,[
          [rest-.039,.061,head],[rest+.046,.061,bead],
          [rest+.058,.054,head],[rest+.105,belly,head],
          [h-.101,.032,bead],[h-.043,.064,head],[h+.047,.064,head]
        ]);
      }else{
        g.box(u,(h+rest)/2,z+size/2,size,h-rest+.017,size,head,1,true);
        if(i%2===0)g.box(u,h-.217,z+.027,.054,.069,.054,order&2?brass:iron,1,true);
      }
    }
    for(const z of (base>1?[.22,.43,.64,.85]:[.194])){
      g.box(u,(height+high)*.5,z+size/2,size,height-high,size,head,solid?15:1,true);
    }
    plinth(g,u,footing,toe+.057,stone,cap,iron,order%2);
    B.solid('stoop handrail',u,0,run/2,capWidth,height+(solid?0:.009),run);
  }
  B.stats.rails+=2;
}

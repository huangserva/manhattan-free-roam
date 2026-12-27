import {bores,head,gauge,track} from './alignment.js';
import {beam,patina,facing,edge,iron,shade,granite,cap,rust,amber,sides} from './steel.js';

// Leave daylight between all three tracks. The ties and flanges are
// visible from a bicycle and cast the moving stripes across the road.
const paths=[-track,0,track];
export function way(k,from,to){
  const steps=Math.ceil((to-from)/9);
  for(let i=0;i<steps;i++){
    const x=from+(to-from)*i/steps,X=from+(to-from)*(i+1)/steps,y=head(x),Y=head(X);
    const path=(z,h,w,d,color,flange=false)=>beam(k,[x,y+h,z],[X,Y+h,z],w,d,color,flange);
    for(const s of sides){
      path(s*5.032,-1.015,.35,1.377,patina,true);
      path(s*5.018,-.276,.56,.137,iron);
      path(s*5.195,.94,.071,.092,edge);
      path(s*5.195,.42,.04,.04,iron);
      for(let j=0;j<4;j++){
        const u=x+(X-x)*j/4;
        k.box(u,head(u)-.386,s*5.18,.083,2.729,.074,facing);
      }
    }
    for(const t of paths)for(const s of sides){
      path(t+s*.805,-.98,.318,1.239,iron,true);
      path(t+s*gauge/2,-.085,.096,.17,0x9c9688);
    }
    const low=Math.min(y,Y)-1.7;
    k.solid((x+X)/2,low,0,X-x,Math.max(y,Y)+.058-low,10.403);
    for(const s of sides)k.solid((x+X)/2,low,s*5.208,X-x,Math.max(y,Y)+.99-low,.089);
  }
  const sleepers=Math.floor((to-from)/.704);
  for(let i=0;i<sleepers;i++){
    const x=from+(to-from)*(i+.5)/sleepers;
    k.box(x,head(x)-.251,0,.232,.18,9.95,i%4===2?rust:0x4b4138);
    if(i%4===0){
      const y=head(x)-.904;
      k.box(x,y,0,.129,1.29,10.246,iron);
      if(Math.abs(x)<100)k.close(()=>{
        for(const s of sides){
          k.box(x,y-.106,s*5.132,.19,1.274,.22,facing);
          for(let m=0;m<5;m++)k.box(x,y-.651+m*.263,s*5.251,.062,.061,.044,edge);
        }
      });
    }
  }
}

// The tunnels in the real valley run beneath higher streets. Here the
// traffic grid is flat. The mouth of the covered approach conceals the
// end of the playable railway instead of dropping through a crosswalk.
export function tunnel(k,s){
  const x=bores[s<0?0:1],y=head(x),length=s<0?53:45;
  const a=x+s*length*.5,mid=s<0?1.31:1.06,bottom=y-2.26;
  k.block(a,0,mid,length,bottom,6.47,granite,0,4);
  k.at(x+s*length,mid,s*Math.PI*.5,()=>vent(k,true));
  for(const sign of sides){
    k.box(a,1.015,mid+sign*3.206,length,1.957,.325,0x817769,0,4);
    k.box(a,bottom-.399,mid+sign*3.206,length,.485,.42,cap);
    for(let i=2;i<length;i+=5){
      const t=x+s*i;
      k.block(t,0,mid+sign*3.298,1.51,bottom,.452,granite,0,4);
      k.box(t,bottom-.516,mid+sign*3.34,1.751,.346,.637,cap);
      if(i+4<length)k.at(t+2.5*s,mid+sign*3.387,sign>0?0:Math.PI,()=>vent(k,false));
    }
    k.box(a,y+.994,sign*5.017,length,6.33,.493,0x897862,0,4);
    k.box(a,y+4.292,5.097*sign,length,.33,.516,cap);
    k.box(a,y+3.461,5.207*sign,length,.246,.385,0xd9c6a5);
    k.box(a,y+4.548,sign*5.147,length,.179,.58,iron);
  }
  k.solid(a,bottom,0,length,6.94,10.74);
  k.box(a,bottom+.34,0,length,.743,10.86,iron);
  k.box(a,bottom+1.079,0,length,.786,10.12,granite,0,4);
  for(const offset of paths){
    k.box(x-.045*s,y+1.784,offset,.332,3.817,3.246,0x111517);
    for(const side of sides){
      k.box(x-.252*s,y+1.475,offset+1.57*side,.917,3.978,.191,facing);
      k.box(x-.796*s,y+.953,offset+1.57*side,.26,.61,.154,shade);
      k.box(x-.929*s,y+1.074,offset+1.57*side,.023,.134,.132,0xe75a29,1.72);
    }
    k.box(x-s*.215,y+3.748,offset,1.26,.321,3.277,iron);
    k.box(x-s*.88,y+3.59,offset,.215,.081,1.302,amber,1.4);
  }
  k.box(a,y+4.056,0,length,.474,10.82,cap,0,4);
  k.box(x+s*(length-.175),y+1.26,0,.379,5.81,10.81,granite,0,4);
  for(let i=3;i<length;i+=5){
    const t=x+s*i;
    for(const v of [-1,1]){
      k.box(t,y+1.062,v*5.278,.887,5.06,.227,0xab9986,0,4);
      k.box(t,y+3.389,v*5.284,1.107,.373,.339,cap);
    }
  }
}

// Cast iron fanlights and service grilles on the covered approaches.
// All of the projecting trim stays behind the face of the stone piers.
function vent(k,door){
  const sill=door?.09:.77,top=3.193,arch=door?1.55:1.136,h=top-sill;
  k.box(0,sill+h*.5,.019,arch*2,h,.064,shade);
  k.box(0,sill,.044,2*arch+.492,.186,.159,cap);
  for(const u of sides){
    const x=u*(arch+.088);
    k.box(x,sill+h*.5,.054,.196,h,.108,granite);
    k.box(x,top,.083,.386,.171,.206,cap);
    if(door){
      k.box(u*.773,1.698,.068,1.496,2.997,.086,patina);
      for(let j=0;j<3;j++)k.box(u*.773,.682+j*1.006,.126,1.274,.82,.047,iron);
      k.box(.143*u,1.38,.166,.049,.372,.093,cap);
      k.box(u*2.381,2.736,.049,.396,.703,.132,iron);
      k.box(u*2.381,2.741,.127,.269,.466,.073,amber,2.064);
    }
  }
  if(!door)for(let j=0;j<9;j++)k.box(0,sill+.235+j*.25,.072,2.153,.079,.08,iron);
  k.box(0,top,.053,2*arch,.111,.134,cap);
  const centre=[0,top,.041],seg=12;
  for(let j=0;j<seg;j++){
    const point=i=>[Math.cos(i*Math.PI/seg)*arch,top+Math.sin(i*Math.PI/seg)*arch,.041];
    const p=point(j),q=point(j+1);
    k.panel([centre,p,q],shade);
    beam(k,p,q,.118,.195,j===5||j===6?cap:granite);
    if(j%2===1)beam(k,[0,top,.078],[p[0],p[1],.078],.072,.055,patina);
  }
  if(door){
    k.box(0,3.837,.134,2.282,.421,.136,shade);
    k.label(0,3.83,.208,2.173,.395,'MANHATTAN VALLEY','#fff4cf','#102227','bold 62px Georgia');
    k.solid(0,.12,.068,3.492,3.818,.141);
  }
}

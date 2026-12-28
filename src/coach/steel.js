import {PART as K,interval,lerp,leftRight,along} from './panels.js';

export function mirror(side,[x,y,z,...uv]){return [side*x,y,z,...uv];}
const angle=Math.PI/2;

// A matching low-density rolling silhouette for the stretch beyond the
// close wheel batch. The hub never disappears when the batch reaches 32.
function distant(s,d,side,z){
  const {track,r}=d;
  const tyre=(a,x,radius)=>[
    side*(track+r*x), r*(1+Math.cos(a)*radius), z+r*Math.sin(a)*radius];
  const angles=interval(0,2*Math.PI,s.coarse?10:14);
  s.patch(K.tyre,[0,1,0],angles,1,(t,u)=>tyre(t,lerp(-.296,.296,u),1));
  s.patch(K.tyre,[side,0,0],angles,1,(t,u)=>tyre(t,lerp(.296,.339,u),lerp(1,.654,u)));
  s.patch(K.hub,[side,0,0],angles,1,(t,u)=>tyre(t,.339,lerp(.021,.654,u)));
  s.patch(K.tyre,[-side,0,0],angles,1,(t,u)=>tyre(t,-.296,lerp(.021,1,u)));
}

export function steel(s,d){
  const {panel,curve,rim,mid,floor,nose,tail,r,utility,crown,top}=d;
  const rho=1.184*r+.003;
  const upper=r*2.25;
  const A=interval(-angle,angle,s.coarse?6:14);
  const wheel=z=>A.map(t=>z+rho*Math.sin(t));
  const arc=interval(curve,rim,s.coarse?3:8);
  const ends=s.coarse?1:3;
  const ahead=[mid,(mid+rim)/2,...arc.slice().reverse(),...interval(curve,-nose+rho,ends).slice(1)].map(q=>-q);
  const behind=[...interval(tail+rho,curve,ends),...arc.slice(1),(mid+rim)/2,mid];
  const flanks=interval(nose+rho,tail-rho,s.coarse?3:8);
  const zones=[ahead,wheel(nose),flanks,wheel(tail),behind];
  const route=zones.flatMap((zone,i)=>i?zone.slice(1):zone);
  for(const b of leftRight){
    const out=[b*.06,0,-1];
    // The upper edge keeps its horizontal highlight even over a wheel well.
    s.patch(K.siding,out,route,s.coarse?[0,.68,1]:[0,.22,.46,.67,.78,.865,.93,1],(q,u)=>
      mirror(b,panel(q,lerp(upper,crown(q),u))));
    for(let j=0;j<zones.length;j++){
      const cut=j%2===1;
      const normal=j===0?[0,0,-1]:[b,0,0];
      const start=i=>cut?r+rho*Math.cos(A[i]):floor;
      const levels=s.coarse?(cut?1:[0,.36,1]):cut?[0,.34,.73,1]:[0,.087,.18,.288,.523,.803,1];
      s.patch(K.siding,normal,zones[j],levels,
        (q,u,i)=>mirror(b,panel(q,lerp(start(i),upper,u))));
      if(!cut){
        // Sill wrap and forward/rear air dams, ending at the aperture.
        s.patch(K.ebony,normal,zones[j],s.coarse?1:[0,.36,1],(q,v)=>{
          const [x,y,z]=panel(q,floor,.009-v*.023);
          return [x*b,y-v*.038,z];
        });
      }
    }
    for(const z of [nose,tail]){
      const aperture=[[z-rho,floor],...A.map(t=>[z+rho*Math.sin(t),r+rho*Math.cos(t)]),[z+rho,floor]];
      const throat=aperture.map(([q,y])=>mirror(b,panel(q,y)));
      const Q=throat.map((_,i)=>i);
      s.patch(K.liner,[0,0,1],Q,1,(i,v)=>{
        const [x,y,q]=throat[i];
        return [lerp(x,b*.395,v),y,q];
      });
      s.patch(K.liner,[b,0,0],Q,1,(i,v)=>{
        const [,y,q]=throat[i];
        return [b*.395,lerp(y,r,v*.993),lerp(q,z,v*.993)];
      });
      // Rolled lip built outside the paint. Plastic arch on the estate.
      s.patch(utility?K.flare:K.enamel,[b,0,0],Q,s.coarse?1:[0,.18,.76,1],(i,v)=>{
        const a=A[Math.min(A.length-1,Math.max(0,i-1))], [q,y]=aperture[i];
        const w=(utility?.039:.019)*v;
        return mirror(b,panel(q+w*Math.sin(a),y+w*Math.cos(a),.002+.008*Math.sin(v*Math.PI)));
      });
      distant(s,d,b,z);
    }
    const line=interval(nose+rho,tail-rho,7);
    const strip=(y,r,k)=>s.rail(k,line.map(z=>mirror(b,panel(z,y,.004))),r,[b,0,0],4);
    strip(floor+.102,.014,utility?K.flare:K.moulding);
    strip(floor+.096,.004,K.nickel);
    // Bonnet, shoulders and boot. The two half-widths share the centre.
    s.patch(K.profile,[0,1,0],route.filter(q=>Math.abs(q)<=rim),
      s.coarse?[0,.724,1]:[0,.524,.732,.871,.962,1],(q,f)=>mirror(b,top(q,f)));
  }
  s.box(K.liner,[0,floor+.027,0],[.84,.118,(curve-.041)*2]);
}

export function fittings(s,d){
  const {panel,nose,tail,r,post,split,crown,van,lorry}=d;
  for(const b of leftRight){
    if(s.coarse){
      const {stalk,centre,x}=d.mirror;
      s.box(K.moulding,[b*x,centre,stalk],[.207,.107,.117]);
      continue;
    }
    const loc=(z,dy,offset)=>mirror(b,panel(z,crown(z)-dy,offset));
    for(const z of [post-.173,van?post+.302:lorry?.697:split-.183]){
      const y=.16;
      const centre=loc(z,y,.014);
      // Recess, stem and pull. The pod end caps turn into the sheet.
      const handle=interval(-1,1,6);
      const point=(u,v,depth=0)=>loc(z+.085*u,y+.015*v,depth+.025*Math.sqrt(1.012-u*u));
      s.patch(K.moulding,[b,0,0],handle,1,(u,v)=>point(u*1.062/1.067,v*2.56-.98,.001));
      s.patch(K.enamel,[b,0,0],handle,[-1,-.6,.64,1],(u,v)=>point(u,v,.012-.009*v*v));
      s.rail(K.nickel,handle.map(u=>point(u,-.33,.014)),.0037,[0,1,0],4);
      s.box(K.ebony,[centre[0]-b*.027,centre[1]-.009,centre[2]],[.04,.041,.113]);
    }
    // Brake-line return behind the wheel and the closing edges of both doors.
    const midQ=nose+r*1.25, end=tail-r*1.25;
    const joints=[midQ+.013,post,...(lorry?[]:[d.van?end-.014:.68])];
    for(let j=0;j<joints.length;j++){
      const q=joints[j], rear=j===2;
      const line=interval(0,1,13).map(t=>{
        const u=rear&&!van?lerp(q,split,t*t*(2-t)):q+.017*Math.sin(Math.PI*t);
        return mirror(b,panel(u,lerp(d.floor+.056,crown(u),t),.0025));
      });
      s.rail(K.ebony,line,.0038,[b,0,0],4);
    }
    // Mirrors. The support is attached to the quarter post on both trims.
    const {stalk:z,centre,x}=d.mirror;
    const y=centre-.045;
    const base=[(x-.139)*b,y-.014,z-.062],body=[x*b,y+.045,z];
    s.rail(K.ebony,[base,along(base,body,.52),body],.025,[0,0,1],6);
    const oval=interval(0,2*Math.PI,10);
    const shell=(a,u)=>[b*(x+.111*Math.cos(a)*u),y+.043+.062*Math.sin(a)*u,z-.106*(1-u*u)];
    s.patch(K.enamel,[0,0,-1],oval,[.018,.524,.798,.968,1],shell);
    s.patch(K.ebony,[b,0,0],oval,1,(a,v)=>{const p=shell(a,1);p[2]+=.031*v;return p;});
    s.patch(K.mirror,[0,0,1],oval,1,(a,v)=>{const p=shell(a,.015+.976*v);p[2]=z+.027;return p;});
    s.rail(K.signal,interval(-1.05,.43,5).map(t=>shell(t,.958)),.004,[0,0,1],4);
  }
}

// The doorstep is built from 171 mm risers, 267 mm treads and either a
// shallow or a deep landing. +Z points OUT of the
// building here. Keep one foot planted until the other carries the weight.
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const cue=(t,a,b)=>ease((t-a)/(b-a));
const bell=(t,a,b,c,d)=>cue(t,a,b)*(1-cue(t,c,d));

export function stepsFor({n,run,w=1.36},side,hip,style){
  const y=n*.171;
  // The latch is on the occupant's left. Step back into the hall
  // before the leaf can sweep through the raised hand or front shoe.
  const reach=w-.122;
  const initial=[[.083,y,-.758,0],[w*.5-.218,y,-.312,0]];
  const rear=[.326,y,-1.201,0],back=[-.046,y,-1.696,0];
  const steps=[{j:1,from:initial[1],to:rear,at:.059,end:.359},
    {j:0,from:initial[0],to:back,at:.38,end:.679}];
  let at=.755;
  const to=(z,Y,s,x=.121)=>{
    const j=(steps.length+1)%2;
    const from=steps.length>1?steps.at(-2).to:initial[j];
    const end=Y<.18,x0=end?0:Y===y ? .072 : 0;
    const target=[x0+(j?x:-x),Y,z,0];
    steps.push({j,from,to:target,at,end:at+s});
    at+=s+.036;
  };
  for(const z of [-.774,-.285,.232])to(z,y,.349);
  // Walk to the edge on flat stone before starting down. Two extra
  // placements preserve which shoe reaches the newspaper first.
  const landing=run-(n-1)*.267;
  if(landing>1){
    for(const z of [landing-.578,landing-.27])to(z,y,.299);
  }
  for(let i=n-1;i>=1;i--){
    const x=i===1?(side ? .089 : .272):.125;
    to(run-(i-.5)*.267-.024,i*.171,.312,x);
  }
  to(run-.162,.171,.327,side ? .089 : .272);
  const end=steps.at(-1).end;
  const seat=run-.59;
  const hand=side>0?1:0;
  const grip=side+(side>0?-.067:side<0?.067:-.075);
  const pick=end+1.067,unfold=pick+.96;
  function sample(t,gaze=0,reply=30){
    const feet=[...initial];
    const open=bell(t,.022,1.067,2.402,3.316)*1.598;
    const latch=1-cue(t,.459,.64);
    let swing=0,load=0,drop=0;
    for(const a of steps){
      if(t<=a.at)break;
      if(t>=a.end){feet[a.j]=a.to;continue;}
      const f=(t-a.at)/(a.end-a.at);
      const [x,Y,z]=lerp(a.from,a.to,ease(f+(a.from[1]>a.to[1]?.105:0)*Math.sin(f*Math.PI)));
      const high=Math.max(a.from[1],a.to[1]);
      const down=Y<a.from[1]&&a.to[1]<a.from[1];
      if(down)drop=(a.from[1]-a.to[1])*bell(f,.304,.789,.801,1)*.432;
      const h=down?mix(a.from[1],a.to[1],cue(f,.671,1)):Y;
      const lift=(down?.135:.088)*Math.sin(Math.PI*f);
      const rise=high-h;
      // Return the heel and toe to the tread together at touchdown.
      feet[a.j]=[x,h+lift,z,(.23-.4*f+.09*rise)*Math.sin(Math.PI*f)];
      swing=(a.j?-1:1)*Math.sin(Math.PI*(f-.5));
      load=(a.j?-1:1)*Math.sin(Math.PI*f);
    }
    // After the roll clears the shins the feet can move closer together.
    // Slide along the tread, keeping the heels in front of the riser.
    const lift=cue(t,pick,pick+.906);
    for(let j=0;j<2;j++){
      const f=cue(t,pick+.56+j*.16,unfold+.11+j*.19);
      if(f)feet[j]=lerp(feet[j],[j?.153:-.171,.171,seat+(j?.42:style==='salute'?.401:.44),0],f);
    }
    const [r,l]=feet;
    const sit=cue(t,end-.405,end+.533);
    const pickUp=bell(t,end+.17,pick-.03,pick+.066,pick+.962);
    const read=cue(t,unfold-.204,unfold+.211);
    const greet=bell(reply,.027,.386,1.29,1.937)*read;
    const hello=bell(t,1.285,1.643,2.302,2.706);
    // One keeps a hand on the top corner of the paper, one waves
    // left-handed, and the neighbour at the ivy door tips a salute.
    const waveHand=style==='left'?1:0;
    const replyBow=style==='salute'?bell(reply,.186,.592,.667,1.061)*greet:0;
    // Keep the hips over the support foot. The trailing foot clears the
    // nosing before it descends past the next two risers.
    const depth=(r[2]+l[2])*.5+.036;
    const hipZ=mix(depth,seat,sit)+.069*pickUp;
    const height=Math.min(...feet.map(p=>p[1]+Math.sqrt(Math.max(.19,
      (hip-.133)**2-(p[2]-depth)**2-(Math.abs(p[0])-.128)**2))+.095));
    const hipY=mix(height-drop,.611,sit)-.016*pickUp;
    const hipX=mix(.5*(r[0]+l[0])+.029*load,0,sit)+.07*Math.sign(side)*pickUp;
    const pelvis=[hipX,hipY,hipZ];
    const walk={pelvis,feet,pickUp};
    const transfer=cue(t,end+.342,pick-.024);
    const z0=run-.134;
    const hands=feet.map(([x,Y,z],j)=>{
      const d=j?1:-1;
      const sway=Math.max(-.165,Math.min(.165,(depth-z)*.63));
      const target=[hipX+d*.291,hipY-.123+.021*Math.abs(load),hipZ+.111+sway-.245*latch*(1-j)-.183*bell(t,.443,.613,.759,.878),0,-.93,.268];
      if(j&&latch){
        const c=Math.cos(open),s=Math.sin(open);
        return lerp(target,[reach*c-.222*s-w*.5,y+1.04,.088-reach*s-.222*c,
          s,-.2,c],latch);
      }
      if(!j&&hello>0){
        const a=hello;
        return lerp(target,[hipX-.408+.049*Math.sin(t*14),hipY+.615,hipZ+.28+.238*gaze,-.17,1,.41],a);
      }
      const rest=[d*.279,.817,seat+.301,d*.07,-.32,.84];
      const aim=j===hand?[grip,.287,z0-.021,0,-.79,.615]:
        [d*.194,.751,seat+.336,-d*.12,-.26,.97];
      const take=[d*.195,.966,seat+.379,d*.16,.09,1];
      const handle=lerp(aim,take,lift);
      const spread=[d*.312,.957+.008*Math.sin(t*1.64),seat+.346,d*.28,.092,1];
      if(j===waveHand&&greet>0){
        // Leave the sheet sideways before raising the wrist. The shoulder
        // stays relaxed, with a bent elbow even at the top of the wave.
        const aside=[d*.409,.965,seat+.332,d*.25,.19,.92];
        const up=cue(greet,.31,1);
        if(style==='salute')return lerp(aside,[-.398-.038*cue(reply,.771,1.277),
          1.39+.059*replyBow,seat+.084,.584,.724,.175],up);
        if(style==='left')return lerp(aside,[.312+.058*Math.sin(reply*11),
          1.418+.024*Math.cos(reply*9),seat+.226+.066*gaze,.096+.215*Math.sin(reply*11),.964,.16],up);
        const width=style==='short'?.319:.385,beat=Math.sin(reply*13.8);
        return lerp(aside,[-width+.056*beat,1.435+.021*Math.cos(reply*9),
          seat+.221+.067*gaze,.17+.238*beat,.928,.222],up);
      }
      return lerp(lerp(target,rest,sit),lerp(handle,spread,read),transfer);
    });
    const look=hello+greet;
    const scan=.084*Math.sin(1.19*t)*read*(1-greet);
    const nod=mix(.156,.367,read)-.445*look+.127*replyBow-.53*pickUp+.051*look*Math.sin(t*5);
    return {walk,tilt:.069+.302*bell(t,-.071,.128,.31,.56)+sit*.089+1.500*pickUp-.146*greet,nod,gaze:gaze*look*.68+scan,
      turn:.039*swing+.219*gaze*look-.179*Math.sign(side)*pickUp,
      lean:-.031*load+(hand?-1:1)*.235*pickUp-.046*greet*(waveHand?1:-1),
      right:hands[0],left:hands[1],lift,read,greet,fold:waveHand?-greet:greet,sit,hello,seat,
      open};
  }
  return {sample,hand,pick,unfold,end,steps};
}

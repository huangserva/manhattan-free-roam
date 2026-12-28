import {PART as K,lerp,along,interval,leftRight} from './panels.js';
import {mirror} from './steel.js';

export function cabin(s,d){
  const {front,back,cowl,heel,cap,h,roll,tall,van,lorry,cab,top,curve}=d;
  const sedan=!d.utility;
  // All four pieces of glass share the swept corner posts. The top of
  // each pane has the same lift and crown as the corresponding roof rail.
  const longitudinal=interval(0,1,s.coarse?5:12);
  const heights=s.coarse?[0,.38,.81,1]:[0,.042,.114,.374,.676,.875,.945,1];
  const width=interval(-1,1,s.coarse?6:12);
  const edgeHeight=h-roll;
  function base(u,f){
    const end=lerp(cowl,heel,u);
    const x=lerp(van?.97:.943,lorry?.944:.931,u);
    const depth=(u-.5)*(van?.066:sedan?.217:.128);
    const q=end+depth*(1-f*f);
    const [a,b,z]=top(q,f*x);
    return [a,b-.012,z];
  }
  function roof(u,f){
    const crown=1-(2*u-1)**2;
    return [(cap+.027*crown)*f,edgeHeight+roll*(.617*(1-f*f)+.383*crown),lerp(front,back,u)+
      (u-.5)*(.128-.054*Number(d.utility))*(1-f*f)];
  }
  function rake(u,f,v){
    const p=along(base(u,f),roof(u,f),v);
    const bow=Math.sin(v*Math.PI);
    p[0]+=.027*f*bow;
    p[1]+=.013*bow;
    p[2]+=.042*(u-.5)*bow;
    return p;
  }
  for(const b of leftRight){
    s.patch(K.side,[b,0,0],longitudinal,heights,(u,v)=>[...rake(u,b,v),u,v]);
    const sideLine=(u,v)=>{
      const p=rake(u,b,v);
      p[0]+=.004*b;
      return p;
    };
    // Stainless drip rail, at the meeting line of the posts and the roof.
    s.rail(K.moulding,longitudinal.map(u=>sideLine(u,.931)),.009,[b,0,0]);
    s.rail(K.nickel,longitudinal.map(u=>sideLine(u,.072)),.009,[b,0,0]);
    const depth=b<0?0:1;
    s.patch(b<0?K.wind:K.back,[0,0,b],width,heights,(f,v)=>[...rake(depth,f,v),f*.5+.5,v]);
    // Concealed wiper arms have their own edges; the defroster is on the glass.
    if(b<0||tall||van){
      for(const i of b<0?leftRight:[0]){
        s.rail(K.ebony,interval(-.373,.373,5).map(t=>{
          const p=rake(depth,i*.387+t,.142+.043*t);
          p[1]+=.003;p[2]+=.009*b;return p;
        }),.008,[0,1,0]);
      }
    }
  }
  s.patch(K.enamel,[0,1,0],longitudinal,width,(u,f)=>[...roof(u,f),u,f*.5+.5]);
  if(cab){
    const xp=.306;
    s.box(K.ebony,[0,h+.009,.218],[.684,.032,.292]);
    s.box(K.alloy,[0,h+.056,.218],[.636,.086,.217]);
    for(const b of leftRight){
      s.patch(K.sign,[0,0,b],1,1,(u,v)=>[b*(u-.5)*2*xp,h+.025+v*.069,.218+b*.112]);
    }
  }
  if(tall||van){
    for(const b of leftRight){
      const posts=van?[.15,.515,.85]:[.196,.808];
      const crown=u=>{const p=roof(u,.834*b);p[1]=h+.031;return p;};
      for(const u of posts){
        const base=roof(u,.834*b);
        const high=crown(u);
        s.box(K.moulding,along(base,high,.46),[.056,high[1]-base[1]+.018,.135]);
      }
      s.rail(K.alloy,[posts[0]-.052,.456,posts.at(-1)+.05].map(crown),.017,[0,1,0],6);
    }
    if(tall){
      const lip=(f,v)=>{const p=roof(1,f);p[1]-=v*.008;p[2]+=v*.186;return p;};
      s.patch(K.enamel,[0,1,0],width,1,lip);
      s.patch(K.ebony,[0,-1,0],width,1,(f,v)=>{const p=lip(f,v);p[1]-=.028;return p;});
      s.patch(K.moulding,[0,0,1],width,1,(f,v)=>{const p=lip(f,1);p[1]-=.028*v;return p;});
    }
  }
  const u=lorry?.74:.896;
  s.patch(K.stop,[0,0,1],6,1,(t,v)=>{
    const p=rake(1,(t-.5)*.54,u+.035*v);p[1]+=.005;p[2]+=.011;return p;
  });
  if(lorry){
    // Removable tonneau with a ribbed seal and two hold-down rails.
    const length=curve-heel-.074;
    s.box(K.liner,[0,d.crown(heel)+.071,heel+.044+length/2],[d.half*1.83,.139,length]);
    for(const b of leftRight)s.box(K.enamel,[b*d.half*.897,d.crown(heel)+.139,heel+.044+length/2],
      [.102,.049,length+.016]);
    s.box(K.enamel,[0,d.crown(heel)+.061,curve+.047],[1.675,.156,.166]);
  }
}

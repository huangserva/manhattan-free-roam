import {PART as K,leftRight,interval,lerp} from './panels.js';
import {mirror} from './steel.js';

function tailgate(s,d,b,at){
  const {lorry,van,tall,utility,end,curve,mid,crown,floor}=d;
  const edge=mid-curve,face=[0,0,1];
  const waist=lorry?.296:van?.512:tall?.461:.437;
  const mouth=van?.574:.351;
  const upper=van?.837:tall?.823:.738+(d.cab?.011:0);
  const loc=(x,y,puff)=>at(b,x,y,puff);
  // The lip and recess behind the registration run toward the tail lamps.
  if(!lorry){
    s.patch(K.seat,face,s.coarse?2:8,s.coarse?1:4,(u,v)=>loc((mouth+.095*v)*u,lerp(waist+.059,upper,v),.006+.006*(1-u*u)));
    s.rail(K.nickel,interval(0,1,8).map(t=>loc(t*(mouth+.095),upper-.003,.019)),.006,[0,1,0],4);
  }
  const hull=(x,v)=>loc(x,waist-.017+.055*v,.026-.011*v*v);
  s.patch(utility?K.flare:K.enamel,face,interval(0,edge+.009,s.coarse?5:14),[0,.59,1],hull);
  s.rail(K.alloy,interval(0,edge+.007,14).map(t=>loc(t,waist+.018,.026)),.006,[0,1,0],4);
  // Both seams turn into a horizontal lip at the latch.
  const jamb=lorry?.674:van?.704:d.a*.828;
  const bottom=lorry?.531:waist+.049;
  const up=interval(0,1,9).map(u=>loc(jamb-.058*(1-u)**3,lerp(bottom,crown(mid),u),.011));
  s.rail(K.moulding,up,.0036,face,4);
  s.rail(K.moulding,interval(0,1,5).map(t=>loc((jamb-.058)*t,bottom,.011)),.0036,[0,1,0],4);
  if(van||lorry){
    const height=lorry?.926:.866;
    s.box(K.flare,[b*.065,height,end-.012],[.13,.062,.043]);
    s.box(K.alloy,[b*.061,height+.015,end+.012],[.122,.026,.009]);
  }else if(b>0){
    for(let i=0;i<3;i++)s.box(K.alloy,[.55+i*.035,upper-.064,end-.016],[.027,.026,.008]);
  }
  if(!van){
    s.patch(K.flare,face,8,1,(u,v)=>[b*.604+.087*Math.cos(u*Math.PI*2),
      floor+.021+.039*Math.sin(u*Math.PI*2),end-.036-v*.074]);
  }
}

export function fascias(s,d){
  const {mid,rim,end,curve,floor,panel,crown,utility,lorry,van,tall}=d;
  for(const sign of leftRight){
    const rear=sign>0;
    const face=[0,0,sign];
    const plate=rear?d.plate:d.tag;
    const mount=end+.003;
    // The backing pad penetrates the skin. Only the face takes a number.
    s.box(K.pad,[0,plate,sign*(mount-.047)],[.362,.191,.11]);
    s.patch(K.plate,face,1,1,(u,v)=>[(u-.5)*.348*sign,plate+(v-.5)*.174,sign*(mount+.014)]);
    const at=(b,x,y,offset)=>mirror(b,panel((mid-x)*sign,y,offset));
    const lamp=rear?K.tail:K.head;
    const grille=lorry?.594:tall?.493:.425;
    const height=rear?(lorry?.239:van?.176:tall?.119:.12):(lorry?.169:tall?.127:.118);
    for(const b of leftRight){
      const from=rear?(lorry||van?.686:tall?.36:.267):grille;
      const edge=mid-curve;
      const to=edge+(rear?(van?.065:.182):.052);
      const light=(u,v,dep)=>{
        // A sweep curving from a horizontal strip to a return on the wing.
        const tuck=.066*(1-v)*Math.sin((u-.5)*Math.PI);
        const r=lerp(from,to,u)-tuck;
        const apex=rear?(van||lorry?.124:.091):(van?.107:utility?.129:.116);
        const y=crown(sign*(mid-r))-apex-height*(1-v)-.032*(1-u)-.042*(1-v)*(1-u)*Number(!rear);
        return [...at(b,r,y,dep),u,v];
      };
      s.patch(lamp,face,16,s.coarse?[0,.57,1]:[0,.19,.54,.86,1],(u,v)=>light(u,v,.013));
      for(const v of [0,1]){
        s.rail(K.ebony,interval(0,1,16).map(u=>light(u,v,.013).slice(0,3)),.008,[0,1,0],4);
      }
      const y0=floor+.14;
      if(rear){
        s.patch(K.reflector,face,4,1,(u,v)=>at(b,.525+u*.211,y0+.029*v+.018*u,.011));
        const x=van?.533:.604;
        const port=(k,a,c,depth)=>{
          s.patch(k,face,8,1,(u,v)=>[b*x+.087*Math.cos(u*Math.PI*2)*lerp(a,c,v),
            floor+.021+.039*Math.sin(u*Math.PI*2)*lerp(a,c,v),sign*depth]);
        };
        if(!van){
          port(K.ebony,.012,1.026,end-.037);
          port(K.nickel,.735,1.028,end-.035);
        }
        // Rear crease joining the two light sockets.
        if(!lorry&&!van){
          const tail=crown(mid)-.178;
          s.patch(K.moulding,face,3,1,(u,v)=>at(b,u*(from+.02),tail+(v-.5)*.076,.008));
          s.rail(K.nickel,interval(0,from+.021,4).map(x=>at(b,x,tail-.037,.009)),.004,[0,1,0],4);
        }
        tailgate(s,d,b,at);
      }else{
        const large=(u,v)=>{
          const x=lerp(0,grille-.038+.064*v,u);
          const y=lerp(plate-.097,crown(-mid)-.102,v);
          return at(b,x,y,.009);
        };
        s.patch(K.intake,face,s.coarse?2:5,s.coarse?2:5,large);
        s.rail(K.nickel,interval(0,1,5).map(t=>large(t,1)),.01,[0,1,0],4);
        s.rail(K.alloy,interval(0,1,5).map(t=>large(1,t)),.008,face,4);
        const air=(u,v)=>at(b,.518+u*.207+.027*v,floor+.115+.123*v-.018*u,.011);
        s.patch(K.intake,face,5,3,air);
        s.rail(K.nickel,interval(0,1,5).map(t=>air(t,.26)),.007,face,4);
        s.patch(K.intake,face,6,3,(u,v)=>at(b,(.488-.066*v)*u,floor+.063+v*.107,.015));
      }
      const dam=(t,v)=>at(b,t,floor+v*.115,.008);
      s.patch(K.flare,face,interval(0,edge+.063,s.coarse?5:14),s.coarse?1:[0,.34,.8,1],dam);
      s.rail(K.alloy,interval(0,edge-.037,14).map(t=>dam(t,.746)),.007,[0,1,0],4);
      // Bonnet and deck-lid joints run to the leading edge of each socket.
      const start=rear?(tall||van?curve-.183:d.heel):d.cowl;
      const finish=sign*(rim-.017);
      if(!rear||(!lorry&&!van&&!tall)){
        const path=interval(start,finish,15).map(q=>{
          const pt=mirror(b,d.top(q,rear?.828:.72));pt[1]+=.002;return pt;
        });
        const last=path.at(-1);
        path.push([last[0],crown(sign*mid)-.021,sign*(end-.042)],
          [last[0],crown(sign*mid)-.073,sign*(end-.022)]);
        s.rail(K.moulding,path,.0033,[b,0,0],4);
      }
    }
    // An original paired ridge badge, carried by the grille and boot lid.
    const centre=rear?crown(mid)-.182:(crown(-mid)+plate)*.5;
    for(const b of leftRight){
      const tip=sign*(end+.005);
      s.rail(K.nickel,[[0,centre-.014,tip],[b*.038,centre+.016,tip],
        [b*.077,centre+.016,tip]],.009,face,5);
    }
  }
}

import {east,north} from './sites.js';

// West 50th goes east, Fifth goes south. Use the actual directed approaches,
// never edge IDs. Only this junction has the extra marked pedestrian runs.
export const here=(x,z)=>Math.abs(east(x,z)-100.91)<.75&&Math.abs(north(x,z)-40.5)<.75;
export const phase=(clock,axis)=>((clock+axis*25)%50+50)%50;
export function wireCrossing(graph){
  for(const node of graph.nodes){
    if(!here(node.x,node.z))continue;
    for(const {edge} of node.adj){
      for(const dir of [edge.fwd,edge.rev]){
        if(!dir||dir.to!==node)continue;
        const axis=Number(Math.abs(east(dir.from.x,dir.from.z)-100.91)>30);
        dir.light={axis,bar:axis?13.81:11.82};
      }
    }
  }
}

// Each file of walkers uses a separate line through the zebra crossing. Walking
// times and departure offsets differ, even for companions in the same file.
// Once the first walker steps off, traffic keeps the crossing clear until the
// last person reaches the kerb. Do not move people by absolute clock time.
export function crossing(player,people,character,palette){
  const walkers=[];
  const mark=(p,d)=>{
    p.e=p.axis ? d:p.lane;
    p.n=p.axis ? p.lane:d;
    p.d=d;
    p.x=465+.8746*p.e+.4848*p.n;
    p.z=-239.5+.4848*p.e-.8746*p.n;
    p.y=(p.axis?d<93.2||d>108.65:d<35.75||d>45.87)?.044:.007;
  };
  // Each end has room for a line of two to three. Offsets are measured from
  // the pavement edge, so the lead traveller passes the next one starting up.
  const file=(axis,lane,sign,styles,speed,offset)=>{
    const lo=axis?92.53:34.91,hi=axis?109.51:46.19;
    for(let i=0;i<styles.length;i++){
      const [k,col]=styles[i],id=walkers.length,shift=(id*197%13)*.012;
      const a=lo-.94*i-shift,b=hi+.94*(styles.length-i-1)+shift;
      const p=Object.assign(character(id+7),{
        kind:k,clothing:palette[col],axis,lane:lane+.056*Math.sin(id*7.72),a,b,sign,
        speed:0,pace:speed+.011*i,delay:offset+(.24+.192*(id*7%3))*i,cycle:-Infinity,
        group:axis?'walk Fifth':'walk W50',crossing:false
      });
      p.h=Math.atan2(sign*(axis?.8746:.4848),sign*(axis?-.4848:.8746));
      mark(p,sign>0?a:b);
      walkers.push(p);
    }
  };
  // Stay clear of both signal masts, the street tree, and the mailbox route.
  file(1,47.91,1,[[4,4],[0,5],[1,1]],1.348,1.14);
  file(1,48.74,1,[[2,1],[5,11]],1.436,3.54);
  file(1,49.53,-1,[[3,8],[1,2],[5,6]],1.32,1.56);
  file(1,50.39,-1,[[4,6],[0,4]],1.38,3.31);
  file(0,90.18,1,[[1,3],[5,10]],1.285,1.35);
  file(0,91.45,1,[[0,1]],1.41,2.41);
  file(0,92.70,-1,[[2,2]],1.32,2.02);

  function step(now,dt,eye){
    if((eye.x-573)**2+(eye.z+226)**2>104**2||eye.y>86)return;
    for(const p of walkers){
      const phaseTime=phase(now,p.axis);
      const cycle=Math.floor((now+p.axis*25)/50);
      const sign=p.sign;
      const heading=Math.atan2(sign*(p.axis?.8746:.4848),sign*(p.axis?-.4848:.8746));
      const turn=heading-p.h+.071*Math.sin(now*.67+p.phase)*Number(!p.crossing);
      // Wait for the next WALK indication if the district loaded mid-phase.
      if(now>p.turnAfter||p.turnAfter===undefined)p.h+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*3.8);
      const start=cycle>p.cycle&&phaseTime>=p.delay&&phaseTime<p.delay+1.4;
      if(dt>0)p.speed=0;
      if(dt>0&&(p.crossing||start)){
        const old=p.d,d=sign>0?Math.min(p.b,old+p.pace*dt):Math.max(p.a,old-p.pace*dt);
        mark(p,d);
        // A late vehicle, a visitor, or a player in our path may delay this
        // person. A pause must not advance their foot cycle or cross a pole.
        const near=a=>(p.x-a.x)**2+(p.z-a.z)**2;
        const conflict=player.mode==='walk'&&player.pos.y<3.2&&near(player.pos)<.58**2
          || walkers.some(a=>a!==p&&near(a)<.642**2)
          || player.colliders.contacts.hit(p.x,p.z,.08,1.91,.30)
          || player._carTest(p.x,p.z,.084,1.87);
        if(conflict)mark(p,old);
        else{
          p.crossing=true;p.cycle=cycle;
          const dist=Math.abs(d-old);p.speed=dist/dt;p.phase+=dist*Math.PI*2/1.4;
          if(d===p.a||d===p.b){
            p.crossing=false;p.sign=-sign;p.turnAfter=now+.6;
          }
        }
      }
      if((p.x-eye.x)**2+(p.z-eye.z)**2<68*68)people.push(p);
    }
  }
  return {step,walkers};
}

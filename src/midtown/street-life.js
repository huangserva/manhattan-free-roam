import {crossing} from './crossing.js';
import {env} from '../shaders.js';
import {north,east,avenueYaw} from './sites.js';
import {seeded} from './batch.js';
import {GLINT} from './winter-light.js';

// Small groups of visitors use the same baked skeletons as the rest of the
// game. Each route follows the curb, with room for the player and the props.
export function visitors({player,people,peds,sites}){
  const rng=seeded(23591),field=player.colliders.contacts;
  const peopleHere=[],walkers=[];
  for(const entry of people.models.values())entry.mesh.layers.enable(GLINT);
  const kind=[0,1,4,2,5,0,1,3,4,5,0,2,1,4,2,3];
  const palette=[[.83,.907,.983],[1.09,.965,.812],[.843,1.05,1.072],[1.1,.337,.435],[.71,.855,1.17],
    [.95,.514,.429],[.38,.76,.84],[.92,.72,.556],[.72,.942,.82],[.644,.417,.662],[1,1,1],[.94,.729,.714]];
  const character=(i)=>({kind:kind[i%kind.length],clothing:palette[(i*7+2)%palette.length],scale:.925+.118*rng(),phase:rng()*6.28,tilt:0,speed:0,state:'walk'});
  const walk=(e,way,lane,side,k)=>{
    walkers.push(Object.assign(character(k),{e,way,lane,side,pace:1.01+rng()*.47,pause:0,next:e+way*(6+rng()*19)}));
  };
  for(let i=0;i<13;i++)walk(-158+i*10.77+rng()*4.25,i%3===1?-1:1,i%3===1?47.58:46.74,1,i);
  for(let i=0;i<8;i++)walk(-154+i*17+rng()*7.1,i%2?1:-1,i%2?33.28:32.046,-1,i+1);
  for(let i=0;i<5;i++)walk(21.2+i*13.37+rng()*3,i%2?1:-1,i%2?48.2:49.03,2,i+3);
  const staff=[];
  for(const o of sites)if([1,4,10,11,15,17].includes(o.id)){
    const c=Math.cos(o.heading),s=Math.sin(o.heading);
    const u=[1,4,10].includes(o.id)?1.772:-.91,d=[1,4,10].includes(o.id)?-2.663:-1.576;
    const x=o.x+c*u+s*d,z=o.z-s*u+c*d;
    staff.push(Object.assign(character(o.id),{x,y:.067,z,h:Math.PI-o.heading+.24+(o.id%2?1:-1)*.35}));
  }
  let prev=env.uTime.value;
  const free=(x,z,y=.05)=>!field.hit(x,z,y+.13,y+1.71,.264)&&!player.colliders.hit(x,z,y+.5,y+1.71,.268);
  // People watching the window displays, meeting outside the theatre and
  // waiting at the kerb. Keep the centre of the sidewalk and all doorways clear.
  // Use the existing Tripo actors with a different idle phase for each visitor.
  const guests=seeded(246601);
  function wait(e,n,k,col,atE,atN,group){
    // Leave the path between the queue and the curb open to a moving pair.
    if(e<-27&&n>45&&n<49)n=n>47?48.352+(n-48.09)*.53:46.002+(n-46.1)*.44;
    const q=.8746*e+.4848*n,x=465+q,z=-239.5+.4848*e-.8746*n;
    const de=atE-e,dn=atN-n;
    const h=Math.atan2(.8746*de+.4848*dn,.8746*dn-.4848*de);
    if(!free(x,z,.046)||field.hit(x,z,.046,1.925,.309))return;
    if(staff.some(v=>Math.hypot(v.x-x,v.z-z)<.718))return;
    const p={x,z,e,n,y:.044,kind:k,scale:.906+.144*guests(),phase:guests()*6.28,
      clothing:palette[col],group,base:h,h,tempo:.21+guests()*.23,
      state:'walk',speed:0,tilt:0};
    staff.push(p);
  }
  // A pair of readers, commuters, then the theatre steps.
  wait(-136.38,48.045,1,8,-136.02,49.32,'books');
  wait(-135.46,47.993,4,1,-136.34,48.42,'books');
  wait(-127.62,46.025,2,4,-128.41,45.24,'florist');
  wait(-123.03,48.13,0,1,-122.29,47.89,'hotel');
  wait(-122.19,48.05,5,6,-122.94,47.98,'hotel');
  wait(-114.21,46.067,4,5,-113.45,44.8,'hotel');
  wait(-111.69,48.08,2,9,-111.23,49.6,'toys');
  wait(-104.35,48.055,5,3,-104.77,49.45,'toys');
  wait(-94.03,46.063,0,10,-92.88,45.58,'taxi');
  wait(-93.08,46.18,1,4,-94.12,46.01,'taxi');
  wait(-89.67,48.054,5,0,-90.67,49.11,'cafe');
  wait(-82.42,48.14,4,2,-81.36,48.04,'tickets');
  wait(-81.51,48.089,1,10,-82.36,47.96,'tickets');
  wait(-80.44,48.17,0,1,-79.56,48.8,'tickets');
  wait(-79.59,48.038,2,5,-79.1,49.34,'tickets');
  wait(-77.85,48.145,1,4,-78.36,48.67,'tickets');
  wait(-76.87,48.096,5,0,-77.92,48.57,'tickets');
  wait(-76.65,46.11,0,11,-75.82,46.24,'matinee');
  wait(-75.643,46.27,2,8,-76.58,46.17,'matinee');
  wait(-74.79,46.016,1,3,-75.62,46.36,'matinee');
  wait(-64.5,48.091,5,2,-64.94,49.71,'outfitters');
  wait(-57.97,48.17,0,11,-57.91,49.23,'watches');
  wait(-44.417,48.16,1,9,-45.024,48.97,'pine');
  wait(-37.45,46.336,4,8,-36.47,46.01,'coffee');
  wait(-36.51,46.098,2,3,-37.52,46.21,'coffee');
  // Posts on the opposite side of the street have room for groups.
  for(const [e,n,k,side] of [
    [-146,30.26,3,1],[-136.24,30.85,0,1],[-121.26,30.88,2,-1],
    [-116.64,31.04,5,1],[-100.67,30.72,1,1],[-88.81,30.76,2,-1],[-63,30.87,3,1],
    [-42.48,31.14,5,-1],[29.31,32.07,2,1],[49.07,32.08,0,-1],
    [57.26,32.14,4,1],[72.65,32.16,5,-1]]){
    wait(e,n,k,(k*3+4)%12,e+side,n+.33,'foyer');
    wait(e+side*.858,n+.27,(k+2)%6,(k+2)%12,e,n,'foyer');
  }
  wait(29.3,49.49,5,4,29.7,50.47,'posters');
  wait(36.96,49.47,4,2,37.91,49.25,'posters');
  wait(37.87,49.461,2,4,36.84,49.01,'posters');
  wait(58.14,49.492,1,11,57.14,50.28,'posters');
  wait(56.88,49.441,0,2,57.42,50.51,'posters');
  // At the avenue, leave both postboxes approachable from either side.
  for(const s of [-1,1]){
    wait(86.03,s*16.5,1,7,85.41,s*15.77,'display');
    wait(85.94,s*15.53,5,2,85,s*16,'display');
    wait(86.12,s*22.9,4,5,85,s*23.1,'display');
    wait(91.63,s*25.7,0,4,94,s*26.7,'crossing');
    wait(92.35,s*26.12,2,1,95,s*25.5,'crossing');
    wait(92.18,s*27.38,1,9,95,s*27.71,'crossing');
    wait(92.46,s*8.41,5,11,94,s*9.1,'corner');
    wait(91.75,s*7.58,3,1,92.71,s*8.39,'corner');
  }
  // People at the corners of the two busy avenues. The crossings below
  // have a separate corridor with stop lines for south- and eastbound traffic.
  for(const [e,n,k,c,de,dn] of [
    [112.12,46.44,0,2,-.7,-3],[112.73,47.02,1,6,.2,-2],[113.94,46.86,4,1,-2,-3],
    [115.5,48.31,2,10,1.3,.7],[116.33,48.48,5,9,-.9,-.5],
    [109.72,34.64,2,4,-2,0],[109.46,33.42,0,2,-3,.6],[110.54,34.40,1,8,-2,.9],
    [109.62,32.44,4,6,-3,.3],[111.1,33.12,1,7,-1,.3],[111.48,34.87,5,5,-.4,1.1],
    [113.27,35.03,0,3,-.2,1.4],[114.04,34.89,1,1,-.4,2.5],[114.59,34.18,4,7,-2,.9],
    [92.48,32.36,0,6,2,-.1],[91.86,33.44,4,0,2,-.3],[92.15,31.46,3,7,2,.2],
    [90.63,31.91,2,1,1,.6],[90.77,33.06,5,9,.8,-.3],
    [91.06,54.77,5,0,-2,.1],[90.22,54.35,2,1,.4,.6],[109.65,54.31,4,9,-3,.2],
    [87.03,51.67,4,5,-1.1,1.7],[86.31,51.05,0,2,-1,1]
  ])wait(e,n,k,c,e+de,n+dn,'avenue');
  const intersection=crossing(player,peopleHere,character,palette);
  function limit(x,low,high){return Math.max(low,Math.min(high,x));}
  // Surveyed inside edges of the West 50th pavement in the local grid.
  // Shape the two paths before reaching a bench, a flight of steps, a tree
  // or a group of readers. The contacts below still check every actual step.
  const curb=[
    [-150,-147.79,46.69],[-128.55,-126.77,46.62],[-115.02,-113.4,46.66],
    [-94.97,-92.16,46.77],[-85.37,-82.75,46.738],[-77.48,-73.88,46.738],
    [-70.07,-68.46,46.923],[-67.98,-65.64,46.8],[-56.03,-53.05,46.705],
    [-38.36,-35.58,46.77]
  ];
  const shop=[
    [-161,-155.73,47.24],[-137.2,-134.58,47.662],[-123.97,-121.21,47.675],
    [-112.62,-110.74,47.676],[-105.36,-103.4,47.658],[-101.34,-95.14,47.453],
    [-90.53,-88.8,47.674],[-83.17,-75.97,47.689],[-65.41,-63.56,47.674],
    [-58.86,-57.08,47.68],[-45.35,-43.47,47.684]
  ];
  function northLanes(e){
    let l=46.406,r=47.937;
    for(const [a,b,n]of curb)l=Math.max(l,n-.36*Math.max(0,a-e,e-b));
    for(const [a,b,n]of shop)r=Math.min(r,n+.36*Math.max(0,a-e,e-b));
    return [l,r];
  }
  function step(eye){
    const now=env.uTime.value,dt=Math.max(0,Math.min(now-prev,.05));prev=now;
    peopleHere.length=0;
    for(const p of staff)if((p.x-eye.x)**2+(p.z-eye.z)**2<68*68){
      if(p.group){
        const t=now*p.tempo+p.phase, glance=Math.max(Math.sin(t),0);
        p.h=p.base+.035*Math.sin(1.48*t)+.198*glance**5;
      }
      peopleHere.push(p);
    }
    intersection.step(now,dt,eye);
    const pe=east(player.pos.x,player.pos.z),pn=north(player.pos.x,player.pos.z);
    for(const p of walkers){
      const old=p.e,oldN=p.n,looking=p.pause>0;
      if(looking)p.pause=Math.max(0,p.pause-dt);
      else if((p.e-p.next)*p.way>0){
        p.next+=p.way*(24+rng()*53);
        if(p.side>0)p.pause=.74+2.12*rng();
      }
      const lo=p.side===2?21:-161,hi=p.side===2?82:-27;
      // Turn only when travelling outwards. A waiting neighbour can
      // temporarily prevent the first step in the opposite direction.
      if(p.way>0&&old>=hi || p.way<0&&old<=lo){
        p.way*=-1;p.next=old+p.way*21;p.pause=1.92;
      }
      // Leave a turning pocket. A follower cannot take the space that
      // the person at the end needs in order to change walking direction.
      const door=p.way>0?hi:lo;
      const waiting=p.side===2&&Math.abs(door-old)<1.15&&walkers.some(t=>
        t!==p&&t.side===p.side&&p.way!==t.way&&(t.e-old)*p.way>0&&Math.abs(t.e-door)<.91);
      // Finish crossing into the other lane before returning down the
      // street, including when a new visitor enters the turn from the side.
      const turning=p.side===2&&(p.way<0?old>=hi-.24&&oldN<49.14:old<=lo+.24&&oldN>48.18);
      const e=old+p.pace*p.way*(p.pause>0||waiting||turning?0:dt);
      const near=player.mode==='walk'&&player.pos.y<3.4&&Math.abs(pe-e)<6.12
        &&Math.abs(pn-p.lane)<2.03;
      let desired=p.lane,alternate=p.lane+(p.way>0?-.62:.62);
      // Keep direction through a merge. Sending two opposing streams
      // to whichever lane is farther from a runner creates a head-on jam.
      const outer=p.way<0;
      if(p.side===1){
        const [l,r]=northLanes(e);
        desired=outer?r:l;alternate=outer?l:r;
        if(near){
          const margin=outer?r-pn:pn-l;
          if(margin<.74)desired+=outer?.029:-.043;
        }
      }else if(p.side===2){
        // Both directions follow the display windows before reaching the
        // news boxes. Keep the return path continuous as a player walks by.
        const u=limit((e-58.83)/2.62,0,1),bend=u*u*(3-2*u);
        const low=48.06+.468*bend,high=48.784+.492*bend;
        desired=outer?high:low;alternate=outer?low:high;
      }else{
        desired=outer?33.09:32.165;
        alternate=outer?32.165:33.09;
      }
      desired+=Math.sin(e*.39)*.018;
      const cur=oldN??desired;
      let got=false;
      // Include agents we have not advanced yet. If both are blocked the
      // player has priority, then the person already passing, then arrivals.
      const safe=(tx,tz)=>{
        for(const t of walkers)if(t!==p&&t.n!=null&&(t.x-tx)**2+(t.z-tz)**2<.587**2)return false;
        for(const t of staff)if((t.x-tx)**2+(t.z-tz)**2<.58**2)return false;
        return true;
      };
      const dPlayer=oldN!=null?(pe-old)**2+(pn-oldN)**2:Infinity;
      const candidate=(next,side)=>{
        const x=465+.8746*next+.4848*side,z=-239.5+.4848*next-.8746*side;
        if(near&&(pe-next)**2+(pn-side)**2<Math.min(.704**2,dPlayer+.00001))return false;
        if(!free(x,z)||!safe(x,z))return false;
        if(player.vehicle&&Math.hypot(player.vehicle.x-x,player.vehicle.z-z)<9
          &&player._carTest(x,z,.06,1.9))return false;
        p.n=side;p.e=next;p.x=x;p.z=z;p.y=.044;return true;
      };
      const step=dt*(near?1.82:1.06);
      const side=oldN==null?desired:cur+limit(desired-cur,-step,step);
      got=candidate(e,side);
      if(!got&&oldN!=null){
        // A side step must either make room for the player, or get us
        // closer to our own free route. A forward test that fails must
        // never count as a walking step simply because a foot could move.
        if(Math.abs(side-cur)>.001)got=candidate(old,side);
        if(!got&&!turning)got=candidate(e,cur);
        // If two walkers are already abreast on entering the pocket,
        // give the leader room for one more step before it turns across.
        if(!got&&turning&&Math.abs(side-cur)>.001&&old<hi+.66&&old>lo-.66){
          got=candidate(old-p.way*dt*.94,cur);
        }
        if(!got&&near&&dPlayer<1.04){
          const away=Math.sign(old-pe)||p.way;
          const sign=outer?1:-1;
          const move=cur+sign*step;
          got=Math.abs(move-desired)<.29&&candidate(old,move)
            || candidate(old+away*dt*1.18,cur);
        }
      }else if(!got){
        for(const off of [alternate,cur-.7,cur+.7,cur-.3,cur+.3])if(candidate(e,off)){got=true;break;}
      }
      if(p.n==null||Math.hypot(p.x-eye.x,p.z-eye.z)>69)continue;
      const aim=looking?-avenueYaw:Math.atan2(p.way*.8746,-p.way*.4848);
      if(p.h==null)p.h=aim;
      p.h+=Math.atan2(Math.sin(aim-p.h),Math.cos(aim-p.h))*Math.min(1,dt*5);
      const moved=Math.hypot(p.e-old,p.n-(oldN??p.n));
      p.speed=dt>0?moved/dt:p.speed;
      p.phase+=moved*Math.PI*2/1.4;
      peopleHere.push(p);
    }
  }
  return {peopleHere,step,intersection,walkers};
}

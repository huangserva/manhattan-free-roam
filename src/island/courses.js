// Original courses. Control points are in metres in the same local
// projection as the street data. Route lengths use the playable network.
import {distance} from './boroughs.js';
export const perry={x:-1842.85,z:2359.45,yaw:1.3811,opening:460};
const pier=[[-2761,5625],[-2586,4918],[-2435,4203],[-2324,3548],[-2257,2864],[-2207,2126],[-2063,1244],[-1977,307],[-1558,-483],[-956,-1412]];
const westPark=[[361,-1451],[843,-2100],[1021,-2504],[1420,-3173],[2071,-4180],[2422,-4701]];
const eastPark=[[2498,-4551],[2446,-4004],[2248,-3295],[1672,-2699],[1410,-2152],[1009,-1448]];
const uptown=[[2205,-6049],[2840,-7188],[3575,-8507],[3875,-9044],[4401,-9992],[4899,-10884]];
const street=(n,a)=>a.map(([x,z])=>[x,z,n]);
const ave=street('Broadway',[[-2444,5569],[-1956,4801],[-1650,4322],[-1329,3825],[-954,3245],[-772,2963],[-586,2482],[-412,1323],[-310,552],[-172,-90],[138,-882]]);
const rows=[
  ['perry','佩里街短冲','Perry dash','穿过西村三个街口。起步到第一个路口，试试响铃。','Head across the Village. Ring the bell as you approach the first junction.',
    street('Perry Street',[[perry.x,perry.z],[-1747,2341],[-1631,2319],[-1524,2298],[-1429,2279]])],
  ['harbor','海风来信','Harbor mail','从炮台公园绕过港口，在海风里冲过世贸中心。','Round the inlet from the Battery and pass the World Trade Center.',
    [...street('Battery Bikeway',[[-2423,6059],[-2585,5802]]),...street('Hudson River Greenway',pier.slice(0,3))]],
  ['market','街市与剧场','Markets to marquees','从唐人街经过小意大利，沿拉斐特街骑到剧院区。','Take Lafayette Street through Chinatown and Little Italy, then head for the theaters.',
    street('Lafayette Street',[[-1341,4129],[-1075,3678],[-877,3344],[-550,2840]])],
  ['hudson','河畔画廊','West Side glide','在哈德孙河边，经过旧码头和切尔西。','Trace the old piers and the Chelsea shoreline.',
    street('Hudson River Greenway',pier.slice(3,9))],
  ['broadway','百老汇的灯','Broadway lights','从金融区骑往时代广场，留意转角的来车。','Ride from the financial district through Times Square. Check for cross traffic.',
    ave],
  ['park','中央公园环线','Central Park loop','从东侧逆时针环行，转过北端再沿西侧返回。','Go counterclockwise up the East Drive, round the north end and back down the west.',
    [...street('East Drive',eastPark.slice().reverse()),...street('West Drive',westPark.slice().reverse()),[1009,-1448,'East Drive']]],
  ['uptown','高地来客','Uptown express','从哥大向北，沿阿姆斯特丹大道经过哈莱姆，进入高地。','Ride north from Columbia through Harlem into the Heights.',
    street('Amsterdam Avenue',uptown)],
  ['long','从南到北','End to end','从港湾出发，沿河岸北上，穿过公园和哈莱姆，终点在英伍德。','Leave the harbor for the river path. Cross the park and Harlem to reach Inwood.',
    [[-2423,6059,'Battery Bikeway'],...street('Hudson River Greenway',pier),...street('East Drive',eastPark.slice().reverse()),[2422,-4701,'West Drive'],
      ...street('Amsterdam Avenue',[[2212,-6062],...uptown.slice(1)]),[5222,-12113]]],
];

export const courses=rows.map(([id,zh,n,line,hint,points],i)=>({id,zh,n,line,hint,points,index:i,x:points[0][0],z:points[0][1]}));

export function onRoad(X,Z,r){
  return r.k===0&&r.c>0&&r.c<=2&&r.w>=3.6||r.bk==='path'||r.bk&&r.k===1;
}
export function layout(course,streets) {
  const gates=[],legs=[];
  let length=0;
  for(const [x,z,n] of course.points){
    const named=n&&streets.snap({x,z},{ground:true,r:42,filter:(x,z,r)=>r.n===n&&onRoad(x,z,r)});
    const p=named||streets.closest({x,z},{ground:true,prefer:'ride',filter:onRoad});
    if(!p)return null;
    const gate={x:p.x,z:p.z,n:p.road.n||course.n,reach:Math.min(17,Math.max(8,p.road.w*.7+4)),placeType:'gate'};
    if(!gates.length&&course.id==='perry')Object.assign(gate,perry);
    if(gates.length){
      const prior=gates[gates.length-1],leg=streets.route(prior,gate,true);
      if(!leg||distance(prior,gate)<25)return null;
      let j=2;
      while(j+2<leg.pts.length&&Math.hypot(leg.pts[j]-prior.x,leg.pts[j+1]-prior.z)<6)j+=2;
      prior.yaw??=Math.atan2(leg.pts[j]-prior.x,prior.z-leg.pts[j+1]);
      gate.order=gates.length;
      legs.push(leg);length+=leg.length;
    }
    gates.push(gate);
  }
  return {gates,legs,length,course};
}

export function timeLabel(seconds){
  const n=Math.floor(seconds*10);
  return Math.floor(n/600)+':'+String(Math.floor(n/10)%60).padStart(2,'0')+'.'+n%10;
}

// Only count consecutive, unassisted rides. The player can take any
// streets between gates; jumping via the atlas never counts as riding.
export function timeTrial(plan,initial,odometer) {
  let age=0,index=1,prev={x:initial.x,z:initial.z},last=odometer,started=false;
  return {
    advance(p,d,dt,mounted){
      const delta=d-last;
      if(!mounted||Math.abs(p.y-1.7)>18||distance(p,prev)>Math.max(5,delta+2))return 'cancel';
      last=d;prev.x=p.x;prev.z=p.z;
      if(delta>.005)started=true;
      if(!started)return '';
      age+=dt;
      if(distance(p,plan.gates[index])>plan.gates[index].reach||p.y>7)return '';
      index++;
      return index===plan.gates.length?'done':'next';
    },
    plan,get started(){return started;},get time(){return age;},get index(){return index;},
    get gate(){return plan.gates[index];},get total(){return plan.gates.length-1;},
  };
}

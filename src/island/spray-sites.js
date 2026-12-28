// Fictional street festivals in the game, not a list of working hydrants.
// The street names refer to the existing project map (OpenStreetMap, ODbL).
// Keep the chosen kerb and street heading if the tile origin moves.
import {boroughs} from './boroughs.js';
import {spot} from './spray-path.js';

// Final column is the sign of the upstream kerb offset. Some of the
// caps are on the left of one-way streets. Going right at every cap
// would launch cyclists into oncoming traffic. Checked against road data.
export const sites=[
  ['battery','Stone Street',-2421.11,5794.31,-1],
  ['wall','Liberty Street',-2208.12,5257.44,1],
  ['wtc','Murray Street',-2250.41,4621.98,1],
  ['seaport','Beekman Street',-1629.35,5377.81,-1],
  ['tribeca','West Broadway',-2047.32,4383.84,1],
  ['chinatown','Mott Street',-1242.13,4551.12,1],
  ['les','Orchard Street',-516.48,4205.29,-1],
  ['soho','Crosby Street',-1240.50,3846.66,1],
  ['east','East 7th Street',-241.76,3217.30,-1],
  ['greenwich','Sullivan Street',-1315.40,2963.80,1],
  ['village','Perry Street',-1461.28,2290.66,1],
  ['union','East 12th Street',-673.15,2528.37,-1],
  ['flatiron','West 20th Street',-667.22,1821.68,1],
  ['chelsea','West 22nd Street',-1305.73,1282.51,-1],
  ['yards','West 30th Street',-1622.53,390.32,1],
  ['korea','West 31st Street',-506.47,905.50,1],
  ['murray','East 38th Street',969.20,1083.52,-1],
  ['times','West 43rd Street',-306.01,-71.97,-1],
  ['kitchen','West 46th Street',-717.65,-584.13,-1],
  ['fifty','West 49th Street',307.27,-275.30,-1],
  ['turtle','East 51st Street',1179.10,24.75,-1],
  ['lincoln','West 69th Street',402.47,-2059.08,1],
  ['ues','East 73rd Street',1850.14,-1637.97,1],
  ['uws','West 84th Street',405.00,-3459.10,-1],
  ['park','West 83rd Street',999.24,-3038.97,1],
  ['mile','East 88th Street',2181.43,-2844.64,1],
  ['york','East 85th Street',2844.94,-2201.76,1],
  ['valley','West 105th Street',1452.38,-4816.57,1],
  ['spanish','East 105th Street',3172.62,-3865.75,1],
  ['columbia','West 113th Street',1661.87,-5429.34,-1],
  ['harlem','West 123rd Street',2956.15,-5636.35,-1],
  ['hamilton','West 143rd Street',2670.61,-7627.22,-1],
  ['sugar','Saint Nicholas Place',3657.19,-8082.59,1],
  ['washington','West 178th Street',4281.78,-9948.57,1],
  ['fort','Dyckman Street',4637.46,-12224.45,1],
  ['inwood','Cooper Street',5015.10,-12278.57,-1],
];

const key=(x,z)=>Math.round(x*10)*500000+Math.round(z*10);
export function sprinklers(hydrants){
  const byKey=new Map(hydrants.map(p=>[key(p.x,p.z),p])),all=[];
  for(const [id,name,x,z,dir] of sites){
    let tap=byKey.get(key(x,z));
    // Rounded addresses can straddle a tenth. Never put a detached
    // pipe in the road if the original street fitting is no longer here.
    if(!tap)tap=hydrants.find(p=>(p.x-x)**2+(p.z-z)**2<.001);
    if(!tap||Math.hypot(x-tap.x,z-tap.z)>.034)continue;
    const district=boroughs.find(b=>b.id===id);
    const pipe={district,id,name,x:tap.x,z:tap.z,c:-tap.ux,s:tap.uz,dir,length:26};
    pipe.keeper=spot(pipe,-.703,-.117);
    pipe.middle=spot(pipe,0,4.43);
    all.push(pipe);
  }
  return all;
}

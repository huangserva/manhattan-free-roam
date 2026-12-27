// Neighbourhood anchors for this game's routes. These are not legal boundaries.
// District IDs are saved in passports, so always add new IDs rather than renumber.
export const boroughs = [
  ['battery','炮台公园','The Battery',-2590,5745,'沿着海风出发，第一封信要送到渡口。','Bring the first letter down to the ferry.'],
  ['wall','金融区','Financial District',-2150,5430,'从交易所的石柱间找一条通往水边的窄街。','Find a lane from the exchange to the water.'],
  ['wtc','世贸中心','World Trade Center',-2362,4850,'在白色穹顶和玻璃高塔之间穿行。','Ride between white ribs and glass towers.'],
  ['seaport','南街海港','South Street Seaport',-1565,5291,'在码头边把旧明信片交给等船的人。','Take a faded postcard to the piers.'],
  ['tribeca','翠贝卡','TriBeCa',-2133,4170,'经过旧仓库街口，看看哪一扇门亮着灯。','Look for a light in an old warehouse street.'],
  ['chinatown','唐人街','Chinatown',-1230,4570,'绕过运河街的车流，找一间夜里还在营业的小店。','Slip away from Canal Street and find a late shop.'],
  ['les','下东区','Lower East Side',-394,4215,'从小店密集的街角出发，向东寻找河岸。','Leave the little corner shops for the East River.'],
  ['soho','苏豪区','SoHo',-1280,3674,'沿铸铁街区橱窗，收集一张新印花。','Browse the shop windows for a new stamp.'],
  ['east','东村','East Village',-66,3260,'从广场边绕过，一路寻找唱片和夜宵。','Explore the side streets for records and late bites.'],
  ['greenwich','格林尼治村','Greenwich Village',-1136,2772,'从拱门下穿过去，寻找下一家书店。','Pass beneath the arch and find a bookshop.'],
  ['village','西村','West Village',-1775,2342,'从佩里街出发，在不规则的小街里试试转弯。','Start on Perry Street and carve through the Village.'],
  ['union','联合广场','Union Square',-503,2335,'避开广场边的车，沿百老汇一路向北。','Pass the square and follow Broadway uptown.'],
  ['flatiron','熨斗区','Flatiron',-445,1685,'沿斜切街区的路口穿行，注意交叉车流。','Follow the diagonal and watch for crossing traffic.'],
  ['chelsea','切尔西','Chelsea',-1137,1231,'向西穿过画廊街区，去找哈德孙河的风。','Ride west through the gallery district to the river.'],
  ['yards','哈德孙广场','Hudson Yards',-1343,525,'从新建的高楼群骑向沿河绿道。','Leave the towers for the riverside greenway.'],
  ['korea','韩国城','Koreatown',-206,968,'在帝国大厦脚下的小街找吃的。','Find a bite below the Empire State Building.'],
  ['murray','默里山','Murray Hill',737,1097,'沿排屋和高楼之间的小街，靠近东河。','Head for the East River between row houses and towers.'],
  ['times','时代广场','Times Square',-131,-84,'穿过剧院区，观察灯牌和出租车。','Ride past the marquees and yellow cabs.'],
  ['kitchen','地狱厨房','Hell’s Kitchen',-701,-769,'沿第九大道散步，在下个街角停下来。','Stroll along Ninth Avenue to the next corner.'],
  ['fifty','西 50 街','West 50th',465,-239.5,'穿过节日灯串，逛一遍西 50 街的两侧。','Walk both sides of the holiday arcade.'],
  ['turtle','龟湾','Turtle Bay',1235,13,'从东侧的小路出发，寻找桥下的视角。','Thread the East Side for a view under the bridge.'],
  ['lincoln','林肯中心','Lincoln Square',192,-1883,'从广场骑向公园西侧的长街。','Leave the plaza for the western edge of the park.'],
  ['ues','上东区','Upper East Side',1996,-1480,'在安静的街区停下来，挑一件礼物。','Pick out a gift on a quiet side street.'],
  ['uws','上西区','Upper West Side',486,-3287,'沿百老汇向北，留意两岸的树影。','Follow Broadway north along the tree line.'],
  ['park','中央公园','Central Park',1291,-2875,'沿树影骑过湖边，公园里的小径也能走。','Take a quiet ride along the park paths.'],
  ['mile','博物馆大道','Museum Mile',2098,-2900,'顺着第五大道找螺旋状的白色建筑。','Look for a white spiral on Fifth Avenue.'],
  ['york','约克维尔','Yorkville',2872,-2295,'沿东河方向骑行，寻找公园出口。','Head east towards the river and park gates.'],
  ['valley','曼哈顿谷','Manhattan Valley',1439,-4722,'沿着公园西北角，送出上城第一张卡片。','Carry an uptown card past the northwest corner of the park.'],
  ['spanish','东哈莱姆','East Harlem',3520,-3884,'绕过大道的路口，看看两侧的街区小店。','Turn off the avenue and explore the side streets.'],
  ['columbia','晨边高地','Morningside Heights',1777,-5637,'从图书馆的台阶出发，穿过校园。','Cross the campus from the library steps.'],
  ['harlem','哈莱姆','Harlem',2854,-5919,'经过阿波罗剧院，带上一张演出的纪念票。','Ride past the Apollo with a souvenir ticket.'],
  ['hamilton','汉密尔顿高地','Hamilton Heights',2724,-7661,'沿百老汇北行，下一段靠近河边。','Stay on Broadway as the river draws closer.'],
  ['sugar','糖山','Sugar Hill',3470,-8066,'穿过旧公寓街区，找一找藏在转角的铺子。','Seek out a corner store among the old apartments.'],
  ['washington','华盛顿高地','Washington Heights',4098,-9921,'向大桥方向骑行，寻找小红灯塔。','Head toward the bridge and the little red lighthouse.'],
  ['fort','特赖恩堡公园','Fort Tryon Park',4470,-11840,'在林间找到石墙围起的博物馆。','Find the stone museum among the trees.'],
  ['inwood','英伍德','Inwood',5222,-12113,'最后一段通往主岛北端，河岸在前方合拢。','Follow the last streets to the northern tip of the island.'],
].map(([id,zh,n,x,z,line,hint],index)=>({id,n,zh,x,z,line,hint,index}));
export function districtAt(x,z) {
  let chosen=boroughs[0], best=Infinity;
  for(const b of boroughs){
    const d=(b.x-x)**2+(b.z-z)**2;
    if(d<best){chosen=b;best=d;}
  }
  return chosen;
}

// The narrow park is over four kilometres long. At either end a purely
// nearest-anchor HUD puts a rider on the surrounding avenues. Keep saved
// catalog assignments stable and use the park boundary for the live fix.
const central=boroughs.find(b=>b.id==='park');
export function districtHere(x,z){
  const east=(x-758)*.87462+(z+1000)*.48481;
  const north=(x-758)*.48481-(z+1000)*.87462;
  if(east> -617&&east<205&&north> -44&&north<4066)return central;
  return districtAt(x,z);
}

export const shopKinds={
  cafe:['咖啡馆','Café'],florist:['花店','Florist'],bakery:['面包店','Bakery'],toys:['玩具店','Toys'],
  records:['唱片店','Records'],pharmacy:['药店','Pharmacy'],books:['书店','Bookshop'],photo:['照相馆','Studio'],
  garage:['修车铺','Garage'],bikes:['自行车店','Bikes'],gallery:['画廊','Gallery'],theatre:['剧院','Theater'],
  diner:['小餐馆','Diner'],music:['乐器店','Music'],clock:['钟表铺','Clocks'],stoop:['公寓','Townhouse'],
  patisserie:['甜品店','Patisserie'],hotel:['旅馆','Hotel'],cinema:['电影院','Cinema'],
};
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const metres=d=>d<995 ? Math.round(d)+' m' : (d/1000).toFixed(d<9950?2:1)+' km';
export const coord=(x,z)=>Math.floor(x/64)*2048+Math.floor(z/64);
// A small spatial index shared by physical storefronts, street furniture and the atlas.
export class PlaceGrid {
  constructor(sites) {
    this.cells=new Map();
    for(const site of sites){
      const i=coord(site.x,site.z);
      if(!this.cells.has(i))this.cells.set(i,[]);
      this.cells.get(i).push(site);
    }
  }
  around(x,z,r,fn){
    for(let i=Math.floor((x-r)/64);i<=Math.floor((x+r)/64);i++)
      for(let j=Math.floor((z-r)/64);j<=Math.floor((z+r)/64);j++){
        const row=this.cells.get(i*2048+j);
        if(row)for(const s of row)if((x-s.x)**2+(z-s.z)**2<=r*r&&fn(s))return true;
      }
    return false;
  }
  reserved(x,z,r=0){
    return this.around(x,z,8+r,s=>{
      const u=s.u(x,z),d=s.d(x,z);
      return d>-6.05-r&&d<6.3+r&&Math.abs(u)<(d<1.28+r?3.76:1.62)+r;
    });
  }
}

// Centres, footprint bearings and area ids measured in the island's OSM
// extract. Angles are local +x turned towards +z (opposite Three's yaw).
// © OpenStreetMap contributors, ODbL. Heights and details are game models.
// Camera suggestions are for viewing, not player spawn points.
const sites = [
  ['clinton',7391511, 'Castle Clinton', '克林顿城堡', -2765.96,5866.32,-.45804,7.8,[51,14,6]],
  ['exchange',556107060, 'New York Stock Exchange', '纽约证券交易所', -2293.37,5470,.45928,93,[39,6,1]],
  ['oculus',556067212, 'Oculus · World Trade Center', '世贸中心交通枢纽',-2311.68,4970.4,.66382,47,[-84,45,32]],
  ['oneWorld',1427131552,'One World Trade Center','世界贸易中心一号楼',-2461.37,4810.07,.47517,541.3,[-249,103,333]],
  ['arch',496332538,'Washington Square Arch','华盛顿广场拱门',-1104.85,2793.68,.56488,22.2,[5,2,27]],
  ['jefferson',499328028,'Jefferson Market Library','杰斐逊市场图书馆',-1280.61,2419.93,.52976,52,[31,7,-49]],
  ['spiral',340298268,'Guggenheim Museum','古根海姆博物馆',2117.73,-2930.43,.50978,32,[-36.7,6.5,18]],
  ['low',549991514,'Low Memorial Library','哥伦比亚大学洛氏图书馆',1868.96,-5719.03,.50645,35,[4,6,56]],
  ['apollo',543597828,'Apollo Theater','阿波罗剧院',2878.52,-5925.51,.50827,22,[-28,2.4,50]],
  ['grant',543844394,'General Grant National Memorial','格兰特将军纪念堂',1766.53,-6297.61,.36624,46.9,[.6,4,37]],
  ['beacon',795357458,'Little Red Lighthouse','小红灯塔',3123.12,-10366.87,.05449,12,[-7,2,17]],
  ['cloisters',12848177,'The Met Cloisters','大都会艺术博物馆修道院分馆',4399.90,-11977.67,.35012,33.4,[62,35,-64]],
  ['federal',218675660,'Federal Hall National Memorial','联邦大厅',-2213.49,5437.21,.63798,19.3,[-25,9,39]],
];

export const iconSites = sites.map(([id,osm,n,zh,x,z,angle,h,view])=>({id,osm,n,zh,x,z,angle,h,view}));
// The apse at Fort Tryon has a separate OSM way, adjacent to the main
// complex. It shares the cloister's draw call and masonry palette.
const areas = new Set([...iconSites.map(site=>site.osm),571801342]);
export const filterIconBuilding = b=>areas.has(b.osm);
// Clear the old blank blocks. Real pass-through arches and different
// heights at each setback are registered in SolidField by addIslandIcons.
export const skipIconSolid = filterIconBuilding;


// Leave planted avenues alone outside a small entrance, plaza, marquee or
// gate. These local rectangles also keep a tree trunk out of an archway.
const forecourts = [
  ['federal',-14.65,14.65,-28.9,32.08],
  ['arch',-5,5,-19,18], ['clinton',26,43,-5,4],
  ['exchange',21,31,-4,22], ['oculus',-65,-51,-8,14],
  ['jefferson',11,21,-27,-20], ['apollo',-17,-2,30,40],
  ['spiral',-30,-17,-6,14], ['low',-10,10,27,62],
  ['grant',-9,9,13,40], ['beacon',-5,5,-6,8],
].map(([id,x0,x1,z0,z1])=>{
  const {x,z,angle}=iconSites.find(s=>s.id===id);
  return {x,z,c:Math.cos(angle),s:Math.sin(angle),x0,x1,z0,z1};
});
// Bin the visits by northing before filtering, so the common case does
// not walk every site for each of the island's tens of thousands of trees.
const gardens=Object.create(null);
for(const a of forecourts){
  for(let i=Math.floor((a.z-75)/128);i<=Math.floor((a.z+75)/128);i++)
    (gardens[i] ||= []).push(a);
}
export function clearIconApproaches(data){
  const out=data.slice();
  let n=0;
  next:for(let i=0;i<data.length;i+=3){
    const row=gardens[Math.floor(data[i+1]/128)];
    if(row)for(let j=0;j<row.length;j++){
      const a=row[j];
      const x=data[i]-a.x,z=data[i+1]-a.z;
      if(Math.abs(x)>75||Math.abs(z)>75)continue;
      const u=x*a.c+z*a.s,v=z*a.c-x*a.s;
      if(u>a.x0&&u<a.x1&&v>a.z0&&v<a.z1)continue next;
    }
    out[n++]=data[i];out[n++]=data[i+1];out[n++]=data[i+2];
  }
  if(Array.isArray(out)){out.length=n;return out;}
  return out.subarray(0,n);
}

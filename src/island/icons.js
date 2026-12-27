// Outside the original Midtown catalogue. The host excludes the 12
// corresponding generic OSM blocks from drawing and from Colliders.
import { iconSites } from './icons-sites.js';
import { iconMaterial, signAtlas, Kit } from './icons-kit.js';
import { oneWorld, oculus, exchange, arch, jefferson, clinton } from './icons-south.js';
import { low, spiral, apollo, grant, beacon, cloisters } from './icons-uptown.js';

export { iconSites, filterIconBuilding, skipIconSolid, clearIconApproaches } from './icons-sites.js';

const build={oneWorld, oculus, exchange, arch, jefferson, clinton, low, spiral, apollo, grant, beacon, cloisters};

export function addIslandIcons({scene,contacts}){
  const material=iconMaterial(), atlas=signAtlas();
  const entries=iconSites.map(site=>{
    const kit=new Kit(site,contacts,material,atlas);
    build[site.id](kit);
    const entry=kit.build();
    scene.add(entry.root);
    return entry;
  });
  function update(eye){
    for(const {site,root,near} of entries){
      const d2=(eye.x-site.x)**2+(eye.z-site.z)**2+
        Math.max(0,eye.y-site.h)**2;
      const limit=Math.min(9800,2350+site.h*17);
      root.visible=d2<limit*limit;
      near.visible=d2<(site.h>100?590:350)**2;
    }
  }
  function dispose(){
    for(const {root,shapes} of entries){
      root.removeFromParent();
      root.traverse(m=>m.geometry?.dispose());
      for(const shape of shapes)contacts.remove(shape);
    }
    material.dispose();
    atlas?.dispose();
  }
  return {entries,update,dispose};
}

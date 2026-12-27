// Keep the editable OSM JSONs in the Pages build. Static hosts need not
// provide compression, especially for a city extract over ten megabytes.
// Hashing the filenames pairs door indices with the right building order.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';

export const layers=['island','shops','banks','prints'];
export function packDistricts(){
  const assets=new Map();
  return {
    name:'manhattan-map',
    apply:'build',
    async config(){
      const index={};
      for(const name of layers){
        const input=await readFile(join('public','island',name+'.json'));
        const data=gzipSync(input,{level:8});
        const hash=createHash('sha256').update(data).digest('hex').slice(0,16);
        const path='assets/map-'+name+'-'+hash+'.bin';
        index['island/'+name]=path;
        assets.set(path,data);
      }
      return {define:{__GAME_ISLAND__:JSON.stringify(index)}};
    },
    buildStart(){
      for(const [fileName,source] of assets)this.emitFile({type:'asset',fileName,source});
    }
  };
}

// Keep the editable OSM JSONs in the Pages build. Static hosts need not
// provide compression, especially for a city extract over ten megabytes.
// Hashing the filenames pairs door indices with the right building order.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';

import {walkGrid} from '../../src/island/read-grid.js';
import {visitFiles} from '../../src/visit-files.js';

export const layers=['island','shops','banks','prints'];
export function encodeGrid(input){
  const map=JSON.parse(input);
  const data=Buffer.alloc(input.length);
  let used=0;
  walkGrid(map,(coordinates,cols)=>{
    const prior=[0,0,0],start=used;
    for(let j=0;j<coordinates.length;j++){
      const axis=j%cols,scale=axis===2?100:10;
      const v=coordinates[j],q=Math.round(v*scale);
      if(q/scale!==v||Math.abs(q)>1e8||coordinates.length%cols){
        used=start;
        return coordinates;
      }
      const delta=q-prior[axis];
      prior[axis]=q;
      let u=((delta<<1)^(delta>>31))>>>0;
      while(u>=128){data[used++]=128|(u&127);u>>>=7;}
      data[used++]=u;
    }
    return coordinates.length;
  });
  if(used>data.length)throw Error('District buffer overflow');
  const text=Buffer.from(JSON.stringify(map)),header=Buffer.alloc(8);
  header.writeUInt32BE(0x4d484731);
  header.writeUInt32LE(text.length,4);
  return Buffer.concat([header,text,data.subarray(0,used)]);
}
export function packDistricts(){
  const assets=new Map(), index={};
  return {
    name:'manhattan-map',
    apply:'build',
    async config(){
      for(const name of ['city',...layers]){
        const key=name==='city'?'city':'island/'+name;
        const input=await readFile(join('public',key+'.json'));
        const payload=name==='city'||name==='island'?encodeGrid(input):input;
        const data=gzipSync(payload,{level:8});
        const hash=createHash('sha256').update(data).digest('hex').slice(0,16);
        const path='assets/map-'+name+'-'+hash+'.bin';
        index[key]=path;
        assets.set(path,data);
      }
      return {define:{__GAME_ISLAND__:JSON.stringify(index)}};
    },
    // Start both large grids before the model queue. A link preload can
    // transfer the bytes twice on WebKit. Hand the original requests to
    // loadCity, including failures, rather than relying on the HTTP cache.
    transformIndexHtml:{
      order:'pre',
      handler(html){
        return html.replace('<link rel="preload" href="%BASE_URL%city.json" as="fetch" crossorigin />',`<script>
      (()=>{
        if(typeof DecompressionStream!=='function')return;
        const early=globalThis.__manhattanGrids=new Map();
        const files=early.files=(${visitFiles})('%BASE_URL%',${JSON.stringify(Object.values(index).map(path=>[path,assets.get(path).length]))});
        const preload=path=>{
          const url='%BASE_URL%'+path;
          early.set(url,(files?files.grid(url):fetch(url)).catch(()=>null));
        };
        preload('${index.city}');
        if(new URLSearchParams(location.search).get('island')!=='0')preload('${index['island/island']}');
      })();
    </script>`);
      }
    },
    buildStart(){
      for(const [fileName,source] of assets)this.emitFile({type:'asset',fileName,source});
    }
  };
}

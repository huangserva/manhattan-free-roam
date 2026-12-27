// The game only uses the compressed files under src. Rebuild from a local
// folder containing the original 1K colour maps, no network access needed.
// CC0. Authors and asset pages are listed in ASSETS.md.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';

const dir=process.argv[2];
const wanted=new Set(process.argv.slice(3));
if(!dir)throw Error('Pass the folder of Poly Haven 1K diffuse JPEGs');
for(const [id,slug,size,quality,sha] of [
  ['bark_platanus','platanus',640,84,'4e302eeb6a66d50880484a08bd2c6e43974eb1636397d94d9c8bc54d508c2c1b'],
  ['leafy_grass','turf',768,81,'cfa40bc9d9417d1852db8753a8d5917f110c40101179f63543c382e39bc05e4a'],
  ['painted_plaster_wall','patina',512,87,'440310f05af089f2c93353167573403cbc3f805948203237b5d26431eeb9e19c'],
  ['aerial_asphalt_01','repairs',768,79,'28bfd71288b364f825e0feb750e487410422d80bf3c31d32da01cae3bf085b58']
]){
  if(wanted.size&&!wanted.has(id))continue;
  const bytes=await readFile(join(dir,id+'_diff_1k.jpg'));
  if(createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('Source changed: '+id);
  const scan=sharp(bytes).resize(size);
  if(slug!=='turf'&&slug!=='platanus')scan.greyscale();
  const out=await scan.webp({quality,effort:6}).toFile('src/midtown/maps/'+slug+'.webp');
  console.log(id,out.width,out.height,out.size);
}

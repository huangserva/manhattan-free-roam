import sharp from 'sharp';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
if(!process.argv[2])throw Error('Specify the folder with the four ambientCG 1K-JPG zip files');
const dir='src/midtown/maps';
mkdirSync(dir,{recursive:true});
for(const [id,slug] of [['Asphalt023S','tarmac'],['Bricks074','brick'],['Concrete016','stone'],['PavingStones070','walk']]){
 const src=k=>execFileSync('unzip',['-p',process.argv[2]+'/'+id+'.zip',id+'_1K-JPG_'+k+'.jpg'],{maxBuffer:5000000});
 const raw=src('Color');
 await sharp(raw).resize(1024).webp({quality:86}).toFile(dir+'/'+slug+'.webp');
 const norm=await sharp(src('NormalGL')).resize(768,768,{fit:'fill'}).removeAlpha().raw().toBuffer();
 const rough=await sharp(src('Roughness')).resize(768,768,{fit:'fill'}).greyscale().raw().toBuffer();
 for(let i=0;i<rough.length;i++)norm[i*3+2]=rough[i];
 await sharp(norm,{raw:{width:768,height:768,channels:3}}).webp({quality:89,smartSubsample:true}).toFile(dir+'/'+slug+'-n.webp');
}

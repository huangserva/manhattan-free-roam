// Preview a stand-alone passing/ checkout against a separate, read-only game
// tree. This server makes no changes to the target checkout.
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const folder=dirname(fileURLToPath(import.meta.url));
const here=resolve(folder,'../..');
const root=resolve(process.argv[2]||here);
const moduleDir=join(here,'src/passing');
const publicDir=resolve(process.env.PASSING_PUBLIC||join(root,'public'));
const server=await createServer({
  root,publicDir,configFile:false,cacheDir:join(folder,'passing-proof/.cache'),
  server:{port:5384,strictPort:true,host:'127.0.0.1',watch:null,hmr:false,fs:{allow:[root,here,publicDir]}},
  resolve:{dedupe:['three']},optimizeDeps:{noDiscovery:true,include:['three']},
  plugins:[{name:'standalone-stories',enforce:'pre',
    configureServer(server){
      server.middlewares.use('/inspection',async(_,response)=>{
        const html=readFileSync(join(folder,'passing-gallery.html'),'utf8');
        response.setHeader('Content-Type','text/html');response.end(await server.transformIndexHtml('/inspection.html',html));
      });
    },
    resolveId(path,importer){
      if(path==='/src/passing/index.js'||path==='../passing/index.js')return join(moduleDir,'index.js');
      if(importer?.startsWith(moduleDir+'/')&&path.startsWith('../'))return resolve(root,'src/passing',path);
    }
  }]
});
await server.listen();
server.printUrls();

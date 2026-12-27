// Prepare the new coat as the street streams in. Stale decodes cannot
// touch the canvas if the rider has turned away or changed districts.
export function preparePrint(photo,{key,seed},ready){
  let cancelled=false,worker,timeout,fallback=false;
  const stop=()=>{clearTimeout(timeout);worker?.terminate();worker=null;};
  async function develop(blob){
    stop();
    if(cancelled)return;
    try{
      if(!blob||blob.size>170800)throw Error('No impression');
      const reader=new FileReader();
      const data=await new Promise((resolve,reject)=>{
        reader.onload=()=>resolve(reader.result);
        reader.onabort=reader.onerror=reject;
        reader.readAsDataURL(blob);
      });
      if(cancelled)return;
      const image=new Image();image.src=data;
      await image.decode();
      if(!cancelled)ready(data,image);
    }catch{if(!cancelled)ready(null);}
  }
  async function onMain(){
    if(fallback||cancelled)return;
    stop();fallback=true;
    try{
      const img=new Image();img.src=photo;
      const [{paintRide}]=await Promise.all([import('./linocut.js'),img.decode()]);
      if(cancelled)return;
      if(globalThis.requestIdleCallback)await new Promise(r=>requestIdleCallback(r,{timeout:180}));
      if(cancelled)return;
      const cv=paintRide(img,{key,seed});
      cv.toBlob(b=>{
        if(cancelled)return;
        if(b&&(b.type==='image/png'||b.size>81400))cv.toBlob(develop,'image/jpeg',.645);
        else develop(b);
      },'image/webp',.68);
    }catch{if(!cancelled)ready(null);}
  }
  try{
    if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined')onMain();
    else{
      worker=new Worker(new URL('./impression.worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{if(!fallback)data?develop(data):onMain();};
      worker.onerror=e=>{e.preventDefault();onMain();};
      worker.postMessage({photo,key,seed});
      timeout=setTimeout(onMain,2400);
    }
  }catch{onMain();}
  return ()=>{cancelled=true;stop();};
}

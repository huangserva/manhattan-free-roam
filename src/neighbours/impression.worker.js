import {paintRide} from './linocut.js';

// Only the in-memory, base64-encoded negative is sent to the worker.
// It never fetches a resource, even if a save has been edited by hand.
self.onmessage=async({data:{photo,key,seed}})=>{
  let negative;
  try{
    const [prefix,body]=photo.split(',');
    const bytes=Uint8Array.from(atob(body),letter=>letter.charCodeAt(0));
    negative=await createImageBitmap(new Blob([bytes],{type:prefix.slice(5,-7)}));
    const sheet=paintRide(negative,{key,seed},(w,h)=>new OffscreenCanvas(w,h));
    let proof=await sheet.convertToBlob({type:'image/webp',quality:.68});
    if(proof.type==='image/png'||proof.size>81400){
      proof=await sheet.convertToBlob({type:'image/jpeg',quality:.645});
    }
    self.postMessage(proof);
  }catch{self.postMessage(null);}
  finally{negative?.close();}
};

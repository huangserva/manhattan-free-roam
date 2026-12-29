// Time-bound the whole response, not just its headers. A timeout signal
// with a listener can keep the previous page alive for the full deadline
// in a WebView. Release both timer and listener as soon as the body settles.
export async function assetBytes(url,ms,options={}){
  const controller=new AbortController();
  const parent=options.signal;
  const abort=()=>controller.abort();
  if(parent?.aborted)throw parent.reason??new DOMException('Aborted','AbortError');
  parent?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,ms);
  try{
    const response=await fetch(url,{...options,signal:controller.signal});
    if(!response.ok)throw Object.assign(new Error('HTTP '+response.status),{status:response.status});
    return await response.arrayBuffer();
  }finally{
    clearTimeout(timer);
    parent?.removeEventListener('abort',abort);
  }
}

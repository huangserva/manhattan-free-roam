// Keep one request per harbour, including on a slow connection. A missed
// first request must not make a broken skyline permanent. Automatic retries
// only run while the player is actually looking towards the water.
export function harborRequest(load, now=()=>performance.now()){
  let pending,at=0,backoff=2100,complete=false;
  function request(){
    if(complete)return Promise.resolve(true);
    if(pending)return pending;
    pending=Promise.resolve().then(load).then(done=>{
      complete=done;
      return done;
    }).finally(()=>{
      if(!complete){
        at=now()+backoff;
        backoff=Math.min(60000,backoff*2);
      }
      pending=null;
    });
    return pending;
  }
  return {request,due:()=>!complete&&!pending&&now()>=at};
}

export async function inSlices(iterator,interactive){
  let tick=performance.now();
  while(true){
    const {value,done}=iterator.next();
    if(done)return value;
    if(performance.now()-tick>(interactive()?5:16)){
      if(globalThis.scheduler?.yield)await scheduler.yield();
      else await new Promise(res=>setTimeout(res,0));
      tick=performance.now();
    }
  }
}

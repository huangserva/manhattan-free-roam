import {Kit,iconMaterial,signAtlas} from '../island/icons-kit.js';
import {detailLayer} from '../island/afternoon.js';
import {valley,along,bores} from './alignment.js';
import {listen} from './ties.js';
import {subjects,readerSpot,railFront} from './shutter.js';
import {service} from './rolling.js';
import {bow,trestle} from './bridge.js';
import {station} from './station.js';
import {tunnel,way} from './roadbed.js';

function* spans(scene,field,material,atlas){
  for(const [from,to] of [[-262,-161],[-161,-57],[-57,57],[57,154],[154,253]]){
    const k=new Kit(valley,field,material,atlas);
    way(k,from,to);
    trestle(k,from,to);
    if(from===bores[0])tunnel(k,-1);
    if(to===bores[1])tunnel(k,1);
    if(from<0&&to>0){bow(k);station(k);}
    const p=k.build();
    p.root.getObjectByName('Structure').layers.enable(detailLayer);
    p.near.traverse(m=>{if(m.name==='Trim')m.layers.enable(detailLayer);});
    if(scene)scene.add(p.root);
    yield Object.assign(p,{from,to});
  }
}
export function sections(...args){
  return [...spans(...args)];
}

// Build only in West Harlem. The distribution of shadows and the
// collision field are independent of decorative detail distance.
export function viaduct({scene,player,audio}){
  const sound=audio?.streetSound?listen(audio):null;
  let pieces,trains,material,pending,negative,shown=false,t=9.314,snapped=-100;
  function count(){
    const pos=shown&&readerSpot(player);
    return pos?subjects(t,pos).length:-1;
  }
  const line={
    get pieces(){return pieces;},
    count,
    get fresh(){return t-snapped<7.71;},
    // Timetable cue, not an award. Credit still depends on the actual
    // train silhouettes in the street photo at the instant of the bell.
    get approaching(){return (t+30)%30>=8.42&&(t+30)%30<=12.54;},
    ring(locals){
      const n=count();
      if(n<0||t-snapped<.21)return false;
      snapped=t;
      negative=railFront(n);
      locals.shutter(negative);
      if(n)audio?.streetSound?.('trainReply',n===1?.44:.717);
      audio?.streetSound?.('shutter',.893);
      return true;
    },
    get trains(){return trains;},
    get time(){return t;},
    update(dt){
      const q=along(player.camera.position);
      const d=Math.max(0,Math.abs(q.x)-315);
      const range=d*d+q.z*q.z,near=range<510*510;
      if(range>610*610&&!shown)return;
      // Prebuild one span per frame as an approaching rider gets near.
      // A map jump directly to the bridge still installs all contacts
      // before the rider can move.
      if(!trains){
        if(!pending){
          pieces=[];material=iconMaterial();
          pending=spans(scene,player.colliders.contacts,material,signAtlas());
        }
        do{
          const p=pending.next();
          if(p.done){
            pending=null;
            trains=service(scene,material,player.colliders.contacts);
            break;
          }
          p.value.root.visible=false;
          pieces.push(p.value);
        }while(near);
        if(!trains)return;
      }
      if(!near&&!shown)return;
      trains.root.visible=near;
      if(near){
        t+=dt;
        trains.update(t,q,player.pos.y);
        // A key press can arrive between two simulation steps. Credit
        // exactly the frame about to be exposed, even on a moving bike.
        if(negative){
          Object.assign(negative,railFront(subjects(t,q).length));
          negative=null;
        }
        sound?.(q,t,dt);
      }else trains.release();
      for(const p of pieces){
        const x=Math.max(p.from-q.x,0,q.x-p.to),r=x*x+q.z*q.z;
        p.root.visible=near&&r<495*495;
        p.near.visible=r<143*143;
      }
      shown=near;
    }
  };
  return line;
}

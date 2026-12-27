import {timetable,services,consists,spacing,axle,pivot} from './timetable.js';
import {stop} from './alignment.js';

// The rail joint nearest the listener produces two impacts per truck.
// Trigger by axle passage instead of animation frames, incl. slow braking.
export function listen(audio){
  let old,road,joint,next=-Infinity;
  return function sound(eye,at,dt){
    const rail=Math.round(eye.x/18)*18;
    if(dt<=0||Math.abs(eye.z)>99||Math.abs(rail)>259){
      old=undefined;return;
    }
    const before=old;
    old=at;
    if(before==null||at<=before||at-before>.22||rail!==joint){
      joint=rail;next=at;road=-Infinity;return;
    }
    const volume=1/(1+(eye.z/49)**2);
    let close=0,hit=0;
    for(let i=0;i<services;i++){
      const p=timetable(at,i);
      const dx=Math.abs(p.x-eye.x);
      if(dx>117)continue;
      const amp=volume*Math.min(1,p.v/12);
      close=Math.max(close,amp*Math.exp(-Math.max(0,dx-22)*.026));
      const q=timetable(before,i);
      if(Math.abs(p.x-q.x)>6)continue;
      if(i<2&&Math.abs(eye.x+p.dir*stop)<62){
        if(q.t<-.89&&p.t>=-.89)audio.streetSound('airBrake',volume*.85);
        if(q.t<.64&&p.t>=.64||q.t<5.34&&p.t>=5.34)audio.streetSound('slideDoor',volume*.7);
      }
      if(dx>51||amp<.028)continue;
      for(let car=0;car<consists;car++)for(let end=-1;end<=1;end+=2){
        const centre=rail+(car-(consists-1)/2)*spacing+end*pivot;
        for(let wheel=-1;wheel<=1;wheel+=2){
          const x=centre+wheel*axle;
          if((p.x-x)*(q.x-x)<=0&&q.x!==x)hit=Math.max(hit,amp);
        }
      }
    }
    if(hit>0&&at-road>.038){audio.streetSound('joint',hit);road=at;}
    if(close>.012&&at>=next){audio.streetSound('rumble',close);next=at+.218;}
  };
}

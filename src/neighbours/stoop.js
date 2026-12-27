import {Group,MathUtils} from 'three';
import {gardener} from './garden.js';
import {performer} from './actor.js';
import {printingPress} from './daily.js';
import {properties,freeProps,shade,white,red,ink,smooth,pulse} from './props.js';

// The actual tread elevations are 171, 342, 513 mm. This person sits on
// the third, leaving enough space beside the paper for an adult to pass.
export function seatedMotion(t,age,gaze,news){
  const answer=pulse(age-.21,.39,1.47,.5);
  const look=Math.max(.41*pulse(t%9.8-4.53,.84,1.96,.78),pulse(age-.088,.34,1.84,.53));
  const wave=.102*answer*Math.sin(age*13.6);
  const breathe=.005*Math.cos(2.41*t);
  const bob=.009*Math.sin(1.8*t);
  const x=.058*answer,y=1.005+breathe-.119*answer,z=.424+bob;
  const lift=1.23*answer;
  const sip=news?0:pulse((t+1.7)%8.73-1.63,.95,1.72,.77)*(1-answer);
  return {answer,sip,x,y,z,
    tilt:.16-.131*look+(news?0:.016),
    nod:(news?.392:.147)-.34*look-.111*sip+.056*Math.sin(4.4*age)*answer,
    turn:.16*gaze*look+.019*Math.cos(t*1.2),gaze:gaze*(.23+.66*look),
    lean:-.039*answer,sit:true,
    right:[
      -.235-.172*answer+wave,
      (news?y-.043:.692)+answer*(news?.497:.62),
      (news?z-.061:.347)-.087*answer,
      .18+wave,lift+(news?.11:-.49),.84-.52*answer
    ],
    left:news?[x+.224,y-.047,z-.069,-.28,.08,.96]:
      [.186-.155*sip,.807+.369*sip+bob,.413-.157*sip,-.71,.029,.69]};
}
function breakTime(props,site){
  const make=properties(props,'Coffee break');
  const cup=make(b=>{
    b.tube(0,-.067,0,0,.068,0,.038,white,.18,.11,20,1.32);
    b.tube(0,-.041,0,0,.029,0,.043,0x195044,.092,.12,20,1.14);
    b.tube(0,.065,0,0,.079,0,.054,white,.16,.085,20,.94);
    b.tube(0,.08,0,0,.082,0,.042,0x5a3727,0,.093,20);
  });
  const parcel=make(b=>{
    for(let i=0;i<2;i++){
      const y=i*.053;
      b.box(0,y+.024,0,.363,.049,.348,0xd4ae77);
      b.box(0,y+.048,0,.37,.009,.357,white);
      b.box(0,y+.034,.177,.353,.026,.009,red,.078);
      for(let j=-4;j<=4;j++)b.box(.038*j,y+.034,.183,.016,.019,.006,white,.05);
    }
    b.tube(-.069,.113,.036,.092,.113,.036,.009,ink,.028,.21);
  });
  parcel.position.set((site.seed>>>7)&1?-.482:.482,.514,-.037);
  return cup;
}
function reader(ctx,press,site){
  const {people,scene,player}=ctx;
  const news=!!(site.seed&4);
  const kit=(news?['elder','suit','hoodie','worker']:['hoodie','jogger','worker','suit'])[(site.seed>>>8)%4];
  const height=kit==='elder'?1.691:1.747;
  const body=performer(people.locals.get(kit),height,kit,(site.seed>>>14)%5);
  if(!body)return;
  const root=new Group(),props=new Group();
  root.position.set(site.x,0,site.z);root.rotation.y=site.angle;
  root.name='Front steps • '+site.street;
  root.add(props,body.rig);
  const page=news?press.print(props):null,cup=page?null:breakTime(props,site);
  shade(props,0,0,.269,.147).position.set(0,.518,-.009);
  for(const side of [-1,1])shade(props,0,0,.098,.156).position.set(side*.171,.176,.507);
  // Along the same 88 cm depth as the legs, paper and raised hand.
  const field=player.colliders.contacts,sn=Math.sin(site.angle),cs=Math.cos(site.angle);
  const shape=field.box('stoop neighbour',site.x+sn*.159,.171,site.z+cs*.159,.876,1.382,.88,site.angle,root);
  scene.add(root);
  let t=site.seed%2741*.01,age=19,gaze=0;
  return {root,site,body,page,cup,shape,
    hear(p){
      const dx=p.x-site.x,dz=p.z-site.z;
      if(age>2.7&&dx*sn+dz*cs>.4&&dx*dx+dz*dz<14**2)age=0;
    },
    update(dt,p){
      const dx=p.x-site.x,dz=p.z-site.z;
      t+=dt;age+=dt;
      const look=Math.atan2(dx*cs-dz*sn,dx*sn+dz*cs);
      gaze=MathUtils.damp(gaze,MathUtils.clamp(look,-1.12,1.12),5,dt);
      const m=seatedMotion(t,age,gaze,news);
      body.pose(t,m);
      if(page){
        page.position.set(m.x,m.y,m.z);
        page.rotation.set(.238+.195*m.answer+.018*Math.sin(t),.083*m.gaze,-.051*m.answer);
      }else{
        cup.position.copy(body.hands[1]);
        cup.position.x-=.039;
        cup.rotation.x=-.39*m.sip;
      }
      this.pose=m;
    },
    drop(){
      field.remove(shape);
      scene.remove(root);
      freeProps(props);body.release();
    }
  };
}

export function frontSteps(ctx,album){
  const {player,blocks,env,people}=ctx;
  const press=printingPress(),live=new Map(),choices=[];
  let lastX=Infinity,lastZ=0,lastCount=-1,day=false;
  function clear(){
    for(const r of live.values())r.drop();
    live.clear();lastX=Infinity;
  }
  function update(dt){
    if(!blocks||!people?.locals?.size)return;
    const p=player.pos;
    const next=blocks.enabled&&p.y<10&&env.uNight.value<(day?.764:.511)&&env.uSnow.value<.33;
    if(day!==next){clear();day=next;}
    if(!day)return;
    const d2=s=>(p.x-s.x)**2+(p.z-s.z)**2;
    const facing=s=>(p.x-s.x)*Math.sin(s.angle)+(p.z-s.z)*Math.cos(s.angle);
    if(lastCount!==blocks.tiles.size||Math.abs(p.x-lastX)+Math.abs(p.z-lastZ)>2){
      lastCount=blocks.tiles.size;lastX=p.x;lastZ=p.z;
      for(const [site,r] of live)if(!site.owner.visible||d2(site)>38**2||facing(site)<-1.6){
        r.drop();live.delete(site);
      }
      if(live.size<3){
        choices.length=0;
        for(const slot of blocks.tiles.values())if(slot.mesh?.visible){
          for(const seat of slot.seats||[]){
            if(!live.has(seat)&&d2(seat)<31**2&&d2(seat)>1.56**2&&facing(seat)>.7)choices.push(seat);
          }
          for(const garden of slot.balconies||[]){
            // A side street can be closer than the house we face. Do not
            // spend the only gardener on a wall seen exactly edge-on.
            if(!live.has(garden)&&d2(garden)<31**2&&facing(garden)>1.7)choices.push(garden);
          }
        }
        choices.sort((a,b)=>d2(a)-d2(b));
        for(const seat of choices){
          if(live.size===3)break;
          let neighbours=false,count=0;
          for(const b of live.keys())if(!!b.y===!!seat.y){
            count++;
            if((seat.x-b.x)**2+(seat.z-b.z)**2<28**2)neighbours=true;
          }
          if(neighbours||count>=(seat.y?1:2))continue;
          const r=seat.y?gardener(ctx,seat):reader(ctx,press,seat);
          if(r)live.set(seat,r);
        }
      }
    }
    press.update(album.cover,env.uNight.value);
    for(const [site,r] of live){
      if(!site.owner.visible){r.drop();live.delete(site);continue;}
      r.update(dt,p);
    }
  }
  return {live,press,update,clear,hear(){for(const r of live.values())r.hear(player.pos);}};
}

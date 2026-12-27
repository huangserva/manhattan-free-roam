import * as T from 'three';
import {properties,shade,strip,pulse,white,glass,gold,ink,red,wood,hoop,smooth,v} from './props.js';

// The instant print feeds from the front before the photographer offers
// it to the cyclist. The archival picture is captured from the game itself.
export function instant(root,site,body){
  const prop=properties(root,'Rangefinder');
  const box=prop(b=>{
    b.box(0,0,0,.203,.13,.108,ink,.02,.38);
    b.box(0,.055,0,.204,.043,.112,site.paint,.07,.19);
    b.box(0,-.062,.012,.211,.036,.155,0x343133,0,.28);
    b.box(0,-.062,.093,.114,.013,.012,0x100e0c);
    b.box(.024,.072,.046,.073,.037,.043,glass,.069,.51);
    b.box(-.049,.062,.062,.066,.025,.015,white,.22,.24);
    b.tube(.013,.002,.031,.013,.002,.099,.049,0x17191a,.03,.25,16);
    hoop(b,.013,.002,.103,.044,.004,0xbfbeb3,18);
    b.orb(.013,.002,.104,.033,.033,.009,0x223e4e,.13,.68,16);
    b.orb(.022,.013,.115,.009,.006,.002,0x87b2b9,.15,.41,9);
    b.tube(-.069,.061,0,-.069,.087,0,.015,red,0,.35,10);
  });
  const flash=prop(b=>b.orb(0,0,0,.049,.032,.019,0xfff4db,2.8,.13,12));
  const paper=prop(b=>{
    b.box(0,0,0,.108,.097,.004,white,.22);
    b.box(0,.009,.003,.096,.066,.002,0x373934,.09);
  });
  // The image belongs to this prop, never to the shared street material.
  // The front of the print faces the player as it leaves the camera.
  let print;
  function receive(canvas){
    if(!print){
      const ink=new T.CanvasTexture(canvas);
      ink.colorSpace=T.SRGBColorSpace;
      ink.anisotropy=4;
      print=new T.Mesh(new T.PlaneGeometry(.096,.066),new T.MeshBasicMaterial({map:ink}));
      print.userData.owned=true;print.userData.art=ink;
      print.position.set(0,.009,.007);
      paper.add(print);
    }else{
      print.userData.art.image=canvas;print.userData.art.needsUpdate=true;
    }
    print.visible=true;
  }
  // Optical centre is just in front of the actual lens barrel. A new
  // view is taken only on a bell response, never during the idle loop.
  function shutter(){return box.localToWorld(v(.013,.002,.123));}
  const bag=prop(b=>{
    b.box(0,.123,0,.33,.227,.201,0x403534,0,.08);
    b.box(0,.205,.03,.351,.087,.199,wood);
    for(const x of [-.108,.11])b.box(x,.121,.13,.029,.057,.016,gold,0,.42);
  });
  bag.position.set(-.366,.008,-.193);
  shade(root,-.366,-.197,.302,.218);
  const cords=strip(root,4,.84,ink);
  let clicked=false;
  const A=v(),B=v();
  return function pose({t,dt,age,gaze,visitor,sound}){
    const ambient=Math.max(0,Math.sin(.93*t))**4;
    const raise=Math.max(ambient*.67,pulse(age,.46,1.27,.698));
    const gift=pulse(age-1.59,.56,2.33,.72);
    const feed=pulse(age-.816,.65,3.34,.55);
    const aim=age>=0?raise:0;
    const toward=T.MathUtils.clamp(Math.atan2(visitor.x,visitor.z),-1.32,1.32);
    const yaw=T.MathUtils.lerp(gaze*(.24+.754*raise),toward,aim);
    const dip=Math.atan2(body.height*.894-.91,Math.max(1.45,Math.hypot(visitor.x,visitor.z)-.25));
    box.rotation.set(.22*(1-raise)+dip*aim,yaw,-.054*Math.sin(t),'YXZ');
    box.position.set(Math.sin(yaw)*.268,body.height*(.649+.245*raise),.254+.051*(1-raise));
    const reach=(p,sign)=>p.set(sign*.115,-.005,.002).applyQuaternion(box.quaternion).add(box.position);
    reach(A,-1);reach(B,1);
    B.lerp(v(.297,body.height*.735,.346),gift);
    body.pose(t,{gaze:gaze*.42,turn:yaw*.49,nod:.18*(1-raise)-gift*.27,bend:.037*raise,
      right:[A.x,A.y,A.z,.32,.53,1],left:[B.x,B.y,B.z,-.35,.32,1]});
    const k=age-.505;
    if(age<.42){clicked=false;if(print)print.visible=false;}
    if(k>=0&&k<.14&&!clicked){clicked=true;sound('click',.89);}
    flash.visible=k>=0&&k<.118;
    flash.position.set(-.052,.061,.092).applyQuaternion(box.quaternion).add(box.position);
    flash.scale.setScalar(1.57-.41*smooth(k/.118));
    paper.visible=feed>0;
    if(paper.visible){
      paper.position.set(0,-.062,.052+feed*.11).applyQuaternion(box.quaternion).add(box.position);
      paper.position.lerp(B,gift);paper.position.y+=gift*.05;
      paper.rotation.set(1.565*(1-gift),yaw-.47*gift,-.17*gift);
      paper.scale.y=Math.max(.015,feed);
    }
    cords((set,i)=>{
      const s=i<2?-1:1;
      const x=s*.12+.027*raise,y=body.height*.753,z=.143;
      if(i%2)set(x,y,z,box.position.x+s*.084,box.position.y-.029,box.position.z-.034);
      else set(s*.082,body.height*.81,.032,x,y,z);
    });
    return {raise,feed,gift,shutter,receive};
  };
}

export function balloons(root,site,body){
  const prop=properties(root,'Party balloons');
  const colour=[site.paint,0xa23035,0xf19c47,0xe8c87a,0x6d9f9d];
  const wires=strip(root,colour.length,.64,0xd1cbb5);
  const bunch=colour.map(c=>prop(b=>{
    b.orb(0,0,0,.177,.232,.174,c,.066,.48,16);
    b.tube(0,-.209,0,0,-.256,0,.007,c,0,.18,7,3);
    b.orb(-.081,.097,.123,.016,.038,.011,white,.082,.24,8);
    b.orb(-.062,.146,.104,.012,.013,.008,white,.071,.33,8);
  }));
  const spool=prop(b=>{
    b.tube(0,-.055,0,0,.082,0,.044,white,0,.17,10);
    for(const y of [-.061,.08])b.tube(0,y,0,0,y+.011,0,.058,red,0,.19,10);
  });
  const offsets=[[-.227,.789,.186],[.084,1.095,.027],[.267,.561,.099],[-.288,1.224,-.12],[.097,.937,-.274]];
  return function animate({t,age,gaze,pace}){
    const wave=pulse(age,.37,1.85,.91),bob=Math.sin(6*t)*wave;
    body.pose(t,{turn:-.117,lean:.028+.065*wave,nod:-.087+.045*bob,gaze,
      right:[-.194,1.231+.278*wave,.294,0,.5,1],
      left:[.313+.119*bob,.901+.629*wave,.157,0,-.9+1.9*wave,.14]});
    const p=body.hands[0];
    spool.position.copy(p);
    wires((set,i)=>{
      const [x,y,z]=offsets[i],o=bunch[i],r=y*(.126*Math.sin(1.41*t)-.41*wave+.093*pace);
      o.position.set(p.x+x+r,p.y+y+.067*Math.sin(t*2.7+i)+.493,p.z+z+.147+.12*Math.cos(t+i*.12));
      o.rotation.z=-r*.48;
      set(p.x,p.y,p.z,o.position.x+Math.sin(o.rotation.z)*.235,o.position.y-.235,o.position.z);
    });
    return {wave};
  };
}

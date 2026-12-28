// The watch-like exhibit at the back of Fountain Hall echoes the small
// paper boat on the plaza. City, bridge, tide marks and hull are geometry.
import {Kit} from './icons-kit.js';

const brass=0xd5a552,ink=0x18333b,wood=0x502d1f,red=0xb34c25,light=0xffdf97;
const brown=0x734333,nickel=0xa2bcc1,face=0xddad72,white=0xf6edce;

function display(k){
  k.box(0,1.522,-16.55,12.31,2.97,.476,wood,.177,.23);
  k.box(0,1.722,-16.239,11.919,2.176,.146,ink,.251,.158);
  k.box(0,1.693,-16.157,11.311,2.015,.074,0x1e4963,.538,.097);
  k.box(0,2.763,-16.121,11.822,.05,.119,light,1.487,.255);
  k.box(0,.801,-16.12,11.952,.193,.3,brass,.276,.411);
  k.box(0,.56,-16.19,12,.451,.335,brown,.23,.129);
  k.box(0,.14,-16.151,12.34,.218,.44,wood,.176,.414);
  k.box(0,.91,-16,12,.034,.16,white,.501,.315);
  for(const s of [-1,1]){
    k.box(s*5.866,1.855,-16.006,.148,2.06,.157,brass,.36,.44);
    k.box(s*6.187,1.521,-16.194,.262,2.85,.381,wood,.26,.181);
    k.box(s*6.185,1.5,-15.97,.13,2.844,.132,face,.31,.27);
    k.box(s*5.626,.574,-15.975,.08,.423,.082,nickel,.34,.389);
    k.round(s*6.16,.018,-15.97,.263,.325,brown,.265,.123);
    k.pipe([s*6.154,2.856,-16],[s*6.154,3.409,-16],.172,brass,.32,.41,12,.631);
    k.sphere(s*6.154,3.621,-16,.19,.258,.19,light,1.819,.12,10);
  }
  for(let i=-2;i<=2;i++){
    k.box(i*2.096,.534,-15.985,1.856,.29,.059,brass,.295,.23);
    k.box(i*2.096,.534,-15.946,1.783,.231,.049,wood,.36,.25);
    k.sphere(i*2.096,.534,-15.877,.061,.061,.061,face,.45,.38,6);
  }
  k.sphere(-2.834,2.219,-16.07,.376,.376,.038,light,1.731,.172,16);
  for(let i=0;i<52;i++){
    const value=i=>Math.sin(i*36.74913)*.5+.5;
    const x=(i-25.5)*.206;
    const y=i===35?1.03:i===22?.96:.392+value(i+31)*.543;
    const w=.134+value(i)*.08;
    k.box(x,1.35+y/2,-16.072,w,y,.071,i%2?0x35556b:0x24485b,.176,.136);
    if(y>.8)k.round(x,1.36+y,-16.07,.013,.258,brass,.66,.29,5,.233);
    for(let j=1;j<y/.104;j++){
      if(value(i*11+j)>.54)k.box(x-.032,1.358+j*.097,-16.026,.044,.054,.017,light,.846,.12);
      if(value(i+j*51)>.69)k.box(x+.035,1.358+j*.097,-16.026,.047,.053,.017,white,.731,.124);
    }
  }
  // Span, masonry arches and parabolic suspenders.
  for(const x of [-1.85,1.85]){
    for(const offset of [-.09,.09])k.box(x+offset,1.843,-15.929,.097,1.11,.067,face,.462,.25);
    k.box(x,2.239,-15.913,.312,.19,.069,brass,.569,.24);
    k.box(x,1.395,-15.91,.316,.234,.122,face,.341,.23);
  }
  k.box(0,1.694,-15.91,10.898,.047,.083,white,.661,.29);
  const top=x=>1.771+.585*Math.sin(x*.841)**2;
  for(let i=-29;i<29;i++){
    const x=i*.185,y=top(x),X=x+.185,Y=top(X);
    k.pipe([x,y,-15.9],[X,Y,-15.9],.016,brass,.922,.37,4);
    k.round(x,1.69,-15.9,.008,y-1.69,white,.647,.16,4);
  }
  for(let i=0;i<4;i++){
    const y=1.37-.082*i;
    k.box(0,y,-15.881,11.38,.071,.082,i%2?0x2e7180:0x1b566f,.59,.23);
    for(let j=-13;j<13;j++)k.box((j+.38*(i%2))*.429,y,-15.827,
      .135+.106*Math.sin(j*5.36+i),.013,.014,j%4?nickel:light,.885,.085);
  }
}
function liner(k){
  const whiteSide=0xf4ddad;
  k.panel([[-.732,0,0],[.628,0,0],[.843,.225,0],[-.91,.245,0]],red,.557,.15);
  k.box(0,.223,0,1.526,.053,.047,brass,.48,.56);
  k.box(-.049,.32,-.02,1.297,.151,.067,whiteSide,.418,.14);
  k.box(-.062,.454,0,.87,.106,.069,white,.58,.18);
  for(let i=-4;i<=4;i++)k.box(i*.13-.05,.318,.039,.071,.068,.061,ink,.082,.27);
  for(const i of [-.31,-.053,.2]){
    k.box(i,.568,0,.113,.186,.078,red,.49);
    k.box(i,.673,0,.117,.066,.087,ink,.14,.298);
  }
  k.round(.471,.379,0,.014,.441,brass,.62,.24,5);
  k.panel([[.485,.792,0],[.485,.686,0],[.754,.76,0]],0xe85635,.814);
}
// A double-sided vane flips about its long axle. Print the back face
// upside down in local coordinates so it reads upright after half a turn.
function nameBoard(k,span){
  const [x,z]=span.at(span.w/2,-16.327);
  const sign=new Kit({x:0,z:0,angle:0,id:'vane',n:'The keeper’s last shift'},null,k.material,k.atlas);
  sign.box(0,0,0,9.52,1.12,.29,ink,.07,.18);
  sign.label(0,0,.158,8.81,.787,'F O U N T A I N    H A L L','#ffdd8e','#19282c');
  sign.label(0,0,-.158,8.81,-.787,'F A I R   W I N D S ,   T H E O','#fff6cf','#8b2c1b');
  for(const end of [-1,1]){
    sign.box(0,end*.514,0,9.24,.055,.323,brass,.41,.37);
    for(let i=-15;i<=15;i++)
      sign.sphere(i*.302,end*.519,-.166,.033,.034,.039,light,1.414,.118,6);
    sign.pipe([4.756*end,0,0],[5.166*end,0,0],.086,brass,.35,.54,8);
    k.box(5.12*end,3.589,-16.552,.318,.431,.855,brass,.31,.41);
  }
  const vane=sign.build().root;
  vane.position.set(x,3.589,z);
  vane.rotation.set(0,span.angle,0,'YXZ');
  return vane;
}

export function exhibition(k,span){
  const [x,z]=span.at(span.w/2);
  let vane;
  k.close(()=>k.at(x,z,span.angle,()=>{
    display(k);
    vane=nameBoard(k,span);
  }));
  const clock=new Kit({x:0,z:0,angle:0,id:'ferry',n:'A ferry in miniature'},null,k.material,null);
  liner(clock);
  const ferry=clock.build().root;
  ferry.rotation.set(0,span.angle,0,'YXZ');
  const puff=new Kit({x:0,z:0,angle:0,id:'puff',n:'Steam whistle'},null,k.material,null);
  for(let i=0;i<6;i++)
    puff.sphere(-i*.088,.042*i+.035*Math.sin(i*2),0,.08+i*.014,.071+i*.009,.044,white,.721,.127,7);
  const steam=puff.build().root;
  ferry.add(steam);
  let sec=0,turn=-28;
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  function set(t,lit){
    sec=t;
    const u=t-turn;
    const a=t*.43+lit*.073;
    const [X,Z]=span.at(span.w/2+4.351*Math.sin(a),-15.446);
    ferry.position.set(X,1.127+Math.sin(t*2.81)*.024,Z);
    ferry.rotation.z=Math.sin(t*2.33)*.044;
    vane.rotation.x=-Math.PI*(ease(u/.84)-ease((u-14)/1.14));
    steam.visible=u>.276&&u<2.48;
    if(steam.visible){
      const b=u-.276;
      steam.position.set(.04-b*.278,.73+b*.31,.037);
      steam.scale.setScalar(ease(b/.342)*(1-ease((b-1.313)/.884)));
    }
  }
  set(0,0);
  return {ferry,vane,set,salute(){turn=sec;}};
}

import {print} from './printshop.js';
import {title} from './signage.js';
import {seeded} from './batch.js';
const gold=0xe1a956,brass=0x946534,cream=0xffe5b1,wood=0x4a241d,iron=0x25262a,paper=0xdcd2af,red=0x822325;
const greens=[0x124131,0x224831,0x487043,0x113b2a,0x365734];
const half=Math.PI/2;

export function marquee({root,kit,id,b,f,l,block,w,colour,theatre,hotel,sections}){
  const x=0,y=3.011,d=hotel?2.31:1.97,width=w*.724,front=theatre||id===3;
  // Each side of the illuminated blade faces the approaching pedestrian.
  if(front){
    const tx=w*.42*(hotel?1:-1),m=hotel?7.14:7.088,h=hotel?5.01:5.99;
    for(const k of [-1,1]){
      const low=m+k*(h*.5-.62);
      b.box(tx,low,.654,.17,.181,1.35,iron,.04,.15);
      b.tube(tx,low-.223,.061,tx,low,1.31,.039,brass,.01,.3,7);
    }
    b.box(tx,m,1.114,.286,h,1.08,colour,.08,.23);
    for(const s of [-1,1]){
      b.box(tx+s*.146,m,1.662,.066,h,.066,gold,.184,.33);
      b.box(tx+s*.146,m,.573,.055,h,.049,brass,.21,.27);
      b.box(tx,m+s*h*.486,1.114,.372,.128,1.214,brass,.131,.33);
      print(kit,root,theatre?(id===30?'roxy':'cinema'):'hotel',tx+s*.145,m,1.114,1.061,h-.342,s*half,theatre?.81:.472,[256,1280]);
      for(let v=-h*.46;v<h*.46;v+=.188){
        f.orb(tx+s*.117,m+v,1.705,.035,.035,.042,cream,.88,0,5);
        l.dot(tx+s*.116,m+v,1.75,.146,.934,hotel?0xfde5b6:0xf57d46);
      }
    }
    for(let i=-2;i<=2;i++){
      const lip=.422-Math.abs(i)*.132;
      b.box(tx,m+h*.5+lip*.5,1.11+.152*i,.272,lip,.141,brass,.21,.31);
    }
    block('vertical theatre and hotel sign',tx,m-h*.5,1.106,.356,h+.34,1.19);
    const signHeight=theatre?.687:.566;
    const frontY=y+.255;
    b.box(x,frontY,d+.111,width+.163,signHeight+.132,.15,colour,.076,.235);
    print(kit,root,theatre?'board':'lobby',0,frontY,d+.191,width-.215,signHeight,0,theatre?.34:.39,[1536,152]);
    for(const side of [-1,1]){
      b.box(x,frontY+side*(signHeight/2+.043),d+.19,width+.19,.056,.076,gold,.204,.313);
      for(let u=-width*.5;u<width*.5;u+=.139)l.dot(u,frontY+side*(signHeight/2+.052),d+.242,.117,.84);
      b.box(side*width*.496,frontY,d*.5,.176,signHeight+.106,d+.267,colour,.038,.131);
      for(const k of [-.214,0,.214]){
        b.box(side*(width*.496+.09),frontY+k,d*.5,.043,.037,d+.273,k===0?cream:gold,k===0?.463:.075,.244);
      }
    }
    block('illuminated sign',0,frontY-signHeight/2-.061,d+.099,width+.183,signHeight+.119,.269);
  }
  if(theatre){
    let i=0;
    for(const {x:u,w:span} of sections){
      const sign=u+Math.sign(u)*.37;
      b.box(sign,1.686,-.26,1.253,1.912,.216,iron);
      b.box(sign,1.686,-.126,1.216,1.861,.088,gold,.11,.215);
      print(kit,root,(i++?'poster':'holiday'),sign,1.689,-.078,1.134,1.787,0,.284,[512,832]);
      for(const side of [-1,1]){
        b.box(sign+side*.651,1.698,-.175,.041,1.97,.076,gold,.42,.24);
        for(let h=.825;h<2.644;h+=.166)l.dot(sign+side*.651,h,-.116,.123,.67);
      }
      const booth=u-Math.sign(u)*span*.34;
      if(i===1){
        b.box(booth,2.285,-.147,.996,.276,.078,iron);
        print(kit,root,'ticket',booth,2.285,-.103,.966,.251,0,.36,[512,141]);
        b.box(booth,1.037,-.188,1.096,.103,.452,brass,.053,.48);
        b.tube(booth,1.614,-.239,booth,1.614,-.127,.139,brass,.027,.43,20);
        for(let k=-3;k<4;k++){
          const h=.099*Math.sqrt(1-k*k/12);
          f.box(booth,1.614+k*.029,-.124,h*2,.013,.015,0x433226);
        }
      }
      for(let j=0;j<14;j++){
        const u0=u-span*.5+.25+(span-.5)*j/13;
        b.box(u0,1.65,-1.09,.236,2.41,.11,j%2?0x4a1422:0x711623,.015,0,.207);
      }
    }
  }else{
    for(const {x:u,w:span} of sections){
      const side=Math.sign(u);
      // Porter's trolley, built around the Meshy presents.
      const tx=u+side*.122;
      f.box(tx,.747,-.571,1.36,.113,.717,0x642026,.080,.23);
      for(const s of [-1,1]){
        f.tube(tx+s*.576,.693,-.631,tx+s*.576,1.952,-.631,.041,gold,.08,.47);
        f.tube(tx+s*.576,1.948,-.631,tx+s*.327,2.242,-.631,.041,gold,.11,.45);
        f.tube(tx+s*.529,.649,-.392,tx+s*.529,.649,-.29,.062,iron);
        f.orb(tx+s*.576,1.952,-.631,.066,.06,.067,brass,.18,.41);
      }
      f.tube(tx-.334,2.24,-.631,tx+.334,2.24,-.631,.041,gold,.091,.452);
      f.orb(tx,2.299,-.631,.094,.103,.092,gold,.118,.491);
      for(let k=0;k<3;k++){
        const ty=.944+.262*k,u0=tx+Math.sin(k*4)*.061,a=.837-k*.081;
        f.box(u0,ty,-.527,a,.254,.463,[0x722e19,0x2b453c,0x9f5a29][k],.021,.137);
        f.box(u0,ty+.049,-.527,a+.023,.021,.474,wood,.018,.085);
        for(const s of [-1,1]){
          f.box(u0+a*.31*s,ty,-.527,.048,.266,.479,0xd39949,.049,.242);
          f.box(u0+a*.31*s,ty,-.278,.085,.068,.026,brass,.11,.47);
        }
        f.box(u0,ty,-.261,.184,.038,.063,wood);
      }
      for(const s of [-1,1])if(span>2.84){
        const a=u+s*span*.388;
        b.tube(a,.614,-.723,a,2.036,-.723,.026,brass,.093,.536);
        b.tube(a,1.969,-.723,a,2.328,-.723,.218,paper,.461,0,16,.667);
        b.tube(a,.603,-.723,a,.653,-.723,.176,brass,.016,.42,12);
      }
    }
  }
}

export function brownstone({root,kit,id,b,f,l,w,panel,colour,doorW,block,displays}){
  const redDoor=id===5?0x87201e:0x244432,bricks=id===5?0x924739:0x755142;
  const rng=seeded(id*978);
  b.box(0,3.689,.015,w-.683,1.111,.18,bricks,-2);
  b.box(0,4.077,.145,w-.716,.218,.224,panel,-3);
  // Raised door surround and the fanlight under a keyed arch.
  b.box(0,3.584,.153,2.1,.933,.122,panel,-3);
  b.tube(0,3.196,.207,0,3.196,.243,.795,0x653621,.151,.06,44);
  b.box(0,2.648,.258,1.78,1.106,.045,redDoor,-4,.07);
  for(let i=0;i<=14;i++){
    const a=i*Math.PI/14,s=Math.sin(a),c=Math.cos(a),r=.9;
    b.box(r*c,3.199+s*r,.274,.231,.195,.33,i===7?0xe8d4b7:panel,-3,0,[0,0,a]);
    if(i%2===1)b.tube(0,3.192,.283,c*.791,3.193+s*.79,.283,.022,brass,.19,.244);
  }
  for(let k=0;k<3;k++){
    b.box(0,3.15+k*.046,.244,2.19-k*.065,.054,.316,redDoor,-4,.09);
  }
  b.box(0,3.444,.303,.771,.345,.075,ink);
  title(root,kit,id,0,3.444,.343,.763,.334,0,true);
  const outer=doorW*.5;
  for(const d of [-1,1]){
    const tx=d*(outer+.12);
    b.box(tx,1.853,.212,.197,2.552,.232,panel,-3);
    b.box(tx,3.076,.246,.325,.139,.336,panel,-3);
    b.box(tx,.78,.224,.301,.39,.336,panel,-3);
    for(const j of [-.053,.0,.053])f.box(tx+j,1.874,.332,.018,2.075,.027,0x976747,-3);
    // Glazed sides and fine, pointed rail finials.
    const u=d*((w*.5-.345+outer)*.5);
    b.box(u,1.901,.237,1.176,2.11,.01,0x2b221a,.41);
    f.box(u,2.163,.239,1.138,1.576,.012,d<0?0xb7854e:0x41444a,d<0?.35:.04);
    for(let k=0;k<9;k++){
      const v=u-.594+k*.15;
      f.tube(v,1.444,.45,v,1.59,.45,.045,iron,.04,.14,5,.04);
    }
    const pot=u+.05;
    b.box(pot,.577,.452,1.061,.346,.369,0x61351f,-4,.01);
    for(let k=0;k<4;k++) f.box(pot,.452+.093*k,.648,1.103,.027,.03,0xaa6135,-4,.04);
    for(let k=0;k<48;k++){
      const x=pot+(rng()-.5)*1.025,y=.728+rng()*.312,z=.325+rng()*.313;
      f.tube(x,y-.213,z,x+.103*(rng()-.5),y+.091,z+.012,.059,greens[k%5],.079,.01,5,.04);
      if(k%4===1)f.orb(x,y,z+.04,.054,.061,.053,0xb13529,.135,.13,6);
      if(k%5===0)l.dot(x,y,z+.049,.126,.78);
    }
    block('stone window box',pot,.238,.45,1.105,.787,.39);
    for(const ty of [.957,2.216]){
      const ht=ty<1?.471:1.404;
      for(const k of [-1,1]){
        f.box(d*.338+k*.26,ty,.311,.033,ht,.034,0x591815,-4,.139);
        f.box(d*.338,ty+ht*.5*k,.307,.556,.044,.043,0x4c2116,-4,.09);
      }
      f.box(d*.338,ty,.305,.466,ht-.048,.086,redDoor,-4,.103);
    }
  }
  b.box(0,1.263,.336,.416,.146,.049,0xd49442,.087,.552);
  f.box(0,1.266,.363,.346,.037,.021,0x301e1a);
  f.box(.487,1.544,.305,.094,.349,.073,brass,.067,.411);
  f.orb(.487,1.626,.405,.067,.067,.082,gold,.151,.433,12);
  displays.push({file:'wreath',x:0,y:1.864,z:.389,height:.805,maxW:.914,maxD:.402,angle:0});
  block('residential door',0,.607,.167,1.638,2.56,.389);
}
const ink=0x141a21;

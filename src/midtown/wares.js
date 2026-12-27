// Bench-scale detail. Every measurement is in metres in the same local
// space as the door, so a near fitting sits exactly on its distant plinth.
const brass=0xc18b43,gold=0xeab762,paper=0xbfa986,oak=0x6a3622,walnut=0x3e221c,
  black=0x181717,ruby=0x972b25,green=0x20543d,blue=0x2e4152,copper=0xab5f36;

function dial(f,x,y,z,r,t,red=false){
  f.tube(x,y,z-.061,x,y,z,r*1.18,walnut,-4,.13,24);
  f.tube(x,y,z,x,y,z+.018,r*1.09,brass,.074,.42,24);
  f.tube(x,y,z+.018,x,y,z+.03,r,paper,.283,.088,24);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    f.box(x+Math.sin(a)*r*.825,y+Math.cos(a)*r*.825,z+.035,r*.052,r*(i%3?.12:.205),.009,black,0,0,[0,0,-a]);
  }
  for(const [a,k] of [[t,.59],[.953,.794]]){
    f.tube(x,y,z+.045,x+Math.sin(a)*r*k,y+Math.cos(a)*r*k,z+.045,r*(red?.045:.031),red&&k>.7?0xb00000:black,.04,.12,6);
  }
  f.orb(x,y,z+.056,r*.051,r*.051,.013,brass,.097,.26);
}
function clocks(f,{id,x,y,z,rear,tone,w}){
  for(let j=-1;j<=1;j++){
    const r=j?.132:.216,u=x+j*.613;
    f.box(u,y+.038,z,.46,.076,.272,walnut,-4);
    f.box(u,y+.082,z,.399,.022,.226,brass,.112,.335);
    f.box(u,y+.185,z,.316,.187,.16,tone,-4);
    dial(f,u,y+r+.146,z+.088,r,j*.641-1.57,true);
    if(j){
      f.orb(u,y+r*2+.192,z+.051,.035,.035,.036,gold,.066,.354);
      for(const d of [-1,1])f.tube(u+d*.158,y+.09,z+.076,u+d*.158,y+.277,z+.076,.017,brass,.15,.29);
    }
  }
  for(const d of [-1,1]){
    for(const r of [1,2]){
      const v=d*r*(w-.825)*.18;
      if(id!==22||r===2)dial(f,v,1.862,rear+.298,r===2?.282:.318,id*.073+d*r*.857,true);
      else{
        f.box(v,1.677,rear+.218,.626,1.546,.121,tone,-4);
        for(const k of [-1,1])f.box(v+k*.262,1.677,rear+.303,.033,1.396,.053,gold,.128,.38);
        for(let i=0;i<3;i++)f.orb(v,1.258+i*.391,rear+.313,.069,.098,.057,i===1?gold:ruby,.11,.333);
      }
    }
  }
  const v=id===31?.176:0;
  f.box(v,1.57,rear+.224,1.136,1.821,.21,walnut,-4);
  f.box(v,1.374,rear+.339,.681,1.181,.033,tone,.084,.161);
  for(const d of [-1,1]){
    f.box(v,1.548+d*.857,rear+.28,1.257,.097,.266,oak,-4);
    f.box(v+d*.459,1.545,rear+.348,.039,1.66,.062,brass,.084,.313);
  }
  f.tube(v,1.784,rear+.381,v-.067,1.025,rear+.381,.018,gold,.091,.347);
  f.tube(v-.067,1.027,rear+.352,v-.067,1.027,rear+.415,.143,brass,.128,.333,18);
  dial(f,v,1.876,rear+.413,.436,-1.08,true);
}
function cup(f,x,y,z,tone){
  f.tube(x,y,z,x,y+.019,z,.133,paper,.142,.08,16);
  f.tube(x,y+.019,z,x,y+.152,z,.061,tone,.187,.131,14,1.18);
  f.tube(x,y+.151,z,x,y+.157,z,.071,brass,.113,.289,14);
  f.tube(x,y+.156,z,x,y+.159,z,.065,0x431d0a,0,.086,14);
  for(const v of [.061,.13])f.tube(x+.058,y+v,z,x+.117,y+v,z,.012,tone,.147,.128);
  f.tube(x+.117,y+.061,z,x+.117,y+.13,z,.012,tone,.136,.122);
  for(let j=-1;j<=1;j++)f.orb(x+j*.016,y+.16,z-.01+j*.017,.019,.003,.012,0xcd9657,.071,0,8);
}
function latte(f,x,y,z){
  // The white rim, left handle, foam line and five graduations match play.
  f.tube(x,y,z,x,y+.034,z,.227,paper,.103,.083,24);
  f.tube(x,y+.034,z,x,y+.061,z,.162,0xcfddd6,.098,.184,24);
  f.tube(x,y+.061,z,x,y+.248,z,.149,0x512715,.101,.114,24);
  f.tube(x,y+.248,z,x,y+.332,z,.149,0xbc8354,.112,.09,24);
  f.tube(x,y+.332,z,x,y+.383,z,.149,paper,.083,.16,24);
  for(let i=0;i<22;i++){
    const a=i*Math.PI/11,b=(i+1)*Math.PI/11;
    f.tube(x+Math.sin(a)*.157,y+.436,z+Math.cos(a)*.157,x+Math.sin(b)*.157,y+.436,z+Math.cos(b)*.157,.009,0xd6caba,.174,.22,5);
  }
  for(const d of [-1,1])f.tube(x+d*.142,y+.051,z+.072,x+d*.142,y+.432,z+.072,.008,paper,.23,.24,6);
  for(let i=0;i<5;i++)f.box(x+.065,y+.111+i*.067,z+.144,i%2?.041:.063,.009,.011,paper,.134,.083,.442);
  for(let i=0;i<9;i++){
    const a=i*Math.PI/9,b=(i+1)*Math.PI/9;
    f.tube(x-.141-.123*Math.sin(a),y+.241+.119*Math.cos(a),z,x-.141-.123*Math.sin(b),y+.241+.119*Math.cos(b),z,.019,0xd3dbd9,.153,.31,7);
  }
}
function espresso(f,{id,x,y,z,tone}){
  const enamel=id===0?green:id===11?copper:id===14?blue:ruby;
  const u=x-.445,v=z-.034;
  f.box(u,y+.077,v,.947,.153,.534,black,.057,.162);
  f.box(u,y+.147,v,.936,.043,.566,brass,.091,.394);
  f.box(u,y+.376,v-.141,.923,.474,.225,enamel,-4,.243);
  f.box(u,y+.563,v,.948,.254,.493,enamel,.086,.283);
  f.box(u,y+.683,v,.968,.038,.521,brass,.094,.362);
  f.box(u,y+.479,v+.256,.887,.056,.039,walnut,.038,.261);
  dial(f,u,y+.587,v+.252,.079,-1.3);
  for(let i=-7;i<8;i++)f.box(u+i*.058,y+.171,v+.114,.019,.012,.224,walnut,.062,.189);
  for(const s of [-1,1]){
    f.tube(u+s*.246,y+.372,v+.127,u+s*.246,y+.453,v+.127,.081,brass,.089,.535,12);
    f.tube(u+s*.238,y+.412,v+.161,u+s*.356,y+.412,v+.311,.022,black,.077,.098);
    f.tube(u+s*.362,y+.562,v+.223,u+s*.362,y+.562,v+.282,.052,black,.066,.29,12);
    f.tube(u+s*.441,y+.387,v+.059,u+s*.441,y+.456,v+.059,.025,brass,.078,.261);
    cup(f,u+s*.218,y+.178,v+.099,paper);
    cup(f,u+s*.206,y+.704,v,paper);
  }
  latte(f,x+.476,y,z+.079);
  if(id===14||id===23)cup(f,x+.873,y,z+.117,tone);
  for(let k=0;k<3;k++){
    const r=x+.163+k*.347;
    f.tube(r,y,z-.204,r,y+.259+.062*k,z-.204,.092,k===1?walnut:paper,.169,.076,10);
    f.tube(r,y+.258+.062*k,z-.204,r,y+.31+.062*k,z-.204,.096,brass,.078,.314,10);
    f.orb(r,y+.323+.062*k,z-.204,.029,.025,.029,gold,.183,.27);
  }
}
function cake(f,x,y,z,id){
  const berry=id===6?0x642f24:id===18?0xa24e2b:id===24?0xcb8043:0x8e382a;
  f.tube(x,y,z,x,y+.036,z,.311,brass,.133,.311,20);
  for(let j=0;j<3;j++){
    const h=y+.036+j*.156,r=.271-.059*j;
    f.tube(x,h,z,x,h+.117,z,r,berry,.064,.029,24);
    f.tube(x,h+.046,z,x,h+.072,z,r+.002,paper,.149,.017,24);
    f.tube(x,h+.106,z,x,h+.156,z,r+.003,paper,.098,.017,24);
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6;
      f.orb(x+Math.sin(a)*r,h+.123,z+Math.cos(a)*r,.024,k%2?.042:.061,.025,paper,.098,0,5);
      if(k%3===0){
        const px=x+Math.sin(a)*(r-.036),pz=z+Math.cos(a)*(r-.036);
        f.orb(px,h+.182,pz,.034,.035,.034,0xba041a,.078,.175,8);
        f.tube(px,h+.205,pz,px+.016,h+.243,pz,.005,green,.076,0,5);
      }
    }
  }
  f.tube(x,y+.501,z,x,y+.666,z,.022,ruby,.061,.092,9);
  f.orb(x,y+.709,z,.024,.052,.024,0xffbd62,.704,.044,8);
}
function sweets(f,{id,x,y,z,tone},rng){
  cake(f,x+(id===12?.205:0),y,z,id);
  if(id===12){
    f.tube(x-.344,y,z,x-.344,y+.544,z,.189,copper,.062,.415,20,1.18);
    f.tube(x-.344,y+.545,z,x-.344,y+.656,z,.222,brass,.041,.357,20,.241);
    f.orb(x-.344,y+.681,z,.039,.052,.039,black);
    f.tube(x-.344,y+.287,z+.179,x-.344,y+.287,z+.299,.026,brass,.054,.373);
    f.tube(x-.344,y+.296,z+.299,x-.344,y+.24,z+.299,.026,brass,.054,.373);
    cup(f,x+.621,y,z+.085,tone);
    return;
  }
  if(id===18){
    // The gingerbread house and cake share one counter.
    x-=.665;
    f.tube(x,y,z,x,y+.036,z,.341,paper,.078,.094,18);
    f.box(x,y+.238,z,.453,.402,.406,0xac5925,.094);
    for(const d of [-1,1]){
      f.box(x+d*.141,y+.557,z,.422,.088,.491,paper,.168,.026,[0,0,-d*.819]);
      f.box(x+d*.141,y+.517,z,.434,.055,.501,oak,-4,0,[0,0,-d*.819]);
      f.box(x+d*.138,y+.257,z+.214,.091,.098,.029,gold,.568);
      f.tube(x+d*.222,y+.041,z+.202,x+d*.222,y+.431,z+.202,.017,paper,.086);
    }
    for(let j=0;j<8;j++)f.box(x,y+.438+j*.035,z,.454-j*.056,.04,.389,0xac5925,.085);
    f.box(x,y+.137,z+.213,.113,.208,.026,ruby,.17);
  }
  if(id===18)x+=.665;
  for(const d of [-1,1]){
    if(d<0&&id===18)continue;
    const u=x+d*.659;
    const levels=id===24?1:d?2:3;
    for(let j=0;j<levels;j++){
      const v=y+.095+j*.241,r=.297-j*.046;
      f.tube(u,v-.095,z,u,v,z,.034,brass,.084,.344);
      f.tube(u,v,z,u,v+.029,z,r,paper,.143,.084,18);
      if(j<levels-1)f.tube(u,v,z,u,v+.241,z,.017,brass,.105,.377);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,px=u+Math.sin(a)*r*.656,pz=z+Math.cos(a)*r*.656;
        if(id===24){
          f.orb(px,v+.085,pz,.086,.062,.09,rng()>.5?0xc16d31:0xdc9f58,.11,.028,8);
          f.box(px,v+.139,pz,.086,.01,.017,paper,.06,.054,[0,.62,0]);
        }else{
          const c=[0xac5240,0x64341d,0xb88346,0xd8ab8f][(i+j*3)%4];
          f.tube(px,v+.029,pz,px,v+.064,pz,.059,c,.083,.048,9);
          f.tube(px,v+.061,pz,px,v+.077,pz,.053,paper,.157,.087,9);
          f.tube(px,v+.077,pz,px,v+.108,pz,.059,c,.096,.04,9,.79);
        }
      }
    }
  }
}
function stems(f,x,y,z,tone,k,rng){
  const dye=[0xb21721,0xefba25,0xd8d4c8],choice=k%3;
  f.tube(x,y,z,x,y+.281,z,.086,tone,.098,.189,12,1.34);
  f.tube(x,y+.266,z,x,y+.293,z,.119,brass,.081,.261,12);
  const count=y<1?7:10;
  for(let i=0;i<count;i++){
    const a=i*2.399,u=.189*Math.sqrt((i+.3)/count);
    const px=x+Math.sin(a)*u,pz=z+Math.cos(a)*u,py=y+.84-u*1.377+rng()*.082;
    f.tube(x,y+.226,z,px,py,pz,.009,green,.089,.007,5);
    f.tube(px,py-.188,pz,px+Math.sin(a)*.105,py-.065,pz+Math.cos(a)*.105,.029,green,.092,0,5,.069);
    const flat=choice===2,layers=flat?6:4;
    for(let j=0;j<layers;j++){
      const q=j*Math.PI*2/layers;
      const width=flat?.051:.029;
      f.orb(px+Math.sin(q)*width,py,pz+Math.cos(q)*width,.036,flat?.016:choice?.075:.043,.035,dye[choice],.087,0,5);
    }
    f.orb(px,py+(flat?.013:.041),pz,.026,.026,.027,choice?gold:ruby,.089,.011,6);
  }
}
function florist(f,{id,x,y,z,rear,w},rng){
  for(const d of [-1,0,1])stems(f,x+d*.538,y,z+(d?.017:-.087),d<0?green:d>0?copper:blue,(id+d+2)%3,rng);
  f.box(x,y+.011,z+.216,.392,.021,.273,paper,.071,.005,.114);
  f.tube(x-.021,y+.023,z+.241,x-.021,y+.031,z+.241,.049,ruby,.102,.231,12);
  for(let i=-2;i<=2;i++){
    const u=i*(w-.89)*.185;
    f.box(u,.854,rear+.204,.877,.091,.407,oak,-4);
    for(const d of [-1,1])f.tube(u+d*.303,.521,rear+.081,u+d*.303,.817,rear+.354,.021,brass,.098,.221,6);
    stems(f,u,.901,rear+.228,i%2?copper:green,id+i,rng);
  }
}
function bell(f,x,y,z){
  f.tube(x,y,z,x,y+.057,z,.137,walnut,-4,.077,18);
  f.tube(x,y+.052,z,x,y+.074,z,.127,brass,.131,.429,18);
  f.orb(x,y+.071,z,.119,.129,.119,gold,.11,.491,16);
  f.tube(x,y+.198,z,x,y+.229,z,.013,brass,.054,.34,8);
  f.tube(x,y+.227,z,x,y+.247,z,.042,black,.054,.194,14);
}
function ledger(f,x,y,z,spine){
  for(let j=0;j<2;j++){
    const u=x+.168*(j*2-1),p=y+.046;
    f.box(u,y+.017,z,.347,.034,.428,spine,-4);
    f.box(u,p,z,.316,.041,.389,paper,.086);
    for(let k=0;k<7;k++)f.box(u,p+.021,z-.098+k*.033,.248-k*.007,.003,.004,walnut);
    f.box(u-.086,p+.021,z,.004,.003,.307,ruby);
  }
}
// A brass bell trolley with a raised rail, four casters and belted
// miniature luggage in the three colours used by the porter game.
function trolley(f,x,y,z,sizes){
  for(const d of [-1,1]){
    f.tube(x+d*.348,y+.094,z,x+d*.348,y+.678,z,.017,brass,.102,.386,7);
    f.tube(x+d*.348,y+.651,z,x+d*.262,y+.744,z,.017,brass,.102,.386,7);
    for(const s of [-1,1]){
      const u=x+d*.282,v=z+s*.121;
      f.tube(u,y+.046,v-.027,u,y+.046,v+.027,.046,black,.053,.098,8);
      f.tube(u,y+.046,v-.031,u,y+.046,v+.031,.019,brass,.129,.31,8);
    }
  }
  f.tube(x-.269,y+.739,z,x+.269,y+.739,z,.017,gold,.112,.366,8);
  f.orb(x,y+.76,z,.034,.037,.034,brass,.078,.42,8);
  f.box(x,y+.101,z,.742,.047,.376,brass,.128,.31);
  f.box(x,y+.126,z,.716,.016,.354,ruby,.042);
  let h=y+.135;
  for(const size of sizes){
    const w=.362+size*.112,dy=.109+size*.044;
    const leather=[0x86cbac,0xd5a371,0xe96546][size];
    f.box(x,h+dy*.5,z,w,dy,.258,leather,.031,.044);
    for(const d of [-1,1]){
      f.box(x+d*w*.287,h+dy*.5,z,.03,dy+.008,.268,walnut,-4);
      f.box(x+d*w*.287,h+dy*.531,z+.137,.039,.027,.013,gold,.076,.345);
      f.box(x+d*.057,h+dy*.591,z+.141,.018,.042,.022,walnut,-4);
    }
    f.box(x,h+dy*.721,z+.145,.132,.014,.025,walnut,-4);
    h+=dy+.007;
  }
}
function porter(f,{id,kind,x,y,z,rear,tone}){
  if(kind==='stoop'){
    bell(f,x+.568,y,z+.19);
    ledger(f,x-.123,y,z+.037,tone);
    const u=x-.635;
    f.tube(u,y,z,u,y+.05,z,.149,brass,.084,.292,14);
    f.tube(u,y+.039,z,u,y+.487,z,.026,brass,.09,.368,10);
    f.tube(u,y+.461,z,u,y+.684,z,.188,id===5?green:paper,.257,.129,14,.527);
    f.tube(u,y+.451,z,u,y+.477,z,.192,brass,.093,.274,14);
    f.orb(u,y+.69,z,.036,.056,.036,gold,.136,.272,10);
    for(let k=0;k<3;k++){
      const u=x+.326+k*.056,v=z-.027-k*.091;
      f.box(u,y+.173,v,.351,.272,.021,paper,.064,.014,[-.137,0,0]);
      for(const d of [-1,1])f.tube(u,y+.153,v+.016,u+d*.159,y+.27,v,.006,brass,.116,.074,5);
      f.tube(u,y+.154,v+.027,u,y+.154,v+.039,.034,ruby,.071,.254,12);
      f.box(u,y+.036,v,.379,.074,.073,walnut,-4);
    }
    return;
  }
  const cases=[[1,0,0],[2,0],[2,1]];
  for(let i=-1;i<2;i++)trolley(f,x+i*.912,y,z-.062,cases[(id+i+1)%3]);
  bell(f,x,y,z+.232);
  for(let i=-1;i<=1;i++)dial(f,x+i*.921,2.026,rear+.276,.224,i*1.797-1.05+id*.089);
  for(let j=-4;j<=4;j++)for(let i=0;i<3;i++){
    const v=x+j*.312,h=1.044+i*.224;
    f.box(v,h,rear+.271,.294,.197,.105,walnut,-4);
    f.box(v,h+.064,rear+.326,.117,.034,.013,paper,.149);
    if((j+id+i)%4){
      f.tube(v,h+.028,rear+.332,v,h-.059,rear+.332,.012,brass,.094,.322);
      f.box(v,h-.019,rear+.344,.084,.054,.018,gold,.143,.253,[0,0,Math.PI/4]);
    }
  }
}
function bookshop(f,{id,x,y,z,tone}){
  const press=id===15,postal=id===28;
  const u=x-.293;
  if(press){
    f.box(u,y+.043,z,.782,.086,.53,walnut,-4);
    for(const d of [-1,1])f.tube(u+d*.314,y+.072,z,u+d*.314,y+.664,z,.036,black,.074,.333);
    f.box(u,y+.613,z,.731,.086,.157,green,.08,.23);
    f.tube(u,y+.21,z,u,y+.753,z,.038,brass,.073,.466);
    f.tube(u-.244,y+.728,z,u+.244,y+.728,z,.027,walnut,-4);
    f.box(u,y+.224,z,.583,.073,.419,green,.031,.312);
    f.box(u,y+.138,z,.454,.104,.365,paper,.088);
  }else if(postal){
    for(let j=0;j<5;j++){
      const px=u+.067*j,py=y+.014+j*.025;
      f.box(px,py,z,.39,.025,.273,paper,.117,.03,j*.094);
      f.box(px,py+.013,z,.037,.009,.282,ruby,.162,.024,j*.094);
      f.box(px,py+.016,z,.394,.007,.037,ruby,.162,.024,j*.094);
    }
    for(let j=-1;j<=1;j++){
      f.tube(u+j*.126,y+.14,z,u+j*.126,y+.196,z,.038,ruby,.098,.229,12);
      f.orb(u+j*.126,y+.219,z,.027,.045,.027,walnut,-4,.097,10);
    }
  }else{
    // Century's newsroom typewriter with platen, key tops and a half page.
    f.box(u,y+.102,z,.682,.206,.511,blue,.068,.214);
    f.box(u,y+.252,z-.127,.682,.216,.238,black,.03,.182);
    f.tube(u-.429,y+.356,z-.09,u+.429,y+.356,z-.09,.054,black,.052,.201,12);
    f.box(u,y+.503,z-.133,.523,.377,.009,paper,.123,.012,[-.132,0,0]);
    for(let j=0;j<6;j++)f.box(u-.164+j*.017,y+.456+j*.037,z-.109-j*.005,.115+j*.023,.008,.012,walnut);
    for(let j=0;j<4;j++)for(let i=0;i<10;i++){
      const v=u+(i-4.5)*.058+(j%2)*.014,a=z+.047+j*.051;
      f.tube(v,y+.201,a,v,y+.246-j*.007,a,.02,paper,.102,.072,7);
    }
    f.box(u,y+.224,z+.236,.36,.022,.034,brass,.086,.329);
  }
  const cloth=[0x285383,0xab2e26,0x115c5d,0x652134];
  for(let j=0;j<4;j++){
    const v=x+.298+j*.167,h=[.544,.635,.584,.616][j];
    f.box(v,y+h*.5,z,.158,h,.412,cloth[j],.051,.025);
    f.box(v,y+h*.5,z-.02,.132,h-.01,.341,paper,.09,.04);
    for(const dy of [.076,.099,h-.078,h-.101])f.box(v,y+dy,z+.21,.15,.01,.009,gold,.105,.324);
    for(let k=-2;k<3;k++){
      const size=[.074,.095,.164,.127,.086][k+2];
      f.box(v+k*.025,y+.223+size*.5,z+.211,.021,size,.006,gold,.089,.271);
    }
    f.box(v,y+.382,z+.211,.006,.075,.008,gold,.08,.191);
  }
}
function boxOffice(f,{x,y,z,tone,id}){
  bell(f,x+.747,y,z+.103);
  const u=x-.466;
  f.box(u,y+.312,z,.555,.626,.432,tone,-4);
  for(let j=-4;j<=4;j++)f.box(u+.058*j,y+.211,z+.218,.027,.408,.023,paper,.123);
  f.box(u,y+.562,z+.226,.568,.065,.039,brass,.127,.318);
  for(let j=0;j<36;j++){
    const a=j*2.39,r=.218*Math.sqrt(j/36);
    f.orb(u+Math.cos(a)*r,y+.71-.241*r, z+Math.sin(a)*r,.052,.056,.056,j%3?paper:gold,.184,0,6);
  }
  const v=x+.367,q=z-.068;
  const shell=id===7?0x292528:0x233748;
  f.box(v,y+.046,q,.59,.092,.402,walnut,-4);
  f.box(v,y+.256,q,.495,.345,.273,shell,.041,.166);
  for(let j=-3;j<4;j++)f.box(v+j*.043,y+.249,q+.141,.023,.172,.018,black);
  for(const d of [-1,1]){
    const px=v+d*.17,h=y+.589;
    f.tube(v,y+.382,q,px,h,q,.039,shell,.051,.174,7);
    f.tube(px,h,q-.041,px,h,q+.069,.164,black,.052,.246,18);
    for(const s of [-1,1]){
      const zz=q+s*.077;
      f.tube(px,h,zz-.017,px,h,zz+.017,.165,id===7?brass:0x919e9e,.076,.35,18);
      for(let k=0;k<5;k++){
        const a=k*Math.PI*.4,dx=px+Math.cos(a)*.101,dy=h+Math.sin(a)*.101;
        f.tube(dx,dy,zz-.018,dx,dy,zz+.018,.038,shell,.038,.121,9);
      }
    }
    f.tube(px,h,q-.103,px,h,q+.109,.032,brass,.121,.394,10);
  }
  f.tube(v+.166,y+.323,q-.143,v+.166,y+.323,q-.263,.075,brass,.099,.413,12,1.13);
  f.tube(v+.166,y+.323,q-.251,v+.166,y+.323,q-.289,.064,0xbddad8,.36,.256,12);
  for(let k=0;k<3;k++)f.box(v-.12+k*.053,y+.007+k*.008,z+.233,.184,.009,.238,paper,.081,.036,k*.123);
}
function toyshop(f,{id,x,y,z,tone}){
  // The same little red engine is on display behind curved brass rails.
  const rise=t=>.102-t*t*.192;
  for(let i=-10;i<=10;i++){
    const a=i*.097;
    f.box(x+a,y+.012,z+rise(a),.054,.023,.397,oak,-4,.041,Math.atan(.384*a));
    if(i===10)break;
    for(const d of [-1,1]){
      const z0=z+rise(a)+d*.117,z1=z+rise(a+.097)+d*.117;
      f.tube(x+a,y+.036,z0,x+a+.097,y+.036,z1,.021,black,.053,.104,7);
      f.tube(x+a,y+.056,z0,x+a+.097,y+.056,z1,.009,brass,.134,.337,7);
    }
  }
  const red=0xb03222,cream=0xe7bc71,iron=0x151d29;
  for(let j=0;j<4;j++){
    const a=-.719+j*.479,angle=Math.atan(.384*a),c=Math.cos(angle),s=Math.sin(angle);
    const u=x+a,v=z+rise(a);
    const X=(dx,dz=0)=>u+c*dx+s*dz,Z=(dx,dz=0)=>v-s*dx+c*dz;
    f.box(u,y+.184,v,.448,.063,.294,cream,.108,.128,angle);
    f.box(u,y+.276,v,.422,.136,.261,id%2&&j===3?blue:red,.063,.086,angle);
    for(const k of [-1,1])f.box(X(0,k*.132),y+.281,Z(0,k*.132),.384,.016,.006,cream,.102,.086,angle);
    for(const d of [-1,1])for(const k of [-1,1]){
      const p=d*.121;
      f.tube(X(p,k*.096),y+.136,Z(p,k*.096),X(p,k*.177),y+.136,Z(p,k*.177),.074,iron,.054,.196,10);
      f.tube(X(p,k*.169),y+.136,Z(p,k*.169),X(p,k*.183),y+.136,Z(p,k*.183),.031,brass,.092,.342,8);
    }
    if(j===0){
      f.tube(X(-.103),y+.318,Z(-.103),X(-.103),y+.496,Z(-.103),.043,iron,.068,.221,10,1.43);
      f.box(X(.102),y+.421,Z(.102),.177,.211,.241,red,.084,.034,angle);
      f.box(X(.102),y+.456,Z(.102),.103,.091,.249,iron,.061,.092,angle);
      f.box(X(.102),y+.546,Z(.102),.228,.046,.292,cream,.116,.072,angle);
      f.orb(X(-.211),y+.28,Z(-.211),.041,.041,.041,0xffed9f,.536);
    }else if(j===1){
      for(let i=0;i<4;i++)f.orb(X((i-1.5)*.086),y+.343,Z((i-1.5)*.086),.066,.056,.074,iron,.046,.062,6);
    }else{
      for(let i=-1;i<=1;i++){
        const px=i*.121;
        f.box(X(px),y+.397,Z(px),.084,.098,.25,j===2?iron:tone,.061,.083,angle);
      }
      f.box(u,y+.463,v,.444,.043,.286,cream,.085,.093,angle);
    }
  }
}
export function fitCounter(f,q,rng){
  switch(q.kind){
    case 'patisserie':sweets(f,q,rng);break;
    case 'cafe':espresso(f,q);break;
    case 'clock':clocks(f,q);break;
    case 'florist':florist(f,q,rng);break;
    case 'hotel':case 'stoop':porter(f,q);break;
    case 'cinema':boxOffice(f,q);break;
    case 'books':bookshop(f,q);break;
    case 'toys':toyshop(f,q,rng);break;
  }
}

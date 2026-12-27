import {rail,track,stop} from './alignment.js';
import {beam,patina,sea,facing,edge,iron,shade,granite,cap,cream,amber,sides} from './steel.js';

const platform=rail+1.114;
const verdigris=0x416f66,glass=0x345363,tile=0xede1c8;
const label=(k,x,y,z,w,h,text,bg='#172223',ink='#fff8e8')=>
  k.label(x,y,z,w,h,text,ink,bg,'700 76px Helvetica,Arial,sans-serif');

// Stand clear of the verticals at 36 m. Two glazed lifts sit on the
// islands between through traffic and the curved turn lanes. Enclosed
// footbridges join the lift heads underneath the tracks.
function house(k,side){
  const pos=side>0?-31:31,z=side>0?4.47:-3.32;
  k.at(pos,z,side>0?0:Math.PI,()=>{
    k.block(0,0,0,5.32,.31,2.79,granite,0,4);
    k.block(0,.31,0,4.68,11.22,2.37,glass,.118,.26);
    for(const u of sides){
      k.box(u*2.35,1.754,0,.096,2.994,2.43,iron);
      k.box(u*2.411,1.48,0,.079,2.729,1.575,0x3b4649,0,.24);
      for(const t of sides)k.box(u*2.461,1.49,.397*t,.057,2.617,.755,0x7f8581,0,.236);
      for(const v of sides){
        k.box(2.352*u,5.828,1.191*v,.23,11.07,.212,patina);
        k.box(1.43*u,5.828,1.192*v,.136,11.08,.146,facing);
        k.box(.47*u,5.828,1.192*v,.092,11.09,.15,sea);
        k.box(2.467*u,1.528,.93*v,.107,2.824,.096,facing);
      }
      k.at(2.578*u,0,Math.PI*.5*u,()=>label(k,0,3.105,0,2.31,.458,'125 Street'));
      // Tactile lamps either end of a ribbed copper awning.
      k.box(2.857*u,3.549,0,1.217,.164,2.8,sea,0,.13);
      k.box(2.884*u,3.427,0,.278,.078,1.911,amber,1.867);
      k.round(u*2.618,0,u*.991,.062,3.27,iron);
      k.sphere(u*2.618,3.96,u*.991,.192,.215,.192,0x41ca8b,1.37);
    }
    for(let i=1;i<=6;i++){
      const h=.292+i*1.773;
      k.box(0,h,0,4.897,.182,2.572,patina);
      k.box(0,h+.069,0,4.961,.047,2.601,edge);
      for(const v of sides)k.box(0,h+.124,v*1.196,4.521,.059,.035,0xfde7bc,.852);
    }
    k.box(0,3.636,0,5.18,.437,2.916,iron);
    k.box(0,3.901,0,5.29,.141,3.04,verdigris);
    k.box(0,1.943,1.276,4.8,1.059,.094,shade);
    label(k,.406,1.952,1.332,3.33,.767,'125 Street');
    k.pipe([-1.709,1.963,1.325],[-1.709,1.963,1.36],.376,0xc43121,.376,.061,24);
    label(k,-1.709,1.966,1.363,.262,.493,'1','#c43121');
    const width=6.713-Math.abs(z);
    k.block(0,10.475,width/2,4.95,.552,width+2.721,patina);
    k.block(0,11.027,width+.11,3.26,platform-11.027,2.47,verdigris);
    k.block(0,11.021,width/2,4.66,2.963,width+2.42,glass,.092,.19);
    for(const v of sides){
      k.box(v*2.313,12.44,width/2,.156,2.9,width+2.46,iron);
      for(const u of sides)beam(k,[v*2.31,11.07,width/2-1.837*u],[v*2.31,13.85,width/2+1.837*u],.143,.167,sea);
    }
    k.box(0,14.045,width/2,4.81,.22,width+2.494,facing);
    k.block(0,platform,width,3.18,2.855,2.038,iron);
    k.box(0,platform+3.015,width,3.5,.373,2.291,verdigris);
    for(const v of sides){
      k.box(v*1.61,platform+1.307,width,.071,2.587,1.464,0xa39984,.13,.21);
      k.box(v*1.661,platform+1.304,width,.048,2.63,.052,iron);
      k.at(v*1.692,width,v*Math.PI*.5,()=>{
        label(k,0,platform+2.686,.028,1.707,.269,'Exit    ↓    West 125 St','#ffffff','#a42c23');
        for(const u of sides){
          k.box(u*.363,platform+1.765,0,.32,.576,.063,iron);
          k.box(u*.363,platform+1.766,.041,.249,.514,.048,glass,.072,.277);
          k.box(u*.71,platform+.362,.018,.041,.714,.05,facing);
        }
        k.box(.861,platform+1.285,.009,.166,.343,.044,shade);
        k.box(.861,platform+1.321,.039,.083,.058,.038,amber,1.681);
      });
    }
  });
}

// Platform furniture is built with the station. The waiting area is
// behind the columns and leaves a clear path along the warning strip.
function furniture(k,s,outer,top){
  for(const x of [-19.84,-8.505,8.505,19.84]){
    const z=outer-.625;
    k.solid(x,platform,z,2.463,1.14,.632);
    for(const b of sides){
      k.box(x+b*.894,platform+.218,z,.123,.429,.417,iron);
      k.box(x+b*.894,platform+.581,z+.211,.104,.895,.108,iron);
    }
    for(let i=0;i<5;i++){
      const colour=i%2?0x955838:0xb37b53;
      k.box(x,platform+.448,z-.245+.102*i,2.432,.079,.089,colour);
      k.box(x,platform+.603+.104*i,z+.168,2.432,.091,.067,colour);
    }
    for(let j=-1;j<=1;j++){
      k.box(x+j*1.134,platform+.536,z-.184,.052,.26,.062,iron);
      k.box(x+j*1.134,platform+.691,z,.065,.057,.403,iron);
    }
  }
  for(const x of [-11.34,11.34]){
    const z=outer-1.783;
    for(const u of sides)k.box(x,top-.422,z+u*.843,.086,.856,.056,iron);
    k.box(x,top-1.01,z,.159,.497,2.251,shade);
    for(const u of sides)k.at(x+u*.085,z,u*Math.PI*.5,()=>{
      label(k,0,top-1.011,0,2.19,.456,s>0?'Uptown  •  Local':'Downtown  •  Local');
      k.box(0,top-.781,.01,2.185,.023,.016,cream);
    });
    k.solid(x,top-1.27,z,.19,.56,2.27);
  }
  for(const i of [-1,1]){
    const x=2.839*i;
    // A pair of enamel strip maps, facing the seats on the opposite bank.
    k.solid(x,platform,outer-.197,2.65,2.485,.207);
    for(const t of sides)k.box(x+t*1.12,platform+1.257,outer-.198,.099,2.509,.118,iron);
    k.at(x,outer-.231,Math.PI,()=>{
      k.box(0,platform+1.756,0,2.619,1.374,.093,iron);
      k.box(0,platform+1.732,.056,2.524,1.236,.057,cream);
      label(k,0,platform+2.201,.087,2.505,.282,'Broadway   /   125 Street');
      k.box(0,platform+1.624,.094,2.395,.068,.015,0xc02f25);
      for(let j=-3;j<=3;j++){
        const u=j*.341;
        k.pipe([u,platform+1.624,.11],[u,platform+1.624,.13],j===0?.084:.057,shade,0,0,12);
        k.box(u+.091,platform+1.41,.093,.031,.207,.016,patina);
        k.box(u-.088,platform+1.84,.093,.024,.153,.016,granite);
      }
    });
  }
  for(const x of [-17.01,-5.67,5.67,17.01]){
    k.at(x,outer-.266,Math.PI,()=>{
      label(k,0,platform+1.955,.051,3.471,.715,'125 Street');
      k.box(0,platform+1.58,.056,3.52,.05,.039,0xd6b369);
    });
  }
}

function platformSide(k,s){
  k.at(-stop*s,0,s>0?0:Math.PI,()=>{
    const edgeZ=track+1.369,outer=7.954,mid=(edgeZ+outer)/2;
    k.block(0,15.205,mid,83.1,.491,outer-edgeZ,iron);
    k.block(0,platform-.515,mid,83.1,.515,outer-edgeZ,granite,0,4);
    k.box(0,platform+.011,edgeZ+.242,82.996,.037,.477,0xe2b739,.042);
    k.box(0,platform-.12,outer,83.26,.134,.221,cream);
    k.box(0,platform-.61,outer-.07,83.26,.668,.229,patina);
    k.box(0,platform-.947,outer,83.34,.097,.274,facing);
    k.box(0,platform+1.122,outer,83.101,.092,.111,edge);
    k.box(0,platform+.492,outer,83.082,.062,.074,iron);
    for(let j=-14;j<=14;j++){
      const x=j*2.947;
      k.box(x,platform+.543,outer,.097,1.197,.113,iron);
      k.box(x,15.953,outer-.293,.212,1.859,.328,sea);
      beam(k,[x,15.387,edgeZ-.083],[x,17.113,outer],.135,.162,iron);
      if(j<14)k.close(()=>{
        for(let p=1;p<11;p++)k.box(x+.268*p,platform+.56,outer,.037,1.109,.041,patina);
      });
    }
    k.solid(0,platform-.07,outer,83.26,1.298,.121);
    for(const dir of sides)k.block(dir*41.516,platform,mid,.11,1.109,outer-edgeZ,iron);
    // The folded roof and an exposed, illuminated cornice facing the street.
    const top=platform+3.604;
    k.box(0,top,mid,48.16,.202,3.654,iron);
    k.box(0,top+.116,mid,48.416,.116,3.89,verdigris);
    k.box(0,top+.023,outer+.188,48.468,.31,.164,facing);
    k.box(0,top-.179,outer+.176,48.21,.094,.125,cream);
    k.box(0,top-.194,edgeZ+.076,47.81,.071,.141,amber,1.853);
    k.solid(0,top-.191,mid,48.504,.375,3.92);
    for(let j=-4;j<=4;j++){
      const x=5.67*j;
      k.block(x,platform,outer-.272,.149,3.615,.175,patina);
      k.block(x,platform,mid-.311,.109,3.615,.151,iron);
      k.box(x,top-.262,mid,.174,.179,3.992,patina);
      beam(k,[x,top-1.111,mid-.318],[x,top-.21,outer-.316],.091,.109,sea);
      k.box(x,top-.246,outer-.476,3.356,.084,.112,0xffdaa2,1.653);
      if(j%2!==0){
        k.box(x,platform+1.952,outer-.063,3.544,.781,.251,shade);
        label(k,x,platform+1.956,outer+.069,3.471,.715,'125 Street');
      }
    }
    k.close(()=>furniture(k,s,outer,top));
    // Riveted brackets beneath the platform and a short sign bridge.
    for(const x of [-39,-25,-14,0,14,25,39]){
      k.box(x,15.194,6.41,.291,.473,3.451,sea);
      beam(k,[x,14.75,4.611],[x,15.189,7.9],.118,.213,patina);
    }
  });
  k.at(0,0,s>0?0:Math.PI,()=>{
    const outside=5.427;
    for(const x of [-8.27,8.27]){
      for(const v of sides)k.box(x+v*2.322,15.62,5.271,.153,1.617,.688,iron);
      k.box(x,15.942,5.332,7.745,1.424,.184,edge);
      const outer=outside;
      k.box(x,15.984,outer+.042,7.529,1.256,.162,shade);
      label(k,x+.636,15.992,outer+.136,5.973,1.114,'125 Street');
      k.pipe([x-2.949,15.978,outer+.126],[x-2.949,15.978,outer+.148],.502,0xc43121,.376,.061,24);
      // Model the numeral at sign scale. A single narrow glyph on the
      // long station-name atlas would disappear in its low mip levels.
      for(const [dx,dy,w,h] of [[.035,0,.104,.561],[-.063,.194,.115,.094],[0,-.24,.281,.084]])
        k.box(x-2.949+dx,15.978+dy,outer+.165,w,h,.025,0xfffcf2,1.48);
      k.box(x,15.315,outer+.062,7.553,.073,.188,tile,.818);
    }
  });
  k.at(-stop*s,0,s>0?0:Math.PI,()=>{
    const outer=7.954;
    for(let x=-38;x<42;x+=8)if(Math.abs(x)>24){
      k.round(x,platform,outer-.112,.049,3.006,patina);
      k.box(x,platform+3.015,outer-.371,.147,.165,.777,iron);
      k.box(x,platform+2.925,outer-.563,.126,.075,.397,amber,2.004);
    }
  });
}

export function station(k){
  for(const s of sides){platformSide(k,s);house(k,s);}
}

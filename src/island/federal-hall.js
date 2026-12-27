// 26 Wall Street. Source plan: © OpenStreetMap contributors, ways
// 109337830, 276177619 and the two colonnades, interpreted in local metres.
// The two streets share a ground plane in this game. Use different landings
// for the two flights, preserving the through view between the columns.
import {PI,TAU,iron,bronze,gold,ivory,stone,grey} from './icons-kit.js';
const marble=0xc9c4b8, white=0xe9e4d8, ash=0xa09786, deep=0x665d52;
const base=0x9e9a90, black=0x212427, sky=0x3b4c51;
const half=14.08,front=23.04,edge=27.74;
const crown=12.16,eaves=15.37,ridge=19.3,spacing=3.704;

function shutter(k,x,y,z,w,h,light,shade=false){
  k.box(x,y,z,w+.17,h+.29,.15,deep,.008);
  k.box(x,y,z+.088,w,h,.046,light?0xe3b573:sky,light?.45:.012,light?.077:.29);
  k.close(()=>{
    for(const side of [-1,1]){
      k.box(x+side*(w+.132)*.5,y,z+.161,.14,h+.28,.195,shade?ash:marble,.028,4);
      k.box(x+side*(w-.075)*.5,y,z+.129,.073,h,.089,bronze,.05,.18);
    }
    k.box(x,y+h*.5+.143,z+.19,w+.55,.23,.273,marble,.038,4);
    k.box(x,y-h*.5-.101,z+.22,w+.52,.17,.312,white,.049,4);
    for(const i of [-1,0,1])k.box(x+w*i/4,y,z+.126,.036,h,.034,black);
    const n=Math.max(3,Math.round(h/.46));
    for(let i=1;i<n;i++)k.box(x,y+h*(i/n-.5),z+.127,w,.034,.041,black);
  });
}

// Twenty shallow concave flutes taper independently into the neck.
// Build the capital, echinus and square abacus separately. No displaced
// normals or transparent texture is needed for the silhouette.
function doric(k,x,y,z){
  const r=.835,H=crown-y,shaft=H-.994;
  k.solid(x,y,z,r,H);
  k.round(x,y,z,.89,.155,marble,.035,0,24);
  k.round(x,y+.144,z,r-.054,shaft-.12,ash,.022,0,40,.856);
  k.at(x,z,0,()=>{
    const row=(a,d,high)=>{
      const rad=(r-d)*(high?.842:1);
      return [Math.sin(a)*rad,y+(high?shaft:.149),Math.cos(a)*rad];
    };
    for(let i=0;i<40;i++){
      const a=TAU*i/40,b=TAU*(i+1)/40,p=i%2?.048:0,q=.048-p;
      k.panel([row(a,p,false),row(b,q,false),row(b,q,true),row(a,p,true)],i%2?marble:0xd6d1c5,.04);
    }
  });
  k.round(x,y+shaft-.01,z,.715,.225,marble,.041,0,28);
  k.round(x,crown-.793,z,.701,.421,white,.048,0,28,1.447);
  k.box(x,crown-.19,z,2.072,.38,2.072,ivory,.037,4);
  k.close(()=>{
    for(let i=0;i<3;i++)k.round(x,y+shaft+.024+i*.082,z,.769,.038,white,.047,0,36);
    k.round(x,crown-.421,z,1.017,.077,ash,.036,0,28);
    k.box(x,crown-.053,z,2.172,.112,2.172,marble,.01,4);
  });
}

function flight(k,south){
  const n=south?18:3,rise=.154,run=south?.254:.252,Y=n*rise;
  k.block(0,0,(front+edge)/2,half*2,Y,edge-front,base,.021,4);
  for(let j=0;j<n;j++){
    const h=(n-j)*rise,z=edge+(j+.5)*run;
    const w=2*half-(south?.71:.38);
    k.block(0,0,z,w,h,run,base,.017,4);
    k.close(()=>{
      k.box(0,h-.014,z+.037,w,.027,run-.023,0xc3bdb3,.024);
      k.box(0,h-.048,z+run*.5+.008,w,.032,.019,0x6c685e,.013);
      for(const side of [-1,1])
        k.box(side*(w*.5+.09),h*.5+.028,z,.18,h+.061,run,marble,.011,4);
    });
  }
  // Railings are on the end piers. The centre line and the two mapped
  // pedestrian approaches at +/-10.9 m are clear.
  for(const side of [-1,1]){
    const x=side*(south?13.6:12.48);
    for(let j=0;j<n;j+=4){
      const z=edge+(j+.34)*run,h=Y-(j+.34)*rise;
      k.round(x,h,z,.049,.928,iron,.053,.29,8);
    }
    k.pipe([x,Y+.903,edge],[x,.903,edge+run*n],.047,bronze,.036,.47);
    const groups=south?6:1;
    for(let i=0;i<groups;i++){
      const len=n/groups;
      k.solid(x,Y-(i+1)*len*rise,edge+(i+.5)*len*run,.13,.95+len*rise,run*len);
    }
  }
  return Y;
}

function doorway(k,x,y,main){
  const w=main?3.57:2.143,h=main?5.114:3.905;
  k.box(x,y+h*.5,front+.044,w+.74,h+.57,.129,deep);
  for(const a of [-1,1]){
    k.box(x+a*(w*.5+.19),y+h*.5,front+.19,.372,h+.45,.38,ash,.026,4);
    const u=x+a*(w*.25-.011);
    k.box(u,y+h*.5,front+.143,w*.5-.036,h,.093,0x362a23,.055,.139);
    k.close(()=>{
      for(let j=0;j<4;j++){
        const v=y+h*(j+.5)*.25;
        k.box(u,v,front+.209,w*.5-.241,h*.25-.154,.057,0x725234,.07,.23);
        k.box(u,v,front+.24,w*.5-.343,h*.25-.289,.023,0x413026,.041,.108);
      }
      k.box(x+a*.103,y+1.32,front+.31,.061,.69,.09,gold,.07,.52);
    });
  }
  k.box(x,y+h+.248,front+.201,w+1.287,.333,.602,marble,.037,4);
  k.box(x,y+h+.018,front+.192,w+.097,.086,.494,bronze,.033,.3);
  k.solid(x,y,front+.151,w+.74,h+.44,.302);
}
function gate(k,y){
  // Marble wall and iron grilles at the ends of the portico.
  for(const s of [-1,1]){
    k.block(s*(half-.454),y,front+1.714,.822,crown-y,3.43,ash,.029,4);
    {
      const x=10.51*s;
      k.box(x,y+1.24,front+.238,.46,.94,.37,black,.026,.39);
      k.box(x,y+1.26,front+.281,.34,.805,.355,0xffc472,.91);
    }
    k.at(s*(half-.6),front+2.264,s*PI/2,()=>{
      k.close(()=>{
        for(let j=0;j<16;j++)k.box((j-7.5)*.224,y+1.507,.158,.034,3.016,.033,iron,.041,.29);
        for(const h of [.32,2.23,2.78])k.box(0,y+h,.161,3.502,.064,.083,black);
      });
    });
  }
}

function portico(k,south){
  const y=flight(k,south);
  for(const x of [-7.34,0,7.34]){
    doorway(k,x,y,x===0);
    if(x)shutter(k,x,10.134,front,1.94,1.868,!south,true);
  }
  k.label(0,y+6.17,front+.141,6.534,.698,'FEDERAL  HALL','#3a3024','#b4a995','700 60px Georgia,serif');
  gate(k,y);
  for(let i=0;i<8;i++)doric(k,(i-3.5)*spacing,y,26.666);
  // Coffers under the portico and grid of small bronze pendant lamps.
  for(let i=0;i<7;i++){
    const x=spacing*(i-3);
    k.box(x,crown-.042,24.769,3.374,.118,2.97,0x9c9078,.053,4);
    k.box(x,crown-.119,24.769,3.199,.041,2.749,0x605749,.037);
    k.box(x,crown-.145,24.769,2.883,.037,2.382,0xb9ad95,.093);
    if(i%2){
      k.round(x,crown-1.433,24.769,.046,1.309,bronze,.047,.32,8);
      k.round(x,crown-1.811,24.769,.228,.67,0xffd29a,1.15,0,8);
      for(const a of [1.14,1.84])k.round(x,crown-a,24.769,.26,.083,iron,.025,.31,8);
    }
  }
  k.box(0,13.715,edge+.011,28.68,.917,.113,ash,.02,4);
  for(let i=0;i<15;i++){
    const x=spacing*(i-7)/2;
    k.box(x,13.662,edge+.125,.583,.9,.165,marble,.026);
    k.close(()=>{
      for(const a of [-1,0,1])k.box(x+a*.17,13.664,edge+.217,.077,.823,.041,grey,.013);
      for(let j=0;j<6;j++)k.box(x+(j-2.5)*.102,13.071,edge+.161,.068,.116,.13,ivory,.022);
    });
  }
  for(const side of [-1,1]){
    const x=side*14.431;
    k.pipe([x,15.347,edge+.34],[0,19.283,edge+.34],.152,ivory,.053,0,6);
    k.pipe([x*.92,15.51,edge+.134],[0,18.947,edge+.134],.066,grey,.017,0,6);
  }
  k.panel([[-14.54,15.32,edge+.094],[14.54,15.32,edge+.094],[0,19.291,edge+.094]],stone,.058,4);
}

export function federal(k){
  // The main volume stops behind the colonnades. There is room for a
  // rider on the sidewalk and a walker passing behind the pillars.
  k.block(0,0,0,half*2,crown,front*2,stone,.031,4);
  for(const side of [-1,1]){
    k.at(side*half,0,side*PI/2,()=>{
      k.box(0,1.083,.071,front*2,2.166,.153,base,.021,4);
      k.box(0,2.201,.152,front*2,.213,.306,marble,.046,4);
      k.box(0,8.246,.083,front*2,.134,.217,ash,.042,4);
      for(let i=0;i<11;i++){
        const x=3.92*(i-5);
        shutter(k,x,5.33,0,1.845,3.493,i%4===2);
        shutter(k,x,10.116,0,1.746,1.947,i%6!==1);
      }
      k.solid(0,0,.096,front*2,crown,.193);
    });
  }
  portico(k,true);
  k.at(0,0,PI,()=>portico(k,false));
  k.block(0,crown,0,28.747,eaves-crown,edge*2,marble,.049,4);
  for(const [y,w,h,d,c] of [[12.44,28.96,.172,55.612,white],[13.13,28.98,.129,55.77,ash],[14.11,29.276,.162,55.99,white],[14.804,29.685,.461,56.183,grey],[15.107,30.025,.293,56.364,white]]){
    k.box(0,y,0,w,h,d,c,.043,4);
  }
  for(const sign of [-1,1]){
    const x=sign*14.9;
    const a=[x,15.3,-28.08],b=[x,15.3,28.08],c=[0,ridge,28.08],d=[0,ridge,-28.08];
    k.panel(sign>0?[a,b,c,d]:[d,c,b,a],0x797e7b,.045,.147);
    k.close(()=>{
      for(let i=0;i<24;i++){
        const z=(i-11.5)*2.4;
        k.pipe([x,15.331,z],[0,ridge+.031,z],.033,base,.044,.15,4);
      }
      for(let i=0;i<36;i++)k.box(sign*14.65,14.447,(i-17.5)*1.534,.262,.374,.553,ivory,.035,4);
    });
  }
  // Vertical landing tests and flying capsules use a stepped cross-section
  // to match the sloped roof, rather than a block spanning the pediment.
  for(let i=-30;i<=30;i++){
    const w=29.8/61;
    k.solid(i*w,eaves,0,w,Math.max(.015,ridge-eaves-4*Math.abs(i*w)/14.9),56.16);
  }
}

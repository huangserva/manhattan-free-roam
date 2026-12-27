// A street-level view should see the sky between the slats and a real
// opening for the flight above. Each landing has a rear walk, a hatch
// and returns tied into the masonry. All dimensions in metres.
const pair=[-1,1];
const ironwork=[
  [0x242528,0x3e4042,0x574138],[0x353131,0x564843,0x705041],
  [0x263334,0x394741,0x495547],[0x28262a,0x403d42,0x55443f]
];

function grating(g,x,y,w,z,d,iron){
  // Short replaceable panels with five slots each. Share the punched
  // aperture with the shadow pass rather than emitting four sides per bar.
  const n=Math.max(1,Math.round(w/.585)),pitch=w/n;
  for(let i=0;i<n;i++){
    const left=x-w*.5+i*pitch;
    g.quad(left,y+.012,z+d,pitch,0,0,0,0,-d,iron,241);
    g.quad(left,y-.008,z,pitch,0,0,0,0,d,iron,241);
  }
}

function support(g,x,y,metal){
  // A diagonal brace in the YZ plane, perpendicular to the wall.
  g.box(x,y-.334,.124,.117,.687,.124,metal,1,true);
  for(const sign of pair){
    g.quad(x+.033*sign,y-.655+.028*sign,.094-.018*sign,
      -.066*sign,0,0,0,.607,.928,metal);
    g.quad(x+.033*sign,y-.655+.028*sign,.094-.018*sign,
      0,.607,.928,0,-.056*sign,.036*sign,metal);
  }
  g.box(x,y-.068,1.095,.079,.107,1.095,metal,1,true);
}

export function fireStairs(B,width,gf,fh,floors,seed){
  const {g}=B;
  const w=Math.min(4.1,width-.56);
  const [iron,rail,rust]=ironwork[(seed>>>4)%4];
  const span=w-1.146,run=span*.5,edge=w*.5-.039;
  const rises=Math.max(11,Math.round(fh/.225)),pitch=span/rises;
  const a=seed&1?-run:run,increment=-2*a/rises;
  const first=gf+.49;
  for(let i=0;i<floors;i++){
    const y=first+i*fh;
    const top=i===floors-1;
    g.box(0,y-.032,1.12,w,.123,.082,rail,1,true);
    g.face(0,y-.061,1.123,w,.029,iron);
    g.box(0,y-.025,.485,w,.11,.054,iron,0,true);
    grating(g,0,y,w,.021,.441,iron);
    if(!i)grating(g,0,y,span,.456,.617,iron);
    for(const sign of pair){
      const x=sign*edge;
      support(g,x-sign*.179,y,iron);
      grating(g,sign*(run+.285),y,.571,.456,.617,iron);
      g.box(sign*run,y-.032,1.073,.055,.092,.641,iron,0,true);
      g.box(x,y+.995,1.12,.06,.056,1.095,rail,1,true);
      g.box(x,y+.198,1.113,.036,.024,1.058,iron,1,true);
      for(const z of [.149,1.079])g.box(x,y+.503,z,.049,.938,.045,iron,0,true);
      for(let j=1;j<=4;j++){
        const z=.125+j*.186;
        g.quad(x-.009,y+.038,z,0,0,.031,0,.942,0,iron);
        g.quad(x+.009,y+.038,z+.031,0,0,-.031,0,.942,0,iron);
      }
      g.box(x,y+.962,1.132,.087,.092,.086,rust,1,true);
    }
    g.box(0,y+.995,1.121,w,.056,.055,rail,1,true);
    g.box(0,y+.184,1.11,w,.036,.041,iron,1,true);
    const count=Math.ceil(w/.152);
    for(let j=1;j<count;j++){
      const u=w*(j/count-.5);
      g.face(u,y+.513,1.099,.027,.956,iron,1);
      if(j%4===2)g.face(u,y+.189,1.123,.046,.066,rust,1);
    }
    if((seed&4)!==0)g.face(0,y+.876,1.102,w,.188,rail,239);
    // Separate the steelwork from walkable landings. In particular the
    // hatch must remain open even when approached from below.
    B.solid('fire escape',0,y-.104,i?.243:.54,w,.132,i?.486:1.08);
    B.solid('fire rail',0,y-.092,1.087,w,1.123,.082);
    for(const sign of pair){
      B.solid('fire rail',sign*edge,y,.56,.082,1.031,1.12);
      if(i)B.solid('fire escape',sign*(run+.286),y-.104,.761,.573,.132,.566);
      B.solid('iron brace',sign*(edge-.179),y-.679,.29,.088,.589,.572);
    }
    if(top)continue;
    // Ascend the same way each time. Leave the strip next to the wall
    // free for the return trip to the foot of the next stair.
    for(const d of [.526,1.053]){
      g.beam(a,y-.043,d,-a,y+fh-.043,.078,rail);
      g.beam(a,y+.857,d,-a,y+fh+.857,.039,rail);
      for(let j=0;j<=rises;j+=2)
        g.face(a+increment*j,y+fh*j/rises+.41,d-.012,.031,.909,iron,1);
    }
    for(let j=1;j<rises;j++){
      const u=a+increment*(j-.49),v=y+.021+fh*j/rises;
      g.box(u,v-.018,1.035,pitch+.014,.036,.525,rail,0,true);
      if(j%3===1){
        const n=Math.min(3,rises-j);
        const X=u+increment*(n-1)*.5,delta=(n-1)*fh/rises;
        B.solid('fire stair',X,v-.062,.77,n*pitch,.062+delta,.556);
        for(const z of [.506,1.034])
          B.solid('stair rail',X,v-.059,z,n*pitch,.933+delta,.05);
      }
    }
  }
}

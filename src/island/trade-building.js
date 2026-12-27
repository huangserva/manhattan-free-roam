import { Earcut } from 'three/src/extras/Earcut.js';

// Draw a true shell for each collision level. x runs to the viewer's right,
// z points into the street. All the carving shares one close-range batch.
const shell=0xc4b8a2, pier=0xddcfb5, trim=0xf0e2c7, joint=0x807465;
const iron=0x262d32, green=0x46685f, gild=0xc3a064, bronze=0x644933;
const clay=0xae8c60, ochre=0xc5a377, metal=0x434a50, silver=0xadbec3;

function finish(k,x1,x2,y1,y2,z,color,style=0,u=1,v=1){
  const count=k.b.count;
  k.panel([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],color,0,style);
  if(style<8)return;
  const f=k.b.fx,i=count*2;
  f[i+2]=f[i+4]=u;
  f[i+5]=f[i+7]=style+.01*v;
}

function cap(k,p,y,color){
  const idx=Earcut.triangulate(p,null,2);
  const start=k.b.start(p.length/2,idx.length/3,color,0,0);
  for(let i=0;i<p.length;i+=2)k.b.vertex(p[i],y,p[i+1],0,1,0);
  for(let i=0;i<idx.length;i+=3)k.b.tri(start+idx[i],start+idx[i+2],start+idx[i+1]);
}

function ledge(k,w,y,breadth,out,color){
  k.box(0,y,out*.5-.035,w+.028,breadth,out+.07,color);
}

function architrave(k,width,text){
  const half=width/2;
  // The bronze doors of the post office and telephone exchange are closed.
  // Keep the glass and bevels within the ordinary wall contact tolerance.
  finish(k,-half,half,.02,6.78,.095,iron);
  for(let i=-1;i<=1;i++){
    const m=i*width*.306,span=width*.141;
    finish(k,m-span,m+span,.03,3.66,.134,bronze);
    finish(k,m-span+.12,m+span-.12,.48,3.41,.149,0x342d24,13,2,1);
    finish(k,m-span,m+span,3.88,6.42,.124,green,12,12,6);
    for(const side of [-1,1]){
      k.box(m+span*.951*side,1.83,.173,.107,3.589,.063,gild,.026,.4);
      k.box(m+span*.498*side,.266,.177,span-.214,.355,.042,bronze,0,.31);
      k.box(m+span*.498*side,2.707,.19,span-.163,.111,.063,gild,0,.34);
    }
    k.box(m,1.78,.181,.108,3.47,.078,gild,0,.45);
    k.box(m,3.75,.173,span*2,.14,.16,bronze,0,.32);
    k.box(m+.245,1.18,.221,.048,.57,.066,gild,.04,.59);
    k.box(m-.245,1.18,.221,.048,.57,.066,gild,.04,.59);
    for(let j=-2;j<=2;j++)k.box(m+span*j/2.2,5.145,.17,.058,2.57,.07,gild,0,.4);
  }
  for(const d of [-1,1]){
    const a=(half+.24)*d;
    k.box(a,3.67,.105,.52,7.32,.32,pier,0,4);
    k.box(a,3.57,.274,.21,6.98,.048,joint);
    k.box(a,3.82,.335,.25,1.22,.221,bronze,.03,.12);
    k.box(a,3.86,.428,.19,.905,.126,0xffd68c,1.2);
    k.box(a,4.408,.349,.39,.141,.29,gild,.01,.16);
    k.box(a,3.216,.349,.35,.106,.29,gild,.01,.16);
  }
  k.box(0,6.92,.21,width+.18,.95,.32,bronze,0,.31);
  k.label(0,6.92,.379,width-.21,.79,text,'#f9dd99','#41372b','600 74px Georgia,serif');
  k.box(0,7.51,.29,width+1.28,.208,.75,trim);
  k.box(0,7.665,.387,width+1.62,.103,.969,pier);
  k.box(0,6.357,.246,width+.93,.077,.269,gild,.026,.212);
  for(let i=-8;i<=8;i++)k.box(i*(width-.49)/16,7.435,.54,.145,.205,.252,trim);
}

// Bronze screens in the deep lintels sit behind the main limestone piers.
function shopless(k,w,n,isPost,portal){
  const step=w/n;
  finish(k,-w/2,w/2,0,8.1,0,isPost?shell:ochre,4);
  ledge(k,w,.39,.78,.13,0x5b5650);
  if(portal)architrave(k,step*3-.77,isPost?'UNITED  STATES  POST  OFFICE':'140    WEST    STREET');
  k.close(()=>{
    for(let i=0;i<n;i++){
      const x=(i+.5)*step-w/2;
      if(portal&&Math.abs(x)<step*1.49)continue;
      const broad=i<1||i>=n-1;
      const a=step*(broad?.234:.351);
      finish(k,x-a-.087,x+a+.087,1.04,7.36,.038,iron);
      finish(k,x-a,x+a,1.18,7.14,.076,0x192e2e,13,3,2);
      k.box(x,1.05,.12,a*2+.33,.201,.32,isPost?pier:clay);
      for(let j=-1;j<=1;j++)
        k.box(x+j*a*.57,4.16,.131,.063,5.98,.09,isPost?green:bronze,.01,.23);
      k.box(x,5.57,.121,a*2,.146,.12,isPost?green:bronze,0,.23);
      k.box(x,7.29,.107,a*2+.21,.182,.19,trim);
      if(broad)continue;
      // Milled fascia above the street grilles
      finish(k,x-a,x+a,1.23,2.18,.163,isPost?green:bronze,12,11,1);
    }
  });
}

function church(k,L,w,front){
  const {kind,lo,hi}=L;
  if(kind==='plant'){
    finish(k,-w/2,w/2,lo,hi,0,shell,4);
    finish(k,-w*.34,w*.34,lo+1.7,hi-.93,.06,metal,12,Math.ceil(w*3),8);
    ledge(k,w,hi-.171,.325,.155,pier);
    return;
  }
  if(kind==='street'){
    // The six-storey plinth has doubled sash openings and a low attic
    // storey. A line of fluted drops and shields runs around all four sides.
    const n=2*Math.max(2,Math.round(w/11.12))+1,step=w/n;
    shopless(k,w,n,true,front);
    finish(k,-w/2,w/2,8.1,29.9,0,0x759289,10,n*2,4);
    finish(k,-w/2,w/2,29.9,hi,0,shell,4);
    ledge(k,w,8.1,.31,.38,joint);
    ledge(k,w,8.49,.38,.43,pier);
    ledge(k,w,29.8,.36,.46,pier);
    ledge(k,w,30.49,.89,.28,shell);
    ledge(k,w,34.1,.24,.46,joint);
    ledge(k,w,34.36,.27,.58,trim);
    if(front)k.close(()=>{
      // Narrow ornamental flagpoles, projecting from the upper piers.
      for(const side of [-1,1]){
        const x=side*(step*3.5);
        k.box(x,9.09,.582,.48,1.72,.364,bronze,0,.18);
        k.pipe([x,8.64,.452],[x,12.79,4.972],.078,gild,0,.39,8,.76);
        k.sphere(x,12.79,4.972,.143,.143,.143,gild,.081,.45,6);
        for(let j=0;j<8;j++){
          const at=(t,b)=>[x+side*(.067*Math.sin(t*4.91)+b*.187),
            12.573-t*1.784-b*.969,4.755-t*1.946+b*1.25];
          k.panel([at(j/8,0),at((j+1)/8,0),at((j+1)/8,1),at(j/8,1)],j===0||j===7?gild:0x20576a,.075);
        }
      }
    });
    ledge(k,w,35.72,.4,.39,trim);
    for(let i=0;i<=n;i++){
      const x=i*step-w*.5,border=i===0||i===n;
      // Heavy end piers, then a narrower arris along each window.
      const t=border?.89:1.21;
      const a=x+(border?(i===0?.419:-.419):0);
      k.box(a,19.28,.145,t,21.33,.47,pier,0,4);
      if(i===n)continue;
      const m=x+step/2;
      k.close(()=>{
        k.box(m,19.28,.099,.24,21.34,.221,shell,0,4);
        for(let j=1;j<4;j++){
          const y=8.1+j*5.45-.16;
          k.box(m,y,.028,step-1.14,1.053,.19,shell,0,4);
          for(const dx of [-1,1])k.box(m+dx*step*.187,y,.137,step*.302,.728,.074,0xb0a58e);
        }
        k.box(a,29.36,.279,t+.131,.831,.424,shell,0,4);
        k.box(a,28.9,.349,t+.071,.052,.37,trim);
        k.box(a,8.82,.287,t+.14,.245,.388,trim);
      });
      finish(k,m-step*.38,m+step*.38,30.96,33.91,.07,joint,10,2,1);
      k.close(()=>{
        const f=x+step*.5;
        if(i%3===1){
          k.panel([[f-.669,33.87,.129],[f-.614,32.6,.129],[f,31.72,.129],[f+.614,32.6,.129],[f+.669,33.87,.129]],pier);
        }else{
          for(let j=-1;j<=1;j++)k.box(f+.19*j,32.57,.21,.081,2.46,.188,trim);
        }
        if(i%2===0)for(const sign of [-1,1])
          k.pipe([f,35.218,.326],[f+.33*sign,34.804,.326],.074,joint,0,0,4);
      });
    }
  }else{
    const n=Math.max(3,Math.round(w/2.94));
    const step=w/n;
    finish(k,-w/2,w/2,lo,hi-2.2,0,joint,10,n,9);
    for(let i=0;i<=n;i++){
      const edge=i===0||i===n;
      const x=i*step-w/2+(edge?(i===0?.37:-.37):0);
      k.box(x,lo+16.93,.07,edge?.81:i%3===1?.38:.85,33.86,.38,pier,0,4);
    }
    for(let i=1;i<=9;i++)ledge(k,w,lo+3.754*i-.18,.796,.056,shell);
    finish(k,-w/2,w/2,hi-2.2,hi,0,shell,4);
    ledge(k,w,hi-.19,.35,.33,pier);
  }
}

function telephone(k,L,w,front){
  const {lo,hi,kind}=L;
  const g=lo===0?8.1:lo;
  const n=Math.max(1,Math.round(w/3.42));
  const step=w/n;
  if(lo===0)shopless(k,w,w>70?23:19,false,front);
  const rows=Math.max(1,Math.round((hi-g)/3.938));
  finish(k,-w/2,w/2,g,hi,0,clay,11,n,rows);
  if(lo===0){
    ledge(k,w,8.08,.4,.264,bronze);
    ledge(k,w,8.4,.345,.329,ochre);
  }
  if(w<3.85)return;
  const cap=kind==='diadem'||kind==='summit';
  for(let i=0;i<=n;i++){
    const side=i===0||i===n;
    const x=i*step-w/2+(side?(i===0?.386:-.386):0);
    const strong=side||i%3===0;
    const t=hi-g;
    const end=strong?(cap?.82:.36):-.077;
    k.box(x,g+(t+end)*.5,.094,strong?.86:.445,t+end,.36,ochre,0,3);
    if(strong){
      k.box(x,hi-.44,.174,.46,cap?2.4:1.55,.419,shell,.1,4);
      k.close(()=>{
        k.box(x,hi-1.87,.248,.27,2.12,.152,bronze,0,.12);
        for(const d of [-1,1])k.box(x+.308*d,hi-1.94,.245,.067,2.36,.149,trim);
      });
    }else if(lo>=91)k.box(x,g+t*.5,.19,.15,t-.2,.192,trim,.05);
  }
  ledge(k,w,hi-.39,.221,.233,shell);
}

// The walls each side of a real door never cover the reversible room face.
// In particular do not build scenery, a threshold or a post in its path.
function plinth(k,L,w,side,isPac){
  const y=isPac?7.58:12.36, slot=side===L.opening;
  const color=isPac?0x444748:0x526671;
  function frontage(a,b,lo){
    if(b-a<.05)return;
    const n=Math.max(1,Math.round((b-a)/2.446));
    finish(k,a,b,lo,y,0,color,isPac?12:13,isPac?(b-a)*5.63:n,3);
    if(lo>0)return;
    const t=(b-a)/n;
    k.box((a+b)*.5,.365,.039,b-a,.73,.21,isPac?iron:metal,0,.27);
    k.close(()=>{
      for(let i=0;i<n;i++){
        const x=a+t*(i+.5);
        if(isPac){
          if(i%4===0)k.box(x,3.34,.155,.072,4.194,.103,0xedd19a,.81);
        }else{
          k.box(x,6.24,.109,.166,12.34,.312,silver,0,.53);
          k.box(x,1.01,.209,.22,.57,.25,metal,0,.38);
        }
      }
    });
  }
  if(slot){
    frontage(-w/2,-3.577,0);frontage(3.577,w/2,0);
    frontage(-3.577,3.577,4.16);
    k.box(0,4.65,.612,7.58,.181,1.27,iron,0,.23);
    k.box(0,4.529,.939,7.182,.061,.164,0xffd89e,.928);
    for(const d of [-1,1])k.box(d*3.712,2.27,.111,.217,4.54,.287,metal,0,.28);
    k.label(0,5.71,.17,isPac?11.47:9.1,.924,isPac?'P E R F O R M I N G   A R T S':'4  WORLD  TRADE  CENTER',
      '#f1ebdd','#212529','500 84px Arial,sans-serif');
  }else frontage(-w*.5,w*.5,0);
  if(isPac){
    finish(k,-w/2,w/2,y,L.hi,0,iron);
    ledge(k,w,7.619,.107,.121,0x1c2228);
    k.box(0,8.195,.187,w,.106,.564,0xffdaa1,.495);
  }else{
    finish(k,-w/2,w/2,y,L.hi,0,silver,9,Math.max(1,Math.round(w/1.51)),3);
    ledge(k,w,12.4,.389,.32,metal);
    ledge(k,w,L.hi-.257,.554,.367,silver);
  }
}

function curtain(k,L,w,side){
  const {kind,lo,hi}=L;
  const pac=k.site.id==='pac';
  if(!lo)return plinth(k,L,w,side,pac);
  if(pac){
    finish(k,-w/2,w/2,lo,hi,0,0xdfd3bf,8,52,22);
    ledge(k,w,hi-.06,.12,.063,silver);
    k.box(-w*.5,(lo+hi)*.5,0,.087,hi-lo,.117,silver,0,.42);
    return;
  }
  const cols=Math.max(1,Math.round(w/1.52));
  finish(k,-w*.5,w*.5,lo,hi,0,silver,9,cols,kind==='silver'?47:19);
  for(const s of [-1,1])k.box(w*.499*s,(lo+hi)*.5,.043,.163,hi-lo,.126,silver,0,.53);
  if(hi>250){
    ledge(k,w,hi-.42,.84,.186,metal);
    ledge(k,w,hi-.116,.226,.239,silver);
    for(let u=0;u<2;u++)ledge(k,w,hi-6.2-u*.331,.137,.133,silver);
  }
}

export function tradeBuilding(k){
  const {id,levels}=k.site;
  for(const L of levels){
    const {p,hi}=L;
    for(let i=0;i<p.length;i+=2){
      const j=(i+2)%p.length,a=p[i],b=p[i+1],c=p[j],d=p[j+1];
      const w=Math.hypot(c-a,d-b),angle=Math.atan2(d-b,a-c);
      k.at((a+c)*.5,(b+d)*.5,angle,()=>{
        if(id==='church')church(k,L,w,j===0);
        else if(id==='west')telephone(k,L,w,j===0);
        else curtain(k,L,w,i);
      });
    }
    cap(k,p,hi,id==='pac'?0x6d7072:id==='four'?0x677989:0x8c887e);
  }
}

// Street furniture in metres. These pieces are in the longer-range
// street mesh. The same vertices set the extents used for collisions.
// Keep each origin, height and pavement footprint of the earlier fixtures.
const iron=[35,45,46], foot=[47,56,54];
const timber=[[134,83,46],[149,96,54],[112,68,38],[143,91,51],[131,86,54]];
const blue=[27,58,114], dark=[21,42,83];
const red=[157,41,29], rim=[107,30,24], trim=[198,64,36];

// A rectangular bar follows a segment in the vertical section. Unlike
// turning a box about Y this also works for the rake of a bench back.
function bar(p,x,a,b,w,t,col){
  const [y,z]=a,[Y,Z]=b;
  const f=.5*t/Math.hypot(Y-y,Z-z),dy=(Z-z)*f,dz=(y-Y)*f;
  const pair=(v,d)=>[[x-w/2,v,d],[x+w/2,v,d]];
  const [A,B]=pair(y+dy,z+dz),[C,D]=pair(y-dy,z-dz);
  const [E,F]=pair(Y+dy,Z+dz),[G,H]=pair(Y-dy,Z-dz);
  p.quad(A,B,F,E,col,[0,dy,dz]).quad(D,C,G,H,col,[0,-dy,-dz]);
  p.quad(C,A,E,G,col,[-1,0,0]).quad(B,D,H,F,col,[1,0,0]);
  p.quad(A,B,D,C,col,[0,y-Y,z-Z]).quad(G,H,F,E,col,[0,Y-y,Z-z]);
}
const back=y=>-.151-.191*(y-.52);
const seat=i=>.25-.041-i*.095;
export function slattedBench(p){
  for(let j=0;j<5;j++)p.box(0,.431,seat(j),1.7,.049,.082,timber[j],0,true);
  for(let j=0;j<4;j++){
    const y=.52+j*.103,Y=y+.087;
    bar(p,0,[y,back(y)],[Y,back(Y)],1.7,.037,timber[4-j]);
  }
  for(const x of [-.69,.69]){
    p.box(x,0,-.144,.107,.032,.111,foot).box(x,0,.167,.107,.032,.108,foot);
    bar(p,x,[.031,-.14],[.414,-.078],.057,.046,iron);
    bar(p,x,[.031,.168],[.414,.11],.057,.046,iron);
    bar(p,x,[.404,-.186],[.404,.232],.079,.054,iron);
    // A narrow cast return behind the upper slats. Its back edge is
    // flush with the earlier box. It must not extend into a cycle lane.
    bar(p,x,[.399,-.154],[.893,-.25],.055,.03,iron);
    p.box(x,.475,.147,.037,.169,.044,iron);
    bar(p,x,[.634,.147],[.667,.104],.049,.035,foot);
    bar(p,x,[.666,.112],[.666,-.191],.049,.036,foot);
  }
  // The two cast ends define the total height and back of the seat.
  for(const x of [-.69,.69])p.box(x,.879,-.24,.064,.041,.05,foot);
  return p;
}

export function letterBox(p){
  p.box(0,.16,0,.56,.84,.5,blue,0,true);
  for(const x of [-.212,.212])for(const z of [-.19,.19]){
    p.box(x,0,z,.058,.17,.061,dark).box(x,0,z,.081,.028,.083,iron);
  }
  // Rolled sheet steel over a half-circle. The two sides close with
  // triangles whose normals stay valid even at the vertical tangents.
  const cap=(x,a)=>[x,1+.25*Math.sin(a),.25*Math.cos(a)];
  for(let j=0;j<10;j++){
    const a=j*Math.PI/10,b=(j+1)*Math.PI/10;
    p.quad(cap(-.28,a),cap(.28,a),cap(.28,b),cap(-.28,b),blue,
      [0,Math.sin((a+b)/2),Math.cos((a+b)/2)]);
    for(const x of [-.28,.28]){
      const edge=cap(x,b);
      p.quad([x,1,0],cap(x,a),edge,edge,dark,[x,0,0]);
    }
  }
  p.box(0,.861,.259,.427,.129,.018,dark,0,true);
  p.box(0,.879,.269,.349,.03,.012,[12,24,39]);
  return p;
}

export function castHydrant(p){
  const profile=[[0,.17,rim],[.063,.17,red],[.105,.115,red],[.554,.108,rim],
    [.574,.14,red],[.615,.14,red],[.707,.095,trim],[.757,.04,rim],[.8,.028,rim]];
  for(let j=0;j<8;j++){
    const a=Math.PI*j/4,b=Math.PI*(j+1)/4;
    const normal=[Math.cos((a+b)/2),0,Math.sin((a+b)/2)];
    const point=(k,s)=>[Math.cos(s)*profile[k][1],profile[k][0],Math.sin(s)*profile[k][1]];
    for(let i=0;i<8;i++)p.quad(point(i,a),point(i,b),point(i+1,b),point(i+1,a),profile[i][2],normal);
    const c=[0,.8,0];
    p.quad(c,point(8,a),point(8,b),point(8,b),rim,[0,1,0]);
  }
  for(const [u,v,L,h,R] of [[0,1,.21,.431,.082],[-1,0,.2,.43,.064],[1,0,.2,.43,.064]]){
    function point(a,d,r){
      const x=r*Math.cos(a);
      return [u*d+v*x,h+r*Math.sin(a),v*d-u*x];
    }
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4,b=Math.PI*(j+1)/4;
      const nx=Math.cos((a+b)/2),ny=Math.sin((a+b)/2),n=[nx*v,ny,-nx*u];
      p.quad(point(a,.074,R*.88),point(a,L-.052,R),point(b,L-.052,R),point(b,.074,R*.88),rim,n);
      p.quad(point(a,L-.052,R),point(a,L-.021,R),point(b,L-.021,R),point(b,L-.052,R),red,n);
      const centre=point(0,L-.021,0),q=point(b,L-.021,R);
      p.quad(centre,point(a,L-.021,R),q,q,red,[u,0,v]);
    }
    p.box(u*(L-.012),h-.021,v*(L-.012),u ? .024 : .042,.042,v ? .024 : .042,trim,0,true);
  }
  return p;
}

function varnish(g){
  // A shallow bevel and threaded fixings only within the near field.
  for(let i=0;i<5;i++){
    const a=timber[i],z=seat(i),colour=(a[0]<<16)|(a[1]<<8)|a[2];
    g.top(0,.481,z,1.7,.081,colour,245);
    for(const x of [-.69,.69])g.top(x,.483,z,.023,.023,0x867260,246);
  }
  for(let j=0;j<4;j++){
    const y=.522+j*.103,v=back(y);
    const a=timber[4-j],colour=(a[0]<<16)|(a[1]<<8)|a[2];
    for(const side of [-1,1]){
      const z=v+side*.0207;
      g.quad(-side*.85,y,z,1.7*side,0,0,0,.083,-.083*.191,colour,245);
      for(const x of [-.69,.69])
        g.quad(x-side*.014,y+.027,z+side*.002-.027*.191,.028*side,0,0,0,.028,-.028*.191,0x887968,246);
    }
  }
  for(const x of [-.69,.69]){
    g.box(x,.684,.119,.055,.012,.29,0x394344,1,true);
    for(const z of [-.17,-.12,.132,.199])
      g.top(x,.033,z,.026,.029,0xa69881,246);
    for(const z of [-.034,.072]){
      g.quad(x-.018,.479,.141,.036,0,0,0,.16,z-.14,0x283834);
      g.quad(x+.018,.479,.141,-.036,0,0,0,.16,z-.14,0x283834);
    }
  }
}

function collection(g,item){
  const {x,z,ux,uz}=item;
  const pale=0xeadbc1,blue=0x202e50,steel=0x838683;
  for(const y of [.202,.793])g.face(0,y,.252,.54,.012,blue);
  g.face(0,.515,.252,.438,.436,blue);
  g.face(0,.518,.254,.393,.406,pale,247);
  g.box(0,.963,.274,.276,.026,.017,steel,1,true);
  for(const sign of [-1,1]){
    g.box(sign*.135,.95,.274,.018,.051,.012,steel,1,true);
    for(const y of [.274,.741,1.008])g.face(.244*sign,y,.251,.022,.022,steel,246);
  }
  for(let j=0;j<10;j++){
    const a=Math.PI*j/12,b=Math.PI*(j+1)/12;
    const y=1+.253*Math.sin(a),d=.253*Math.cos(a);
    for(const s of [-1,1]){
      g.quad(s*.248-.008,y,d,.016,0,0,0,1+.253*Math.sin(b)-y,.253*Math.cos(b)-d,blue,1);
    }
  }
  // A folded letter, visible even when approaching from the side.
  for(const side of [-1,1]){
    g.frame(x,z,uz*side,-ux*side);
    g.face(0,.69,.282,.267,.166,pale);
    g.beam(-.135,.772,.285,0,.678,.013,blue);
    g.beam(0,.678,.285,.135,.772,.013,blue);
    g.face(0,.534,.281,.36,.016,pale);
    g.face(0,.501,.281,.36,.014,0xb7433c);
    for(const y of [.22,.855,1.003])g.face(0,y,.282,.021,.021,steel,246);
  }
}

function retainingChain(g){
  const iron=0x534b42,brass=0xbb894b;
  for(let i=0;i<8;i++){
    const a=Math.PI*i/4;
    const x=.122*Math.cos(a),z=.122*Math.sin(a);
    g.lathe(x,z,5,[[.609,.011,iron],[.635,.011,brass],[.635,0,iron]]);
  }
  // Continuous strips, not floating boxes. Both runs begin inside an
  // outlet and end inside the bonnet. The lower links clear the barrel.
  for(const sign of [-1,1]){
    const joint=t=>[sign*(.169-.132*t),.41+.166*t-1.02*t*(1-t),.052+.074*t*(2-t)];
    const count=25;
    let [x,y,z]=joint(0);
    for(let j=1;j<=count;j++){
      const [X,Y,Z]=joint(j/count);
      const w=j%2?.012:.018,h=.03-w;
      for(const s of [-1,1]){
        g.quad(x-s*w/2,y,z,s*w,0,0,X-x,Y-y,Z-z,iron);
        g.quad(x,y,z-s*h/2,0,0,s*h,X-x,Y-y,Z-z,j%2?iron:brass);
      }
      x=X;y=Y;z=Z;
    }
  }
}

export function kerbTrim(g,item){
  const {x,z,ux,uz,piece}=item;
  const prior=[g.x,g.z,g.a,g.b];
  g.frame(x,z,ux,uz);
  if(piece==='bench')varnish(g);
  else if(piece==='mailbox')collection(g,item);
  else if(piece==='hydrant')retainingChain(g);
  g.frame(...prior);
}

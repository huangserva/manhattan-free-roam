import * as T from 'three';
import {loose,shade,tau} from '../neighbours/props.js';
import {frame} from '../midtown/batch.js';
import {env} from '../shaders.js';

const blue=0x10384a,aqua=0x207076,milk=0xffeac1,ebony=0x292021,
      brass=0xc89346,red=0xc4482c,steel=0xafb8af,steelDark=0x526469;
const both=[-1,1];

// The type is set on the same painted enamel on the road and the two
// ends of the trolley. All dimensions are in metres.
function sign(root){
  const el=document.createElement('canvas');el.width=1024;el.height=384;
  const c=el.getContext('2d');
  c.fillStyle='#103548';c.fillRect(0,0,1024,384);
  c.lineWidth=5;c.strokeStyle='#fbc067';c.strokeRect(13,13,998,358);
  c.lineWidth=2;c.strokeStyle='#ffefd1';c.strokeRect(25,25,974,334);
  c.textAlign='center';c.textBaseline='middle';
  for(const [s,y,h,colour] of [['R I V E R    P A R L O U R',82,58,'#ffcb74'],['HOT COFFEE',202,145,'#fff0ca'],['W  4 2    ✦    N E W   Y O R K',315,42,'#ffcb74']]){
    c.fillStyle=colour;c.font='900 '+h+'px Georgia,serif';c.fillText(s,512,y,902);
  }
  for(const x of [102,922]){
    c.translate(x,80);
    c.fillStyle='#df5430';
    for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.fillRect(-3,-32,6,28);}
    c.setTransform(1,0,0,1,0,0);
  }
  const texture=new T.CanvasTexture(el);
  texture.anisotropy=6;
  const m=new T.ShaderMaterial({
    uniforms:{label:{value:texture},night:env.uNight},
    vertexShader:`varying vec2 st;void main(){
      st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform sampler2D label;uniform float night;
      varying vec2 st;void main(){
        gl_FragColor=vec4(texture2D(label,st).rgb*mix(.92,.876,night),1.);
      }`
  });
  const plate=new T.PlaneGeometry(1,1);
  for(const [x,z,w,h,yaw] of [[0,.447,1.53,.572,0],[.897,0,.68,.3,1.571],[-.897,0,.68,.3,-1.571]]){
    const mesh=new T.Mesh(plate,m);
    mesh.scale.set(w,h,1);mesh.rotation.y=yaw;
    mesh.position.set(x,x?.715:.627,z);root.add(mesh);
  }
}

// Sixteen individually sewn cloth gores with a scalloped skirt.
function parasol(b){
  const x=-.044,y=2.264,z=-.213,d=1.247;
  b.tube(x,.75,z,x,y+.556,z,.024,steel,0,.64,12);
  b.orb(x,y+.546,z,.065,.081,.065,brass,0,.49,12);
  const spoke=(angle,t,h=0)=>[x+t*d*Math.sin(angle),y+.501*(1-t*t*.61-.39*t)+h,z+t*d*Math.cos(angle)];
  for(let i=0;i<16;i++){
    const pos=[],idx=[];
    const a=i*tau/16;
    const cloth=i%2?milk:blue;
    for(let k=0;k<7;k++){
      const t=k/6,theta=a+t*tau/16,H=Math.sin(Math.PI*t);
      for(let l=0;l<6;l++){
        const r=Math.min(l*.25,1);
        pos.push(...spoke(theta,r,l===5?-.113-.097*H:H*.018*r));
        const v=k*6+l;
        if(l&&k)idx.push(v-7,v-1,v,v-7,v,v-6);
      }
    }
    const part=new T.BufferGeometry();
    part.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    part.setIndex(idx);
    part.computeVertexNormals();
    b.solid(part,0,0,0,1,1,1,cloth,.113);
    b.tube(...spoke(a,.01,-.024),...spoke(a,.68,-.033),.009,steelDark);
    b.tube(...spoke(a,.68,-.033),...spoke(a,1),.009,steelDark);
    b.tube(...spoke(a,.001,-.637),...spoke(a,.59,-.036),.009,steel);
    b.orb(...spoke(a,.996,-.109),.015,.023,.015,brass,.21,.3);
    if(i%2)b.orb(...spoke(a,.831,-.115),.037,.051,.037,0xffbc60,1.64);
  }
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    b.tube(...spoke(a,.02),...spoke(a,1),.008,brass,0,.1,5);
  }
}

function pushcart(b){
  b.box(0,.615,0,1.779,.683,.87,aqua,.065,.19);
  b.box(0,.604,-.44,1.361,.445,.02,steelDark,0,.18);
  for(const y of [.289,.948])b.box(0,y,0,1.816,.061,.901,brass,0,.39);
  for(const s of both){
    b.box(s*.854,.617,.444,.035,.652,.044,brass,0,.31);
    for(const u of [-.538,.538]){
      const x=u,y=.245,z=s*.455;
      b.tube(x,y,z-.068,x,y,z+.068,.04,brass,0,.46,20);
      b.tube(x,y,z-.049,x,y,z+.049,.066,steel,0,.32,20);
      b.tube(x,y,z-.044,x,y,z+.044,.186,steelDark,0,.43,26);
      b.tube(x,y,z-.034,x,y,z+.034,.244,ebony,0,.06,36);
      for(let j=0;j<16;j++){
        const a=j*tau/16,c=Math.cos(a),q=Math.sin(a);
        const rim=(r,off)=>[x+c*r,y+q*r,z+off*s];
        b.tube(...rim(.197,.034),x+.197*Math.cos(a+tau/16),y+.197*Math.sin(a+tau/16),z+.034*s,.009,steel,0,.51,6);
        b.tube(...rim(.065,.045),...rim(.171,.045),.006,steel,0,.44,5);
        if(j%4===0)b.tube(...rim(.052,.049),...rim(.052,.057),.008,brass,0,.41,6);
      }
      b.tube(x,y+.048,z,x,.488,z-s*.245,.028,steelDark);
    }
  }
  b.box(0,1,0,1.88,.06,1.006,steel,.053,.66);
  for(let j=0;j<3;j++)b.box(0,.94-j*.026,.469,1.79,.013,.02,j===1?red:milk,.18);
  b.tube(-.874,.892,-.35,-1.22,.987,-.35,.025,steel);
  b.tube(-.874,.892,.35,-1.22,.987,.35,.025,steel);
  b.tube(-1.22,.987,.35,-1.22,.987,-.35,.026,ebony);
  // Polished urn with the gauge glass, drip tray, valves and handles.
  const ux=.28;
  for(const [base,h,r,mat] of [[1.03,.089,.23,steelDark],[1.12,.54,.195,steel],[1.159,.02,.205,brass],[1.607,.02,.207,brass],[1.664,.023,.217,ebony],[1.69,.019,.216,steel]]){
    b.tube(ux,base,0,ux,base+h,0,r,mat,.051,.65,28);
  }
  b.orb(ux,1.701,0,.201,.063,.201,steel,.07,.63,20);
  b.orb(ux,1.773,0,.034,.041,.034,brass,0,.53,10);
  for(const i of both){
    b.tube(ux+i*.17,1.55,0,ux+i*.247,1.55,0,.013,steel);
    b.tube(ux+i*.247,1.54,-.062,ux+i*.247,1.54,.062,.023,ebony);
  }
  b.box(ux,1.321,.197,.052,.31,.02,steelDark);
  b.box(ux,1.301,.211,.013,.221,.011,0x7a310b,.24);
  b.tube(ux,1.199,.159,ux,1.199,.275,.022,brass,0,.63,12);
  b.tube(ux,1.153,.275,ux,1.256,.275,.014,brass);
  b.tube(ux,1.243,.254,ux,1.261,.35,.017,red);
  b.box(ux,1.048,.318,.286,.024,.202,steelDark);
  for(let j=-4;j<=4;j++)b.box(ux+.026*j,1.064,.319,.013,.011,.18,steel,0,.64);
  for(const i of both){
    for(let k=0;k<7;k++){
      const y=1.03+k*.014,x=.714,z=.144*i;
      b.tube(x,y,z,x,y+.117,z,.035,blue,.14,.18,16,1.28);
      b.tube(x,y+.117,z,x,y+.123,z,.046,milk,.148,.03,16);
    }
  }
}

function bakery(b){
  const x=-.491,z=.018;
  for(const y of [1.066,1.284,1.491]){
    b.box(x,y,z,.701,.032,.554,steelDark,0,.4);
    b.box(x,y,z+.274,.717,.017,.028,brass,.14,.4);
  }
  for(const u of both)for(const v of both)
    b.box(x+u*.344,1.283,z+v*.258,.022,.463,.026,brass,.14,.37);
  b.box(x,1.48,z,.656,.015,.435,0xffd79e,1.52);
  for(let i=-1;i<2;i++)for(const side of both){
    const a=x+i*.214,d=z+side*.123;
    b.orb(a,1.141,d,.103,.061,.087,0xc37226,.39,0,10);
    for(let n=-1;n<=1;n++)b.tube(a+n*.045-.016,1.187,d-.027,
      a+n*.045+.012,1.183,d+.022,.009,0xe6af54,.51);
    b.tube(a,1.296,d,a,1.379,d,.063,0xb46735,.36,.18,10,1.28);
    b.orb(a,1.383,d,.089,.054,.086,side===1?0x8a3920:0xde9750,.34,0,10);
    b.orb(a+.006,1.432,d,.019,.009,.021,i?red:milk,.22);
  }
}

export function streetCart(root){
  const cart=frame(root,-1.685,0,-.264);
  cart.name='River Parlour • street coffee';
  loose(cart,'Coffee urn, pastry case and parasol',b=>{
    parasol(b);pushcart(b);bakery(b);
  });
  sign(cart);
  const pane=new T.Mesh(new T.BoxGeometry(.696,.412,.541),
    new T.MeshBasicMaterial({color:0x86c7d8,transparent:true,depthWrite:false,opacity:.16}));
  pane.position.set(-.491,1.273,.018);cart.add(pane);
  shade(cart,0,0,1.394,.739);
  for(const s of both)for(const t of both)shade(cart,s*.538,t*.455,.216,.106);
  return cart;
}

// An usher stands beside a velvet rope and cast stanchions. The free
// end of the rope never crosses the door axis.
export function ropeLine(root){
  loose(root,'Brass rail • stage door',b=>{
    for(const z of [-2.84,-.36]){
      b.tube(-.775,0,z,-.775,.039,z,.173,steelDark,.06,.38,18,.86);
      b.tube(-.775,.039,z,-.775,.088,z,.105,brass,.28,.48,18,.296);
      b.tube(-.775,.055,z,-.775,.915,z,.029,brass,.267,.56,16);
      b.orb(-.775,.967,z,.062,.071,.062,brass,.325,.63,12);
      b.tube(-.775,.859,z,-.775,.9,z,.06,brass,.365,.55,16);
    }
    const point=t=>[-.775,.878-.29*Math.sin(Math.PI*t),-.36-2.48*t];
    for(let i=0;i<28;i++)b.tube(...point(i/28),...point((i+1)/28),.032,
      i===0||i===27?brass:0xb52f30,.132,.09);
  });
  for(const z of [-2.84,-.36])shade(root,-.775,z,.24,.245);
}

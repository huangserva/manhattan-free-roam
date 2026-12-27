import * as T from 'three';
import {loose,tau,v} from '../neighbours/props.js';
import {frame} from '../midtown/batch.js';

const navy=0x0e3958,blue=0x205b73,red=0xe04216,milk=0xffefc2,brass=0xd59c48;
export const grip=v(.116,.815,.044);

function stripe(b,theta,y,tone){
  const dot=(a,h,r=.048)=>[Math.sin(a)*r,h,Math.cos(a)*r];
  for(let i=0;i<6;i++){
    const a=theta+(i%2?.086:-.086);
    b.tube(...dot(a,y-.016+i*.006),...dot(theta+(i%2?-.086:.086),y-.01+i*.006),.00141,tone,.28,.06,6);
  }
}

// Sleeve and emblem are geometry. The seam, drinking slot and paper rim
// stay in the same orientation when the cup leaves the handlebars.
function carton(b){
  b.tube(0,-.076,0,0,.063,0,.0357,navy,.28,.036,36,1.31);
  b.tube(0,-.076,0,0,-.071,0,.0369,milk,.216,.28,36);
  b.tube(0,-.041,0,0,.024,0,.0409,blue,.32,.07,36,1.133);
  for(const h of [-.039,.022,.041,.05]){
    b.tube(0,h,0,0,h+.0027,0,h<0?.0417:.047,milk,.294,.09,36);
  }
  for(let i=0;i<4;i++){
    const a=tau*i/4;
    stripe(b,a+.77,-.008,milk);
    const disk=(d,r,tone)=>b.tube(Math.sin(a)*.041,-.006,Math.cos(a)*.041,
      Math.sin(a)*d,-.006,Math.cos(a)*d,r,tone,.39,.13,22);
    disk(.0476,.0227,milk);disk(.048,.018,red);
    const point=i=>{
      const rad=i%2?.006:.015,angle=tau*i/10;
      return [Math.sin(a)*.0482+Math.cos(a)*rad*Math.sin(angle),
        -.006+rad*Math.cos(angle),Math.cos(a)*.0482-Math.sin(a)*rad*Math.sin(angle)];
    };
    for(let n=0;n<10;n++)b.tube(...point(n),...point(n+1),.00157,milk,.366,.05,5);
  }
  for(const [h,r,l,tone] of [[.059,.048,.004,red],[.063,.05,.007,milk],
    [.069,.047,.008,milk],[.076,.042,.003,0xe8d7ad],[.078,.034,.001,milk]])
    b.tube(0,h,0,0,h+l,0,r,tone,.31,.11,44);
  b.box(0,.0802,.032,.017,.0017,.006,0x321b16);
  b.orb(0,.0797,-.027,.002,.0009,.002,0x654836,.09,0,9);
}

function clampOn(b){
  const {x,y,z}=grip;
  const metal=0xac7936;
  b.tube(x,.682,.086,x,.685,z,.013,brass,0,.58,12);
  b.tube(x,.685,z,x,y-.078,z,.0087,metal,.04,.36,12);
  b.tube(x,y-.087,z,x,y-.076,z,.045,navy,.07,.29,32);
  b.tube(x,y-.083,z,x,y-.08,z,.046,brass,.045,.6,32);
  for(const t of [-1,1]){
    b.tube(x+t*.039,y-.081,z,x+t*.044,y-.049,z,.0035,metal,.059,.6,10);
    b.tube(x+t*.038,y-.078,z,x+t*.045,y-.05,z-.013,.00245,brass,.037,.7,9);
    b.orb(x+t*.044,y-.049,z,.004,.005,.005,navy,.079,.12,9);
  }
  for(let i=0;i<28;i++){
    const p=j=>[x+Math.sin(j*tau/28)*.044,y-.049,z+Math.cos(j*tau/28)*.044];
    b.tube(...p(i),...p(i+1),.00316,brass,.096,.65,7);
  }
}

export function wisp(root,x,y,z,size=1){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{heat:{value:1},wind:{value:0},phase:{value:0}},
    vertexShader:`varying vec2 st;uniform float wind;
      void main(){
        vec4 pt=modelViewMatrix*vec4(0.,0.,wind*uv.y*uv.y,1.);
        pt.xy+=position.xy;st=uv;
        gl_Position=projectionMatrix*pt;
      }`,
    fragmentShader:`varying vec2 st;uniform float heat,phase;
      void main(){
        float q=st.y;
        float a=phase+q*(-10.);
        float drag=(.036+.049*q)*sin(a)+.067*q*sin(.517*a-1.);
        float x=st.x-.5-drag;
        float y=(.049+.148*q);
        float d=exp(-x*x/(y*y))*(.6+.27*sin(a*.86));
        float k=x-.074*cos(1.38*a);
        d+=.53*exp(-k*k/(y*y*.48))*(.48+.38*sin(a*1.26));
        float f=smoothstep(.0,.128,q)*(1.-smoothstep(.18,1.,q));
        gl_FragColor=vec4(1.,.955,.859,heat*f*d*.483);
      }`
  });
  const g=new T.PlaneGeometry(.143*size,.223*size,1,8);
  g.translate(0,.110*size,0);
  const draw=new T.Mesh(g,mat);
  draw.name='Steam in the cold';draw.position.set(x,y,z);
  root.add(draw);
  return (time,speed=0,heat=1)=>{
    mat.uniforms.phase.value=time*5.33;
    mat.uniforms.wind.value=.0078*Math.max(0,speed);
    mat.uniforms.heat.value=heat;
  };
}

export function makeCup(scene){
  const root=frame(scene,0,0,0);
  root.name='The last cup';
  loose(root,'Paper cup, sleeve and lid',carton);
  const breathe=wisp(root,0,.082,.032);
  let clip;
  function attach(rig){
    if(!clip)clip=loose(rig.stem,'Brass cup holder',clampOn);
    if(clip.parent!==rig.stem)rig.stem.add(clip);
    clip.visible=true;
    return clip;
  }
  const to=new T.Vector3();
  function seat(rig){
    rig.stem.updateWorldMatrix(true,false);
    root.position.copy(grip).applyMatrix4(rig.stem.matrixWorld);
    rig.stem.getWorldQuaternion(root.quaternion);
  }
  function target(rig){
    rig.stem.updateWorldMatrix(true,false);
    return to.copy(grip).applyMatrix4(rig.stem.matrixWorld);
  }
  function clear(){
    root.visible=false;if(clip)clip.visible=false;
  }
  return {root,seat,attach,target,clear,breathe};
}

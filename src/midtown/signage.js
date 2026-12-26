import * as T from 'three';
import {directory} from './addresses.js';
import {GLINT} from './winter-light.js';

function type(ctx,text,weight,font,size,track,x,y,mw){
  ctx.save();ctx.fillStyle='#fff2cd';ctx.font=weight+' '+size+'px '+font;
  ctx.textAlign='center';ctx.textBaseline='middle';
  const w=Array.from(text,c=>ctx.measureText(c).width);
  const width=w.reduce((n,k)=>n+k+track,0)-track;
  ctx.translate(x,y);ctx.scale(Math.min(1,mw/width),1);
  let px=-width*.5;
  Array.from(text,(ch,i)=>{ctx.fillText(ch,px+w[i]*.5,0);px+=w[i]+track;});ctx.restore();
}
function northStar(c,x,y,r){
  c.beginPath();
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,t=i%2?.19:r?i%4?.49:1:1;
    c.lineTo(x+r*t*Math.cos(a),y+r*t*Math.sin(a));
  }
  c.closePath();c.fill();
}
export function typeAtlas(kit){
  const el=document.createElement('canvas');
  el.width=2048;el.height=2304;
  const c=el.getContext('2d');c.fillStyle='#fff3dc';c.strokeStyle='#fff1bf';
  const ser='Baskerville, "Times New Roman", serif',sans='"Arial Narrow", Helvetica, Arial, sans-serif';
  for(let i=0;i<directory.length;i++){
    const [name,sub,kind]=directory[i];
    c.save();c.translate(i%2*1024,Math.floor(i/2)*144);
    const tall=['hotel','toys','cinema'].includes(kind);
    const sig=kind==='cafe'||kind==='patisserie';
    type(c,name,sig?'italic 600':tall?'800':'normal',tall?sans:ser,tall?79:84,sig?3:tall?11:7,384,57,725);
    type(c,sub,'bold',sans,20,4,384,115,685);
    c.save();c.translate(896,72);c.lineWidth=1.7;
    c.strokeRect(-108,-61,216,122);c.strokeRect(-101,-54,202,108);
    type(c,kind==='cinema'?'NOW':kind==='hotel'?'HOTEL':kind==='cafe'?'CAFÉ':kind==='clock'?'TIME':kind==='toys'?'TOYS':kind==='books'?'BOOKS':kind==='florist'?'FLEURS':kind==='stoop'?''+(146-i*2):'NOËL','normal',ser,44,2,0,1,180);
    northStar(c,0,-37,10);northStar(c,0,37,10);
    c.restore();c.restore();
  }
  const map=new T.CanvasTexture(el);map.anisotropy=8;
  return new T.ShaderMaterial({uniforms:{map:{value:map},night:kit.uniforms.night},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D map;uniform float night;varying vec2 tc;
    void main(){float a=texture2D(map,tc).a;
      gl_FragColor=vec4(mix(vec3(1.,.889,.639),vec3(1.492,1.098,.609),night),a);}`});
}
export function title(root,kit,id,x,y,z,width,height,side=0,blade=false){
  const geo=new T.PlaneGeometry(width,height);
  const {uv}=geo.attributes;
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    uv.setXY(i,(1024*(id%2)+(blade?772:4)+u*(blade?248:759))/2048,1-(Math.floor(id/2)*144+2+(1-v)*140)/2304);
  }
  const o=new T.Mesh(geo,kit.signs);o.position.set(x,y,z);o.rotation.y=side;
  o.layers.enable(GLINT);o.renderOrder=5;o.name=directory[id][0];root.add(o);return o;
}

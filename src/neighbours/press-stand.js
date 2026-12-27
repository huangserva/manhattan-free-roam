import {BufferGeometry,Float32BufferAttribute,CanvasTexture,MeshBasicMaterial,
  InstancedMesh,Matrix4,SRGBColorSpace,DynamicDrawUsage} from 'three';
import {pages} from '../island/paper-boxes.js';

// A single strip shared by every rack. Only one panel changes when the
// player takes a new photo. The other three are illustrated city guides.
export function printGuide(c,k){
  c.save();
  c.translate(k*256,0);
  const navy='#112e3d',pale='#ffe7bd',red='#a3361b',green='#195748',gold='#efad4d';
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function type(text,x,y,size,col,face='Georgia,serif'){
    c.font='bold '+size+'px '+face;c.fillStyle=col;c.fillText(text,x,y,226);
  }
  function disc(x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function stroke(col,width,...p){
    c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.stroke();
  }
  if(k===0){
    rect(0,0,256,320,pale);
    rect(12,17,232,73,red);
    type('CITY',19,79,73,'#fff3d2','Arial,sans-serif');
    type('MANHATTAN     •     WEEKLY',15,110,16,navy);
    rect(14,119,228,158,'#84adb0');disc(185,176,39,gold);
    for(let j=0;j<10;j++){
      const x=15+22*j,y=128+(j*53+46)%77;
      rect(x,y+28,22,249-y,navy);
      rect(x+3,y+21,16,7,navy);rect(x+9,y+9,3,13,navy);
      for(let yy=y+35;yy<273;yy+=11)for(let i=0;i<2;i++)rect(x+5+i*8,yy,4,5,i===j%3?pale:'#497271');
    }
    type('THE  SKYLINE  ISSUE',16,302,19,red);
  }else if(k===2){
    rect(0,0,256,320,navy);
    type('ON TWO',18,52,44,pale,'Arial,sans-serif');
    type('WHEELS',16,98,47,gold,'Arial,sans-serif');
    rect(17,117,222,2,gold);
    for(const x of [64,192]){
      disc(x,215,51,pale);disc(x,215,46,navy);disc(x,215,4,pale);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        stroke('#acac99',1,x,215,x+45*Math.cos(a),215+45*Math.sin(a));
      }
    }
    stroke(gold,7,64,215,99,166,125,215,64,215,99,166,166,159,125,215);
    stroke(pale,6,99,166,94,149,85,149,111,149);
    stroke(pale,6,192,215,166,159,163,137,186,137);
    type('PARK   /   RIVER   /   CITY',17,300,17,pale);
  }else{
    rect(0,0,256,320,green);
    type('GARDENS',15,53,44,pale);
    type('NEW YORK   /   FIELD NOTES',17,82,15,gold);
    for(let i=0;i<6;i++){
      const x=38+[0,127,36,162,11,74][i],y=159+Math.sin(i*1.35)*42;
      stroke('#a3b06a',5,130,316,x,y);
      for(let j=0;j<6;j++){
        const a=Math.PI*j/3;
        disc(x+18*Math.sin(a),y+18*Math.cos(a),12,i%2?'#df6941':pale);
      }
      disc(x,y,11,gold);
    }
    rect(13,270,230,38,pale);
    type('AUTUMN    IN    THE    CITY',20,296,16,green);
  }
  // The slight diagonal reflection stays on the glass, off the masthead.
  stroke('#ffffff15',26,153,318,254,120);
  c.restore();
}

export function pressStands({street,player,scene},press){
  const racks=street?.racks;
  const chunk=80,area=new Map(),near=[];
  const id=(x,z)=>x*4096+z;
  for(const o of racks||[]){
    const key=id(Math.floor(o.x/chunk),Math.floor(o.z/chunk));
    if(!area.has(key))area.set(key,[]);
    area.get(key).push(o);
  }
  let mesh,ink,cx=Infinity,cz=0,reader,edition=-1;
  const mat=new Matrix4();
  function create(n){
    if(!ink){
      const canvas=document.createElement('canvas');
      canvas.width=1024;canvas.height=320;
      reader=canvas.getContext('2d');
      for(const i of [0,2,3])printGuide(reader,i);
      ink=new CanvasTexture(canvas);ink.colorSpace=SRGBColorSpace;ink.anisotropy=4;
    }
    let geometry=mesh?.geometry,material=mesh?.material;
    if(mesh){mesh.removeFromParent();mesh.dispose();}
    else{
      const {positions,indices,uv}=pages();
      geometry=new BufferGeometry();
      geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
      geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
      geometry.setIndex(indices);
      material=new MeshBasicMaterial({map:ink});
    }
    mesh=new InstancedMesh(geometry,material,Math.max(24,n*2));
    mesh.name='Pavement news • street editions';
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(mesh);
  }
  function update(night){
    if(!area.size)return;
    const p=player.vehicle||player.pos;
    if(Math.abs(p.x-cx)>5||Math.abs(p.z-cz)>5){
      near.length=0;
      cx=p.x;cz=p.z;
      const a=Math.floor(cx/chunk),b=Math.floor(cz/chunk);
      for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
        const list=area.get(id(i,j));
        if(list)for(const o of list)if((o.x-cx)**2+(o.z-cz)**2<58**2)near.push(o);
      }
      if(near.length&&(!mesh||near.length>mesh.instanceMatrix.count))create(near.length);
      if(mesh){
        mesh.count=near.length;
        near.forEach(({x,y,z,ux,uz},i)=>{
          mat.set(ux,0,-uz,x,0,1,0,y,uz,0,ux,z,0,0,0,1);
          mesh.setMatrixAt(i,mat);
        });
        mesh.instanceMatrix.needsUpdate=true;
        mesh.computeBoundingSphere();
      }
    }
    if(!mesh)return;
    mesh.visible=!!near.length&&p.y<23&&street.group.visible;
    if(!mesh.visible)return;
    const current=press.paper();
    if(edition!==current.version){
      const sheet=current.image;
      reader.drawImage(sheet,sheet.width/2,0,sheet.width/2,sheet.height,256,0,256,320);
      ink.needsUpdate=true;
      edition=current.version;
    }
    const light=.799-.602*night;
    mesh.material.color.setRGB(light,light*.973,light*.914);
  }
  function dispose(){
    near.length=0;area.clear();
    if(mesh){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
      ink.dispose();mesh=null;
    }
  }
  return {update,near,dispose,get object(){return mesh;}};
}

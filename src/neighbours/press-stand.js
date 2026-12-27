import {BufferGeometry,Float32BufferAttribute,CanvasTexture,MeshBasicMaterial,
  InstancedMesh,Matrix4,SRGBColorSpace,DynamicDrawUsage} from 'three';
import {atlasHeight,counterPages,gilt} from '../island/news-counter.js';
import {printCovers} from './covers.js';
import {newsSeller} from './seller.js';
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

function cabinet(sheets,scene,title){
  let mesh;
  const mat=new Matrix4();
  return {
    get mesh(){return mesh;},
    assign(rows,material){
      if(!mesh&&!rows.length)return;
      if(!mesh||rows.length>mesh.instanceMatrix.count){
        let geometry=mesh?.geometry;
        if(mesh){mesh.removeFromParent();mesh.dispose();}
        else{
          const {positions,indices,uv}=sheets();
          geometry=new BufferGeometry();
          geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
          geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
          geometry.setIndex(indices);
        }
        mesh=new InstancedMesh(geometry,material,Math.max(12,rows.length*2));
        mesh.name=title;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        scene.add(mesh);
      }
      mesh.count=rows.length;
      rows.forEach(({x,y,z,ux,uz},i)=>{
        mat.set(ux,0,-uz,x,0,1,0,y,uz,0,ux,z,0,0,0,1);
        mesh.setMatrixAt(i,mat);
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    },
    dispose(){
      if(!mesh)return;
      mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose();mesh=null;
    }
  };
}

function rackPages(){
  const data=pages();
  for(let i=1;i<data.uv.length;i+=2)data.uv[i]=1-(1-data.uv[i])*320/atlasHeight;
  return data;
}

export function pressStands({street,player,scene,people},press){
  const chunk=80,area=new Map(),near=[],counters=[],vendors=new Map();
  const id=(x,z)=>x*4096+z;
  for(const spots of [street?.racks,street?.kiosks])for(const o of spots||[]){
    const key=id(Math.floor(o.x/chunk),Math.floor(o.z/chunk));
    if(!area.has(key))area.set(key,[]);
    area.get(key).push(o);
  }
  const racks=cabinet(rackPages,scene,'Pavement news • street editions');
  const kiosks=cabinet(counterPages,scene,'Gazette • behind the glass');
  let ink,material,lit,cx=Infinity,cz=0,reader,edition=-1;
  function printShop(){
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=atlasHeight;
    reader=canvas.getContext('2d');
    for(const i of [0,2,3])printGuide(reader,i);
    gilt(reader);
    printCovers(reader);
    ink=new CanvasTexture(canvas);ink.colorSpace=SRGBColorSpace;ink.anisotropy=4;
    material=new MeshBasicMaterial({map:ink,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    lit=material.clone();
  }
  function update(night,dt){
    if(!area.size)return;
    const p=player.vehicle||player.pos;
    if(Math.abs(p.x-cx)>5||Math.abs(p.z-cz)>5){
      near.length=counters.length=0;
      cx=p.x;cz=p.z;
      const a=Math.floor(cx/chunk),b=Math.floor(cz/chunk);
      for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
        const list=area.get(id(i,j));
        if(list)for(const o of list)if((o.x-cx)**2+(o.z-cz)**2<58**2)
          (o.piece==='newsstand'?counters:near).push(o);
      }
      if((near.length||counters.length)&&!ink)printShop();
      racks.assign(near,material);
      kiosks.assign(counters,lit);
      for(const [row,vendor] of vendors)if(!counters.includes(row)){
        vendor.dispose();vendors.delete(row);
      }
      if(people?.locals?.size)for(const row of counters)if(!vendors.has(row)){
        const vendor=newsSeller(scene,people,row);
        if(vendor)vendors.set(row,vendor);
      }
    }
    if(!material)return;
    const view=p.y<23&&street.group.visible;
    if(racks.mesh)racks.mesh.visible=!!near.length&&view;
    if(kiosks.mesh)kiosks.mesh.visible=!!counters.length&&view;
    for(const vendor of vendors.values())vendor.update(dt,p,view);
    if(!view||(!near.length&&!counters.length))return;
    const current=press.paper();
    if(edition!==current.version){
      const sheet=current.image;
      reader.drawImage(sheet,sheet.width/2,0,sheet.width/2,sheet.height,256,0,256,320);
      ink.needsUpdate=true;
      edition=current.version;
    }
    const light=.799-.602*night;
    material.color.setRGB(light,light*.973,light*.914);
    const counter=.82-.335*night;
    lit.color.setRGB(counter,counter*(.969-.116*night),counter*(.908-.24*night));
  }
  function dispose(){
    near.length=counters.length=0;area.clear();
    for(const v of vendors.values())v.dispose();
    vendors.clear();
    racks.dispose();kiosks.dispose();material?.dispose();lit?.dispose();ink?.dispose();
    material=lit=ink=null;
  }
  return {update,near,counters,dispose,get object(){return racks.mesh;},
    get kiosk(){return kiosks.mesh;},vendors};
}

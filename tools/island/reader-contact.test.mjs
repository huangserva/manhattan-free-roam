// Run from the repository root with node --test tools/island/reader-contact.test.mjs.
// READER_FPS=96 covers five landings at a denser sample rate.
// Each actor, leaf, roll, wrist and album lens comes from the local game.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {Vector3,Group,Ray,Triangle,Matrix4,Mesh,PerspectiveCamera,Box3} from 'three';
import {guest} from './bind-rig.mjs';
import {poseSampler} from '../../src/pose.js';
import {SolidField} from '../../src/contacts.js';
import {performer} from '../../src/neighbours/actor.js';
import {stepsFor} from '../../src/neighbours/paper-steps.js';
import {readerMotion} from '../../src/neighbours/paper-grip.js';
import {printingPress} from '../../src/neighbours/daily.js';
import {placeLens} from '../../src/neighbours/album.js';
import {byReader} from '../../src/neighbours/readers.js';
import {stops} from '../../src/cycle/delivery-stops.js';
import {foldedEdition} from '../../src/cycle/edition.js';

const rate=Number(process.env.READER_FPS||30);
const landings=rate>=60?[-.39,-.36,0,.36,.39]:[-.36,0,.36];
const v=()=>new Vector3(),ray=new Ray(),hit=v(),tip=v();
const report={rate,landings,results:[]};

// Suppress typesetting in Node, keeping the game's actual deformed sheet.
const press=printingPress(),prior=globalThis.document;
try{
  const brush={fillText(){},fillRect(){}};
  globalThis.document={createElement(){return {getContext:()=>brush};}};
  press.paper();
}finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
}
function crosses(a,b,c,d,e){
  ray.origin.copy(a);ray.direction.subVectors(b,a);
  return ray.intersectTriangle(c,d,e,false,hit)&&hit.distanceToSquared(a)<ray.direction.lengthSq();
}
function overlap(a,b,c,d,e,f){
  return crosses(a,b,d,e,f)||crosses(b,c,d,e,f)||crosses(c,a,d,e,f)||
    crosses(d,e,a,b,c)||crosses(e,f,a,b,c)||crosses(f,d,a,b,c);
}
function triangle(a,b,c){
  return {a,b,c,shape:new Triangle(a,b,c),
    x0:Math.min(a.x,b.x,c.x),x1:Math.max(a.x,b.x,c.x),
    y0:Math.min(a.y,b.y,c.y),y1:Math.max(a.y,b.y,c.y),
    z0:Math.min(a.z,b.z,c.z),z1:Math.max(a.z,b.z,c.z)};
}
function sheetFaces(mesh){
  const {index,attributes:{position}}=mesh.geometry;
  const points=Array.from({length:position.count},(_,i)=>v().fromBufferAttribute(position,i));
  const faces=[];
  for(let i=0;i<index.count;i+=3)faces.push(triangle(points[index.getX(i)],points[index.getX(i+1)],points[index.getX(i+2)]));
  return {faces,box:new Box3().setFromPoints(points)};
}
// Count intersecting actor faces, once per face even when crossing two
// printed triangles on their shared diagonal. No camera-space shortcuts.
function intersections(mesh,points,sheet){
  const ids=mesh.geometry.index.array,{min,max}=sheet.box;
  let count=0;
  for(let i=0;i<ids.length;i+=3){
    const a=points[ids[i]],b=points[ids[i+1]],c=points[ids[i+2]];
    const z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z);
    if(z0>max.z||z1<min.z)continue;
    const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x);
    const y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y);
    if(x0>max.x||x1<min.x||y0>max.y||y1<min.y)continue;
    for(const f of sheet.faces){
      if(x0>f.x1||x1<f.x0||y0>f.y1||y1<f.y0||z0>f.z1||z1<f.z0)continue;
      if(overlap(a,b,c,f.a,f.b,f.c)){count++;break;}
    }
  }
  return count;
}
// Clip a triangle to the axial extent of the bundle, then measure the
// closest point in the radial plane, including the interior of long edges.
function clip(input,dir,end){
  const out=[];
  let a=input.at(-1);
  for(const b of input){
    if((a.x*dir>end)!==(b.x*dir>end))out.push(a.clone().lerp(b,(dir*end-a.x)/(b.x-a.x)));
    if(b.x*dir<=end)out.push(b);
    a=b;
  }
  return out;
}
function radial(points,left,right){
  const poly=clip(clip(points,1,right),-1,-left);
  let a=poly.at(-1),d=Infinity,positive=false,negative=false;
  for(const b of poly){
    const y=b.y-a.y,z=b.z-a.z;
    const t=Math.max(0,Math.min(1,-(a.y*y+a.z*z)/(y*y+z*z||1)));
    d=Math.min(d,(a.y+t*y)**2+(a.z+t*z)**2);
    const cross=a.y*b.z-a.z*b.y;
    if(cross>0)positive=true;
    if(cross<0)negative=true;
    a=b;
  }
  return poly.length>2&&(!positive||!negative)?0:Math.sqrt(d);
}
function rollGap(mesh,points,roll){
  const ids=mesh.geometry.index.array;
  let nearest=Infinity;
  for(let i=0;i<ids.length;i+=3){
    const a=points[ids[i]],b=points[ids[i+1]],c=points[ids[i+2]];
    const lo=Math.min(a.x,b.x,c.x),hi=Math.max(a.x,b.x,c.x);
    if(lo>.17071||hi<-.17071||Math.min(a.y,b.y,c.y)>.08||Math.max(a.y,b.y,c.y)<-.08||
       Math.min(a.z,b.z,c.z)>.08||Math.max(a.z,b.z,c.z)<-.08)continue;
    const nodes=[a,b,c];
    nearest=Math.min(nearest,radial(nodes,-.17071,.17071)-.048);
    // Include the extra millimetre at each red elastic, with the
    // diagonal offset from foldedEdition baked into the band width.
    for(const x of [-.144,.144])if(lo<x+.0067&&hi>x-.0067)
      nearest=Math.min(nearest,radial(nodes,x-.0067,x+.0067)-.049);
  }
  return nearest*roll.scale.z;
}
function regions(mesh,points){
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  const parts={R:[],L:[],head:[],legs:[],right:[],left:[]};
  const labels=points.map((p,i)=>{
    let k=0;
    for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j;
    const bone=mesh.skeleton.bones[skinIndex.getComponent(i,k)].name.replace(/^mixamorig:?/i,'');
    if(bone.startsWith('RightHand'))parts.right.push(i);
    if(bone.startsWith('LeftHand'))parts.left.push(i);
    if(bone==='Head')return 'head';
    if(/Leg|Foot|Toe/.test(bone))return 'legs';
    if(/^Right(Hand|ForeArm)/.test(bone))return 'R';
    if(/^Left(Hand|ForeArm)/.test(bone))return 'L';
  });
  const ids=mesh.geometry.index.array;
  for(let i=0;i<ids.length;i+=3){
    const j=ids[i],k=ids[i+1],l=ids[i+2],name=labels[j];
    if(name&&labels[k]===name&&labels[l]===name)parts[name].push([points[j],points[k],points[l]]);
  }
  parts.hair=labels.flatMap((name,i)=>name==='head'?[i]:[]);
  return parts;
}
function selfHits(parts){
  const boxes={};
  for(const name of ['R','L','head','legs']){
    const box=boxes[name]=new Box3();
    for(const tri of parts[name])for(const p of tri)box.expandByPoint(p);
  }
  function near(tri,box){
    const [a,b,c]=tri;
    return Math.min(a.x,b.x,c.x)<=box.max.x&&Math.max(a.x,b.x,c.x)>=box.min.x&&
      Math.min(a.y,b.y,c.y)<=box.max.y&&Math.max(a.y,b.y,c.y)>=box.min.y&&
      Math.min(a.z,b.z,c.z)<=box.max.z&&Math.max(a.z,b.z,c.z)>=box.min.z;
  }
  for(const [A,B] of [['head','legs'],['L','legs'],['R','legs'],['L','head'],['R','head'],['R','L']]){
    if(!boxes[A].intersectsBox(boxes[B]))continue;
    const target=parts[B].filter(t=>near(t,boxes[A])).map(t=>triangle(...t));
    for(const tri of parts[A]){
      if(!near(tri,boxes[B]))continue;
      const f=triangle(...tri);
      for(const g of target){
        if(f.x0>g.x1||f.x1<g.x0||f.y0>g.y1||f.y1<g.y0||f.z0>g.z1||f.z1<g.z0)continue;
        if(overlap(f.a,f.b,f.c,g.a,g.b,g.c))return A+' / '+B;
      }
    }
  }
}
function pageGap(points,hand,sheet){
  let nearest=.04;
  for(const i of hand)for(const f of sheet.faces){
    const p=points[i];
    if(p.x>f.x1+nearest||p.x<f.x0-nearest||p.y>f.y1+nearest||p.y<f.y0-nearest)continue;
    f.shape.closestPointToPoint(p,tip);
    nearest=Math.min(nearest,p.distanceTo(tip));
  }
  return nearest;
}
function project(camera,points,part){
  const box=new Box3();
  for(const i of part){
    const p=tip.copy(points[i]).project(camera);
    p.x=384*(1+p.x);p.y=264*(1-p.y);
    box.expandByPoint(p);
  }
  return box;
}
const ticks=(from,to)=>Array.from({length:Math.round((to-from)*rate)+1},(_,i)=>from+i/rate);
for(const {kit,number,style} of stops)test('Perry St '+number+' • pickup, printed edges, wave and album framing',async()=>{
  const original=await guest(kit);
  const source=original.source.rig.getObjectByProperty('isSkinnedMesh',true);
  const data=source.geometry.attributes.position.array.slice();
  const weights=source.geometry.attributes.skinWeight.array.slice();
  const n=number===53?6:7,run=.512+.267*(n-1),seat=run-.59;
  const aim=number===38?.633:number===53?-.65:-.621;
  const field=new SolidField();
  field.box('newspaper subscriber',0,.171,seat+.188,.922,1.495,.889,0,new Group());
  const camera=new PerspectiveCamera(60,768/528,.065,4800);
  const player={pos:{x:Math.sin(aim)*7,z:seat+Math.cos(aim)*7},colliders:{contacts:field,hitPoint:()=>false}};
  placeLens(camera,{...byReader({street:'Perry Street',no:number}),x:0,z:seat,normal:0},player,{far:4800});
  assert.ok(Math.abs(Math.hypot(camera.position.x,camera.position.z-seat)-1.14)<1e-6);
  for(const side of landings){
    const reader=performer(original.source,1.724,kit,3,{reader:true});
    const walk=stepsFor({w:1.36,n,run},side,reader.hipHeight,style);
    const roll=new Mesh(foldedEdition()),page=press.print(new Group()),sheet=sheetFaces(page);
    const motion=readerMotion(reader,page,roll,walk,side,kit);
    const mesh=reader.rig.getObjectByProperty('isSkinnedMesh',true);
    const sampler=poseSampler(mesh),indices=Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>i);
    const points=indices.map(v),local=indices.map(v),parts=regions(mesh,points),inv=new Matrix4();
    const stats={number,side,vertices:indices.length,frames:0,rollFrames:0,pageFrames:0,selfFrames:0,albumFrames:0,
      minRollMm:100,maxPickupMm:0,maxEdgeMm:0,minHeadPx:768,minTopPx:528,minBottomPx:528,stairMm:0};
    let released=0;
    mesh.geometry.addEventListener('dispose',()=>released++);
    const visit=(t,age=20,gaze=aim)=>{
      const phase=t-walk.pick,tag=number+' side '+side+' phase '+phase.toFixed(4)+' reply '+age.toFixed(4);
      const pose=walk.sample(t,gaze,age);
      motion.update(t,pose,gaze);
      reader.rig.updateMatrixWorld(true);sampler.prepare();
      page.updateMatrix();roll.updateMatrix();
      for(const i of indices)sampler.sample(i,points[i]);
      stats.frames++;
      if(phase<1){
        const clash=selfHits(parts);
        assert.equal(clash,undefined,tag+' intersects '+clash);
        stats.selfFrames++;
      }
      for(const p of points){
        if(p.y>.842)continue;
        const rise=Math.min(n,Math.max(0,1+Math.floor((run-p.z)/.267)));
        const d=Math.min(.171*rise-p.y,run-(rise-1)*.267-p.z);
        if(d>stats.stairMm/1000)stats.stairMm=d*1000;
      }
      if(roll.visible){
        inv.copy(roll.matrix).invert();
        for(const i of indices)local[i].copy(points[i]).applyMatrix4(inv);
        const clearance=rollGap(mesh,local,roll);
        stats.rollFrames++;stats.minRollMm=Math.min(stats.minRollMm,clearance*1000);
        assert.ok(clearance>=-.00001,tag+' roll '+clearance);
        if(phase>=-.025&&phase<=.525){
          const hand=walk.hand?parts.left:parts.right;
          let gap=Infinity;
          for(const i of hand){
            const p=local[i];
            gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(p.x)-.1707),Math.max(0,Math.hypot(p.y,p.z)-.048)));
          }
          assert.ok(gap<.008,tag+' pickup gap '+gap);
          stats.maxPickupMm=Math.max(stats.maxPickupMm,1000*gap);
        }
      }
      if(page.visible){
        inv.copy(page.matrix).invert();
        for(const i of indices)local[i].copy(points[i]).applyMatrix4(inv);
        assert.equal(intersections(mesh,local,sheet),0,tag+' sheet');
        stats.pageFrames++;
        if(pose.read===1){
          const waving=pose.fold>0?parts.right:parts.left;
          for(const hand of [parts.left,parts.right]){
            if(pose.greet&&hand===waving)continue;
            const gap=pageGap(local,hand,sheet);
            assert.ok(gap<.009,tag+' edge gap '+gap);
            stats.maxEdgeMm=Math.max(stats.maxEdgeMm,1000*gap);
          }
          if(pose.greet===1){
            const face=project(camera,points,parts.hair),palm=project(camera,points,waving),full=project(camera,points,indices);
            const room=pose.fold>0?face.min.x-palm.max.x:palm.min.x-face.max.x;
            stats.minHeadPx=Math.min(stats.minHeadPx,room);
            stats.minTopPx=Math.min(stats.minTopPx,full.min.y);
            stats.minBottomPx=Math.min(stats.minBottomPx,528-full.max.y);
            assert.ok(room>20&&full.min.y>8&&full.max.y<520&&full.min.x>10&&full.max.x<758,tag+' frame');
            stats.albumFrames++;
          }
        }
      }
    };
    try{
      for(const t of ticks(-1.45,1.25))visit(walk.pick+t);
      for(const age of ticks(0,2.12))visit(walk.pick+1.26+age,age);
      if(side===0)for(const age of ticks(0,.63))visit(walk.unfold+.091+age,age);
      assert.ok(stats.stairMm<1&&stats.albumFrames>=rate*.8,JSON.stringify(stats));
      for(const k of Object.keys(stats))stats[k]=+stats[k].toFixed(4);
      report.results.push(stats);
    }finally{
      motion.dispose();reader.release();roll.geometry.dispose();page.geometry.dispose();
    }
    assert.equal(released,1);
    assert.deepEqual(source.geometry.attributes.skinWeight.array,weights,'original foot weights must stay untouched');
    assert.deepEqual(source.geometry.attributes.position.array,data,'shared source mesh must remain untouched');
  }
  original.release();
});
test('all original rigs checked',()=>{
  if(process.env.READER_REPORT)writeFileSync(process.env.READER_REPORT,JSON.stringify(report,null,2));
  assert.equal(report.results.length,stops.length*landings.length);
});

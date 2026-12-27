// Local coordinates in metres. Each assembled object is one indexed mesh.
// The alpha byte labels the finish, not opacity, so timber, brass, blooms
// and the enamel plates share the same shader and the same depth pass.
import * as T from 'three';

const iron=0x25463e,deep=0x142f2d,bronze=0xb78749,brass=0xe6bd70;
const stone=0xaaa493,pale=0xe3d9bd,shale=0x646861,copper=0x397367;
const cream=0xfff5d8,oak=0xad6331,teak=0xca864d,red=0xe34c2b;
const METAL=1,WOOD=2,FLOWERS=3,LEAVES=4,GLOW=5,PRINT=6,FLAG=7;
const tau=2*Math.PI;

export function parkCraft(kind){
  const pts=[],norm=[],paint=[],uv=[],idx=[];
  const p=new T.Vector3(),n=new T.Vector3(),matrix=new T.Matrix4(),rotation=new T.Quaternion();
  const scale=new T.Vector3(),axis=new T.Vector3(0,1,0),angles=new T.Euler();
  const cube=new T.BoxGeometry(),tube=new Map();
  function append(g,x,y,z,a,b,c,col,finish=0,turn=0){
    if(typeof turn==='number')rotation.setFromAxisAngle(axis,turn);
    else if(turn.isQuaternion)rotation.copy(turn);
    else rotation.setFromEuler(angles.set(...turn));
    matrix.compose(p.set(x,y,z),rotation,scale.set(a,b,c));
    const pos=g.attributes.position,nor=g.attributes.normal,t=g.attributes.uv;
    const start=pts.length/3;
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(matrix);
      n.fromBufferAttribute(nor,i).set(n.x/a,n.y/b,n.z/c).normalize().applyQuaternion(rotation);
      pts.push(p.x,p.y,p.z);
      norm.push(n.x,n.y,n.z);
      paint.push(col>>16,(col>>8)&255,col&255,finish);
      uv.push(t.getX(i),t.getY(i));
    }
    for(const i of g.index.array)idx.push(start+i);
  }
  const box=(x,y,z,w,h,d,col,f=0,turn=0)=>append(cube,x,y,z,w,h,d,col,f,turn);
  const taper=(x,y,z,r,h,t,col,f=0,k=8,turn=0)=>{
    const key=t/r+':'+k;
    if(!tube.has(key))tube.set(key,new T.CylinderGeometry(t/r,1,1,k));
    append(tube.get(key),x,y,z,r,h,r,col,f,turn);
  };
  const beam=(a,b,r,color,f=METAL,k=6)=>{
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const length=dir.length();
    taper((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,length+.005,r,
      color,f,k,new T.Quaternion().setFromUnitVectors(axis,dir.normalize()));
  };
  const trim=(x,y,z,r,col)=>taper(x,y,z,r,.043,r,col,METAL,10);
  const plinth=(x,z,w,h,col)=>{
    box(x,h/2,z,w,h,w,col);
    box(x,h*.15,z,w*1.14,h*.3,w*1.14,shale);
    box(x,h-.036,z,w*1.12,.072,w*1.12,pale);
  };
  const lantern=(x,y,z,r)=>{
    taper(x,y+.055,z,r*.78,.11,r,iron,METAL);
    taper(x,y+.11+r*1.18,z,r,r*2.36,r*.88,0xffc868,GLOW);
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*r*.66,y+.11+r*1.16,z+b*r*.66,.023,r*2.36,.023,deep);
    taper(x,y+.11+r*2.81,z,r*1.27,r*.91,r*.14,iron,METAL);
    trim(x,y+.108+r*2.36,z,r*1.13,brass);
  };
  if(kind==='bench'){
    // Slats follow a rolled seat and a slightly reclined back, carried
    // by two cast frames with brass shoes and a suspended stretcher.
    const ang=-.19;
    for(let j=0;j<6;j++){
      const z=-.181+j*.09;
      box(0,.447+Math.abs(z)*.051,z,2.067,.049,.081,[oak,teak,0xc47b42][j%3],WOOD);
    }
    for(let j=0;j<5;j++)box(0,.534+.095*j,-.242-.0184*j,2.067,.084,.055,
      [0xad6933,teak,0xbc743b][j%3],WOOD,[ang,0,0]);
    for(const x of [-.904,.904]){
      box(x,.406,.035,.073,.066,.58,iron,METAL);
      for(const s of [-1,1]){
        const a=.24*s+.026;
        box(x,.026,a,.128,.052,.114,deep,METAL);
        beam([x,.032,a],[x,.412,.128*s+.03],.043,iron);
        trim(x,.064,a,.054,bronze);
      }
      beam([x,.406,-.257],[x,.944,-.369],.038,iron);
      beam([x,.43,.205],[x,.625,.239],.033,iron);
      beam([x,.625,.239],[x,.662,.172],.034,iron);
      beam([x,.662,.172],[x,.662,-.281],.038,iron);
      trim(x,.653,.188,.042,brass);
      for(const j of [0,2,4])box(x,.536+j*.095,-.206-j*.0184,.018,.018,.016,brass,METAL);
    }
    beam([-.921,.292,.1],[.921,.292,.1],.031,deep);
    box(0,.817,-.260,.308,.066,.014,brass,METAL,[ang,0,0]);
    box(0,.817,-.251,.241,.02,.012,bronze,METAL,[ang,0,0]);
  }
  if(kind==='rail'){
    // Low park fence. Two runs are cross-braced between stone shoes.
    for(const x of [-3.68,0,3.68]){
      plinth(x,0,.252,.31,stone);
      taper(x,.638,0,.088,.716,.062,iron,METAL);
      trim(x,.354,0,.098,deep);
      trim(x,.986,0,.094,bronze);
      taper(x,1.061,0,.09,.125,.026,iron,METAL);
    }
    for(const x of [-1.84,1.84]){
      for(const y of [.236,.911])box(x,y,0,3.575,.054,.062,iron,METAL);
      for(let i=-4;i<=4;i++)box(x+i*.366,.562,0,.028,.689,.034,iron,METAL);
      box(x,.959,0,3.564,.052,.092,0x387068,METAL);
      beam([x-1.72,.253,.036],[x,.866,.036],.019,iron);
      beam([x+1.72,.253,.036],[x,.866,.036],.019,iron);
      trim(x,.934,0,.061,brass);
    }
  }
  if(kind==='wall'){
    box(0,.42,0,5.35,.839,.399,0x655c52);
    for(let j=0;j<4;j++){
      const count=j%2?8:9,step=5.083/count;
      for(let i=0;i<count;i++){
        const col=[0x9e8a72,0xb9aa93,0x968874,0x91857b,0x7e7465,0xac9d84][(i*5+j*3)%6];
        box((i+.5-count*.5)*step,.103+j*.21,0,step-.012,.199,.461+.023*((i+j)%3),col);
      }
    }
    for(let i=-2;i<=2;i++)box(i*1.03,.879,0,1.024,.095,.566,stone);
    for(const a of [-1,1])plinth(a*2.5,0,.425,1.046,shale);
  }
  if(kind==='sign'){
    for(const x of [-.811,.811]){
      taper(x,1.244,0,.073,2.488,.053,deep,METAL);
      taper(x,.113,0,.12,.226,.096,iron,METAL);
      for(const y of [.245,1.16,2.48])trim(x,y,0,.091,bronze);
      taper(x,2.555,0,.073,.121,.042,iron,METAL);
      trim(x,2.602,0,.047,brass);
    }
    // Give the board's own front and back faces their atlas coordinates.
    // A second coplanar card can lose depth precision this far from Midtown.
    const base=paint.length;
    box(0,1.84,0,1.947,1.177,.162,deep,METAL);
    const normal=cube.attributes.normal;
    for(let i=0;i<normal.count;i++)if(Math.abs(normal.getZ(i))>.95)
      paint[base+i*4+3]=PRINT;
    box(0,1.245,0,1.95,.071,.166,bronze,METAL);
    box(0,2.444,0,1.98,.079,.183,iron,METAL);
    for(const a of [-1,1]){
      box(a*.957,1.838,0,.025,1.14,.161,bronze,METAL);
    }
  }
  if(kind==='urn'){
    // A fluted stone jardinière. Flowers use the scene's season uniforms.
    taper(0,.055,0,.283,.11,.283,shale,0,10);
    taper(0,.208,0,.221,.26,.126,stone,0,10);
    taper(0,.425,0,.147,.234,.37,stone,0,10);
    taper(0,.58,0,.38,.087,.404,pale,0,10);
    taper(0,.625,0,.346,.02,.346,0x4a3426,0,10);
    for(let j=0;j<12;j++){
      const a=tau*j/12,dx=Math.sin(a),dz=Math.cos(a);
      const r=j%3===0?.145:.284,h=.805+(j%3===0?.18:.053)+.092*Math.sin(54*j);
      const x=dx*r,z=dz*r;
      beam([dx*.135,.62,dz*.135],[x,h,z],.018,0x4c6c32,LEAVES,4);
      taper(dx*.29,.756,dz*.29,.087,.301,.007,j%2?0x437338:0x285a3a,LEAVES,5,[.89,a,.25,'YXZ']);
      taper(dx*.208,.84,dz*.208,.068,.415,.012,j%2?0x325f38:0x56843f,LEAVES,5,[.36,a,-.2,'YXZ']);
      const col=j%3===0?0xffca52:j%3===1?0xd63622:0xff6924;
      for(let k=0;k<4;k++){
        const dir=a+k*Math.PI*.5;
        taper(x+.041*Math.sin(dir),h,z+.041*Math.cos(dir),.038,.132,.046,col,FLOWERS,4,[1,dir,0,'YXZ']);
      }
      taper(x,h+.026,z,.035,.031,.025,0xf6df8d,FLOWERS,5);
    }
  }
  if(kind==='quay'){
    // Riveted dock railing, a warm weathered cap and a pair of cable runs.
    for(const x of [-3.65,-1.825,0,1.825,3.65]){
      box(x,.065,0,.269,.13,.293,shale);
      box(x,.568,0,.113,.986,.139,0x263f4c,METAL);
      box(x,1.034,0,.178,.114,.186,0x425f61,METAL);
      box(x,.799,0,.123,.066,.147,brass,METAL);
    }
    for(const y of [.302,.536,.77])box(0,y,0,7.32,.026,.03,0x7e8a89,METAL);
    box(0,1.096,0,7.524,.079,.197,teak,WOOD);
    for(const x of [-3.65,0,3.65])box(x,1.094,0,.048,.094,.219,bronze,METAL);
  }
  if(kind==='mast'){
    for(const a of [-1,1]){
      const x=a*.281;
      taper(x,.723,0,.219,1.446,.185,oak,WOOD,9);
      taper(x,1.471,0,.197,.058,.109,0x385561,METAL,9);
      for(const y of [.209,.881,1.322])trim(x,y,0,.224,deep);
    }
    box(0,1.113,-.189,.74,.165,.087,deep,METAL);
    taper(0,2.262,-.126,.084,3.688,.05,cream,METAL);
    for(const y of [1.878,2.964,3.809])trim(0,y,-.126,.085,bronze);
    lantern(0,4.09,-.126,.137);
    // Segmented circular flotation device hung from the cross-piece.
    const ring=new T.TorusGeometry(.347,.073,7,32);
    const start=pts.length/3;
    append(ring,0,.882,.244,1,1,1,red);
    for(let j=0;j<ring.attributes.uv.count;j++){
      if(Math.abs(Math.cos(ring.attributes.uv.getX(j)*Math.PI*4))<.42){
        const i=(j+start)*4;
        paint[i]=249;paint[i+1]=241;paint[i+2]=209;
      }
    }
    box(0,2.408,-.126,1.084,.668,.073,0x144258,METAL);
    for(const a of [-1,1]){
      box(0,2.408,-.126+a*.041,.973,.57,.011,0xffefcf);
      box(0,2.408,-.126+a*.049,.906,.501,.011,0x176180);
      for(let j=-1;j<=1;j++){
        const o=[0x7ac9bc,0xffdc7c,0xf3905b][j+1];
        box(.255*j,2.404,-.126+a*.056,.174,.175,.012,o,0,[0,0,Math.PI*.25]);
      }
      box(.274*a,3.345,-.126,.543,.494,.027,a>0?red:cream,FLAG);
    }
    box(0,3.615,-.126,1.118,.052,.054,bronze,METAL);
  }
  if(kind==='shelter'){
    // An open octagonal bandstand. The eaves, brackets, lantern and
    // rolled copper seams all belong to the same instanced component.
    const step=Math.PI/4;
    for(let j=0;j<8;j++){
      const a=step*j,x=2.7*Math.sin(a),z=2.7*Math.cos(a);
      plinth(x,z,.304,.454,stone);
      taper(x,1.682,z,.12,2.478,.087,iron,METAL,10);
      for(const y of [.516,.677,2.531,2.686,2.843])trim(x,y,z,.154,bronze);
      const X=2.7*Math.sin(a+step),Z=2.7*Math.cos(a+step);
      beam([x,2.842,z],[X,2.842,Z],.061,iron);
      beam([x,2.337,z],[x*.68+X*.32,2.854,z*.68+Z*.32],.063,copper);
      beam([X,2.337,Z],[x*.32+X*.68,2.854,z*.32+Z*.68],.063,copper);
      const A=q=>[Math.sin(a)*q,Math.cos(a)*q];
      const [sx,sz]=A(3.304),[tx,tz]=A(.83);
      beam([sx,3.102,sz],[tx,4.293,tz],.042,bronze);
    }
    taper(0,2.991,0,3.33,.17,3.31,iron,METAL);
    taper(0,3.098,0,3.37,.064,3.37,bronze,METAL);
    taper(0,3.692,0,3.32,1.149,.84,copper,METAL);
    taper(0,4.293,0,.879,.082,.9,bronze,METAL);
    taper(0,4.658,0,.626,.68,.559,iron,METAL);
    taper(0,4.701,0,.64,.365,.64,0xffdc79,GLOW);
    taper(0,5.198,0,.85,.471,.086,copper,METAL);
    taper(0,5.61,0,.088,.46,.026,brass,METAL);
    beam([0,2.5,0],[0,2.92,0],.04,bronze);
    lantern(0,2.206,0,.141);
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  geo.setAttribute('aInk',new T.Uint8BufferAttribute(paint,4,true));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeBoundingSphere();
  return geo;
}

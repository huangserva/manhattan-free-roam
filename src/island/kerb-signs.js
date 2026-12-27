// Small enamel notices on the existing crossing-wire posts. These are game
// scenery, not geocoded local rules. One buffer, shared with the street names.
export const notices=['parking','deliveries','share','standing'].map(k=>Symbol(k));
const W=.438,H=.79,offset=.091;

export function kerbNotice(x,z,ux,uz,d,key) {
  if(!(d>=8&&d<=29)||key%11>=7)return;
  const face=key>>>5,side=face&1?1:-1;
  // Angle the face into the traffic, never back into a window. A stagger
  // above eye height keeps the corner clear even on the narrowest curb.
  const a=.36+((key>>>12)%5)*.079,c=Math.cos(a)*side,s=Math.sin(a);
  const nx=c*uz-s*ux,nz=-c*ux-s*uz;
  const cx=x+ux*d,cz=z+uz*d,cy=2.711+((key>>>15)%7)*.041;
  return {cx,cz,x:cx+offset*nx,z:cz+offset*nz,y:cy,nx,nz,
    label:notices[(face>>>1)%notices.length]};
}

export function mountNotice(field,o) {
  if(o)field?.box('kerb notice',o.x,o.y-H/2,o.z,W,H,.028,Math.atan2(o.nx,o.nz));
}

export function bracket(part) {
  const zinc=[136,145,139],steel=[90,100,100];
  // No hidden full face below the lettering. Even a millimetre gap
  // against a second triangle can flicker when viewed down the curb.
  const x=W/2,y=H/2,z=offset-.012,f=offset+.012;
  part.quad([-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z],zinc,[0,0,-1]);
  for(const s of [-1,1]){
    part.quad([s*x,-y,z],[s*x,y,z],[s*x,y,f],[s*x,-y,f],zinc,[s,0,0]);
    part.quad([-x,s*y,z],[x,s*y,z],[x,s*y,f],[-x,s*y,f],zinc,[0,s,0]);
  }
  for(const y of [-.248,.248]){
    part.tube(0,0,y-.019,y+.019,.085,.085,steel,8);
    part.box(0,y-.012,.074,.33,.024,.016,zinc,0,true);
  }
  return part;
}

export function hangNotice(bin,part,atlas,o) {
  if(!o)return;
  bin.put(part,o.cx,o.y,o.cz,o.nz,-o.nx);
  bin.panel(bin.signs,o.x,o.y,o.z,o.nx,o.nz,W,H,atlas.cells.get(o.label));
}

// A portrait plate fits sideways in the middle of a single street-name cell.
// Keep a gutter on every side and turn only the UVs back on the sign mesh.
export function inkNotice(c,id,w,h) {
  const i=notices.indexOf(id);
  const paper='#f5f0e2',red='#a41d23',green='#125644',ink='#172626';
  const key=i===1||i===2?green:red;
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  const type=(word,y,size,color=ink)=>{
    c.fillStyle=color;c.font='900 '+size+'px Arial, sans-serif';
    c.fillText(word,27,y,49);
  };
  const circle=(x,y,r,color)=>{
    c.strokeStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
  };
  c.translate(w/2+49,h/2-27);c.rotate(Math.PI/2);
  rect(-6,-8,66,114,paper);
  c.lineWidth=1.3;c.strokeStyle=key;c.strokeRect(1.5,1.5,51,95);
  c.textAlign='center';
  if(i===2){
    rect(1,1,52,21,key);type('CYCLISTS',16,10,paper);
    c.lineWidth=2;
    circle(15,45,8,key);circle(40,45,8,key);
    c.beginPath();
    for(const [x,y] of [[15,45],[21,33],[35,33],[26,45],[15,45],[26,45],[20,30],[16,30],[22,30]])
      c.lineTo(x,y);
    c.moveTo(40,45);c.lineTo(33,27);c.lineTo(39,27);c.stroke();
    type('YIELD',69,14,key);type('TO',80,10,key);type('PEDS',93,13,key);
  }else{
    if(i===1){
      rect(1,1,52,21,key);type('LOADING',16,11,paper);
      type('20',45,24,key);type('MINUTE',56,10,key);type('LIMIT',66,10,key);
    }else{
      rect(1,1,52,30,key);type('NO',16,15,paper);type(i===0?'PARKING':'STANDING',27,10,paper);
      type('ANYTIME',46,11,key);
      c.lineWidth=1.7;circle(27,60,10,key);type('P',66,14,ink);
      c.beginPath();c.moveTo(20,53);c.lineTo(34,67);c.stroke();
    }
    rect(6,74,42,1,key);rect(9,84,36,3,key);
    for(const s of [-1,1]){
      c.fillStyle=key;c.beginPath();c.moveTo(27+s*22,85.5);
      c.lineTo(27+s*13,80);c.lineTo(27+s*13,91);c.fill();
    }
  }
  for(const y of [18,80])rect(26,y,2,2,'#7e8684');
  return [w/2-49,h/2-27,98,54];
}

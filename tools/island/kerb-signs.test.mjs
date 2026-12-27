import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SolidField} from '../../src/contacts.js';
import {kerbNotice,notices,mountNotice,hangNotice,inkNotice} from '../../src/island/kerb-signs.js';

test('enamel and metal share an upright, face traffic and stay above riders',()=>{
  const labels=new Set();
  for(let i=0;i<109;i++){
    const angle=i*.3,ux=Math.cos(angle),uz=Math.sin(angle);
    const seed=Math.imul(i,0x9e3779b1)>>>0,d=8+(i%32)*.5;
    const o=kerbNotice(4,-11,ux,uz,d,seed);
    if(!o)continue;
    labels.add(o.label);
    assert.ok(Math.abs(ux*o.nx+uz*o.nz)<.66&&ux*o.nx+uz*o.nz<-.34);
    const field=new SolidField(),atlas={cells:new Map([[o.label,17]])},seen=[];
    mountNotice(field,o);
    hangNotice({put(...args){seen.push(args);},panel(...args){seen.push(args);}},45,atlas,o);
    const [[part,X,Y,Z,u,v],[,x,y,z,nx,nz,w,h,cell]]=seen;
    assert.deepEqual([part,cell],[45,17]);
    assert.ok(Math.hypot(X-4-ux*d,Z+11-uz*d)<1e-6);
    assert.ok(Math.abs(nx*v+nz*(-u)+1)<1e-8);
    assert.ok(Math.abs(X+.091*nx-x)<1e-8&&Math.abs(Z+.091*nz-z)<1e-8&&Y===y);
    assert.ok(y-h/2>2.3);
    for(const a of [0,-1,1]){
      const bx=x+nz*w*a*.5,bz=z-nx*w*a*.5;
      assert.ok(Math.hypot(bx-X,bz-Z)<.26);
      assert.equal(field.query(bx,bz,y-h/2,y+h/2,.001)?.name,'kerb notice');
      assert.ok(!field.query(bx,bz,0,2.3,.36));
      assert.ok(!field.query(bx+nx*.044,bz+nz*.044,y-.2,y+.2,.001));
    }
  }
  assert.equal(labels.size,notices.length);
  for(const d of [0,7.5,29.5,NaN])assert.equal(kerbNotice(0,0,1,0,d,0),undefined);
});

test('all rotary plates use the same inner gutter and leave the other street names intact',()=>{
  for(const id of notices){
    const ctx=new Proxy({},{get(){return ()=>{};}});
    const [x,y,w,h]=inkNotice(ctx,id,256,60);
    assert.ok(x>=3&&y>=3&&x+w<=253&&y+h<=57);
    assert.ok(Math.abs(w/h-.782/.43)<.01);
  }
});

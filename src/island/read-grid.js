// The public GeoJSON-like documents stay editable. Packed districts keep
// their original order and data: only replace long, flat coordinate arrays
// by lengths followed by a stream of interleaved zigzag deltas.
export function walkGrid(map, read){
  for(const group of [map.buildings,map.roads,map.areas]){
    for(const row of group||[]){
      row.p=read(row.p,2);
      if(Array.isArray(row.o))row.o=row.o.map(p=>read(p,2));
    }
  }
  if(map.shore)map.shore=read(map.shore,2);
  if(map.trees)map.trees=read(map.trees,3);
}

export function readGrid(buffer) {
  const header=new DataView(buffer);
  if(header.getUint32(0)!==0x4d484731)throw Error('Unknown district encoding');
  const bytes=new Uint8Array(buffer);
  let offset=8+header.getUint32(4,true);
  const map=JSON.parse(new TextDecoder().decode(bytes.subarray(8,offset)));
  walkGrid(map,(count,cols)=>{
    if(Array.isArray(count))return count; // higher precision plug-in coordinates
    if(!Number.isInteger(count)||count<0||count%cols||count>bytes.length-offset)
      throw Error('Invalid district coordinates');
    const values=new Array(count);
    const prior=[0,0,0];
    for(let j=0;j<count;j++){
      let delta=0,shift=0,v;
      do{
        if(offset===bytes.length||shift>28)throw Error('Incomplete district');
        v=bytes[offset++];
        delta|=(v&127)<<shift;
        shift+=7;
      }while(v&128);
      const axis=j%cols;
      prior[axis]+=(delta>>>1)^-(delta&1);
      values[j]=prior[axis]/(axis===2?100:10);
    }
    return values;
  });
  if(offset!==bytes.length)throw Error('Unpaired district data');
  return map;
}

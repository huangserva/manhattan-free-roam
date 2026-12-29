// The model pack stores the exact full-detail collision samples next to
// a light render mesh. Float32 grid heights and Float64 pier positions
// keep the same precision as the original, including empty +/-Infinity.
export function writeSamples(state, grids) {
  const json = new TextEncoder().encode(JSON.stringify([state,
    Object.entries(grids).map(([key, a]) => [key, a.length, a.BYTES_PER_ELEMENT])]));
  let i = Math.ceil((8 + json.length) / 8) * 8;
  const data = new Uint8Array(i + Object.values(grids).reduce((k,a)=>k+a.byteLength,0));
  const view = new DataView(data.buffer);
  view.setUint32(0, 0x4e594331);
  view.setUint32(4, json.length, true);
  data.set(json, 8);
  for(const a of Object.values(grids)){
    data.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), i);
    i += a.byteLength;
  }
  return data;
}

export function readSamples(bytes) {
  const input = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if(input.getUint32(0)!==0x4e594331)throw Error('Unknown contact data');
  const length = input.getUint32(4, true);
  const [state, arrays] = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8+length)));
  let i = Math.ceil((8+length)/8)*8;
  for(const [key,count,size] of arrays){
    if(![4,8].includes(size)||count<0||!Number.isInteger(count)||i+count*size>bytes.byteLength)
      throw Error('Incomplete contact data');
    const T = size===8 ? Float64Array : Float32Array;
    state[key] = new T(bytes.buffer.slice(bytes.byteOffset+i,bytes.byteOffset+i+size*count));
    i += size*count;
  }
  if(i!==bytes.byteLength)throw Error('Invalid contact data');
  return state;
}

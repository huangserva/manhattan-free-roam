// Two layers of hand-cut colour over dark ink. The negative comes from
// a cyclist photographed in this world. Never request a device camera.
const inks={
  'perry-ink':[[20,36,55],[39,92,99],[119,156,143],[225,168,96],[184,62,41]],
  tribeca:[[37,32,45],[83,65,92],[157,123,123],[244,182,89],[187,53,50]],
  chelsea:[[26,26,59],[58,80,134],[111,154,188],[232,155,117],[212,65,56]],
  lincoln:[[24,34,47],[58,83,67],[169,165,95],[246,199,109],[202,67,48]],
  mile:[[37,27,47],[83,63,117],[181,129,152],[252,170,115],[211,65,85]]
};
const paper=[253,234,190];
const clamp=x=>Math.max(0,Math.min(1,x));

// Work at a coarser resolution than the final print. Keep ink on the
// dark side of edges so spokes, handlebars and eyebrows remain separate.
export function cutBlock(data,w,h,key,seed){
  const [black,deep,mid,gold,red]=inks[key]||inks['perry-ink'];
  const n=w*h,light=new Uint8Array(n),hist=new Uint32Array(256);
  for(let i=0,j=0;i<n;i++,j+=4){
    const y=(data[j]*55+data[j+1]*168+data[j+2]*33)>>8;
    light[i]=y;hist[y]++;
  }
  function tone(q){
    let count=0;
    for(let i=0;i<256;i++)if((count+=hist[i])>=q*n)return i;
    return 255;
  }
  // Different negatives for the tree canopy, night streets and open sky.
  const lo=tone(.022),hi=Math.max(lo+31,tone(.974));
  const grey=Math.max(lo+.2*(hi-lo),Math.min(lo+.71*(hi-lo),tone(.51)));
  const dark=.465/(grey-lo),bright=.535/(hi-grey);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const j=i*4,y0=light[i];
    const r=data[j],g=data[j+1],b=data[j+2];
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const grain=(seed>>>16)/65536-.5;
    const above=y>0?light[i-w]:y0,below=y+1<h?light[i+w]:y0;
    const l=x>0?light[i-1]:y0,u=x+1<w?light[i+1]:y0;
    const edge=(Math.max(l,u,above,below)-y0)/(hi-lo);
    const hatch=((x*2+y+(seed&1))%8===0);
    let v=(y0-grey)*(y0>grey?bright:dark)+.465;
    v+=grain*.064-(hatch?.046:0);
    const warm=r-b>Math.max(5,y0*.056)&&r>=g;
    const cyan=g-r>Math.max(4,y0*.12)&&b>r;
    const accent=r-g>Math.max(6,y0*.132)&&r>b;
    const dye=accent&&v<.562?red:warm?gold:mid;
    const plate=v<.17||edge>.346?black:
      v<.402?(accent?red:deep):v<.665?dye:
      v<.858?(cyan?mid:warm?gold:paper):paper;
    const tint=clamp((edge-.057)*2.7);
    const tooth=grain*12+(hatch&&v<.75?-7:0)+Math.max(-9,Math.min(9,(v-.5)*22));
    for(let c=0;c<3;c++){
      data[j+c]=plate[c]+(black[c]-plate[c])*tint+tooth;
    }
    data[j+3]=255;
  }
  return data;
}

export function paintRide(negative,site,make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})){
  const w=432,h=297,proof=make(w,h);
  const ctx=proof.getContext('2d',{alpha:false,willReadFrequently:true});
  ctx.drawImage(negative,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h);
  cutBlock(pixels.data,w,h,site.key,site.seed);
  ctx.putImageData(pixels,0,0);

  const page=make(768,528);
  const c=page.getContext('2d',{alpha:false});
  c.fillStyle='#fff1d2';c.fillRect(0,0,768,528);
  c.drawImage(proof,13,12,742,504);
  // A vermilion bicycle chop sits across the edge of each impression.
  c.translate(722,485);c.rotate(-.057);
  c.fillStyle='#fff1d2';c.fillRect(-31,-21,62,45);
  c.fillStyle='#bd3d26';c.fillRect(-29,-19,58,41);
  c.strokeStyle='#fff1d2';c.lineWidth=2.3;c.lineJoin=c.lineCap='round';
  for(const x of [-14,14]){
    c.beginPath();c.arc(x,5,9,0,2*Math.PI);c.stroke();
  }
  c.beginPath();
  for(const [x,y] of [[-9,-10],[-2,5],[-14,5],[-6,-5],[10,-5],[-2,5],[10,-5],[14,5],[8,-12],[16,-12]])c.lineTo(x,y);
  c.moveTo(-13,-11);c.lineTo(-6,-11);c.stroke();
  return page;
}

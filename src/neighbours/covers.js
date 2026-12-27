// Small illustrated covers printed once, beside the full-size folded
// newspaper. Each issue occupies 128 × 160 px, two shelves of eight.
const issues=[
  ['FACADES','#b23e28','#ffd8a5','Window seats'],
  ['Parks','#21443c','#d6bb55','Pocket trails'],
  ['SKYLINE','#295d76','#f4a558','East by dawn'],
  ['NOTES','#191e35','#ef7341','Late set'],
  ['HOUSE','#dbac6e','#823b27','Open Sundays'],
  ['Bloom','#852e49','#efa78e','Kitchen herbs'],
  ['NORTH','#59838e','#fcde9d','Above 125th'],
  ['BRASS','#12463c','#f6c14e','A new sound'],
  ['LOOK','#212735','#ad5044','Iron and light'],
  ['Root','#406332','#d8e588','The canopy'],
  ['DUSK','#8b3632','#e5ab53','Over the East'],
  ['TENOR','#45345b','#c0b6e7','Red eye'],
  ['HOME','#517488','#d0cfb2','West Village'],
  ['Field','#245254','#bbdbcf','October'],
  ['CABS','#efa12d','#27333e','City stories'],
  ['LOOP','#832e1d','#f2b35f','Vinyl shops']
];
export function smallCover(i){
  return [128*(i%8)+2,480+Math.floor(i/8)*160+2,124,156];
}

export function printCovers(c){
  function rect(x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h);}
  function disc(x,y,r,ink){c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  issues.forEach(([title,paper,colour,headline],i)=>{
    const [x,y]=smallCover(i),cream='#fff1cb',dark='#1c2022';
    const reverse=i===4||i===14;
    c.save();
    c.translate(x-2,y-2);
    c.beginPath();c.rect(0,0,128,160);c.clip();
    rect(0,0,128,160,paper);
    const n=i>>2;
    switch(i%4){
      case 0:{
        // Recessed arched window with contrasting architrave.
        const w=24+n*3;
        disc(64,78,w+5,colour);rect(59-w,77,2*w+10,42,colour);
        disc(64,78,w-3,dark);rect(67-w,77,2*w-6,36,dark);
        for(let j=-1;j<=1;j++)rect(63+j*12,55,2,59,colour);
        rect(67-w,87,2*w-6,3,colour);rect(20,117,88,5,cream);
        if(n%2)rect(49,82,14,27,cream);
        break;
      }
      case 1:
        for(let j=0;j<9;j++){
          const x=18+((j*29+n*13)%91),y=53+((j*17+n*6)%47);
          rect(x,y,1,128-y,colour);
          for(let i=0;i<5;i++){
            const a=i*1.257;
            disc(x+6*Math.sin(a),y+6*Math.cos(a),5,j%3?colour:cream);
          }
          disc(x,y,4,j%2?dark:paper);
        }
        break;
      case 2:
        disc(34+23*n,77,33,colour);
        for(let j=0;j<9;j++){
          const h=15+((j*37+n*21)%60);
          rect(j*15,128-h,14,h,dark);
          for(let y=123;y>131-h;y-=7)rect(4+j*15,y,6,2,y%3?colour:cream);
        }
        break;
      default:
        disc(64,81,43,dark);
        for(let i=0;i<6;i++){
          c.beginPath();c.arc(64,81,18+4*i,.6+n,4.84+n);
          c.strokeStyle=i%2?paper:colour;c.lineWidth=2;c.stroke();
        }
        disc(64,81,12,colour);disc(64,81,3,dark);
    }
    c.fillStyle=reverse?dark:cream;
    c.textAlign='center';c.font='bold 27px Georgia,serif';
    c.fillText(title,64,31,114);
    c.fillRect(10,37,108,1);
    c.font='bold 12px Arial,sans-serif';c.fillText(headline,64,148,111);
    c.restore();
  });
}

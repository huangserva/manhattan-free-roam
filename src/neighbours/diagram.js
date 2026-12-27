// Live score slip beside the street sign. Draw from the two moving
// pieces on the table so the booklet never predicts an unplayed reply.
const stamps={
  p:'M5 16L6 14Q9 13 9 10A3.6 3.6 0 1 1 13 10Q13 13 16 14L17 16Z',
  r:'M5 16V14L7 13V9L5 8V3H8V5H10V3H12V5H14V3H17V8L15 9V13L17 14V16Z',
  n:'M5 16Q5 13 10 9L6 10L4 8L9 4L9 1L12 3Q17 4 17 16ZM10 6L10.5 6',
  b:'M4 16Q4 14 10 12Q3 9 11 2L12 3L10 8L14 5Q18 10 12 12Q18 14 18 16Z',
  q:'M5 16L6 13L3 4L8 9L11 2L14 9L19 4L16 13L17 16Z',
  k:'M5 16L6 13Q0 5 9.9 8V6H7V4H9.9V1H12.1V4H15V6H12.1V8Q22 5 16 13L17 16Z'
};
const navy='#182e36',cream='#fff2ce';
export function scoreSlip(parent){
  let card,ctx,paths,previous;
  function tile(x,y,color){
    ctx.fillStyle=color;ctx.fillRect(x*22,(7-y)*22,22,22);
  }
  function draw(x,y,key,dark){
    ctx.save();ctx.translate(x*22,(7-y)*22+1);
    ctx.lineWidth=dark?.49:1.25;
    ctx.lineJoin='round';
    ctx.fillStyle=dark?navy:cream;ctx.strokeStyle=dark?cream:navy;
    ctx.fill(paths[key]);ctx.stroke(paths[key]);
    ctx.beginPath();ctx.moveTo(5,18);ctx.lineTo(17,18);
    ctx.lineWidth=1.8;ctx.strokeStyle=ctx.fillStyle;ctx.stroke();
    ctx.restore();
  }
  return m=>{
    if(!m||m.stage==='ready'){
      if(card)card.hidden=true;
      return;
    }
    if(!card){
      card=document.createElement('canvas');card.className='mh-study';
      card.width=392;card.height=428;
      ctx=card.getContext('2d');if(!ctx)return;
      paths=Object.fromEntries(Object.entries(stamps).map(([k,v])=>[k,new Path2D(v)]));
      parent.append(card);
    }
    if(!ctx)return;
    card.hidden=false;
    const {pawn:a,reply:b,stage}=m;
    const key=stage+' '+a.rank.toFixed(2)+' '+b.file.toFixed(2);
    if(previous===key)return;
    previous=key;
    const queen=b.id==='queen',over=stage==='mate'||stage==='miss';
    const score='1. f3  e5    2. '+(a.square==='g4'?'g4  ':'…')+(over?(queen?'Qh4#':'Nf6'):'');
    card.setAttribute('aria-label',score);
    ctx.setTransform(2,0,0,2,20,20);ctx.fillStyle='#f2e7c8';ctx.fillRect(-10,-10,196,214);
    for(let x=0;x<8;x++)for(let y=0;y<8;y++)tile(x,y,(x+y)%2?'#f5edda':'#8eaba2');
    if(a.square==='g4')tile(6,3,'#f3c760');
    if(over){
      tile(queen?3:6,7,'#f2cb77');
      tile(queen?7:5,queen?3:5,'#e9a545');
      if(queen)for(let j=0;j<3;j++)tile(4+j,j,j?'#ebae80':'#e77950');
    }
    for(let i=0;i<8;i++){
      draw(i,0,'rnbqkbnr'[i],false);
      if(i!==6)draw(i,i===5?2:1,'p',false);
      draw(i,i===4?4:6,'p',true);
      if(i!==(queen?3:6))draw(i,7,'rnbqkbnr'[i],true);
    }
    draw(a.file,a.rank,'p',false);draw(b.file,b.rank,queen?'q':'n',true);
    ctx.fillStyle=navy;ctx.font='bold 13px monospace';
    ctx.textAlign='center';ctx.fillText(score,88,195);
  };
}

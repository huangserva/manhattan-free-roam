import {L} from '../lang.js';
import {openMemento} from '../matinee/ticket.js';

// A municipal pool tag. Keep the original exposure intact, including
// whoever else was caught riding through the frame.
export function pass(page,stop,negative,stamps,sites){
  page.width=1280;page.height=984;
  const c=page.getContext('2d');
  const sky='#72ded8',paper='#fff4d7',blue='#123f75',ink='#152d4b',orange='#ea4c21';
  function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
  function circle(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  function text(x,y,font,fill,body,width,align='left'){
    c.fillStyle=fill;c.font=font;c.textAlign=align;c.fillText(body,x,y,width);
  }
  function wave(y,phase){
    c.beginPath();c.moveTo(-40,720);
    for(let x=-40;x<1332;x+=4)c.lineTo(x,y+Math.sin(phase+x*.019)*12);
    c.lineTo(1332,720);c.fill();
  }
  rect(0,0,1280,984,paper);
  rect(0,0,1280,123,blue);
  for(let x=64;x<=1250;x+=192){
    c.fillStyle=sky;c.beginPath();c.arc(x,114,53,Math.PI,2*Math.PI);
    c.arc(x,114,35,2*Math.PI,Math.PI,true);c.fill();
  }
  rect(0,101,1280,23,blue);
  text(63,52,'bold 28px monospace',paper,'M A N H A T T A N    /    O P E N   S T R E E T S',949);
  text(1217,52,'bold 28px monospace',sky,'Nº  '+String(stop.district.index+1).padStart(2,'0'),186,'right');
  rect(59,146,1162,588,ink);
  c.save();c.beginPath();c.rect(59,146,1162,588);c.clip();
  if(negative){
    // Photograph at 16:11. Never crop the rider or the top of the jet.
    c.fillStyle=blue;c.fillRect(59,146,1162,588);
    c.drawImage(negative,59,146,855,588);
    for(let j=0;j<12;j++)rect(919,150+49*j,5,30,paper);
  }else{
    rect(59,146,1162,588,sky);
    circle(575,712,484,paper);circle(575,712,439,orange);circle(575,712,387,sky);
    c.fillStyle=blue;wave(633,0);c.fillStyle=paper;wave(673,1);c.fillStyle=blue;wave(695,2);
    rect(914,146,307,588,blue);
    text(499,556,'italic 900 153px Georgia',blue,'Splash!',667,'center');
  }
  text(1066,219,'bold 20px monospace',paper,'S E A S O N',236,'center');
  text(1066,276,'bold 53px Georgia',paper,'PASS',234,'center');
  for(let i=0;i<sites.length;i++){
    const x=963+i%6*41,y=342+Math.floor(i/6)*48;
    const own=stamps.has(sites[i].id);
    circle(x,y,15.8,own?paper:sky);
    circle(x,y,12.6,own?orange:blue);
    if(own)circle(x,y,4,paper);
  }
  text(1066,686,'bold 39px monospace',paper,String(stamps.size).padStart(2,'0')+' / '+sites.length,245,'center');
  c.restore();
  text(61,849,'italic bold 98px Georgia',blue,stop.name,951);
  text(65,925,'bold 30px monospace',ink,stop.district.n.toUpperCase()+'   •   NEW YORK CITY',878);
  c.save();c.translate(1127,855);c.rotate(-.17);
  circle(0,0,92,orange);circle(0,0,85,paper);circle(0,0,82,orange);
  text(0,-11,'italic bold 37px Georgia',paper,'Stay',133,'center');
  text(0,43,'bold 47px Georgia',paper,'COOL',148,'center');
  c.restore();
  let v=712149;
  const rand=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<26000;i++){
    const x=rand()*1280,y=rand()*984;
    if(y>146&&y<734&&x>59&&x<914)continue;
    rect(x,y,1.6,1.6,rand()<.58?'#fff8de2c':'#17273b18');
  }
}

export function openPass(host,api,leave,direct){
  const run=api.spray;
  run.develop();
  const stop=run.last;
  if(!stop)return;
  const {district, name}=stop;
  const next=run.sites.find(s=>!run.stamps.has(s.id)&&s.district.index>district.index)||
    run.sites.find(s=>!run.stamps.has(s.id));
  const another=next||stop;
  const picture=!!run.image;
  const active=!api.book.task&&!api.route.active&&!api.trial&&!api.hunt;
  const title=next?L('街角的夏天','Summer on the block'):L('全岛通票','All-island pass');
  openMemento(host,run,leave,direct,{
    title,address:district.n.toUpperCase()+'   /   '+name.toUpperCase(),
    draw:sheet=>pass(sheet,stop,run.image,run.stamps,run.sites),
    alt:picture?L('你骑车穿过水拱的照片','Your bicycle under the spray'):L('拱门纪念票','A splash pass'),
    message:!next?L('“你真的把整座岛骑了一遍。最后这个章，得让我亲手给你盖。”','“You really did the whole island. Let me stamp that last one myself.”'):
      picture?L('“我听见铃声就赶紧转了两圈。瞧，你刚好从底下穿过去了。把这张留着，下一条街还有人等你。”','“I turned the wheel the moment I heard you. There you are! Keep the picture. Give my friends a ring on the next block.”'):
      L('“这次没有拍到。你的章还在，想再试一次就回来响铃。”','“I missed the picture! You still get a stamp. Ring again for another try.”'),
    by:L('收集了 '+run.shows+' / '+run.sites.length+' 枚印章','Stamps  ·  '+run.shows+' / '+run.sites.length),
    save:L('保存纪念票','Save pass'),prefix:'Manhattan-Spray-'+stop.id+'-',
    visit:active&&(()=>api.splash(another.id)),
    action:next?L('下一站 · '+next.district.zh,'Next · '+next.district.n):L('再骑一遍','Ride again')
  });
}

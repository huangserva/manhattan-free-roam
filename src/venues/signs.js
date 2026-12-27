// Small enamel signs drawn for the places in this game. Every silhouette is
// authored on an 80-unit grid and packed into the shop's existing atlas.
export function emblem(ctx,kind,ink){
  const c=ctx;
  c.save();
  c.scale(106/80,106/80);
  c.lineWidth=5;c.lineCap=c.lineJoin='round';
  c.strokeStyle=c.fillStyle=ink;
  const dot=(x,y,r,outline=false)=>{
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);
    if(outline)c.stroke();else c.fill();
  };
  const line=d=>c.stroke(new Path2D(d));
  const solid=d=>c.fill(new Path2D(d),'evenodd');
  switch(kind){
    case 'cafe':
      solid('M13 32 H56 Q60 58 35 58 Q13 58 13 32Z');
      line('M54 35 Q70 32 66 43 Q64 49 52 49 M13 63 H60 M28 24 C34 20 23 17 29 12 M42 24 C48 20 37 17 43 12');
      break;
    case 'florist':
      for(let i=0;i<6;i++){
        c.save();c.translate(40,29);c.rotate(Math.PI*i/3);
        dot(0,-12,8);c.restore();
      }
      line('M40 44 V68');
      solid('M40 64 Q20 64 18 48 Q38 48 40 64 M40 64 Q60 64 62 48 Q42 48 40 64');
      break;
    case 'bakery':
      c.save();c.translate(40,40);c.rotate(-.53);
      solid('M-31 0 C-31 -24 31 -24 31 0 Q31 13 19 13 H-19 Q-31 13 -31 0Z');
      c.globalCompositeOperation='destination-out';c.lineWidth=4;
      line('M-20 -17L-14 -4 M-6 -19L1 -5 M9 -19L16 -5');c.restore();
      break;
    case 'toys':
      solid('M32 33 Q34 14 62 13 Q64 37 42 46 L40 59 L31 67 L29 50 L12 48 L21 38 Z M42 29 A5 5 0 1 0 52 29 A5 5 0 1 0 42 29');
      line('M22 56 L15 63');
      break;
    case 'records':
      dot(40,40,26,true);
      dot(40,40,18,true);
      dot(40,40,8);
      break;
    case 'pharmacy':
      solid('M31 13 H49 V31 H67 V49 H49 V67 H31 V49 H13 V31 H31Z');
      break;
    case 'books':
      solid('M12 19 Q24 16 37 24 V61 Q26 54 12 56 Z M68 19 Q56 16 43 24 V61 Q54 54 68 56Z');
      break;
    case 'photo':
      solid('M13 26 H26 L30 18 H49 L54 26 H67 V61 H13 Z M25 43 A15 15 0 1 0 55 43 A15 15 0 1 0 25 43');
      dot(40,43,9);break;
    case 'garage':
      solid('M41 36 C36 21 49 10 61 15 L51 25 L59 33 L69 23 C73 38 60 47 49 44 L29 65 Q16 70 14 56 Z M21 58 A4 4 0 1 0 29 58 A4 4 0 1 0 21 58');
      break;
    case 'bikes':
      c.lineWidth=4;
      dot(21,50,12,true);dot(59,50,12,true);
      line('M21 50 L31 31 L52 31 L38 50 H21 M38 50 L28 23 M23 23 H33 M59 50 L49 19 H59');
      break;
    case 'gallery':
      line('M14 18 H66 V62 H14Z');
      solid('M19 55L30 41L37 48L48 32L61 55Z');dot(28,31,5);break;
    case 'theatre':
      solid('M14 19 H66 V60 H51 Q49 42 61 40 Q47 37 43 25 H37 Q33 37 19 40 Q31 42 29 60 H14Z');
      line('M11 65 H69');dot(40,44,5);
      break;
    case 'diner':
      solid('M13 33 C14 9 66 9 67 33 Z M13 49 H67 Q67 62 55 62 H25 Q13 62 13 49Z');
      line('M13 41 H30 L39 44 L48 41 H67');break;
    case 'music':
      solid('M26 21 L60 13 V51 H54 V28 L32 33 V56 H26Z');
      dot(22,56,10);dot(50,51,10);break;
  }
  c.restore();
}

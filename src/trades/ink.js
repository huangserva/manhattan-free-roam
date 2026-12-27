// Flat inks and cut-paper silhouettes on a 480 × 240 counter print.
// All path data and text here come from fixed artwork or the round's numbers.
// Place names are rendered separately with textContent in the dialog.
export const ink='#132932', pine='#175653', blue='#39798a', paper='#fff0ca', gold='#ffc265',
  red='#c54534', coral='#f67c56', dark='#0b1e28', mint='#92d4b2', buff='#dfb37a',
  slate='#29505a', soft='#f9dca5', aqua='#55b6ad', brown='#68372d';
export const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export const rect=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
export const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
export const oval=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
export const cut=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>';
export const line=(d,c,w=2)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
export const ring=(x,y,r,c,w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
export const group=(what,attrs)=>'<g '+attrs+'>'+what+'</g>';
export const at=(x,y,what,k=1)=>group(what,'transform="translate('+x+' '+y+') scale('+k+')"');
export const turn=(degrees,what)=>group(what,'transform="rotate('+degrees+')"');
export const shade=(alpha,what)=>group(what,'opacity="'+alpha+'"');
export const text=(x,y,v,c=paper,size=20,f='sans')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-size="'+size+'" class="shop-ink-'+f+'">'+v+'</text>';
export const hit=(i,x,y,w,h)=>group(rect(x,y,w,h,'transparent'),'data-press="'+i+'"');
export const twinkle=(x,y,r=8,c=gold)=>at(x,y,cut('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10',c),r/10);
export const check=(x,y,r=13)=>at(x,y,dot(0,0,13,mint)+line('M-6 0l4 4 8-9',dark,3),r/13);
export const patch=(x,y,v,active=false,c=gold)=>at(x,y,dot(0,0,15,active?c:paper)+text(0,7,v,ink,19,'number'));
export const rays=(x,y,c,n=38)=>at(x,y,repeat(n,i=>turn(i*360/n,cut('M0 0L-19 -600H19Z',c))));
export const tiles=(w,h,c)=>repeat(Math.ceil(240/h),i=>repeat(Math.ceil(480/w)+1,j=>
  rect((j-i%2*.5)*w,i*h,w-2,h-2,c,2)));
export const stars=(n=13,c=paper)=>repeat(n,i=>twinkle((67*i+36)%461+10,(31*i+13)%187+15,3+((73*i+1)%7),c));
export const label=(x,y,v,c=ink,w=95,h=32)=>rect(x-w/2,y-h/2,w,h,c,4)+text(x,y+7,v,paper,19,'number');
export const star=(x,y,r,c=gold)=>at(x,y,cut('M0 -10L3 -3.4L9.5 -3L4.4 1.9L5.8 8L0 5L-5.8 8L-4.4 1.9L-9.5 -3L-3 -3.4Z',c),r/10);
export const city=(x,y,c,win,tall=1)=>{
  const strip=repeat(16,i=>{
    const height=(14+(i*7+9)%6*10)*tall;
    return at(i*30,0,rect(0,-height,31,height,c)+
      (i%4===1?rect(3,-height-8,25,9,c)+rect(9,-height-14,12,7,c)+rect(14,-height-31,2,19,c):'')+
      repeat(Math.floor(height/10),j=>repeat(3,k=>(i+j*5+k*11)%4<=1?rect(4+k*9,-height+4+j*10,4,5,win):'')));
  });
  return at(x,y,strip);
};

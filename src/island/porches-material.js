import {CanvasTexture} from 'three';

// Painted details, 512 x 256 for every townhouse on the island combined.
// Frames, lintels, knobs, lights, sashes, treads and rails remain real 3D.
export function porchAtlas(){
  const cv=document.createElement('canvas');
  cv.width=512;cv.height=256;
  const c=cv.getContext('2d');
  let s=8973;
  function random(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;}
  function rectangle(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function oval(x,y,w,h,angle,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
  }
  function panel(x,y,w,h){
    rectangle(x,y,w,h,'#63584f');
    for(let i=0;i<5;i++){
      rectangle(x+i,y+i,w-2*i,h-2*i,['#675945','#fbe4bd','#6a5d4f','#8c735c','#d4c2ad'][i]);
      rectangle(x+i,y+i,w-2*i,1,['#725d43','#564937','#514438','#b19073','#8f785c'][i]);
    }
    rectangle(x+5,y+5,w-10,h-10,'#958777');
    rectangle(x+6,y+6,w-12,h-12,'#d9d0bf');
  }
  rectangle(0,0,320,48,'#100e10');
  c.fillStyle='#f6dfa0';c.font='bold 35px Georgia, serif';
  c.textAlign='center';c.textBaseline='middle';
  for(let j=0;j<=9;j++)c.fillText(String(j),j*32+16,24,27);
  for(let j=0;j<3;j++){
    c.save();c.translate(j*128,48);
    rectangle(0,0,128,208,'#292725');
    rectangle(4,4,120,200,'#cfc6bc');
    if(j===0){
      for(const x of [11,68]){
        panel(x,10,49,81);panel(x,112,49,34);panel(x,153,49,42);
      }
    }else if(j===1){
      panel(11,11,106,80);panel(11,111,106,83);
      oval(64,51,26,31,0,'#524633');
      oval(64,51,24,29,0,'#eedbc3');
      oval(64,51,20,26,0,'#887462');
      oval(64,51,19,24,0,'#c7b6a5');
    }else{
      for(const x of [11,68]){
        panel(x,10,49,33);panel(x,50,49,43);panel(x,111,49,82);
      }
    }
    for(let i=0;i<128;i++)rectangle(i,4,.73,200,random()<.5?'#382c2417':'#efd4a616');
    c.restore();
  }
  // A mixed wreath of pine needles, berry clusters and a tied red bow.
  for(let i=0;i<490;i++){
    const t=2.4*i,r=43+random()*17-8;
    const x=447+r*Math.cos(t),y=64+r*Math.sin(t);
    oval(x,y,2.5,10,t+random()-.5,['#224631','#53714a','#29503c','#103a31'][i%4]);
  }
  for(let i=0;i<17;i++){
    const t=i*2.4,r=43+random()*13-6;
    const x=447+r*Math.cos(t),y=64+r*Math.sin(t);
    for(let j=0;j<3;j++){
      const X=x+Math.cos(j*2.09)*3.7,Y=y+Math.sin(j*2.09)*3.7;
      oval(X,Y,3.5,3.5,0,i%4?'#af3324':'#d69432');
      oval(X-1,Y-1.4,1,1,0,'#ffe997');
    }
  }
  for(const sign of [-1,1]){
    oval(447+sign*10,17,15,8,-sign*.38,'#842016');
    oval(447+sign*9,17,13,6,-sign*.38,'#d74828');
    oval(447+sign*8,26,4,15,-sign*.57,'#bc2a19');
  }
  oval(447,19,6,6,0,'#a82916');
  for(let j=0;j<4;j++){
    const x=416+(j%2)*64,y=160+(j>>1)*64;
    for(let i=0;i<7;i++){
      const t=i*2.399,r=Math.sqrt(i+1)*6;
      const X=x+Math.cos(t)*r,Y=y+Math.sin(t)*r;
      for(let k=0;k<6;k++){
        const u=Math.PI*k/3;
        oval(X+Math.cos(u)*5,Y+Math.sin(u)*5,5.5,3.3,u,
          ['#eb6753','#f5dca3','#d3492c','#efab97'][j]);
      }
      oval(X,Y,2.5,2.5,0,'#ffcd65');
    }
  }
  // Foliage silhouette for folded sprays in window boxes.
  rectangle(351,13,2,35,'#9ba996');
  oval(352,9,5,9,0,'#a2b899');
  for(let i=0;i<5;i++)for(const side of [-1,1]){
    const y=13+i*6,r=8+i*1.35;
    oval(352+side*r,y,r+1.3,4.1,.33*side,i%2?'#dbe5df':'#ffffff');
  }
  const atlas=new CanvasTexture(cv);
  atlas.flipY=false;atlas.anisotropy=2;
  return atlas;
}


export const porchSurface=`
      else if(id==10. || id==16. || id==15.){
        vec2 metres=vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
        float blot=vnoise(metres*2.6);
        col*=.896+.17*blot+.048*hash21(floor(metres*94.));
        if(id!=15.){
          vec2 st=metres/(id==16.?vec2(.231,.089):vec2(.988,.403));
          st.x+=.5*mod(floor(st.y),2.);
          vec2 d=abs(fract(st)-.5);
          vec2 w=fwidth(st);
          float scale=1.-smoothstep(.052,.51,max(w.x,w.y));
          vec2 mortar=smoothstep(vec2(.478)-w,vec2(.49)+w,d);
          col*=.881+.201*hash21(floor(st));
          col*=1.-.36*max(mortar.x,mortar.y)*scale;
          col+=light*.076*scale*line(d.y-.442,.003,.017);
          col*=.72+.28*smoothstep(0.,.24,q.y);
          col*=.71+.29*smoothstep(0.,.13,1.-q.y);
        }
      }else if(id==11.){
        vec2 offset=clamp(vec2(-dot(v.xz,vec2(n.z,-n.x)),v.y)/facing,-2.,2.);
        vec2 uv=.71*p+.5+offset*.169+.104*(dye.xy-.5);
        float lit=step(.41,dye.b);
        float art=dye.x<.54?0.:3.;
        vec3 wall=display(uv,art).rgb;
        vec3 gold=vec3(1.,.66,.368);
        float lampD=length((uv-vec2(.31+.41*dye.y,.57))*vec2(1.,1.21));
        float bulb=1.-smoothstep(.03,.061,lampD);
        vec3 room=wall*(.41+.39*dye.b+.29*uNight)*(.64+.29*lit);
        room+=lit*gold*(bulb*.82+.43*exp(-lampD*8.));
        float u=abs(p.x+offset.x*.043);
        float ripple=.66+.26*sin(u*118.)+.049*sin(u*25.);
        float edge=.18+dye.g*.25-.71*(q.y-.6)*(q.y-.6);
        float hem=.126+.105*dye.x;
        float closed=step(.91,dye.r);
        float folds=max(smoothstep(edge-.015,edge+.013,u),closed);
        vec3 drape=mix(vec3(.43,.313,.223),vec3(.776,.653,.491),dye.z);
        room=mix(room,drape*ripple*(.22+.43*lit),folds*.948);
        if(q.y<hem)room=mix(room,vec3(.32,.26,.187),.86);
        vec3 mir=reflect(-v,n);
        float city=hash21(floor(vec2(mir.x+mir.z,mir.y)*vec2(24.,27.)));
        vec3 sky=mix(vec3(.52,.66,.82),vec3(.064,.112,.217),uNight);
        vec3 refl=sky*(.26+.31*city+.38*smoothstep(-.18,.66,mir.y));
        refl+=gold*step(.897,city)*uNight*.41;
        col=mix(room,refl,.161+.69*pow(1.-facing,2.9));
        col*=.52+.48*smoothstep(.0,.185,.5-max(abs(p.x),abs(p.y)));
      }else if(id==12.){
        // Wrought-iron bars, collars and diamond finials. Cut the holes
        // rather than using a transparent surface with a sorting order.
        float x=abs(fract(q.x*8.)-.5);
        float thick=.071+.068*(1.-smoothstep(.01,.028,abs(q.y-.166)));
        float leaf=x+4.38*abs(q.y-.074);
        if(x>thick&&leaf>.268)discard;
        col*=.65+1.06*smoothstep(.03,.072,x);
        if(leaf<.24)col+=vec3(.12,.064,.022);
      }else if(id==13.){
        // Fictitious enamel house numbers, one glyph per half.
        float d=floor(dye.r*255.+.5);
        float digit=q.x<.5?floor(d*.1):mod(d,10.);
        vec2 uv=vec2((digit+fract(q.x*2.))*32.,48.*q.y);
        col=texture2D(uPorch,uv/vec2(512.,256.)).rgb*(.92+.26*uNight);
        if(max(abs(p.x),abs(p.y))>.466)col=vec3(.782,.549,.285);
      }else if(id==17. || id==14.){
        vec2 uv=vec2(384.,0.)+q*128.;
        if(id==14.){
          vec2 sprite=floor(dye.rg*255.+.5);
          uv=dye.b>.01?vec2(320.,0.)+vec2(64.,48.)*q:
                vec2(384.,128.)+64.*(sprite+q);
        }
        vec4 decal=texture2D(uPorch,uv/vec2(512.,256.));
        if(decal.a<.38)discard;
        col=decal.rgb*(.15+light+.22*uNight);
        if(id==14. && dye.b>.01)col*=dye;
      }else if(id==19.){
        float type=mod(floor(dye.g*255.+.5),3.);
        vec2 uv=vec2(128.*type,48.)+clamp(q,.008,.992)*vec2(128.,208.);
        vec3 lacquer=texture2D(uPorch,uv/vec2(512.,256.)).rgb;
        col*=.26+1.13*lacquer;
        col+=vec3(.048,.041,.028)*(1.-facing)*lacquer+.04*uNight*dye;

      }
`;

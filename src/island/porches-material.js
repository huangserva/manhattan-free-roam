import {CanvasTexture} from 'three';
import {enamel} from './hanging-signs.js';
import {bayView} from './bay-glass.js';
import {leafUV} from './entry-panels.js';

// One shared 512 px sheet for houses and all eight shop trades.
// Frames, lintels, knobs, lights, sashes, treads and rails remain real 3D.
export function porchAtlas(){
  const cv=document.createElement('canvas');
  cv.width=cv.height=512;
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
  enamel(c);
  const atlas=new CanvasTexture(cv);
  atlas.flipY=false;atlas.anisotropy=2;
  return atlas;
}


export const porchSurface=`
      else if(id==10. || id==16. || id==15.){
        if(id==16.){
          float course=floor(q.x*.5+.1);
          p.x-=course*2.;
          col=light*wornHouse(dye,wp,n,dist,course);
        }else col=light*wornWall(dye,wp,n,dist,false,id==10.||q.x>3.5);
        if(id!=15.){
          col*=.68+.32*smoothstep(0.,.082,q.y);
          col*=.84+.16*smoothstep(.0,.081,.5-abs(p.x));
        }else if(q.x>1.5&&q.x<3.5){
          // Shadow under the lip and at the contact with the rail.
          col*=.63+.37*smoothstep(.0,.39,q.y);
          col*=.74+.26*smoothstep(.0,.18,.5-abs(q.x-2.5));
        }
      }else if(id==11.){
        float lit=smoothstep(.34,.55,dye.b);
        float nearPane=1.-smoothstep(15.,37.,dist);
        float back=floor(min(dye.y*6.,5.99));
        float frontTile=floor(min(dye.r*6.,5.99));
        ${bayView}
        if(frontTile==5.||frontTile==4.)lit=max(lit,smoothstep(.22,.361,dye.b));
        vec3 furn=mix(wall,decor.rgb,decor.a);
        // Soft bounced daylight reaches the furniture under the window,
        // while the bookshelf on the back wall stays in half shadow.
        float daylight=.54+.61*dye.b;
        vec3 day=furn*vec3(.433,.447,.506)*daylight;
        vec2 pool=board-vec2(.28+.46*dye.x,.611);
        float lobby=1.-smoothstep(.11,.482,length(pool*vec2(1.,.77)));
        float reading=step(.697,dye.b)*lobby*visible;
        day*=.93+.36*decor.a+.15*smoothstep(.24,.81,q.y);
        day+=vec3(.313,.162,.057)*reading*(.25+furn);
        vec3 evening=furn*vec3(1.08,.889,.673)*lit+vec3(.029,.034,.052);
        vec3 room=mix(day,evening,uNight);
        room+=max(vec3(0.),furn-.731)*vec3(.81,.62,.29)*lit;
        if(frontTile==4.||frontTile==5.){
          vec2 lamp=board-(frontTile==4.?vec2(.57,.548):vec2(.36,.23));
          float glow=1.-smoothstep(.051,.314,length(lamp));
          room+=vec3(.53,.287,.098)*glow*visible*lit*(.74+.48*uNight);
        }
        // Linen curtains, slatted blinds and lowered shades move in front
        // of the furniture. Derivatives keep slats from buzzing in motion.
        float rail=.5+drape.y;
        float tie=1.-smoothstep(.0,.295,abs(rail-.634));
        float swing=sin(.97*uTime+31.*dye.y)*.007*nearPane*(1.-tie)*step(.61,dye.x);
        float u=abs(drape.x+(dye.b-.5)*.082+swing);
        float ripple=.834+(.158*sin(u*103.)+.074*sin(u*26.))*(1.-smoothstep(.008,.033,aa));
        float edge=.147+dye.g*.253+.144*tie-.123*(rail-.55)*(rail-.55);
        float hem=.04+.22*dye.x;
        float folds=max(smoothstep(edge-.015,edge+.013,u),step(.933,dye.r));
        vec3 linen=mix(vec3(.44,.354,.258),vec3(.827,.794,.683),dye.z);
        linen*=mix(vec3(1.),vec3(.58,.786,.87),step(.723,dye.x));
        linen*=(.49+.47*lit*uNight-.31*(1.-lit)*uNight)*(.845+.173*rail+.21*dye.r);
        if(dye.g<.253){
          float y=rail;
          float blade=sin(y*197.)*(1.-smoothstep(.008,.03,aa));
          float louver=smoothstep(.012,.025,.24+.72*dye.b-y);
          float cord=1.-.33*line(abs(drape.x)-.329,.002,aa);
          room=mix(room,linen*(.77+.22*blade)*cord,louver*.94);
        }else{
          room=mix(room,linen*ripple,folds*.84);
          room=mix(room,linen*.92,smoothstep(-aa,aa,hem-rail));
          float tape=folds*line(rail-.632,.013,aa);
          room=mix(room,linen*vec3(.94,.72,.45),tape*nearPane);
        }
        // Two independent sashes, slightly bowed. Fix small variations to
        // the glass, so sliding past the pane never moves the window frame.
        vec2 bow=vec2(.5-fract(q.x+.053*dye.x),.5-fract(q.y*2.+.027));
        vec2 bend=nearPane*(.017*bow+.012*(dye.rb-.5)*sign(q.y-.516));
        vec3 glass=normalize(n+vec3(n.z*bend.x,bend.y,-n.x*bend.x));
        vec3 mir=reflect(-v,glass);
        vec3 sky=mix(vec3(.52,.66,.82),vec3(.064,.112,.217),uNight);
        vec3 refl=opposite(wp,mir,sky,dist);
        float reflectivity=mix(.168+.226*dye.r,.107,uNight)+.57*pow(1.-facing,2.137);
        float recess=.5-max(abs(p.x+.034*offset.x),abs(p.y+.019*offset.y));
        room*=.541+.459*smoothstep(-.056,.075,recess);
        float seal=1.-smoothstep(.011,.032,abs(q.y-.516));
        col=mix(room,refl*vec3(.965,1.,1.036),reflectivity);
        col*=.57+.43*smoothstep(.0,.086,.5-max(abs(p.x),abs(p.y)));
        col*=1.-.23*seal*nearPane;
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
        // Separate continuous UVs keep the mip level stable at the
        // midpoint, where two non-adjacent atlas digits meet.
        vec2 digits=vec2(floor(d*.1),mod(d,10.));
        vec2 u=(digits+clamp(vec2(2.*q.x,2.*q.x-1.),.04,.96))*.0625;
        float row=q.y*.09375;
        vec3 left=texture2D(uPorch,vec2(u.x,row)).rgb;
        vec3 right=texture2D(uPorch,vec2(u.y,row)).rgb;
        col=mix(left,right,step(.5,q.x))*(.94+.25*uNight);
        float bead=min(1.52*(.5-abs(p.x)),.5-abs(p.y));
        vec3 gold=vec3(.925,.715,.393)*(.63+.54*q.y);
        col=mix(col,gold,1.-smoothstep(.036,.036+aa,bead));
      }else if(id==17. || id==14.){
        vec2 uv=vec2(384.,0.)+q*128.;
        if(id==14.){
          vec2 sprite=floor(dye.rg*255.+.5);
          uv=dye.b>.01?vec2(320.,0.)+vec2(64.,48.)*q:
                vec2(384.,128.)+64.*(sprite+q);
        }
        vec4 decal=texture2D(uPorch,uv/512.);
        if(decal.a<.38)discard;
        col=decal.rgb*(.15+light+.22*uNight);
        if(id==14. && dye.b>.01)col*=dye;
      }else if(id==19.){
        float part=2.*floor(q.x*.5+.25);
        q.x-=part;p=q-.5;
        float fine=1.-smoothstep(.016,.058,aa);
        vec2 gap=.5-abs(p);
        if(part==${leafUV.wood}.){
          // Vertical oak boards. Cross rails under the latch and above
          // the threshold turn the grain through a quarter turn.
          float crossRail=max(step(.91,q.y),1.-smoothstep(.051,.062,abs(q.y-.573)));
          vec2 grain=mix(q,q.yx,crossRail)*vec2(63.,3.);
          grain.x+=.44*sin(8.*grain.y+.25*grain.x);
          float oak=vnoise(grain)-.5;
          float streak=sin(grain.x*4.1+5.*oak);
          float shade=smoothstep(.0,.079,min(gap.x,1.43*gap.y));
          col*=(.885+.273*shade)*(1.+.17*oak+.034*streak*fine);
          col+=vec3(.049,.043,.039)*shade*(1.27-facing);
          col*=1.-.17*line(abs(q.y-.573)-.056,.0017,aa)*fine;
        }else if(part==${leafUV.brass}.){
          float polish=.52+.36*smoothstep(.0,.64,q.y)+.17*cos(q.x*8.+2.*facing);
          float wear=vnoise(q*vec2(8.,1.5));
          float rim=line(min(gap.x*9.,gap.y)-.093,.014,aa);
          vec2 hole=(abs(p)-vec2(.468,.277))*vec2(8.,1.);
          float pin=1.-smoothstep(.034,.062+aa,length(hole));
          col=dye*(light+.172)*(.82*polish+.39*wear+.31*rim-.62*pin*fine);
        }else if(part==${leafUV.transom}.||part==${leafUV.roundel}.){
          // Amber margin lights. The two upright timber bars and the
          // enamel numerals are separate pieces fixed in front.
          float margin=min(gap.x*3.42,gap.y);
          float band=line(margin-.133,.022,aa);
          vec2 centre=vec2((abs(p.x)-.337)*3.54,p.y);
          float shape=part==${leafUV.roundel}.?length(centre):abs(centre.x)+abs(centre.y);
          float cut=max(band,line(shape-.321,.021,aa));
          float facet=sin(q.x*108.)*fine;
          col=dye*(.52+.27*q.y+.035*facet+.59*uNight);
          col*=.67+.33*smoothstep(.0,.17,margin);
          col*=1.-.66*cut*(.22+.78*fine);
        }else if(part==${leafUV.mat}.){
          vec2 r=abs(p)*vec2(3.16,1.);
          float edge=min(1.58-r.x,.5-r.y);
          float frame=max(line(edge-.088,.022,aa*.4),.76*line(edge-.147,.011,aa*.4));
          float braid=hash21(floor(q*vec2(142.,48.)));
          float mark=line(r.x*.63+r.y-.229,.019,aa);
          col*=.89+.26*braid*fine;
          float thread=1.-smoothstep(.042,.126,aa);
          col=mix(col,light*vec3(.755,.586,.364),.61*max(frame,mark)*thread);
          col*=.48+.52*smoothstep(.0,.062,edge);
          col=mix(col,light*vec3(.81,.876,.939),uSnow*.53);
        }else{
          float type=mod(floor(dye.g*255.+.5),3.);
          vec2 uv=vec2(128.*type,48.)+clamp(q,.008,.992)*vec2(128.,208.);
          vec3 lacquer=texture2D(uPorch,uv/512.).rgb;
          col*=.26+1.13*lacquer;
          col+=vec3(.048,.041,.028)*(1.-facing)*lacquer+.04*uNight*dye;
        }
      }
`;

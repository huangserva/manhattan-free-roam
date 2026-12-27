import {print} from './printshop.js';
const walnut=0x542e1c,orange=0xf09743,brass=0xb9833b,book=[0x883828,0x174436,0x9e5832,0x264563,0xd1a168,0x411e26,0x796248,0x785241,0x402424];
function pendant(b,l,x,z,y,k){
  b.tube(x,3.514,z,x,y+.11,z,.014,0x372d26);
  b.tube(x,y,z,x,y+.222,z,.221,brass,.055,.39,10,.36);
  b.tube(x,y-.027,z,x,y+.014,z,.219,0xffcc83,.706);
  b.orb(x,y-.069,z,.107,.108,.107,0xffdb90,.824,0,8);
  l.dot(x,y-.095,z+.11,.418,.56);
}
function books(f,x,y,z,w,rng){
  const n=Math.max(2,Math.round(w/.106)),a=w/n;
  for(let i=0;i<n;i++){
    const u=x-w*.5+(i+.5)*a,h=.226+rng()*.142;
    f.box(u,y+h*.5,z,a-.01,h,.192,book[Math.floor(rng()*book.length)],.143,.028);
    if(i%3!==0){
      f.box(u,y+h*.72,z+.097,a*.81,.015,.005,0xd3ab64,.078,.27);
      f.box(u,y+.046,z+.097,a*.94,.006,.005,0xd3ab64,.078,.244);
    }else f.box(u,y+h*.625,z+.101,a*.608,.055,.006,0xcebd9e,.04,.117);
  }
}
function flowers(f,x,y,z,w,rng){
  for(let j=0;j<4;j++){
    const u=x+(j-1.5)*w*.221;
    f.tube(u,y,z,u,y+.37,z,.145,j%2?0xa05634:0x52615c,.051,.13,8,1.41);
    for(let k=0;k<11;k++){
      const dx=u+(rng()-.5)*.48,dz=z+(rng()-.5)*.38,dy=y+.434+rng()*.385;
      f.tube(u,y+.261,z,dx,dy,dz,.022,0x203f26,0,0,4);
      f.orb(dx,dy,dz,.106,.107,.091,k%2?0x294c2b:j%2?0xad2326:0xfce2a3,.098,0,5);
    }
  }
}
// The framed map, brass drawers and sorting slots fit into the shelving.
function stationer({b,f,root,kit,w,rear}){
  const deep=rear+.22,fern=0x183b38,oak=0x59331c,ivory=0xd3b386;
  const face=deep+.144;
  b.box(0,1.734,deep,w-.48,3.201,.223,fern,-4);
  b.box(0,1.814,face,2.605,1.562,.052,0x19120c,.01);
  print(kit,root,'postal-plate',0,1.814,face+.03,2.493,1.48,0,.061,[1280,760]);
  for(const d of [-1,1]){
    f.box(d*1.28,1.814,face+.035,.069,1.613,.078,brass,.065,.43);
    f.box(0,1.814+d*.771,face+.033,2.54,.061,.079,brass,.065,.43);
    f.box(d*1.35,1.812,face,.082,2.921,.111,oak,-4);
    for(let col=0;col<5;col++){
      const x=d*(1.792+col*.753);
      b.box(x,1.98,deep+.163,.707,1.904,.136,0x2c1710,-4);
      for(let j=0;j<6;j++){
        const y=1.07+j*.31;
        f.box(x,y,deep+.301,.727,.037,.232,oak,-4);
        f.box(x,y+.033,deep+.408,.675,.036,.026,brass,.045,.32);
        const pile=(col*7+j*5+(d>0?1:0))%9;
        if(pile>=7)continue;
        const offset=(pile%3-1)*.061;
        f.box(x+offset,y+.106,deep+.29,.422,.162,.166,pile%2?ivory:0xad845c,.021);
        f.box(x+offset,y+.108,deep+.298,.041,.168,.169,pile%3?0x7d2422:fern,.086);
      }
      for(let j=0;j<3;j++){
        const y=.331+j*.244;
        f.box(x,y,deep+.263,.692,.219,.208,oak,-4);
        f.box(x,y,deep+.379,.211,.086,.032,brass,.061,.44);
        f.box(x,y,deep+.398,.15,.042,.011,ivory,.076);
      }
    }
  }
  for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
    const x=i*.504,y=.331+j*.244;
    f.box(x,y,deep+.263,.483,.219,.208,oak,-4);
    f.box(x,y,deep+.38,.119,.034,.026,brass,.102,.391);
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*.843;
    f.tube(x,2.762,deep+.149,x,2.762,deep+.505,.022,brass,.081,.534);
    f.tube(x-.311,2.762,deep+.51,x+.311,2.762,deep+.51,.053,brass,.07,.39,10);
    f.box(x,2.719,deep+.51,.546,.022,.047,0xffca72,.724);
  }
  // Stacked portfolios, red ribbon, seal and ink. All items stay on the desk.
  for(let k=0;k<5;k++)f.box(-.647,.802+.025*k,-2.717,.416,.025,.281,k%2?0xb88956:0xad9168,.013,.022,.072);
  f.box(-.647,.914,-2.717,.053,.007,.292,0x7f1819,.091,.038,.072);
  f.box(-.647,.916,-2.717,.426,.007,.038,0x7f1819,.091,.038,.072);
  f.tube(-.647,.917,-2.717,-.647,.933,-2.717,.045,0xac2422,.117,.451,14);
  for(let j=0;j<2;j++){
    const z=-2.577-.15*j;
    f.tube(-.99,.796,z,-.99,.872,z,.051,0x123831,.034,.233,10);
    f.tube(-.99,.869,z,-.99,.902,z,.032,brass,.048,.324,12);
    f.tube(-.99,.895,z,-1.052,1.176,z-.057,.012,j?0x7d2620:oak,.095,.217,7);
    f.tube(-1.052,1.176,z-.057,-1.059,1.208,z-.066,.012,brass,.072,.39,7,.091);
  }
}
export function dress({root,kit,b,f,l,sections,depth,kind,colour,block,mission,w,hotel,theatre,stoop,model,rng,doorX,displays,id}){
  if(stoop)return;
  const baker=kind==='patisserie'||kind==='cafe',bookseller=kind==='books';
  const rear=-depth+.152;
  // Paneled side walls and practical sources, visible at oblique angles.
  const n=Math.max(3,Math.floor(w/1.278));
  for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*(w-.48)/n;
    b.box(x,1.84,rear,(w-.48)/n-.061,3.24,.088,bookseller?walnut:0x67422c,.135);
    b.box(x,1.86,rear+.051,(w-.48)/n-.155,2.985,.057,bookseller?0x221814:baker?0x915a3b:hotel?0x78573b:colour,.141);
    if(j%2===id%2){
      const z=Math.max(-2.245,rear+.673),h=2.46+rng()*.294;
      if(mission||Math.abs(x-doorX)>1.79){
        pendant(b,l,x,z,h,j);
        block('pendant',x,h-.174,z,.441,.411,.441);
      }
    }
    if(id===10)continue;
    if(mission && Math.abs(x)<1.716){
      const wide=(w-.48)/n;
      b.box(x,1.75,rear+.139,wide-.082,2.885,.1,0x3b2118,-4);
      for(const k of [-1,1])f.box(x+k*wide*.424,1.786,rear+.204,.03,2.7,.036,brass,.119,.18);
      if(Math.abs(x)<.63*wide&&x>-.01){
        b.box(x,1.83,rear+.218,.904,1.454,.079,brass,.107,.266);
        print(kit,root,id===4?'holiday':'poster',x,1.83,rear+.262,.828,1.358,0,.083,[512,832]);
      }else if(id===4){
        b.box(x,1.06,rear+.314,wide-.094,.119,.58,walnut,-4);
        displays.push({file:'nutcracker',x,y:1.123,z:rear+.352,height:1.56,maxW:wide-.169,maxD:.584,angle:-.014});
      }else{
        for(let i=0;i<5;i++){
          const y=.715+i*.427;
          b.box(x,y,rear+.333,wide,.053,.325,walnut,-4);
          books(f,x,y+.028,rear+.341,wide-.075,rng);
        }
      }
    }else if(bookseller||baker){
      const d=bookseller?5:3;
      for(let i=0;i<d;i++){
        const y=.714+i*.418;
        b.box(x,y,rear+.185,(w-.45)/n,.046,.354,walnut,.029);
        if(bookseller)books(f,x,y+.024,rear+.209,(w-.78)/n-.061,rng);
        else for(let k=-1;k<2;k++){
          const u=x+k*.31;
          f.tube(u,y+.06,rear+.162,u,y+.237,rear+.162,.117,k?0xb39877:0x5a3926,.076,.095);
          f.tube(u,y+.236,rear+.162,u,y+.287,rear+.162,.119,brass,.094,.22);
        }
      }
    }else if(!mission&&(kind==='toys'||kind==='florist'||hotel)){
      // Archival friezes are printed on the wall, not floating over an aisle.
      if(j===0){
        const width=Math.min(w-1.055,8.892);
        b.box(0,1.712,rear+.126,width+.084,1.427,.107,brass,.064,.191);
        b.box(0,1.712,rear+.182,width+.027,1.357,.036,walnut,-4);
        const panel=hotel?'skyline':kind==='florist'?'herbarium':id===8||id===13?'alpine':'railmap';
        print(kit,root,panel,0,1.712,rear+.207,width,1.314,0,.088,[1024,192]);
      }
    }else if(mission){
      b.box(x,1.79,rear+.111,(w-.45)/n*.83,1.225,.083,brass,.117,.22);
      b.box(x,1.79,rear+.16,(w-.45)/n*.78,1.139,.046,0x54261b,.219);
      b.box(x,1.79,rear+.195,(w-.45)/n*.674,1.037,.034,j%2?0x704c27:0x153739,.174);
    }
  }
  if(mission){
    block('shelving',0,.031,rear+.276,w-.31,3.0,.498);
    if(id===10)stationer({b,f,root,kit,w,rear});
    b.box(0,.081,-1.715,1.471,.029,3.1,id===10?0x174747:0x6a2420,.016);
    for(const s of [-1,1])b.box(s*.673,.102,-1.716,.032,.009,3.04,brass,.089);
    // A low island set back from the automatic doors.
    b.box(0,.398,-2.753,2.174,.647,.546,id===10?0x153939:walnut,-4);
    b.box(0,.749,-2.754,2.29,.078,.637,brass,.021,.204);
    block('reading table',0,.036,-2.754,2.29,.758,.637);
    if(id!==10)for(let k=0;k<4;k++)f.box(-.65,.825+k*.069,-2.694,.375,.067,.292,book[k],.08,.051,k*.181);
    // A small postal counter. Keep the readable card set back from the
    // table's near edge so a visitor can see the instruction at arm's length.
    const colour=id===4?0x234834:id===1?0x741d26:0x1e364b;
    for(const side of [-1,1]){
      f.box(.083+side*.112,1.006,-2.822,.023,.462,.032,brass,.01,.66);
      f.box(.083+side*.112,.814,-2.822,.122,.059,.179,walnut,-4);
    }
    f.box(.083,1.286,-2.814,.498,.308,.026,brass,.08,.417);
    print(kit,root,'stamp-'+id,.083,1.286,-2.798,.482,.292,0,.073,[512,312]);
    block('Stamp stand',.083,.789,-2.813,.503,.703,.133);
    // A brass hand stamp and a matching ink pad.
    f.box(-.213,.826,-2.57,.148,.071,.147,colour,.08,.21);
    f.tube(-.212,.86,-2.567,-.212,.897,-2.567,.066,brass,.068,.41,16);
    f.tube(-.212,.896,-2.567,-.212,1.023,-2.567,.022,walnut,-4,.25,16,1.654);
    f.orb(-.212,1.034,-2.567,.058,.038,.058,walnut,-4,.11,12);
    f.box(.067,.804,-2.566,.241,.025,.141,0xf5dec7,.088,.05,.127);
    displays.push({file:id===4?'toy_train':id===1?'gift_box':'star_ball',x:.702,y:.789,z:-2.738,height:.692,maxW:.633,maxD:.51,angle:-.118});
    for(const side of [-1,1]){
      pendant(b,l,side*1.1,-1.429,2.697,1);
      block('pendant',side*1.1,2.523,-1.429,.441,.411,.441);
    }
  }
  for(let j=0;j<sections.length;j++){
    const bay=sections[j],u=bay.x,span=bay.w;
    const offset=span>.31?Math.min(.11*span,.711):0;
    const target=u+(j?.4:-.4)*offset;
    const shelf=Math.min(span-.15,2.497);
    const hi=baker?.86:.577;
    b.box(u,hi*.5,-.693,span-.122,hi,1.206,kind==='toys'?0x5a251c:walnut,-4,.085);
    b.box(u,hi-.038,-.721,span-.081,.109,1.291,baker?0xe4d0b4:0xa27847,.138,.29);
    b.box(u,hi-.143,-.097,span-.106,.022,.034,0xffc471,.58,.162);
    const height=theatre?2.86:hotel?2.335:baker?1.635:kind==='florist'?1.601:hi+.428;
    block('display cabinet',u,.02,-.71,span-.079,height,1.303);
    if(theatre||hotel)continue;
    const cap=Math.min(2.77,span-.261),mh=baker?.937:1.587;
    if(j===0){
      displays.push({file:model,x:target,y:hi+.022,z:-.742,height:mh,maxW:cap,maxD:1.284,angle:(kind==='toys'?-.181:.137)*(j?1:-1)});
      b.tube(target,hi-.001,-.742,target,hi+.022,-.742,Math.min(.643,cap*.496),brass,.071,.271,18);
    }else if(bookseller)books(f,u,hi+.019,-.478,span-.342,rng);
    else if(kind==='florist')flowers(f,u,hi+.021,-.691,shelf,rng);
    else displays.push({file:kind==='clock'?'gift_box':'wreath',x:u,y:hi+.16,z:-.93,height:1.6,maxW:cap,maxD:.682,angle:-.058});
    if(kind==='florist'&&span>2.)flowers(f,u,hi+.032,-.375,shelf,rng);
    if(baker){
      if(j===0&&span>3.334){
        const u1=u-span*.203;
        b.box(u1,1.858,-.888,.683,1.053,.083,0x8c4d26,-4,.089);
        print(kit,root,'menu',u1,1.858,-.842,.604,.972,0,.103,[384,576]);
        for(let a of [-.235,.235])b.tube(u1+a,2.37,-.888,u1+a,3.45,-.888,.01,brass,.03,.214,6);
      }
      for(const side of [-1,1]){
        const x=u+side*span*.339;
        for(let k=0;k<2;k++){
          const yy=hi+.01+k*.287;
          f.tube(x,yy,-.463,x,yy+.026,-.463,.283,0xe5dcc6,.177,.09,12);
          for(let a=0;a<4;a++)f.orb(x+(a%2-.5)*.23,yy+.095,-.46+(Math.floor(a/2)-.5)*.23,.123,.089,.126,a%2?0xce7c35:0xdba464,.106,.048,7);
          f.tube(x,yy,-.463,x,yy+.287,-.463,.02,brass,.172,.46);
        }
      }
    }
    for(let k=-1;k<2;k+=2){
      const x=u+span*.361*k;
      if(span>2.4){
        const h=2.543-.164*rng();
        pendant(b,l,x,-.525,h,k);
        block('pendant',x,h-.174,-.525,.441,.411,.441);
      }
      if(bookseller &&span>2.8)books(f,x,hi+.016,-.623,.59,rng);
      if(!baker&&kind!=='florist'&&!bookseller&&span>2.51){
        for(let i=0;i<4;i++){
          const d=.19+rng()*.112,h=.157+i*.074,u1=x+(rng()-.5)*.456,z=-.358-.196*(i%2);
          f.box(u1,hi+h*.5,z,d,h,d,i%2?0x811f22:0x1d3c29,.145);
          f.box(u1,hi+h*.5,z,.044,h+.017,d+.01,goldTone(i),.162,.195);
        }
      }
    }
  }
  if(bookseller){
    for(const side of [-1,1]){
      const sx=side*(w*.5-.173);
      print(kit,root,side===1?'poster':'holiday',sx,1.935,-1.817,.787,1.237,-side*Math.PI*.5,.033,[512,832]);
      for(const v of [-1,1]){
        f.box(sx,1.933,-1.817+v*.412,.057,1.271,.036,brass,.051,.243);
        f.box(sx,1.933+v*.634,-1.817,.057,.038,.851,brass,.051,.243);
      }
    }
  }
  if(sections.length===2&&sections[1].w>.63&&!theatre&&!hotel){
    const tx=sections[1].x-sections[1].w*.5+.286;
    print(kit,root,'open',tx,1.119,-.038,.401,.175,0,.43,[400,168]);
    for(let x of [-.167,.167])f.tube(tx+x,1.19,-.047,tx+x,1.373,-.031,.007,brass);
  }
  if(doorX!==0){
    pendant(f,l,doorX,-1.01,2.697,1);
    block('pendant',doorX,2.523,-1.01,.441,.411,.441);
  }
}
function goldTone(i){return i%2?0xf0c98a:0xdc9e47;}

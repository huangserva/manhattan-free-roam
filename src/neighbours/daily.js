import * as T from 'three';

// One folded community paper for the city. The lead image is a local
// in-game portrait, only after the player has already taken one. No
// network request, camera permission or second copy in the save file.
export function printingPress(){
  let front,edition,ink;
  function typeset(still){
    const c=front.getContext('2d'),w=front.width,h=front.height;
    const rect=(x,y,a,b,r)=>{c.fillStyle=r;c.fillRect(x,y,a,b);};
    const type=(text,x,y,font,max,col='#202934')=>{
      c.fillStyle=col;c.font=font;c.fillText(text,x,y,max);
    };
    const line='#383730',accent='#943826';
    // The right-hand page faces the street.
    rect(0,0,w,h,'#f2e9d5');
    rect(14,14,w-28,3,line);
    rect(14,88,w-28,4,line);
    rect(14,96,w-28,1,line);
    type('The Manhattan Post',406,70,'bold 42px Georgia',350);
    type('THE CITY / SUNDAY',23,51,'bold 32px Georgia',296);
    type('LOCAL EDITION        •        S T R E E T S        &        P E O P L E',23,77,'bold 13px Helvetica',322,accent);
    type('01',329,65,'bold 36px Georgia',34,accent);
    for(let k=0;k<6;k++){
      const x=19+k*124+(k>2?9:0),top=k<2?201:k<3?112:430;
      for(let i=0;top+i*7<496;i++){
        const len=i%9===8?.35+.38*Math.sin(i+5)**2:.91+.09*Math.sin(k*97+i*2)**2;
        rect(x,top+i*7,len*111,i%12?2:4,i%12?'#4c473e':'#2c281f');
      }
    }
    type('A morning',21,145,'bold italic 46px Georgia',238);
    type('on the stoop',21,185,'bold italic 46px Georgia',238);
    const title=still?edition.site.n:'Faces of the city';
    type(title,405,142,'bold 32px Georgia',344);
    if(still)c.drawImage(still,404,154,346,238);
    else{
      rect(404,154,346,238,'#90a9af');
      rect(599,185,81,81,'#e8b966');
      for(let j=0;j<13;j++){
        const y=237+Math.sin(j*2.43)*60;
        rect(404+27*j,y,j===12?22:26,392-y,'#334c54');
        for(let yy=y+9;yy<388;yy+=14)for(let a=0;a<2;a++)rect(409+j*27+9*a,yy,4,4,'#b8c4bb');
      }
    }
    type('W E S T   S I D E    /    THE NEIGHBOURHOOD IN PICTURES',406,415,'bold 12px Helvetica',337,accent);
    rect(18,504,732,2,line);
    for(let i=-32;i<=32;i++)rect(384+i,0,1,h,'rgba(41,29,15,'+(.19*(1-Math.abs(i)/32))+')');
    ink.needsUpdate=true;
  }
  function update(latest,night){
    if(!front)return;
    const light=.884-.467*night;
    material.color.setRGB(light,light*.975,light*.94);
    if(!latest||edition===latest)return;
    edition=latest;
    const img=new Image();
    img.onload=()=>{if(edition===latest)typeset(img);};
    img.src=edition.data;
  }
  let material,fold;
  function wrapper(){
    if(!fold){
      fold=new T.MeshBasicMaterial({map:paper(),vertexColors:true});
      fold.color=material.color;
    }
    return fold;
  }
  function paper(){
    if(!front){
      front=document.createElement('canvas');front.width=768;front.height=512;
      ink=new T.CanvasTexture(front);ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=4;
      material=new T.MeshBasicMaterial({map:ink,side:T.DoubleSide});
      typeset();
    }
    return ink;
  }
  function print(parent,folded=false){
    paper();
    if(folded){
      // A single folded page on the rack. Share the live newsprint
      // texture with the full spread in the stoop readers' hands.
      const sheet=new T.PlaneGeometry(.264,.345);
      const uv=sheet.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setX(i,.5+.5*uv.getX(i));
      const page=new T.Mesh(sheet,material);
      page.name='The Manhattan Post • home delivery';
      parent.add(page);
      return page;
    }
    const sheet=new T.PlaneGeometry(.574,.393,22,5),p=sheet.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i))/.287,y=p.getY(i)/.196;
      p.setZ(i,.039*(1-x)-.019*x*x+.019*x*Math.sin(x*4.36+y*.51));
      p.setY(i,p.getY(i)+.011*x*x+.009*x*Math.sin(x*6.11));
    }
    const page=new T.Mesh(sheet,material);
    page.name='The Manhattan Post';
    parent.add(page);
    return page;
  }
  return {print,update,paper,wrapper,get edition(){return edition?.site.key;}};
}

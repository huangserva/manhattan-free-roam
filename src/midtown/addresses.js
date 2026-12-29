import {east} from './sites.js';

// Local addresses along 50th. Widths are weights, not rounded building dimensions.
export const directory=[
 // West of the plaza
 ['THE LANTERN','COFFEE    •    FRESH  BREAD','cafe',0x234438,'brick',10,'gingerbread_house'],
 ['HART & HILL','BOOKSELLERS    /    EST.  1924','books',0x562431,'stone',9.9,'toy_train'],
 ['FIFTH AVE.','WINTER   FLOWER   MARKET','florist',0x134441,'house',9.8,'wreath'],
 ['HOTEL  ASTER','WEST    50TH    STREET','hotel',0x202d41,'deco',12.6,'nutcracker'],
 ['MILO','MECHANICAL    TOYS','toys',0x742429,'loft',10.7,'toy_train'],
 ['THE  ALDER','PRIVATE    RESIDENCES','stoop',0x182f37,'house',7.8,'wreath'],
 ['FÊTE','CHOCOLAT    &    PÂTISSERIE','patisserie',0x653832,'stone',9.7,'gift_box'],
 ['MERCURY','ONE    NIGHT    ONLY     ★     8 PM','cinema',0x7f2730,'deco',12.4,'star_ball'],
 ['NORTHBOUND','WINTER    OUTFITTERS','toys',0x17362f,'brick',9.84,'polar_bears'],
 ['EDISON','FINE   WATCHES     •     REPAIRS','clock',0x1d282b,'house',8.8,'ornaments'],
 ['PINE  &  CO.','BOOKS     •     PRINTS     •     CARDS','books',0x20354c,'loft',11.1,'gift_tower'],
 ['THE  CEDARS','BRASSERIE     /     OPEN  LATE','cafe',0x792831,'stone',10.18,'gingerbread_house'],
 ['WINTER','HOT   COCOA','patisserie',0x315d59,'deco',4.8,'snowman'],
 // Facing the eastern promenade
 ['MAISON NOËL','JOUETS  DE  COLLECTION','toys',0x6c1826,'stone',11.84,'ice_castle'],
 ['WEST  FIFTY','BRASSERIE','cafe',0x244838,'deco',12.3,'gift_box'],
 ['MARLOWE','FINE  BINDINGS    /   NEW YORK','books',0x422634,'stone',12.1,'toy_train'],
 ['RUE  LILY','WINTER    GARDENS','florist',0x223938,'deco',10.32,'herald_angel'],
 ['THE  HALO','HOTEL    &    LOUNGE','hotel',0x182532,'stone',13.6,'nutcracker'],
 ['SUGAR  PINE','GINGERBREAD    HOUSE','patisserie',0x773734,'deco',10,'gingerbread_house'],
 ['PAX','THE    LITTLE    RAILWAY','toys',0x193b39,'stone',8,'toy_train'],
 ['LIBERTY','LOBBY     •    1933','hotel',0x272722,'deco',10,'liberty'],
 ['WINTERGREEN','BOUTIQUE  FLORIST','florist',0x315549,'stone',10,'wreath'],
 ['ARDEN','WATCHES    &    JEWELRY','clock',0x243949,'deco',10,'star_ball'],
 ['ÉTOILE','PARIS    /    NEW YORK','cafe',0x6c2433,'stone',10,'gift_box'],
 // Far end, toward Sixth Avenue
 ['RUSSET','CITY  BAKERY','patisserie',0x6c3130,'stone',10,'gift_box'],
 ['ELM HOUSE','APARTMENTS','stoop',0x1d3229,'house',8,'wreath'],
 ['CENTURY','THE    NEWSROOM','books',0x183f39,'loft',11,'ornaments'],
 ['ARCADIA','TOYS  &  TREASURES','toys',0x57262c,'brick',9,'taxi'],
 ['POLAR  POST','FIFTH   AVENUE     /    N° 25','books',0x193e36,'deco',15,'toy_train'],
 ['FIFTH  AVENUE','FESTIVAL    OF    LIGHTS','toys',0x912830,'deco',15,'nutcracker'],
 ['THE  ROXY','LIVE     ON     SIXTH','cinema',0x2b3745,'stone',12,'wreath'],
 ['BELL','WATCHMAKERS    /    1894','clock',0x48312a,'brick',8,'ornaments']
];
export function tenants(s,e){
 if(s==='post')return [28];
 if(s==='gate')return [29];
 if(s==='sixth')return [30,31];
 if(s==='court')return [13,14,15,16,17];
 if(s==='terrace')return e<55?[18,19,20]:[21,22,23];
 if(s!=='west')return [];
 if(e< -172)return [26,27];
 if(e< -155)return [24,25];
 if(e< -84.73)return [0,1,2,3,4,5,6];
 if(e< -32.7)return [7,8,9,10,11];
 return [12];
}

// The rooms and the street furniture both need the exact (unrounded)
// frontages, including short bays and corner entrances.
export function plots({site,x0,z0,x1,z1}){
  if(!site||site==='partition'||site==='return')return [];
  const ids=tenants(site,east((x0+x1)/2,(z0+z1)/2));
  // The two returns with shops open onto Fifth, one on each side of the plaza.
  const street=site==='post'||site==='gate'?'5th Avenue':'West 50th Street';
  const length=Math.hypot(x1-x0,z1-z0),heading=Math.atan2(z1-z0,x0-x1);
  const c=Math.cos(heading),s=Math.sin(heading);
  const sum=ids.reduce((n,id)=>n+directory[id][5],0);
  let run=0;
  return ids.map(id=>{
    const width=directory[id][5]*length/sum,m=run+.5*width;
    run+=width;
    return {id,street,width,x:x1+c*m,z:z1-s*m,heading,c,s,kind:directory[id][2]};
  });
}

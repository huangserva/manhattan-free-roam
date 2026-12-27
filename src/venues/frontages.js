// A common playable entrance runs through distinct local building traditions.
// The colours are display-space RGB values, as in the existing shop shader.
const districts={
  battery:'quay',seaport:'quay',turtle:'quay',
  wall:'metal',wtc:'metal',yards:'metal',flatiron:'metal',
  chinatown:'lantern',
  east:'neon',korea:'neon',les:'neon',
  times:'stage',kitchen:'stage',fifty:'stage',
  harlem:'deco',sugar:'deco',hamilton:'deco',
  tribeca:'mill',soho:'mill',union:'mill',
  chelsea:'studio',lincoln:'studio',mile:'studio',
  spanish:'market',washington:'market',york:'market',
  park:'garden',fort:'garden',inwood:'garden',valley:'garden',
  greenwich:'village',village:'village',murray:'village',ues:'village',
  uws:'village',columbia:'village'
};
const paints={
  // Three fascia paints, a trim and a secondary colour for canvas or glass.
  quay:    [0x154258,0x1b4664,0x943a29,0xe4b673,0xe49352],
  metal:   [0x233b40,0x243542,0x3c464e,0xb2c7c9,0x93e0d2],
  lantern: [0x892523,0x116254,0xa42521,0xffbb46,0xe94722],
  neon:    [0x392548,0x23294c,0x54234c,0x68dede,0xfe4387],
  stage:   [0x9b252e,0x392154,0x15385a,0xeeb35a,0xf6733e],
  deco:    [0x172e4e,0x145656,0x612332,0xf0b950,0xe4a446],
  mill:    [0x263e46,0x713728,0x314448,0xd49660,0xe27535],
  studio:  [0x33373c,0x193e4a,0x403339,0xddd1b6,0xee7846],
  market:  [0x116560,0x1d5268,0xac3e21,0xeda54b,0xf78e37],
  garden:  [0x23543b,0x244334,0x315941,0xe1b371,0xd4dd7f],
  village: [0x17403a,0x632635,0x214363,0xd1ac69,0xd79b64],
};
export function frontage(district,code,kind,paint){
  const id=district?.id,style=districts[id]||'village';
  const area=district?.n||'Manhattan';
  const pal=paints[style], choice=(code>>>3)%3;
  const variant=(code>>>7)%4;
  let body=pal[choice],trim=pal[3],accent=pal[4];
  if(!id||variant===3&&['village','mill','market','studio'].includes(style))body=paint;
  if(id==='east'&&variant%2)accent=0xa18cf3;
  if(id==='korea'&&variant%2)trim=0xff9358;
  if(id==='times'&&variant%2)accent=0xed3e58;
  if(id==='fifty'&&variant%2)body=0x115345;
  if(id==='harlem'&&variant%2)body=0x133754;
  if(id==='seaport'&&variant%2)body=0x1d365a;
  const canvas=['cafe','florist','bakery','toys','diner'].includes(kind);
  const canopy=kind==='theatre'||style==='stage'?'stage':
    ['lantern','neon','quay','deco','market'].includes(style)?style:
    style==='garden'||style==='village'&&canvas||style==='mill'&&canvas&&variant%2?'cloth':style;
  return {style,area,body,trim,accent,variant,canopy,mirror:(code>>>12)%2?1:-1};
}

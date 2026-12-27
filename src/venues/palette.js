import { frontage } from './frontages.js';

// Fictional tenants. A stable address selects a paint colour, changing the
// merchandise, posters, lamp styles and shopfront trim from block to block.
export const themes = {
  cafe:     ['COFFEE & ROASTERY',  'Beans  /  Espresso  /  Breakfast',  0x175245, 0x963f28, 0x263545, 0xf4ab49, 'wood'],
  florist:  ['FRESH FLOWERS',      'Bouquets  /  Botanicals  /  Herbs',  0x316553, 0x6e394b, 0x456677, 0xe4acc1, 'tile'],
  bakery:   ['BREAD & PASTRY',     'Brioche  /  Cakes  /  Sourdough',    0x953f36, 0x8c5b42, 0x325772, 0xf5ad6f, 'tile'],
  toys:     ['TOY WORKSHOP',       'Miniatures  /  Tin Toys  /  Trains', 0x992d2b, 0x15566a, 0x226045, 0xfab530, 'wood'],
  records:  ['RECORDS',            'Soul  /  Jazz  /  Rhythm & Blues',    0x3f2a5c, 0x144054, 0x762e42, 0xfe7237, 'wood'],
  pharmacy: ['APOTHECARY',         'Essences  /  Balms  /  Tinctures',   0x17574e, 0x235d76, 0x404e36, 0x83e2c9, 'tile'],
  books:    ['BOOKS & PRINTS',     'First Editions  /  Rare Books',      0x502c3c, 0x314c42, 0x322e44, 0xdb9847, 'wood'],
  photo:    ['CAMERA LAB',         'Film  /  Prints  /  Portraits',       0x992f2a, 0x273646, 0x6a392b, 0xea844a, 'stone'],
  garage:   ['MOTOR WORKS',        'Repairs  /  Accessories  /  Service',0x2c4257, 0x703835, 0x305254, 0xf39439, 'stone'],
  bikes:    ['CYCLES',             'Road  /  Gravel  /  City',            0x16445c, 0x724028, 0x274432, 0x8ad0da, 'stone'],
  gallery:  ['GALLERY',            'Paintings  /  Sculpture  /  Prints', 0x433b33, 0x363d45, 0x293e3d, 0xe8d4af, 'stone'],
  theatre:  ['THEATRE',            'Tonight   •   Orchestra  &  Balcony',0x862233, 0x06475c, 0x57314b, 0xe4aa5a, 'wood'],
  diner:    ['DINER',              'Burgers  /  Fries  /  Shakes',        0x0f615f, 0x9c3031, 0x2f5373, 0xf35837, 'check'],
  music:    ['MUSIC ROOM',         'Keys  /  Strings  /  Percussion',    0x332535, 0x19343a, 0x64252a, 0xe39647, 'wood']
};
export const VENUE_KINDS = Object.freeze(Object.keys(themes));

function hash(key) {
  let h = 2166136261;
  for(const c of key) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
export function address({ id = 0, kind, name, seed = 0, district }) {
  let code=hash(id+'|'+seed);
  kind=Object.hasOwn(themes,kind)?kind:VENUE_KINDS[code%VENUE_KINDS.length];
  const [label,subtitle,primary,alt,third,accent,floor] = themes[kind];
  const paint=[primary,alt,third][code%3];
  const variation = (code ^ (code>>>8) ^ (code>>>16)) & 3;
  const hue = ['books','music','cafe','theatre'].includes(kind)?0xf4bb80:
    ['gallery','photo','bikes','pharmacy','garage'].includes(kind)?0xe6e4d8:0xffd097;
  const rng=()=>((code=(Math.imul(1664525,code)+1013904223)>>>0)/4294967296);
  name=String(name??'').trim().replace(/\s+/g,' ') || label;
  const front=frontage(district,code,kind,paint);
  return { id,kind,name,label,subtitle,paint,accent,hue,floor,variation,rng,front };
}

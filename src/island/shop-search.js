import {boroughs,shopKinds} from './boroughs.js';

// Keep the spelling on the sign (including the wide type on Fifth Avenue).
// Only the search index folds accents, punctuation, width and whitespace.
export const shopText=s=>String(s??'').normalize('NFKD').toLowerCase()
  .replace(/[\u0300-\u036f.'’]/g,'').replace(/\band\b|&/g,' & ').replace(/[·,，/\\-]/g,' ')
  .trim().replace(/\s+/g,' ');

// Keep a complete neighborhood together. West 12th Street in Greenwich
// Village is not in the West Village just because both words are present.
const neighborhoods=boroughs.map(d=>shopText(d.n)).filter(n=>n.includes(' '));
const avenues=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const ordinals=['','一','二','三','四','五','六','七','八','九','十','十一','十二'];
function aliases(road){
  const street=/^(West|East) (\d+)(?:st|nd|rd|th) Street$/i.exec(road);
  if(street){
    const west=street[1].toLowerCase()==='west',n=street[2];
    return (west?'西':'东')+n+'街 '+(west?'w':'e')+n;
  }
  const avenue=/^(\d+)(?:st|nd|rd|th) Avenue$/i.exec(road);
  const n=Number(avenue?.[1]);
  return avenues[n]?avenues[n]+' avenue 第'+ordinals[n]+'大道 '+n+'大道':'';
}

// The atlas also runs on phones with little memory. Build the index on
// the first shop query and share it across later keystrokes in this atlas.
export function shopIndex(challenge){
  const index=new WeakMap();
  function describe(s){
    const value=index.get(s);
    if(value)return value;
    const name=shopText(s.name),d=s.district;
    const entry={name,terms:' '+shopText([s.name,s.street,aliases(s.street),d.n,d.zh,
      d.zh?.replace(/\s/g,''),s.kind,...(shopKinds[s.kind]||[]),challenge(s)].join(' '))};
    index.set(s,entry);
    return entry;
  }
  return function query(value){
    const text=shopText(value);
    if(!text)return null;
    // Avoid e.g. matching West Village in East Village just because a
    // bookshop's activity ends in "newest". Keep partial names searchable.
    const phrase=neighborhoods.find(n=>(' '+text+' ').includes(' '+n+' '));
    const words=text.split(' ').filter(t=>t!=='&').map(word=>/^(?:west|east|north|south|\d)/.test(word)?' '+word:word);
    return {
      matches:s=>{
        const {terms}=describe(s);
        return (!phrase||terms.includes(phrase))&&words.every(word=>terms.includes(word));
      },
      exact:s=>describe(s).name===text,
    };
  };
}

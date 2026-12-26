// A different language or a second tab may be exploring another street.
// Save discoveries independently: two tabs can finish on the same frame
// without replacing each other's list. Accept the older array once read.
const journal='manhattan.street-discoveries.v1';
const prefix=journal+'.';
const best='xmas-gift-best';
const local=()=>window.localStorage;

export function fieldNotes(spots, storage=local, receiver=window) {
  const valid=new Set(spots.map(s=>s.id)), seen=new Set();
  function load() {
    try {
      const store=storage();
      for(const id of valid) if(store.getItem(prefix+id)==='1') seen.add(id);
      const saved=JSON.parse(store.getItem(journal));
      if(Array.isArray(saved)) for(const id of saved) if(valid.has(id)) seen.add(id);
    } catch { /* Session only, or no readable legacy list. */ }
  }
  function sync(e){
    if(e.key===journal || e.key?.startsWith(prefix) || e.key===null) {
      if(e.newValue==null) seen.clear();
      load();
    }
  }
  load();
  receiver.addEventListener('storage',sync);
  return {
    seen,
    add(id) {
      if(!valid.has(id)) return false;
      load();
      if(seen.has(id)) return false;
      seen.add(id);
      try { storage().setItem(prefix+id,'1'); } catch { /* Retain in memory. */ }
      return true;
    },
    dispose(){receiver.removeEventListener('storage',sync);}
  };
}

export function fastest(previous, storage=local) {
  try {
    const saved=Number(storage().getItem(best));
    if(Number.isFinite(saved) && saved>0 && (!previous || saved<previous)) return saved;
  } catch { /* Session only. */ }
  return previous;
}

export function recordTime(seconds, previous, storage=local) {
  const current=fastest(previous,storage);
  if(!(seconds>0 && Number.isFinite(seconds)) || current && current<=seconds) {
    return {record:false, value:current};
  }
  try { storage().setItem(best,String(seconds)); } catch { /* Session only. */ }
  return {record:true, value:seconds};
}

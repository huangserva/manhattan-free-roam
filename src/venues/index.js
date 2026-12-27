import { Group } from 'three';
import { Parts } from './parts.js';
import { room } from './shell.js';
import { address } from './palette.js';
import { makeAtlas } from './prints.js';
import { mountPanes } from './panes.js';
import { mountBody } from './finish.js';
import { fitOut } from './stock.js';
export { VENUE_KINDS } from './palette.js';

// +Z points out toward the street, -Z into the shop. Parties and back walls
// use their host building's collision. Furnishings expose local XZ envelopes.
export function createVenue(options={},lab=null){
  const t=address(options);
  const root=new Group();
  root.name=t.name;
  const parts=new Parts(t);
  const film=t.kind==='photo'?lab?.acquire():null;
  parts.exhibit=!!film;
  const height=room(parts);
  fitOut(parts,height);
  const atlas=makeAtlas(t);
  const clearBody=mountBody(root,parts,atlas,t,film);
  const clearGlass=mountPanes(root,parts.shadows);
  root.userData.id=t.id;
  root.userData.kind=t.kind;
  root.userData.boxes=parts.boxes;
  root.userData.dispose=()=>{
    clearBody();
    clearGlass();
    if(film)lab.release();
    root.userData.dispose=()=>{};
  };
  return root;
}

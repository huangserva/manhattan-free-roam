import { cafe, bakery, diner } from './kitchen.js';
import { florist, toys, pharmacy } from './market.js';
import { books, records, gallery, theatre } from './arts.js';
import { photo, music } from './studio.js';
import { garage, bikes } from './workshop.js';

const plans={ cafe, bakery, diner, florist, toys, pharmacy, books, records,
  gallery, theatre, photo, music, garage, bikes };
export function fitOut(b,height){ plans[b.t.kind](b,height); }

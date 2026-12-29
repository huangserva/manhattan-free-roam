// Plate numbers on this fictional route are game props. They never
// represent the names or preferences of a building's real occupants.
export const readers=[
  // Seated subjects need room below their knees for the near shoe.
  {no:38,centre:.782,zh:'红门的早报',n:'At the red door',
    line:['来得正好，咖啡刚煮好。','Just in time for coffee.']},
  {no:53,centre:.825,zh:'树荫下的台阶',n:'Steps in the shade',
    line:['慢点骑，前面有个路口。','Careful at the crossing up ahead.']},
  {no:83,centre:.786,zh:'爬山虎旁',n:'Beside the ivy',
    line:['明早还在这儿等你。','See you here tomorrow.']}
];
export function byReader({street,no}){
  const door=street==='Perry Street'?readers.find(r=>r.no===no):null;
  return {id:'front-stoop',key:'stoop',kind:'reader',n:'Sunday on the steps',zh:'早报送到了',
    street:typeof street==='string'?street.slice(0,70):'',...door};
}

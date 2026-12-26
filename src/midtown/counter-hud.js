import {L} from '../lang.js';

const covers=[
  '<path d="m16 3 3 9h10l-8 6 3 10-8-6-8 6 3-10-8-6h10Z"/>',
  '<path d="m16 2 8 10h-3l6 7h-4l5 6H4l5-6H5l6-7H8ZM14 25h4v5h-4Z"/>',
  '<path d="M28 19A13 13 0 0 1 13 3a13 13 0 1 0 15 16"/>'
].map(shape=>'<svg viewBox="0 0 32 32" width="21" height="21">'+shape+'</svg>');
const bookNames=[L('星星','Star'),L('松树','Pine'),L('月牙','Moon')];
const instructions={
  1:'<span><kbd>←</kbd> <kbd>→</kbd> '+L('选书','Choose')+'</span><span class="counter-shelf" aria-hidden="true">'+covers.join('')+'</span><span><kbd>Q</kbd> '+L('翻开','Open')+'</span>',
  4:'<span class="counter-verb"></span><span class="winding-gauge"><i></i></span><span class="turns" aria-hidden="true"></span>',
  10:'<span>'+L('对准金色区域','Aim for gold')+'</span><span class="printing-track"><i></i><em></em></span><span><kbd>Q</kbd> '+L('压印','Print')+'</span>'
};

export function counterHUD(route){
  const strip=document.createElement('div');
  strip.id='winter-action';
  strip.hidden=true;
  strip.setAttribute('role','status');
  route.insertBefore(strip,route.querySelector('#winter-travel'));
  route.querySelector('#trip small').setAttribute('aria-live','polite');
  let last=null;
  return game=>{
    if(!game || game.won){
      if(!strip.hidden)strip.hidden=true;
      last=null;
      return;
    }
    if(game!==last){
      strip.innerHTML=instructions[game.shop];
      strip.dataset.shop=game.shop;
      strip.hidden=false;
      last=game;
    }
    const ready=String(game.ready);
    if(strip.dataset.ready!==ready)strip.dataset.ready=ready;
    strip.classList.toggle('counter-retry',game.retry);
    if(game.shop===1){
      const selected=strip.querySelector('.counter-shelf').children[game.selected];
      if(!selected.classList.contains('picked')){
        strip.querySelector('.picked')?.classList.remove('picked');
        selected.classList.add('picked');
      }
      return game.retry?L('翻错了，再找找月牙。','Try a different cover. Find the moon.'):
        L('找出月牙封面的书   ·   现在选中'+bookNames[game.selected],'Find the moon cover   ·   '+bookNames[game.selected]+' selected');
    }
    if(game.shop===4){
      const verb=strip.querySelector('.counter-verb');
      if(verb.dataset.ready!==ready){
        verb.dataset.ready=ready;
        verb.innerHTML=(game.ready?L('松开','Release'):L('按住','Hold'))+' <kbd>Q</kbd>';
      }
      const percent=Math.floor(game.wind*100)+'%';
      const number=strip.querySelector('.turns');
      if(number.textContent!==percent){
        number.textContent=percent;
        strip.style.setProperty('--wind',percent);
      }
      return game.retry?L('松得太早了，按住 Q 直到满格。','Too soon. Hold Q until the gauge fills.'):
        game.ready?L('松开 Q，让小火车出发！','Release Q to send the train off!'):
          L('给小火车上发条，满格后松开 Q','Wind the train. Release Q at 100%.');
    }
    strip.style.setProperty('--cursor',(100*game.position).toFixed(2)+'%');
    strip.style.setProperty('--band',game.tolerance*200+'%');
    return game.retry?L('差一点，再试一次。','Almost! Try again.'):
      game.ready?L('现在按 Q，印上松树！','Press Q now to print the pine!'):
      game.assisted?L('指针会在金色区域停下，按 Q 压印','Press Q when the pointer stops on gold.'):
        L('指针进入金色区域时按 Q','Press Q when the pointer enters the gold band.');
  };
}

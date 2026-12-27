import {L} from '../lang.js';
import {createRound} from './game.js';
import {food} from './food.js';
import {goods} from './goods.js';
import {stage} from './stage.js';
import {craft} from './craft.js';
import {menu, lineFor, choices, emphasis, axis, keyboardGuide} from './words.js';
import './trades.css';

const scenes = {...food,...goods,...stage,...craft};
const arrowCodes = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
const swipeScenes = new Set(['photo','diner','cinema']);
// A player may leave a counter open. Stop redrawing when a missed
// pour, tray or cake has reached its assisted waiting position.
function ticking({kind,s,notice}) {
  if (notice || s.watching || s.reset) return true;
  if (kind==='bakery') return s.buns.some(b=>!b.out && !(b.misses && b.ready));
  if (kind==='patisserie') return !(s.misses>=2 && s.x()===0);
  return s.pouring && !(s.misses>=2 && s.cup===s.marks[s.phase]);
}
const exitLabel=L('回到店里','Back to shop');
const again=L('再玩一次','Play again');

// The caller pauses the street and clears held inputs before opening.
// One visit has one award, even if the final button is pressed repeatedly.
// Replaying makes a fresh order. Persist first visits by site.id in the city.
export function createTrades({onWin,onClose}={}) {
  let dialog, art, pad, guide, progress, title, prompt, shopName, closeButton;
  let game=null, shop, replay=0, nextFrame=0, previous=0, anchor=-1, hold, wonAt=0;
  const signal = new AbortController();

  function mount() {
    dialog=document.createElement('dialog');
    dialog.className='market-trade';
    dialog.setAttribute('aria-labelledby','trade-heading');
    dialog.setAttribute('aria-describedby','trade-order');
    dialog.innerHTML='<header><div><small></small><h2 id="trade-heading"></h2></div>'+
      '<button type="button" data-leave aria-label="'+exitLabel+'"><svg aria-hidden="true" viewBox="0 0 24 24">'+
      '<path d="M5 5L19 19M5 19L19 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"/></svg></button></header>'+
      '<p id="trade-order"></p><div class="trade-print"><svg viewBox="0 0 480 240" aria-hidden="true"></svg></div>'+
      '<div class="trade-feedback" role="status" aria-live="polite"></div>'+
      '<div class="trade-controls"></div><footer></footer>';
    document.body.append(dialog);
    const el = selector => dialog.querySelector(selector);
    shopName=el('small'); title=el('h2'); prompt=el('p');
    closeButton=el('[data-leave]'); art=el('.trade-print svg');
    pad=el('.trade-controls'); guide=el('footer'); progress=el('.trade-feedback');
    closeButton.onclick=close;
    dialog.addEventListener('cancel',e=>{ e.preventDefault();close(); });
    dialog.addEventListener('close',()=>{ if (!dialog.open && game) close(); });
    // Capture on the stable SVG, since pour frames change paths. A short
    // swipe steers the camera, the tray or the projector by one step.
    art.onpointerdown=e=>{
      const index=e.target.closest('[data-press]')?.dataset.press;
      if (!game || game.won || !e.isPrimary || e.button!==0) return;
      if (index==null && !swipeScenes.has(game.kind)) return;
      e.preventDefault();
      art.setPointerCapture(e.pointerId);
      hold={id:e.pointerId,x:e.clientX,y:e.clientY,index};
    };
    art.onpointerup=e=>{
      if (hold?.id!==e.pointerId) return;
      const {x,y,index}=hold;hold=null;
      const dx=e.clientX-x,dy=e.clientY-y;
      if (Math.hypot(dx,dy)<18) {
        if(index!=null) play(Number(index));
      } else if (game && swipeScenes.has(game.kind)) {
        const dir=Math.abs(dx)>=Math.abs(dy)?(dx<0?0:1):(dy<0?2:3);
        if (axis(game.kind,dir)) play(dir);
      }
    };
    art.onpointercancel=art.onlostpointercapture=e=>{
      if (hold?.id===e.pointerId) hold=null;
    };
    pad.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if (!button || !game) return;
      if (game.won) {
        if (button.hasAttribute('data-repeat')) startRound();
        else close();
      } else play(Number(button.dataset.index));
    });
    dialog.addEventListener('focusin',e=>{
      if (pad.contains(e.target)) anchor=Number(e.target.dataset.index);
    });
    window.addEventListener('keydown',keyDown,{capture:true,signal:signal.signal});
    window.addEventListener('keyup',e=>{
      if (game) e.stopImmediatePropagation();
    },{capture:true,signal:signal.signal});
    window.addEventListener('blur',()=>{hold=null;previous=0;},{signal:signal.signal});
    document.addEventListener('visibilitychange',()=>{hold=null;previous=0;},{signal:signal.signal});
  }

  function buttonRow(labels) {
    pad.replaceChildren();
    pad.dataset.count=String(labels.length);
    labels.forEach((name,i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.dataset.index=String(i);
      const key=axis(shop.kind,i);
      const single=labels.length===1;
      if (game.won) {
        if (i===1) b.dataset.repeat='';
        b.textContent=name;
      } else {
        if (!key && name!==String(i+1)) {
          const shortcut=document.createElement('kbd');
          shortcut.textContent=single?'Q':String(i+1);
          shortcut.setAttribute('aria-hidden','true');
          b.append(shortcut);
        }
        const l=document.createElement('span');
        l.textContent=name;
        b.append(l);
        b.setAttribute('aria-keyshortcuts',key?arrowCodes[i]:single?'Q':String(i+1));
        if (key) b.setAttribute('aria-label',key);
      }
      pad.append(b);
    });
    anchor=0;
  }
  function focus(index) {
    anchor=(index+pad.childElementCount)%pad.childElementCount;
    pad.children[anchor].focus({preventScroll:true});
  }
  function draw(){
    if (!game) return;
    const {won,kind}=game;
    const still=won && kind==='toys' && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    art.innerHTML=scenes[kind](game,still);
    if (won && kind==='toys' && !still) art.setCurrentTime(0);
    const line=lineFor(game);
    if (progress.textContent!==line) progress.textContent=line;
    progress.classList.toggle('trade-retry',!!game.notice);
    if (won) return;
    const labels=choices(game);
    for (let i=0; i<labels.length; i++) {
      const b=pad.children[i], span=b.lastElementChild;
      if (span.textContent!==labels[i]) span.textContent=labels[i];
      b.classList.toggle('trade-cue',emphasis(game,i));
    }
  }
  function startRound(){
    game=createRound(shop,replay++);
    if (!game) return false;
    if (!dialog) mount();
    const [heading,task]=menu[game.kind];
    shopName.textContent=String(shop.name || L('曼哈顿','Manhattan'));
    title.textContent=heading;
    prompt.textContent=task;
    dialog.classList.remove('trade-complete');
    dialog.dataset.kind=game.kind;
    guide.textContent=keyboardGuide(game);
    buttonRow(choices(game));
    draw();
    if (!dialog.open) dialog.showModal();
    focus(0);
    previous=0;
    schedule();
    return true;
  }
  function schedule(){
    if (!nextFrame && game && !game.won && ticking(game)) nextFrame=requestAnimationFrame(frame);
  }
  function frame(time) {
    nextFrame=0;
    if (!game || game.won) return;
    if (!previous) previous=time;
    // Elapsed wall time is bounded in the simulation. A hidden tab cannot
    // overcook three loaves or skip a rehearsal.
    if (time-previous>=32) {
      if (!document.hidden && game.tick((time-previous)*.001)) draw();
      previous=time;
    }
    if (ticking(game)) schedule();
    else previous=0;
  }
  function play(index){
    if (!game || game.won || !game.press(index)) return;
    draw();
    if (game.won) {
      stopClock();
      wonAt=performance.now();
      dialog.classList.add('trade-complete');
      guide.textContent=L('按 Enter 回到店里','Enter to go back to the shop');
      buttonRow([exitLabel,again]);
      focus(0);
      onWin?.(shop);
    } else {
      focus(index);
      schedule();
    }
  }
  function keyDown(e) {
    if (!game || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    e.stopImmediatePropagation();
    const code=e.code;
    if (code==='Tab') {
      e.preventDefault();
      const buttons=[...pad.children,closeButton];
      const n=buttons.indexOf(document.activeElement);
      buttons[(buttons.length+n+(e.shiftKey?-1:1))%buttons.length].focus({preventScroll:true});
      return;
    }
    e.preventDefault();
    if (e.repeat) return;
    if (code==='Escape') {close();return;}
    const arrow=arrowCodes.indexOf(code);
    if (arrow>=0) {
      if (!game.won && axis(shop.kind,arrow)) play(arrow);
      else focus(anchor+(arrow===0 || arrow===2 ? -1:1));
      return;
    }
    const n=code.match(/^(?:Digit|Numpad)([1-6])$/);
    if (!game.won && n) { play(Number(n[1])-1);return; }
    if (!['KeyQ','Space','Enter','NumpadEnter'].includes(code)) return;
    if (game.won && performance.now()-wonAt<340) return;
    if (document.activeElement===closeButton) close();
    else pad.children[anchor].click();
  }
  function stopClock(){
    cancelAnimationFrame(nextFrame);
    nextFrame=previous=0;
    hold=null;
  }
  function close(){
    if (!game) return;
    stopClock();
    game=shop=null;
    dialog.close();
    art.replaceChildren();
    onClose?.();
  }
  return {
    get active(){return !!game;},
    open(order){
      if (game || signal.signal.aborted || typeof order?.kind!=='string' || !Object.hasOwn(scenes,order.kind)) return false;
      shop=order;replay=0;
      return startRound();
    },
    close,
    dispose(){
      signal.abort();
      close();
      dialog?.remove();
    }
  };
}

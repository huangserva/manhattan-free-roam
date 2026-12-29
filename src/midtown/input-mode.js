// A WebView can expose five touch points while reporting a fine primary
// pointer and no coarse pointer at all. Keep a hovering laptop mouse in
// desktop mode and preserve explicit links for accessibility and QA.
export function handheld(nav=navigator,match=matchMedia) {
  if(match('(pointer: coarse)').matches)return true;
  if(!(nav.maxTouchPoints>0))return false;
  return !match('(hover: hover)').matches || nav.userAgentData?.mobile===true ||
    /Android|iPhone|iPod|iPad/.test(nav.userAgent??'');
}

export function touchControls(mode,nav,match) {
  return mode==='1'||(mode!=='0'&&handheld(nav,match));
}

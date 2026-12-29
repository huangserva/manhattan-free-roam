// Roof edges, windows and bridge cables need pixels more than they need
// four samples per pixel. The sky camera travels at a controlled pace;
// a display locked to 30 Hz will not speed up by drawing fewer pixels.
export class FlightResolution {
  constructor(){this.reset();}
  reset(){
    this.good=0;
    this.slow=0;
    this.window=0;
    this.retry=[];
  }
  // Ascending frame intervals in ms, 30 at a time. Step 0 and step 1
  // share the full pixel grid. Step 1 switches from 4x to 2x MSAA.
  sample(step,sorted,last){
    this.window++;
    const mid=sorted[15],p75=sorted[22];
    const capped=sorted[3]>=30&&sorted[26]<=36;
    const severe=mid>39||p75>56;
    const falling=!capped&&(mid>30||p75>38);
    const edges=step===0&&(mid>21.5||p75>30);
    const heavy=step===1&&!capped&&mid>27;
    if(severe||falling||edges||heavy){
      this.good=0;
      if(++this.slow<2&&!severe)return step;
      this.slow=0;
      this.retry[step]=this.window+6;
      return Math.min(last,step+(severe?2:1));
    }
    this.slow=0;
    const recover=step>2?(capped||(mid<=26&&p75<35)):
      step===2?(mid<22&&p75<29):(mid<17.7&&p75<20);
    if(!step||!recover){this.good=0;return step;}
    if(this.retry[step-1]>=this.window)return step;
    if(++this.good<(step===1?8:3))return step;
    this.good=0;
    return step-1;
  }
}

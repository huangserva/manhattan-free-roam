// Fit complete storeys beneath the cornice instead of cropping through
// a window at an arbitrary surveyed height. Keep the street floor and
// roof elevation. The lighted shell and its near joinery use one rule.
// The deepest bracket ends 708 mm below the measured roof. Reserve
// a further 15 mm before allowing projected window heads or fanlights.
export const friezeClearance=.723;
const allowance=.61;
const tallest=4.14;

export function rowLevels(height,ground,nominal){
  const available=height-ground-allowance;
  if(available<1.36)return {count:0,pitch:nominal};
  const count=Math.max(1,Math.floor(available/nominal+.5001));
  return {count,pitch:Math.min(tallest,available/count)};
}

export const rowSpacing=`
  float storeys=-1.;
  // Older apartment blocks share their vertical grid with the sash batch.
  bool apartment=house<.5 && frontKind<.5 && style<1.5 && plant<.5 && screens<.5 && base<.5;
  if((house>.5 || apartment) && y>=gf){
    float available=top-gf-${allowance};
    storeys=available<1.36?0.:max(1.,floor(available/fh+.5001));
    if(storeys>.5)fh=min(${tallest},available/storeys);
  }
`;

// The three lights of a parlour bay look into *one* room. Encode face
// and overall width in the existing byte UVs. The gaps between ranges
// keep the value unambiguous even at a vertex on the shared stile.
export const wing=.341,projection=.409,glassHeight=2.054;
const minimum=1.79,increment=.004;
const upperMin=1.42,upperStep=.03,lowerLight=.72,lightStep=.06;
export const orielInset=.014,orielDepth=.474,orielStep=.053;
export function bayCode(width,face,upper=false){
  const value=upper?(width-upperMin)/upperStep:(width-minimum)/increment;
  const bin=Math.min(41,Math.max(0,Math.round(value)));
  return 2*(1+bin*3+face);
}

// Upper bays come in four projections, with shorter attic lights and a
// larger range of widths. The spare vertical UV identifies their profile.
// Each pair of endpoints remains a unit apart on both texture axes.
export function tagOriel(g,width,height,face,depthIndex){
  const x=bayCode(width,face,true);
  const rows=Math.max(0,Math.min(30,Math.round((height-lowerLight)/lightStep)));
  const y=2*(1+4*rows+depthIndex);
  for(let i=3*(g.count-4);i<3*g.count;i+=3){
    g.attrib[i]+=x;
    g.attrib[i+1]+=y;
  }
}

// In room coordinates x runs along the building, y points down as in
// the canvas atlas and z goes into the house. Glass reflections still
// belong to each pane's own normal. No extra meshes behind the facade.
export const bayView=/* glsl */`
  float code=floor(q.x*.5+.25);
  float tier=floor(.75-.5*q.y);
  q+=vec2(-2.*code,2.*tier);
  p=q-.5;
  vec2 offset=clamp(vec2(-dot(v.xz,vec2(n.z,-n.x)),v.y)/facing,-2.,2.);
  vec2 uv=.593*p+.5+offset*vec2(.158,.113)+.124*(dye.xy-.5);
  vec2 board=.884*p+.5+offset*vec2(.058,.039)+.111*(dye.yx-.5);
  vec2 drape=p+vec2(.023,.014)*offset;
  float visible=1.,returnWall=0.,along=0.;
  if(code>0.){
    float side=mod(code-1.,3.)-1.;
    float bin=floor((code-1.)/3.);
    float edge=${minimum*.5}+bin*${increment*.5};
    float height=${glassHeight};
    vec2 bevel=vec2(${wing},${projection});
    if(tier>0.){
      edge=${upperMin*.5}+bin*${upperStep*.5};
      height=${lowerLight}+${lightStep}*floor((tier-1.)*.25);
      bevel=vec2(min(.433,.418*edge),${orielDepth}-${orielInset}+${orielStep}*mod(tier-1.,4.));
    }
    vec2 slope=normalize(bevel);
    vec2 axis=mix(n.xz,n.xz*slope.x-side*vec2(n.z,-n.x)*slope.y,abs(side));
    vec2 ray=vec2(-dot(v.xz,vec2(axis.y,-axis.x)),v.y)/max(.035,dot(v.xz,axis));
    float flank=abs(side)*(.5+side*p.x);
    float front=edge-bevel.x;
    float x=side==0.?2.*front*p.x:side*(front+flank*bevel.x);
    vec2 point=vec2(x,p.y*height);
    float z=flank*bevel.y;
    vec2 radius=vec2(edge+.116,.5*height+.202);
    vec2 travel=(radius-sign(ray)*point)/max(abs(ray),vec2(.0001));
    float rear=bevel.y+.751+.18*dye.r;
    along=min(rear,z+min(travel.x,travel.y));
    uv=.5+.5*(point+ray*(along-z))/radius;
    returnWall=1.-smoothstep(rear-.027,rear,along);
    // Lamp and table, return wall and linen hang at different depths.
    // The curtain is set just behind the two angled returns.
    float behind=bevel.y-z;
    board=.5+(point+ray*(behind+.169))/vec2(2.*edge+.062,height+.056);
    drape=(point+ray*(behind+.023))/vec2(2.*edge,height);
    visible=smoothstep(.159,.181,along-bevel.y);
    if(back==4.&&frontTile==3.)frontTile=5.;
  }
  if(dye.g>.62)uv.x=1.-uv.x;
  vec3 wall=detailTile(back,uv).rgb;
  if(returnWall>.0){
    float high=1.-smoothstep(.69,.72,uv.y);
    vec3 wood=mix(vec3(.281,.171,.116),vec3(.66,.533,.402),high);
    wood*=.69+.23*smoothstep(.26,.86,along)-.32*line(uv.y-.691,.009,aa);
    wall=mix(wall,wood,returnWall);
  }
  if(dye.b<.55)board.x=1.-board.x;
  vec4 decor=detailTile(6.+frontTile,board);
  // Save the kettle for kitchens and the bouquet for the picture
  // galleries. Other rooms retain their open view to the back wall.
  if((frontTile==5.&&back!=4.)||(frontTile==1.&&back!=3.))visible=0.;
  // Avoid stretching the last texel across a wall in a grazing view.
  float extent=max(abs(board.x-.5),abs(board.y-.5));
  decor.a*=visible*(1.-smoothstep(.466,.494,extent));
`;

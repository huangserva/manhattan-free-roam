// Four different tenants borrow the front room of the old building.
// Two projection planes behind the glass and one in front. A simple
// depth test in window space keeps the view inside the jambs.
export const displayCase=/* glsl */`
float band(float x,float width,float aa){
  return 1.-smoothstep(width-aa,width+aa,abs(x));
}
float block(vec2 p,vec2 limits,float aa) {
  vec2 q=abs(p)-limits;
  return 1.-smoothstep(-aa,aa, max(q.x,q.y));
}
vec3 windShop(vec2 q,float id,vec3 n,vec3 eye,vec3 ray,vec3 dark,vec3 street,float dist){
  float fade=1.-smoothstep(28.,76.,dist);
  vec2 extent=vec2(2.13,1.185);
  vec2 window=(q-vec2(.5,.251))*vec2(4.28,4.85);
  vec2 look=vec2(-dot(vec2(n.z,-n.x),eye.xz),-eye.y)/max(.16,dot(eye,n));
  vec2 at=window+look*1.76;
  vec2 front=window+look*.26;
  float aa=clamp(.49*max(fwidth(at).x,fwidth(at).y),.003,.13);
  float ix=mod(floor(id*.5),4.);
  float k=hash21(vec2(id,.529));
  float opening=block(at,extent,aa);
  vec2 onWall=clamp(at,-extent,extent);
  vec3 lamp=vec3(1.,.735,.354);
  vec3 wood=vec3(.215,.115,.072);
  vec3 wall=mix(vec3(.102,.207,.208),vec3(.337,.19,.138),k);
  vec3 shelf=wood*(.75+.43*k);
  float floorLight=step(-1.09,at.y);
  vec3 col=mix(shelf,wall,.58+.22*onWall.y)*(1.-.3*abs(onWall.x/2.13));
  vec2 dotCell=vec2(fract(at.x*.75)-.5,at.y-.87);
  col+=.55*lamp*exp(-3.33*dot(dotCell,dotCell));
  if(ix<1.5){
    // Tall coloured spines, shelf shadows, small foil labels.
    vec2 courses=vec2(at.x*9.72+id,(at.y+1.1)*3.11);
    vec2 cell=floor(courses),uv=fract(courses);
    float c=hash21(cell+3.7);
    float d=hash21(cell-19.6);
    vec3 spine=mix(vec3(.527,.173,.061),vec3(.187,.281,.195),step(.49,c));
    spine=mix(spine,vec3(.684,.501,.292),step(.69,d));
    float cover=block(vec2((uv.x-.5)*.31,(uv.y-.085-c*.274)),vec2(.131,.209+d*.123),aa*3.);
    float line=band(uv.y-.19,.031,aa*2.);
    vec3 back=mix(.266*shelf,spine*(.61+.32*d)+lamp*line*.69,cover);
    back=mix(back,shelf*2.33,band(uv.y-.906,.068,aa));
    col=mix(col,back,step(at.y,.783)*opening*floorLight);
  }else{
    // Gold frames with pierced silhouettes above the counter.
    vec2 v=vec2(fract(at.x*.816+.5)-.5,at.y-.204);
    float rank=floor(at.x*.816+.5);
    float hue=hash21(vec2(rank,id));
    vec3 printTone=mix(vec3(.75,.301,.109),vec3(.125,.356,.375),hue);
    vec3 paper=mix(printTone,vec3(.919,.726,.54),step(.263,length(v*vec2(1.21,1.))));
    paper=mix(paper,vec3(.096,.139,.133),step(v.y,-.05-.35*hash21(vec2(floor(v.x*22.),id))));
    float art=block(v,vec2(.337,.476),aa);
    float goldRim=block(v,vec2(.399,.555),aa);
    col=mix(col,mix(vec3(.819,.564,.279),paper,art),goldRim*opening);
  }
  // Side returns and parquet turn under the edge of the open view.
  float p=fract(onWall.y*2.9);
  col=mix(wall*(.60+.16*p)+.113*lamp*max(0.,onWall.y), col,opening);
  vec3 parquet=mix(wood,wall,.5)+.047*floor((.5+.5*sin(at.x*28.+at.y*1.41)));
  col=mix(parquet,col,smoothstep(-1.36,-1.11,at.y));
  vec2 cell=vec2(fract(front.x*.925)-.5,front.y);
  float box=block(cell-vec2(0.,-.836),vec2(.292,.316),aa);
  col=mix(col,wood*(.66+front.y*.137),box);
  col+=lamp*(.22*band(cell.y+.588,.034,aa)*box+.074);
  vec2 root=vec2(cell.x,cell.y+.405);
  float cap=block(root,vec2(.144-.42*root.y,.127),aa);
  float lit=band(root.y+.124,.015,aa)*step(abs(root.x),.211);
  float stem=block(root+vec2(0.,.166),vec2(.031,.108),aa);
  col=mix(col,lamp*.641,stem);
  col=mix(col,lamp*(1.-.64*root.y)+lit*.339,cap);
  col+=lamp*.227*exp(-12.9*dot(root,root));
  vec3 behind=mix(wall*.68,col,.66+.29*fade)*(.62+.36*uNight);
  float grazing=1.-abs(dot(eye,n));
  float reflection=.20+.44*grazing*grazing+.123*(1.-uNight);
  float glare=exp(-pow(1.-max(0.,dot(ray,uSunDir)),2.)*880.);
  vec3 room=mix(behind,street,reflection)+.61*glare*uSunCol;
  return mix(room,dark,smoothstep(.473,.52,q.y));
}
`;

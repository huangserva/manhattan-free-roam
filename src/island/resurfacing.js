// Local resurfacing tends to follow the utility or the direction of the roller.
// Work in metres and retain the original paint layer above the new tar.
export const pavingCuts=/* glsl */ `
  void resurface(inout vec3 asphalt,vec4 a,float strength,float key,vec2 aa,
                 float grain,float lump,float wander,float halfRoad){
    if(strength<.012||halfRoad<3.78||a.z<36.)return;
    float side=key<.46?1.:-1.;
    float pickup=fract(key*8.3),gap=fract(key*29.71);
    // One off-centre patch at most every forty-seven metres. A second
    // saw cut leads away from the panel on a subset of streets.
    float centre=floor(a.y/47.)*47.+15.3+gap*14.;
    float size=.69+1.14*pickup;
    vec2 t=vec2(a.x-side*min(halfRoad-size-.42,.66+1.56*gap),a.y-centre);
    float h=1.35+5.6*fract(key*11.7);
    float chop=.084*(lump-.5)+.042*grain;
    if(pickup>.21&&abs(t.y)<h+1.08&&centre+h+8.<a.z){
      t.x+=t.y*(.052*pickup-.026);
      vec2 e=abs(t)-vec2(size,h);
      float cut=max(e.x,e.y)+chop;
      float px=clamp(e.x>e.y?aa.x:aa.y,.001,.22);
      float smoothFill=1.-smoothstep(-px,px,cut);
      float edge=(1.-smoothstep(.013,.034+px,abs(cut-.008)))*(1.-smoothstep(.023,.15,px));
      float ragged=1.-smoothstep(.026,.085+px,abs(cut+.022));
      float cool=1.-.08*gap+.041*grain;
      vec3 colour=mix(vec3(.785,.796,.812),vec3(1.063,1.04,1.007),step(.7,gap))*cool;
      asphalt*=mix(vec3(1.),colour,smoothFill*strength);
      asphalt*=1.-strength*(.286*edge+.087*ragged);
    }
    if(a.z<59.||gap<.21)return;
    float dx=abs(a.x+side*(.51+pickup*1.51)+.125*wander+.115*(lump-.5)+chop*.41);
    float fade=smoothstep(.025,.17,.46-abs(fract(a.y/47.)-.5));
    float px=clamp(aa.x+.14*aa.y,.001,.15);
    float seam=1.-smoothstep(.009,.025+px,dx);
    asphalt*=1.-.62*strength*seam*fade*(1.-smoothstep(.017,.088,px));
  }
`;

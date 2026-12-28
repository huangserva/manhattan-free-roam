// A ray from the eye is intersected with a shallow gallery behind each
// pane. The tiled floor, jambs and picture rail are in room metres. Framed
// work and lamps sit in front of the back wall, behind street reflections.
export const arcadeGlass=rows=>/* glsl */`
vec4 hallTile(float key, vec2 uv){
  vec2 slot=vec2(mod(key,8.),${2*rows-4}.+floor(key*.125));
  return texture2D(uDisplays,(slot+clamp(uv,.016,.984))*vec2(.125,1./${rows*2}.));
}
vec3 hallLight(vec2 uv, vec3 pigment, vec3 v, vec3 n, vec3 at, float facing, float id, float aa, float dist){
  vec3 code=floor(pigment*255.+.5);
  vec2 size=code.rg*vec2(.0625,.03125);
  vec2 offset=(vec2(uv.x,1.-uv.y)-.5)*size;
  if(id==252.){
    vec2 arch=vec2(2.*uv.x-1.,max(0.,1.-uv.y/.32));
    if(dot(arch,arch)>1.)discard;
  }
  float tile=mod(code.b,12.);
  float seed=fract(code.b/30.);
  vec2 ray=vec2(-dot(v.xz,vec2(n.z,-n.x)),-v.y)/facing;
  vec2 halfSize=size*.5+vec2(.61,.23);
  vec2 t=(halfSize-sign(ray)*offset)/max(abs(ray),vec2(.00001));
  float depth=3.35+1.24*seed;
  float z=min(min(t.x,t.y),depth);
  vec2 hit=offset+ray*z;
  vec2 q=hit/halfSize;
  vec3 amber=vec3(1.,.82,.544);
  vec3 ink=vec3(.055,.078,.097);
  vec3 wall=id==252.?vec3(.593,.411,.244):id==253.?vec3(.371,.282,.217):vec3(.692,.66,.573);
  float blur=min(.34,aa*(1.4+z)*size.x);
  float shine=.34+.76*uNight;
  float furnishingId=mod(code.b,5.);
  float group=floor(code.b/12.);
  vec3 col;
  if(z==t.y){
    vec2 xy=vec2(hit.x,z*.865);
    vec2 slabs=abs(fract(xy*vec2(1.04,1.27))-.5);
    float groove=1.-smoothstep(.013,.016+blur,max(.0,.5-max(slabs.x,slabs.y)));
    float fade=1.-smoothstep(.022,.096,blur);
    if(hit.y>0.){
      col=wall*(.431-.22*groove*fade);
      vec2 slot=vec2(abs(hit.x)/halfSize.x-.69,z-1.7);
      col+=amber*shine*line(slot.x,.025,blur*.25)*(1.-smoothstep(1.05,1.17,abs(slot.y)));
    }else{
      float poolLight=1.-smoothstep(.15,halfSize.x,abs(hit.x));
      col=mix(ink,wall,.19+.29*seed)+amber*.19*poolLight;
      col*=1.-.41*groove*fade;
      col+=amber*(.106+.123*shine)*line(abs(q.x)-.61,.083,.182);
    }
  }else{
    float frieze=line(q.y+.71,.026,blur*.25);
    float lower=smoothstep(-.75,-.65,q.y);
    col=wall*(.39+.41*lower-.17*frieze);
    float foot=smoothstep(-1.,-.74,q.y);
    col*=.6+.4*foot;
    if(z==t.x){
      // Fluted stone pilasters between walnut panels at either end.
      float flutes=abs(fract(z*1.29)-.5);
      float gilt=line(flutes-.24,.022,.012+blur*.22);
      col*=.70+.32*smoothstep(.15,.26,flutes);
      col+=amber*(.052+.18*shine)*gilt*(1.-smoothstep(.06,.21,blur));
      col+=amber*.22*exp(-4.3*dot(vec2(z-1.25,q.y-.3),vec2(z-1.25,q.y-.3)));
    }else{
      // Distinct back walls: some have full-height bays, others display
      // original prints. The number belongs to the bay, not the whole block.
      if(tile>=8.){
        col=hallTile(tile,q*vec2(.5,-.5)+.5).rgb;
        col*=.68+.24*foot+.21*float(tile==10.);
      }else{
        vec2 u=q*vec2(1.46+seed*.43,1.69)-vec2(0.,.114);
        u.x+=(fract(.386*group)-.5)*.153;
        float box=max(abs(u.x),abs(u.y));
        col=mix(col,ink*.79,1.-smoothstep(1.,1.01+blur,box));
        col+=amber*line(box-.94,.012,.016+blur*.4)*.56;
        if(box<.87){
          vec3 art=hallTile(tile,u*vec2(.574,-.574)+.5).rgb;
          col=mix(art,wall,.12)*(.63+.32*smoothstep(-.86,.7,u.y));
        }
      }
      col+=amber*(.19+.21*shine)*exp(-5.*dot(q-vec2(.1,.82),q-vec2(.1,.82)));
    }
    col*=.82+.18*smoothstep(.0,.47,1.-abs(q.y));
  }
  col*=.64+.12*seed+.12*uNight;
  float relief=.87+.556*seed;
  if(z>relief && furnishingId<4.){
    // Furnishings are measured from the floor. Keep a chair the same
    // height behind a tall office pane and a smaller carriage-house light.
    vec2 eye=offset+ray*relief;
    float span=min(3.68,size.x*.97+.29);
    float shift=(fract(.791*group)-.5)*min(size.x*.24,.73);
    float bottom=eye.y+halfSize.y;
    float H=clamp(size.y,2.65,3.285);
    vec2 plan=vec2((eye.x-shift)/span+.5,1.-bottom/H);
    if(mod(group,2.)>.5)plan.x=1.-plan.x;
    if(max(abs(plan.x-.5),abs(plan.y-.5))<.5){
      vec4 furnishing=hallTile(12.+furnishingId,plan);
      float shadow=1.-smoothstep(.0,.25,bottom);
      float warm=.32+.46*shine;
      vec3 tone=mix(vec3(.8,.85,.94),vec3(1.,.84,.67),warm);
      col=mix(col,furnishing.rgb*tone*(.648+.265*shine-.29*shadow),furnishing.a);
    }
  }
  // A separate hanging pendant casts a narrow pool behind it. Its cord
  // and the art do not stick to the glass as a rider moves sideways.
  if(z>1.49 && mod(code.b,3.)!=1.){
    vec2 bulb=offset+ray*1.49-vec2(.17-seed*.34,.221*size.y);
    float w=aa*size.y;
    float cord=line(bulb.x,.009,.003+w)*step(.034,bulb.y);
    col=mix(col,ink,cord*(1.-smoothstep(.012,.081,w)));
    vec2 r=vec2(max(.0,abs(bulb.x)-(id==253.?.35:.086)),bulb.y);
    float lamp=length(r);
    col=mix(col,amber*1.21,1.-smoothstep(.104,.121+w,lamp));
    col+=amber*.34*shine*exp(-14.*dot(r,r));
  }
  vec3 sky=mix(vec3(.46,.657,.792),vec3(.09,.16,.25),uNight);
  float ghost=fract(group*.435)-.5;
  vec3 normal=normalize(n+vec3(n.z,.63,-n.x)*(.024*ghost));
  vec3 reflected=opposite(at,reflect(-v,normal),sky,dist);
  float daylight=1.-uNight;
  float fresnel=.139+.131*daylight+.574*pow(max(0.,1.-facing),2.53);
  float raking=dot(normal,uSunDir);
  col*=.77+.121*max(.0,raking)+.17*uNight;
  float bevel=1.-smoothstep(.0,.09,min(uv.x,1.-uv.x));
  col*=1.-.43*bevel;
  // Small glints on the lower rail rather than a flat, fully lit pane.
  col+=amber*line(uv.y-.964,.0019,.006+aa)*(.063+.12*daylight);
  col+=vec3(.072,.105,.128)*daylight*smoothstep(.22,.89,1.-uv.y);
  float rim=min(.5-abs(uv.x-.5),.5-abs(uv.y-.5));
  return mix(col*(.65+.35*smoothstep(0.,.048,rim)),reflected,fresnel);
}
`;

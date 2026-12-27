// Shared by the city shell and moving detail tiles. Keep image imports
// outside this module so shader and map tests can run without the DOM.
export const weatherMaps={
  uPlane:{value:null},uPlaneOn:{value:0},
  uRepair:{value:null},uRepairOn:{value:0},
  uTurf:{value:null},uTurfOn:{value:0},
  uFinish:{value:null},uFinishOn:{value:0}
};

// Start only after the original sidewalk texture has had a chance to load.
// No tile waits for optional scans. Each can fail or fade in independently.
export function extraScans(tile,urls,uniforms=weatherMaps){
  const layers=[];
  let started=false;
  return function update(active,autumn,clock){
    const enabled=active&&autumn>0;
    if(!started&&enabled){
      started=true;
      for(const [name,url] of Object.entries(urls)){
        tile(url).then(({value})=>{
          uniforms[name].value=value;
          layers.push({stage:uniforms[name+'On']});
        }).catch(e=>console.warn('Optional street finish',name,e));
      }
    }
    // A visit to the snow route or a switch to the lightweight mode
    // must yield the same surface as starting there with an empty cache.
    for(const f of layers){
      if(!enabled){f.stage.value=0;continue;}
      if(f.ready){f.stage.value=1;continue;}
      f.begin??=clock;
      const t=Math.min(1,Math.max(0,(clock-f.begin)/820));
      f.stage.value=t*t*(3-2*t);
      f.ready=t===1;
    }
  };
}

// Pigments in display space. Sample once at physical scale and again
// on a much larger oblique grid for the patches of senescent lawn.
export const parkFloor=/* glsl */`
  uniform sampler2D uTurf,uSoil;
  uniform vec3 uRootSite;
  uniform float uAutumn,uTurfOn;
  void autumnGround(inout vec3 col,vec3 p,float viewDistance,float mottle){
    float autumn=uAutumn*(1.-uSnow);
    float coverage=autumn*uTurfOn*(1.-smoothstep(49.,103.,viewDistance));
    vec2 q=p.xz*.5;
    vec2 dx=dFdx(q),dy=dFdy(q);
    col*=mix(vec3(1.),vec3(1.022,.873,.791),autumn);
    if(coverage<.001)return;
    mat2 wide=mat2(.119,.092,-.092,.119);
    vec3 s=textureGrad(uTurf,q,dx,dy).rgb;
    vec3 bed=textureGrad(uTurf,wide*q,wide*dx,wide*dy).rgb;
    float shade=vnoise(q*.33+.44);
    float straw=smoothstep(.32,.69,.59*mottle+.41*shade+1.19*(bed.r-bed.g-.077));
    float coarse=clamp((bed.g-.515)*2.95,-.46,.36);
    vec3 bedTone=mix(vec3(.824,.932,.742),vec3(1.265,.953,.778),straw);
    vec3 leaf=s-vec3(.592,.515,.350);
    vec3 place=col*mix(bedTone,vec3(.83,.92,.82),.23)*(.918+.56*coarse+.22*(shade-.5));
    vec3 flecks=clamp(leaf*2.79,vec3(-.69),vec3(.83));
    place*=1.+flecks;
    if(viewDistance<38.&&uRootSite.z>0.){
      vec2 uv=(p.xz-uRootSite.xy)*uRootSite.z+.5;
      float worn=textureLod(uSoil,uv,0.).r*(1.-smoothstep(22.,38.,viewDistance));
      float root=smoothstep(.12,.62,worn-.42*leaf.g);
      vec3 earth=vec3(.272,.172,.098)*(1.+.65*coarse+.42*flecks.g);
      place=mix(place,earth,root*smoothstep(.0,.22,worn));
      place*=1.-.53*worn;
    }
    col=mix(col,place,coverage);
  }
`;

// Aerial Asphalt 01 covers a thirty-metre patch. Preserve its actual
// tyre arcs across streets, independent of road-segment boundaries.
export const oldTar=/* glsl */`
  uniform sampler2D uRepair;
  uniform float uRepairOn;
  void scuff(inout vec3 base,vec2 g,vec2 dx,vec2 dy,float amount,float rut){
    if(uRepairOn*amount<.001)return;
    mat2 spin=mat2(.992,.123,-.123,.992);
    float worn=textureGrad(uRepair,spin*g,spin*dx,spin*dy).r;
    float burnish=clamp((worn-.389)*1.87,-.48,.41);
    float salt=smoothstep(.41,.491,worn);
    base*=1.+amount*uRepairOn*(burnish*(.81-.22*rut)-.023);
    base+=vec3(.011,.009,.007)*amount*uRepairOn*salt;
  }
`;

// Apply a weathered painted surface across several courses at a time.
// The fine structure still comes from the real brick and stone maps.
export const agedPaint=/* glsl */`
  uniform sampler2D uFinish;
  uniform float uFinishOn;
  float wash(vec2 wall){
    if(uFinishOn<=0.)return 0.;
    vec2 p=wall/2.;
    vec2 dx=dFdx(p),dy=dFdy(p);
    mat2 across=mat2(.243,-.032,.035,.318);
    float patina=textureGrad(uFinish,p,dx,dy).r;
    float mottled=textureGrad(uFinish,across*p,across*dx,across*dy).r;
    return clamp(5.29*(patina-.645)+6.55*(mottled-.645),-.42,.28)*uFinishOn;
  }
`;

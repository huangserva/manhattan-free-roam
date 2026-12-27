// Flush castings in the same metre coordinates as the road paint. Only
// inside the near-surface pass and clear of zebra crossings. A constant
// key per strip avoids a moving pattern under the front wheel.
export const utilityCovers=/*glsl*/`
  float castEdge(float r,float w,float aa){
    return 1.-smoothstep(w-aa,w+aa,abs(r));
  }
  void streetCast(inout vec3 road,vec2 q,float pixel,float strength,float grain,float seed){
    vec2 b=abs(q);
    if(max(b.x,b.y)>.57)return;
    float radius=.346+.061*fract(seed*.113);
    float R=length(q),d=R-radius;
    float w=clamp(pixel*.56,.001,.09);
    float fine=1.-smoothstep(.013,.063,pixel);
    float joint=mix(max(b.x,b.y)-radius-.053,d-.048,step(27.,seed));
    float wear=castEdge(joint+.017*grain,.022,w);
    road*=1.-strength*(.26*wear+.145*(1.-smoothstep(-w,w,joint)));
    if(d>.078)return;
    float cap=1.-smoothstep(-w,w,d);
    // Raised diamond tread and outer roll, with a lower, oxidised lip.
    vec3 paint=mix(vec3(.209,.205,.194),vec3(.312,.238,.175),fract(seed*.256));
    float spec=(-q.x+.4*q.y)/radius;
    float lip=castEdge(d+.021,.013,w),gap=castEdge(d+.042,.008,w);
    float ring=castEdge(d+.067,.008,w);
    float nut=castEdge(R-.079,.008,w);
    float coin=1.-smoothstep(.065-w,.065+w,R);
    vec2 a=mat2(.8,-.6,.6,.8)*q;
    vec2 cell=abs(fract(a/.046)-.5)*.046;
    float grip=(1.-smoothstep(.013-w,.013+w,cell.x+cell.y))*fine;
    float holes=length(abs(a)-vec2(.013,.192));
    float keyhole=1.-smoothstep(.017-w,.017+w,holes);
    float inside=(1.-smoothstep(-.091-w,-.091+w,d))*(1.-coin);
    paint*=1.+grain*.253+.084*spec-.149*inside+inside*grip*.61;
    paint+=vec3(.11,.106,.096)*(lip*(1.+.56*spec)+coin*.47+ring*.78);
    paint*=1.-fine*min(.91,.812*gap+.59*nut+.88*keyhole);
    road=mix(road,paint,cap*strength);
  }
  void utilityRun(inout vec3 road,vec4 a,vec4 b,float pixel,float fade,float grain,float key,float section){
    // Leave some blocks intact. Keep away from crosswalks, bike lanes,
    // parking stripes and the centre line of two-way streets.
    float seed=mod(71.*key+53.*section+29.*floor(b.x+.5),101.);
    float at=12.+section*31.+mod(19.*seed,12.);
    if(seed>=72.||a.z<at+10.||abs(a.y-at)>.57||a.w<2.24)return;
    float side=mod(seed,2.)<.5?-1.:1.;
    float offset=a.w*(.34+.31*mod(17.*seed,19.)/19.);
    if(mod(b.y,2.)>.5&&mod(b.x,2.)>.5)offset=a.w*(.031+.133*mod(seed,13.)/13.);
    vec2 q=a.xy-vec2(side*offset,at);
    streetCast(road,q,pixel,fade,grain,seed);
  }
`;

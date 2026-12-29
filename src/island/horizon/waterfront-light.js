import {ShaderMaterial} from 'three';
import {COMMON,env} from '../../shaders.js';
import {atlas} from './optics.js';

// Integrate perforations over a pixel. The mean of a distant window
// strip stays lit instead of blinking as a flight crosses a texel.
const light=/* glsl */`
float bands(float u,float size,float width){
  float scale=max(.003,width);
  vec2 e=vec2(u-.5*scale,u+.5*scale)+size*.5;
  vec2 mass=floor(e)*size+min(fract(e),size);
  return clamp((mass.y-mass.x)/scale,0.,1.);
}
vec3 envelope(float style,float h,float r){
  if(style<.5)return mix(vec3(.42,.234,.169),vec3(.724,.456,.319),r);
  if(style<1.5)return mix(vec3(.51,.469,.431),vec3(.843,.776,.654),r);
  if(style<2.5)return mix(vec3(.248,.279,.302),vec3(.727,.711,.671),r);
  if(style<3.5)return mix(vec3(.107,.168,.243),vec3(.394,.506,.597),r);
  if(style<4.5)return mix(vec3(.105,.166,.186),vec3(.347,.495,.475),r);
  if(style<5.5)return mix(vec3(.585,.473,.368),vec3(.851,.785,.625),r);
  if(style<6.5)return mix(vec3(.384,.216,.18),vec3(.668,.497,.349),r);
  if(style<7.5)return vec3(.388,.394,.409);
  if(style<8.5)return vec3(.199,.437,.374);
  if(style<9.5)return mix(vec3(.259,.326,.38),vec3(.626,.672,.699),r);
  if(style<11.5)return vec3(.628,.353,.22);
  return mix(vec3(.274,.263,.236),vec3(.541,.49,.424),r);
}
vec3 clockFace(vec2 q,vec3 col){
  float r=length(q);
  float a=atan(q.y,q.x);
  float face=1.-smoothstep(2.86,3.18,r);
  float hour=step(.8,cos(12.*a))*smoothstep(1.95,2.33,r);
  float hands=step(.981,cos(a-.53))*step(r,2.16)+step(.969,cos(a-2.61))*step(r,1.49);
  vec3 dial=vec3(1.,.89,.626)*(.69+.85*uNight);
  return mix(col,mix(dial,vec3(.143,.105,.09),clamp(hour+hands,0.,1.)),face);
}
`;

export function quayMaterial(){
  return new ShaderMaterial({
    name:'East River foundries and Hudson curtain walls',
    uniforms:{...env},
    vertexShader:/* glsl */`
      attribute vec4 aFront;
      attribute vec3 aHouse;
      varying vec4 section;
      varying vec3 wp;
      flat varying vec3 n,house;
      void main(){
        wp=position;n=normal;section=aFront;house=aHouse;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:COMMON+atlas+light+/* glsl */`
      varying vec4 section;
      varying vec3 wp;
      flat varying vec3 n,house;
      uniform sampler2D uClouds;
      void main(){
        float style=house.x,seed=house.y,H=house.z,y=wp.y;
        float wallH=floor((section.w-section.z)*10.+.5)*.1;
        float roof=step(.5,n.y),sun=max(0.,dot(n,uSunDir));
        vec3 eye=wp-cameraPosition;
        float dist=length(eye),a=smoothstep(0.,max(18.,H),y);
        float wear=fract(seed*17.51);
        vec3 base=envelope(style,H,seed*.55+.45*wear);
        vec3 emit=vec3(0.),spec=vec3(0.);
        float ambient=.72+.28*smoothstep(0.,21.,y);
        float cap=section.w-y;
        if(roof>.5){
          float ac=fract(seed*11.);
          vec2 p=section.xy;
          vec2 dx=fwidth(p);
          vec2 plate=p*vec2(.32,.22);
          float seal=bands(plate.x,.03,dx.x*.32)+bands(plate.y,.028,dx.y*.22);
          float grit=vnoise(p*.139);
          vec3 fill=mix(vec3(.227,.217,.218),vec3(.676,.646,.597),ac);
          float plant=bands(p.x*.103+seed,.33,dx.x*.103)*bands(p.y*.137,.41,dx.y*.137);
          float slats=bands(p.x*.99,.34,dx.x);
          base=fill*(.86+.208*grit-.22*seal);
          base=mix(base,vec3(.22,.247,.262)*(.87+slats*.34),plant*.64);
          if(style>7.5&&style<8.5)base=vec3(.166,.391,.352)*(.93+.21*grit);
          if(style>11.5)base=vec3(.435,.408,.367);
          base=mix(base,SNOW,(.63+.36*grit)*uSnow);
          ambient=.97;
        }else if(style>12.5){
          float pile=bands(section.x/6.,.161,fwidth(section.x)/6.);
          base=mix(vec3(.248,.232,.192),vec3(.57,.54,.488),smoothstep(.1,1.33,y))*(1.-pile*.51);
          emit+=vec3(.164,.093,.042)*smoothstep(.55,1.55,y);
        }else{
          float glass=step(1.5,style)*(1.-step(4.5,style));
          float loft=step(5.5,style)*(1.-step(6.5,style));
          float copper=step(7.5,style)*(1.-step(8.5,style));
          float hall=step(9.5,style);
          float width=max(.05,floor(section.y*100.+.5)*.01),along=section.x;
          float stepX=mix(2.96+.75*seed,1.59+.48*seed,glass)+loft*1.75+hall*3.24;
          float floors=max(1.,floor(wallH/(3.08+.59*wear+.38*glass+loft*1.36+hall*3.11)+.49));
          float bays=max(1.,floor(width/stepX+.48));
          vec2 grid=vec2(along*bays/width,(y-section.z)*floors/wallH);
          vec2 cell=floor(grid);
          vec2 d=fwidth(grid);
          float scale=max(d.x,d.y);
          float u=bands(grid.x+.5,mix(.46+.17*wear,.91,glass)+loft*.17,d.x);
          float v=bands(grid.y+.456,mix(.618,.81,glass),d.y);
          float edge=min(along,width-along);
          float flank=1.-smoothstep(.26,.26+max(.36,fwidth(along)),edge);
          float sill=bands(grid.y,.083,d.y);
          float stile=bands(grid.x,.137,d.x);
          float bundles=bands(grid.x/(4.+floor(3.*seed)),.09,d.x*.22);
          float crown=1.-smoothstep(.21,.48+fwidth(y)*.54,cap);
          float ribbon=bands(y/17.5,.053,fwidth(y)/17.5);
          float w=u*v*(1.-flank)*(1.-crown);
          vec2 salt=vec2(seed*33.+floor(n.x*7.),seed*79.);
          float floorTone=hash21(vec2(cell.y,salt.y));
          float room=hash21(cell+salt);
          float blind=hash21(floor(cell*vec2(.293,.55))+salt);
          float smoothCells=smoothstep(.328,1.23,scale);
          float rib=style==5.?bundles:stile*.41;
          if(style==5.||style==1.){
            float pillar=step(37.,H)*bands(grid.x/3.,.159,d.x/3.);
            rib+=pillar*1.53;
            w*=1.-.61*pillar;
          }
          if(style==10. && wallH>12.){
            // The recessed arches and cast-iron jambs of the ferry hall.
            float sector=max(1.,floor(width/11.+.44));
            float pos=along*sector/width;
            float x=abs(fract(pos)-.5);
            float shape=length(vec2(x/.42,max(0.,wp.y-9.2)/4.2));
            float arch=1.-smoothstep(.837,1.04,shape);
            float returnEdge=1.-smoothstep(.018,.1+fwidth(pos),abs(shape-1.));
            base=mix(base,vec3(.157,.189,.185),arch);
            base+=returnEdge*vec3(.39,.332,.214);
            w=mix(w,.74*arch,1.-smoothstep(12.,13.,wp.y));
            w*=1.-.85*bands(pos*4.,.24,fwidth(pos)*4.);
            emit+=vec3(.954,.538,.239)*(returnEdge*.71+arch*.328);
          }
          float steel=glass*sill;
          base*=.978+rib*.224-.15*sill+steel*.23-.099*ribbon+.18*flank;
          base*=.945+.089*vnoise(vec2(along*.063,wp.y*.12));
          // Grey sky and the silhouettes opposite this face move with the
          // view. A horizontal mullion reflects differently from a pane.
          vec3 ray=reflect(eye/max(.001,dist),normalize(n));
          float side=1.-min(1.,abs(dot(ray,n)));
          vec2 probe=wp.xz+ray.xz*(156.+101.*wear);
          float occluder=heightAt(textureLod(uHarbor,chartUV(probe),1.63).r);
          float horizon=smoothstep(-14.,48.,y+ray.y*211.-occluder);
          float grade=smoothstep(-.28,.126,ray.y+.203*a);
          float band=.93+.084*cos((wp.y+seed*102.)*.096);
          vec3 reflected=mix(vec3(.113,.158,.194),vec3(.471,.581,.683),grade*horizon);
          reflected=mix(reflected,base,.225+.241*glass);
          float borrowed=vnoise(probe*.0098+ray.y*.83);
          reflected*=.69+.24*horizon+.14*borrowed;
          float tint=mix(.396+.28*room+.18*blind+.095*floorTone,.674,smoothCells);
          vec3 pane=reflected*(.51+.61*tint+side*side*.23)*band;
          base=mix(base,pane*(.75+.30*glass),w);
          spec=reflected*w*(.104+.285*glass)*(.47+.53*grade)*(.71+.29*horizon);
          spec+=vec3(1.,.86,.61)*(.13+.38*glass)*pow(max(0.,dot(ray,uSunDir)),175.)*w;
          float rim=smoothstep(.036,.38,cap);
          base*=.93+.17*rim;
          base=mix(base,mix(vec3(.648,.589,.512),vec3(.817,.849,.86),glass),crown*.82);
          // Offices share circuits in runs. Apartments break into smaller
          // groups, with an integrated mean further back than one pixel.
          float circuit=room*.45+floorTone*.185+blind*.365;
          float on=smoothstep(.558,.635,circuit+.056*glass);
          on=mix(on,.227+.161*glass+.133*seed,smoothCells);
          vec3 glow=mix(vec3(1.,.613,.265),vec3(.733,.874,1.),
            smoothstep(.54,.97,seed*.41+glass*.31+floorTone*.28+room*.22));
          float lobby=1.-smoothstep(4.,8.,wp.y);
          float bank=bands((wp.y+seed*21.)/(11.5+7.*wear),.265,fwidth(y)*.068);
          float run=step(.35,seed)*glass*(.066+.18*bank);
          emit+=glow*w*(on*(.624+.251*glass)+.563*lobby+run);
          emit+=vec3(.961,.61,.29)*(.182+.42*seed)*crown*step(8.,wallH)*step(17.,H);
          emit+=vec3(1.,.528,.206)*lobby*(.13+.068*bundles);
          emit+=vec3(.889,.704,.408)*(.22*crown+.037*flank)*smoothstep(37.,115.,H);
          if(style>6.5&&style<9.5){
            float louvre=bands(wp.y*1.33,.45,fwidth(wp.y)*1.33);
            base=envelope(style,H,seed)*(.67+.22*louvre+.16*stile+.18*crown);
            float lantern=step(8.5,style);
            vec3 hue=mix(vec3(1.,.642,.283),vec3(.412,.83,1.),step(.56,wear));
            emit=hue*lantern*(.215+.67*crown+.179*bundles);
            emit+=vec3(.031,.26,.202)*copper;
            spec=vec3(0.);
          }
          if(style>10.5&&style<11.5){
            base=clockFace(vec2(along-.5*width,y-50.5),vec3(.148,.364,.323));
            emit=base*.97;spec=vec3(0.);
          }
        }
        // Shadow information is in map metres. Keep the wall visible
        // underneath its own cornice and avoid darkening the top twice.
        float hit=1.;
        vec2 q=wp.xz+n.xz*7.;
        float cover=survey(chartUV(q));
        if(uNight<.997 && cover>.0){
          float nearWall=heightAt(textureLod(uHarbor,chartUV(q),1.56).r);
          ambient*=1.-.314*smoothstep(y,y+17.,nearWall)*cover;
          vec2 sunStep=uSunDir.xz/max(.1,uSunDir.y);
          float A=heightAt(textureLod(uHarbor,chartUV(q+sunStep*18.),.0).r);
          float B=heightAt(textureLod(uHarbor,chartUV(q+sunStep*72.),.84).r);
          hit*=1.-.71*smoothstep(y-5.,y+7.,max(A-18.,B-72.))*cover;
          hit*=.96-.19*smoothstep(.42,.74,texture2D(uClouds,wp.xz*.00012).r);
        }
        if(uShadowInfo.w>.01 && sun>.01 && dist<2370.)
          hit=min(hit,.22+.78*sunShadow(wp,n));
        vec3 sky=mix(uGndCol,uSkyCol,.5+roof*.5);
        float angle=.846+.149*dot(n,vec3(-.35,.98,.79))+.106*a;
        vec3 col=base*(sky*(ambient+.051)*angle+uSunCol*sun*hit);
        col+=(1.-uNight)*spec*(.7+.3*hit);
        col+=uNight*(emit+vec3(.014,.025,.05)*(.77+a)+vec3(.229,.119,.041)*exp(-max(y,0.)*.112));
        col+=vec3(.013,.023,.036)*smoothstep(480.,3100.,dist)*(1.-.43*uNight);
        gl_FragColor=vec4(applyFog(col,dist),1.);
      }`
  });
}

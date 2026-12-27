// Clear coat and glass for the normalised fleet. Pane rake, posts, quarter
// panels and belt lines come from sections of the five source meshes. A
// stable surface in car coordinates avoids mirror facets moving independently
// over the doors, especially on the original low-triangle rear windows.
export const coatFragment=/* glsl */`
  varying vec3 vCarX,vCarZ;
  uniform float uAutumn;
  uniform vec3 uZenith;

  // The source rear side glass spills past the C post of both white
  // cars. Put the underlying metal back there before fitting the seals.
  vec3 rearQuarter(vec3 rgb,vec3 p){
    if(uTrim.w>2. || p.y<uTrim.z || abs(p.x)<.5 || p.z<.744)return rgb;
    bool suv=uTrim.w==2.;
    float aft=suv?1.724:1.438;
    float area=smoothstep(.51,.623,abs(p.x))*smoothstep(.744,1.04,p.z);
    area*=1.-smoothstep(aft,aft+.231,p.z);
    area*=smoothstep(uTrim.z,uTrim.z+.094,p.y);
    area*=1.-smoothstep(suv?1.499:1.27,suv?1.58:1.364,p.y);
    return mix(rgb,max(rgb,vec3(.839,.847,.862)),area);
  }

  // Return how far inside the window this point is, in metres. Glass normals
  // follow the camber of a single pane rather than individual mesh triangles.
  float paneProfile(vec3 p, inout vec3 localN, out float paneKind){
    float type=uTrim.w,x=abs(p.x),y=p.y,z=p.z;
    bool suv=type==2.,cab=type==3.,van=type==4.,truck=type==5.;
    float d=-1., edge=-1.;
    paneKind=0.;
    if(type>5. || y<uTrim.z-.05 || x>.868)return d;
    float rake=van?.13:truck?.18:suv?.299:.40;
    float bottom=van?1.224:truck?1.065:suv?1.073:cab?.930:.95;
    float top=van?1.9:truck?1.494:suv?1.459:1.342;
    float front=van?-1.29:truck?-.856:suv?-.921:-.90;
    float back=van?2.06:truck?.697:suv?1.708:1.268;
    float split=van?-.241:truck?-.056:suv?.119:cab?.059:.111;
    float up=y-bottom;
    float door=x+(y-bottom)*rake;
    // Main window and rear quarter, tapering toward the roof and hatch.
    float lower=up-(suv?.056:.036)*smoothstep(.084,back,z);
    float upper=top-y-(suv?.036:.063)*z*z;
    float right=back-z-up*(suv?.68+.81*up:.524+2.92*up);
    if(cab)right-=.042;
    if(van||truck){upper=top-y;right=back-z;}
    float left=z-front-up*(van?1.03:truck?.644:1.44);
    float mullion=abs(z-split-(van?0.:.119*up))-(van?.079:.044);
    if(suv)mullion=min(mullion,abs(z-1.107+.295*up)-.025);
    if(van)mullion=min(mullion,min(abs(z-.588),abs(z-1.453))-.034);
    if(door>(suv?.731:truck?.713:van?.767:.665)){
      // Roll the top corners inwards to meet the roof gasket.
      vec2 bezel=vec2(min(left,right),min(lower,upper));
      d=.047-length(max(.047-bezel,0.))+max(0.,min(bezel.x,bezel.y)-.047);
      d=min(d,mullion);
      // Exclude the mirror pods from the side windows.
      d=min(d,(van?.882:suv?.859:.813)-x);
      if(d>-.038){
        localN=normalize(vec3(sign(p.x),rake-.041+.166*up,(z-.269)*.109));
        paneKind=1.;
        return d;
      }
    }
    // Windscreen. Keep the A post and black ceramic edge visible.
    if(z<-.2){
      float low=van?1.258:suv?1.102:truck?1.142:cab?.982:.966;
      float high=van?1.835:suv?1.482:truck?1.503:1.311;
      float width=van?.76:suv?.709:truck?.673:.65;
      float depth=van?-.932:suv?-.353:truck?-.667:-.357;
      edge=min(min(y-low,high-y),min(depth-z,width-x-.215*(y-low)));
      if(edge>-.038){
        localN=normalize(vec3(.246*p.x,(van?.962:truck?1.17:1.72)+.733*(y-low),-1.));
        paneKind=2.;
      }
    }else if((van&&z>2.11)||(truck&&z>.739&&z<.862)){
      float low=van?1.263:1.104;
      float high=van?1.835:1.498;
      float width=van?.718:.623;
      float uprights=van?x-.036:abs(x-.208)-.013;
      edge=min(min(y-low,high-y),min(uprights,width-x));
      if(edge>-.038){
        localN=normalize(vec3(.066*p.x,(van?.085:.032)+.057*(y-low),1.));
        paneKind=3.;
      }
    }else if(z>.75 && !truck&&!van){
      float low=suv?1.146:cab?1.106:1.124;
      float depth=suv?1.794:cab?1.084:.96;
      float width=suv?.613:cab?.611:.584;
      edge=min(min(y-low,z-depth-.107*x*x),width-x-(suv?.142:.367)*(y-low));
      edge=min(edge,(suv?1.458:cab?1.367:1.397)-y);
      if(edge>-.038){
        localN=normalize(vec3(.473*p.x,(suv?.936:cab?1.71:2.813)+1.13*(y-low),1.));
        paneKind=3.;
      }
    }
    return edge;
  }
  vec3 finishCar(vec3 col,vec3 src,vec3 world,vec3 n,vec3 V,float dist,float cover){
    vec3 p=vLocal;
    float x=abs(p.x),y=p.y,z=p.z;
    float type=uTrim.w;
    float value=dot(src,vec3(.28,.58,.14));
    float dark=1.-smoothstep(.125,.38,value);
    float fade=1.-smoothstep(30.,62.,dist);
    vec3 X=normalize(vCarX), Z=normalize(vCarZ), Y=cross(Z,X);
    vec3 face=vec3(dot(n,X),dot(n,Y),dot(n,Z));
    vec3 curved=face;
    float pane=0., edge=-1.;
    // Broad shoulder of a pressed steel door. Use the real normals at
    // creases, bumpers and wheel arches, the rolled panel over the flats.
    float side=smoothstep(.63,.922,abs(face.x))*(1.-smoothstep(1.36,2.11,abs(z)));
    if(type<=5.){
      float fold=y-uTrim.z+.063;
      float roll=.089+.176*(y-.613)+.279*exp(-abs(fold)*21.)-.158*exp(-abs(y-.419)*16.);
      curved=mix(face,vec3(sign(p.x),roll,(z-.156)*.092),side*.879);
      edge=paneProfile(p,curved,pane);
    }
    vec3 N=normalize(X*curved.x+Y*curved.y+Z*curved.z);
    vec3 ray=reflect(-V,N);
    float grazing=1.-clamp(dot(N,V),0.,1.);
    float fresnel=grazing*grazing*grazing;
    vec3 sky=mix(uFogCol,uZenith,sqrt(max(0.,ray.y)));
    vec3 ref=mix(vec3(.173,.152,.149)*(1.-.709*uNight),sky,smoothstep(-.19,.42,ray.y));
    if(dist<21. && y>.24 && cover<.97){
      vec3 street=streetReflection(world,ray,sky,uNight,uSnow,uAutumn);
      ref=mix(ref,street,1.-smoothstep(14.,21.,dist));
    }
    float dry=clamp(1.-cover,0.,1.);
    float mask=smoothstep(.087,.484,y)*dry*fade;
    float sheet=type==3.?.61:type>5.?.42:smoothstep(.178,.598,value);
    float film=sheet*(.185+.073*uSnow)+(.371+.179*dark)*fresnel+.039+.192*dark;
    // Irregular shoulders, wheel arch lips and bumpers have much rougher
    // reflections than glazing. Suppress sharp high-frequency silhouettes.
    float rough=smoothstep(.035,.21,length(fwidth(N)));
    vec3 ambient=mix(vec3(.112,.1,.094),vec3(.324,.365,.425),smoothstep(-.1,.66,ray.y));
    ambient*=1.-.664*uNight;
    vec3 varnish=mix(ref,ambient,.118+.554*rough+.09*(1.-side));
    float glint=smoothstep(.075,.679,N.y);
    float sweep=1.-smoothstep(.08,.45,abs(ray.y-.473));
    float shoulder=.087*glint+.061*sweep+.017*side;
    varnish+=vec3(.686,.871,1.18)*shoulder*(1.-.48*uNight);

    // A touch of diffuse skylight draws out the body colour in deep
    // shade without changing emergency vehicle or taxi liveries.
    if(type<=2.)col=mix(col,vec3(dot(col,vec3(.263,.619,.118))),sheet*fade*.147);
    // Colour beneath the clear coat darkens at grazing angles and in
    // the undercut below the character line, exposing the street in it.
    float density=(.116+.081*grazing+.175*(1.-smoothstep(.294,.968,y)))*sheet;
    float ledge=exp(-abs(y-uTrim.z+.063)*71.)*side;
    vec3 coat=col*(1.-density)
        +varnish*film+(.127+.168*fresnel)*ledge*(.39+ref)*(1.-.56*uNight);
    // Break shoulder and sill highlights at the two actual door joints.
    if(type<=3. && side>.12 && y<uTrim.z+.016 && y>.315){
      float door=z-(type==3.?.076:type==2.?.156:.121);
      float recess=min(abs(z-(type==2.?1.197:.993)+.43*max(0.,.69-y)), abs(z+.881));
      float seam=max(strip(door,.0042),strip(recess,.0039));
      float lip=strip(door-.009,.003);
      float moulding=strip(y-.43-.016*z,.006)*(1.-smoothstep(.79,1.,abs(z)));
      coat=mix(coat,.27*coat,seam*side)+.051*side*(lip+.76*moulding);
    }
    col=mix(col,coat,mask);
    col*=1.-.506*fade*(1.-smoothstep(.169,.548,y));
    if(dist<35.)col=mix(col,trimBody(col,src,ref,cover),1.-smoothstep(25.,35.,dist));
    if(pane>0.){
      // Bronze neutral cabin beneath the glass. Darken the tops and
      // rubber seals, keep a thinner highlight along the outer chrome.
      float alpha=clamp(.57*fwidth(edge),.001,.008);
      float seal=smoothstep(-.021-alpha,-.021+alpha,edge);
      float inside=smoothstep(-alpha,alpha,edge);
      vec3 rubber=vec3(.021,.024,.029)+.072*ref;
      vec3 chrome=(.291+.68*ref)*(1.-.49*uNight);
      vec3 frame=mix(rubber,chrome,strip(edge+.015,.0039)*(pane==1.?.801:.192));
      // A dark seat back below the head restraint. Project a short distance
      // into the cabin so the silhouette moves behind the glass.
      float eye=pane==1.?z-dot(V,Z)*.358:p.x-dot(V,X)*.346;
      float seat=pane==1.?min(abs(eye-.16),abs(eye-1.)):abs(abs(eye)-.329);
      float drop=y-dot(V,Y)*.34-uTrim.z;
      float shade=1.-smoothstep(.003,.051,length(max(vec2(seat-.091,drop-.206),0.)));
      float shine=smoothstep(.041,.248,drop)*(1.-smoothstep(.211,.403,drop));
      vec3 cabin=(.784+.803*shine-.562*shade)*vec3(.057,.071,.089)*(1.-.667*uNight);
      float haze=.091+.117*smoothstep(.228,.92,ray.y);
      vec3 veil=mix(ref,sky,haze*(1.-.81*uNight));
      vec3 glass=cabin+veil*vec3(.681,.843,.954)*(.462+.419*fresnel+.057*uSnow);
      glass*=.718+.282*smoothstep(.002,.037,edge);
      if(pane==2.){
        // Wipers rest on the lower glass. Stay within the gasket on both sides.
        float foot=type==4.?1.258:type==5.?1.142:type==2.?1.102:type==3.?.982:.966;
        float lip=y-foot-.048-.021*p.x;
        float blade=strip(lip+.039*x,.0065)*(1.-smoothstep(.488,.529,x))*
          smoothstep(.025,.043,x);
        glass=mix(glass,rubber,blade*.756);
      }else if(pane==3.){
        float wire=strip(fract(y*24.)-.5,.031);
        glass=mix(glass,vec3(.167,.098,.047),wire*.376*(1.-uNight));
        if(type==2.){
          float pivot=strip(y-1.205+.063*p.x,.008)*(1.-smoothstep(.015,.034,p.x));
          float blade=strip(y-1.219-.042*p.x,.009);
          float rear=max(pivot,blade)*(1.-smoothstep(.198,.224,abs(p.x+.189)));
          glass=mix(glass,rubber,rear*.803);
        }
      }
      col=mix(col,mix(frame,glass,inside),seal*fade*(1.-.84*cover));
    }
    return col;
  }
`;

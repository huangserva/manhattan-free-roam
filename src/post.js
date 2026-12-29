// The picture after the scene is drawn: glow round bright lights, highlights that roll off instead of
// clipping, a touch of grading and a vignette. For recordings it can also expose each frame for a real
// stretch of time (several renders averaged), which is what gives fast camera moves their motion blur.
//
// Everything in the game writes display-space colour directly (see shaders.js). The scene is drawn into
// a floating-point buffer, so lights can be brighter than white there: the glow feeds on exactly those.
//
// The glow: the bright parts of the scene at half size, shrunk again and again (each step a wider,
// softer copy), then added back together on the way up. One pass over the full picture at the end
// adds the glow and grades. The scene itself may be drawn smaller than the picture (`scale`) and
// enlarged in that last pass: that is how the game holds its frame rate on a slow graphics card.

import * as THREE from 'three';
import { env } from './shaders.js';

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

// how many times the bright parts are halved, and how much of each size goes into the glow:
// from a tight halo (a quarter of the picture's size) to a haze as wide as the picture
const LEVELS = 8;
const WEIGHTS = [0, 0.5, 0.35, 0.4, 0.35, 0.4, 0.5, 0.5];

// what is brighter than the threshold, at half size (each of the four pixels judged on its own, so a
// single bright lamp is not lost among dark neighbours); uWeight < 1 when several renders are summed
const BRIGHT = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  uniform float uThreshold, uWeight;
  varying vec2 vUv;
  vec3 bright(vec2 at) {
    vec3 c = max(texture2D(tMap, at).rgb, 0.0);
    return c * smoothstep(uThreshold, uThreshold + 0.01, dot(c, vec3(0.2126, 0.7152, 0.0722)));
  }
  void main() {
    vec2 o = uTexel * 0.5;
    vec3 c = bright(vUv + vec2(-o.x, -o.y)) + bright(vUv + vec2(o.x, -o.y)) + bright(vUv + vec2(-o.x, o.y)) + bright(vUv + o);
    gl_FragColor = vec4(c * 0.25 * uWeight, 1.0);
  }`;

// to half size, through a wide soft filter (thirteen taps), so nothing flickers as it moves
const SHRINK = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  varying vec2 vUv;
  vec3 at(float x, float y) {
    return texture2D(tMap, vUv + vec2(x, y) * uTexel).rgb;
  }
  void main() {
    vec3 c = at(0.0, 0.0) * 0.125;
    c += (at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) * 0.125;
    c += (at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, -2.0) + at(0.0, 2.0)) * 0.0625;
    c += (at(-2.0, -2.0) + at(2.0, -2.0) + at(-2.0, 2.0) + at(2.0, 2.0)) * 0.03125;
    gl_FragColor = vec4(c, 1.0);
  }`;

// back up one size, smoothly; it is laid over what is already there, of which uKeep is kept
const GROW = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  uniform float uGain, uKeep;
  varying vec2 vUv;
  vec3 at(float x, float y) {
    return texture2D(tMap, vUv + vec2(x, y) * uTexel).rgb;
  }
  void main() {
    vec3 c = at(0.0, 0.0) * 0.25;
    c += (at(-1.0, 0.0) + at(1.0, 0.0) + at(0.0, -1.0) + at(0.0, 1.0)) * 0.125;
    c += (at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) * 0.0625;
    gl_FragColor = vec4(c * uGain, uKeep);
  }`;

// one render added into a running sum
const BLEND = /* glsl */ `
  uniform sampler2D tMap;
  uniform float uWeight;
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(texture2D(tMap, vUv).rgb * uWeight, 1.0);
  }`;

// the finished picture: scene plus glow, graded
const GRADE = /* glsl */ `
  uniform sampler2D tScene, tGlow;
  uniform highp sampler2D tDepth;
  uniform vec4 uEye;
  uniform float uLocalContact, uAerial;
  uniform vec2 uTexel;
  uniform float uStrength, uSharp, uNight, uTime, uAspect, uSplash;
  varying vec2 vUv;

  // Rain beads on the rider's glasses after one crossing. The streaks
  // carry a refracted copy of the street; never warp the HUD or print.
  vec3 sprinkle(vec3 c,vec2 screen){
    vec2 tile=screen*9.1;
    vec2 cell=floor(tile);
    vec3 noise=fract(vec3(cell.xyx)*vec3(.3391,.3037,.116));
    noise+=dot(noise,noise.yxz+19.63);
    vec3 seed=fract((noise.xxy+noise.yzz)*noise.zyx);
    float t=uSplash;
    float mark=smoothstep(.208,.438,length(screen))*
      smoothstep(.02,.13,t)*(1.-smoothstep(.436+.175*seed.x,1.43,t));
    vec2 bead=fract(tile)-(.26+.48*seed.xy);
    bead.y+=min(.237,.26*seed.x*t*t);
    float radius=.033+seed.z*seed.z*.122;
    vec2 n=bead*vec2(1.,1.-.19*seed.y)/radius;
    float d=dot(n,n);
    float weight=mark*(1.-smoothstep(.63,1.10,d));
    vec2 at=clamp(vUv-.026*n*vec2(1./uAspect,1.),.001,.999);
    vec3 image=texture2D(tScene,at).rgb;
    float rim=1.-smoothstep(.001,.109,dot(n-vec2(-.3,.44),n-vec2(-.3,.44)));
    image=image*.78+rim*.72+.073*vec3(.68,.83,1.);
    return mix(c,min(image,vec3(1.)),weight*.79);
  }
  // Reconstruct camera-space positions, with the world measured in metres.
  // The inner taps close the seam under shoes and shelf brackets. The outer
  // taps pick up an overhanging sill or the end of an alley.
  vec3 positionAt(vec2 uv){
    float depth=texture2D(tDepth,uv).r;
    // Avoid subtracting nearly equal far-plane values in the harbour.
    float dist=uEye.x/((1.-depth)+depth*(uEye.x/uEye.y));
    return vec3((2.*uv-1.)/uEye.zw,-1.)*dist;
  }
  vec3 facadeSlope(vec3 a,vec3 b,float quantum){
    // One depth step on a wall a kilometre away can be taller than the
    // depth change along a pixel. Average the two slopes on a common
    // plane. Keep the local one at a silhouette or a genuine setback.
    if(abs(a.z-b.z)<quantum*3.5+.029*min(abs(a.z),abs(b.z)))return .5*(a+b);
    return abs(a.z)<abs(b.z)?a:b;
  }
  float occlusion(vec2 uv){
    vec3 p=positionAt(uv);
    if(p.z< -mix(59.,2830.,uAerial)||p.z>-.06)return 0.;
    float quantum=(p.z*p.z)*.000000059604645/uEye.x;
    float span=1.+floor(3.95*uAerial*smoothstep(154.,986.,-p.z));
    vec2 ux=vec2(uTexel.x*span,0.),uy=vec2(0.,uTexel.y*span);
    vec3 a=positionAt(uv+ux)-p,b=p-positionAt(uv-ux);
    vec3 c=positionAt(uv+uy)-p,d=p-positionAt(uv-uy);
    vec3 n=normalize(cross(facadeSlope(a,b,quantum),facadeSlope(c,d,quantum)));
    float scale=mix(.34,.87,smoothstep(2.,20.,-p.z));
    // Match the sampling radius to a building at altitude. A constant
    // metre-wide filter misses virtually every roof when flying.
    float high=uAerial*smoothstep(18.,132.,-p.z);
    scale=mix(scale,clamp(-p.z*.047,3.8,58.),high);
    vec2 radius=min(uEye.zw*(.5*scale/-p.z),uTexel*54.);
    float occ=0.;
    // Same pattern in every frame. A small interleaved rotation avoids bands
    // on the edges of cast iron work without any temporal history.
    float phase=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*(1.-.923*high);
    vec2 dir=vec2(cos(phase),sin(phase));
    for(int i=0;i<12;i++){
      float r=(float(i)+.75)/12.;
      vec2 q=uv+dir*(radius*r*r+uTexel*1.28);
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      vec3 delta=positionAt(q)-p;
      float len=length(delta);
      float bias=max(.00085-p.z*.000069,1.73*quantum);
      float h=(dot(delta,n)-bias)/(len+.0001);
      occ+=max(0.,h-.066)*(1.-smoothstep(scale*.44,scale,len));
    }
    float weight=mix(smoothstep(-59.,-19.,p.z),smoothstep(-2830.,-833.,p.z),uAerial);
    return weight*clamp(occ*mix(1.29,2.27,high)/12.,0.,.44);
  }
  void main() {
    vec3 c = max(texture2D(tScene, vUv).rgb, 0.0);
    if (uSharp > 0.0) {
      // the scene was drawn smaller than the picture: give back some of the crispness enlarging costs
      vec3 around = texture2D(tScene, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tScene, vUv - vec2(uTexel.x, 0.0)).rgb
        + texture2D(tScene, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tScene, vUv - vec2(0.0, uTexel.y)).rgb;
      c = max(c + (c - max(around, 0.0) * 0.25) * uSharp, 0.0);
    }
    if(uLocalContact>.001){
      float nearShade=uLocalContact*occlusion(vUv);
      c*=1.-nearShade*(1.-.83*smoothstep(.67,1.3,max(c.r,max(c.g,c.b))));
    }
    c += texture2D(tGlow, vUv).rgb * uStrength;
    if(uAerial>.0){
      float level=dot(c,vec3(.246,.662,.092));
      vec3 toned=mix(vec3(level),c,.91);
      vec3 base=(toned-.293)*1.084+.275;
      base+=vec3(-.003,.008,.022)*(1.-smoothstep(.21,.55,level));
      vec3 night=c*vec3(1.02,1.014,1.022)+vec3(.012,.019,.031)*(1.-smoothstep(.06,.372,level));
      c=mix(c,mix(max(vec3(.0),base),night,uNight),uAerial);
    }
    // highlights: leave everything up to 0.8 alone, then ease towards white instead of clipping
    vec3 over = max(c - 0.8, 0.0);
    c = min(c, 0.8) + 0.2 * (1.0 - exp(-over * 3.2));
    // a little more contrast and colour than the raw frame
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, mix(.969,1.1,uNight));
    c = mix(c, c * c * (3.0 - 2.0 * c), mix(.086,.22,uNight));
    // Bounce from the open sky in the street canyons. Roll off the
    // mids before the sunlit walls so materials retain their colour.
    c += (1.-uNight)*.079*(1.-smoothstep(.23,.68,l))*sqrt(c);
    // warm the lights and cool the shadows, more at night
    c *= mix(vec3(0.985, 0.995, 1.03), vec3(1.03, 1.0, 0.96), smoothstep(0.1, 0.75, l));
    // the corners fall off a little, as through a lens
    vec2 d = (vUv - 0.5) * vec2(uAspect, 1.0);
    c *= 1.0 - (.134 + .166 * uNight) * smoothstep(0.35, 1.05, length(d));
    if(uSplash>0.)c=sprinkle(c,d);
    // fine grain hides banding in skies and night gradients
    float g = fract(sin(dot(vUv * 1000.0 + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    c += g * 0.012;
    gl_FragColor = vec4(c, 1.0);
  }`;

export function createPost(renderer, scene, camera) {
  const size = new THREE.Vector2(); // the picture, in real pixels
  const drawn = new THREE.Vector2(); // what the scene is drawn at: the picture times `scale`
  renderer.getDrawingBufferSize(size);
  let scale = 1, samples = 4;
  const target = (w, h, options) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  // the scene itself: multisampled for the game; plain for exposures, whose many jittered renders do that job
  let sceneRT = null, plainRT = null, sumRT = null, levels = [];
  const build = () => {
    for (const t of [sceneRT, plainRT, sumRT, ...levels]) if (t) t.dispose();
    drawn.set(Math.max(2, Math.round(size.x * scale)), Math.max(2, Math.round(size.y * scale)));
    sceneRT = target(drawn.x, drawn.y, { samples, depthBuffer: true, depthTexture: new THREE.DepthTexture(drawn.x,drawn.y,THREE.UnsignedIntType) });
    plainRT = sumRT = null; // made when a recording first needs them
    levels = [];
    for (let i = 0, w = drawn.x, h = drawn.y; i < LEVELS; i++) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      levels.push(target(w, h));
    }
  };
  build();

  const material = (fragmentShader, uniforms, options) =>
    new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...options });
  const texel = () => ({ value: new THREE.Vector2() });
  const bright = material(BRIGHT, { tMap: { value: null }, uTexel: texel(), uThreshold: { value: 1 }, uWeight: { value: 1 } });
  const shrink = material(SHRINK, { tMap: { value: null }, uTexel: texel() });
  // what is drawn + what was there * the alpha that is drawn
  const grow = material(GROW, { tMap: { value: null }, uTexel: texel(), uGain: { value: 1 }, uKeep: { value: 1 } },
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const blend = material(BLEND, { tMap: { value: null }, uWeight: { value: 1 } });
  const grade = material(GRADE, {
    tDepth:{value:null},uEye:{value:new THREE.Vector4()},uLocalContact:{value:0},uAerial:{value:0},
    tScene: { value: null }, tGlow: { value: null }, uTexel: texel(), uStrength: { value: 0 }, uSharp: { value: 0 },
    uNight: env.uNight, uTime: env.uTime, uAspect: { value: 16 / 9 }, uSplash: {value:0},
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blend);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene(), quadCam = new THREE.Camera();
  quadScene.add(quad);
  // draws one of the above over the whole of `into` (null: the screen); every pass either replaces all of
  // it or adds to it, so nothing is cleared first
  const pass = (mat, into, adding = false) => {
    if (mat !== grow) mat.blending = adding ? THREE.AdditiveBlending : THREE.NoBlending;
    quad.material = mat;
    renderer.setRenderTarget(into);
    renderer.render(quadScene, quadCam);
  };

  // the bright parts of one render, into the first glow level (added to what is there if not `first`)
  const gather = (texture, weight, first, src=drawn) => {
    bright.uniforms.tMap.value = texture;
    bright.uniforms.uTexel.value.set(1 / src.x, 1 / src.y);
    // glow: gentle by day (sun on glass and pale stone), generous at night (windows, signs, screens)
    bright.uniforms.uThreshold.value = 0.97 - 0.17 * env.uNight.value;
    bright.uniforms.uWeight.value = weight;
    pass(bright, levels[0], !first);
  };
  // from the gathered bright parts and the scene to the finished picture on screen
  const finish = (texture,photo=null) => {
    for (let i = 1; i < LEVELS; i++) {
      shrink.uniforms.tMap.value = levels[i - 1].texture;
      shrink.uniforms.uTexel.value.set(1 / levels[i - 1].width, 1 / levels[i - 1].height);
      pass(shrink, levels[i]);
    }
    for (let i = LEVELS - 2; i >= 0; i--) {
      grow.uniforms.tMap.value = levels[i + 1].texture;
      grow.uniforms.uTexel.value.set(1 / levels[i + 1].width, 1 / levels[i + 1].height);
      grow.uniforms.uGain.value = i === LEVELS - 2 ? WEIGHTS[LEVELS - 1] : 1;
      grow.uniforms.uKeep.value = WEIGHTS[i];
      pass(grow, levels[i]);
    }
    const lens=photo?.lens||camera, pixels=photo?.size||drawn;
    const pr=lens.projectionMatrix.elements;
    grade.uniforms.uEye.value.set(lens.near,lens.far,pr[0],pr[5]);
    const altitude=THREE.MathUtils.smoothstep(lens.position.y,17,122);
    grade.uniforms.uAerial.value=altitude;
    grade.uniforms.uLocalContact.value=(photo||scale>=.69)?Math.max(scene.userData.contactShade||0,altitude*(1.-.57*env.uNight.value)):0;
    grade.uniforms.tDepth.value=(photo?.buffer||(texture===sceneRT.texture?sceneRT:plainRT)).depthTexture;
    grade.uniforms.tScene.value = texture;
    grade.uniforms.tGlow.value = levels[0].texture;
    grade.uniforms.uTexel.value.set(1 / pixels.x, 1 / pixels.y);
    grade.uniforms.uStrength.value = 0.15 + (0.24+.087*altitude) * env.uNight.value;
    grade.uniforms.uSharp.value = photo ? .08 : scale < 0.99 ? 0.6 * Math.min(1, (1 - scale) * 4) : 0;
    grade.uniforms.uSplash.value = photo ? 0 : scene.userData.lensSpray||0;
    grade.uniforms.uAspect.value = photo ? pixels.x/pixels.y : size.x / Math.max(size.y, 1);
    pass(grade, photo?.out||null);
  };
  // the passes above must not clear, whatever the renderer is set to
  const quietly = (work) => {
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    try {
      work();
    } finally {
      renderer.autoClear = auto;
      renderer.setRenderTarget(null);
    }
  };

  // Keep main-view culling out of reflections, shadow maps and gameplay.
  // Exposure samples have their own view offsets and must be tested separately.
  // In Three r170 a mesh with a hidden material registers its attributes
  // during projection, but is omitted from the draw list. Borrow only the
  // buffers, never change the world mesh, its layers or its render hooks.
  let upload,queued;
  const drawScene = (lens=camera) => {
    const {winterView:view,streetWindow}=scene.userData;
    try {
      view?.apply(lens);
      streetWindow?.apply(lens);
      if(queued){
        upload.geometry=queued;
        scene.add(upload);
      }
      renderer.render(scene, lens);
    } finally {
      if(queued){
        scene.remove(upload);
        upload.geometry=null;
        queued=null;
      }
      streetWindow?.restore();
      view?.restore();
    }
  };

  const halton = (i, base) => {
    let f = 1, r = 0;
    while (i > 0) {
      f /= base;
      r += f * (i % base);
      i = Math.floor(i / base);
    }
    return r;
  };

  // One extra exposure when the street performer reacts. Draw from the
  // live scene with the same film response but a separate, fixed print
  // resolution, even if a phone has dialled back the window quality.
  let photo;
  function portrait(lens,canvas) {
    const w=canvas.width,h=canvas.height;
    if(!photo||photo.size.x!==w||photo.size.y!==h){
      photo?.buffer.dispose();photo?.out.dispose();
      const buffer=target(w,h,{samples:Math.min(4,renderer.capabilities.maxSamples),depthBuffer:true,
        depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});
      const out=target(w,h,{type:THREE.UnsignedByteType});
      photo={buffer,out,size:new THREE.Vector2(w,h),raw:new Uint8Array(w*h*4),
        pixels:new ImageData(w,h)};
    }
    photo.lens=lens;
    const {out,raw,pixels}=photo;
    const paint=bytes=>{
      for(let y=0;y<h;y++)pixels.data.set(bytes.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);
      canvas.getContext('2d',{alpha:false}).putImageData(pixels,0,0);
    };
    const now=()=>{
      renderer.readRenderTargetPixels(out,0,0,w,h,raw);
      paint(raw);
    };
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(photo.buffer);
      drawScene(lens);
      quietly(()=>{
        gather(photo.buffer.texture,1,true,photo.size);
        finish(photo.buffer.texture,photo);
      });
      // Ask for a fenced readback. A map open or reload can still force
      // this exact frame immediately. Only the album owns the right to
      // paint: an old response must never overwrite a later photo.
      if(!renderer.readRenderTargetPixelsAsync)return now();
      const gl=renderer.getContext();
      try{
        const read=renderer.readRenderTargetPixelsAsync(out,0,0,w,h,new Uint8Array(raw.length));
        return {now,ready:read.then(bytes=>()=>paint(bytes))};
      }finally{
        // Three leaves the pack buffer bound until its fence resolves.
        // An intervening readPixels with typed storage needs it unbound.
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
      }
    }finally{
      renderer.setRenderTarget(previous);
    }
  }

  return {
    portrait,
    enabled: true,
    primeGeometry(geometry) {
      if(!upload){
        upload=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({visible:false}));
        upload.frustumCulled=false;
      }
      queued=geometry;
    },
    // Match the linear main pass. Compiling for the display instead
    // would leave the scene shader to compile all over again at the cut.
    prepare(item) {
      if (item.isTexture) { renderer.initTexture(item); return; }
      const back=renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(sceneRT);
        renderer.compile(item,camera,scene);
      } finally {
        renderer.setRenderTarget(back);
      }
    },
    // w, h: the size of the picture in real pixels. The scene is drawn at `scale` times that.
    setSize(w, h, s = scale) {
      if (w === size.x && h === size.y && s === scale) return;
      size.set(w, h);
      scale = s;
      build();
    },
    // the size the scene is drawn at, as a fraction of the picture's (1: every pixel)
    get scale() {
      return scale;
    },
    set scale(s) {
      this.setSize(size.x, size.y, s);
    },
    // how many samples per pixel smooth the game's edges (0, 2 or 4)
    get samples() {
      return samples;
    },
    set samples(n) {
      if (n === samples) return;
      samples = n;
      build();
    },
    // one frame, as the game draws it
    render() {
      if (!this.enabled) {
        renderer.setRenderTarget(null);
        drawScene();
        return;
      }
      renderer.setRenderTarget(sceneRT);
      drawScene();
      quietly(() => {
        gather(sceneRT.texture, 1, true);
        finish(sceneRT.texture);
      });
    },
    // One frame exposed over time: step(i) is called before each of the `count` renders to move the world
    // on a little, and the renders are averaged. A recording's motion blur. Each render's bright parts are
    // gathered before averaging, so a light that streaks across the frame keeps its glow.
    renderExposure(count, step) {
      if (!plainRT) {
        plainRT = target(drawn.x, drawn.y, { depthBuffer: true, depthTexture: new THREE.DepthTexture(drawn.x,drawn.y,THREE.UnsignedIntType) });
        sumRT = target(drawn.x, drawn.y);
      }
      for (let i = 0; i < count; i++) {
        step(i);
        // each render looks through the pixel grid shifted by a different fraction of a pixel
        camera.setViewOffset(drawn.x, drawn.y, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, drawn.x, drawn.y);
        renderer.setRenderTarget(plainRT);
        drawScene();
        quietly(() => {
          blend.uniforms.tMap.value = plainRT.texture;
          blend.uniforms.uWeight.value = 1 / count;
          pass(blend, sumRT, i > 0);
          gather(plainRT.texture, 1 / count, i === 0);
        });
      }
      camera.clearViewOffset();
      quietly(() => finish(sumRT.texture));
    },
  };
}

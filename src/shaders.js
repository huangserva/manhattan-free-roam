import {air,atlas,cityFloor,condenser,fieldLines,remoteWall,patches,aerialWalls,estuary} from './island/horizon/optics.js';
import {cedar,roofing} from './water-tower.js';
import {weatherMaps,parkFloor} from './island/weathering.js';
import {rowSpacing} from './island/row-levels.js';
import {apertures} from './island/lofts.js';
import {tailoring} from './neighbours/wardrobe.js';
import {streetFragment,streetUniforms} from './cycle/street-probe.js';
import {coatFragment} from './cycle/coach-paint.js';
import {playbills} from './midtown/playbills.js';
import {stoneUniforms,streetMasonry} from './island/masonry.js';
import {roadWear,walkWear,kerbWear} from './midtown/blocks-road.js';
import {roadMasks} from './midtown/road-atlas.js';
import {trimFragment} from './midtown/coachwork.js';
// All materials share one small lighting model (hemisphere ambient + one sun/moon + distance haze)
// so that day and night can be blended with a single number, env.uNight.
// Colours are authored and lit directly in display space; nothing here uses three's colour management.

import * as THREE from 'three';

const V = (r, g, b) => new THREE.Vector3(r, g, b);

const DAY = {
  sunDir: V(-0.38, 0.7, 0.6).normalize(),
  sun: V(0.8, 0.73, 0.62),
  sky: V(0.578, 0.605, 0.663),
  gnd: V(0.405, 0.374, 0.353),
  fog: V(0.76, 0.84, 0.93),
  zenith: V(0.2, 0.43, 0.8),
};
const NIGHT = {
  sunDir: V(0.42, 0.55, -0.72).normalize(),
  sun: V(0.07, 0.09, 0.15),
  sky: V(0.05, 0.06, 0.1),
  gnd: V(0.11, 0.085, 0.06),
  fog: V(0.082, 0.07, 0.088),
  zenith: V(0.012, 0.018, 0.05),
};

export const env = {
  uSunDir: { value: DAY.sunDir.clone() },
  uSunCol: { value: DAY.sun.clone() },
  uSkyCol: { value: DAY.sky.clone() },
  uGndCol: { value: DAY.gnd.clone() },
  uFogCol: { value: DAY.fog.clone() },
  uZenith: { value: DAY.zenith.clone() },
  uFogDensity: { value: 0.00019 },
  uStreetAir: { value: 0 },
  uHarbor: { value: null }, uChart: { value: 0 },
  uReturn: { value: null }, uReturnMatrix: { value: new THREE.Matrix4() }, uReflect:{ value: 0 },
  uNight: { value: 0 },
  uTime: { value: 0 },
  uShadowMap: { value: null },
  uTreeTarget: { value: new THREE.Vector4() },
  uTrimMap: { value: null },
  uTrimOn: { value: 0 },
  uTrimMatrix: { value: new THREE.Matrix4() },
  uRiderMap: { value: null },
  uRiderMatrix: { value: new THREE.Matrix4() },
  uRiderInfo: { value: new THREE.Vector4(0,0,0,0) },
  uStageInfo: { value: new THREE.Vector4(0,0,0,0) },
  uStageMatrix: { value: new THREE.Matrix4() },
  uLeafMap: { value: null },
  uLeafSlope: { value: new THREE.Vector2() },
  uLeafInfo: { value: new THREE.Vector4() },
  uShadowMatrix: { value: new THREE.Matrix4() },
  uShadowInfo: { value: new THREE.Vector4(0, 0, 700, 0) },
  // light-show shock waves: x, z of the impact and the time it happened (see lightshow.js)
  uWaves: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -1000, 0)) },
  // the show's colours: 1 = one palette for the whole city (cyan through violet to pink, a few towers in gold),
  // 0 = every tower its own colour of the rainbow
  uShowPalette: { value: 1 },
  // how much snow has settled, 0..1 (the Christmas edition: see xmas.js)
  uSnow: { value: 0 },
  uAutumn: { value: 0 },
  uDistrict: { value: 0 },
  ...weatherMaps,
  uSoil: {value:null}, uRootSite:{value:V(0,0,0)},
  uPaving: { value: null }, uPavingOn: { value: 0 },
};
export const SUN_DIR = DAY.sunDir;
export const AUTUMN_SUN = V(-.615,.65,.365).normalize();
// Separate the warm planes facing the afternoon sun from the cool side
// of a street. Pavement bounce and mist follow the season, not the HUD.
const AFTERNOON={
  sunDir:AUTUMN_SUN,
  sun:V(.981,.894,.767),
  sky:V(.621,.68,.787),
  gnd:V(.478,.412,.369),
  fog:V(.884,.865,.838),
  zenith:V(.264,.512,.812),
};

// The cloud layer is slow to work out and the same wherever it is seen (the sky dome, every pane of glass
// that mirrors it), so it is drawn once into a texture that repeats: red = how much cloud there is, before
// its edge is cut; green = how dense its body. CLOUD_PERIOD: the size of one repeat, in the sky's own units.
const CLOUD_PERIOD = 16;
const cloudTarget = new THREE.WebGLRenderTarget(2048, 2048, {
  depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
});
env.uClouds = { value: cloudTarget.texture };
// Call once, before anything is drawn.
export function bakeClouds(renderer) {
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      // smooth noise that repeats every 'period' units, so the texture tiles without a seam
      float vnoise(vec2 p, float period) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(mod(i, period)), b = hash21(mod(i + vec2(1.0, 0.0), period));
        float c = hash21(mod(i + vec2(0.0, 1.0), period)), d = hash21(mod(i + vec2(1.0, 1.0), period));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p, float period) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p, period);
          p = p * 2.0 + 17.0;
          period *= 2.0;
          a *= 0.5;
        }
        return s;
      }
      void main() {
        const float P = ${CLOUD_PERIOD.toFixed(1)};
        vec2 p = vUv * P;
        float amount = fbm(p, P) * 0.8 + 0.2 * fbm(p * 3.0 + 9.0, P * 3.0);
        float body = fbm(p * 2.0 + 5.0, P * 2.0);
        gl_FragColor = vec4(amount, body, 0.0, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(cloudTarget);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(before);
  material.dispose();
  quad.geometry.dispose();
}

export function setNight(t) {
  env.uNight.value = t;
  env.uStreetAir.value = (1-t) * env.uAutumn.value;
  const day=env.uAutumn.value ? AFTERNOON : DAY;
  env.uSunDir.value.lerpVectors(day.sunDir, NIGHT.sunDir, t).normalize();
  env.uSunCol.value.lerpVectors(day.sun, NIGHT.sun, t);
  env.uSkyCol.value.lerpVectors(day.sky, NIGHT.sky, t);
  env.uGndCol.value.lerpVectors(day.gnd, NIGHT.gnd, t);
  env.uFogCol.value.lerpVectors(day.fog, NIGHT.fog, t);
  env.uZenith.value.lerpVectors(day.zenith, NIGHT.zenith, t);
}

export const COMMON = /* glsl */ `
uniform vec3 uSunDir, uSunCol, uSkyCol, uGndCol, uFogCol;
uniform float uFogDensity, uNight, uTime, uStreetAir;
uniform highp sampler2DShadow uShadowMap; // compared and filtered by the GPU
uniform highp sampler2DShadow uRiderMap;
uniform mat4 uRiderMatrix;
uniform vec4 uRiderInfo;
uniform vec4 uStageInfo;
uniform mat4 uStageMatrix;
uniform highp sampler2DShadow uLeafMap;
uniform highp sampler2DShadow uTrimMap;
uniform mat4 uTrimMatrix;
uniform float uTrimOn;
uniform vec4 uLeafInfo;
uniform vec2 uLeafSlope;
uniform mat4 uShadowMatrix;
uniform vec4 uShadowInfo; // centre x, centre z, radius covered (m), strength 0..1
uniform vec4 uWaves[4];
uniform float uShowPalette, uSnow, uDistrict;
vec2 westFifty(vec3 wp){
  vec2 p=wp.xz-vec2(465.,-239.5);
  return vec2(dot(p,vec2(.8746,.4848)),dot(p,vec2(.4848,-.8746)));
}
float displayLight(vec3 wp,vec3 normal){
  vec2 addr=westFifty(wp);
  float row=(1.-smoothstep(2.4,7.6,abs(addr.y-48.95)))*(1.-smoothstep(-32.,-24.,addr.x));
  row+=smoothstep(20.,27.,addr.x)*(1.-smoothstep(75.,90.,addr.x))*(1.-smoothstep(2.,7.6,abs(addr.y-50.2)));
  row*=uDistrict*smoothstep(-196.,-180.,addr.x)*(1.-smoothstep(3.4,7.,wp.y));
  float angle=dot(normal,vec3(.4848,.23,-.8746));
  float bands=.79+.21*sin(addr.x*3.04+.9*cos(.48*addr.x));
  return row*(.12+.56*max(0.,angle))*bands;
}
uniform sampler2D uStreet;
uniform vec4 uStreetBox;
${air}
vec3 applyFog(vec3 col, float dist) {
  float f = dist * uFogDensity;
  // Low, forward-lit air between street corners. A little scattered light
  // separates the blocks at 80–300 m, before the skyline fog takes over.
  // Don't add a veil between the rider and a nearby shop window.
  float range = max(0., dist - 12.);
  float air = uStreetAir * (.26 * range / (range + 143.)) * (1. - smoothstep(12.,74.,cameraPosition.y));
  float a=aloft();
  // Aerial visibility reaches beyond the local light tile. Approach the
  // same horizon colour as the dome, with blue scatter between blocks.
  float haze=dist*.000081;
  float high=exp(-haze*(.76+.64*haze))*(1.-smoothstep(7230.,15100.,dist));
  // Below the horizon the haze is cooler and deeper than the sky. The
  // 20 km clip plane and the lower rim of the dome meet in the same hue.
  float lower=a*(1.-smoothstep(6800.,20000.,dist));
  vec3 fog=horizonLight()-lower*mix(vec3(.219,.159,.083),vec3(.065,.029,.006),uNight);
  return mix(col,fog,1.-(1.-air)*mix(exp(-f*f),high,a));
}
// 1 where the sun reaches this point, 0 where a building or tree is in the way (see shadows.js)
// The moving shadow map is two square views stacked vertically in one depth
// texture. Rotate taps in local texels before halving the Y coordinate.
float nearSilhouette(vec3 uvz,float row){
  vec3 d=vec3(.0024,.000425,0.),e=vec3(-.00085,.0012,0.);
  vec3 t=vec3(uvz.x,(uvz.y+row)*.5,uvz.z-.0014);
  return .25*(texture(uRiderMap,t+d)+texture(uRiderMap,t-d)+
              texture(uRiderMap,t+e)+texture(uRiderMap,t-e));
}
float sunShadow(vec3 wp, vec3 n) {
  if (uShadowInfo.w <= 0.0) return 1.0;
  float r = uShadowInfo.z;
  vec3 sc = (uShadowMatrix * vec4(wp + n * (0.6 * r / 700.0), 1.0)).xyz;
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
  float depth = sc.z - 0.7 / (2.0 * r + 450.0);
  float lit = 0.0;
  for (int i = -1; i <= 1; i++)
    for (int j = -1; j <= 1; j++)
      lit += texture(uShadowMap, vec3(sc.xy + vec2(float(i), float(j)) * (1.0 / 4096.0), depth));
  lit /= 9.0;
  float edge = smoothstep(0.8, 1.0, distance(wp.xz, uShadowInfo.xy) / r);
  if (uLeafInfo.w > 0. && wp.y < 35. && lit > .0) {
    vec2 offset = wp.xz - cameraPosition.xz;
    float d2 = dot(offset,offset);
    if (d2 < 2500.) {
      vec2 leafUv = (wp.xz - uLeafInfo.xy - wp.y * uLeafSlope) * uLeafInfo.z + .5;
      float leaf = texture(uLeafMap,vec3(leafUv,1. - (wp.y + .24) / 64.));
      vec2 border = abs(leafUv-.5);
      float falloff = (1.-smoothstep(820.,2500.,d2)) * (1.-smoothstep(.46,.5,max(border.x,border.y)));
      lit *= 1. - .86 * (1. - leaf) * falloff;
    }
  }
  if (uTrimOn > .5 && wp.y < 34. && lit > .0) {
    vec3 closeUV=(uTrimMatrix*vec4(wp+n*.037,1.)).xyz;
    vec2 q=abs(closeUV.xy-.5);
    float rim=max(q.x,q.y);
    if(rim<.497){
      vec3 check=closeUV-vec3(.0,.0,.00018);
      vec2 st=vec2(.00053,.00023);
      float shade=.25*(texture(uTrimMap,check+vec3(st,0.))+texture(uTrimMap,check-vec3(st,0.))+
        texture(uTrimMap,check+vec3(-st.y,st.x,0.))+texture(uTrimMap,check+vec3(st.y,-st.x,0.)));
      lit*=1.-.93*(1.-shade)*(1.-smoothstep(.37,.497,rim));
    }
  }
  if (uRiderInfo.w > .5 && lit > .0) {
    vec3 relative = wp - uRiderInfo.xyz;
    if (dot(relative,relative) < 14.) {
      vec3 uvz = (uRiderMatrix * vec4(wp+n*.012,1.)).xyz;
      if (all(greaterThan(uvz.xy,vec2(.005))) && all(lessThan(uvz.xy,vec2(.995)))) {
        lit*=.1+.9*nearSilhouette(uvz,0.);
      }
    }
  }
  if(uStageInfo.w>.0 && lit>.0){
    vec3 offset=wp-uStageInfo.xyz;
    if(dot(offset,offset)<36.){
      vec3 at=(uStageMatrix*vec4(wp+n*.018,1.)).xyz;
      vec2 limits=abs(at.xy-.5);
      float rim=max(limits.x,limits.y);
      if(rim<.495)lit*=1.-.92*(1.-nearSilhouette(at,1.))*uStageInfo.w*(1.-smoothstep(.445,.495,rim));
    }
  }
  return mix(1.0, mix(lit, 1.0, edge), uShadowInfo.w);
}
// Light show: x = how strongly a shock front is passing this spot, y = how switched-on the spot is behind it.
vec2 showAt(vec2 xz) {
  float front = 0.0, on = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = uTime - uWaves[i].z;
    if (age < 0.0 || age > 42.0) continue;
    float d = distance(xz, uWaves[i].xy), r = age * 230.0;
    front = max(front, (1.0 - smoothstep(0.0, 34.0, abs(d - r))) * exp(-age * 0.1));
    on = max(on, step(d, r) * (1.0 - smoothstep(28.0, 42.0, age)));
  }
  return vec2(front, on);
}
// Light from street lamps, signs and screens at night (bakeStreetLight). It comes from lamp height: full on
// the ground, fading up the walls, weaker on faces that do not look up.
vec3 streetLight(vec3 wp, vec3 n) {
  if (uNight <= 0.001) return vec3(0.0);
  vec2 streetUV=(wp.xz - uStreetBox.xy) * uStreetBox.zw;
  vec3 l = texture2D(uStreet, streetUV).rgb;
  l *= 1.-smoothstep(.435,.499,max(abs(streetUV.x-.5),abs(streetUV.y-.5)));
  l /= 1.0 + 0.55 * max(l.r, max(l.g, l.b)); // where many lamps overlap (junctions, Times Square) the eye has adapted: no burnt-out patches
  return l * (uNight * exp(-max(wp.y - 5.0, 0.0) / 7.0) * (0.5 + 0.5 * n.y));
}
vec3 lambert(vec3 n, vec3 wp) {
  float sun = max(dot(n, uSunDir), 0.0);
  if (sun > 0.0) sun *= sunShadow(wp, n);
  return mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5) + uSunCol * sun + streetLight(wp, n);
}
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
// At Inwood distances fract(456.*metres) can collapse to just 0 or
// 0.5. Mix the *integer* cell corners in parallel, then interpolate.
// The continuous colour choices for the windows use their original hash.
float vnoise(vec2 p) {
  highp uvec2 i = uvec2(ivec2(floor(p)));
  highp uvec4 h = (i.x + uvec4(0u,1u,0u,1u)) * 2246822519u;
  h ^= (i.y + uvec4(0u,0u,1u,1u)) * 3266489917u;
  h ^= h >> 16u;
  h *= 2146121005u;
  h ^= h >> 15u;
  vec4 corner = vec4(h & 0x00ffffffu) * (1.0 / 16777216.0);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(corner.x,corner.y,f.x),mix(corner.z,corner.w,f.x),f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}
// Snow. It settles on what faces up; 'keep' says how much of it is left there (1 an untouched roof or
// lawn, 0.3 a street that traffic has worn back to wet asphalt), and the noise decides where it went.
const vec3 SNOW = vec3(0.8, 0.85, 0.93);
float snowOn(vec3 n, vec3 wp, float keep) {
  if (uSnow <= 0.001) return 0.0;
  float up = smoothstep(0.45, 0.85, n.y);
  vec2 r = mat2(.801,.599,-.599,.801) * wp.xz;
  float drift = 0.54 * vnoise(r * 0.137) + 0.27 * vnoise(wp.xz * 0.81 + 7.0) + 0.19 * vnoise(r.yx * 4.7 + 3.0);
  float t = 1.0 - keep * uSnow;
  return up * smoothstep(t - 0.16, t + 0.16, drift * 0.9 + 0.05);
}
// the same for things that move (cars): no pattern fixed to the ground
float snowTop(vec3 n) {
  return uSnow * smoothstep(0.62, 0.93, n.y);
}
// At night snow gives back the glow of the whole lit city, so away from the lamps it is still the
// lightest thing in the picture; under a lamp it is lit by the lamp like anything else.
// (The night sky's own light is deep blue; the city's glow is warm, which brings the snow back to near white.)
vec3 snowNight(vec3 wp) {
  if (uNight <= 0.001) return vec3(1.0);
  vec3 l = streetLight(wp, vec3(0.0, 1.0, 0.0));
  float lamp = max(l.r, max(l.g, l.b));
  vec3 glow = mix(vec3(4.7, 3.9, 3.1), vec3(1.0), clamp(lamp * 1.6, 0.0, 1.0)) / (1.0 + 0.3 * lamp * lamp);
  return mix(vec3(1.0), glow, uNight);
}
// fresh snow up close: a faint grain, and glints where a crystal faces the eye
vec3 snowColour(vec3 wp, float dist) {
  float near = clamp(1.0 - dist / 140.0, 0.0, 1.0);
  float grain = vnoise(wp.xz * 9.0) - 0.5;
  float glint = step(0.992, hash21(mod(floor(wp.xz * 37.0 + 0.5 * sin(wp.zx * 3.1)),251.))) * near * near * near;
  return (SNOW * (1.0 + 0.07 * grain * near) + glint * 0.16) * snowNight(wp);
}
`;

// ---------- light from street lamps, signs and screens at night ----------
// It is drawn once into a map of the city seen from above (red, green, blue: the light arriving on the
// ground at that spot); everything that stands in the streets is lit from it (streetLight() below).
const streetTarget = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.HalfFloatType, depthBuffer: false });
env.uStreet = { value: streetTarget.texture };
env.uStreetBox = { value: new THREE.Vector4(0, 0, 1, 1) }; // the map's corner (x, z) and 1 / its size
// bounds: { x0, x1, z0, z1 } in metres. lights: [x, z, height above the ground (m), red, green, blue, ...]:
// a lamp lights the ground under it at its colour and less further out, as a bare lamp at that height would.
// The light texture follows the player. Keep its one shader linked when
// crossing neighbourhoods instead of compiling it on every long move.
let streetBrush;
const lampCamera=new THREE.Camera();
export function bakeStreetLight(renderer, bounds, lights) {
  const count = lights.length / 6, margin = 80;
  const x0 = bounds.x0 - margin, z0 = bounds.z0 - margin, w = bounds.x1 - bounds.x0 + 2 * margin, d = bounds.z1 - bounds.z0 + 2 * margin;
  env.uStreetBox.value.set(x0, z0, 1 / w, 1 / d);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(lights), 6);
  geometry.setAttribute('aPlace', new THREE.InterleavedBufferAttribute(data, 3, 0));
  geometry.setAttribute('aColour', new THREE.InterleavedBufferAttribute(data, 3, 3));
  geometry.instanceCount = count;
  streetBrush ??= new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true,
    uniforms: { uBox: env.uStreetBox },
    vertexShader: /* glsl */ `
      attribute vec3 aPlace, aColour;
      uniform vec4 uBox;
      varying vec2 vAt;
      varying vec3 vColour;
      void main() {
        vAt = position.xy * 6.0;                       // in lamp heights from the foot of the lamp
        vColour = aColour;
        vec2 xz = aPlace.xy + vAt * aPlace.z;
        gl_Position = vec4((xz - uBox.xy) * uBox.zw * 2.0 - 1.0, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      varying vec3 vColour;
      void main() {
        float d2 = dot(vAt, vAt);
        float edge = max(1.0 - d2 / 36.0, 0.0);
        gl_FragColor = vec4(vColour * pow(1.0 + d2, -1.5) * edge * edge, 1.0);
      }`,
  });
  const quads = new THREE.Mesh(geometry, streetBrush);
  quads.frustumCulled = false;
  const before = renderer.getRenderTarget(), colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  try {
    renderer.setRenderTarget(streetTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(quads, lampCamera);
  } finally {
    renderer.setClearColor(colour, alpha);
    renderer.setRenderTarget(before);
    geometry.dispose();
  }
}

// ---------- the sky, as a function: the dome draws it and glass mirrors it ----------
export const SKY = /* glsl */ `
uniform vec3 uZenith;
uniform sampler2D uClouds; // the cloud layer, drawn once (bakeClouds)
// The sky in direction d: the gradient, the glow round the sun or moon, and a drifting layer of
// fair-weather cloud that thins and flattens towards the horizon. (The discs and the stars are
// added by the dome itself.)
vec3 skyAt(vec3 d) {
  vec3 col = mix(horizonLight(), uZenith, pow(clamp(d.y, 0.0, 1.0), 0.5));
  float height=aloft();
  // At altitude the apparent horizon dips below a level gaze. Preserve
  // the colour at the last visible ground fragment as the eye climbs.
  float dip=clamp(cameraPosition.y*.00005,.0,.29);
  float elev=clamp(d.y+dip,.0,1.);
  vec3 blue=mix(vec3(.09,.307,.643),vec3(.012,.022,.08),uNight);
  vec3 highSky=mix(horizonLight(),blue,1.-exp(-2.63*elev));
  col=mix(col,highSky,height);
  float sd = max(dot(d, uSunDir), 0.0);
  col += mix(vec3(1.0, 0.93, 0.78) * pow(sd, 12.0) * 0.16, vec3(0.85, 0.9, 1.0) * pow(sd, 80.0) * 0.07, uNight);
  vec2 p = d.xz / max(.064,d.y + .14 + height*dip*.68) * 2.1 + vec2(uTime * 0.0035, uTime * 0.0012);
  vec2 cloud = texture2D(uClouds, p / ${CLOUD_PERIOD.toFixed(1)}).rg;
  float cover = smoothstep(0.5, 0.7, cloud.r) * smoothstep(0.015, 0.2, d.y);
  if(height>.0){
    vec2 detail=texture2D(uClouds,p*vec2(.19,.16)+vec2(.264,.031)).rg;
    vec2 wisp=texture2D(uClouds,p*vec2(.042,.083)-vec2(.019,.056)).rg;
    float billow=smoothstep(.49,.648,.52*cloud.r+.35*detail.g+.13*wisp.r);
    float highCirrus=smoothstep(.42,.704,wisp.r)*.273;
    cover=mix(cover,(billow+(1.-billow)*highCirrus)*smoothstep(.0,.19,elev),height);
    cloud.g=mix(cloud.g,cloud.g*.56+detail.r*.44,height);
    vec2 dir=d.xz/max(.01,length(d.xz));
    float streak=texture2D(uClouds,dir*.172+vec2(.24,elev*.913)).r;
    float edge=smoothstep(.0,.048,elev)*(1.-smoothstep(.045,.242,elev));
    float warmth=.39+.46*dot(dir,normalize(uSunDir.xz))+.44*(streak-.5);
    col+=height*edge*warmth*mix(vec3(.159,.067,-.013),vec3(.074,.046,.043),uNight);
  }
  float body = cloud.g;
  vec3 lit = mix(vec3(1.0, 0.98, 0.94) * (0.86 + 0.24 * pow(sd, 3.0)), vec3(0.17, 0.145, 0.15), uNight);
  vec3 shade = mix(vec3(0.66, 0.71, 0.8), vec3(0.06, 0.06, 0.085), uNight);
  return mix(col, mix(lit, shade, body * 0.75), cover * 0.94);
}
`;

// ---------- buildings: facades drawn in the shader ----------
// Every wall is a flat quad; all its detail is drawn here from a few numbers per vertex. Six styles
// (tools/build-city.mjs chooses one per building): 0 pre-war masonry, 1 brick walk-up, 2 art deco
// tower, 3 glass curtain wall, 4 ribbon windows, 5 dark metal grid; plus a shop-front ground floor,
// cornices, and the louvred plant floors at the top of modern towers. Windows are set back into the
// wall (the reveal slides with the viewpoint), glass mirrors the sky and a rough skyline, and behind
// it are rooms with depth, lit at night.
export function buildingMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...env, ...stoneUniforms, ...streetUniforms, uPlaybills: {value: playbills()} },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec4 aUv;    // x: bays along the wall, y: height above ground (m), z, w: this tier's base and top (m)
      attribute vec4 aInfo;  // x: per-building seed, y: 1 = roof, z: 1 = glass facade, w: style (+8 plant-floor screen, +16 Times Square screens, +32 row house, +64*order or row finish), over 255
      attribute vec2 aB;     // x: the whole building's top (m), y: width of one bay (m)
      varying vec3 vWorld, vNormal, vColor;
      varying vec4 vUv4, vInfo;
      varying vec2 vB;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz; vNormal = normal; vColor = aColor; vUv4 = aUv; vInfo = aInfo; vB = aB;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${SKY}
      varying vec3 vWorld, vNormal, vColor;
      varying vec4 vUv4, vInfo;
      varying vec2 vB;

      ${streetMasonry}
      ${roofing}
      ${atlas}
      ${patches}
      ${aerialWalls}
      ${remoteWall}
      ${streetFragment}
      uniform float uAutumn;
      uniform sampler2D uPlaybills;
      // 1 inside the rectangle lo..hi, with edges softened by aa
      float box(vec2 p, vec2 lo, vec2 hi, vec2 aa) {
        vec2 m = smoothstep(lo - aa, lo + aa, p) * (1.0 - smoothstep(hi - aa, hi + aa, p));
        return m.x * m.y;
      }
      // a line of half-width w at x = at
      float line(float x, float at, float w, float aa) {
        return 1.0 - smoothstep(w - aa, w + aa, abs(x - at));
      }
      vec3 hue(float h) {
        return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
      }

      // What a pane mirrors: the sky above; near and below the horizon, other buildings.
      vec3 mirrored(vec3 r, float seed) {
        float level = max(length(r.xz), 1e-3), elev = r.y / level;
        vec3 sky = skyAt(normalize(vec3(r.x, max(r.y, 0.03 * level), r.z)));
        float az = atan(r.z, r.x) * 7.0 + seed * 40.0;
        float blockId = floor(az), inBlock = fract(az);
        float tall = 0.03 + 0.55 * pow(hash21(vec2(blockId, 3.0 + floor(seed * 9.0))), 2.4);
        float there = (1.0 - smoothstep(tall - 0.012, tall + 0.012, elev)) * step(0.06, inBlock);
        float shadeSide = hash21(vec2(blockId, 11.0));
        vec3 wall = mix(vec3(0.34, 0.33, 0.33), vec3(0.62, 0.58, 0.52), shadeSide) * (uSkyCol * 1.05 + uSunCol * 0.55 * shadeSide);
        // their windows: a faint grid by day, scattered lights at night
        vec2 g = vec2(az * 9.0, elev * 60.0);
        float pane = step(0.35, fract(g.x)) * step(0.4, fract(g.y));
        wall *= 1.0 - 0.28 * pane * (1.0 - uNight);
        wall += vec3(1.0, 0.8, 0.5) * pane * step(0.72, hash21(floor(g) + blockId)) * uNight * 0.55;
        wall *= smoothstep(-1.2, 0.05, elev) * 0.5 + 0.5; // darker towards the street
        return mix(sky, wall, there);
      }

      // A room behind a window. p: where the view ray crosses the glass, 0..1 across the pane.
      // vt: direction to the eye in the wall's own frame (x along the wall, y up, z out of it).
      // Returns the room's colour: x, y, z, and in w how lit it is (for the glow at night).
      vec4 room(vec2 p, vec3 vt, vec2 id, float seed, float lit, vec3 tone, float office) {
        vec3 rd = -vt;
        rd.z = min(rd.z, -0.12);
        vec3 ro = vec3(p * 2.0 - 1.0, 0.0);
        const float deep = 2.4, wide = 1.5;
        vec3 inv = 1.0 / (rd + vec3(1e-4, 1e-4, 0.0));
        float tx = (sign(rd.x) * wide - ro.x) * inv.x;
        float ty = (sign(rd.y) - ro.y) * inv.y;
        float tz = -deep * inv.z;
        float t = min(tz, min(tx, ty));
        vec3 q = ro + rd * t;
        float pick = hash21(id + seed * 7.0 + 0.7);
        vec3 wallCol = mix(vec3(0.78, 0.74, 0.68), vec3(0.6, 0.66, 0.72), pick);
        vec3 c;
        float glow = 0.55;
        if (t == tz) {
          // the far wall, with something dark standing against it: shelves, a doorway, a desk
          c = wallCol * 0.82;
          float thing = step(0.45, hash21(floor(vec2(q.x * 1.5 + 9.0, 0.0)) + id * 3.1));
          c *= 1.0 - 0.45 * thing * step(q.y, -0.1 + 0.5 * hash21(id + floor(q.x * 1.5)));
        } else if (t == ty) {
          if (rd.y > 0.0) {
            // the ceiling: bright, with rows of fittings in offices
            c = wallCol;
            glow = 1.0;
            float fit = step(0.72, fract(q.z * 1.6)) * step(0.3, fract(q.x * 1.1));
            c += vec3(0.5) * fit * office;
          } else {
            c = vec3(0.3, 0.26, 0.22);
            glow = 0.3;
          }
        } else {
          c = wallCol * 0.7;
          glow = 0.45;
        }
        float fall = 1.0 - 0.3 * clamp(-q.z / deep, 0.0, 1.0);
        vec3 dayCol = c * 0.2 * fall;                       // by day a room is a dim place behind the glass
        vec3 nightCol = c * tone * glow * fall * lit * 2.3; // at night it is the light source
        return vec4(mix(dayCol, nightCol, uNight), lit * glow);
      }

      void main() {
        vec3 n = normalize(vNormal);
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        vec3 view = toCam / dist;
        float seed = vInfo.x, roof = vInfo.y, glass = vInfo.z;
        float code = floor(vInfo.w * 255.0 + 0.5);
        float frontKind = floor(code / 64.);
        code -= 64. * frontKind;
        float house = step(31.5, code);
        float rowFinish = house * frontKind;
        frontKind *= 1. - house;
        code -= 32.0 * house;
        float screens = step(15.5, code);
        code -= 16.0 * screens;
        float plant = step(7.5, code), style = code - 8.0 * plant;
        float sunFace = max(dot(n, uSunDir), 0.0);
        float lit0 = sunFace > 0.0 ? sunShadow(vWorld, n) : 0.0;
        vec3 ambient = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5);
        vec3 light = ambient + uSunCol * sunFace * lit0 + streetLight(vWorld, n);
        vec3 col;
        float win = 0.0; // how much of this pixel is window: the light show plays on it
        if (roof > 0.5) {
          vec3 felt = n.y>.999 ? membrane(vColor,vUv4.xy,floor(seed*255.+.5),dist) : vColor;
          if(n.y>.999)felt=roofField(felt,vUv4,vB,floor(seed*255.+.5),dist);
          col = mix(felt, snowColour(vWorld, dist), snowOn(n, vWorld, 0.96)) * light;
          col += vec3(0.45, 0.8, 1.0) * showAt(vWorld.xz).x * 0.45;
        } else {
          float u = vUv4.x, y = vUv4.y, base = vUv4.z, top = vUv4.w, crownY = vB.x, bayM = max(vB.y, 0.5);
          vec3 T = vec3(-n.z, 0.0, n.x);
          vec3 vt = vec3(dot(view, T), view.y, max(dot(view, n), 0.05));
          float distant=smoothstep(26.,79.,cameraPosition.y)*smoothstep(392.,625.,dist)*uChart;
          if(distant<.999){
          // the building's own numbers
          float fh = style < 0.5 ? 3.3 : style < 1.5 ? 3.0 : style < 2.5 ? 3.5 : style < 3.5 ? 4.0 : style < 4.5 ? 3.6 : 3.8;
          float gf = style < 1.5 ? 4.3 : 5.8;
          float recess = style < 0.5 ? 0.26 : style < 1.5 ? 0.2 : style < 2.5 ? 0.3 : style < 3.5 ? 0.04 : style < 4.5 ? 0.12 : 0.14;
          float masonry = 1.0 - step(2.5, style);
          ${rowSpacing}
          vec2 cell = vec2(u, (y - gf) / fh);
          vec2 id = floor(cell), f = fract(cell);
          vec2 fw = fwidth(cell), aa = fw * 0.75 + 0.0015;
          float lod = clamp((max(fw.x, fw.y) - 0.3) * 2.5, 0.0, 1.0);
          float near = 1.0 - lod;
          float r1 = hash21(id + seed * 91.7), r2 = hash21(vec2(id.y, seed * 173.3) + 3.1), r3 = hash21(id * 1.7 + seed * 37.1 + 11.0);

          // ---- the wall's own material
          float ao = mix(0.62, 1.0, smoothstep(0.0, 30.0, y));
          float blotch = vnoise(vec2(u * bayM * 0.11, y * 0.07) + seed * 23.0);
          vec3 wallCol = vColor * (0.93 + 0.14 * blotch);
          // brick courses or stone joints, close up
          float fine = clamp(1.0 - dist / 70.0, 0.0, 1.0);
          if (fine > 0.0 && masonry > 0.5 && house < .5) {
            float brick = step(1.5, style) < 0.5 && vColor.r > vColor.g * 1.2 ? 1.0 : 0.0;
            vec2 bs = brick > 0.5 ? vec2(0.215, 0.075) : vec2(0.9, 0.45);
            vec2 bc = vec2(u * bayM, y) / bs;
            bc.x += 0.5 * mod(floor(bc.y), 2.0);
            vec2 bf = fract(bc), bw = fwidth(bc) + 0.02;
            float joint = max(1.0 - smoothstep(0.0, bw.x * 1.5, min(bf.x, 1.0 - bf.x)), 1.0 - smoothstep(0.0, bw.y * 1.5, min(bf.y, 1.0 - bf.y)));
            joint *= clamp(1.0 - max(fwidth(bc.x), fwidth(bc.y)) * 1.6, 0.0, 1.0);
            wallCol *= 1.0 - fine * (0.16 * joint - 0.07 * (hash21(floor(bc) + seed * 3.0) - 0.5));
          }
          if (masonry > .5 && dist < 85. && plant < .5 && abs(n.y)<.1) {
            bool fired = style < 1.5 && vColor.r > vColor.g * 1.125;
            wallCol=house>.5 ? wornHouse(wallCol,vWorld,n,dist,rowFinish)
                              : wornWall(wallCol,vWorld,n,dist,fired,!fired);
          }
          // rain streaks under the top of masonry walls
          wallCol *= 1.0 - 0.1 * masonry * vnoise(vec2(u * bayM * 1.3, y * 0.05) + seed * 5.0) * smoothstep(top - 14.0, top, y);

          // ---- where the openings are, by style
          vec2 lo = vec2(0.27, 0.2), hi = vec2(0.73, 0.8);
          float pierX = 0.0;
          if (style > 0.5 && style < 1.5) { lo = vec2(0.3, 0.22); hi = vec2(0.7, 0.78); }
          else if (style > 1.5 && style < 2.5) { lo = vec2(0.24, 0.3); hi = vec2(0.76, 1.02); pierX = 1.0; }
          else if (style > 2.5 && style < 3.5) { lo = vec2(0.035, 0.03); hi = vec2(0.965, 0.985); }
          else if (style > 3.5 && style < 4.5) { lo = vec2(0.03, 0.36); hi = vec2(0.97, 0.86); }
          else if (style > 4.5) { lo = vec2(0.1, 0.22); hi = vec2(0.9, 0.96); }
          // The street batch uses the same openings as the distant shell.
          ${apertures.slice(1).map(([x,y,t],i)=>
            `if(frontKind==${i+1}.){lo=vec2(${x},${y});hi=vec2(${1-x},${t});}`).join('\n          ')}
          // the glass sits back from the face of the wall: seen from the side the reveal slides into view
          vec2 slide = vt.xy / vt.z * recess / vec2(bayM, fh) * near;
          vec2 fr = f - slide;
          float opening = box(f, lo, hi, aa);
          float pane = box(fr, lo, hi, aa);
          if(frontKind==2.){
            // Re-evaluate the soffit at the back of the reveal as well.
            vec2 dx=(vec2(f.x,fr.x)-.5)/(.5-lo.x);
            vec2 dy=.274/fh*(1.-sqrt(max(vec2(0.),1.-dx*dx)));
            float edge=hi.y-aa.y;
            vec2 mask=1.-smoothstep(edge,hi.y+aa.y,vec2(f.y,fr.y)+dy);
            opening*=mask.x;
            pane*=mask.y;
          }
          float body = step(y, top - 0.9) * step(gf * (1.0 - house), y) * (1.0 - plant);  // parapets, the ground floor and plant floors have none
          if(storeys>=0.)body=1.-step(storeys,id.y);
          float cover = (hi.x - lo.x) * (min(hi.y, 1.0) - lo.y);
          win = mix(opening * pane, cover, lod) * body;
          float reveal = opening * (1.0 - pane) * body * near;

          // ---- the wall face around the openings
          vec3 face = wallCol;
          if (style < 1.5) {
            // sills and lintels of lighter stone
            float trim = box(f, vec2(lo.x - 0.05, lo.y - 0.075), vec2(hi.x + 0.05, lo.y), aa) + box(f, vec2(lo.x - 0.04, hi.y), vec2(hi.x + 0.04, hi.y + 0.07), aa);
            face = mix(face, mix(vColor, vec3(0.8, 0.77, 0.7), 0.6), min(trim, 1.0) * near * 0.85 * (storeys>=0.?body:1.));
            // a band of stone between the storeys every few floors
            float course = line(f.y, 0.0, 0.035, aa.y) * step(mod(id.y, 4.0), 0.5);
            face = mix(face, face * 1.16, course * near);
          } else if (pierX > 0.5) {
            // piers running the full height, fluted; dark metal spandrels between the windows
            float flute = 0.94 + 0.1 * smoothstep(0.0, 0.5, abs(fract(f.x * 4.0 + 0.5) - 0.5) * 2.0);
            face *= mix(1.0, flute, near);
            float strip = box(vec2(f.x, 0.5), vec2(lo.x, 0.0), vec2(hi.x, 1.0), aa);
            float span = strip * (1.0 - step(lo.y, f.y));
            vec3 metal = mix(vec3(0.2, 0.2, 0.2), vColor * 0.45, 0.4) * (0.85 + 0.3 * line(f.y, 0.15, 0.03, aa.y));
            face = mix(face, metal, mix(span, strip * lo.y, lod));
          } else if (style > 3.5 && style < 4.5) {
            // panels with a joint at every bay
            face *= 1.0 - 0.14 * line(f.x, 0.0, 0.012, aa.x) * near - 0.05 * (hash21(vec2(id.x, seed * 5.0)) - 0.5);
          } else if (style > 4.5) {
            // the frame itself: mullions proud of the glass
            face = mix(face, face * 1.5 + 0.03, line(f.x, 0.0, 0.035, aa.x) * near);
          } else if (style > 2.5) {
            // aluminium mullions and transoms
            face = mix(vec3(0.5, 0.52, 0.55), vColor, 0.35);
          }
          // Keep the lower floors readable in the shade of their own stoop.
          if(house>.5)ao=mix(ao,.928,.625);
          if(frontKind>0.){
            float shade=smoothstep(.0,.11,min(f.x,1.-f.x));
            if(frontKind==1.){
              face=vColor*(.814+.122*shade+.045*line(f.y,.038,.016,aa.y));
              face*=1.-.22*line(f.y,.936,.045,aa.y);
            }else if(frontKind==3.){
              float bodyPanel=box(f,vec2(lo.x,.0),vec2(hi.x,lo.y),aa);
              face=mix(face,vec3(.218,.247,.235),bodyPanel);
            }
            ao=mix(ao,.87,.48);
          }
          if(masonry>.5&&uAutumn>0.&&dist<53.&&plant<.5&&abs(n.y)<.1){
            // Rain runs off two projecting sill ends. The course below
            // each opening stays darker near the drip, lighter downwind.
            vec2 run=vec2(min(abs(f.x-lo.x),abs(f.x-hi.x))*bayM,(lo.y-f.y)*fh);
            float humid=clamp(.06+.16*blotch+.12*r3,.0,.31);
            float coverage=(1.-smoothstep(29.,53.,dist))*uAutumn;
            float streak=(1.-smoothstep(.015,.157+aa.x*bayM,run.x))*
              (1.-smoothstep(.04,.21+.735*r1,run.y))*step(.0,run.y);
            if(frontKind==1.)face*=1.+.68*wash(vec2(dot(vWorld,T),y))*coverage;
            face*=1.-streak*coverage*humid*body;
          }
          if((house>.5 || apartment) && dist<62. && y>=gf){
            // Contact shadow of the real sill and lintel projected on
            // the shell. Measured in metres to stay the same size on a
            // narrow bay or a tall parlour. Preserve the sash opening.
            vec2 jamb=vec2(f.x-lo.x,hi.x-f.x)*bayM;
            float outside=-min(jamb.x,jamb.y);
            float drop=(lo.y-f.y)*fh;
            float dressed=apartment?.5:step(.5,rowFinish)*(1.-step(2.5,rowFinish));
            float extrude=.08+dressed*.074;
            float down=step(.0,drop)*(1.-smoothstep(.12,.29+extrude,drop))*(1.-smoothstep(extrude,.26+extrude,outside));
            float edge=step(.0,outside)*(1.-smoothstep(.035,.084+extrude,outside))
                      *box(f,vec2(0.,lo.y),vec2(1.,hi.y),aa);
            float contact=max(down,edge*.76)*body;
            face*=1.-(.38+.073*dressed)*contact*(1.-smoothstep(26.,59.,dist));
          }
          face *= ao * light;
          // the cornice: a pale band catching the light, a line of shadow under it
          if (masonry > 0.5) {
            float edge = smoothstep(top - 1.25, top - 1.1, y);
            float under = smoothstep(top - 2.1, top - 1.9, y) * (1.0 - edge);
            face = mix(face, wallCol * 1.18 * light, edge);
            face *= 1.0 - 0.38 * under;
          }
          // the reveal: the side or underside of the opening, usually in shade
          vec3 rn = fr.y > hi.y ? vec3(0.0, -1.0, 0.0) : fr.y < lo.y ? vec3(0.0, 1.0, 0.0) : fr.x < lo.x ? T : -T;
          vec3 revealCol = wallCol * 0.8 * (mix(uGndCol, uSkyCol, rn.y * 0.5 + 0.5) * 0.75 + uSunCol * max(dot(rn, uSunDir), 0.0) * lit0 * step(0.01, sunFace));

          // ---- the glass and what is behind it
          vec2 inPane = clamp((fr - lo) / (hi - lo), 0.0, 1.0);
          // no two panes are quite in one plane: each mirrors a slightly different piece of sky
          vec3 gn = normalize(n + (T * (r1 - 0.5) + vec3(0.0, r3 - 0.5, 0.0)) * (0.02 + 0.03 * glass) * near);
          vec3 refl = mirrored(reflect(-view, gn), seed);
          float fres = pow(1.0 - max(dot(gn, view), 0.0), 5.0);
          float mirror = clamp(mix(0.13, 0.4, glass) + 0.9 * fres, 0.0, 1.0);
          // rooms: some lit at night, the odd whole floor burning late
          float frac = 0.16 + 0.4 * fract(seed * 13.7);
          float lit = max(step(1.0 - frac, r1), step(0.9, r2));
          vec3 tone = mix(vec3(1.0, 0.77, 0.45), vec3(0.82, 0.9, 1.0), step(0.62, fract(seed * 5.1 + r2 * 0.37))) * (0.6 + 0.5 * hash21(id + 7.7));
          vec3 flatRoom = mix(vec3(0.045, 0.05, 0.055), tone * 1.25 * min(frac + 0.1, 1.0), uNight);
          vec3 point = mix(vec3(0.045, 0.05, 0.055), tone * lit * 1.5, uNight);
          float far = clamp((max(fw.x, fw.y) - 0.08) * 6.0, 0.0, 1.0); // rooms too small to see into
          vec3 inside = point;
          if (far < 1.0) inside = room(inPane, vt, id, seed, lit, tone, step(1.5, style)).rgb;
          vec3 behind = mix(mix(inside, point, far), flatRoom, lod);
          // blinds drawn to different heights (by day they are what you see of most offices)
          float blind = step(0.42, r3) * step(1.0 - (0.15 + 0.6 * fract(r3 * 7.0)), inPane.y);
          vec3 blindCol = vec3(0.62, 0.6, 0.55) * (ambient * 0.9 + uSunCol * sunFace * lit0 * 0.6) * (0.9 + 0.1 * step(0.5, fract(inPane.y * 22.0)));
          blindCol = mix(blindCol, blindCol * 0.25 + tone * 0.55 * lit, uNight);
          float loftClose=step(.5,frontKind)*(1.-smoothstep(19.,32.,dist))*step(.5,uStreetOrigin.w);
          behind = mix(behind, blindCol, blind * near * (1.0 - glass * 0.6) * (1.-loftClose));
          // Look up from the pavement: nearby sash windows reflect the
          // opposite row and its trees. Skip the probe on walls, remote
          // skylines and the covered ground floor.
          if ((house>.5||frontKind>.5||apartment) && win>.01 && y>=gf && dist<32. && uStreetOrigin.w>.5) {
            float local=(1.-smoothstep(19.,32.,dist))*near;
            vec3 bend=gn+vec3(0.,.026*(step(.5,inPane.y)-.5),0.);
            vec3 ray=reflect(-view,normalize(bend));
            vec3 street=streetReflection(vWorld,ray,refl,uNight,uSnow,uAutumn);
            refl=mix(refl,street,local*.87);
            mirror=mix(mirror,clamp(.208+.14*r3+.583*pow(max(0.,1.-vt.z),2.1),.0,.95),local);
            if(frontKind>0.){
              // Independently lowered canvas shades in the tall loft windows.
              // The roller sits behind the glazing, not on the outside wall.
              vec2 paper=inPane-.039*vt.xy/vt.z;
              float blade=step(.252,r3);
              float rim=.108+.78*fract(13.7*r3+.17*floor(3.*paper.x));
              float fog=.004+aa.y;
              float roll=smoothstep(rim-fog,rim+fog,paper.y)*blade;
              float hem=1.-smoothstep(.0,.031+fog,abs(paper.y-rim));
              vec3 linen=mix(vec3(.838,.779,.647),vec3(.56,.591,.557),r1);
              vec3 cloth=linen*((.284+.511*ambient+.286*sunFace*lit0)*(1.-uNight)+(.072+.787*tone*lit)*uNight);
              behind=mix(behind,cloth*(1.-.28*hem),roll*local);
              mirror=mix(mirror,.315+.197*r3+.261*(1.-vt.z),local);
            }else{
              // Draw the curtains in room space, slightly behind the sash.
              // Vary the draw and fabric per apartment, with a lit return.
              vec2 cloth=inPane-.062*vt.xy/vt.z;
              float drape=step(.376,r1)*(1.-step(.74,r3));
              float gather=.058*exp(-52.*(cloth.y-.386)*(cloth.y-.386));
              float open=.218+.161*r2+gather;
              float seam=abs(cloth.x-.5)-open;
              float width=aa.x*2.+.006;
              float fold=.838+.143*sin(85.*seam)*(1.-smoothstep(.012,.066,width));
              vec3 weave=mix(vec3(.51,.412,.293),vec3(.796,.76,.733),r1);
              vec3 linen=weave*(.183+.407*ambient+.326*max(.0,sunFace)*lit0);
              linen=mix(linen,weave*(.082+tone*.78*lit),uNight);
              float amount=drape*smoothstep(-width,width,seam)*local;
              behind=mix(behind,linen*fold,amount*.86);
            }
            behind*=1.-.34*local*(1.-smoothstep(.0,.108,.5-max(abs(inPane.x-.5),abs(inPane.y-.5))));
          }
          vec3 tint = mix(vec3(1.0), mix(vec3(0.62, 0.74, 0.8), vColor * 1.25, 0.5), glass);
          vec3 glassCol = mix(behind * tint, refl * mix(vec3(1.0), tint, 0.5), mirror * mix(1.0, 0.75, uNight));
          // spandrel glass on curtain walls: the opaque band at each floor
          if (style > 2.5 && style < 3.5) {
            float band = 1.0 - smoothstep(0.24, 0.27, fr.y);
            glassCol = mix(glassCol, refl * tint * 0.55 + vColor * 0.16 * light, band * 0.75);
            // a louvred plant floor every twenty storeys or so
            float mech = step(mod(id.y + floor(seed * 20.0), 23.0), 0.5) * step(9.5, id.y);
            glassCol = mix(glassCol, vec3(0.12, 0.13, 0.14) * (0.7 + 0.6 * step(0.5, fract(y * 3.0))) * light, mech);
          }
          // glazing bars: a sash in old windows, thin mullions in ribbon windows
          float bars = 0.0;
          if(frontKind>0.){
            // Wide iron shop windows, small industrial lights or twin sashes.
            vec2 count=frontKind==1.?vec2(3.,2.):frontKind==2.?vec2(4.,4.):vec2(2.,2.);
            vec2 panel=abs(fract(inPane*count+.5)-.5);
            vec2 edge=aa*count/(hi-lo);
            vec2 glaze=1.-smoothstep(vec2(.024)-edge,vec2(.024)+edge,panel);
            bars=max(glaze.x,glaze.y)*(1.-smoothstep(.23,.55,max(edge.x,edge.y)));
            if(frontKind!=2.)bars=max(bars,line(inPane.y,.726,.014,aa.y));
          }else if (style < 1.5) bars = max(line(inPane.y, 0.5, 0.03, aa.y / max(hi.y - lo.y, 0.1)), line(inPane.x, 0.5, 0.02, aa.x / max(hi.x - lo.x, 0.1)) * step(0.5, r3));
          else if (style > 1.5 && style < 2.5) bars = line(inPane.x, 0.5, 0.03, aa.x * 2.0);
          glassCol = mix(glassCol, frontKind>0.?vec3(.138,.157,.157)*light:face*.55+.02, bars*near*.9);
          // sunlight flashing off the glass
          float spec = pow(max(dot(reflect(-uSunDir, gn), view), 0.0), 90.0);
          glassCol += uSunCol * spec * (0.5 + 1.6 * glass) * lit0 * (1.0 - uNight);

          col = mix(face, revealCol, reveal);
          col = mix(col, glassCol, win);

          // ---- plant floors at the top of modern towers: louvres, and a wash of light at night
          if (plant > 0.5) {
            float slat = step(0.45, fract(y * 2.6));
            col = mix(vec3(0.32, 0.34, 0.36), vColor * 0.5, 0.4) * (0.62 + 0.38 * mix(slat, 0.55, clamp(fwidth(y * 2.6), 0.0, 1.0))) * light;
          }

          // ---- Times Square: the lower floors are covered in giant screens, each playing its own loop
          if (screens > 0.5 && y > gf && y < gf + 20.0 + 34.0 * hash21(vec2(seed * 13.0, 6.0)) && plant < 0.5) {
            float pw = 3.0 + floor(hash21(vec2(seed * 11.0, 1.0)) * 4.0), ph = 8.0 + 10.0 * hash21(vec2(seed * 17.0, 2.0));
            vec2 pc = vec2(u / pw, (y - gf) / ph), pid = floor(pc), pf = fract(pc), pa = fwidth(pc) + 0.002;
            // which wall this is (where it starts and which line it stands on), so that no two walls show the same programme
            pid += floor(vec2(dot(vWorld.xz, T.xz) - u * bayM, dot(vWorld.xz, n.xz)) / 2.0 + 0.5) * vec2(3.0, 7.0);
            float on = step(0.2, hash21(pid + seed * 3.3));
            float lit2 = box(pf, vec2(0.025, 0.04), vec2(0.975, 0.96), pa) * on;
            float kind = hash21(pid * 1.3 + 5.0 + seed);
            // each screen cuts to its next picture every few seconds
            float cut = floor(uTime * (0.1 + 0.16 * hash21(pid + 9.0)) + hash21(pid + 4.0) * 7.0);
            float h0 = hash21(pid + cut * 0.37 + 1.0), h1 = hash21(pid + cut * 0.61 + 2.0);
            vec3 ca = mix(vec3(1.0), hue(h0), 0.84), cb = mix(vec3(1.0), hue(h0 + 0.07 + 0.35 * step(0.6, h1)), 0.72), ad;
            float shape = pw * bayM / ph;                    // how much wider than tall the screen is
            vec2 q = (pf - 0.5) * vec2(shape, 1.0);
            // A theatre poster occupies its physical screen. The wall's
            // bay index advances from right to left when seen from outside.
            if (kind < 0.73 && shape > .48 && shape < 2.25) {
              float id = floor(hash21(pid * vec2(8.12,3.11) + cut + 33.) * 8.);
              vec2 origin = vec2(mod(id,4.),1. - floor(id/4.));
              vec2 uv = vec2(1.-pf.x,pf.y);
              uv = (uv-.5) * .888 + .5;
              ad = texture2D(uPlaybills,(origin+clamp(uv,.006,.994))/vec2(4.,2.)).rgb;
              float glintPass = smoothstep(.86,1.,cos(uTime*.71+q.x*3.1+q.y+id));
              ad = ad * vec3(.83,.8,.78) + .035*glintPass;
            } else if (kind < 0.42) {
              // moving pictures, too far off to make out: slow fields of related colour, something bright passing through
              float n1 = vnoise(pf * vec2(2.0 * shape, 2.6) + vec2(uTime * 0.12, cut * 3.1) + pid);
              float n2 = vnoise(pf * vec2(3.4 * shape, 4.2) - vec2(uTime * 0.08, cut * 1.7) + pid * 2.3);
              ad = mix(ca * 0.22, cb * 0.9, smoothstep(0.25, 0.8, n1));
              ad = mix(ad, vec3(1.0, 0.95, 0.88), smoothstep(0.6, 0.88, n2) * 0.85);
              ad *= 1.0 - 0.55 * dot(pf - 0.5, pf - 0.5) * 2.0;
            } else if (kind < 0.72) {
              // a brand's card: a white mark on a deep colour, a line of type under it
              vec3 ground = ca * (0.3 + 0.35 * h1);
              float r = length(q - vec2(0.0, 0.07)), which = hash21(pid + cut * 1.3 + 6.0), soft = pa.y * 1.5 + 0.004;
              float mark = which < 0.4 ? smoothstep(0.2 + soft, 0.2 - soft, r) * smoothstep(0.11 - soft, 0.11 + soft, r)
                : which < 0.7 ? smoothstep(0.17 + soft, 0.17 - soft, r)
                : box(q, vec2(-0.26, 0.0), vec2(0.26, 0.15), vec2(soft));
              float type = box(pf, vec2(0.22, 0.17), vec2(0.78, 0.25), pa) * step(0.35, hash21(vec2(floor(pf.x * 26.0), pid.x + cut)));
              ad = mix(ground, vec3(1.0), max(mark, type * 0.9));
            } else if (kind < 0.9) {
              // rows of type crawling across a dark ground
              float rowAt = pf.y * 4.0, row = floor(rowAt);
              float x = pf.x * shape * 3.0 + uTime * (0.2 + 0.25 * hash21(vec2(row, pid.x))) * (mod(row, 2.0) * 2.0 - 1.0);
              float letter = step(0.3, hash21(vec2(floor(x * 5.0), row + pid.y * 7.0))) * step(0.12, fract(x * 5.0)) * step(0.22, fract(rowAt)) * step(fract(rowAt), 0.76);
              ad = mix(vec3(0.02, 0.02, 0.04), mix(vec3(1.0), ca, step(1.5, row) * 0.9), letter);
            } else {
              // bold diagonal bands, white and one colour, sliding
              ad = mix(ca * 0.8, vec3(0.97), step(0.5, fract((q.x + pf.y) * 1.6 - uTime * 0.2)));
            }
            // from far away a screen is its average colour; up close it is made of points of light
            ad = mix(ad, mix(ca, cb, 0.5) * 0.55 + 0.1, clamp((max(pa.x * shape, pa.y) - 0.03) * 12.0, 0.0, 1.0) * 0.8);
            vec2 led = fract(vec2(u * bayM, y) * 14.0);
            ad *= mix(1.0, 0.72 + 0.5 * step(0.22, led.x) * step(0.22, led.y), clamp(1.0 - fwidth(y * 14.0) * 2.5, 0.0, 1.0));
            vec3 screenCol = (ad * 0.92 + 0.04) * mix(0.85, 1.5, uNight);
            col = mix(col, mix(vec3(0.03), screenCol, box(pf, vec2(0.04, 0.06), vec2(0.96, 0.94), pa)), lit2);
            win *= 1.0 - lit2;
          }

          // ---- the ground floor: shop fronts, signs, doors, lobbies
          if (y < gf && base < 0.5 && house < 0.5) {
            float yy = y / gf;
            float unit = u * 0.5, sid = floor(unit), sf = fract(unit);
            vec2 sa = vec2(fwidth(unit), fwidth(yy)) * 0.75 + 0.0015;
            float h1 = hash21(vec2(sid, seed * 71.0)), h2 = hash21(vec2(sid + 13.0, seed * 29.0));
            float lobby = step(0.78, h1);
            vec3 stone = mix(wallCol, vec3(0.3, 0.29, 0.28), 0.35 * masonry + 0.5 * (1.0 - masonry)) * ao * light;
            float shopGlass = box(vec2(sf, yy), vec2(0.07, 0.09), vec2(0.93, mix(0.66, 0.8, lobby)), sa);
            float door = box(vec2(sf, yy), vec2(0.4, 0.02), vec2(0.6, 0.58), sa);
            // a sign board or an awning over each shop, in the shop's own colour
            float board = box(vec2(sf, yy), vec2(0.07, 0.7), vec2(0.93, 0.9), sa) * (1.0 - lobby);
            float pickC = hash21(vec2(sid, 5.0));
            vec3 brand = pickC < 0.2 ? vec3(0.09, 0.1, 0.11) : pickC < 0.36 ? vec3(0.1, 0.24, 0.16) : pickC < 0.5 ? vec3(0.4, 0.09, 0.1) : pickC < 0.62 ? vec3(0.1, 0.15, 0.32) : pickC < 0.76 ? vec3(0.78, 0.76, 0.7) : pickC < 0.88 ? vec3(0.55, 0.36, 0.12) : mix(vec3(0.3), hue(h2), 0.55);
            float stripes = step(0.5, h2) * step(0.5, fract(sf * 14.0)) * 0.25;
            vec3 boardCol = brand * (1.0 - stripes) * (ambient + uSunCol * sunFace * lit0);
            boardCol += (brand * 0.9 + 0.12) * uNight * 1.3 * step(0.3, h2);     // lit signs
            // inside the shop: bright at night, a dim interior with goods by day
            vec3 shopRefl = mirrored(reflect(-view, n), seed);
            vec4 shop = room(vec2(sf, yy / 0.7), vt, vec2(sid, -1.0), seed, 1.0, mix(vec3(1.0, 0.9, 0.72), vec3(0.9, 0.95, 1.0), step(0.5, h2)), 0.0);
            float goods = step(0.5, hash21(floor(vec2(sf * 9.0, yy * 5.0)) + sid)) * step(yy, 0.4);
            vec3 inShop = shop.rgb * (1.0 + 0.9 * uNight) + mix(vec3(0.04), mix(vec3(0.3, 0.27, 0.22), hue(h2 + 0.3), 0.3) * 0.5, goods) * (0.35 + 0.65 * uNight);
            float shopFres = pow(1.0 - max(dot(n, view), 0.0), 5.0);
            vec3 shopCol = mix(inShop, shopRefl, clamp(0.1 + shopFres, 0.0, 1.0) * mix(1.0, 0.4, uNight));
            shopCol = mix(shopCol, shopCol * 0.6, door * (1.0 - box(vec2(sf, yy), vec2(0.42, 0.04), vec2(0.58, 0.56), sa)));
            float frame = max(line(sf, 0.5, 0.012, sa.x) * step(0.6, h2), line(yy, 0.52, 0.012, sa.y) * lobby);
            shopCol = mix(shopCol, vec3(0.08), frame * 0.8);
            // Beyond the individually modelled frontages, avoid the flat
            // white wash of the office interior shader at the next junction.
            // Place lamps and shelving behind the pane in facade coordinates.
            vec2 streetAddress=westFifty(vWorld);
            float nearbyStore=max(1.-smoothstep(89.,148.,dist),uDistrict*(1.-smoothstep(98.,163.,abs(streetAddress.y-25.)))*
              smoothstep(-263.,-205.,streetAddress.x)*(1.-smoothstep(151.,221.,streetAddress.x)));
            shopCol*=1.-.48*uNight;
            boardCol*=1.-.39*uNight;
            if(nearbyStore>.001){
              vec3 timber=h1<.38?vec3(.066,.165,.151):h1<.69?vec3(.252,.068,.043):vec3(.076,.094,.121);
              timber=mix(timber,brand,.37*step(.57,pickC));
              // An arcade, shutters and inset shelves remain below the
              // contrast of the actual green OPEN lights at either side.
              float shutter=step(.865,h2)*step(yy,.68);
              float frames=step(.31,h1)*step(h1,.72);
              float tubes=1.-smoothstep(.004,.016,abs(fract(sf*4.)-.5));
              float halfTile=fract(yy*28.);
              vec3 bronze=vec3(.87,.57,.283),incandescent=vec3(1.,.637,.316);
              float power=mix(.19,1.,smoothstep(.05,.26,h2))*(.47+.53*uNight)*(.67+.52*h1);
              vec2 offset=vt.xy/max(.51,vt.z)*vec2(.111,.164);
              vec2 back=vec2(sf,yy)-offset;
              float shelfCell=fract(back.x*4.5+.2);
              float shelf=step(.04,shelfCell)*step(shelfCell,.94);
              float lineY=fract(back.y*7.);
              float shelfFrame=shelf*smoothstep(.16,.22,lineY);
              float pattern=hash21(floor(back*vec2(22.,7.))+vec2(h1,h2));
              float book=shelfFrame*step(.14,pattern)*step(lineY,.48+.45*pattern);
              float illumination=.22+.7*pow(.5+.5*cos(back.x*21.+h1*9.),2.);
              vec3 backWall=vec3(.274,.129,.07)*(.88-.43*shelfFrame);
              backWall+=book*mix(bronze,vec3(.095,.387,.288),step(.52,pattern))*.73;
              backWall+=vec3(.67,.344,.176)*smoothstep(.34,.61,back.y);
              vec3 inner=(backWall*illumination+shop.rgb*vec3(.35,.218,.142))*power;
              vec2 h=vec2(sf,yy)-offset*.52;
              float rx=abs(fract(h.x*3.)-.5);
              float yyLamp=h.y-.482-h2*.046;
              float lamp=(1.-smoothstep(.080,.12,rx+.94*yyLamp))*(1.-smoothstep(.026,.035,abs(yyLamp)));
              inner+=incandescent*power*(lamp*1.47+.44*exp(-length(vec2(rx,yyLamp*4.62))*5.8));
              inner*=1.-.67*step(yy,.194);
              vec3 pane=mix(inner,shopRefl,clamp(.162+.57*shopFres,.0,.73));
              float metal=max(line(sf,.326,.012,sa.x),line(sf,.674,.012,sa.x));
              metal=max(metal,line(yy,.568,.011,sa.y));
              float relief=line(yy,.621,.005,sa.y)+line(yy,.159,.007,sa.y);
              float trim=box(vec2(sf,yy),vec2(.053,.041),vec2(.947,.938),sa);
              vec3 pilaster=mix(vec3(.242,.196,.157)*(.53+.51*(1.-uNight)),timber,trim);
              pilaster*=.9+.2*cos(sf*61.);
              pilaster+=bronze*line(yy,.922,.007,sa.y)*.64;
              pane=mix(pane,timber*.72,max(tubes*frames,metal))+bronze*relief*power*.7;
              vec3 slats=(.095+vec3(.072,.075,.064)*smoothstep(.13,.32,halfTile))*(.49+.46*light);
              pane=mix(pane,slats+.087*shopRefl,shutter*(1.-smoothstep(.005,.044,sa.y)));
              pane*=1.-.26*smoothstep(.51,.66,yy);
              float lintel=line(yy,.723,.004,sa.y)+line(yy,.876,.006,sa.y);
              vec3 fascia=timber*(.87+.55*power)+bronze*lintel*.96;
              float segments=step(.51,hash21(vec2(floor(sf*41.),sid+seed)));
              float pinstripes=box(vec2(sf,yy),vec2(.29,.773),vec2(.71,.825),sa);
              fascia+=bronze*pinstripes*(.21+.64*segments)*(1.-smoothstep(.008,.032,sa.x));
              stone=mix(stone,pilaster,nearbyStore);
              shopCol=mix(shopCol,pane,nearbyStore);
              boardCol=mix(boardCol,fascia,nearbyStore);
            }
            vec3 ground = mix(stone, shopCol, shopGlass);
            ground = mix(ground, boardCol, board);
            // a line of shadow under the first-floor band
            ground *= 1.0 - 0.3 * smoothstep(0.9, 0.97, yy);
            float lodG = clamp((max(sa.x, sa.y) - 0.12) * 6.0, 0.0, 1.0);
            vec3 flatGround = mix(stone, mix(vec3(0.1), vec3(1.0, 0.86, 0.62) * 0.9, uNight), 0.5);
            col = mix(ground, flatGround, lodG);
            win = 0.0;
          }

          // ---- the glow at the crown of tall towers at night
          float crown = smoothstep(crownY - max(crownY * 0.07, 6.0), crownY, y) * step(110.0, crownY) * step(0.45, fract(seed * 3.3));
          vec3 crownCol = mix(vec3(1.0, 0.92, 0.75), hue(fract(seed * 11.0)) * 0.7 + 0.3, step(0.7, fract(seed * 17.0)));
          col += crownCol * crown * uNight * (0.35 + 0.5 * plant) * (1.0 - win * 0.6);

          }
          if(distant>.0){
            float windows;
            vec3 distantColor=longLens(vColor,vWorld,n,view,vUv4,crownY,seed,style,glass,plant,light,windows);
            if(distant<.999){
              col=mix(col,distantColor,distant);
              win=mix(win,windows,distant);
            }else{col=distantColor;win=windows;}
          }
          // light show: behind the shock front every window joins in, each building with its own colour and rhythm
          vec2 show = showAt(vWorld.xz);
          if (show.x + show.y > 0.001) {
            float drift = fract(seed * 7.31 + uTime * 0.05);
            float city = fract(seed * 5.3) < 0.12 ? 0.11 : 0.53 + 0.4 * abs(2.0 * drift - 1.0);
            vec3 rgb = mix(vec3(1.0), hue(mix(fract(seed * 7.31 + uTime * 0.07), city, uShowPalette)), 0.85);
            float fh = style < 0.5 ? 3.3 : style < 1.5 ? 3.0 : style < 2.5 ? 3.5 : style < 3.5 ? 4.0 : style < 4.5 ? 3.6 : 3.8;
            float kind = fract(seed * 3.7), fl = (y - (style < 1.5 ? 4.3 : 5.8)) / fh, beat;
            vec2 id = floor(vec2(u,fl));
            if (kind < 0.34) beat = 0.55 + 0.45 * sin(uTime * 4.0 + seed * 40.0);                       // whole tower pulsing
            else if (kind < 0.67) beat = smoothstep(0.3, 0.7, fract(fl / 14.0 - uTime * 0.6 + seed));   // bands climbing
            else beat = step(y / max(top, 3.4), 0.2 + 0.8 * abs(sin(uTime * (1.2 + 2.0 * hash21(vec2(id.x, seed * 9.0))) + id.x))); // equaliser bars
            float screen = max(win, plant * 0.8);
            col += (rgb * beat * show.y + vec3(0.8, 0.95, 1.0) * show.x * 1.6) * screen * 1.15 + rgb * show.x * 0.22;
          }
        }
        col=skylight(col,vWorld,n,seed,lit0,dist);
        gl_FragColor = vec4(applyFog(col, dist), 1.0);
      }`,
  });
}

// ---------- flat-coloured geometry: ground, parks, roads, trees ----------
// marks: the geometry is a road with aMarkA/aMarkB attributes, and gets lane lines painted on it.
// surface: what the ground is made of, for close-up detail: 1 paving flags, 2 grass, 3 asphalt, 4 large pavers, 5 a path
export function flatMaterial({ emissive = [0, 0, 0], decal = false, doubleSide = false, offset = false, marks = false, kerbs = false, surface = 0 } = {}) {
  return new THREE.ShaderMaterial({
    defines: { ...(marks ? { MARKS: 1 } : {}), ...(kerbs ? { KERBS: 1 } : {}), SURFACE: surface },
    uniforms: { ...env, uEmissive: { value: V(...emissive) }, ...(marks ? { uWear: { value: roadMasks() } } : {}) },
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    depthTest: !decal,
    depthWrite: !decal,
    polygonOffset: offset,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      varying vec3 vWorld, vNormal, vColor;
      #ifdef CONDENSER
        varying vec3 cellPos,cellSize,cellRoot;
      #endif
      #ifdef WATERWORKS
        attribute float plank;
        varying vec3 vCask;
      #endif
      #ifdef MARKS
        attribute vec4 aMarkA, aMarkB;
        varying vec4 vMarkA, vMarkB;
        varying float vHalfRoad;
      #endif
      #if SURFACE == 5
        attribute vec2 aWalk;
        varying vec2 vWalk;
      #elif defined(KERBS)
        attribute float aStone;
        varying float vStone;
      #endif
      void main() {
        vec3 p = position, n = normal, c = aColor;
        #ifdef WATERWORKS
          vCask=vec3(plank,p.y,fract(instanceMatrix[0].x*5.731+instanceMatrix[2].x*21.79));
        #elif defined(CONDENSER)
          cellPos=p;
          cellSize=vec3(length(instanceMatrix[0].xyz),instanceMatrix[1].y,length(instanceMatrix[2].xyz));
          cellRoot=instanceMatrix[3].xyz;
        #endif
        #ifdef MARKS
          vMarkA = aMarkA; vMarkB = aMarkB;
          vHalfRoad = abs(aMarkA.x);
        #endif
        #if SURFACE == 5
          vWalk = vec2(aWalk.x * .01 - 5.0, aWalk.y * .0625);
        #elif defined(KERBS)
          vStone = aStone;
        #endif
        #ifdef USE_INSTANCING
          p = (instanceMatrix * vec4(p, 1.0)).xyz;
          n = mat3(instanceMatrix) * n;
        #endif
        #ifdef USE_INSTANCING_COLOR
          c *= instanceColor;
        #endif
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorld = wp.xyz; vNormal = n; vColor = c;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${cedar}
      #ifdef HARBOR_PARK
        ${fieldLines}
      #endif
      #if SURFACE == 1 || SURFACE == 3 || SURFACE == 4 || SURFACE == 5
        ${atlas}
        ${cityFloor}
      #endif
      #ifdef CONDENSER
        varying vec3 cellPos,cellSize,cellRoot;
        ${condenser}
      #endif
      uniform vec3 uEmissive;
      varying vec3 vWorld, vNormal, vColor;
      #ifdef MARKS
        varying float vHalfRoad;
        ${roadWear}
        varying vec4 vMarkA; // across (m, + = right of the drawing direction), along (m), stretch length (m), lane width (m)
        varying vec4 vMarkB; // lanes per direction, flags (1 one-way, 2 junction at start, 4 junction at end), parking line offset, kind (2 = crossing)
      #elif SURFACE == 2
        ${parkFloor}
      #elif SURFACE == 5
        varying vec2 vWalk;
        ${walkWear}
      #elif defined(KERBS)
        varying float vStone;
        ${kerbWear}
      #endif
      void main() {
        vec3 n = normalize(vNormal);
        if (!gl_FrontFacing) n = -n;
        vec3 base = vColor;
        #ifdef GRANITE
          // Ashlar courses follow the bridge axis. Keep joints steady
          // between instanced pieces and filter them at rooftop distance.
          vec2 axis=vec2(.692177,.721728);
          float s=dot(vWorld.xz,abs(dot(n.xz,axis))>.5?vec2(-axis.y,axis.x):axis);
          vec2 uv=vec2(s/1.77,vWorld.y/.717);
          float scale=max(fwidth(uv.x),fwidth(uv.y));
          uv.x+=.5*mod(floor(uv.y),2.);
          float age=hash21(floor(uv));
          vec2 f=fract(uv);
          vec2 gap=abs(f-.5);
          float seams=max(gap.x,gap.y);
          float shade=smoothstep(.456,.502,seams);
          float lip=smoothstep(.421,.47,gap.y)*(1.-smoothstep(.478,.50,gap.y));
          float mark=(lip*sign(f.y-.5)*.22-shade*.43+.27*(age-.51))*(1.-smoothstep(.26,1.21,scale));
          float wet=1.-smoothstep(1.,9.,vWorld.y);
          base*=(.907+mark+.17*(vnoise(vec2(s*.39,vWorld.y*.59))-.5))*(1.-wet*.43);
        #endif
        #ifdef WATERWORKS
          base=patina(base,vCask);
        #elif defined(CONDENSER)
          base=cabinet(base,cellPos,cellSize,n,cellRoot);
        #endif
        #if SURFACE > 0
        {
          // what the ground is made of shows only on level ground and near enough to matter
          float eye = length(cameraPosition - vWorld);
          float level = step(0.9, abs(n.y));
          // across and along the street grid, which lies 29 degrees off north
          vec2 g = vec2(vWorld.x * 0.8746 + vWorld.z * 0.4848, vWorld.x * 0.4848 - vWorld.z * 0.8746);
          #if SURFACE == 1 || SURFACE == 4
            // flags of concrete (or larger stone pavers): a grid of joints, each flag its own shade
            float cellSize = SURFACE == 1 ? 1.5 : 3.0;
            vec2 c = g / cellSize, cf = fract(c), cw = fwidth(c);
            float joint = max(1.0 - smoothstep(0.0, cw.x * 1.5 + 0.012, min(cf.x, 1.0 - cf.x)), 1.0 - smoothstep(0.0, cw.y * 1.5 + 0.012, min(cf.y, 1.0 - cf.y)));
            float sharp = clamp(1.0 - max(cw.x, cw.y) * 2.2, 0.0, 1.0);
            base *= 1.0 - level * sharp * (0.15 * joint - 0.07 * (hash21(floor(c)) - 0.5));
            base *= 0.95 + 0.1 * vnoise(vWorld.xz * 0.08);                    // stains and wear, at any distance
          #elif SURFACE == 2
            // grass: mottled, faintly striped by the mower, coarse blades up close
            float mottle = fbm(vWorld.xz * 0.035);
            float stripe = step(0.5, fract(g.x / 5.0)) * clamp(1.0 - fwidth(g.x / 5.0) * 2.0, 0.0, 1.0);
            float blades = (vnoise(vWorld.xz * 23.0) - 0.5) * clamp(1.0 - eye / 14.0, 0.0, 1.0);
            base *= 0.84 + 0.34 * mottle + 0.03 * stripe + 0.22 * blades;
            base = mix(base, base * vec3(1.12, 1.06, 0.78), smoothstep(0.55, 0.8, fbm(vWorld.xz * 0.012 + 7.0)) * 0.5); // drier patches
            autumnGround(base,vWorld,eye,mottle);
          #elif SURFACE == 3
            // asphalt: grain, darker and lighter patches, a few sealed cracks
            base *= mix(vec3(1.535,1.46,1.355),vec3(1.),max(uSnow,uNight));
            float sampleWidth = length(fwidth(vWorld.xz));
            float grain = (vnoise(vWorld.xz * 31.0) - 0.5) * (1.0 - smoothstep(.017, .057, sampleWidth));
            float patches = vnoise(g * vec2(0.5, 0.07)) * 0.6 + vnoise(vWorld.xz * 0.045) * 0.4;
            base *= 0.9 + 0.2 * patches + 0.14 * grain;
            #ifndef MARKS
              float crack = 1.0 - smoothstep(0.0, 0.008, abs(vnoise(g * vec2(0.55, 0.035) + 3.0) - 0.5));
              base *= 1.0 - 0.1 * crack * clamp(1.0 - eye / 40.0, 0.0, 1.0) * level;
            #endif
          #elif SURFACE == 5
            // a made path: fine gravel in the surface
            float grit = (vnoise(vWorld.xz * 27.0) - 0.5) * (1.0 - smoothstep(.018, .061, length(fwidth(vWorld.xz))));
            base *= 0.93 + 0.12 * vnoise(vWorld.xz * 0.12) + 0.13 * grit;
            walkSurface(base, vWorld, vWalk, eye);
          #endif
        }
        #elif defined(KERBS)
          if (vStone > .5) kerbSurface(base,vWorld,(vStone-1.)*.05);
        #endif
        #ifdef MARKS
        float polish;
        {
          float across = vMarkA.x, along = vMarkA.y, len = vMarkA.z, lw = vMarkA.w;
          float lanes = vMarkB.x, flags = vMarkB.y, park = vMarkB.z;
          float ax = fwidth(across) + 0.001, ay = fwidth(along) + 0.001;
          float paint = 0.0;
          vec3 paintCol = vec3(0.86, 0.86, 0.83);
          if (vMarkB.w > 1.5) {
            // zebra crossing: bars across the direction people walk
            float s = fract(along / 1.3);
            paint = smoothstep(0.0, ay / 1.3, s) * (1.0 - smoothstep(0.5, 0.5 + ay / 1.3, s));
          } else if (lanes > 0.5) {
            float oneWay = mod(flags, 2.0);
            float j0 = mod(floor(flags / 2.0), 2.0), j1 = mod(floor(flags / 4.0), 2.0);
            // nothing is painted inside a junction
            float open = smoothstep(8.5, 9.5, min(mix(1000.0, along, j0), mix(1000.0, len - along, j1)));
            // dashed dividers between lanes going the same way
            float u = oneWay > 0.5 ? across / lw + lanes * 0.5 : abs(across) / lw;
            float k = floor(u + 0.5);
            float divider = 1.0 - smoothstep(0.07, 0.07 + ax, abs(u - k) * lw);
            divider *= step(0.5, k) * step(k, lanes - 0.5);
            divider *= 1.0 - smoothstep(0.33, 0.33 + ay / 9.0, fract(along / 9.0));
            // solid edge of the kerbside parking lane
            float edge = park > 0.0 ? 0.8 * (1.0 - smoothstep(0.06, 0.06 + ax, abs(abs(across) - park))) : 0.0;
            if (park < 0.) {
              float seam=1.-smoothstep(.055,.055+ax,abs(across+park));
              float ends=(1.-smoothstep(.043,.043+ay,abs(mod(along,5.95)-2.96)))*
                          (1.-smoothstep(.27,.30+ax,abs(across+park-.26)));
              edge=max(seam,ends)*.67;
            }
            paint = max(divider, edge) * open;
            // double yellow centre line on two-way streets
            float centre = (1.0 - oneWay) * open * (1.0 - smoothstep(0.06, 0.06 + ax, abs(abs(across) - 0.17)));
            if (centre > paint) { paint = centre; paintCol = vec3(0.86, 0.67, 0.2); }
            // stop lines just short of a junction, on the half of the road driving towards it
            float inLanes = step(abs(across), oneWay > 0.5 ? lanes * lw * 0.5 : lanes * lw);
            float stopEnd = j1 * (1.0 - smoothstep(0.25, 0.25 + ay, abs(len - along - 9.3))) * max(oneWay, step(0.0, across));
            float stopStart = (1.0 - oneWay) * j0 * (1.0 - smoothstep(0.25, 0.25 + ay, abs(along - 9.3))) * step(across, 0.0);
            float stop = max(stopEnd, stopStart) * inLanes;
            if (stop > paint) { paint = stop; paintCol = vec3(0.86, 0.86, 0.83); }
          }
          // A mapped bike strip reserves its own kerb. The fourth component
          // contains the side mask and half width, in metres, for these ways.
          if(vMarkB.w < -64.0){
            float code = floor(-vMarkB.w/64.);
            float wing = mod(-vMarkB.w,64.);
            float side = sign(across);
            float activeSide = max(step(2.5,code),1.-step(0.4,abs(code-(1.5+.5*side))));
            float room = min(1.94,wing*.48);
            float inset = wing-abs(across);
            float margin = min(inset-.09,room-inset);
            float j0=mod(floor(flags/2.),2.), j1=mod(floor(flags/4.),2.);
            float off = min(mix(80.,along,j0),mix(80.,len-along,j1));
            float green = smoothstep(-ax,ax,margin)*activeSide*smoothstep(3.8,5.5,off);
            base=mix(base,vec3(.155,.499,.394)*(.64+base.g),green*.80);
            float border=1.-smoothstep(.032,.071+ax,abs(margin-.08));
            vec2 q=vec2(inset-(room+.09)*.5,mod((along-len*.5)*mix(side,1.,mod(flags,2.))+11.,22.)-11.);
            // A painted bicycle and directional chevron. No extra draw calls.
            float aa=max(ax,ay);
            float chevron=max(abs(q.x)-.43,abs(q.y+abs(q.x)*.82-1.54)-.072);
            vec2 frame=vec2(q.x,abs(q.y));
            float hoops=abs(length(frame-vec2(-.175,.548))-.226)-.039;
            float tube=max(abs(frame.x*.79+frame.y*.61-.159)-.041,max(frame.y-.56,.006-frame.y));
            float bar=max(abs(q.x-.17)-.047,abs(q.y)-.39);
            float seat=max(abs(q.x-.305)-.05,abs(q.y+.276)-.103);
            float handle=max(abs(q.x-.289)-.043,abs(q.y-.361)-.105);
            float mark=min(min(chevron,hoops),min(min(tube,bar),min(seat,handle)));
            float white=max(border,(1.-smoothstep(-.014,.016+aa,mark))*step(4.,len))*green;
            if(white>paint){paint=white;paintCol=vec3(.91,.94,.88);}
          }
          // once a line is thinner than a pixel, fade it out rather than let it shimmer
          paint *= clamp(1.5 - max(ax, ay) * 3.0, 0.0, 1.0);
          polish = streetWear(base, paint, vWorld, vMarkA, vMarkB, vec2(ax,ay));
          base = mix(base, paintCol, paint * 0.9);
        }
        #endif
        #ifdef HARBOR_PARK
          base=parkDeck(base,vWorld.xz);
        #endif
        if (uSnow > 0.001) {
          float eyeS = length(cameraPosition - vWorld);
          #if SURFACE == 3
            // streets: ploughed and driven on, so wet and dark, with what is left of the snow in patches
            base *= mix(1.0, 0.72, uSnow);
            float keep = 0.34;
          #elif SURFACE == 5
            float keep = 0.5;
          #elif SURFACE == 2
            float keep = 1.0;
          #elif SURFACE == 1 || SURFACE == 4
            float keep = 0.8;
          #else
            float keep = 0.93;
          #endif
          base = mix(base, snowColour(vWorld, eyeS), snowOn(n, vWorld, keep));
        }
        vec3 col = base * lambert(n, vWorld) + uEmissive * uNight;
        #ifdef MARKS
          if(polish>0.0){
            vec3 view = normalize(cameraPosition-vWorld);
            float low = 1.-abs(view.y);
            col += polish * low * low * (.034+.051*uSnow) * mix(vec3(.77,.84,1.),vec3(.35,.49,.78),uNight);
          }
        #endif
        #if SURFACE == 1
          col=blocksBelow(col,vWorld,length(cameraPosition-vWorld));
        #elif SURFACE == 3 || SURFACE == 5 || SURFACE == 4
          float aerial=aloft();
          if(aerial>.001){
            col*=1.-aerial*(1.-uNight)*.337;
            if(uNight>.001&&uChart>0.){
              vec2 st=chartUV(vWorld.xz);
              float m=texture2D(uHarbor,st).g;
              float l=textureLod(uHarbor,st,1.7).g;
              float pools=vnoise(vWorld.xz*.098);
              col+=uNight*survey(st)*aerial*lamplight(vWorld.xz,m,l,pools);
            }
          }
        #elif SURFACE == 2
          col*=1.-aloft()*(1.-uNight)*.32;
        #elif defined(SUSPENSION)
          col+=uNight*(mix(vec3(.126,.178,.228),vec3(.49,.378,.234),smoothstep(.49,.67,base.r))
            *(.64+.36*cos(vWorld.y*.188)))*(.74+.26*abs(n.x));
        #endif
        col += vec3(0.35, 0.7, 1.0) * showAt(vWorld.xz).x * 0.55;
        gl_FragColor = vec4(applyFog(col, length(cameraPosition - vWorld)), 1.0);
      }`,
  });
}

// ---------- water ----------
export function waterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...env },
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${SKY}
      ${atlas}
      ${estuary}
      varying vec3 vWorld;
      void main() {
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        vec3 view = toCam / dist;
        vec2 p = vWorld.xz;
        float near = clamp(1.0 - dist / 2200.0, 0.0, 1.0);
        float w = sin(p.x * 0.09 + uTime * 0.9) * sin(p.y * 0.12 - uTime * 0.7)
                + 0.5 * sin((p.x + p.y) * 0.33 + uTime * 1.6);
        vec3 deep = vec3(0.13, 0.27, 0.36), shallow = vec3(0.2, 0.37, 0.46);
        vec3 col = mix(deep, shallow, 0.5 + 0.22 * w * near) * (uSkyCol * 1.5 + uSunCol * 0.35);
        float fres = pow(1.0 - max(view.y, 0.0), 4.0);
        col = mix(col, uFogCol, fres * 0.55);
        vec3 nrm = normalize(vec3(0.05 * w * near, 1.0, 0.05 * w * near));
        float glint = pow(max(dot(reflect(-uSunDir, nrm), view), 0.0), 180.0);
        col += uSunCol * glint * 0.9;
        if(uChart>0.)col=mix(col,harbor(vWorld,view,dist),uChart);
        gl_FragColor = vec4(applyFog(col, dist), 1.0);
      }`,
  });
}

// ---------- street lights (night only) ----------
export function lightsMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...env, uScale: { value: 600 }, uSize: { value: 7 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uScale, uSize, uFogDensity;
      varying float vFade;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float d = max(-mv.z, 0.1);
        // At rooftop height street bulbs must separate, even in a long lens.
        float lift=smoothstep(43.,126.,cameraPosition.y);
        gl_PointSize=clamp(uSize*uScale/d*(1.-.32*lift),2.4,30.-19.*lift);
        float f = d * uFogDensity;
        vFade=exp(-f*f)*(1.-.89*smoothstep(1860.,4290.,d));
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying float vFade;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float a = 1.0-smoothstep(0.0,1.0,r);
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.4) * a * (0.35 + a) * uNight * vFade, 1.0);
      }`,
  });
}

// ---------- textured car models (instanced; the texture is multiplied by the car's paint) ----------
// Works instanced (cars, trees) or as a plain mesh (landmarks). glow: how brightly it is floodlit at night.
// bump: a normal map (optional). A low-poly model that carries its fine detail in one (a "baked low-poly")
// is then lit as if the detail were modelled: letters, rivets and panel edges catch the light.
export function carMaterial(map, gloss = 0.25, glow = 0, snow = 0.85, bump = null) {
  return new THREE.ShaderMaterial({
    defines: bump ? { USE_BUMP: 1 } : {},
    uniforms: { ...env, ...streetUniforms, uMap: { value: map }, uBump: { value: bump }, uGloss: { value: gloss }, uGlow: { value: glow }, uSnowKeep: { value: snow } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld, vNormal, vColor;
      varying vec2 vUv;
      #if defined(ROAD_CAR) || defined(WINTER_MARKET)
        varying vec3 vLocal;
      #endif
      #ifdef TRIMMED
        varying vec3 vRoad,vCarX,vCarZ;
        attribute vec2 aRoad;
        attribute float aPanel;
      #endif
      void main() {
        #ifdef TRIMMED
          vRoad=vec3(aRoad,aPanel);
          #ifdef USE_INSTANCING
            vCarX=mat3(modelMatrix)*instanceMatrix[0].xyz;
            vCarZ=mat3(modelMatrix)*instanceMatrix[2].xyz;
          #else
            vCarX=modelMatrix[0].xyz;
            vCarZ=modelMatrix[2].xyz;
          #endif
        #endif
        vec3 p = position;
        vNormal = normal;
        #ifdef USE_INSTANCING
          p = (instanceMatrix * vec4(p, 1.0)).xyz;
          vNormal = mat3(instanceMatrix) * normal;
        #endif
        vColor = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #endif
        #if defined(ROAD_CAR) || defined(WINTER_MARKET)
          vLocal=position;
        #endif
        vNormal=mat3(modelMatrix)*vNormal;
        vUv = uv;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uMap;
      uniform float uGloss, uGlow, uSnowKeep;
      #if defined(ROAD_CAR) || defined(WINTER_MARKET)
        varying vec3 vLocal;
      #endif
      #ifdef TRIMMED
        ${trimFragment}
        ${streetFragment}
        ${coatFragment}
      #endif
      varying vec3 vWorld, vNormal, vColor;
      varying vec2 vUv;
      #ifdef USE_BUMP
        uniform sampler2D uBump;
        // The normal map's own axes on this surface, worked out from how position and texture coordinate
        // change across the pixel (so the model needs no tangents). glTF: v runs downwards, hence -y.
        vec3 bumped(vec3 n) {
          vec3 q0 = dFdx(vWorld), q1 = dFdy(vWorld);
          vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
          vec3 q1p = cross(q1, n), q0p = cross(n, q0);
          vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
          float det = max(dot(T, T), dot(B, B));
          float k = det == 0.0 ? 0.0 : inversesqrt(det);
          vec3 m = texture2D(uBump, vUv).xyz * 2.0 - 1.0;
          return normalize(T * (m.x * k) - B * (m.y * k) + n * m.z);
        }
      #endif
      void main() {
        vec3 n = normalize(vNormal);
        #ifdef USE_BUMP
          n = bumped(n);
        #endif
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        #ifdef TRIMMED
          if(vRoad.z>.5){
            gl_FragColor=vec4(applyFog(plateColour(vUv,n),dist),1.);
            return;
          }
        #endif
        vec3 src = texture2D(uMap, vUv).rgb;
        #ifdef TRIMMED
          src=rearQuarter(src,vLocal);
          vec3 albedo = painted(src,vColor,vLocal);
        #elif defined(WINTER_MARKET)
          // Re-use the authored stall, changing only its fabric and stain.
          float awning = smoothstep(1.84,2.03,vLocal.z)*smoothstep(2.12,2.24,vLocal.y)*(1.-smoothstep(3.,3.25,vLocal.y));
          float stripe = smoothstep(.07,.33,src.r-src.g) * awning;
          vec3 cloth = mix(src,vColor*src.r,stripe);
          float timber = smoothstep(.035,.23,src.r-src.b)*(1.-awning);
          vec3 albedo = cloth * mix(vec3(1.),vec3(.67,.58,.54)+.21*vColor,timber);
        #else
          vec3 albedo = src * vColor;
        #endif
        float cover=snowTop(n)*uSnowKeep;
        #ifdef ROAD_CAR
          float keep=vnoise(vLocal.xz*vec2(7.,4.2)+vLocal.y);
          cover*=.33+.67*smoothstep(.15,.61,keep);
          #ifdef TRIMMED
            cover*=mix(.814,.173,vRoad.y);
            // Keep the wiped screen and swept side glazing visible.
            if(vLocal.y>uTrim.z-.062&&vLocal.y<uTrim.z+.394){
              float glazing=smoothstep(.051,.149,src.b-src.r)+1.-smoothstep(.11,.382,dot(src,vec3(.28,.58,.14)));
              cover*=1.-.875*clamp(glazing,0.,1.);
            }
          #endif
        #endif
        albedo = mix(albedo, SNOW * snowNight(vWorld),cover);
        vec3 col = albedo * lambert(n, vWorld) + albedo * vec3(1.0, 0.9, 0.72) * (uGlow * uNight);
        // a touch of paint gloss from the sun (none for trees)
        float spec = pow(max(dot(reflect(-uSunDir, n), toCam / dist), 0.0), 40.0);
        col += uSunCol * spec * uGloss * (1.0 - uNight);
        #ifdef ROAD_CAR
          if(dist<66.){
            #ifdef TRIMMED
              col=finishCar(col,src,vWorld,n,toCam/dist,dist,cover);
            #else
              float red=smoothstep(.06,.32,.67*src.r-max(src.g,src.b))*step(.49,vLocal.y)*step(1.42,vLocal.z);
              col+=vec3(.62,.036,.009)*red*uNight;
            #endif
            col+=albedo*vec3(1.,.63,.37)*displayLight(vWorld,n)*uNight;
          }
          #ifdef TRIMMED
            col=socketLights(col);
          #endif
        #endif
        gl_FragColor = vec4(applyFog(col, dist), 1.0);
      }`,
  });
}

// ---------- landmark models ----------
// By day like any textured model. At night: floodlights wash the building, strongest at its crown (in the
// accent colour at the very top), and some of its windows (the dark openings in its texture) are lit.
// ground, height: where the building stands and how tall it is (m); accent: the colour of the light at the top.
// windows: how brightly lit windows show (0 for buildings whose texture has dark ornament rather than plain openings).
export function landmarkMaterial(map, { ground = 0, height = 100, accent = [1, 0.9, 0.72], top = accent, seed = 0, windows = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...env, uMap: { value: map }, uSpan: { value: new THREE.Vector3(ground, height, seed) }, uAccent: { value: V(...accent) }, uTop: { value: V(...top) }, uWindows: { value: windows } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld, vNormal;
      varying vec2 vUv;
      void main() {
        vNormal = normal;
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uMap;
      uniform vec3 uSpan, uAccent, uTop;
      uniform float uWindows;
      varying vec3 vWorld, vNormal;
      varying vec2 vUv;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        vec3 stone = texture2D(uMap, vUv).rgb;
        float snow = snowOn(n, vWorld, 0.95);
        vec3 albedo = mix(stone, snowColour(vWorld, dist), snow);
        vec3 col = albedo * lambert(n, vWorld);
        float spec = pow(max(dot(reflect(-uSunDir, n), toCam / dist), 0.0), 40.0);
        col += uSunCol * spec * 0.08 * (1.0 - uNight);
        if (uNight > 0.001) {
          float h = clamp((vWorld.y - uSpan.x) / uSpan.y, 0.0, 1.0);
          // floodlights stand on the setbacks and shine up: the shaft is dim, the crown bright
          // (and they light walls, not the snow lying on a roof: a white roof under them burns out)
          float wash = (0.2 + 1.05 * smoothstep(0.42, 0.9, h)) * (1.0 - 0.8 * snow);
          vec3 washCol = mix(vec3(1.0, 0.9, 0.72), uAccent, smoothstep(0.78, 0.9, h));
          washCol = mix(washCol, uTop, smoothstep(0.915, 0.935, h));
          col += albedo * washCol * wash * uNight;
          // windows: one in three or so still lit, floor by floor
          float lum = dot(stone, vec3(0.3, 0.59, 0.11));
          float opening = smoothstep(0.3, 0.17, lum);
          vec3 cell = floor(vec3(vWorld.x / 3.4, vWorld.y / 3.7, vWorld.z / 3.4));
          float lit = step(0.66, hash21(cell.xz * 1.3 + cell.y * 17.7 + uSpan.z));
          vec3 lamp = mix(vec3(1.0, 0.78, 0.46), vec3(0.85, 0.92, 1.0), step(0.75, hash21(cell.xz + cell.y * 3.1 + 5.0)));
          col += lamp * opening * lit * uNight * uWindows * (1.0 - 0.6 * smoothstep(0.8, 0.95, h));
        }
        gl_FragColor = vec4(applyFog(col, dist), 1.0);
      }`,
  });
}

// ---------- stand-in people: a blocky figure whose arms and legs swing in the vertex shader ----------
export function figureMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...env },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec3 aPart; // x: 0 body, 1 left leg, 2 right leg, 3 left arm, 4 right arm; y: height of the joint it swings from; z: 1 if the clothing tint applies
      attribute vec3 aAnim; // per person: walk phase (radians), swing amount 0..1, unused
      varying vec3 vWorld, vNormal, vColor;
      void main() {
        float swing = sin(aAnim.x) * aAnim.y * 0.62;
        float id = aPart.x;
        // left leg and right arm go forward together, and the other pair opposite
        float ang = (id > 0.5 && id < 1.5) || id > 3.5 ? swing : (id > 1.5 && id < 3.5 ? -swing : 0.0);
        float c = cos(ang), s = sin(ang);
        vec3 p = position, n = normal;
        p.y -= aPart.y;
        p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z);
        n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z);
        p.y += aPart.y + abs(sin(aAnim.x)) * 0.03 * aAnim.y;
        vec3 tint = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          tint = instanceColor;
        #endif
        vColor = aColor * mix(vec3(1.0), tint, aPart.z);
        vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWorld = wp.xyz;
        vNormal = mat3(instanceMatrix) * n;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vWorld, vNormal, vColor;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 col = vColor * lambert(n, vWorld);
        gl_FragColor = vec4(applyFog(col, length(cameraPosition - vWorld)), 1.0);
      }`,
  });
}

// ---------- real character models: animation read from a texture (one texel per vertex per frame) ----------
// See people.js for how the textures are baked. Instanced, so a whole crowd is one draw call per character.
export function vatMaterial(map, posTex, norTex, verts, width) {
  return new THREE.ShaderMaterial({
    uniforms: { ...env, uMap: { value: map }, uPosTex: { value: posTex }, uNorTex: { value: norTex }, uVerts: { value: verts }, uWidth: { value: width } },
    vertexShader: /* glsl */ `
      uniform highp sampler2D uPosTex;
      uniform highp sampler2D uNorTex;
      uniform int uVerts, uWidth;
      attribute vec3 aAnim; // first frame of the clip, number of frames in it, position within it 0..1
      varying vec3 vWorld, vNormal, vColor;
      varying vec2 vUv;
      #ifdef CROWD_NEAR
        attribute vec3 aGlance; // head turn, nod, wardrobe enabled
        attribute vec3 aSeam;
        varying vec3 vJacket;
        varying float vProximity;
      #endif
      #ifdef RUNNER_LAYER
        varying vec3 vRest;
      #endif
      ivec2 cell(int frame) {
        int i = frame * uVerts + gl_VertexID;
        return ivec2(i % uWidth, i / uWidth);
      }
      void main() {
        int count = max(int(aAnim.y), 1), first = int(aAnim.x);
        float f = fract(aAnim.z) * float(count);
        int f0 = min(int(f), count - 1), f1 = (f0 + 1) % count;
        float k = fract(f);
        vec3 p = mix(texelFetch(uPosTex, cell(first + f0), 0).xyz, texelFetch(uPosTex, cell(first + f1), 0).xyz, k);
        vec3 n = mix(texelFetch(uNorTex, cell(first + f0), 0).xyz, texelFetch(uNorTex, cell(first + f1), 0).xyz, k) * 2.0 - 1.0;
        vColor = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          float coat = smoothstep(.52,.76,position.y)*(1.-smoothstep(1.36,1.49,position.y));
          vColor = mix(vec3(1.),instanceColor,coat);
        #endif
        #ifdef RUNNER_LAYER
          // Bind tailoring to the body in its rest pose. The cuffs stay on
          // the wrists during a whole stride, including the arm backswing.
          vRest=position;
        #endif
        #ifdef CROWD_NEAR
          // A negative ordinate keeps staff and other scripted colours.
          vJacket=aGlance.z>0.?aSeam:vec3(-1.);
          #ifdef USE_INSTANCING_COLOR
            if(aGlance.z>0.)vColor=instanceColor;
          #endif
          // Keep the soles and arms on the baked walk during head turns.
          if(position.y>1.025 && dot(aGlance.xy,aGlance.xy)>.00001){
            float neck=smoothstep(1.381,1.566,position.y);
            float yaw=aGlance.x*(.225*smoothstep(1.025,1.409,position.y)+.775*neck);
            float nod=-aGlance.y*neck;
            mat2 Y=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
            mat2 X=mat2(cos(nod),sin(nod),-sin(nod),cos(nod));
            vec2 pivot=vec2(1.441,-.043);
            p.yz=X*(p.yz-pivot)+pivot;
            p.xz=Y*p.xz;
            n.yz=X*n.yz;n.xz=Y*n.xz;
          }
          // Fade the entire passer-by as they cross the near plane. Do
          // not clip an eye-shaped hole through the person's head.
          vec3 foot=(modelMatrix*instanceMatrix)[3].xyz;
          foot.y=clamp(cameraPosition.y,foot.y,foot.y+1.8);
          vProximity=smoothstep(.52,.91,distance(foot,cameraPosition));
        #endif
        vUv = uv;
        vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWorld = wp.xyz;
        vNormal = mat3(instanceMatrix) * n;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D uMap;
      varying vec3 vWorld, vNormal, vColor;
      varying vec2 vUv;
      #ifdef CROWD_NEAR
        varying float vProximity;
        varying vec3 vJacket;
        uniform float uCloth;
        ${tailoring}
      #endif
      #ifdef RUNNER_LAYER
        varying vec3 vRest;
      #endif
      void main() {
        #ifdef CROWD_NEAR
          if(vProximity<1. && vProximity<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
        #endif
        vec3 n = normalize(vNormal);
        vec3 cloth=texture2D(uMap,vUv).rgb;
        float skin=smoothstep(.031,.11,cloth.r-cloth.b)*smoothstep(.16,.38,cloth.g)
          *(1.-smoothstep(.28,.53,cloth.r-cloth.g));
        vec3 dye=cloth*mix(vColor,vec3(1.),skin);
        #ifdef CROWD_NEAR
          if(vJacket.y>=0.)dye=dyedJacket(cloth,vColor,uCloth,vJacket);
        #endif
        #ifdef RUNNER_LAYER
          // Retain the original rig, shoes and face of the Tripo runner.
          // In winter, add a close-fitting base layer, sleeve bands and gloves.
          float h=vRest.y;
          float arm=smoothstep(.116,.189,abs(vRest.x));
          float fabric=smoothstep(.09,.165,h)*(1.-smoothstep(1.414+arm*.03,1.461+arm*.03,h));
          float armBand=1.-smoothstep(.008,.016,abs(h-1.17));
          float wrist=1.-smoothstep(.817,.848,h);
          float contrast=smoothstep(.35,1.,vColor.r-vColor.g+.42);
          float weave=dot(cloth,vec3(.31,.44,.25));
          vec3 layer=mix(vec3(.076,.285,.32),vec3(.585,.132,.118),contrast);
          layer=mix(vec3(.096,.112,.164),layer,smoothstep(.927,.962,h));
          layer=mix(layer,vec3(.68,.705,.644),arm*armBand);
          layer=mix(layer,vec3(.068,.082,.101),wrist*arm*step(.63,h));
          dye=mix(dye,layer*(.70+.67*weave),fabric*smoothstep(.02,.30,uSnow));
        #endif
        float shop=displayLight(vWorld,n);
        vec3 col=dye*(lambert(n,vWorld)+shop*vec3(1.,.556,.26)*(.45+uNight));
        float rim=pow(1.-clamp(dot(normalize(cameraPosition-vWorld),n),.0,1.),4.);
        col+=vec3(.371,.492,.764)*rim*uNight*(.076+.13*shop);
        // Snow and bright paving return soft light to faces in building shade.
        col+=dye*(.052+.102*skin)*vec3(.93,.969,1.)*uSnow*(1.-.77*uNight);
        gl_FragColor = vec4(applyFog(col, length(cameraPosition - vWorld)), 1.0);
      }`,
  });
}

// ---------- car head- and tail-lights (night only, unlit) ----------
export function glowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...env },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSurfaceLamp;
      varying vec3 vColor, vLens;
      varying float vDist;
      void main() {
        // A detailed model carries its own lenses. Keep the road fan, and
        // collapse only its four distant proxy rectangles outside the view.
        if(aSurfaceLamp>.5&&position.y>.1){gl_Position=vec4(2.,2.,2.,1.);return;}
        mat4 model=modelViewMatrix*instanceMatrix;
        vec4 mv = model * vec4(position, 1.0);
        vColor = aColor;
        vDist = -mv.z;
        vLens=vec3(.0);
        gl_Position = projectionMatrix * mv;
        // For an airborne eye these lenses shrink below one pixel.
        // Interpolate toward a small camera-facing point spread centred
        // on each actual light. Never move the road fan or light parked cars.
        float flight=smoothstep(45.,115.,cameraPosition.y);
        if(flight>0.&&position.y>.1){
          bool tail=position.z>.0;
          vec3 center=vec3(sign(position.x)*(tail?.36:.33),tail?.68:.60,position.z);
          vec2 corner=sign(position.xy-center.xy);
          vec4 aim=model*vec4(center,1.);
          float facing=-sign(position.z)*dot(normalize(aim.xyz),normalize(model[2].xyz));
          float gain=mix(.14,1.,smoothstep(-.52,.54,facing));
          vLens=vec3(corner,flight);
          aim.xy+=corner*clamp(.0077*(-aim.z),1.18,7.);
          gl_Position=mix(gl_Position,projectionMatrix*aim,flight);
          float spread=clamp(162./max(1.,-mv.z),.098,.55);
          vColor*=mix(1.,gain*spread,flight);
        }
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vColor, vLens;
      varying float vDist;
      void main() {
        float f = vDist * uFogDensity;
        float r2=dot(vLens.xy,vLens.xy);
        float halo=mix(1.,exp(-5.4*r2)*(1.-smoothstep(.51,1.,r2)),vLens.z);
        gl_FragColor = vec4(vColor * (exp(-f * f) * uNight * halo), 1.0);
      }`,
  });
}

// ---------- sky dome ----------
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...env },
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${SKY}
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 col = skyAt(d);
        float sd = max(dot(d, uSunDir), 0.0);
        col += mix(vec3(1.0, 0.93, 0.78) * pow(sd, 900.0) * 3.0, vec3(0.9, 0.93, 1.0) * (smoothstep(0.99982, 0.9999, sd) * (0.95 + 0.5 * vnoise(d.xz * 70.0 + d.y * 31.0)) + pow(sd, 700.0) * 0.1), uNight);
        vec3 g = floor(d * 420.0);
        float s = fract(sin(dot(g, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        col += vec3(0.9, 0.95, 1.0) * step(0.9985, s) * smoothstep(0.06, 0.35, d.y) * uNight * (0.4 + 0.6 * fract(s * 91.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

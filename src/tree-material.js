import * as THREE from 'three';
import { sprayGrowth } from './tree-season.js';
import { carMaterial } from './shaders.js';
import {
  TREE_SPECIES, AZIMUTHS, ELEVATIONS, TILE, SPRAY_COLUMNS, IMPOSTOR_HEIGHT, IMPOSTOR_RADIUS,
} from './tree-geometry.js';

export const CORE_RANGE = [42, 69];
export const DETAIL_RANGE = [15, 29];
export const FAR_RANGE = [3150, 3550];
export const lodScale = (height) => Math.max(0.65, Math.sqrt(height / 11));
const f = (v) => Number.isInteger(v) ? v + '.0' : String(v);

const instances = /* glsl */ `
  attribute vec4 aPlace; // x, z, size, yaw (radians)
  attribute vec4 aTone; // brightness, yellow, seed, species
  uniform float uAutumn;
  uniform highp sampler2DShadow uLeafMap;
  uniform vec2 uLeafSlope;
  uniform vec4 uLeafInfo;
  uniform vec3 uPalette[${TREE_SPECIES.length}];
  uniform float uHeight[${TREE_SPECIES.length}];
  vec3 rotateY(vec3 p, vec2 turn) {
    return vec3(turn.x * p.x + turn.y * p.z, p.y, turn.x * p.z - turn.y * p.x);
  }
  vec3 treeTint(int kind) {
    vec3 ink=uPalette[kind] * vec3(.92,.91,1.);
    if(uAutumn>.01){
      // Ginkgos turn yellow, oaks copper and the last planes keep a
      // few green crowns. Both LODs use exactly the same keyed hue.
      float t=aTone.z;
      vec3 gold=vec3(.733,.559,.273),lemon=vec3(.721,.65,.319);
      vec3 rust=vec3(.566,.308,.194),ochre=vec3(.638,.474,.232);
      vec3 olive=vec3(.437,.464,.25),copper=mix(ochre,rust,t);
      vec3 plane=mix(mix(olive,gold,smoothstep(.16,.57,t)),copper,smoothstep(.57,.97,t));
      vec3 late=kind==3?mix(gold,lemon,t):kind==2?copper:
        kind==4?mix(ochre,gold,t):kind==1?mix(olive,lemon,t):plane;
      ink=mix(ink,late,uAutumn*(kind==3?1.:smoothstep(.06,.32,t+.05*aTone.y)));
    }
    return ink * aTone.x * vec3(1.0 + aTone.y * 0.20, 1.0 + aTone.y * 0.05, 1.0 - aTone.y * 0.32);
  }
  float lod(float d, float h, vec2 range) {
    return smoothstep(range.x, range.y, d / max(0.65, sqrt(h / 11.0)));
  }
`;

const lighting = /* glsl */ `
  vec3 foliage(vec3 base, vec3 n, float shadow, vec3 wp) {
    // snow lodges on the upper side of the crown, in clumps; what shows of the leaves is winter-dull
    // (after a heavy fall the whole crown is white, with the dark of the twigs showing from below)
    float lodged = uSnow * mix(0.5, 1.0, smoothstep(-0.35, 0.55, n.y)) * (0.72 + 0.28 * vnoise(wp.xz * 0.9 + wp.y * 0.7));
    vec3 twigs = mix(base, vec3(0.2, 0.17, 0.15), 0.75 * uSnow);
    base = mix(twigs, SNOW * snowNight(wp), lodged * 0.94);
    float incidence = dot(n, uSunDir);
    vec3 ambient = mix(uGndCol, uSkyCol, 0.5 + 0.5 * n.y);
    // Thin leaves transmit some sunlight at grazing and back-facing angles.
    vec3 transmission = uSunCol * vec3(0.64, 0.77, 0.36) * (0.105 + 0.30 * max(0.0, -incidence));
    // Ray through a broad leaf. Warm, translucent tips grow much
    // brighter when looking toward the sun. Shade from a building
    // suppresses the lobe, even if the spray faces away from the rider.
    float cone = max(0., dot(normalize(wp-cameraPosition), uSunDir));
    float glint = cone * cone;
    glint *= glint;
    float inner = .117 + .205 * abs(incidence);
    float scatter = (inner + (.76*glint + .71*glint*glint) * (.65+.35*abs(incidence))) * (.08 + .92*shadow);
    transmission += uSunCol * vec3(1.02,.902,.63) * (uStreetAir * scatter);
    // (street lamps at night reach the leaves from below and beside, whichever way they face)
    return base * (ambient + uSunCol * max(0.0, incidence) * shadow + transmission * (0.57 + 0.43 * shadow) + streetLight(wp, vec3(0.0, 0.3, 0.0)));
  }
  float coverage(float a) {
    return clamp((a - 0.38) / max(fwidth(a), 0.06) + 0.5, 0.0, 1.0);
  }
  vec3 bark(float shade) { return vec3(0.35, 0.305, 0.241) * shade; }

`;

const leafShadow = /* glsl */ `
  // The shared map already does a bilinear depth comparison in hardware. One tap is enough
  // at leaf scale; the full shared PCF remains on the larger bark surfaces.
  float leafShadow(vec3 world, vec3 n) {
    if (uShadowInfo.w <= 0.0) return 1.0;
    float radius = uShadowInfo.z;
    vec3 sc = (uShadowMatrix * vec4(world + n * (0.6 * radius / 700.0), 1.0)).xyz;
    if (any(lessThan(sc, vec3(0.0))) || any(greaterThan(sc, vec3(1.0)))) return 1.0;
    float lit = texture(uShadowMap, vec3(sc.xy, sc.z - 0.7 / (2.0 * radius + 450.0)));
    float edge = smoothstep(0.8, 1.0, distance(world.xz, uShadowInfo.xy) / radius);
    // Keep the real branch occlusion near the camera. Use the anchor
    // height, not the tip of each leaf, so swaying leaves do not shimmer.
    if (uLeafInfo.w > .0) {
      vec2 q=world.xz-cameraPosition.xz;
      float weight=1.-smoothstep(900.,2400.,dot(q,q));
      if(weight>.0) {
        vec2 st=(world.xz-uLeafInfo.xy-world.y*uLeafSlope)*uLeafInfo.z+.5;
        vec2 border=abs(st-.5);
        weight*=1.-smoothstep(.46,.5,max(border.x,border.y));
        float sun=texture(uLeafMap,vec3(st,1.-(world.y+.62)/64.));
        lit*=1.-.83*weight*(1.-sun);
      }
    }
    return 1.0 - (1.0 - lit) * uShadowInfo.w * (1.0 - edge);
  }
`;

export function treeMaterial(tier, map) {
  // carMaterial already carries the scene's shared GLSL and live uniform references.
  const material = carMaterial(map, 0);
  const shared = material.fragmentShader.split('uniform sampler2D uMap;')[0];
  material.uniforms.uPalette = { value: TREE_SPECIES.map((s) => new THREE.Vector3(...s.colour)) };
  material.uniforms.uHeight = { value: TREE_SPECIES.map((s) => s.height) };
  material.side = THREE.DoubleSide;
  material.alphaToCoverage = true;
  material.name = 'Trees ' + tier;
  if (tier === 'impostor' || tier === 'bank') {
    material.side = THREE.FrontSide;
    material.vertexShader = /* glsl */ `
      ${instances}
      uniform highp sampler2DShadow uShadowMap;
      uniform mat4 uShadowMatrix;
      uniform vec4 uShadowInfo;
      ${leafShadow}
      varying vec3 vPlane;
      varying vec2 vUv, vTopUv;
      flat varying vec3 vTint;
      flat varying float vTopShadow;
      flat varying vec2 vTurn, vBlend;
      flat varying vec4 vCells;
      flat varying float vFade, vFar, vTop, vTopRow, vDistance;
      void main() {
        int kind = int(aTone.w);
        float h = uHeight[kind] * aPlace.z;
        vec3 origin = (modelMatrix * vec4(aPlace.x, h * ${f(IMPOSTOR_HEIGHT)}, aPlace.y, 1.0)).xyz;
        vec3 eye = cameraPosition - origin;
        float d = length(eye);
        vFade = ${tier === 'bank' ? '1.0' : `lod(d, h, vec2(${CORE_RANGE.map(f)}))`};
        float horizon = mix(.32,1.,clamp((cameraPosition.y-20.)/180.,0.,1.));
        vFar = smoothstep(${FAR_RANGE.map(f).join(' * horizon,')} * horizon, d);
        if (vFade <= 0.0 || vFar >= 1.0) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vec3 view = eye / d;
        float horizontal = length(view.xz);
        vec3 right = horizontal > 0.00002 ? vec3(view.z, 0.0, -view.x) / horizontal : vec3(1.0, 0.0, 0.0);
        float angle = (horizontal > 0.00002 ? atan(view.x, view.z + 0.000001) : 0.0) - aPlace.w;
        vec2 viewIndex = vec2(mod(angle * ${f(AZIMUTHS / (2 * Math.PI))}, ${f(AZIMUTHS)}),
          clamp(asin(view.y) * ${f((ELEVATIONS - 1) * 2 / Math.PI)}, 0.0, ${f(ELEVATIONS - 1)}));
        vec2 cell = floor(viewIndex);
        float row = aTone.w * ${f(ELEVATIONS)};
        vCells = vec4(cell.x, mod(cell.x + 1.0, ${f(AZIMUTHS)}),
          row + cell.y, row + min(cell.y + 1.0, ${f(ELEVATIONS - 1)}));
        vBlend = fract(viewIndex);
        vTurn = vec2(cos(aPlace.w), sin(aPlace.w));
        vTint = treeTint(kind);
        // A crown only a few pixels wide can use the tilted overhead projection from lower
        // angles. The richer side projections stay in the low flyover range.
        float small = smoothstep(165.0, 465.0, d);
        vTop = smoothstep(mix(0.80, 0.57, small), mix(0.91, 0.72, small), view.y);
        vTopRow = row + ${f(ELEVATIONS - 1)};
        vDistance = d;
        vTopShadow = vTop > 0.0
          ? leafShadow(origin + vec3(0.0, h * 0.31, 0.0), vec3(0.0, 1.0, 0.0)) : 1.0;
        // The vertical view needs only the crown footprint. The silhouette near the horizon
        // includes the trunk and needs the whole tile.
        vec2 p = position.xy * mix(1.0, 0.86, vTop);
        if (kind == 3) p *= mix(1.0, 0.79, vTop);
        float c = cos(angle), s = sin(angle);
        vTopUv = mat2(c, s, -s, c) * p;
        p.y *= mix(1.0, view.y, vTop);
        vUv = p;
        vPlane = origin + (right * p.x + cross(view, right) * p.y) * (h * ${f(IMPOSTOR_RADIUS)});
        gl_Position = projectionMatrix * viewMatrix * vec4(vPlane, 1.0);
      }`;
    material.fragmentShader = shared + lighting + leafShadow + /* glsl */ `
      uniform sampler2D uMap;
      varying vec3 vPlane;
      varying vec2 vUv, vTopUv;
      flat varying vec3 vTint;
      flat varying float vTopShadow;
      flat varying vec2 vTurn, vBlend;
      flat varying vec4 vCells;
      flat varying float vFade, vFar, vTop, vTopRow, vDistance;
      const vec2 atlasSize = vec2(${f(AZIMUTHS)}, ${f(ELEVATIONS * TREE_SPECIES.length)});
      vec4 viewAt(vec2 cell, vec2 uv, vec2 dx, vec2 dy) {
        vec2 p = clamp(uv, vec2(${f(0.5 / TILE)}), vec2(${f(1 - 0.5 / TILE)}));
        return textureGrad(uMap, (cell + p) / atlasSize, dx, dy);
      }
      vec3 unpack(vec2 oct) {
        oct = oct * 2.0 - 1.0;
        vec3 n = vec3(oct, 1.0 - abs(oct.x) - abs(oct.y));
        n.xy += mix(vec2(clamp(-n.z, 0.0, 1.0)), -vec2(clamp(-n.z, 0.0, 1.0)), step(0.0, n.xy));
        return n;
      }
      // Weight by coverage when blending so a transparent neighbouring view contributes no colour.
      vec4 combine(vec4 a, vec4 b, float t) {
        float alpha = mix(a.a, b.a, t);
        return vec4(mix(a.rgb * a.a, b.rgb * b.a, t) / max(alpha, 0.001), alpha);
      }
      void main() {
        vec2 uv = vUv * vec2(0.5, -0.5) + 0.5;
        vec2 topUv = vTopUv * vec2(0.5, -0.5) + 0.5;
        // Mip selection follows the projection rather than the locations of tiles in the atlas.
        vec2 dx = dFdx(uv) / atlasSize, dy = dFdy(uv) / atlasSize;
        vec2 topDx = dFdx(topUv) / atlasSize, topDy = dFdy(topUv) / atlasSize;
        vec4 sampleView;
        if (vTop >= 1.0) {
          // One vertical projection, rotated with the tree. No azimuth switches near the zenith.
          sampleView = viewAt(vec2(0.0, vTopRow), topUv, topDx, topDy);
        } else {
          vec4 a = viewAt(vCells.xz, uv, dx, dy), b = viewAt(vCells.yz, uv, dx, dy);
          sampleView = combine(a, b, vBlend.x);
          if (vBlend.y > 0.0001) {
            vec4 c = viewAt(vCells.xw, uv, dx, dy), d = viewAt(vCells.yw, uv, dx, dy);
            sampleView = combine(sampleView, combine(c, d, vBlend.x), vBlend.y);
          }
          if (vTop > 0.0)
            sampleView = combine(sampleView, viewAt(vec2(0.0, vTopRow), topUv, topDx, topDy), vTop);
        }
        // Overlap the coverage ramps so the silhouette stays filled through the handoff.
        float alpha = coverage(sampleView.a) * min(1.0, 1.75 * vFade) * (1.0 - vFar);
        if (alpha < 0.025) discard;
        vec3 n = normalize(unpack(sampleView.gb));
        n.xz = vec2(vTurn.x * n.x + vTurn.y * n.z, vTurn.x * n.z - vTurn.y * n.x);
        float shadow = vTopShadow;
        if (vTop < 1.0) shadow = mix(leafShadow(vPlane + n * 1.5, n), shadow, vTop);
        float tone = sampleView.r;
        vec3 lit = tone < 0.275 ? bark(tone * 255.0 / 43.0) * lambert(n, vPlane) :
          foliage(vTint * max(.38,(tone * 255.0 - 48.) / 95.), n, shadow, vPlane);
        float aerial=aloft()*(1.-uSnow)*(1.-uNight);
        lit=mix(lit,mix(lit,vec3(dot(lit,vec3(.29,.59,.12))),.22)*vec3(.59,.605,.57),aerial);
        gl_FragColor = vec4(applyFog(lit, vDistance), alpha);
      }`;
    return material;
  }

  const range = tier === 'core' ? CORE_RANGE : DETAIL_RANGE;
  material.vertexShader = /* glsl */ `
    ${instances}
    ${sprayGrowth}
    uniform float uTime, uSnow;
    uniform highp sampler2DShadow uShadowMap;
    uniform mat4 uShadowMatrix;
    uniform vec4 uShadowInfo;
    ${leafShadow}
    attribute vec3 aSurface, aAnchor;
    uniform vec4 uTreeTarget;
    varying vec3 vWorld, vNormal, vSurface;
    varying float vLeafShadow;
    varying vec2 vUv;
    flat varying vec3 vTint;
    flat varying float vLod, vKind, vChase;
    flat varying vec2 vFlitch;
    void main() {
      int kind = int(aTone.w);
      float h = uHeight[kind] * aPlace.z;
      vec3 origin = (modelMatrix * vec4(aPlace.x, 0.0, aPlace.y, 1.0)).xyz;
      float d = distance(cameraPosition, origin + vec3(0.0, h * ${f(IMPOSTOR_HEIGHT)}, 0.0));
      vLod = lod(d, h, vec2(${range.map(f)}));
      // Trees close to the chase camera recede as a whole. Keep their
      // contacts and shadows, without a cut across the trunk or leaves.
      vChase=1.;
      if(uTreeTarget.w>0.&&d<19.){
        vec2 ray=uTreeTarget.xz-cameraPosition.xz;
        float t=clamp(dot(origin.xz-cameraPosition.xz,ray)/max(.01,dot(ray,ray)),0.,1.);
        float gap=length(cameraPosition.xz+ray*t-origin.xz);
        float corridor=mix(1.27,uTreeTarget.w,t);
        vChase=smoothstep(corridor-.06,corridor+.84,gap);
      }
      if (vLod >= 1.0) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      vec2 turn = vec2(cos(aPlace.w), sin(aPlace.w));
      vec3 p = rotateY(position, turn) * aPlace.z;
      vec3 root = rotateY(aAnchor, turn) * aPlace.z;
      vNormal = rotateY(normal, turn);
      vTint = treeTint(kind);
      if (aSurface.x >= 0.) {
        // Each spray retains a different fraction of its leaves. Expansion
        // towards the unmodified atlas only starts beyond the shadow patch.
        float age = sprayWeight(aAnchor, aTone.z);
        float scale = mix(.91 - .23 * uSnow, autumnScale(age, aTone), uAutumn);
        float handoff = lod(d, h, vec2(35., 66.));
        p = mix(root, p, mix(scale, 1., handoff));
        float top = smoothstep(.29, .92, aAnchor.y / uHeight[kind]);
        vec3 variation = mix(vec3(.79, .67, .67),vec3(1.06, 1.13, 1.04),age);
        // The outer, bright tips turn before the shaded interior. Use
        // the fixed bud centre, not world position after wind displacement.
        float edge = smoothstep(.6,3.1,length(aAnchor.xz));
        float change = dot(aAnchor.xz,vec2(.73,-.57)) + top*1.63;
        float shade = 1. - smoothstep(.07,1.93,change + age - .60*edge);
        float gold = smoothstep(.25,.89,aTone.z) + (kind==3?.83:0.);
        float olive = uAutumn * (1.-handoff) * shade * (1.-.87*min(gold,1.));
        vTint = mix(vTint,vec3(.319,.369,.19)*aTone.x,olive*.71);
        variation *= .82 + .19 * top;
        variation *= mix(vec3(1.),mix(vec3(.89,.97,.99),vec3(1.05,1.01,.9),edge),uAutumn);
        vTint *= mix(vec3(1.), variation, (1.-handoff)*(.53+.47*uAutumn));
      } else if (aSurface.x < -1.5) {
        vec3 eye = cameraPosition - origin - root;
        vec3 right = cross(eye, vNormal);
        p += right * inversesqrt(max(dot(right,right),.00001)) * (uv.y * aPlace.z);
      }
      // Transition back to the distant, precomputed profiles in the
      // same band used by the crown impostors.
      float atlas = lod(d,h,vec2(${CORE_RANGE.map(f)}));
      p = mix(prune(p), p, atlas);
      root = mix(prune(root), root, atlas);
      float gust = sin(uTime * 1.6 + dot(origin.xz + root.xz, vec2(0.125, 0.084)));
      float flutter = sin(uTime * 3.2 + aTone.z * 8.0 + dot(aAnchor, vec3(1.7, 0.8, -2.2)));
      p.xz += vec2(gust * 0.25 + flutter * 0.07, gust * 0.14 + flutter * 0.047) * aSurface.z * aPlace.z;
      vWorld = origin + p;
      vLeafShadow = aSurface.x >= 0.0 ? leafShadow(origin + root, vNormal) : 1.0;
      vSurface = aSurface;
      vKind = aTone.w;
      vFlitch = fract(aPlace.xy*vec2(.4351,.6883));
      vUv = uv;
      gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
    }`;
  material.fragmentShader = shared + lighting + /* glsl */ `
    uniform sampler2D uMap;
    varying vec3 vWorld, vNormal, vSurface;
    varying float vLeafShadow;
    varying vec2 vUv;
    flat varying vec3 vTint;
    flat varying float vLod, vKind, vChase;
    flat varying vec2 vFlitch;

    uniform sampler2D uPlane;
    uniform float uPlaneOn;

    // Long, interrupted ribs and the shorter flakes which break away
    // from them. The grain is continuous through the angular texture seam.
    vec3 stemColour(vec3 wood, vec3 point, vec3 normal, float distanceToEye) {
      if (distanceToEye > 31.) return wood;
      vec2 p = vec2(point.x + point.z * .44, point.y);
      vec2 q = vec2(point.z - point.x * .44, point.y);
      float blend = smoothstep(.25,.77,abs(dot(normal.xz,vec2(.915,.402))));
      // Coarse scaly patches wrap the bole. Turn the fine ridges with the
      // cylinder, so the projection does not smear near either silhouette.
      float h = point.y;
      float phase = vUv.x * 6.2831853;
      vec2 ring = vec2(cos(phase),sin(phase));
      vec2 coarse = ring * 3.46 + point.y * vec2(1.62,2.04);
      float knot = vnoise(coarse);
      float split = vnoise(vec2(ring.x*19.+h*3.5,ring.y*19.-h*4.));
      float groove = vUv.x*35. + knot*1.73 + .69*split;
      float breaks = vnoise(vec2(mod(floor(groove),35.),h*4.51));
      float blur = smoothstep(.08,.58,fwidth(groove));
      float lip = abs(fract(groove)-.5);
      float valley = 1.-smoothstep(.018,.114,lip);
      float high = smoothstep(.041,.11,lip)*(1.-smoothstep(.11,.19,lip));
      float ridges = (.24*high-.47*valley)*smoothstep(.29,.64,breaks)*(1.-blur);
      float chip = mix(vnoise(p*vec2(13.,17.)),vnoise(q*vec2(13.,17.)),blend);
      float fleck = mix(vnoise(p*vec2(61.,73.)),vnoise(q*vec2(61.,73.)),blend);
      float plate = mix(vnoise(p*vec2(4.8,3.2)+chip*.96),vnoise(q*vec2(4.8,3.2)+chip*.96),blend);
      float mineral = plate + (fleck-.5)*.24 + (split-.5)*.22;
      float peel = smoothstep(.529,.572,mineral);
      float lichen = 1.-smoothstep(.34,.412,mineral);
      float rough = .66 + .23 * chip + .47 * fleck;
      vec3 barkLayer = mix(wood,vec3(.525,.528,.426),.1+.16*knot);
      vec3 old = vKind < .5 ? vec3(.718,.708,.612) : vec3(.553,.508,.425);
      barkLayer = mix(barkLayer, old, peel * (vKind < .5 ? .92 : .36));
      barkLayer = mix(barkLayer,vec3(.249,.268,.206),lichen*.88);
      float fissure = vKind < .5 ? .18 : .74;
      float light = .73 + .34*knot + .2*split;
      vec3 detailed = barkLayer * (light + fissure*ridges) * rough;
      // Use the branches' longitudinal coordinates so a sheet of bark
      // wraps without a polar seam. Branch u=0 and u=1 meet, even when
      // the repeat origin changes from tree to tree. Separate broad
      // flaking from the actual bark scan's tightly packed grain.
      if(uPlaneOn>.001){
        vec2 barkUv=vec2(vUv.x*2.,vUv.y*.86)+vFlitch;
        vec3 raw=texture2D(uPlane,barkUv).rgb;
        float lum=dot(raw,vec3(.281,.599,.12));
        float chipTone=clamp((lum-.29)*3.1,-.56,.57);
        float knotTone=texture2D(uPlane,vec2(vUv.x,vUv.y*.37)+vFlitch.yx).g;
        float scale=chipTone*.49+.94*(knotTone-.294);
        // Below the fork some of last year's bark is still attached.
        float collar=1.-smoothstep(.12,2.9+vFlitch.x*.81,h);
        float rind=plate*.83+.118+scale*.44-.156*collar;
        float soft=.027+.47*min(.17,fwidth(rind));
        vec3 outer=mix(vec3(.31,.303,.219),vec3(.532,.508,.374),smoothstep(.218,.396,rind));
        vec3 revealed=mix(vec3(.659,.635,.483),vec3(.904,.888,.79),smoothstep(.511,.75,rind));
        vec3 flaked=mix(outer,revealed,smoothstep(.49-soft,.49+soft,rind));
        flaked*=.99+.63*chipTone+.25*(knot-.5);
        float plane=1.-step(.5,vKind);
        vec3 barkScan=mix(detailed*(1.+.73*chipTone),flaked,plane);
        detailed=mix(detailed,barkScan,uPlaneOn*mix(.7,.875,plane));
      }
      return mix(detailed,wood,smoothstep(14.,31.,distanceToEye));
    }
    void main() {
      vec3 n = normalize(vNormal);
      float dist = distance(vWorld, cameraPosition);
      float alpha = 1.0;
      if(vChase<.06)discard;
      vec3 lit;
      if (vSurface.x >= 0.0) {
        vec2 uv = (vec2(vSurface.x, vKind) + vec2(vUv.x, 1.0 - vUv.y)) / vec2(${f(SPRAY_COLUMNS)}, ${f(TREE_SPECIES.length)});
        vec4 leaf = texture2D(uMap, uv);
        alpha = coverage(leaf.a);
        if (alpha < 0.025) discard;
        float veins = max(.53,.12 + 1.16 * leaf.r);
        float cool = smoothstep(.54,.81,leaf.r);
        vec3 hue = mix(vec3(1.,.881,.904),vec3(.97,1.03,1.03),cool);
        lit = foliage(vTint * hue * vSurface.y * veins, n, vLeafShadow, vWorld);
      } else if (vSurface.x < -1.5) {
        // Subpixel twig silhouettes. No per-fragment PCF on a twig.
        lit = vec3(.212,.178,.135) * (uSkyCol + .166 * uSunCol + streetLight(vWorld, vec3(0.)));
      } else {
        vec3 timber = stemColour(bark(1.),vWorld,n,dist) * vSurface.y;
        lit = timber * lambert(n, vWorld) * mix(.57,1.,smoothstep(.01,.52,vWorld.y));
      }
      alpha *= vChase * min(1.0, 1.75 * (1.0 - vLod));
      gl_FragColor = vec4(applyFog(lit, dist), alpha);
    }`;
  return material;
}

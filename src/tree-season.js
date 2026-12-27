// The leaf map is snapped to the street grid. Keep the autumn silhouette
// deterministic and identical between colour and depth, even as we ride.
export const sprayGrowth = /* glsl */ `
  attribute vec4 aWall;
  vec3 prune(vec3 p) {
    if (aWall.z > 0.) {
      // A continuous outward taper keeps the tips separate. A straight
      // clip would leave a flat, disconnected edge against the windows.
      float side = dot(aWall.xy, p.xz);
      float t = max(0., side - aWall.z * .42);
      float turn = t * t / (t + aWall.z * .58);
      // Shape the high branches without moving the trunk, street signs
      // or the foliage below a truck's roof. The colour and shadow draws
      // both use this local deformation, independent of camera position.
      // Follow the sun into the open lane. Flatten the reach at its
      // outer limit so forks do not stretch beyond the measured gap.
      float reach = smoothstep(4.08, 7.42, p.y) * smoothstep(.08, 2.74, -side);
      p.xz -= aWall.xy * (turn + aWall.w * reach);
      p.y += .16 * turn - .106 * reach * aWall.w;
    }
    return p;
  }
  float sprayWeight(vec3 bud, float seed) {
    return fract(dot(bud, vec3(1.742, 2.254, -.881)) + seed * .814);
  }
  float autumnScale(float weight, vec4 tone) {
    float vigor = fract(tone.x * 3.59 + tone.y * .78);
    // A tree sheds its lightest sprays first. Pick branches in model
    // space so the remaining gaps never switch sides as a rider passes.
    float late = smoothstep(.38, .86, tone.z + .18 * tone.y);
    float sheltered = smoothstep(.09, .28, vigor);
    float loss = late * (.31 - .17 * sheltered) + .074;
    float bare = 1. - smoothstep(loss*.48,loss+.158,weight);
    float retained = .496 + .313 * weight + .169 * vigor;
    float span = retained + (tone.w == 1. ? .09 : tone.w == 3. ? -.044 : 0.);
    return min(1.,span * (1. - .74 * bare - .084 * late));
  }
`;

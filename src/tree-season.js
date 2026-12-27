// The leaf map is snapped to the street grid. Keep the autumn silhouette
// deterministic and identical between colour and depth, even as we ride.
export const sprayGrowth = /* glsl */ `
  attribute vec3 aWall;
  vec3 prune(vec3 p) {
    if (aWall.z > 0.) {
      // A continuous outward taper keeps the tips separate. A straight
      // clip would leave a flat, disconnected edge against the windows.
      float t = max(0., dot(aWall.xy, p.xz) - aWall.z * .42);
      float turn = t * t / (t + aWall.z * .58);
      p.xz -= aWall.xy * turn;
      p.y += .16 * turn;
    }
    return p;
  }
  float sprayWeight(vec3 bud, float seed) {
    return fract(dot(bud, vec3(1.742, 2.254, -.881)) + seed * .814);
  }
  float autumnScale(float weight, vec4 tone) {
    float vigor = fract(tone.x * 3.59 + tone.y * .78);
    float retained = .42 + .31 * weight + .16 * vigor;
    return retained + (tone.w == 1. ? .09 : tone.w == 3. ? -.044 : 0.);
  }
`;

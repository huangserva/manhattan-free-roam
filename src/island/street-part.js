// Flat-shaded pieces, written in a piece's own frame: +y up, the piece stands on y = 0.
// flat: lit geometry (position, normal, colour 0..255). lens: things that give light (position, colour 0..1,
// and what it is: [which way a signal faces, 0 red / 1 amber / 2 green / 3 a lamp]).
export class Parts {
  constructor() {
    this.pos = []; this.nor = []; this.col = [];
    this.lpos = []; this.lcol = []; this.lens = [];
  }

  // a quad a-b-c-d (any winding): it is turned to face the way `out` points
  quad(a, b, c, d, col, out) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const flip = nx * out[0] + ny * out[1] + nz * out[2] < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const order = flip ? [a, d, c, a, c, b] : [a, b, c, a, c, d];
    for (const p of order) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(nx, ny, nz);
      this.col.push(col[0], col[1], col[2]);
    }
    return this;
  }

  // a box: centre (x, z), standing on y, size sx * sy * sz, turned by `turn` radians about y
  box(x, y, z, sx, sy, sz, col, turn = 0, bottom = false) {
    const c = Math.cos(turn), s = Math.sin(turn), hx = sx / 2, hz = sz / 2;
    const P = (lx, ly, lz) => [x + lx * c - lz * s, y + ly, z + lx * s + lz * c];
    const D = (lx, lz) => [lx * c - lz * s, 0, lx * s + lz * c];
    const a = P(-hx, 0, -hz), b = P(hx, 0, -hz), e = P(hx, 0, hz), f = P(-hx, 0, hz);
    const A = P(-hx, sy, -hz), B = P(hx, sy, -hz), E = P(hx, sy, hz), F = P(-hx, sy, hz);
    this.quad(A, B, E, F, col, [0, 1, 0]);
    this.quad(a, b, B, A, col, D(0, -1));
    this.quad(f, e, E, F, col, D(0, 1));
    this.quad(a, f, F, A, col, D(-1, 0));
    this.quad(b, e, E, B, col, D(1, 0));
    if (bottom) this.quad(a, b, e, f, col, [0, -1, 0]);
    return this;
  }

  // an upright tube (or cone), closed on top
  tube(x, z, y0, y1, r0, r1, col, seg = 8) {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, am = (a0 + a1) / 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      this.quad([x + c0 * r0, y0, z + s0 * r0], [x + c1 * r0, y0, z + s1 * r0], [x + c1 * r1, y1, z + s1 * r1], [x + c0 * r1, y1, z + s0 * r1], col, [Math.cos(am), 0.0001, Math.sin(am)]);
      if (r1 > 0.001) this.quad([x, y1, z], [x + c0 * r1, y1, z + s0 * r1], [x + c1 * r1, y1, z + s1 * r1], [x, y1, z], col, [0, 1, 0]);
    }
    return this;
  }

  // something that gives light: a flat patch a-b-c-d
  glow(a, b, c, d, col, kind, axis = 0) {
    for (const p of [a, b, c, a, c, d, a, c, b, a, d, c]) {
      this.lpos.push(p[0], p[1], p[2]);
      this.lcol.push(col[0], col[1], col[2]);
      this.lens.push(axis, kind);
    }
    return this;
  }
}

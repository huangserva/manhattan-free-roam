// Camera-only rejection. Some batches span many blocks, and the parade
// balloons sway outside their initial bounds. Test the actual instances at
// draw time. Never move them, compact them, or hide them from the simulation.
import { Box3, Frustum, Matrix4 } from 'three';

// The four vertical edges of an AABB bound all sight lines to it. Intersect
// those rays with a *solid* wall, requiring both y ends of every edge to
// land inside the wall. Rays through an opening, around a corner or above
// the coping fail the test, so the full original geometry is then drawn.
export function behindWall(box, eye, wall, near) {
  const {x, z, c, s, half, height} = wall;
  const dx = eye.x - x, dz = eye.z - z;
  const front = dx*s + dz*c;
  if (front <= near) return false;
  const along = dx*c - dz*s;
  const {min, max} = box;
  for (let i=0; i<4; i++) {
    const u = (i & 1 ? min.x : max.x) - x;
    const v = (i & 2 ? min.z : max.z) - z;
    const back = -u*s - v*c;
    if (back <= 0) return false;
    const span = front + back;
    if (Math.abs(along*back + (u*c - v*s)*front) >= half*span ||
        eye.y*back + min.y*front <= .04*span ||
        eye.y*back + max.y*front >= height*span) return false;
  }
  return true;
}

export function winterView(scenery, avenue) {
  // The island is 20 km long. A single mesh from the Rockefeller display
  // can contain a quarter million triangles even when it covers no pixel.
  const items = scenery.filter(item=>item.role!=='rig').map(({node,role})=>({node,reach:role==='tree'?1200:
    role==='balloon'?750:250}));
  const frame = new Frustum(), clip = new Matrix4(), transform = new Matrix4();
  const bounds = new Box3(), skipped = [];
  function outside(node, eye, wall, near, reach) {
    const local = node.geometry.boundingBox;
    if (!local) return false;
    node.updateWorldMatrix(true, false);
    const count = node.isInstancedMesh ? node.count : 1;
    for (let i=0; i<count; i++) {
      if (node.isInstancedMesh) {
        node.getMatrixAt(i, transform);
        transform.premultiply(node.matrixWorld);
      } else transform.copy(node.matrixWorld);
      bounds.copy(local).applyMatrix4(transform).expandByScalar(.02);
      if (bounds.distanceToPoint(eye)<reach && frame.intersectsBox(bounds) && (!wall || !behindWall(bounds, eye, wall, near))) return false;
    }
    return true;
  }
  return {
    apply(camera) {
      camera.updateMatrixWorld();
      const projection = camera.projectionMatrix, m = projection.elements;
      frame.setFromProjectionMatrix(clip.multiplyMatrices(projection, camera.matrixWorldInverse));
      // Include the farthest corner of a shifted near plane (exposure jitter).
      const near = camera.near*Math.hypot(1, (1+Math.abs(m[8]))/m[0], (1+Math.abs(m[9]))/m[5]);
      const wall = avenue.on && avenue.mesh.userData.podium;
      for (const {node,reach} of items) {
        if (node.layers.isEnabled(0) && outside(node, camera.position, wall, near, reach)) {
          node.layers.disable(0);
          skipped.push(node);
        }
      }
    },
    restore() {
      for (const node of skipped) node.layers.enable(0);
      skipped.length = 0;
    },
  };
}

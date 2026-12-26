// Sample a skinned pose for the crowd's vertex animation texture. Three's
// per-vertex path recomputes each bone * inverse bind matrix per influence.
// Keep its summation order and double precision, but do that once per pose.
import { Matrix4, Vector3, Vector4 } from 'three';

export function poseSampler(mesh) {
  const { geometry, skeleton, bindMatrix, bindMatrixInverse, matrixWorld } = mesh;
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const morph = geometry.morphAttributes.position?.length;
  if (morph || !skinIndex || !skinWeight) {
    return {
      prepare() {},
      sample(i, out) { return mesh.getVertexPosition(i, out).applyMatrix4(matrixWorld); }
    };
  }

  const transforms = skeleton.bones.map(() => new Matrix4());
  const point = new Vector3(), temp = new Vector3();
  const bones = new Vector4(), weights = new Vector4();
  return {
    prepare() {
      for (let i=0; i<transforms.length; ++i) {
        transforms[i].multiplyMatrices(skeleton.bones[i].matrixWorld, skeleton.boneInverses[i]);
      }
    },
    sample(i, out) {
      point.fromBufferAttribute(position, i).applyMatrix4(bindMatrix);
      bones.fromBufferAttribute(skinIndex, i);
      weights.fromBufferAttribute(skinWeight, i);
      out.set(0, 0, 0);
      for (let j=0; j<4; ++j) {
        const weight = weights.getComponent(j);
        if (weight) out.addScaledVector(temp.copy(point).applyMatrix4(transforms[bones.getComponent(j)]), weight);
      }
      return out.applyMatrix4(bindMatrixInverse).applyMatrix4(matrixWorld);
    }
  };
}

// Center on the ground before fitting a model in metres. Uniform positive
// scaling preserves normal directions. Match the two Float32 roundings of
// translate().scale() without walking normals and bounds four extra times.
export function fitPosition(geo, shift, scale) {
  const p = geo.attributes.position;
  if (scale > 0 && p.array instanceof Float32Array && !p.isInterleavedBufferAttribute && p.itemSize === 3) {
    const a = p.array;
    for (let i=0; i<a.length; i+=3) {
      a[i]   = Math.fround(a[i]   + shift.x) * scale;
      a[i+1] = Math.fround(a[i+1] + shift.y) * scale;
      a[i+2] = Math.fround(a[i+2] + shift.z) * scale;
    }
    p.needsUpdate = true;
  } else {
    geo.translate(shift.x, shift.y, shift.z).scale(scale, scale, scale);
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

// Reduce a GLB to about a given number of triangles with meshoptimizer (the plain way: no baked normal map),
// to compare with a Meshy "Baked Low-Poly" of the same size.
//   node tools/decimate-to.mjs <in.glb> <out.glb> <triangles>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const [input, output, target] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const count = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
const before = count();
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Number(target) / before, error: 1, lockBorder: false }));
await io.write(output, doc);
console.log(`${before} -> ${count()} triangles`);

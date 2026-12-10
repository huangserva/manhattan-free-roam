// Meshy leaves a note of every original face in each mesh's extras ("face_material"): megabytes of JSON
// that nothing reads. This rewrites the given .glb files without it (geometry and textures untouched).
//   node tools/xmas-strip.mjs public/models/xmas/*.glb
import fs from 'node:fs';
for (const file of process.argv.slice(2)) {
  const b = fs.readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) { console.log(`${file}: not a .glb`); continue; }
  const jsonLength = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + jsonLength).toString());
  let dropped = 0;
  for (const mesh of json.meshes || []) if (mesh.extras) { dropped++; delete mesh.extras; }
  if (!dropped) continue;
  let text = Buffer.from(JSON.stringify(json));
  if (text.length % 4) text = Buffer.concat([text, Buffer.alloc(4 - (text.length % 4), 0x20)]);
  const rest = b.subarray(20 + jsonLength), head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(20 + text.length + rest.length, 8);
  head.writeUInt32LE(text.length, 12);
  head.writeUInt32LE(0x4e4f534a, 16);
  fs.writeFileSync(file, Buffer.concat([head, text, rest]));
  console.log(`${file}: ${(b.length / 1e6).toFixed(1)} -> ${((20 + text.length + rest.length) / 1e6).toFixed(1)} MB`);
}

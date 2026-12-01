const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const library = require('./library.json');

const folder = process.argv[2];
assert.ok(folder, 'Usage: node graphics-lab/validate.cjs <asset directory>');
const digest = data => createHash('sha256').update(data).digest('hex');
const models = {};
let totalBytes = 0;

for (const [id, settings] of Object.entries(library.assets)) {
  for (const suffix of settings.lod ? ['', '-lod'] : ['']) {
    const name = id + suffix;
    const file = name + '.glb';
    const data = fs.readFileSync(path.join(folder, file));
    assert.equal(data.toString('ascii', 0, 4), 'glTF', file);
    assert.equal(data.readUInt32LE(4), 2, file);
    assert.equal(data.readUInt32LE(8), data.length, file);
    assert.equal(data.toString('ascii', 16, 20), 'JSON', file);
    const jsonEnd = 20 + data.readUInt32LE(12);
    assert.equal(data.toString('ascii', jsonEnd+4, jsonEnd+8), 'BIN\0', file);
    assert.equal(jsonEnd + 8 + data.readUInt32LE(jsonEnd), data.length, file);
    const gltf = JSON.parse(data.subarray(20,jsonEnd));
    assert.equal(gltf.asset.version, '2.0');
    assert.ok(gltf.scenes[0].nodes.length && gltf.meshes.length);
    assert.ok(!gltf.buffers.some(buffer => buffer.uri), 'Geometry must be embedded');
    assert.ok(gltf.images.length && gltf.images.every(image => !image.uri && Number.isInteger(image.bufferView)));
    assert.ok(gltf.materials.some(material => material.pbrMetallicRoughness?.baseColorTexture));
    assert.ok(gltf.materials.every(material => material.pbrMetallicRoughness?.roughnessFactor >= .15));
    let triangles = 0, drawGroups = 0;
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      assert.equal(primitive.mode ?? 4, 4);
      const position = gltf.accessors[primitive.attributes.POSITION];
      assert.ok(position.count && position.min.every(Number.isFinite) && position.max.every(Number.isFinite));
      assert.ok(Number.isInteger(primitive.material), 'Every surface needs a named material');
      triangles += (gltf.accessors[primitive.indices]?.count ?? position.count) / 3;
      drawGroups++;
    }
    assert.ok(triangles > 25 && triangles < 18000 && drawGroups <= 16, `${file} exceeds geometry budget`);
    assert.ok(data.length < 1300000, `${file} exceeds 1.30 MB budget`);
    if (suffix) assert.ok(triangles < models[id].triangles, `${file} LOD must have fewer triangles`);
    totalBytes += data.length;
    const textureDetails = gltf.images.map(image => {
      const view = gltf.bufferViews[image.bufferView];
      const start = jsonEnd + 8 + (view.byteOffset || 0);
      assert.ok(start+view.byteLength<=data.length, 'Texture range out of bounds');
      const png = image.mimeType==='image/png';
      return {bytes:view.byteLength, width:png?data.readUInt32BE(start+16):null,
        height:png?data.readUInt32BE(start+20):null, mimeType:image.mimeType};
    });
    models[name] = {file,sha256:digest(data),bytes:data.length,triangles,drawGroups,textureDetails,
      materials:gltf.materials.map(material => material.name),kind:settings.kind,
      status:'experimental',origin:'EFG original · Blender headless',license:library.license};
    console.log(file, data.length, 'bytes,', triangles, 'triangles');
  }
}
assert.ok(totalBytes<9500000, 'Asset pack exceeds 9.50 MB');
fs.writeFileSync(path.join(folder,'manifest.json'),JSON.stringify({version:library.version,totalBytes,models},null,2)+'\n');

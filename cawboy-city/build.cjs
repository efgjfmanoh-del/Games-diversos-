const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

const source = process.env.CAWBOY_GRAPHICS_ASSETS || 'graphics-lab/output';
const manifest = JSON.parse(fs.readFileSync(path.join(source,'manifest.json')));
assert.equal(manifest.version,1);
fs.mkdirSync('dist/graphics',{recursive:true});
for (const file of ['index.html','sim.js','world.js','town.js','visual-engine.js','game.js']) {
  fs.copyFileSync(file,path.join('dist',file));
}
fs.copyFileSync(require.resolve('babylonjs/babylon.js'),'dist/babylon.js');
fs.copyFileSync(require.resolve('babylonjs-loaders/babylonjs.loaders.min.js'),'dist/babylonjs.loaders.min.js');
fs.copyFileSync(require.resolve('meshoptimizer/meshopt_decoder.js'),'dist/meshopt_decoder.js');
for (const asset of Object.values(manifest.models)) {
  assert.match(asset.file,/^[a-z-]+\.glb$/);
  const data=fs.readFileSync(path.join(source,asset.file));
  assert.equal(data.length,asset.bytes);
  assert.equal(createHash('sha256').update(data).digest('hex'),asset.sha256);
  fs.writeFileSync(path.join('dist/graphics',asset.file),data);
}
fs.copyFileSync(path.join(source,'manifest.json'),'dist/graphics/manifest.json');
const notices = [
  ['Babylon.js 8.32.0', 'babylonjs/license.md'],
  ['Babylon.js glTF loaders 8.32.0', 'babylonjs-loaders/license.md'],
  ['meshoptimizer Decoder 0.24.0', 'meshoptimizer/LICENSE.md']
];
fs.writeFileSync('dist/graphics/THIRD_PARTY_NOTICES.txt', notices.map(([name,file]) =>
  name+'\n\n'+fs.readFileSync(require.resolve(file),'utf8')).join('\n\n'));

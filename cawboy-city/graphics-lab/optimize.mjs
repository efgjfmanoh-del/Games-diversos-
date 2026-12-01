import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,meshopt,prune,weld} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
import {mkdir,readdir} from 'node:fs/promises';
import {join} from 'node:path';

const [, ,source,out]=process.argv;
if(!source||!out)throw new Error('Usage: node graphics-lab/optimize.mjs <source> <destination>');
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
await mkdir(out,{recursive:true});
for(const file of (await readdir(source)).filter(file=>/^[a-z-]+\.glb$/.test(file)).sort()){
  const model=await io.read(join(source,file));
  await model.transform(weld(),dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  await io.write(join(out,file),model);
}

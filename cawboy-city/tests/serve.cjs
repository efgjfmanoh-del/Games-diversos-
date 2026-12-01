const fs=require('node:fs');
const http=require('node:http');

function createServer(){
  return http.createServer((req,res)=>{
    const file=req.url==='/'?'index.html':req.url.slice(1);
    const script=['game.js','sim.js','world.js','town.js','babylon.js','babylonjs.loaders.min.js','visual-engine.js','meshopt_decoder.js'];
    if(file!=='index.html'&&!script.includes(file)&&!/^graphics\/(manifest\.json|[a-z-]+\.glb)$/.test(file)){
      res.writeHead(404).end();
      return;
    }
    const types={js:'application/javascript',html:'text/html',glb:'model/gltf-binary',json:'application/json'};
    try {
      const contents=fs.readFileSync('dist/'+file);
      res.setHeader('Content-Type',types[file.split('.').at(-1)]);
      res.end(contents);
    } catch(error) {
      res.writeHead(error.code==='ENOENT'?404:500).end();
    }
  });
}
module.exports=createServer;

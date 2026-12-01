(function(root){
  "use strict";

  function create(B,scene,shadows) {
    const containers=new Map(), variants=new Map(), foliage=[];
    let pack;
    let mistTexture,bankSurface;
    let turf;
    const productNames={saloon:"saloon",sheriff:"sheriff",store:"store",tower:"tower"};

    async function load() {
      B.MeshoptCompression.Configuration={decoder:{url:"./meshopt_decoder.js"}};
      if(pack)return pack;
      const response=await fetch("./graphics/manifest.json");
      if(!response.ok)throw new Error("Graphics Lab asset manifest unavailable");
      const manifest=await response.json();
      if(manifest.version!==1)throw new Error("Unsupported graphics manifest version");
      try {
        // Sequential decode bounds concurrent GPU uploads on mobile.
        for(const [name,description] of Object.entries(manifest.models)){
          if(!/^[a-z-]+\.glb$/.test(description.file))throw new Error("Invalid GLB filename");
          const asset=await fetch("./graphics/"+description.file);
          if(!asset.ok)throw new Error("Missing GLB: "+description.file);
          const bytes=new Uint8Array(await asset.arrayBuffer());
          if(bytes.byteLength!==description.bytes)throw new Error("Invalid GLB size: "+description.file);
          const container=await B.LoadAssetContainerAsync(bytes,scene,{pluginExtension:".glb",name:description.file});
          containers.set(name,container);
        }
        pack=manifest;
        return pack;
      }catch(error){
        for(const container of containers.values())container.dispose();
        containers.clear();
        throw error;
      }
    }

    function nameFor(tile) {
      if(tile.type==="house")return tile.level>1||(tile.x+tile.z)%3===0?"ranch":"cabin";
      return productNames[tile.type];
    }

    function representation(name,parent,low,cast) {
      const container=containers.get(name+(low?"-lod":""));
      if(!container)return null;
      const entities=container.instantiateModelsToScene(label=>label,false,{doNotInstantiate:true});
      const layer=new B.TransformNode(name+(low?" far geometry":" near geometry"),scene);
      layer.parent=parent;
      // Blender frontage is authored along +Y. The glTF loader places it on -Z.
      // Lot rotations in the simulation expect the front to point along +Z.
      if(pack.models[name].kind==="building")layer.rotation.y=Math.PI;
      for(const node of entities.rootNodes)node.parent=layer;
      for(const mesh of layer.getChildMeshes()){
        if(!mesh.getTotalVertices())continue;
        mesh.isPickable=false;
        mesh.receiveShadows=true;
        if(cast)shadows.addShadowCaster(mesh);
      }
      return layer;
    }

    function spawn(name,key,x,z,options={}) {
      if(!containers.has(name))return null;
      const node=new B.TransformNode(key,scene);
      node.position.set(x,0,z);
      node.metadata={graphicsAsset:name};
      const high=representation(name,node,false,!options.preview);
      const low=options.preview?null:representation(name,node,true,false);
      if(low){low.setEnabled(false);variants.set(node,{high,low});}
      if(options.foliage)foliage.push(node);
      return node;
    }

    function update(camera,weather,dt,now,profile) {
      if(!pack)return;
      const threshold={Econômico:11,Equilibrado:16,Alto:23,Ultra:33}[profile]||16;
      for(const [node,tier] of variants){
        if(node.isDisposed()){variants.delete(node);continue;}
        const distance=B.Vector3.Distance(camera.position,node.position);
        const high=tier.high.isEnabled(false);
        const near=high?distance<threshold+1:distance<threshold-1;
        if(near!==high){tier.high.setEnabled(near);tier.low.setEnabled(!near);}
      }
      for(const node of foliage){
        const sway=.014*(.75+.25*Math.sin(now*.002+node.position.x));
        node.rotation.x=weather.z*sway;
        node.rotation.z=-weather.x*sway;
      }
      if(bankSurface)bankSurface.specularColor.setAll(.025+weather.rain*.08);
      if(mistTexture){
        mistTexture.uOffset=(mistTexture.uOffset+dt*(.012+weather.x*.0007))%1;
        mistTexture.vOffset=(mistTexture.vOffset+dt*(.021+weather.z*.0008))%1;
        mistTexture.level=Math.min(.66,.17+weather.speed*.025+weather.rain*.13);
      }
    }

    function illuminate(daylight) {
      if(!pack)return;
      for(const container of containers.values())for(const material of container.materials){
        if(material.name==="glass")material.emissiveColor.set(.23*(1-daylight),.091*(1-daylight),.027*(1-daylight));
      }
    }

    function river(material) {
      mistTexture=new B.DynamicTexture("EFG current normal atlas",{width:96,height:96},scene,true);
      const ctx=mistTexture.getContext(), pixels=ctx.createImageData(96,96);
      for(let y=0;y<96;y++)for(let x=0;x<96;x++){
        const i=(y*96+x)*4;
        const a=x*Math.PI/48,b=y*Math.PI/48;
        pixels.data.set([128+19*Math.sin(a*6+b*2)+11*Math.cos(b*5-a*2),
          128+32*Math.sin(b*4-a*2)+9*Math.cos(a*7+b),236,255],i);
      }
      ctx.putImageData(pixels,0,0);
      mistTexture.update(false);
      mistTexture.uScale=3;
      mistTexture.vScale=22;
      material.bumpTexture=mistTexture;
      material.specularPower=39;
      material.alpha=.95;
    }

    function terrain(surface){
      const size=768, span=76, left=-27, bottom=-20;
      const color=new B.DynamicTexture("EFG regional soil",{width:size,height:size},scene,true);
      const normal=new B.DynamicTexture("EFG soil relief",{width:size,height:size},scene,true);
      const ctx=color.getContext(), nctx=normal.getContext();
      const img=ctx.createImageData(size,size), detail=nctx.createImageData(size,size);
      const noise=(x,y)=>{const q=Math.sin(x*127.1+y*311.7)*43758.5453;return q-Math.floor(q);};
      function field(x,y){
        const i=Math.floor(x),j=Math.floor(y);
        const u=x-i,v=y-j,blend=t=>t*t*(3-2*t);
        const a=noise(i,j),b=noise(i+1,j),c=noise(i,j+1),d=noise(i+1,j+1);
        return (a+(b-a)*blend(u))*(1-blend(v))+(c+(d-c)*blend(u))*blend(v);
      }
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const x=left+i/size*span,z=bottom+j/size*span,id=(j*size+i)*4;
        const basin=Math.abs(x+5.8-Math.sin(z*.21)*1.05);
        const ridge=field(x*.17,z*.17)*.63+field(x*.65+5,z*.63)*.27+field(x*2.9,z*2.7)*.10;
        const gravel=(noise(i,j)-.5)*14;
        const bank=Math.max(0,1-Math.abs(basin-1.84)/.90);
        const wet=Math.max(0,1-basin/4.6);
        const cover=Math.max(0,Math.min(1,(ridge-.23)*1.55+wet*.28));
        img.data.set([171-57*cover+33*bank+gravel,146-23*cover+28*bank+gravel,
          106-38*cover+21*bank+gravel,255],id);
        const sx=field(x*4+.4,z*4)-field(x*4-.4,z*4), sy=field(x*4,z*4+.4)-field(x*4,z*4-.4);
        detail.data.set([128+31*sx,128+31*sy,246,255],id);
      }
      ctx.putImageData(img,0,0);
      nctx.putImageData(detail,0,0);
      color.update(false);normal.update(false);
      for(const texture of [color,normal])texture.wrapU=texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
      const uv=[];
      const points=surface.getVerticesData(B.VertexBuffer.PositionKind);
      for(let i=0;i<points.length;i+=3)uv.push((points[i]+surface.position.x-left)/span,(points[i+2]+surface.position.z-bottom)/span);
      surface.setVerticesData(B.VertexBuffer.UVKind,uv);
      const soil=new B.StandardMaterial("EFG dry loam and floodplain",scene);
      soil.diffuseTexture=color;
      soil.bumpTexture=normal;
      soil.diffuseColor=B.Color3.White();
      soil.specularColor.setAll(.025);
      normal.level=.31;
      surface.material=soil;
      bankSurface=soil;
    }

    function coverGround(locations) {
      if(!turf){
        const source=new B.Mesh("EFG thin-instanced grass",scene);
        const points=[],indices=[];
        for(let i=0;i<5;i++){
          const a=i*2.4, side=new B.Vector3(Math.cos(a)*.02,0,Math.sin(a)*.02);
          const end=new B.Vector3(Math.sin(a)*.06,.108+(i%3)*.028,-Math.cos(a)*.065);
          const offset=points.length/3;
          points.push(side.x,0,side.z,-side.x,0,-side.z,end.x,end.y,end.z);
          indices.push(offset,offset+1,offset+2);
        }
        const normals=[];
        B.VertexData.ComputeNormals(points,indices,normals);
        const data=new B.VertexData();
        Object.assign(data,{positions:points,indices,normals});
        data.applyToMesh(source);
        const material=new B.StandardMaterial("EFG bunchgrass",scene);
        material.diffuseColor.set(.53,.50,.24);
        material.specularColor.setAll(.015);
        material.backFaceCulling=false;
        source.material=material;
        source.isPickable=false;
        turf=source;
      }
      const matrices=new Float32Array(16*locations.length);
      for(const [i,p] of locations.entries()){
        const matrix=B.Matrix.Compose(new B.Vector3(p.scale,p.scale,p.scale),
          B.Quaternion.RotationAxis(B.Axis.Y,p.angle),new B.Vector3(p.x,-.038,p.z));
        matrix.copyToArray(matrices,i*16);
      }
      turf.thinInstanceSetBuffer("matrix",matrices,16,true);
      turf.setEnabled(locations.length>0);
    }

    function metrics() {
      let textureEstimate=0;
      for(const texture of scene.textures){
        const size=texture.getSize();
        textureEstimate+=size.width*size.height*4*(texture.noMipmap?1:4/3);
      }
      return {assets:pack?.totalBytes||0,loadedModels:[...containers.keys()],
        estimatedTextureBytes:Math.round(textureEstimate)};
    }

    return {load,nameFor,spawn,update,illuminate,river,terrain,coverGround,metrics};
  }

  root.EFGVisualEngine={version:"1.0",create};
})(globalThis);

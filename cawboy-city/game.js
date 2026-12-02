(function game(){
 const B=BABYLON,C=City,$=id=>document.getElementById(id),canvas=$("view"),legacyStorage="efg.cawboy.save.1";let activeSlot=1,storage=legacyStorage;let inspectionKey=null,placementRotation=null;const buildingMeshes=new WeakMap();let city=C.newCity(),started=false,mode=null,selected=null,overlay=false,layer="water",categoryIndex=0,noticeTimer,logs=[],frames=[],lastFrame=performance.now();
 function record(type,data={}){logs.push({time:Date.now(),tick:city.ticks,type,data});if(logs.length>2500)logs.shift();}
 window.addEventListener("error",e=>record("error",{message:e.message}));window.addEventListener("unhandledrejection",e=>record("promise",{message:String(e.reason)}));
 function notify(t){$("notice").textContent=t;$("notice").classList.remove("hidden");clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$("notice").classList.add("hidden"),2400);}
 const engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:true});let qualityScale=1, qualityCheck=0, profileScale=1;function fitResolution(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;const density=Math.min(devicePixelRatio||1,1920/Math.max(w,h),1080/Math.min(w,h));engine.setHardwareScalingLevel(1/Math.max(.55,density*qualityScale*profileScale));}fitResolution();const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.70,.79,.85,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.0045;scene.fogColor=new B.Color3(.69,.76,.73);
 const cam=new B.ArcRotateCamera("camera",-Math.PI/4,Math.PI/3.8,11,new B.Vector3(15,0,15),scene);cam.lowerRadiusLimit=4.5;cam.upperRadiusLimit=65;cam.maxZ=450;cam.lowerBetaLimit=.48;cam.upperBetaLimit=1.32;cam.panningSensibility=95;cam.wheelDeltaPercentage=.025;cam.pinchDeltaPercentage=.009;cam.inputs.clear();cam.inertia=0;
 const sun=new B.DirectionalLight("sun",new B.Vector3(-.6,-1,.4),scene);sun.position=new B.Vector3(15,32,-15);sun.intensity=.85;const ambient=new B.HemisphericLight("sky",new B.Vector3(0,1,0),scene);ambient.intensity=.55;ambient.groundColor=new B.Color3(.42,.27,.14);
 const shadows=new B.ShadowGenerator(1536,sun);shadows.usePercentageCloserFiltering=true;shadows.bias=.0015;shadows.normalBias=.025;
 const mat=(n,hex)=>{const m=new B.StandardMaterial(n,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.025,.025,.025);return m;};
 const visual=EFGVisualEngine.create(B,scene,shadows);
 let graphicsReady=false;
 const M={sand:mat("sand","#B89A60"),dust:mat("dust","#D7B981"),road:mat("road","#927342"),edge:mat("edge","#C9A673"),wood:mat("wood","#9B6036"),light:mat("plank","#D1A065"),dark:mat("trim","#4C3427"),roof:mat("roof","#67452F"),metal:mat("metal","#767D79"),window:mat("glass","#E6B76E"),green:mat("green","#7A853F"),water:mat("water","#4797BF"),blue:mat("network","#2BB6F0"),rock:mat("rock","#9D775B"),shirt:mat("shirt","#52647D"),skin:mat("skin","#D5A576"),horse:mat("horse","#815330")};M.blue.emissiveColor=new B.Color3(.05,.55,.8);const leaf=mat("sage foliage","#657B3C"),leafLight=mat("sunlit foliage","#8E9D4E"),bark=mat("bark","#65462E"),soilDark=mat("road ruts","#80603F"),stone=mat("stone","#8D8A78"),reed=mat("dry grass","#AAA05B"),riverMat=mat("river","#428C89");riverMat.specularColor=new B.Color3(.15,.19,.18);
 const ground=B.MeshBuilder.CreateGround("ground",{width:32,height:32},scene);ground.position.set(15.5,-.04,15.5);ground.material=M.sand;ground.visibility=0;
 const soil=new B.DynamicTexture("frontier terrain atlas",{width:1024,height:1024},scene,true);const ctx=soil.getContext();let seed=123;const pr=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};ctx.fillStyle="#B6A074";ctx.fillRect(0,0,1024,1024);
 for(let i=0;i<650;i++){const x=pr()*1024,y=pr()*1024,r=12+pr()*100;const gr=ctx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,["#78894a88","#9d985e99","#d0ae7788","#866c4b66"][i%4]);gr.addColorStop(1,"#9e945b00");ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,r*2,r*2);}
 for(let i=0;i<35000;i++){const x=pr()*1024,y=pr()*1024;ctx.fillStyle=["#54472b33","#efd6a44d","#7c835233","#65553930"][i%4];ctx.fillRect(x,y,.8+pr()*3,.8+pr()*2);}
 soil.update();soil.wrapU=B.Texture.WRAP_ADDRESSMODE;soil.wrapV=B.Texture.WRAP_ADDRESSMODE;soil.anisotropicFilteringLevel=8;soil.uScale=2;soil.vScale=2;M.sand.diffuseTexture=soil;M.sand.diffuseColor=B.Color3.White();
 const dirtTex=new B.DynamicTexture("packed road",{width:512,height:512},scene,true);const dc=dirtTex.getContext();dc.fillStyle="#9B7650";dc.fillRect(0,0,512,512);for(let i=0;i<12000;i++){dc.fillStyle=i%3===0?"#67492f30":"#d1aa7738";dc.fillRect(pr()*512,pr()*512,1+pr()*4,1+pr()*3);}dirtTex.update();dirtTex.wrapU=B.Texture.WRAP_ADDRESSMODE;dirtTex.wrapV=B.Texture.WRAP_ADDRESSMODE;dirtTex.anisotropicFilteringLevel=8;M.road.diffuseTexture=dirtTex;M.road.diffuseColor=B.Color3.White();
 const timber=new B.DynamicTexture("weathered timber",{width:512,height:512},scene,true);const tc=timber.getContext();tc.fillStyle="#A77648";tc.fillRect(0,0,512,512);for(let i=0;i<12;i++){const y=i*43;tc.fillStyle=["#91613a","#b68a5a","#a27144"][i%3];tc.fillRect(0,y,512,41);tc.fillStyle="#6b472c";tc.fillRect(0,y+40,512,2);}for(let i=0;i<950;i++){tc.fillStyle=i%2?"#6b472c35":"#e1b77a50";tc.fillRect(pr()*512,pr()*512,10+pr()*75,1);}for(let i=0;i<1600;i++){
   const x=pr()*512,y=pr()*512,length=10+pr()*110;
   tc.fillStyle=i%4===0?"#e9c09838":"#45251837";
   tc.fillRect(x,y,length,.45+pr()*1.25);
 }
 for(let i=0;i<38;i++){
   const x=pr()*512,y=pr()*512;
   tc.strokeStyle="#4b281a69";
   tc.beginPath();tc.ellipse(x,y,4+pr()*12,1+pr()*2,0,0,2*Math.PI);tc.stroke();
 }
 timber.update();timber.wrapU=B.Texture.WRAP_ADDRESSMODE;timber.wrapV=B.Texture.WRAP_ADDRESSMODE;timber.anisotropicFilteringLevel=8;M.wood.diffuseTexture=timber;M.wood.diffuseColor=B.Color3.White();
 // Render one continuous surface, with a separate invisible build-picking plane.
 const outerSize=320,outerUVScale=outerSize/32,outerUVOffset=(1-outerUVScale)/2;
 const outskirts=B.MeshBuilder.CreateGround("outskirts",{width:outerSize,height:outerSize},scene);outskirts.position.set(15.5,-.04,15.5);
 const outerUV=outskirts.getVerticesData(B.VertexBuffer.UVKind);for(let i=0;i<outerUV.length;i++)outerUV[i]=outerUV[i]*outerUVScale+outerUVOffset;outskirts.setVerticesData(B.VertexBuffer.UVKind,outerUV);
 outskirts.material=M.sand;outskirts.isPickable=false;outskirts.receiveShadows=true;
 const outerTex=soil;
 function box(n,w,h,d,x,y,z,m,parent=null,cast=true){const o=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=m;o.parent=parent;o.isPickable=false;if(cast)shadows.addShadowCaster(o);o.receiveShadows=true;return o;}
 function cyl(n,diam,h,x,y,z,m,parent=null,tess=12){const o=B.MeshBuilder.CreateCylinder(n,{diameter:diam,height:h,tessellation:tess},scene);o.position.set(x,y,z);o.material=m;o.parent=parent;o.isPickable=false;shadows.addShadowCaster(o);return o;}
 let rng=42;const random=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296;};
 const scenery=[],wind=[],birds=[],treeRoots=[];
 const scenerySources = new Map();
 function sceneryInstance(name, material, create) {
   const key = name+":"+material.name;
   let source = scenerySources.get(key);
   if (!source) {
     source = create();
     source.name = key+" source";
     source.material = material;
     source.isVisible = false;
     source.isPickable = false;
     scenerySources.set(key,source);
   }
   const mesh = source.createInstance(name);
   mesh.isPickable = false;
   return mesh;
 }
 const foliageKinds = {
   cottonwood:{width:.43,height:.43,branches:6,taper:.20},
   willow:{width:.56,height:.29,branches:7,taper:.16},
   mesquite:{width:.50,height:.23,branches:5,taper:.18},
   juniper:{width:.34,height:.43,branches:5,taper:.35},
   pine:{width:.37,height:.51,branches:5,taper:.78},
   brush:{width:.22,height:.17,branches:3,taper:.39}
 };
 function leafCluster(kind,material) {
   const shape = foliageKinds[kind];
   return sceneryInstance(kind,material,()=>{
     const mesh = new B.Mesh(kind,scene), vertices=[], indices=[], normals=[], colors=[];
     const bands = [0,.17,.37,.61,.83,1], count = 14;
     for(const [band,t] of bands.entries())for(let i=0;i<count;i++){
       const angle = 2*Math.PI*i/count+band*.16;
       const uneven = .94+.20*Math.sin(i*1.91+band*.83)+.11*Math.cos(i*3.13-band*.64);
       const radius = shape.width*Math.max(.02,Math.sin(Math.PI*t)**.66)*(1-shape.taper*t)*uneven;
       vertices.push(Math.cos(angle)*radius+t*.12,shape.height*t,Math.sin(angle)*radius);
       const v = .63+t*.31+.10*Math.sin(i*1.8+band);
       colors.push(v,v,v*.89,1);
       if(band>0){
         const a=(band-1)*count+i,b=(band-1)*count+(i+1)%count;
         indices.push(a,b,a+count,b,b+count,a+count);
       }
     }
     B.VertexData.ComputeNormals(vertices,indices,normals);
     const data = new B.VertexData();
     Object.assign(data,{positions:vertices,indices,normals,colors});
     data.applyToMesh(mesh);
     return mesh;
   });
 }
 const barkTint = mat("dry bark","#835E3F");
 const straw = mat("dry grass","#B19A64");
 const cactusGreen = mat("cactus","#627752");
 function limb(parent,start,end,radius,material=bark) {
   const axis = end.subtract(start);
   const mesh = sceneryInstance("tapered branches",material,()=>B.MeshBuilder.CreateCylinder("branch",
     {height:1,diameterBottom:1,diameterTop:.55,tessellation:5},scene));
   mesh.parent=parent;
   mesh.position.copyFrom(start.add(end).scale(.5));
   mesh.scaling.set(radius*2,axis.length(),radius*2);
   mesh.rotationQuaternion=B.Quaternion.Identity();
   B.Quaternion.FromUnitVectorsToRef(B.Axis.Y,axis.normalize(),mesh.rotationQuaternion);
   return mesh;
 }
 function dryGrass(x,z,scale) {
   const p=new B.TransformNode("dry grass",scene);
   p.position.set(x,0,z);p.scaling.setAll(scale);
   for(let i=0;i<5;i++){
     const angle=i*2.4;
     limb(p,B.Vector3.Zero(),new B.Vector3(Math.cos(angle)*.15,.14+(i%3)*.09,Math.sin(angle)*.15),.011,straw);
   }
   wind.push({p,phase:random()*6,amount:.075});
   return p;
 }
 function cactus(x,z,scale) {
   const p=new B.TransformNode("cactus",scene);
   p.position.set(x,0,z);p.scaling.setAll(scale);
   limb(p,B.Vector3.Zero(),new B.Vector3(.035,.85,0),.105,cactusGreen);
   for(const side of [-1,1]){
     const joint=new B.Vector3(side*.22,.42+side*.10,0);
     limb(p,new B.Vector3(0,.29+side*.10,0),joint,.068,cactusGreen);
     limb(p,joint,new B.Vector3(side*.23,.72+side*.10,.035),.062,cactusGreen);
   }
   return p;
 }
 function tree(x,z,scale,kind="cottonwood") {
   const p=new B.TransformNode(kind,scene);
   p.position.set(x,0,z);p.scaling.setAll(scale);p.rotation.y=random()*6;
   const top = new B.Vector3(.08,kind==="brush"?.2:.86,.04);
   const bend = new B.Vector3(-.06,top.y*.52,.03);
   const base = B.Vector3.Zero();
   limb(p,base,bend,.094,barkTint);
   limb(p,bend,top,.075);
   for(let i=0;i<4&&kind!=="brush";i++){
     const a=i*1.57;
     limb(p,new B.Vector3(0,.12,0),new B.Vector3(Math.cos(a)*.24,.015,Math.sin(a)*.24),.039,barkTint);
   }
   const pine = kind==="pine"||kind==="juniper";
   const branches = foliageKinds[kind]?.branches||5;
   for(let i=0;i<branches;i++){
     const angle=i*2.399, reach=(.22+random()*.24)*(pine?.84:1);
     const twig = new B.Vector3(Math.cos(angle)*reach,top.y+(i%4)*.13,Math.sin(angle)*reach);
     limb(p,bend,twig,.033);
     limb(p,twig,twig.add(new B.Vector3(Math.cos(angle)*.16,.19,Math.sin(angle)*.14)),.018);
     if(kind==="dead")continue;
     const crown=leafCluster(kind,i%3?leaf:leafLight);
     crown.parent=p;crown.position.copyFrom(twig);
     crown.scaling.set(.9+random()*.56,kind==="willow"?1.40:1+random()*.39,.84+random()*.58);
     crown.rotation.y=angle;
     if(i%2===0&&kind!=="brush")shadows.addShadowCaster(crown);
   }
   wind.push({p,phase:random()*6,amount:.024});
   treeRoots.push({p,x,z,scale,kind});
   return p;
 }
 function bush(x,z,scale){return tree(x,z,scale,"brush");}
 function rock(x,z,s){const m=sceneryInstance("weathered stone",stone,()=>B.MeshBuilder.CreateSphere("weathered stone",{diameter:1,segments:4},scene));m.position.set(x,s*.18,z);m.scaling.set(s,s*.43,s*.7);m.rotation.y=random()*6;return m;}
 const upland = ["cottonwood","mesquite","juniper","pine","dead"];
 for(let i=0;i<230;i++){
   const x=random()*32-.3,z=random()*32-.3;
   if(Math.hypot(x-15.5,z-15.5)<2.8)continue;
   const scale=.58+random()*.55;
   const p=i%7===0?tree(x,z,scale,upland[(i/7)%upland.length]):i%11===0?cactus(x,z,scale):
     i%5===0?rock(x,z,.25*scale):i%3===0?bush(x,z,scale):dryGrass(x,z,scale);
   scenery.push({p,x:Math.round(x),z:Math.round(z)});
 }
 for(let i=0;i<96;i++){
   const x=random()*58-13,z=random()*58-13;
   if(x>=-1&&x<=32&&z>=-1&&z<=32||x<-3&&x>-8)continue;
   const scale=.7+random()*.85;
   const p=i%4===0?tree(x,z,scale,upland[(i/4)%upland.length]):i%3===0?cactus(x,z,scale):dryGrass(x,z,scale);scenery.push({p,x:Math.round(x),z:Math.round(z)});
 }
 for(let i=0;i<54;i++){
   const z=-22+i*1.5,x=-5.8+Math.sin(z*.21)*1.05+(i%2?1:-1)*(1.8+random()*.7);
   if(i%6===0)tree(x,z,.75+random()*.5,"willow");
   else dryGrass(x,z,.85+random()*.6);
 }
 // A winding river outside the city boundary: real water mesh with animated surface highlights.
 const rv=[],bankLeft=[],bankRight=[];for(let i=0;i<=400;i++){const z=-144+i*.79,x=-5.8+Math.sin(z*.21)*1.05,w=1.5+.18*Math.sin(z*.13);rv.push([new B.Vector3(x-w,-.018,z),new B.Vector3(x+w,-.018,z)]);bankLeft.push([new B.Vector3(x-w-.48,-.064,z),new B.Vector3(x-w+.08,-.026,z)]);bankRight.push([new B.Vector3(x+w-.08,-.026,z),new B.Vector3(x+w+.48,-.064,z)]);}
 const bankMat=mat("river bank","#9B8D58");for(const [name,pathArray] of [["west bank",bankLeft],["east bank",bankRight]]){const bank=B.MeshBuilder.CreateRibbon(name,{pathArray,sideOrientation:B.Mesh.DOUBLESIDE},scene);bank.material=bankMat;bank.isPickable=false;}
 const river=B.MeshBuilder.CreateRibbon("frontier river",{pathArray:rv,sideOrientation:B.Mesh.DOUBLESIDE},scene);river.material=riverMat;river.isPickable=false;
 const rippleMat=mat("water highlights","#B2D9C6");rippleMat.alpha=.47;
 const ripples=[];for(let i=0;i<30;i++){const z=random()*65-19;const o=box("river ripple",.35+random()*.55,.008,.035,-5.8+Math.sin(z*.21)*1.05+(random()-.5)*2.1,.002,z,rippleMat,null,false);ripples.push({o,z,offset:o.position.x-(-5.8+Math.sin(z*.21)*1.05)});}
 for(let i=0;i<14;i++){const angle=i/14*Math.PI*2,r=35+random()*9,cx=15+Math.cos(angle)*r,cz=15+Math.sin(angle)*r;const pos=[],idx=[],rings=5,n=18,height=3+random()*5,rad=4+random()*4;for(let j=0;j<rings;j++){for(let k=0;k<n;k++){const an=k/n*Math.PI*2,rr=rad*(1-j*.20)*(1+.14*Math.sin(k*2.7+i)+.07*Math.cos(j*3+k));pos.push(cx+Math.cos(an)*rr,j/(rings-1)*height*(.88+.12*Math.sin(k*1.3+i)),cz+Math.sin(an)*rr);}}for(let j=0;j<rings-1;j++)for(let k=0;k<n;k++){const v=j*n+k,w=j*n+(k+1)%n;idx.push(v,w,v+n,w,w+n,v+n);}for(let k=1;k<n-1;k++)idx.push((rings-1)*n,(rings-1)*n+k,(rings-1)*n+k+1);const mesh=new B.Mesh("eroded sandstone ridge",scene),vd=new B.VertexData();vd.positions=pos;vd.indices=idx;vd.normals=[];B.VertexData.ComputeNormals(pos,idx,vd.normals);vd.applyToMesh(mesh);mesh.material=M.rock;mesh.isPickable=false;if(cx+rad>=0&&cz+rad>=0&&cx-rad<48&&cz-rad<48){if(cx>cz)mesh.position.x=49+rad-cx;else mesh.position.z=49+rad-cz;}}
 for(let i=0;i<5;i++){const p=new B.TransformNode("distant bird",scene);const wings=[box("wing",.19,.025,.055,-.10,0,0,M.dark,p,false),box("wing",.19,.025,.055,.10,0,0,M.dark,p,false)];birds.push({p,wings,phase:i*1.2});}
 const ringPoints=[[-.48,-.48],[.48,-.48],[.48,.48],[-.48,.48],[-.48,-.48]];
 const selectionRing=B.MeshBuilder.CreateLines("inspection outline",{points:ringPoints.map(([x,z])=>new B.Vector3(x,0,z))},scene);
 selectionRing.color=B.Color3.FromHexString("#F5C877");
 selectionRing.isPickable=false;
 selectionRing.setEnabled(false);
 const objects=new Map(),network=[],agents=[],effects=[],roadGhosts=[];let roadStart=null,roadEnd=null;let gridVisible=false,navOnly=false;
 function createBuildGrid(size){const lines=[];for(let i=0;i<=size;i++){lines.push([new B.Vector3(i-.5,.015,-.5),new B.Vector3(i-.5,.015,size-.5)]);lines.push([new B.Vector3(-.5,.015,i-.5),new B.Vector3(size-.5,.015,i-.5)]);}const grid=B.MeshBuilder.CreateLineSystem("build grid",{lines},scene);grid.color=B.Color3.FromHexString("#E6D4A4");grid.alpha=.38;grid.isPickable=false;grid.setEnabled(false);return grid;}let buildGrid=createBuildGrid(32),renderedTerritory=32;const originalColors=new Map(Object.values(M).filter(m=>m!==M.blue).map(m=>[m,m.diffuseColor.clone()]));
 const powerMat=mat("power network","#F2C44B");powerMat.emissiveColor=new B.Color3(.8,.48,.02);const coverageMat=mat("coverage","#6BC579");coverageMat.alpha=.45;const badLand=mat("pollution area","#C95A38");badLand.alpha=.29;const goodLand=mat("good land","#77B866");goodLand.alpha=.52;const midLand=mat("medium land","#D4B158");midLand.alpha=.52;const wallMats=["#B48253","#D3BA8E","#7D8B78","#A65D45","#B1A093","#806346"].map((c,i)=>mat("house wall "+i,c));const roofMats=["#634733","#934C3D","#536756","#77685B","#59463E","#906D43"].map((c,i)=>mat("roof "+i,c));const mills=[],smokes=[];const smokeMat=mat("chimney smoke","#796F62");smokeMat.alpha=.4;const sewageMat=mat("sewage network","#B79A78");sewageMat.emissiveColor=new B.Color3(.35,.19,.08);const wasteMat=mat("waste network","#B18BD5");wasteMat.emissiveColor=new B.Color3(.37,.14,.48);const unserved=mat("unserved","#CA563B");unserved.emissiveColor=new B.Color3(.5,.07,.02);const ghost=box("preview",.92,.035,.92,0,.025,0,M.blue,null,false);ghost.isVisible=false;ghost.material=mat("valid","#82C378");ghost.material.alpha=.65;let preview=null,previewOutline=null,previewArea=null;const ghostValid=mat("western ghost valid","#83DB72"),ghostInvalid=mat("western ghost invalid","#E36147");ghostValid.alpha=.67;ghostInvalid.alpha=.67;ghostValid.emissiveColor=new B.Color3(.14,.35,.07);ghostInvalid.emissiveColor=new B.Color3(.34,.08,.03);const previewMaterials=new Map();const grey=mat("planning neutral","#B8BEC1");grey.specularColor=B.Color3.Black();const greyOriginals=new Map();
 const roadSurfaces = new Map();
 const puddleMaterial=mat("water on packed dirt","#637477");
 puddleMaterial.alpha=0;
 puddleMaterial.specularColor.setAll(.54);
 puddleMaterial.specularPower=34;
 const roadDirections = [[0,1],[1,0],[0,-1],[-1,0]];
 function roadSurface(mask,avenue=false) {
   const cacheKey=mask+(avenue?16:0);if(roadSurfaces.has(cacheKey))return roadSurfaces.get(cacheKey);
   const texture = new B.DynamicTexture("frontier road "+mask,{width:128,height:128},scene,true);
   texture.hasAlpha=true;
   const ctx = texture.getContext(), center=64;
   const arms = roadDirections.filter((_,index)=>mask&(1<<index));
   const ends = arms.length?arms:[[0,1],[0,-1]];
   for(const [width,color] of [[113,"#936e4266"],[104,"#9c784aa8"],[93,"#a17e50"],[76,"#b18a57"]]){
     ctx.strokeStyle=color;
     ctx.fillStyle=color;
     ctx.lineWidth=avenue?Math.min(128,width+14):width;
     ctx.lineCap="round";
     for(const [x,z] of ends){
       ctx.beginPath();ctx.moveTo(center,center);ctx.lineTo(center+x*77,center-z*77);ctx.stroke();
     }
   }
   ctx.globalCompositeOperation="source-atop";
   for(let i=0;i<2100;i++){
     const x=roadNoise(i,1)*128,y=roadNoise(i,2)*128;
     ctx.fillStyle=i%5===0?"#ead3a667":"#442f2036";
     ctx.fillRect(x,y,1+roadNoise(i,3)*3,.8+roadNoise(i,4)*2);
   }
   for(const [x,z] of ends)for(const side of [-1,1]){
     ctx.strokeStyle="#60452466";
     ctx.lineWidth=3;
     const ox=z*side*24,oy=x*side*24;
     ctx.beginPath();ctx.moveTo(center+ox,center+oy);
     ctx.quadraticCurveTo(center+ox+x*32+z*2,center+oy-z*32+x*2,center+ox+x*77,center+oy-z*77);ctx.stroke();
   }
   texture.update();
   const surface = mat("road surface "+mask,"#FFFFFF");
   surface.diffuseTexture=texture;
   surface.useAlphaFromDiffuseTexture=true;
   surface.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
   surface.specularColor.setAll(.028);
   roadSurfaces.set(cacheKey,surface);
   return surface;
 }
 function roadNoise(index,channel) {
   const value = Math.sin(index*271.187+channel*97.47)*45149.03;
   return value-Math.floor(value);
 }
 function roadModel(tile,parent) {
   const mask = roadDirections.reduce((bits,[x,z],i)=>
     C.at(city,tile.x+x,tile.z+z)?.type==="road"?bits|(1<<i):bits,0);
   const road = B.MeshBuilder.CreateGround("continuous road",{width:1,height:1},scene);
   road.parent=parent;
   road.position.y=.009;
   road.material=roadSurface(mask,F.landUse(C,tile.x,tile.z)==="avenue");
   road.receiveShadows=true;
   road.isPickable=false;
   if((tile.x*3+tile.z)%5===0){
     const puddle=B.MeshBuilder.CreateDisc("road puddle",{radius:.17,tessellation:9},scene);
     puddle.parent=parent;
     puddle.position.set(.035,.013,.026);
     puddle.scaling.set(.82,1.7,1);
     puddle.rotation.x=Math.PI/2;
     puddle.material=puddleMaterial;
     puddle.isPickable=false;
   }
 }
 const oilGlow=mat("oil flame","#FEC581"), electricGlass=mat("powered window","#D9B873");
 const copper=mat("weathered copper","#96654C"), linen=mat("unbleached canvas","#BF9D68");
 const windProps=[];
 function installMillDrive(node) {
   const blade=new B.TransformNode("serra da oficina",scene);
   blade.parent=node;
   blade.position.set(.35,.51,.53);
   const disk=cyl("ferro da serra",.20,.026,0,0,0,M.metal,blade,12);
   disk.rotation.x=Math.PI/2;
   for(let i=0;i<12;i++){
     const angle=i*Math.PI/6;
     const tooth=box("dente da serra",.044,.038,.024,Math.sin(angle)*.10,Math.cos(angle)*.10,0,M.dark,blade,false);
     tooth.rotation.z=-angle;
   }
   box("bancada da serra",.39,.045,.26,.23,.43,.52,M.wood,node);
   box("suporte da serra",.048,.39,.054,.35,.224,.53,M.dark,node);
   mills.push(blade);
 }
 function model(tile,previewModel=false) {
   const asset=graphicsReady&&visual.nameFor(tile);
   const enhanced=asset?visual.spawn(asset,C.key(tile.x,tile.z),tile.x,tile.z,{preview:previewModel}):null;
   const node=enhanced||structure(tile);
   if(enhanced||tile.type==="school"||C.isHome(tile.type)||["farm","ranchfood","cemetery"].includes(tile.type)){
     const frontage=C.neighbors(tile.x,tile.z).find(([x,z])=>C.at(city,x,z)?.type==="road");
     if(frontage)node.rotation.y=Math.atan2(frontage[0]-tile.x,frontage[1]-tile.z);
   }
   if(Number.isInteger(tile.rotation))node.rotation.y=tile.rotation*Math.PI/2;
   if(tile.type==="mill")installMillDrive(node);
   const {type}=tile;
   if(type==="road")return node;
   if(["market","bakery","butcher","tailor","funeral","builders"].includes(type)){const v=C.variant(tile),trim=wallMats[v],roof=roofMats[v];box("business porch fascia",.82,.085,.10,0,.57,.49,trim,node);for(const x of [-.31,.31])box("business corner planter",.12,.12,.16,x,.08,.42,v%2?M.wood:M.rock,node);if(v%3===0){const canopy=box("business awning",.89,.055,.27,0,.59,.57,roof,node);canopy.rotation.x=.12;}else if(v%3===1){box("business upper facade",.51,.18,.08,0,.83,.30,trim,node);}else{for(const x of [-.32,.32])box("business porch post",.04,.48,.04,x,.27,.55,M.wood,node);}}
   if(["brickworks","quarry","workshop","textile"].includes(type)){const i=["brickworks","quarry","workshop","textile"].indexOf(type);if(i===0){cyl("brick kiln",.26,.74,.30,.40,-.26,M.rock,node,8);for(let j=0;j<4;j++)box("brick stack",.28,.06,.20,.28,.08+j*.06,.25,M.roof,node);}if(i===1){for(let j=0;j<5;j++)box("quarry stone",.18,.11+j*.04,.18,-.34+j*.15,.1,.30,M.rock,node);}if(i===2){for(let j=0;j<4;j++)box("wood planks",.42,.05,.14,.21,.08+j*.05,.30,M.light,node);box("workbench",.39,.07,.21,-.22,.32,.38,M.wood,node);}if(i===3){cyl("textile exhaust",.12,1.08,.30,.58,-.28,M.metal,node,8);for(let j=0;j<3;j++)cyl("fabric roll",.13,.22,-.25+j*.18,.16,.32,wallMats[j],node,8);}}
   if(["house","saloon","hotel","store","general","hall","sheriff","marshal","clinic","hospital","council","depot","fire","firecentral"].includes(type)){
     box("oil lamp bracket",.105,.025,.035,-.29,.48,.43,M.dark,node,false);
     box("oil lamp crown",.075,.027,.070,-.33,.49,.45,copper,node,false);
     box("oil lamp glass",.049,.078,.05,-.33,.44,.45,oilGlow,node,false);
   }
   if(type==="tower"||type==="reservoir"){
     const height=type==="tower"?1.73:1.94;
     for(const x of [-.09,.09])box("ladder upright",.024,height,.024,x,height/2,.43,M.dark,node,false);
     for(let y=.12;y<height;y+=.115)box("ladder rung",.186,.019,.021,0,y,.441,M.light,node,false);
   }
   if(type==="well"){
     box("spindle bar",.49,.035,.043,0,.54,0,M.dark,node,false);
     cyl("well bucket",.099,.091,.02,.27,.012,M.dark,node,7);
     box("bucket rope",.013,.224,.013,.02,.427,.012,linen,node,false);
   }
   if(type==="mill"||type==="depot"){
     for(let i=0;i<3;i++){
       const log=cyl("stacked timber",.085,.30,.34,.055+i*.075,.34,M.light,node,7);
       log.rotation.x=Math.PI/2;
       log.rotation.z=i===2?.09:0;
     }
   }
   if(C.catalog[type].supply&&tile.level>1){
     const tier=tile.level;node.scaling.y=1+(tier-1)*.16;
     if(type==="well"){
       cyl("improved well pump",.095,.48,.22,.30,.16,M.metal,node,10);box("pump handle",.23,.035,.04,.14,.52,.16,M.wood,node);
       if(tier===3){cyl("well auxiliary tank",.21,.32,-.29,.18,.27,M.wood,node,12);cyl("well tank band",.22,.035,-.29,.25,.27,M.metal,node,12);}
     }else{
       for(const x of [-.29,.29]){const brace=box("reinforced water tower brace",.045,.76,.045,x,.49,.31,M.wood,node);brace.rotation.z=x<0?.32:-.32;}
       cyl("additional water riser",.065,1.15,-.23,.59,.30,copper,node,10);
       if(tier===3){cyl("auxiliary pressure vessel",.23,.41,.27,.23,.22,M.wood,node,14);for(const y of [.12,.34])cyl("vessel iron hoop",.24,.035,.27,y,.22,M.metal,node,14);box("pressure valve",.13,.045,.10,.25,.48,.22,M.metal,node);}
     }
   }
   if(["wind","coal","steam","drain","treatment","dump","sorting"].includes(type)&&tile.level>1){
    node.scaling.y=1+(tile.level-1)*.12;
    if(["wind","coal","steam"].includes(type)){for(const x of [-.30,.30]){box("generator reinforcement",.06,.43,.06,x,.24,-.28,M.dark,node);cyl("insulator",.12,.11,x,.52,-.28,M.light,node,8);}if(tile.level===3)cyl("auxiliary generator",.24,.40,.28,.22,.22,M.metal,node,12);}
    else if(["drain","treatment"].includes(type)){for(const x of [-.27,.27]){cyl("additional treatment tank",.18,.25,x,.15,.25,M.metal,node,12);cyl("tank cap",.20,.035,x,.29,.25,M.wood,node,12);}if(tile.level===3)box("filter control enclosure",.25,.27,.21,0,.15,-.28,M.wood,node);}
    else {for(const x of [-.27,.27])box("collection crate",.22,.21,.23,x,.13,.26,M.wood,node);if(tile.level===3)box("sorting shelter",.66,.06,.36,0,.51,-.15,M.roof,node);}
   }
   if(["hall","council","marshal","firecentral"].includes(type)){
     const pole=box("flagpole",.023,.80,.025,.34,.74,.44,M.dark,node,false);
     const flag = B.MeshBuilder.CreatePlane("wind flag",{width:.25,height:.13,sideOrientation:B.Mesh.DOUBLESIDE},scene);
     flag.parent=node;flag.position.set(.46,pole.position.y+.26,.44);flag.material=linen;flag.isPickable=false;
     windProps.push(flag);
   }
   return node;
 }
 function refreshPoweredWindows(stats) {
   for(const [key,node] of objects){
     for(const mesh of node.getChildMeshes()){
       if(![M.window,electricGlass].includes(mesh.material))continue;
       mesh.material=stats.power.served[key]?electricGlass:M.window;
     }
   }
 }
 function structure(t){const p=new B.TransformNode(C.key(t.x,t.z),scene);p.position.set(t.x,0,t.z);
 if(["cottage","manor"].includes(t.type)){
 const large=t.type==="manor",H=(large?.91:.52)+(t.level-1)*.15,W=large?.78:.63;
 box("stone base",W+.09,.07,.69,0,.035,-.02,M.rock,p);box("painted timber",W,H,.60,0,.07+H/2,-.02,large?wallMats[1]:wallMats[4],p);
 for(let y=.13;y<H+.06;y+=.08)for(const z of [-.325,.285])box("home siding",W,.012,.012,0,y,z,M.light,p,false);
 for(const side of [-1,1]){const roof=box("residence roof",W*.60,.06,.76,side*W*.25,H+.14,-.02,large?roofMats[2]:roofMats[1],p);roof.rotation.z=-side*.45;}
 box("front door",.15,.30,.03,0,.22,.30,M.dark,p);for(const x of [-W*.33,W*.33])for(const y of large?[.35,.73]:[.34]){box("window frame",.15,.19,.035,x,y,.298,M.light,p);box("window glass",.10,.145,.035,x,y,.321,M.window,p,false);}
 box("veranda",W+.10,.06,.22,0,.08,.40,M.wood,p);for(const x of [-W*.47,W*.47])box("veranda post",.037,.42,.037,x,.30,.46,M.dark,p);box("awning",W+.13,.05,.28,0,.52,.42,M.roof,p);if(large||t.level>1)box("chimney",.12,.36,.12,.22,H+.12,-.18,M.rock,p);return p;}
 if(t.type==="farm"||t.type==="ranchfood"){
 box("agricultural lot",.93,.045,.93,0,.023,0,soilDark,p,false);for(const x of [-.43,.43]){for(const z of [-.42,0,.42])box("field post",.043,.22,.043,x,.12,z,M.dark,p);for(const y of [.09,.19])box("fence rail",.03,.033,.86,x,y,0,M.wood,p);}for(const z of [-.43,.43])box("fence end",.86,.033,.03,0,.19,z,M.wood,p);
 if(t.type==="farm"){for(let i=0;i<4;i++){const x=-.30+i*.20;box("cultivated row",.095,.04,.69,x,.05,0,M.sand,p,false);for(let j=0;j<5;j++){const z=-.28+j*.14;box("grain stalk",.018,.15,.018,x,.135,z,leaf,p,false);cyl("wheat head",.040,.08,x,.22,z,M.light,p,5);}}}
 else{for(const [i,x] of [-.20,.20].entries()){const z=i?.12:-.16;box("cattle torso",.19,.12,.29,x,.16,z,i?M.wood:M.light,p);box("cattle head",.12,.11,.10,x,.20,z+.19,M.light,p);for(const dx of [-.065,.065])for(const dz of [-.09,.09])box("cattle leg",.032,.11,.032,x+dx,.06,z+dz,M.dark,p);for(const dx of [-.07,.07])box("cattle horn",.055,.027,.027,x+dx,.25,z+.18,M.light,p);}box("feed trough",.24,.09,.13,0,.065,-.33,M.wood,p);}
 if(t.level>1)box("farm shelter",.30,.26,.28,-.26,.15,-.25,M.wood,p);return p;}
 if(t.type==="cemetery"){
 box("cemetery lawn",.93,.04,.93,0,.025,0,M.green,p,false);for(const x of [-.43,.43])for(const z of [-.43,0,.43])box("cemetery post",.045,.28,.045,x,.14,z,M.dark,p);for(const x of [-.43,.43])for(const y of [.10,.24])box("cemetery rail",.03,.035,.86,x,y,0,M.wood,p);
 box("central path",.15,.025,.86,0,.05,0,M.sand,p,false);const graves=Math.min(12,city.town?.life?.graves?.[C.key(t.x,t.z)]||0);
 for(let i=0;i<graves;i++){const x=i%2?.25:-.25,z=-.34+Math.floor(i/2)*.13;box("grave mound",.15,.035,.09,x,.07,z,M.sand,p,false);box("headstone",.095,.15,.035,x,.13,z-.055,M.rock,p);}
 for(const x of [-.11,.11])box("gatepost",.055,.42,.055,x,.21,.43,M.dark,p);box("gate lintel",.31,.045,.055,0,.43,.43,M.wood,p);return p;
 }
 if(t.type==="school"){
 const H=.67+(t.level-1)*.09;
 box("school stone foundation",.91,.08,.87,0,.04,-.035,M.rock,p);
 box("school painted walls",.76,H,.64,0,.08+H/2,-.045,wallMats[1],p);
 for(let y=.14;y<H+.05;y+=.075){
 for(const z of [-.371,.281])box("school clapboard",.76,.015,.013,0,y,z,M.light,p,false);
 for(const x of [-.386,.386])box("school siding",.014,.015,.64,x,y,-.045,M.light,p,false);}
 for(const x of [-.378,.378])for(const z of [-.366,.276])box("school corner post",.043,H,.043,x,.08+H/2,z,M.dark,p);
 for(const side of [-1,1]){const roof=box("school pitched roof",.48,.065,.79,side*.192,H+.16,-.045,roofMats[1],p);roof.rotation.z=-side*.47;for(let i=0;i<5;i++){const seam=box("school roof seam",.46,.018,.021,side*.192,H+.197,-.34+i*.143,M.dark,p,false);seam.rotation.z=-side*.47;}}
 box("school ridge",.045,.05,.80,0,H+.276,-.045,M.light,p);
 const frame=(x,y,z,rot=0)=>{const w=new B.TransformNode("school sash",scene);w.parent=p;w.position.set(x,y,z);w.rotation.y=rot;box("school window trim",.16,.25,.033,0,0,0,M.dark,w);box("school glass",.119,.205,.035,0,0,.021,M.window,w,false);box("sash vertical",.013,.21,.016,0,0,.045,M.light,w,false);box("sash horizontal",.126,.016,.016,0,0,.045,M.light,w,false);for(const side of [-1,1])box("school shutter",.048,.235,.028,side*.107,0,.005,roofMats[0],w);};
 for(const x of [-.25,.25]){frame(x,.43,.298);frame(x,.43,-.385,Math.PI);}
 for(const side of [-1,1])for(const z of [-.22,.08])frame(side*.40,.43,z,side*Math.PI/2);
 box("school door surround",.22,.39,.05,0,.275,.29,M.dark,p);box("school panel door",.165,.34,.055,0,.25,.32,M.wood,p);box("door inset",.105,.12,.018,0,.33,.357,M.window,p,false);
 box("school porch",.87,.07,.23,0,.105,.38,M.wood,p);for(let i=0;i<2;i++)box("school entry step",.28,.035,.085,0,.027+i*.035,.52-i*.065,M.light,p);
 for(const x of [-.36,.36])box("school veranda column",.043,.48,.043,x,.37,.45,M.dark,p);box("school veranda canopy",.9,.055,.26,0,.61,.39,M.roof,p);
 box("school sign board",.54,.13,.035,0,H+.025,.304,M.dark,p);const tex=new B.DynamicTexture("school sign",{width:256,height:64},scene,false);tex.drawText("ESCOLA",null,43,"bold 34px Arial","#F8DCAA","#4C3427",true);const sm=new B.StandardMaterial("school sign material",scene);sm.diffuseTexture=tex;sm.emissiveTexture=tex;sm.specularColor=B.Color3.Black();const sign=B.MeshBuilder.CreatePlane("signtext",{width:.51,height:.115},scene);sign.parent=p;sign.position.set(0,H+.025,.325);sign.rotation.y=Math.PI;sign.material=sm;sign.isPickable=false;
 const ty=H+.30;box("school belfry base",.29,.07,.28,0,ty,-.06,M.dark,p);for(const x of [-.105,.105])for(const z of [-.165,.045])box("school belfry pillar",.035,.25,.035,x,ty+.15,z,M.light,p);cyl("school bronze bell",.12,.12,0,ty+.12,-.06,copper,p,12);cyl("school bell rim",.15,.026,0,ty+.064,-.06,copper,p,12);box("school bell beam",.24,.04,.04,0,ty+.235,-.06,M.dark,p);
 const cap=B.MeshBuilder.CreateCylinder("school belfry roof",{diameterTop:0,diameterBottom:.39,height:.21,tessellation:4},scene);cap.parent=p;cap.position.set(0,ty+.36,-.06);cap.rotation.y=Math.PI/4;cap.material=roofMats[1];cap.isPickable=false;shadows.addShadowCaster(cap);
 if(t.level>1)box("school notice board",.20,.15,.025,-.29,.22,.334,M.wood,p);if(t.level===3)for(const x of [-.32,.32])box("school garden box",.17,.10,.12,x,.065,.47,M.wood,p);return p;
 }
 if(t.type==="road"){roadModel(t,p);return p;}
 if(t.type==="tower"){for(const x of [-.27,.27])for(const z of [-.27,.27])box("leg",.09,1.35,.09,x,.68,z,M.dark,p);for(const y of [.35,.9]){box("brace",.65,.065,.07,0,y,-.27,M.wood,p);box("brace",.65,.065,.07,0,y,.27,M.wood,p);}cyl("tank",.78,.63,0,1.55,0,M.wood,p,20);for(const y of [1.29,1.55,1.81])cyl("band",.80,.045,0,y,0,M.metal,p,20);cyl("cap",.85,.09,0,1.9,0,M.roof,p,20);cyl("pipe",.07,1.34,.20,.67,0,M.metal,p);return p;}
 if(t.type==="well"){cyl("stone well",.55,.24,0,.12,0,M.rock,p,16);cyl("water",.42,.03,0,.24,0,M.water,p,16);for(const x of [-.24,.24])box("well post",.06,.74,.06,x,.37,0,M.dark,p);box("well roof",.62,.08,.56,0,.77,0,M.roof,p);return p;}
 if(t.type==="reservoir"){for(const x of [-.3,.3])for(const z of [-.3,.3])box("support",.11,1.22,.11,x,.61,z,M.dark,p);cyl("large cistern",.89,.82,0,1.51,0,M.wood,p,24);for(const y of [1.16,1.5,1.84])cyl("iron hoop",.91,.045,0,y,0,M.metal,p,24);cyl("roof",.96,.09,0,1.97,0,M.roof,p,24);return p;}
 // Independent silhouettes and equipment for each sanitation facility.
 if(t.type==="drain"){box("drainage stone yard",.93,.055,.93,0,.028,0,M.rock,p,false);for(const x of [-.32,.32]){box("channel retaining wall",.13,.23,.83,x,.15,0,M.rock,p);box("wall coping",.16,.045,.86,x,.28,0,M.light,p);}box("open drainage channel",.47,.045,.81,0,.082,0,M.water,p,false);for(const z of [-.22,.18]){box("wood crossing",.76,.06,.15,0,.31,z,M.wood,p);for(let i=0;i<6;i++)box("crossing plank seam",.012,.012,.15,-.31+i*.124,.35,z,M.dark,p,false);}const out=cyl("iron outlet",.23,.28,0,.18,-.32,M.metal,p,12);out.rotation.x=Math.PI/2;const hole=cyl("outlet opening",.16,.025,0,.18,-.47,M.dark,p,12);hole.rotation.x=Math.PI/2;return p;}
 if(t.type==="treatment"){box("treatment masonry platform",.95,.07,.95,0,.035,0,M.rock,p,false);for(const x of [-.24,.24]){cyl("round settling basin",.44,.30,x,.19,.05,M.metal,p,20);cyl("basin liquid",.37,.025,x,.35,.05,M.water,p,20);cyl("filter hub",.07,.12,x,.40,.05,M.dark,p,10);box("settler bridge",.39,.035,.08,x,.39,.05,M.light,p);}box("pump building",.73,.45,.26,0,.29,-.31,wallMats[1],p);box("pump roof",.82,.075,.32,0,.56,-.31,roofMats[2],p);for(const x of [-.24,.24]){cyl("riser pipe",.055,.27,x,.46,-.12,M.metal,p);const pipe=cyl("feed pipe",.055,.22,x,.55,-.13,M.metal,p);pipe.rotation.x=Math.PI/2;}box("front control cabinet",.17,.27,.13,.34,.21,.36,M.dark,p);return p;}
 if(t.type==="dump"){box("disposal dirt lot",.93,.04,.93,0,.025,0,M.road,p,false);for(const x of [-.43,.43]){for(const z of [-.40,0,.40])box("fence post",.055,.32,.055,x,.16,z,M.wood,p);for(const y of [.13,.25])box("fence rail",.035,.045,.87,x,y,0,M.dark,p);}for(const x of [-.28,0,.28])box("rear fence post",.05,.30,.05,x,.15,-.42,M.wood,p);for(const y of [.13,.25])box("rear fence",.87,.05,.035,0,y,-.42,M.dark,p);for(let i=0;i<9;i++){const x=-.26+(i%3)*.25,z=-.22+Math.floor(i/3)*.21;const m=i%3===0?M.metal:i%3===1?M.dark:M.wood;const debris=box("discarded crate and scrap",.11+(i%2)*.06,.08+(i%4)*.04,.14,x,.10+(i%4)*.02,z,m,p);debris.rotation.y=i*.71;}for(const x of [-.18,.20])cyl("discarded barrel",.17,.24,x,.14,.30,M.wood,p,10);return p;}
 if(t.type==="sorting"){box("sorting foundation",.94,.06,.94,0,.03,0,M.rock,p);box("sorting rear wall",.84,.56,.07,0,.33,-.34,wallMats[2],p);for(const x of [-.37,.37])for(const z of [-.33,.32])box("sorting canopy pillar",.06,.65,.06,x,.36,z,M.dark,p);const roof=box("sorting open canopy",.93,.07,.77,0,.70,-.03,roofMats[2],p);roof.rotation.x=.11;for(let i=0;i<3;i++){const x=-.27+i*.27;box("material separation bin",.22,.22,.36,x,.15,.12,M.wood,p);box("sorted goods",.17,.045,.28,x,.27,.12,[M.metal,M.light,M.rock][i],p);box("bin cross brace",.23,.035,.02,x,.18,.31,M.dark,p);}box("sorting bench",.71,.09,.19,0,.35,-.19,M.light,p);return p;}
 if(t.type==="wind"){cyl("wind base",.22,1.4,0,.7,0,M.metal,p,8);const rotor=new B.TransformNode("wind rotor",scene);rotor.parent=p;rotor.position.set(0,1.45,.12);cyl("hub",.16,.15,0,0,0,M.wood,rotor,8).rotation.x=Math.PI/2;for(let i=0;i<8;i++){const a=i*Math.PI/4;const blade=box("wind blade",.13,.35,.035,Math.sin(a)*.28,Math.cos(a)*.28,0,M.light,rotor);blade.rotation.z=-a;}mills.push(rotor);return p;}
 // Separate industrial models: coal-fired plant, steam machinery hall, blacksmith workshop.
 if(t.type==="coal"){box("coal station foundation",.94,.065,.94,0,.033,0,M.rock,p);box("brick furnace hall",.62,.70,.66,-.11,.39,-.02,wallMats[3],p);for(let j=0;j<6;j++)box("brick course",.63,.012,.67,-.11,.12+j*.10,-.02,M.dark,p,false);for(const side of [-1,1]){const roof=box("coal gable roof",.39,.075,.73,-.11+side*.16,.80,-.02,M.dark,p);roof.rotation.z=-side*.48;}cyl("tall brick smokestack",.19,1.62,.32,.84,-.28,M.rock,p,12);for(const y of [.3,.75,1.2,1.65])cyl("chimney masonry ring",.21,.045,.32,y,-.28,M.dark,p,12);box("furnace mouth",.23,.28,.055,-.11,.26,.34,M.dark,p);box("coal bunker wall",.29,.17,.42,.29,.12,.16,M.wood,p);for(let i=0;i<7;i++){const lump=B.MeshBuilder.CreateSphere("coal lump",{diameter:.12+(i%3)*.02,segments:4},scene);lump.parent=p;lump.position.set(.20+(i%3)*.08,.21+Math.floor(i/3)*.027,-.01+Math.floor(i/3)*.15);lump.material=M.dark;lump.isPickable=false;}smokes.push({p,x:.32,z:-.28,y:1.69});return p;}
 if(t.type==="steam"){box("steam plant stone base",.94,.08,.94,0,.04,0,M.rock,p);box("engine shed",.46,.65,.77,-.20,.38,0,wallMats[1],p);for(const side of [-1,1]){const roof=box("engine shed roof",.29,.065,.84,-.20+side*.12,.75,0,roofMats[2],p);roof.rotation.z=-side*.40;}const boiler=cyl("horizontal riveted boiler",.37,.65,.20,.33,0,M.metal,p,20);boiler.rotation.x=Math.PI/2;for(const z of [-.26,0,.26]){const band=cyl("boiler iron band",.39,.04,.20,.33,z,M.dark,p,20);band.rotation.x=Math.PI/2;}const cap=cyl("boiler access plate",.23,.045,.20,.33,.34,M.dark,p,16);cap.rotation.x=Math.PI/2;cyl("steam exhaust",.12,.95,.20,.80,-.22,M.metal,p);cyl("exhaust cap",.17,.045,.20,1.30,-.22,M.dark,p);const wheel=cyl("engine flywheel",.30,.045,.39,.43,.16,M.dark,p,20);wheel.rotation.z=Math.PI/2;for(let i=0;i<6;i++){const a=i*Math.PI/3;const spoke=box("engine spoke",.025,.14,.024,.42,.43+Math.cos(a)*.065,.16+Math.sin(a)*.065,M.light,p);spoke.rotation.x=a;}smokes.push({p,x:.20,z:-.22,y:1.34});return p;}
 if(t.type==="forge"){box("smithy foundation",.94,.06,.94,0,.03,0,M.rock,p);box("smithy back wall",.85,.63,.07,0,.36,-.35,M.wood,p);box("smithy side wall",.07,.63,.72,-.39,.36,0,M.wood,p);for(const x of [-.39,.39])box("smithy porch post",.07,.75,.07,x,.40,.34,M.dark,p);for(const side of [-1,1]){const roof=box("smithy pitched roof",.52,.07,.85,side*.21,.78,0,roofMats[1],p);roof.rotation.z=-side*.42;}box("forge hearth",.34,.32,.34,-.20,.20,-.19,M.rock,p);box("forge coals",.23,.04,.23,-.20,.38,-.19,roofMats[1],p);cyl("short forge chimney",.13,.62,-.20,.72,-.19,M.metal,p);box("anvil pedestal",.13,.20,.15,.17,.15,.18,M.wood,p);box("anvil foot",.23,.055,.14,.17,.28,.18,M.dark,p);box("anvil face",.29,.07,.12,.17,.36,.18,M.metal,p);const horn=box("anvil horn",.11,.055,.07,.35,.36,.18,M.metal,p);horn.rotation.y=.10;box("smith work bench",.25,.29,.16,.27,.17,-.18,M.wood,p);smokes.push({p,x:-.20,z:-.19,y:1.06});return p;}
 if(t.type==="park"||t.type==="gazebo"){box("garden",.88,.04,.88,0,.02,0,M.green,p,false);for(const x of [-.29,.29]){box("bench",.2,.09,.42,x,.13,0,M.light,p);box("bench back",.045,.18,.42,x,.22,-.03,M.dark,p);}cyl("fountain basin",.34,.13,0,.11,0,M.rock,p,16);cyl("fountain water",.28,.03,0,.19,0,M.water,p,16);if(t.type==="gazebo"){for(const x of [-.3,.3])for(const z of [-.3,.3])box("gazebo post",.05,.7,.05,x,.4,z,M.dark,p);cyl("gazebo roof",.94,.15,0,.82,0,M.roof,p,8);}return p;}
 const frontage=C.neighbors(t.x,t.z).find(([x,z])=>C.at(city,x,z)?.type==="road");p.rotation.y=frontage?Math.atan2(frontage[0]-t.x,frontage[1]-t.z):0;const civic=["council","hall","marshal","sheriff","hospital","firecentral"].includes(t.type);const commercial=["store","general","saloon","hotel"].includes(t.type);
 if(t.type==="depot"){box("depot platform",.94,.07,.92,0,.035,0,M.rock,p);box("depot back wall",.86,.65,.08,0,.38,-.35,M.wood,p);for(const x of [-.38,.38])for(const z of [-.31,.34])box("depot upright",.07,.72,.07,x,.39,z,M.dark,p);const roof=box("warehouse roof",.97,.075,.89,0,.79,0,M.roof,p);roof.rotation.x=.13;for(let j=0;j<5;j++)box("stacked lumber",.43,.065,.21,-.19,.10+j*.07,.13,M.light,p);for(const x of [.17,.36]){box("supply crate",.17,.19,.21,x,.13,.20,M.wood,p);box("crate strap",.03,.20,.22,x,.13,.20,M.dark,p);}return p;}
 // Residential evolution: distinct silhouettes, stable coordinate-derived variant.
 if(C.isHome(t.type)){
 const v=C.variant(t),tier=t.level,wall=wallMats[v],roof=roofMats[v],trim=wallMats[1],timber=M.wood;
 const w=tier===1?.60+(v%3)*.055:tier===2?.72:.81,d=tier===1?.57:.72,H=tier===1?.47+(v%2)*.10:tier===2?.79:1.20;
 box("home stone footings",.94,.065,.94,0,.033,0,M.rock,p);box("home main volume",w,H,d,0,H/2+.075,-.025,wall,p);
 for(let j=0;j<Math.floor(H/.08);j++)box("weatherboard edge",w+.012,.011,d+.012,0,.11+j*.08,-.025,trim,p,false);
 for(const x of [-w/2,w/2])for(const z of [-d/2-.025,d/2-.025])box("corner post",.034,H+.02,.034,x,H/2+.075,z,trim,p);
 const pitch=v===2?.65:v===4?.29:.45,roofWidth=w*.62;
 for(const side of [-1,1]){const slope=box("residential roof",roofWidth,.055,d+.13,side*w*.25,H+.15,-.025,roof,p);slope.rotation.z=-side*pitch;for(let j=0;j<5;j++)box("roof standing seam",roofWidth,.014,.012,0,.033,-d*.45+j*d*.225,M.dark,slope,false);}
 const ridge=box("roof ridge",.065,.055,d+.15,0,H+.15+Math.sin(pitch)*roofWidth*.5,-.025,trim,p);
 for(const z of [-d/2-.025,d/2-.025]){const m=new B.Mesh("home gable",scene),vd=new B.VertexData();vd.positions=[-w/2,H+.075,z,w/2,H+.075,z,0,H+.15+Math.sin(pitch)*roofWidth*.5,z];vd.indices=[0,1,2,2,1,0];vd.normals=[0,0,1,0,0,1,0,0,1];vd.applyToMesh(m);m.material=wall;m.parent=p;m.isPickable=false;}
 const front=d/2-.025;
 function windowAt(x,y,z){box("window frame",.155,.185,.035,x,y,z,trim,p);box("window glass",.114,.139,.04,x,y,z+.021,M.window,p);box("window mullion",.012,.145,.046,x,y,z+.025,M.dark,p,false);box("window sill",.18,.028,.055,x,y-.097,z+.025,trim,p);}
 box("front door",.15,.29,.04,0,.22,front,M.dark,p);box("door inset",.108,.235,.045,0,.22,front+.022,timber,p);box("door handle",.018,.02,.025,.044,.23,front+.05,M.metal,p);
 for(const x of [-w*.29,w*.29])windowAt(x,.33,front+.012);
 for(const side of [-1,1]){box("side window frame",.03,.16,.17,side*(w/2+.013),.34,-.08,trim,p);box("side glass",.036,.115,.125,side*(w/2+.026),.34,-.08,M.window,p);}
 box("front step",.24,.055,.13,0,.055,front+.17,M.light,p);
 if(tier===1&&v%2===1){box("small lean-to",.20,.30,.36,w/2-.02,.19,-.09,timber,p);const a=box("lean-to roof",.27,.05,.43,w/2,.37,-.09,roof,p);a.rotation.z=-.28;}
 if(tier>=2||v%2===0){box("porch deck",.90,.065,.23,0,.075,front+.11,M.light,p);for(const x of [-.37,.37])box("porch column",.044,.43,.044,x,.31,front+.20,trim,p);const awning=box("porch awning",.93,.05,.27,0,.54,front+.11,roof,p);awning.rotation.x=.16;}
 if(tier>=2){for(const x of [-w*.28,w*.28])windowAt(x,H-.13,front+.016);box("floor cornice",w+.05,.043,d+.05,0,.61,-.025,trim,p);box("chimney",.12,.35,.12,-w*.28,H+.22,-.18,M.rock,p);}
 if(tier===3){box("upper veranda",.92,.055,.22,0,.80,front+.12,trim,p);for(let j=0;j<7;j++)box("veranda baluster",.022,.14,.024,-.39+j*.13,.90,front+.22,trim,p);box("balcony handrail",.85,.032,.045,0,.98,front+.22,M.dark,p);windowAt(0,1.05,front+.015);box("decorative eaves",w+.10,.055,d+.09,0,H+.09,-.025,trim,p);if(v%2===0){box("roof dormer",.23,.18,.20,0,H+.18,.16,wall,p);box("dormer cap",.27,.05,.25,0,H+.30,.16,roof,p);}else{box("bay window",.25,.32,.10,.22,.39,front+.055,trim,p);box("bay glass",.17,.23,.025,.22,.41,front+.12,M.window,p);}}
 if(tier>=2){for(const x of [-.37,.37]){box("planter box",.15,.09,.13,x,.07,.42,M.wood,p);const plant=B.MeshBuilder.CreateSphere("porch plant",{diameter:.12,segments:5},scene);plant.parent=p;plant.position.set(x,.16,.42);plant.material=leaf;plant.isPickable=false;}}
 return p;}
 const v=C.variant(t),house=C.isHome(t.type),H=house?.55+.20*(t.level-1)+(v%3)*.08:t.type==="mill"?.72:["saloon","hotel","hall","hospital","marshal","firecentral"].includes(t.type)?1.22:t.type==="store"?.87:1.02;const walls=house?wallMats[v]:t.type==="sheriff"?wallMats[1]:t.type==="clinic"?wallMats[4]:t.type==="fire"?wallMats[3]:t.type==="store"?wallMats[2]:M.wood;const roofMaterial=house?roofMats[v]:t.type==="saloon"?roofMats[1]:M.roof;const trim=house&&v%2===0?wallMats[1]:M.light;
 box("foundation",.94,.1,.91,0,.05,0,M.rock,p);box("walls",.76,H,.72,0,H/2+.07,0,walls,p);
 for(let j=0;j<Math.floor(H/.10);j++)box("siding",.77,.013,.73,0,.13+j*.10,0,house?walls:M.light,p,false);
 for(const side of [-1,1]){const roof=box("roof slope",.54,.065,.88,side*.22,H+.19,0,roofMaterial,p);roof.rotation.z=-side*.44;for(let i=0;i<5;i++){const rib=box("roof seam",.53,.023,.016,0,.043,-.36+i*.18,M.dark,roof,false);}}const ridge=box("ridge",.075,.065,.91,0,H+.315,0,M.dark,p);for(const z of [-.365,.365]){const gable=new B.Mesh("gable",scene);const vd=new B.VertexData();vd.positions=[-.38,H+.065,z,.38,H+.065,z,0,H+.285,z];vd.indices=[0,1,2,2,1,0];vd.normals=[0,0,1,0,0,1,0,0,1];vd.applyToMesh(gable);gable.material=walls;gable.parent=p;gable.isPickable=false;}
 box("door",.16,.35,.035,0,.24,.38,M.dark,p);for(const x of [-.24,.24]){box("window",.16,.18,.04,x,.44,.38,M.dark,p);box("glass",.115,.13,.045,x,.44,.40,M.window,p);box("frame",.025,.15,.05,x,.44,.425,M.dark,p);}
 box("porch",.82,.07,.19,0,.08,.46,M.light,p);for(const x of [-.34,.34]){box("corner trim",.055,H+.04,.055,x,H/2+.07,.36,M.dark,p);box("rear trim",.055,H+.04,.055,x,H/2+.07,-.36,M.dark,p);}
 for(const side of [-1,1]){box("side window",.035,.19,.18,side*.386,.44,0,M.dark,p);box("side glazing",.038,.135,.125,side*.407,.44,0,M.window,p);box("sill",.08,.035,.23,side*.41,.335,0,M.light,p);}
 box("chimney",.13,.39,.14,-.24,H+.27,-.21,M.rock,p);box("chimney cap",.17,.045,.18,-.24,H+.47,-.21,M.dark,p);
 if(C.isHome(t.type)&&v!==2){for(const x of [-.32,.32])box("porch pillar",.045,.53,.045,x,.35,.50,M.dark,p);box("porch awning",.86,.065,.29,0,.66,.46,M.roof,p);box("step",.28,.04,.12,0,.025,.60,M.light,p);}if(!C.isHome(t.type)){box("front sign",.82,.20,.06,0,H+.05,.40,M.dark,p);const tex=new B.DynamicTexture("sign",{width:256,height:64},scene,false);tex.drawText(C.catalog[t.type].name.toUpperCase(),null,42,"bold 25px Arial","#F8DCAA","#4C3427",true);const signmat=new B.StandardMaterial("signmat",scene);signmat.diffuseTexture=tex;signmat.emissiveTexture=tex;signmat.specularColor=B.Color3.Black();const sign=B.MeshBuilder.CreatePlane("signtext",{width:.76,height:.18},scene);sign.rotation.y=Math.PI;sign.position.set(0,H+.05,.435);sign.parent=p;sign.material=signmat;sign.isPickable=false;}
 if(house){if(v===1||v===4){box("side lean-to",.22,.35,.48,.34,.23,-.07,walls,p);box("lean-to roof",.26,.045,.55,.36,.43,-.07,roofMaterial,p);}if(v===2||v===5){box("front parapet",.78,.24,.05,0,H+.14,.38,walls,p);box("parapet trim",.81,.055,.07,0,H+.28,.40,M.dark,p);}if(v===3){for(const x of [-.27,.27])box("shutter",.07,.20,.03,x,.44,.435,roofMaterial,p);}if(t.level>1){box("upper balcony",.82,.07,.21,0,H-.17,.43,M.light,p);for(const x of [-.34,-.17,0,.17,.34])box("baluster",.025,.17,.026,x,H-.05,.52,M.dark,p);box("rail",.77,.035,.04,0,H+.04,.52,M.dark,p);}if(t.level===3)box("decorative cornice",.86,.07,.81,0,H-.03,0,M.light,p);}
 if(civic){box("civic porch",.95,.09,.25,0,.10,.46,M.rock,p);for(const x of [-.37,-.13,.13,.37]){box("column pedestal",.10,.07,.10,x,.18,.52,M.light,p);box("civic column",.055,H*.65,.055,x,.20+H*.325,.52,wallMats[1],p);box("column capital",.11,.05,.11,x,.20+H*.65,.52,M.light,p);}box("civic entablature",.98,.13,.31,0,.25+H*.65,.48,M.light,p);if(t.type==="council"||t.type==="hall"){if(t.type==="hall"){box("municipal annex",.23,.70,.74,-.36,.38,-.01,walls,p);box("annex roof",.28,.07,.81,-.36,.76,-.01,roofMaterial,p);for(const x of [-.25,.25]){box("municipal upper window",.16,.19,.045,x,H-.18,.40,M.dark,p);box("municipal upper glass",.12,.15,.05,x,H-.18,.43,M.window,p);}}box("clock tower",.29,.49,.28,0,H+.34,-.05,wallMats[1],p);box("tower trim",.34,.055,.34,0,H+.59,-.05,M.dark,p);const cup=B.MeshBuilder.CreateCylinder("cupola",{diameterTop:0,diameterBottom:.47,height:.27,tessellation:4},scene);cup.parent=p;cup.position.set(0,H+.74,-.05);cup.rotation.y=Math.PI/4;cup.material=roofMaterial;cup.isPickable=false;const clock=cyl("clock face",.16,.03,0,H+.39,.105,M.light,p,16);clock.rotation.x=Math.PI/2;box("clock hands",.012,.063,.012,0,H+.40,.126,M.dark,p);box("flagpole",.025,.28,.025,0,H+.99,-.05,M.metal,p);box("flag",.16,.10,.015,.08,H+1.08,-.05,roofMats[1],p);}}if(commercial){box("western false front",.86,.31,.075,0,H+.12,.39,walls,p);box("false front cornice",.92,.065,.10,0,H+.29,.43,M.light,p);for(const x of [-.37,.37])box("facade upright",.055,H,.07,x,H*.55,.42,trim,p);for(let i=0;i<8;i++)box("striped awning",.105,.05,.26,-.367+i*.105,.64,.53,i%2===0?roofMats[1]:wallMats[1],p);for(const x of [-.34,.34])box("awning support",.04,.52,.04,x,.33,.63,M.dark,p);if(t.type==="hotel"){for(const x of [-.24,0,.24]){box("hotel upper window",.12,.18,.045,x,H-.17,.44,M.dark,p);box("hotel glazing",.08,.12,.05,x,H-.17,.47,M.window,p);}box("hotel veranda",.92,.055,.27,0,H-.40,.52,M.light,p);for(let i=0;i<7;i++)box("veranda railing",.022,.16,.025,-.39+i*.13,H-.29,.63,M.dark,p);}}if(house){for(const x of [-.33,.33]){box("eave bracket",.05,.10,.08,x,H+.035,.40,trim,p);box("front window trim",.20,.035,.07,x*.73,.34,.43,trim,p);}if(v===0||v===3){const porch=box("veranda deck",.93,.055,.29,0,.075,.46,trim,p);for(let i=0;i<4;i++)box("veranda plank",.88,.012,.009,0,.11,.35+i*.07,M.dark,p,false);}if(v===4||t.level===3){box("bay window",.25,.28,.13,.19,.40,.43,walls,p);box("bay glass",.16,.18,.025,.19,.43,.51,M.window,p);box("bay roof",.29,.045,.18,.19,.57,.45,roofMaterial,p);}if(v===5){box("dormer",.21,.17,.23,0,H+.20,.16,walls,p);box("dormer cap",.26,.045,.27,0,H+.30,.16,roofMaterial,p);}}
 if(t.type==="clinic"||t.type==="hospital"){box("clinic cross vertical",.045,.18,.05,0,H-.12,.44,wallMats[3],p);box("clinic cross horizontal",.15,.045,.05,0,H-.12,.44,wallMats[3],p);}
 if(t.type==="fire"||t.type==="firecentral"){box("apparatus door",.36,.48,.045,0,.32,.43,M.dark,p);box("bell stand",.06,.36,.06,.27,H+.30,0,M.dark,p);cyl("bell",.14,.13,.27,H+.50,0,M.metal,p);}
 if(t.type==="mill"){smokes.push({p,x:.23,z:-.2,y:H+.46});box("log",.50,.14,.17,.1,.14,.56,M.dark,p);box("log",.50,.14,.17,.1,.30,.56,M.wood,p);cyl("chimney",.12,.48,.23,H+.21,-.2,M.metal,p);}
 if(t.type==="saloon"){for(const x of [-.35,.35])box("post",.05,.61,.05,x,.35,.5,M.dark,p);box("awning",.83,.075,.30,0,.67,.48,M.roof,p);}
 return p;}
 function restoreWorld(){for(const [m,original] of greyOriginals){if(!m.isDisposed())m.material=original;}greyOriginals.clear();}
 function tintWorld(){restoreWorld();if(!overlay&&workspace.index<0)return;const excluded=new Set([ghost,buildGrid,...network,...roadGhosts,...(preview?preview.getChildMeshes():[]),previewOutline,previewArea,selectionRing]);const types=C.categories[workspace.index]?.types||[];
 for(const [key, node] of objects)if(key===inspectionKey||types.includes(city.tiles[key]?.type)){
   for(const mesh of node.getChildMeshes())excluded.add(mesh);
 }
 for(const m of scene.meshes){if(m instanceof B.InstancedMesh||m.name==="flame"||m.name==="road puddle"||m.name==="continuous road"||m.name==="status icon"||excluded.has(m)||!m.material||m.isDisposed())continue;greyOriginals.set(m,m.material);m.material=grey;}}
 function clearNode(p){for(const m of p.getChildMeshes()){shadows.removeShadowCaster(m);if(m.name==="signtext"){m.material?.dispose(false,true);}m.dispose();}p.dispose();}
 const modelSignatures=new Map();
 function signature(tile) {
   return tile.type+":"+tile.level+":"+(tile.rotation??"auto")+":"+(tile.type==="cemetery"?Math.min(12,city.town?.life?.graves?.[C.key(tile.x,tile.z)]||0):0)+":"+C.neighbors(tile.x,tile.z).map(([x,z])=>C.at(city,x,z)?.type==="road"?1:0).join("");
 }
 function batchBuilding(node) {
   const groups=new Map(), casters=new Set(shadows.getShadowMap().renderList);
   node.computeWorldMatrix(true);
   for(const mesh of node.getChildMeshes(true)){
     if(mesh.name==="wind flag"||mesh.name==="signtext"||mesh.name==="road puddle"||!mesh.material||mesh.material.alpha<1)continue;
     const key=mesh.material.uniqueId+":"+casters.has(mesh)+":"+mesh.receiveShadows;
     if(!groups.has(key))groups.set(key,[]);
     groups.get(key).push(mesh);
   }
   for(const meshes of groups.values()){
     if(meshes.length<3)continue;
     const casts=casters.has(meshes[0]), receives=meshes[0].receiveShadows;
     for(const mesh of meshes){mesh.computeWorldMatrix(true);shadows.removeShadowCaster(mesh);}
     const combined=B.Mesh.MergeMeshes(meshes,true,true);
     if(!combined)continue;
     combined.name="building static";
     combined.setParent(node);
     combined.receiveShadows=receives;
     combined.isPickable=false;
     if(casts)shadows.addShadowCaster(combined);
   }
 }
 const worldGrass=[];
 function rebuild() {
   syncTerritory();if(graphicsReady)visual.coverGround(worldGrass.filter(p=>!C.at(city,Math.round(p.x),Math.round(p.z))&&!city.town?.construction?.plots?.[C.key(Math.round(p.x),Math.round(p.z))]));

   restoreWorld();
   for(const s of scenery)s.p.setEnabled(!C.at(city,s.x,s.z)&&!city.town?.construction?.plots?.[C.key(s.x,s.z)]);
   for(const [key,node] of objects){
     if(city.tiles[key]&&signature(city.tiles[key])===modelSignatures.get(key))continue;
     clearNode(node);
     objects.delete(key);
     modelSignatures.delete(key);
   }
   for(let i=mills.length-1;i>=0;i--)if(mills[i].isDisposed())mills.splice(i,1);
   for(let i=smokes.length-1;i>=0;i--)if(smokes[i].p.isDisposed())smokes.splice(i,1);
   for(let i=windProps.length-1;i>=0;i--)if(windProps[i].isDisposed())windProps.splice(i,1);
   for(const [key,tile] of Object.entries(city.tiles)){
     if(objects.has(key))continue;
     const node=model(tile);
     if(tile.type!=="road"&&!node.metadata?.graphicsAsset)batchBuilding(node);
     objects.set(key,node);
     modelSignatures.set(key,signature(tile));
     if(tile.type!=="road")for(const mesh of node.getChildMeshes())buildingMeshes.set(mesh,key);
   }
   refreshPoweredWindows(C.stats(city));
   rebuildNetwork();
   if(city.town)buildWorkforce();
   syncAgents();syncConstructionModels();tintWorld();
 }
 const constructionModels=new Map();
 function syncConstructionModels(){
 const plots=city.town?.construction?.plots||{};
 for(const [key,item] of constructionModels)if(!plots[key]||plots[key].stage!==item.stage){clearNode(item.node);constructionModels.delete(key);}
 for(const [key,p] of Object.entries(plots)){if(constructionModels.has(key))continue;const node=new B.TransformNode("worksite "+key,scene);node.position.set(p.x,0,p.z);box("graded earth",.94,.035,.94,0,.025,0,soilDark,node,false);
 for(const x of [-.43,.43])for(const z of [-.43,.43])box("survey stake",.035,.20,.035,x,.11,z,M.light,node);
 if(p.stage>=1){box("stone footing",.76,.10,.70,0,.085,0,M.rock,node);if(p.type==="road")box("graded roadway",.85,.035,.94,0,.15,0,M.road,node);}
 if(p.type!=="road"&&p.stage>=2){for(const x of [-.31,0,.31])for(const z of [-.28,.28])box("timber stud",.045,.58,.045,x,.39,z,M.wood,node);for(const z of [-.28,.28])box("top beam",.72,.05,.05,0,.70,z,M.dark,node);for(const side of [-1,1]){const brace=box("roof frame",.42,.04,.045,side*.18,.77,0,M.wood,node);brace.rotation.z=-side*.45;}}
 if(p.type!=="road"&&p.stage>=3){box("partially sided wall",.68,.39,.04,0,.32,-.28,M.light,node);for(const x of [-.32,.32])box("side wall",.04,.37,.56,x,.31,0,M.wood,node);const roof=box("roof under assembly",.40,.05,.66,-.18,.78,0,M.roof,node);roof.rotation.z=.45;}
 for(let i=0;i<3;i++)box("material stack",.22,.04,.10,.25,.05+i*.045,.36,M.light,node);
 constructionModels.set(key,{node,stage:p.stage});}
 }
 const cityBadges=new Map(),statusMaterials=new Map();function statusBadge(t,n){let m=statusMaterials.get(n);if(!m){const tex=new B.DynamicTexture("status "+n,{width:128,height:128},scene,false);const ctx=tex.getContext();ctx.clearRect(0,0,128,128);ctx.font="96px Noto Color Emoji, Apple Color Emoji, Segoe UI Emoji, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(WEST_ICONS[n],64,64);tex.update();tex.hasAlpha=true;m=new B.StandardMaterial("status "+n,scene);m.diffuseTexture=tex;m.emissiveTexture=tex;m.useAlphaFromDiffuseTexture=true;m.disableLighting=true;m.backFaceCulling=false;statusMaterials.set(n,m);}const p=B.MeshBuilder.CreatePlane("status icon",{size:.34},scene);p.position.set(t.x,1.8+(t.level-1)*.25,t.z);p.billboardMode=B.Mesh.BILLBOARDMODE_ALL;p.material=m;p.isPickable=false;return p;}
 function refreshCityBadges(st) {
   const wanted = new Map();
   if (started && !overlay && !mode) {
     for (const tile of Object.values(city.tiles)) {
       if (!C.isHome(tile.type)) continue;
       const key = C.key(tile.x,tile.z);
       const problem = !st.water.served[key] ? "water" : !st.power.served[key] ? "power" : null;
       const symbol = problem || (C.canUpgrade(city,tile.x,tile.z,st) ? "upgrade" : null);
       if (symbol) wanted.set(key,{tile,symbol});
       if (wanted.size===24) break;
     }
   }
   for (const [key,badge] of cityBadges) {
     if (wanted.get(key)?.symbol === badge.symbol && wanted.get(key).tile.level === badge.level) continue;
     badge.mesh.dispose();
     cityBadges.delete(key);
   }
   for (const [key,{tile,symbol}] of wanted) {
     if (!cityBadges.has(key)) cityBadges.set(key,{symbol,level:tile.level,mesh:statusBadge(tile,symbol)});
   }
 }
 const waterPulses=[],upgradeMotion=new Map();
 let waterSegmentsData=[],automaticWater=false;
 const utilityKeys={water:"supply",power:"energy",sewage:"sewageSupply",waste:"wasteSupply"};
 const utilityLayer=type=>Object.keys(utilityKeys).find(k=>C.catalog[type]?.[utilityKeys[k]]);
 const pipeDark=mat("buried water main","#245476"),pipeBlue=mat("water network active","#298fc5"),flowGlow=mat("moving water","#c1f8ff");
 pipeBlue.emissiveColor.set(.02,.25,.48);flowGlow.emissiveColor.set(.3,.9,1);flowGlow.disableLighting=true;
 function buildWaterOverlay(st,show){
   const u=st[layer],sourceKey=utilityKeys[layer],activeMat=layer==="water"?pipeBlue:layer==="power"?powerMat:layer==="sewage"?sewageMat:wasteMat,roadKeys=new Set(u.lines),edges=new Map(),flows=C.utilityFlow(city,u,layer==="sewage"||layer==="waste");
   const edgeKey=(a,b)=>[a,b].sort().join("|");
   for(const k of roadKeys){const r=city.tiles[k];if(!r)continue;for(const [x,z] of C.neighbors(r.x,r.z)){const n=C.key(x,z);if(roadKeys.has(n)||u.connectedSources[n]||u.served[n])edges.set(edgeKey(k,n),{from:k,to:n,amount:0});}}
   for(const flow of flows){const id=edgeKey(flow.from,flow.to);edges.set(id,{...flow,amount:(edges.get(id)?.amount||0)+flow.amount});}
   const points=[];
   for(const edge of edges.values()){
     const a=city.tiles[edge.from],b=city.tiles[edge.to];if(!a||!b)continue;
     const dx=b.x-a.x,dz=b.z-a.z;
     show(box("water main in road",dx?.99:.075,.018,dz?.99:.075,(a.x+b.x)/2,.025,(a.z+b.z)/2,edge.amount?activeMat:pipeDark,null,false));
     points.push({...edge,x:a.x,z:a.z,dx,dz});
   }
   waterSegmentsData=points;
   for(const [i,edge] of flows.slice().sort((a,b)=>b.amount-a.amount||a.from.localeCompare(b.from)).slice(0,96).entries()){
     const a=city.tiles[edge.from],b=city.tiles[edge.to];if(!a||!b)continue;
     const dx=b.x-a.x,dz=b.z-a.z,pulse=box("directional water pulse",dx?.18:.04,.014,dz?.18:.04,a.x,.041,a.z,layer==="water"?flowGlow:activeMat,null,false);
     show(pulse);waterPulses.push({pulse,a,dx,dz,phase:(i*.217)%1,amount:edge.amount});
   }
   for(const tile of Object.values(city.tiles)){const key=C.key(tile.x,tile.z),c=C.catalog[tile.type];if(c[sourceKey]||c[layer==="power"?"power":"water"])show(statusBadge(tile,c[sourceKey]?u.connectedSources[key]?layer:"alert":u.served[key]?layer:"alert"));}
 }
 function animateInfrastructure(dt){
   for(const item of waterPulses){item.phase=(item.phase+dt*(.35+Math.min(.5,item.amount*.025)))%1;item.pulse.position.x=item.a.x+item.dx*item.phase;item.pulse.position.z=item.a.z+item.dz*item.phase;}
   for(const [key,a] of upgradeMotion){if(a.node.isDisposed()){upgradeMotion.delete(key);continue;}a.time=Math.min(1,a.time+dt/.85);a.node.scaling.y=a.target*(.78+.22*(1-Math.pow(1-a.time,3)));if(a.time===1)upgradeMotion.delete(key);}
 }
 function rebuildNetwork(){restoreWorld();while(network.length)network.pop().dispose();waterPulses.length=0;waterSegmentsData=[];if(!overlay)return;const st=C.stats(city);const show=m=>{m.renderingGroupId=2;network.push(m);};
 if(Object.hasOwn(utilityKeys,layer)){buildWaterOverlay(st,show);}
 else {for(const t of Object.values(city.tiles)){const c=C.catalog[t.type],k=C.key(t.x,t.z),radius=layer==="pollution"?c.pollution:c.service===layer?c.range:0;if(radius&&(layer==="pollution"||C.adjacentRoad(city,t.x,t.z)&&(!c.water||st.water.served[k])&&(!c.power||st.power.served[k]))){const m=B.MeshBuilder.CreateDisc("area",{radius,tessellation:48,sideOrientation:B.Mesh.DOUBLESIDE},scene);m.rotation.x=Math.PI/2;m.position.set(t.x,.09,t.z);m.material=layer==="pollution"?badLand:coverageMat;m.isPickable=false;show(m);}if(C.isHome(t.type)){let m=layer==="pollution"?(st.pollution[k]>0?unserved:coverageMat):layer==="value"?(st.landValue[k]>=75?goodLand:st.landValue[k]>=45?midLand:badLand):(st.local[layer][k]?coverageMat:unserved);show(statusBadge(t,m===unserved||m===badLand?"alert":m===midLand?"happy":"confirm"));if(layer==="value")show(box("land value",.9,.025,.9,t.x,.10,t.z,m,null,false));}}}}
 function makeCitizen(person,road) {
   const p=new B.TransformNode("citizen "+person.id,scene);
   const scale=person.age==="criança"?.68:person.age==="idoso"?.94:1+(person.variant%5-2)*.031;
   p.scaling.setAll(scale);
   p.position.set(road.x,.04,road.z);
   const cloth=wardrobe[person.variant%wardrobe.length], skin=complexions[person.variant%complexions.length];
   const torso=box("torso",.126,.179,.087,0,.225,0,cloth,p,true);
   const skirt=person.gender==="F"?B.MeshBuilder.CreateCylinder("skirt",{diameterTop:.085,diameterBottom:.149,height:.15,tessellation:7},scene):null;
   if(skirt){skirt.parent=p;skirt.position.y=.15;skirt.material=cloth;skirt.isPickable=false;shadows.addShadowCaster(skirt);}
   cyl("head",.105,.10,0,.365,0,skin,p,8);
   const hat=person.age==="criança"?null:cyl("hat",.172,.024,0,.425,0,M.dark,p,9);
   if(hat)cyl("crown",.107,.055,0,.457,0,M.dark,p,8);
   const legs=[-.04,.04].map(x=>box("boot",.041,.143,.059,x,.072,.015,M.dark,p,false));
   const arms=[-.075,.075].map(x=>box("sleeve",.037,.123,.037,x,.2,0,cloth,p,false));
   const badge=box("duty marker",.026,.03,.012,.032,.261,.05,M.light,p,false);
   badge.setEnabled(false);
   const hammer=new B.TransformNode("construction hammer",scene);hammer.parent=arms[1];hammer.position.set(0,-.09,.018);box("hammer handle",.018,.12,.018,0,0,0,M.wood,hammer,false);box("hammer head",.075,.035,.035,0,.06,0,M.metal,hammer,false);hammer.setEnabled(false);
   return {p,person,hammer,modelAge:person.age,torso,skirt,cloth,arms,legs,hat,badge,x:road.x,z:road.z,path:[],goal:null,phase:0,distanceTravelled:0,routeChanges:0,blocked:false,nextStrollAt:0,retryAt:0};
 }

 function syncAgents() {
   if(!workforce)return;
   const connected=residents.filter(p=>{const home=city.tiles[p.home];return home&&C.adjacentRoad(city,home.x,home.z);});
   // Round-robin across households so the visual budget does not consist only of workers.
   const families=new Map();for(const person of connected){if(!families.has(person.home))families.set(person.home,[]);families.get(person.home).push(person);}
   const spread=[];for(let slot=0;slot<36;slot++)for(const family of families.values())if(family[slot])spread.push(family[slot]);
   const workers=spread.filter(p=>city.town.hires[p.id]),students=spread.filter(p=>p.age==="criança"),others=spread.filter(p=>!city.town.hires[p.id]&&p.age!=="criança");
   const urgentIds=new Set(city.town.events.filter(e=>["travel","work"].includes(e.status)).flatMap(e=>[e.team,e.patient]));
   const urgent=connected.filter(p=>urgentIds.has(p.id));
   const constructionIds=new Set(Object.values(city.town.construction?.plots||{}).flatMap(p=>p.workers));const builders=connected.filter(p=>constructionIds.has(p.id));
   const visible=[...new Map([...urgent,...builders,...workers.slice(0,12),...students.slice(0,8),...others.slice(0,4),...workers.slice(12),...students.slice(8),...others.slice(4)].map(p=>[p.id,p])).values()].slice(0,24);
   const ids=new Set(visible.map(person=>person.id));
   for(let index=agents.length-1;index>=0;index--){
     const agent=agents[index];
     if(ids.has(agent.person.id)&&connected.find(p=>p.id===agent.person.id)?.age===agent.modelAge&&C.at(city,agent.x,agent.z)?.type==="road"){agent.person=connected.find(p=>p.id===agent.person.id)||agent.person;continue;}
     clearNode(agent.p);
     agents.splice(index,1);
   }
   const active=new Set(agents.map(agent=>agent.person.id));
   for(const person of visible){
     const home=city.tiles[person.home];
     const [x,z]=C.neighbors(home.x,home.z).find(([x,z])=>C.at(city,x,z)?.type==="road");
     if(!active.has(person.id))agents.push(makeCitizen(person,C.at(city,x,z)));
   }
   updateDestinations();
 }
 function updateDestinations() {
   if(!world||!workforce)return;
   const day=W.calendar(world.elapsed);
   const parks=Object.values(city.tiles).filter(tile=>C.catalog[tile.type].service==="amenity").map(tile=>C.key(tile.x,tile.z));
   for(const agent of agents){
     const {person}=agent, workplace=city.town.hires[person.id], site=workforce.sites.get(workplace);
     const incident=city.town.events.find(event=>event.team===person.id&&["travel","work"].includes(event.status));
     const school=schooling?.assignments.get(person.id),study=F.schoolRoutine(person,school,day);
     const baseState=study||F.routine(person,site,day);
     const patient=city.town.events.find(e=>e.type==="illness"&&e.patient===person.id&&["travel","work"].includes(e.status));
     const project=Object.values(city.town.construction?.plots||{}).find(p=>p.workers.includes(person.id));
     const state=incident?"Em emergência":patient?"Em atendimento":project&&baseState==="Trabalhando"?"Construindo":baseState==="Trabalhando"&&["sheriff","marshal"].includes(site?.tile.type)?"Patrulhando":baseState;
     agent.incident=incident;agent.patient=patient;
     const duty=incident||state==="A caminho"||state==="Trabalhando"||state==="Em pausa"||state==="Patrulhando"||state==="Construindo";
     const goal=incident?(incident.leg==="return"?incident.site:incident.key):patient?(patient.leg==="return"?patient.site:patient.key):state==="Patrulhando"?"leisure":state==="Construindo"?C.key(project.x,project.z):duty?workplace:state==="Estudando"||state==="A caminho da escola"?school:state==="Em lazer"?"leisure":person.home;
     const type=site?.tile.type;
     const role=C.catalog[type]?.service||C.categories.find(cat=>cat.types.includes(type))?.id;
     const cloth=duty?(uniformsByRole[type]||uniformsByRole[role]||agent.cloth):agent.cloth;
     agent.torso.material=cloth;
     for(const arm of agent.arms)arm.material=cloth;
     if(agent.skirt)agent.skirt.material=cloth;
     agent.badge.setEnabled(!!duty&&["security","fire","health"].includes(role));
     const changed=agent.state!==state,oldGoal=agent.goal;agent.state=state;
     const now=performance.now();
     const validPath=agent.path.length>0&&agent.path.every(p=>C.at(city,p.x,p.z)?.type==="road");
     if(state==="Em lazer"||state==="Patrulhando"){

       // A resident's completed stroll never invalidates anyone else's path.
       if(!changed&&oldGoal==="leisure"&&validPath)continue;
       if(!changed&&!routesDirty&&!agent.path.length&&now<agent.nextStrollAt)continue;
       agent.goal="leisure";agent.strollSequence=(agent.strollSequence??0)+1;
       const origin=C.key(agent.x,agent.z);
       agent.path=F.leisurePath(city,C,origin,person.variant,agent.strollSequence,state==="Patrulhando"?[]:parks);
       agent.routeChanges++;
       agent.blocked=agent.path.length<2;
       if(agent.blocked){agent.path=[];agent.nextStrollAt=now+5000;record("npc-route-blocked",{id:person.id,from:origin,to:"leisure"});}
       else {agent.nextStrollAt=0;record("npc-leisure-route",{id:person.id,from:origin,steps:agent.path.length});}
       continue;
     }
     const target=city.tiles[goal]||city.town.construction?.plots?.[goal];
     const end=agent.path.at(-1);
     if(oldGoal===goal&&validPath&&target&&Math.abs(end.x-target.x)+Math.abs(end.z-target.z)===1)continue;
     if(oldGoal===goal&&!agent.path.length&&!changed&&!routesDirty&&(!agent.blocked||now<agent.retryAt))continue;
     agent.goal=goal;
     const origin=C.key(agent.x,agent.z);
     // Routes originate at the occupied road cell, and are preserved across unrelated updates.
     agent.path=F.route(city,C,origin,goal,{startOnRoad:true});
     agent.routeChanges++;
     agent.blocked=!agent.path.length;
     if(agent.blocked){agent.retryAt=now+5000;if(target)record("npc-route-blocked",{id:person.id,from:origin,to:goal});}
   }
   routesDirty=false;
 }
 function animateAgents(dt) {
   for(const agent of agents){
     const event=agent.incident||agent.patient;
     if(event&&event.status==="travel"&&event.type!=="theft"){agent.p.setEnabled(false);continue;}
     if(agent.patient){agent.p.setEnabled(false);continue;}
     const next=agent.path[0];
     if(!next){

       const workplace=city.tiles[city.town.hires[agent.person.id]];
       const outdoor=workplace&&["farm","ranchfood","cemetery","mill","forge","tower","well","reservoir","wind","coal","steam","drain","dump","sorting","depot"].includes(workplace.type);
       // Indoor staff are inside their establishment, not standing indefinitely in the street.
       const indoors=["Dormindo","Em casa","Estudando","Em pausa","Retornando"].includes(agent.state)||(agent.state==="Trabalhando"&&!outdoor);
       agent.p.setEnabled(!agent.blocked&&!indoors);
       const work=agent.state==="Trabalhando"||agent.state==="Construindo"||agent.incident?.status==="work";
       agent.hammer.setEnabled(agent.state==="Construindo"&&!agent.blocked);if(agent.state==="Construindo"){const p=city.town.construction?.plots?.[agent.goal];if(p)agent.p.rotation.y=Math.atan2(p.x-agent.p.position.x,p.z-agent.p.position.z);}
       for(const [i,arm] of agent.arms.entries())arm.rotation.x=work?.64*Math.sin(performance.now()/185+i):0;
       for(const leg of agent.legs)leg.rotation.x=0;
       continue;
     }
     if(C.at(city,next.x,next.z)?.type!=="road"){agent.path=[];agent.blocked=true;agent.retryAt=0;agent.nextStrollAt=0;continue;}
     agent.p.setEnabled(true);agent.hammer.setEnabled(false);
     const lane=(agent.person.variant%5-2)*.035;
     const dx=next.x+lane-agent.p.position.x,dz=next.z-lane-agent.p.position.z;
     const distance=Math.hypot(dx,dz);
     if(distance<.025){agent.x=next.x;agent.z=next.z;agent.path.shift();if(!agent.path.length&&agent.goal==="leisure")agent.nextStrollAt=performance.now()+900+(agent.person.variant%5)*240;continue;}
     const step=Math.min((agent.state==="Em emergência"?1.35:.76)*dt*(fastForward?4:1),distance);
     agent.p.rotation.y=Math.atan2(dx,dz);
     agent.p.position.x+=step*dx/distance;
     agent.p.position.z+=step*dz/distance;
     agent.distanceTravelled+=step;
     agent.phase+=dt*13;
     const movement=Math.sin(agent.phase)*.55;
     agent.legs[0].rotation.x=movement;
     agent.legs[1].rotation.x=-movement;
     agent.arms[0].rotation.x=-movement*.8;
     agent.arms[1].rotation.x=movement*.8;
   }
 }
 const airbornePool=[];
 function emitAirborne(material,x,y,z,lifetime,diameter) {
   let particle=airbornePool.pop();
   if(!particle){
     particle=B.MeshBuilder.CreateSphere("airborne particle",{diameter:1,segments:4},scene);
     particle.isPickable=false;
   }
   particle.material=material;
   particle.position.set(x,y,z);
   particle.scaling.setAll(diameter);
   particle.setEnabled(true);
   effects.push({p:particle,left:lifetime});
 }
 function dust(x,z){
   const limit=Math.min(9,particleBudget()-effects.length)*(1-lighting.wet);
   for(let i=0;i<limit;i++)emitAirborne(M.dust,x+(random()-.5)*.65,.08,z+(random()-.5)*.65,
     .5+random()*.35,.035+random()*.06);
 }
 function save(){try{if(world)world.stamp=Math.max(world.stamp,Date.now());localStorage.setItem(storage,JSON.stringify(city));record("save");return true;}catch(e){record("save-error",{message:String(e)});notify("Falha ao salvar");return false;}}
 const WEST_ICONS=Object.freeze({"money":"🪙","people":"👥","happy":"😊","materials":"🪵","level":"🏅","roads":"🛤️","homes":"🏠","commerce":"🏪","industry":"🏭","water":"💧","power":"⚡","sewage":"🚰","waste":"🗑️","fire":"🚒","security":"⭐","health":"🩺","government":"🏛️","amenity":"🌳","education":"📚","food":"🍞","funeral":"🕯️","construct":"🔨","remove":"⛏️","move":"🧭","confirm":"✅","cancel":"❌","lock":"🔒","upgrade":"⬆️","settings":"⚙️","zoomIn":"🔍","zoomOut":"🔎","rotate":"🔄","left":"◀️","right":"▶️","save":"💾","night":"🌙","download":"📥","alert":"⚠️","pollution":"🌫️","value":"💰","services":"🗺️","unlocked":"🔓","production":"🛠️","diagnostics":"📋","install":"📦","checkUpdate":"🔃","queue":"⏳","satisfied":"🟢","invalid":"🔴"});let rasterAtlas=null;function icon(n){if(!Object.hasOwn(WEST_ICONS,n))throw Error("Unknown icon "+n);const source=$("rasterIcons");if(source)rasterAtlas??=JSON.parse(source.textContent);const png=rasterAtlas?.[n];return png?'<img class="wicon" data-icon="'+n+'" alt="" aria-hidden="true" src="'+png+'">':'<span class="wicon emoji-icon" data-icon="'+n+'" aria-hidden="true">'+WEST_ICONS[n]+'</span>';}
 document.addEventListener("selectstart",e=>{if(!e.target.closest?.("input,textarea,[contenteditable=true]"))e.preventDefault();},true);document.addEventListener("contextmenu",e=>{if(!e.target.closest?.("input,textarea,[contenteditable=true]"))e.preventDefault();},true);document.addEventListener("dragstart",e=>{if(!e.target.closest?.("input,textarea,[contenteditable=true]"))e.preventDefault();},true);document.addEventListener("selectionchange",()=>{if(document.activeElement?.matches("input,textarea,[contenteditable=true]"))return;const s=window.getSelection();if(s&&!s.isCollapsed)s.removeAllRanges();});
 function iconButton(id,n,label){const b=$(id);b.innerHTML=icon(n)+(label?'<span>'+label+'</span>':"");const names={settings:"Configurações",zoomIn:"Aproximar",zoomOut:"Afastar",rotate:"Girar câmera",catPrev:"Categoria anterior",catNext:"Próxima categoria",catClose:"Fechar catálogo",cancel:"Cancelar construção",confirm:"Confirmar construção"};b.setAttribute("aria-label",label||names[id]||id);}
 function stat(id,n,label,value){$(id).innerHTML=icon(n)+'<span><small>'+label+'</small><b>'+value+'</b></span>';}
 function refresh(){const st=C.stats(city);$("cityName").textContent=city.name;stat("money","money","Dinheiro",city.cash.toLocaleString("pt-BR"));stat("people","people","Moradores",st.pop);stat("happy","happy","Felicidade",st.satisfaction+"%");stat("wood","materials","Materiais",city.wood+"/"+st.storage);refreshWorkspace(st);refreshInspection(st);updateCards();const tasks=["No HUB, abra Estradas e escolha Traçar. Arraste do início ao fim e confirme.","Posicione uma residência junto à estrada.","Instale uma torre de água ao lado da mesma rede.","Construa uma serraria longe das moradias.","Selecione a serraria para produzir; melhore residências com madeira."];let tip=tasks[Math.min(city.step,4)];if(city.step>=3&&st.power.coverage<100)tip="Construa um gerador eólico ou usina a carvão.";else if(city.step>=4&&Object.values(st.pollution).some(x=>x>=15))tip="Moradores reclamam da poluição. Abra Indústria para localizar o impacto.";else if(city.step>=4&&!Object.keys(st.local.security).length)tip="Construa uma delegacia de xerife.";else if(city.step>=4&&st.satisfaction<95)tip="Veja Saúde, Bombeiros e Valor no mapa de serviços.";$("tutorial").innerHTML="<strong>"+icon("alert")+" Guia do pioneiro</strong>"+tip;
 const label={water:"Água",power:"Energia",sewage:"Esgoto",waste:"Resíduos",pollution:"Poluição",security:"Segurança",health:"Saúde",fire:"Bombeiros",amenity:"Praças",value:"Valor imobiliário"}[layer];let detail="";if(["water","power","sewage","waste"].includes(layer)){const u=st[layer],max=Math.max(1,u.capacity,u.demand);detail="<div class='capacityrow'>Capacidade <b>"+u.capacity+"</b><div class='meter'><i style='background:#91c66b;width:"+100*u.capacity/max+"%'></i></div></div><div class='capacityrow'>Demanda <b>"+u.demand+"</b><div class='meter'><i style='width:"+100*u.demand/max+"%'></i></div></div><div class='tip'>Cobertura: "+u.coverage+"% • atendido "+u.supplied+"</div>";}else if(layer==="pollution")detail=Object.values(st.pollution).filter(x=>x>0).length+" residências afetadas";else if(layer==="value")detail="Verde: alto · amarelo: médio · vermelho: baixo";else detail=Object.keys(st.local[layer]).length+" residências atendidas";$("waterPanel").innerHTML="<strong>"+icon(layer)+" "+label+"</strong><div>"+detail+"</div>";}
 // Original synthetic water ambience, no third-party sound samples.
 const waterSound=(()=>{
 let ctx=null,master=null,buses={},target=0,nextMusic=0,nextAmbience=0,step=0,notes=0;
 const defaults={music:.38,ambient:.25,effects:.35,water:.22};
 const vol=k=>{const v=city.audio?.[k];return Number.isFinite(v)?Math.max(0,Math.min(1,v)):defaults[k];};
 const chords=[[55,59,62,67],[52,55,59,64],[48,52,55,60],[50,54,57,62],[55,59,62,67],[47,50,54,59],[48,52,55,60],[50,54,57,62]];
 function unlock(){if(ctx){if(ctx.state==="suspended")ctx.resume().catch(()=>{});return;}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{ctx=new AC();master=ctx.createGain();master.gain.value=.65;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;master.connect(comp);comp.connect(ctx.destination);for(const k of ["music","ambient","effects"]){const bus=ctx.createGain();bus.gain.value=0;bus.connect(master);buses[k]=bus;}ctx.resume().catch(()=>{});}catch(e){record("audio-error",{message:String(e)});}}
 function tone(midi,at,amp,length,bus,kind="pluck"){
 if(!ctx||!buses[bus]||amp<=0)return;const hz=440*Math.pow(2,(midi-69)/12),env=ctx.createGain(),filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=kind==="drop"?900:1400;filter.Q.value=.3;filter.connect(env);env.connect(buses[bus]);env.gain.setValueAtTime(.0001,at);env.gain.linearRampToValueAtTime(amp,at+.04);env.gain.exponentialRampToValueAtTime(.0001,at+length);
 for(const [harm,level] of [[1,1],[2,.18],[3,.065]]){const o=ctx.createOscillator(),v=ctx.createGain();o.type="sine";o.frequency.value=hz*harm;v.gain.value=level;o.connect(v);v.connect(filter);o.start(at);o.stop(at+length+.02);o.onended=()=>{o.disconnect();v.disconnect();};}
 setTimeout(()=>{filter.disconnect();env.disconnect();},(Math.max(0,at-ctx.currentTime)+length+.3)*1000);
 }
 function update(){if(!ctx||!master)return;const active=started&&!document.hidden,now=ctx.currentTime;for(const k of Object.keys(buses))buses[k].gain.setTargetAtTime(active?vol(k):0,now,.24);
 const utility=overlay&&Object.hasOwn(utilityKeys,layer)&&waterPulses.length>0;
 target=active&&utility?vol("ambient")*(layer==="water"?vol("water"): .28):0;
 if(!active||ctx.state!=="running"){nextMusic=now+.1;nextAmbience=now+.1;return;}
 if(nextMusic<now-.3)nextMusic=now+.1;
 if(vol("music")>0&&nextMusic<now+.26){const chord=chords[Math.floor(step/8)%chords.length],pattern=[0,2,1,3,0,2,1,2],index=step%8;const note=chord[pattern[index]]+(index===3&&Math.floor(step/8)%2===0?12:0);tone(note,nextMusic,.075,.85,"music");if(index===0||index===4)tone(chord[0]-12,nextMusic,.042,1.6,"music");nextMusic+=.46;step++;notes++;}else if(vol("music")===0)nextMusic=now+.1;
 if(nextAmbience<now){const rain=typeof conditions!=="undefined"&&conditions?.rain>.1;
 const riverNear=Math.abs(cam.target.x+5.8)<8;
 if(vol("ambient")>0&&(utility||rain||riverNear)){const k=utility?layer:"water";const pitches=k==="power"?[45,52]:k==="waste"?[43,48]:[57,60,64,55];const p=pitches[(step+notes)%pitches.length];tone(p,now+.02,.025*(k==="water"?vol("water"): .45),.45,"ambient","drop");}
 nextAmbience=now+.8+Math.random()*1.8;}
 }
 function chime(){if(ctx?.state!=="running")return;const now=ctx.currentTime+.02;tone(60,now,.038,.48,"effects");tone(64,now+.14,.025,.60,"effects");}
 return {unlock,update,chime,state:()=>({context:ctx?.state||"uninitialized",target,notes,music:vol("music"),ambient:vol("ambient"),effects:vol("effects"),water:vol("water")})};
 })();
 document.addEventListener("pointerdown",()=>waterSound.unlock(),{capture:true});
 for(const [id,k] of [["waterVolume","water"],["musicVolume","music"],["ambientVolume","ambient"],["effectsVolume","effects"]]){
 $(id).oninput=()=>{city.audio={...city.audio,[k]:Number($(id).value)};waterSound.update();};$(id).onchange=()=>save();}
 document.addEventListener("visibilitychange",()=>waterSound.update());
 const workspace = {kind:"city", index:-1, tool:null};
 const hubShortcuts = ["roads","homes","commerce","industry","services","government","amenity"];
 const serviceIds = ["power","water","sewage","waste","fire","security","health","government","education","food","funeral"];
 let serviceNavigation = false;
 let hubCollapsed = false;
 let needsList = [];
 let needsKey = null;
 const categoryById = id => C.categories.findIndex(category => category.id === id);

 function workspaceButton(symbol, label, action) {
   const button = document.createElement("button");
   button.type = "button";
   button.innerHTML = icon(symbol);
   const text = document.createElement("span");
   text.textContent = label;
   button.append(text);
   button.onclick = action;
   return button;
 }

 function renderHub() {
   const items = $("hubItems");
   items.replaceChildren();
   items.classList.toggle("contextual",workspace.index >= 0&&!serviceNavigation);
   if (workspace.index < 0||serviceNavigation) {
     if (workspace.kind === "removal") {
       items.append(workspaceButton("cancel","Sair da remoção",closeCategory));
       return;
     }
     for (const id of hubShortcuts) {
       const category = C.categories[categoryById(id)];
       const button = workspaceButton(id,category?.name || "Serviços",
         category ? () => openCategory(categoryById(id)) : () => $("services").click());
       button.dataset.shortcut = id;
       items.append(button);
     }
     items.append(workspaceButton("remove","Remover",() => $("demolish").click()));
     return;
   }
   const category = C.categories[workspace.index];
   items.append(workspaceButton(category.id,"Catálogo",() => openCategory(workspace.index)));
   if (category.id === "roads") {
     items.append(workspaceButton("construct","Traçar",() => selectMode("road")));
   }
   if (category.id === "homes") {
     items.append(workspaceButton("upgrade","Melhorar",() => {
       selectMode(null);
       workspace.tool = "upgrade";
       notify("Toque numa residência para conferir os requisitos.");
     }));
   }
   items.append(workspaceButton("move","Mover",() => $("navigate").click()));
   items.append(workspaceButton("cancel","Fechar",closeCategory));
 }

 function setWorkspace(kind,index=-1) {
   workspace.kind = kind;
   workspace.index = index;
   if (kind === "city" || kind === "category") workspace.tool = null;
   document.body.dataset.workspace = kind;
   $("menu").classList.add("hidden");
   $("bulletin").classList.add("hidden");
   $("cityAdmin").classList.add("hidden");
   $("occurrencePanel").classList.add("hidden");
   $("weatherPanel").classList.add("hidden");
   const titles = {removal:"Remoção",inspection:"Inspeção",upgrade:"Aprimoramento"};
   $("contextTitle").textContent = titles[kind] || "";
   $("contextTitle").classList.toggle("hidden",!titles[kind]);
   renderHub();
   if(started) refreshWorkspace(C.stats(city));
 }

 function refreshWorkspace(st) {
   refreshCityBadges(st);
   const pop = st.pop;
   const progress = city.town?F.progression(city.town.xp).progress:Math.floor((pop % 24) / 24 * 100);
   const level = $("level");
   level.textContent = st.level;
   level.style.setProperty("--progress",progress+"%");
   level.setAttribute("aria-valuenow",progress);
   level.setAttribute("aria-valuetext","Nível "+st.level+", "+progress+"%");
   needsList = ["water","power","sewage","waste"].filter(id => st[id].supplied < st[id].demand);
   const key = needsList.join(",");
   if (key !== needsKey) {
     needsKey = key;
     $("needs").innerHTML = needsList.map(id => icon(id)).join("");
     $("needs").title = needsList.map(id => C.categories[categoryById(id)].name).join(", ");
   }
   for (const shortcut of $("hubItems").querySelectorAll("[data-shortcut]")) {
     const id = shortcut.dataset.shortcut;
     const category = C.categories[categoryById(id)];
     const count = id === "services" ? needsList.length : category.types.filter(type =>
       C.unlocked(city,type) && city.cash >= C.catalog[type].cost &&
       !(C.catalog[type].unique && C.countType(city,type))).length;
     shortcut.dataset.count = count || "";
   }
   $("notifications").dataset.count = needsList.length || "";
   if (!$("bulletin").classList.contains("hidden")) renderBulletin();
   if (C.categories[workspace.index]?.id === "homes") {
     const houses = Object.values(city.tiles).filter(tile => C.isHome(tile.type));
     const ready = houses.filter(tile => C.canUpgrade(city,tile.x,tile.z,st)).length;
     $("advisor").textContent = houses.length+" moradias · "+ready+" prontas · "+pop+
       " vagas · aprimoramento: 5 madeira e $100. "+
       (needsList.length ? "Pendências: "+$("needs").title+"." : "Abastecimento em dia.");
   }
 }

 function renderBulletin() {
   $("bulletin").textContent = needsList.length
     ? "Abastecimento pendente: "+$("needs").title
     : "Nenhuma pendência de abastecimento.";
 }

 $("notifications").onclick = () => {
   $("menu").classList.add("hidden");
   $("bulletin").classList.toggle("hidden");
   renderBulletin();
 };
 $("updateAvailable").onclick = () => {
   $("bulletin").classList.add("hidden");
   $("menu").classList.remove("hidden");
 };
 $("hubToggle").onclick = () => {
   hubCollapsed = !hubCollapsed;
   $("hubItems").classList.toggle("hidden",hubCollapsed);
   $("hubToggle").setAttribute("aria-expanded",String(!hubCollapsed));
 };
 $("guideToggle").onclick = () => {
   const hidden = $("catalog").classList.toggle("guide-collapsed");
   $("guideToggle").setAttribute("aria-expanded",String(!hidden));
 };
 for (const [id,symbol,label] of [
   ["hubToggle","construct","Ferramentas"],["guideToggle","people","Velho pioneiro"],
   ["notifications","alert",""],["updateAvailable","checkUpdate",""]
 ]) iconButton(id,symbol,label);
 $("notifications").setAttribute("aria-label","Notificações");
 $("updateAvailable").setAttribute("aria-label","Atualização disponível");
 setWorkspace("city");

 function clearPreview(){if(preview){for(const [m,material] of previewMaterials)if(!m.isDisposed())m.material=material;previewMaterials.clear();clearNode(preview);preview=null;}if(previewOutline){previewOutline.dispose();previewOutline=null;}if(previewArea){previewArea.dispose();previewArea=null;} $("placementInfo").classList.add("hidden");}
 function makePreview(type,x,z,allowed){clearPreview();const a=mills.length,b=smokes.length,f=windProps.length;preview=model({type,x,z,level:1,...(placementRotation!==null?{rotation:placementRotation}:{})},true);mills.length=a;smokes.length=b;windProps.length=f;for(const m of preview.getChildMeshes()){shadows.removeShadowCaster(m);previewMaterials.set(m,m.material);m.material=allowed?ghostValid:ghostInvalid;m.visibility=1;m.renderingGroupId=2;}const color=B.Color3.FromHexString(allowed?"#80DE62":"#EF573C");const pts=[[-.49,-.49],[.49,-.49],[.49,.49],[-.49,.49],[-.49,-.49]].map(([a,b])=>new B.Vector3(x+a,.10,z+b));previewOutline=B.MeshBuilder.CreateLines("placement border",{points:pts},scene);previewOutline.color=color;previewOutline.isPickable=false;previewOutline.renderingGroupId=2;const c=C.catalog[type],radius=c.pollution||c.range;if(radius){previewArea=B.MeshBuilder.CreateDisc("projected influence",{radius,tessellation:64,sideOrientation:B.Mesh.DOUBLESIDE},scene);previewArea.rotation.x=Math.PI/2;previewArea.position.set(x,.09,z);previewArea.material=c.pollution?badLand:coverageMat;previewArea.renderingGroupId=2;previewArea.isPickable=false;}tintWorld();}
 function clearRoad(){while(roadGhosts.length)roadGhosts.pop().dispose();roadStart=null;roadEnd=null;}
 // Position in measured CSS viewport bounds, including the full button group, on selection and every camera frame.
 function positionPlacement(){
 const action=$("action");
 if(!selected||!mode||action.classList.contains("hidden")){if(action.style.left)action.style.left="";if(action.style.top)action.style.top="";return;}
 const p=B.Vector3.Project(new B.Vector3(selected.x+.65,.5,selected.z),B.Matrix.Identity(),scene.getTransformMatrix(),cam.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight()));
 const canvasRect=canvas.getBoundingClientRect(),w=canvasRect.width,h=canvasRect.height,rect=action.getBoundingClientRect(),planning=document.body.classList.contains("catalog-open"),header=(planning?document.querySelector(".cathead"):document.querySelector(".hud")).getBoundingClientRect(),footer=$("placementInfo").getBoundingClientRect(),halfW=rect.width/2,halfH=rect.height/2,gap=7;
 const minY=header.bottom+gap+halfH,maxY=($("placementInfo").classList.contains("hidden")?canvasRect.bottom:footer.top)-gap-halfH;
 const wantedY=canvasRect.top+p.y/engine.getRenderHeight()*h;
 const y=clamp(Number.isFinite(wantedY)?wantedY:(minY+maxY)/2,minY,Math.max(minY,maxY));
 const guide=$("guidePortrait").getBoundingClientRect(),guideRight=planning&&y+halfH>guide.top?guide.right:canvasRect.left;
 const minX=Math.max(canvasRect.left,guideRight)+halfW+gap,maxX=canvasRect.right-halfW-gap;
 const wantedX=canvasRect.left+p.x/engine.getRenderWidth()*w;
 const x=clamp(Number.isFinite(wantedX)?wantedX:canvasRect.left+w/2,Math.min(minX,maxX),maxX);
 const sx=Math.round(x)+"px",sy=Math.round(y)+"px";if(action.style.left!==sx)action.style.left=sx;if(action.style.top!==sy)action.style.top=sy;
 }
 function roadPreview(a,b){if(workspace.kind!=="placement")setWorkspace("placement",workspace.index);while(roadGhosts.length)roadGhosts.pop().dispose();roadStart=a;roadEnd=b;selected=b;ghost.isVisible=false;const q=C.roadQuote(city,a,b);ghost.material.diffuseColor=B.Color3.FromHexString(q.ok?"#79CB80":"#D55B43");for(const cell of q.cells){const m=box("road preview",.92,.045,.92,cell.x,.065,cell.z,ghost.material,null,false);roadGhosts.push(m);} $("action").classList.remove("hidden");showRotate(false);$("confirm").disabled=!q.ok;document.body.classList.add("placing");iconButton("confirm","confirm","");$("selection").textContent="Estrada • "+q.fresh.length+" trechos • $"+q.cost;$("placementInfo").textContent=$("selection").textContent;$("placementInfo").classList.remove("hidden");positionPlacement();record("road-preview",{a,b,cost:q.cost,ok:q.ok});}
 function selectMode(t,reason="tool changed"){
   closeInspection(reason);placementRotation=null;showRotate(false);
   delete $("confirm").dataset.operation;
   const index=workspace.index;
   setWorkspace(t==="remove"?"removal":t==="road"?"roads":t?"positioning":index<0?"city":"category",index);
clearPreview();clearRoad();document.body.classList.remove("placing");mode=t;refreshCityBadges(C.stats(city));selected=null;ghost.isVisible=false;buildGrid.setEnabled(!!t);$("navigate").classList.toggle("active",navOnly);$("action").classList.add("hidden");for(const b of $("catalog").querySelectorAll("[data-type]"))b.classList.toggle("active",b.dataset.type===t);record("mode",{t});}
 function closeInspection(reason) {
   if(!inspectionKey)return;
   record("inspection-close",{key:inspectionKey,reason});
   inspectionKey=null;
   $("action").classList.remove("inspecting");
   $("staffToggle").classList.add("hidden");
   $("staffPanel").classList.add("hidden");
   selectionRing.setEnabled(false);showRotate(false);
   if(automaticWater){automaticWater=false;setLayer(layer,false);}
 }
 function inspectTile(tile,reason="pointer") {
   const key=C.key(tile.x,tile.z);
   if(inspectionKey!==key){
     closeInspection("selection changed");
     inspectionKey=key;
     record("inspection-open",{key,type:tile.type,reason});
     setWorkspace(C.isHome(tile.type)&&workspace.tool==="upgrade"?"upgrade":"inspection",workspace.index);
     const service=utilityLayer(tile.type);if(service&&!overlay){automaticWater=true;setLayer(service,true);}
     tintWorld();
   }
   $("action").classList.add("inspecting");
   $("action").classList.remove("hidden");
   selectionRing.position.set(tile.x,.045,tile.z);
   selectionRing.setEnabled(true);
   refreshInspection(C.stats(city));
 }
 function refreshInspection(stats) {
   if(!inspectionKey)return;
   const tile=city.tiles[inspectionKey];
   if(!tile){
     selectMode(null,"building removed");
     tintWorld();
     return;
   }
   const building=C.catalog[tile.type];showRotate(tile.type!=="road");
   const title=building.name;
   const queue=city.queue.filter(job=>C.key(job.x,job.z)===inspectionKey).length;
   const school=schooling?.schools.find(s=>s.key===inspectionKey);
   const service=utilityLayer(tile.type),unit=service?building[utilityKeys[service]]:0;
   const detail=C.isHome(tile.type)&&city.town.life?.homes?.[inspectionKey]?" · "+C.residentCount(city,tile)+"/"+C.homePopulation(tile)+" moradores · fome "+Math.round(city.town.life.homes[inspectionKey].members.reduce((n,p)=>n+p.hunger,0)/Math.max(1,C.residentCount(city,tile)))+"%":tile.type==="cemetery"?" · "+(city.town.life?.graves?.[inspectionKey]||0)+"/"+(building.burial*tile.level)+" sepulturas":service?" · Capacidade "+unit*tile.level+(stats[service].connectedSources[inspectionKey]?" · Conectada":" · Sem conexão")+(tile.level<3?" · +"+unit:""):school?" · alunos "+school.enrolled+"/"+school.capacity:building.product?" · fila "+queue:C.isHome(tile.type)?
     " · água "+(stats.water.served[inspectionKey]?"✓":"!")+" · energia "+(stats.power.served[inspectionKey]?"✓":"!")+
     " · valor "+stats.landValue[inspectionKey]+" · poluição "+stats.pollution[inspectionKey]:"";
   $("selection").textContent=title+detail+(C.upgradeable(tile)?" · Nível "+tile.level+(tile.level<3?" · Melhorar: $"+C.upgradeCost(tile).cash+" / "+C.upgradeCost(tile).wood+" madeira":" · Máximo"):"");
   const operation=building.product?"production":C.upgradeable(tile)?"upgrade":"confirm";
   if($("confirm").dataset.operation!==operation){
     $("confirm").dataset.operation=operation;
     iconButton("confirm",operation,building.product?"Produzir ($20)":C.upgradeable(tile)?"Melhorar":"Fechar");
   }
   $("confirm").disabled=building.product?city.cash<20||queue>=3:C.upgradeable(tile)&&!C.canUpgrade(city,tile.x,tile.z,stats);
   const job=F.jobs[tile.type];
   $("staffToggle").classList.toggle("hidden",!job);
   if(!$("staffPanel").classList.contains("hidden"))renderStaff(tile);
 }
 function visibleBuilding(event) {
   const rect=canvas.getBoundingClientRect();
   const hit=scene.pick(event.clientX-rect.left,event.clientY-rect.top,
     mesh=>buildingMeshes.has(mesh)&&mesh.isEnabled()&&mesh.isVisible&&mesh.visibility>0);
   return hit.hit?city.tiles[buildingMeshes.get(hit.pickedMesh)]:null;
 }
 function choose(x,z){if(!started||!C.valid(x,z,city)||workspace.kind==="services")return;if(mode==="road"){roadPreview({x,z},{x,z});return;}const t=C.at(city,x,z);if(!mode){if(t)inspectTile(t);else if(city.town.construction?.plots?.[C.key(x,z)]){const p=city.town.construction.plots[C.key(x,z)];notify(C.catalog[p.type].name+" · "+p.status);$("weatherPanel").classList.remove("hidden");renderWeather();}return;}selected={x,z};const allowed=mode==="remove"?!!t:mode?C.canBuild(city,mode,x,z):!!t;ghost.position.set(x,.03,z);ghost.material.diffuseColor=B.Color3.FromHexString(allowed?"#79CB80":"#D55B43");ghost.isVisible=!!mode||!!t;if(mode&&mode!=="remove")makePreview(mode,x,z,allowed);showRotate(!!mode&&mode!=="road"&&mode!=="remove");document.body.classList.toggle("placing",!!mode);if(mode&&mode!=="remove"&&workspace.kind!=="placement")setWorkspace("placement",workspace.index);$("action").classList.toggle("hidden",!mode&&!t);$("confirm").disabled=!allowed;if(mode)iconButton("confirm","confirm","");else if(C.catalog[t?.type]?.product)iconButton("confirm","production","Produzir ($20)");else if(C.isHome(t?.type)){iconButton("confirm","upgrade","Melhorar");$("confirm").disabled=!C.canUpgrade(city,x,z);}else iconButton("confirm","confirm","Fechar");$("selection").textContent=mode==="remove"?"Remover construção":mode?C.catalog[mode].name+" • $"+C.catalog[mode].cost:t?C.catalog[t.type].name+(C.catalog[t.type].product?" • fila "+city.queue.filter(j=>j.x===x&&j.z===z).length:""):"";if(mode&&C.catalog[mode]?.pollution){const c=C.catalog[mode],n=Object.values(city.tiles).filter(h=>C.isHome(h.type)&&Math.hypot(h.x-x,h.z-z)<c.pollution).length;$("selection").textContent+=" • "+n+" casas afetadas";}else if(!mode&&C.isHome(t?.type)){const a=C.stats(city),k=C.key(x,z);$("selection").textContent+=" • água "+(a.water.served[k]?"✓":"!")+" • energia "+(a.power.served[k]?"✓":"!")+" • valor "+a.landValue[k]+" • poluição "+a.pollution[k];}if(mode){$("placementInfo").textContent=$("selection").textContent;$("placementInfo").classList.remove("hidden");positionPlacement();}record("select",{x,z,mode,allowed});}
 function showRotate(show){for(const id of ["buildingLeft","buildingRight"])$(id).classList.toggle("hidden",!show);}
 function rotateBuilding(turn){
 if(mode&&mode!=="road"&&mode!=="remove"&&selected&&preview){const initial=(Math.round(preview.rotation.y/(Math.PI/2))%4+4)%4;placementRotation=(initial+turn+4)%4;preview.rotation.y=placementRotation*Math.PI/2;record("preview-rotation",{type:mode,rotation:placementRotation});return;}
 const tile=city.tiles[inspectionKey],node=objects.get(inspectionKey);if(mode||!tile||tile.type==="road"||!node)return;
 const initial=(Math.round(node.rotation.y/(Math.PI/2))%4+4)%4;
 if(C.rotateBuilding(city,tile.x,tile.z,turn,initial)){rebuild();refresh();save();record("building-rotation",{key:inspectionKey,rotation:tile.rotation});}
 }
 for(const [id,turn] of [["buildingLeft",-1],["buildingRight",1]])$(id).onclick=()=>rotateBuilding(turn);
 function confirm(){
   const target=mode?selected:city.tiles[inspectionKey];
   if(!target)return;
   const {x,z}=target,t=C.at(city,x,z),before=city.cash;let ok=false;if(mode==="remove")ok=C.remove(city,x,z);else if(mode==="road"&&roadStart&&roadEnd)ok=C.buildRoad(city,roadStart,roadEnd);else if(mode){const office=[...workforce.sites].find(([,site])=>site.tile.type==="builders"&&site.staff.length)?.[0];if(city.town.construction.manual&&mode!=="builders"){ok=F.orderConstruction(city,C,mode,x,z,office,placementRotation,false);if(ok){record("construction-order",{type:mode,x,z});syncConstructionModels();}}else ok=C.build(city,mode,x,z,placementRotation??undefined);}else if(C.catalog[t?.type]?.product)ok=C.produce(city,x,z);else if(C.upgradeable(t))ok=C.upgrade(city,x,z);else {selectMode(null,"explicit close");tintWorld();return;}record("action",{x,z,mode,ok});if(ok){const name=C.catalog[mode==="remove"?t.type:mode||t.type].name;
   const upgraded=!mode&&C.upgradeable(t)&&!C.catalog[t.type].product;
   if(mode!=="remove"&&(mode||upgraded))reviseProgress(upgraded?"upgrade":mode,upgraded?4:mode==="road"?3:12);
   sampleCareer(city.cash-before,0,(mode==="remove"?"Demolição: ":mode?"Construção: ":upgraded?"Aprimoramento: ":"Ordem de produção: ")+name,!!mode&&mode!=="remove"||upgraded,upgraded);
   clearPreview();dust(x,z);rebuild();if(upgraded&&utilityLayer(t.type)){const key=C.key(x,z),node=objects.get(key);if(node){upgradeMotion.set(key,{node,target:node.scaling.y,time:0});node.scaling.y*=.78;}waterSound.chime();record("utility-upgrade",{key,service:utilityLayer(t.type),level:t.level,capacity:C.catalog[t.type][utilityKeys[utilityLayer(t.type)]]*t.level});}refresh();save();notify(mode==="remove"?"Removido":mode?(city.town.construction?.plots?.[C.key(x,z)]?"Obra encomendada":"Construído"):upgraded?"Aprimorado: "+name:"Pedido confirmado");if(mode)selectMode(mode);else record("inspection-retained",{key:inspectionKey});}else notify("Requisitos insuficientes");}
 let catalogueAtlas=null;function thumbnail(type){const atlas=document.getElementById("renderedCatalogue");if(atlas){const images=catalogueAtlas??=JSON.parse(atlas.textContent);
 const asset=graphicsReady&&(type==="house"?"cabin":visual.nameFor({type}));
 const image=(asset?images["graphics-"+asset]:null)||images[type];if(image)return '<img class="building-thumb" alt="" src="'+image+'">';}const cat=C.categories.find(c=>c.types.includes(type));return '<span class="building-fallback">'+icon(cat?.id||"homes")+'</span>';}
 function updateCards(){for(const b of $("catalog").querySelectorAll("[data-type]")){const type=b.dataset.type,c=C.catalog[type],locked=!C.unlocked(city,type),full=c.unique&&C.countType(city,type)>0;b.classList.toggle("locked",locked||full);b.disabled=locked||!!full;b.querySelector(".cost").innerHTML=locked?icon("lock")+" Nível "+c.unlock:full?icon("lock")+" 1/1 construído":icon("money")+" "+c.cost+(c.unique?" • 0/1":"");}}
 function openCategory(i,services=false){serviceNavigation=services;$("menu").classList.add("hidden");navOnly=false;categoryIndex=(i+C.categories.length)%C.categories.length;const cat=C.categories[categoryIndex];workspace.index=categoryIndex;selectMode(null);$("catalog").classList.remove("hidden");document.body.classList.add("catalog-open");$("catTitle").innerHTML=icon(cat.id)+" "+cat.name;$("advisor").textContent="Velho pioneiro — "+cat.tip;$("catItems").replaceChildren();for(const type of cat.types){const c=C.catalog[type],b=document.createElement("button");b.dataset.type=type;b.innerHTML=thumbnail(type)+"<strong>"+c.name+"</strong><small class='cost'></small><small>"+(c.supply?"+"+c.supply+" água":c.energy?"+"+c.energy+" energia":c.sewageSupply?"+"+c.sewageSupply+" esgoto":c.wasteSupply?"+"+c.wasteSupply+" resíduos":c.range?"Alcance "+c.range:c.pollution?"Poluição "+c.pollution:"")+"</small>";b.onclick=()=>{selectMode(type);notify("Escolha o terreno e confirme");};$("catItems").append(b);}for(const b of $("catTabs").children){b.hidden=serviceNavigation&&!serviceIds.includes(b.dataset.category);
 b.style.order=serviceNavigation?String(serviceIds.indexOf(b.dataset.category)):"";
 const unlock=Math.min(...C.categories[Number(b.dataset.index)].types.map(type=>C.catalog[type].unlock||1));
 b.dataset.locked=String(C.level(city)<unlock);
 b.querySelector("small").textContent=b.dataset.locked==="true"?"Nível "+unlock:"";
 const active=Number(b.dataset.index)===categoryIndex;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));}if(cat.id==="homes")refreshWorkspace(C.stats(city));const activeTab=$("catTabs").querySelector(".active");
 if(activeTab)strip.scrollLeft=Math.max(0,activeTab.offsetLeft-strip.clientWidth/2+activeTab.offsetWidth/2);
 updateCards();if(cat.layer)setLayer(cat.layer,true);else if(overlay)setLayer(layer,false);tintWorld();record("category",{id:cat.id});}
 function closeCategory(){serviceNavigation=false;setWorkspace("city");selectMode(null);$("catalog").classList.add("hidden");document.body.classList.remove("catalog-open");if(overlay)setLayer(layer,false);else restoreWorld();}
 for(const [i,c] of C.categories.entries()){const b=document.createElement("button");b.dataset.index=i;b.dataset.category=c.id;if(c.layer)b.dataset.layer=c.layer;b.innerHTML=icon(c.id)+"<span>"+c.name+"</span>";b.setAttribute("aria-label",c.name);b.append(document.createElement("small"));b.onclick=()=>openCategory(i,serviceNavigation);$("catTabs").append(b);}
 const strip=$("catTabs");
 let stripDrag=null,stripMoved=false;
 strip.addEventListener("pointerdown",event=>{
   if(event.pointerType!=="mouse"||event.button!==0)return;
   stripDrag={x:event.clientX,left:strip.scrollLeft,id:event.pointerId};
   stripMoved=false;
 });
 strip.addEventListener("pointermove",event=>{
   if(!stripDrag||stripDrag.id!==event.pointerId)return;
   const delta=event.clientX-stripDrag.x;
   if(!stripMoved&&Math.abs(delta)<6)return;
   if(!stripMoved)strip.setPointerCapture(event.pointerId);
   stripMoved=true;
   strip.scrollLeft=stripDrag.left-delta;
 });
 for(const event of ["pointerup","pointercancel","pointerleave"]){
   strip.addEventListener(event,()=>{stripDrag=null;});
 }
 strip.addEventListener("click",event=>{
   if(stripMoved){event.preventDefault();event.stopPropagation();stripMoved=false;}
 },true);
 for(const [id,n,label] of [["settings","settings",""],["zoomIn","zoomIn",""],["zoomOut","zoomOut",""],["rotate","rotate",""],["navigate","move","Mover"],["water","water","Água"],["services","services","Serviços"],["demolish","remove","Remover"],["construct","construct","Construir"],["catPrev","left",""],["catNext","right",""],["catClose","cancel",""],["cancel","cancel",""],["confirm","confirm",""],["save","save","Salvar"],["night","night","Dia / noite"],["diagnostics","diagnostics","Exportar caixa-preta"],["checkUpdate","checkUpdate","Consultar atualização"],["getUpdate","download","Baixar"],["installUpdate","install","Instalar"],["start","construct","Fundar cidade"]])iconButton(id,n,label);
 function stepCategory(direction){
   if(!serviceNavigation){openCategory(categoryIndex+direction);return;}
   const current=serviceIds.indexOf(C.categories[categoryIndex].id);
   openCategory(categoryById(serviceIds[(current+direction+serviceIds.length)%serviceIds.length]),true);
 }
 $("catPrev").onclick=()=>stepCategory(-1);$("catNext").onclick=()=>stepCategory(1);$("catClose").onclick=closeCategory;
 $("construct").onclick=()=>{$("catalog").classList.contains("hidden")?openCategory(categoryIndex):closeCategory();};$("confirm").onclick=confirm;$("cancel").onclick=()=>{selectMode(null,"explicit close");tintWorld();};$("demolish").onclick=()=>{closeCategory();selectMode("remove");};$("zoomIn").onclick=()=>cam.radius=Math.max(4.5,cam.radius-2);$("zoomOut").onclick=()=>cam.radius=Math.min(65,cam.radius+3);$("rotate").onclick=()=>cam.alpha+=Math.PI/4;$("navigate").onclick=()=>{navOnly=!navOnly;$("navigate").classList.toggle("active",navOnly);iconButton("navigate","move",navOnly?"Mover ativo":"Mover");notify(navOnly?"Arraste para mover, pinça para zoom e gire dois dedos.":"Ferramenta de construção ativa.");};
 function setLayer(n,enabled=!(overlay&&layer===n)){restoreWorld();overlay=enabled;layer=n;$("waterPanel").classList.toggle("hidden",!overlay);$("water").classList.toggle("active",overlay&&layer==="water");$("services").classList.toggle("active",overlay&&layer!=="water");refresh();rebuildNetwork();tintWorld();record("overlay",{overlay,layer});}
 function openService(n){const i=C.categories.findIndex(c=>c.layer===n);openCategory(i<0?categoryById("power"):i,true);}
 $("water").onclick=()=>openService("water");$("services").onclick=()=>openService("power");
 $("settings").onclick=()=>{$("bulletin").classList.add("hidden");$("menu").classList.toggle("hidden");};$("save").onclick=()=>{if(save())notify("Cidade salva");};$("night").onclick=()=>{manualNight=manualNight===null?true:manualNight?false:null;if(world)updateWeather();notify(manualNight===null?"Iluminação pelo calendário":manualNight?"Prévia noturna":"Prévia diurna");};
 $("diagnostics").onclick=()=>{const report=JSON.stringify({version:"0.1.26",city:city.name,counts:Object.keys(city.tiles).length,fps:engine.getFps(),frameMs:frames,events:logs},null,2);if(window.EFGDiagnostics){window.EFGDiagnostics.exportReport(report);return;}const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([report],{type:"application/json"}));a.download="cawboy-diagnostics.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
 for(const [id,fn] of [["checkUpdate","check"],["getUpdate","download"],["installUpdate","install"]])$(id).onclick=()=>{if(window.EFGUpdate)window.EFGUpdate[fn]();else notify("Disponível no aplicativo Android");};
 // Independent camera controller: one-finger pan, two-finger centroid/pinch/twist, road drag or explicit navigation.
 const fingers=new Map();let multi=false,roadDrag=false,velocity={x:0,z:0},lastGesture=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function clampCamera(){const edge=C.territorySize(city)-.5;cam.target.x=clamp(cam.target.x,-.5,edge);cam.target.z=clamp(cam.target.z,-.5,edge);cam.radius=clamp(cam.radius,4.5,65);}
 function pan(dx,dy){const scale=2*cam.radius*Math.tan(cam.fov/2)/Math.max(1,canvas.clientHeight);const ca=Math.cos(cam.alpha),sa=Math.sin(cam.alpha);const x=dx*sa*scale-dy*ca*scale/Math.max(.25,Math.cos(cam.beta));const z=-dx*ca*scale-dy*sa*scale/Math.max(.25,Math.cos(cam.beta));cam.target.x+=x;cam.target.z+=z;clampCamera();velocity={x,z};lastGesture=performance.now();}
 function pickCell(e){const r=canvas.getBoundingClientRect(),p=scene.pick(e.clientX-r.left,e.clientY-r.top,m=>m===ground);if(!p.hit)return null;const x=Math.round(p.pickedPoint.x),z=Math.round(p.pickedPoint.z);return C.valid(x,z,city)?{x,z}:null;}
 const pair=()=>{const [a,b]=[...fingers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),a:Math.atan2(b.y-a.y,b.x-a.x)};};
 canvas.addEventListener("pointerdown",e=>{if(!started||fingers.size>=2)return;canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false});velocity={x:0,z:0};if(fingers.size===2){multi=true;roadDrag=false;return;}multi=false;roadDrag=mode==="road"&&!navOnly;const cell=pickCell(e);if(mode&&mode!=="road"&&mode!=="remove"&&!navOnly&&cell){fingers.get(e.pointerId).place=true;fingers.get(e.pointerId).cell=cell;choose(cell.x,cell.z);}if(roadDrag&&cell){fingers.get(e.pointerId).cell=cell;roadPreview(cell,cell);}});
 canvas.addEventListener("pointermove",e=>{const f=fingers.get(e.pointerId);if(!f)return;const old=fingers.size===2?pair():null,dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;if(Math.hypot(f.x-f.sx,f.y-f.sy)>6)f.moved=true;if(old){const next=pair();cam.radius=clamp(cam.radius*old.d/next.d,4.5,65);let angle=next.a-old.a;angle=Math.atan2(Math.sin(angle),Math.cos(angle));cam.alpha-=angle;pan(next.x-old.x,next.y-old.y);return;}if(multi)return;if(f.place){const cell=pickCell(e);if(cell&&(cell.x!==f.cell.x||cell.z!==f.cell.z)){f.cell=cell;choose(cell.x,cell.z);}return;}if(roadDrag&&f.cell){const cell=pickCell(e);if(cell&&(!roadEnd||cell.x!==roadEnd.x||cell.z!==roadEnd.z))roadPreview(f.cell,cell);}else if(f.moved)pan(dx,dy);});
 canvas.addEventListener("pointerup",e=>{const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);if(multi){if(!fingers.size){multi=false;velocity={x:0,z:0};}return;}if(roadDrag&&f.cell){const p=pickCell(e);if(p)roadPreview(f.cell,p);}else if(f.place){const p=pickCell(e);if(p&&(!selected||selected.x!==p.x||selected.z!==p.z))choose(p.x,p.z);}else if(!f.moved&&!navOnly){
   const building=!mode&&visibleBuilding(e);
   const p=building||pickCell(e);
   if(p)choose(p.x,p.z);
 }roadDrag=false;});
 canvas.addEventListener("pointercancel",e=>{fingers.delete(e.pointerId);if(!fingers.size){multi=false;roadDrag=false;velocity={x:0,z:0};}});
 canvas.addEventListener("wheel",e=>{e.preventDefault();cam.radius=clamp(cam.radius*Math.exp(e.deltaY*.001),4.5,65);},{passive:false});
 const F=LivingTown;
 let residents=[], workforce=null, schooling=null, operation=null, routesDirty=true;
 const uniforms={school:"#695B48",mill:"#68523B",forge:"#503027",security:"#494345",fire:"#9A4934",health:"#E1CDB1",government:"#575874",commerce:"#7C6357"};
 const wardrobe=["#5C7680","#8D534D","#807853","#916D98","#616B42","#BD9469"].map((color,i)=>mat("wardrobe "+i,color));
 const complexions=["#ECD0A2","#C69670","#A87852","#7E513A"].map((color,i)=>mat("complexion "+i,color));
 const uniformsByRole=Object.fromEntries(Object.entries(uniforms).map(([role,color])=>[role,mat("uniform "+role,color)]));
 const fireEffects=new Map();
 const ember=mat("fire ember","#E88132");
 ember.emissiveColor.set(.78,.26,.04);
 const fireCore=mat("fire core","#EFC46C");
 fireCore.emissiveColor.set(.93,.58,.14);

 function buildWorkforce(refill=city.town.auto) {
   residents=F.residents(city,C);
   workforce=F.workforce(city,C,residents,refill);
   updateSchooling();
   routesDirty=true;
 }
 function updateSchooling(){
   schooling=F.education(city,C,residents,workforce,C.stats(city));
   city.town.educationCoverage=schooling.coverage;
 }
 let staffView=null;
 function renderStaff(tile) {
   const panel=$("staffPanel");
   const site=workforce?.sites.get(C.key(tile.x,tile.z));
   if(!site){panel.classList.add("hidden");return;}
   const title=document.createElement("h2");
   title.textContent=site.job.role+" · "+site.staff.length+"/"+site.capacity;
   const date=W.calendar(world.elapsed);
   const current=operation?.effective[inspectionKey];
   const states=site.staff.map(person=>F.routine(person,site,date));
   const school=schooling?.schools.find(s=>s.key===inspectionKey);
   const stamp=JSON.stringify([inspectionKey,city.town.auto,site.staff.map(person=>person.id),states,current?.present,Math.round((current?.rate??0)*100),school?.enrolled,school?.capacity]);
   if(staffView===stamp&&panel.children.length)return;
   staffView=stamp;
   const rows=infoRows([
     ["Vagas disponíveis",site.capacity-site.staff.length],["Salário por dia","$ "+site.job.wage],
     ["Horário",site.job.start===0?"Plantões de 8 horas":site.job.start+"h–"+site.job.end+"h"],...(site.job.start===0?F.shiftCoverage(site).map(shift=>["Plantão "+shift.label,shift.staff?shift.staff+" profissional(is)":"SEM COBERTURA"]):[]),
     ["Presentes",current?.present??0],["Ausentes",site.staff.length-(current?.present??0)],
     ["Eficiência",Math.round((current?.rate??0)*100)+"%"],...(school?[["Alunos matriculados",school.enrolled],["Vagas escolares operacionais",school.capacity],["Horário de aula","08h–15h"]]:[])
   ]);
   const list=document.createElement("ol");
   for(const person of site.staff){
     const item=document.createElement("li");
     const shift=site.job.start===0?F.shiftCoverage(site)[site.staff.indexOf(person)%3]?.label:null;
     const busy=city.town.events.some(e=>e.team===person.id&&["travel","work"].includes(e.status));
     item.textContent=person.name+(shift?" · "+shift:"")+" · "+(busy?"Em ocorrência":F.routine(person,site,date));
     list.append(item);
   }
   const hire=workspaceButton("people","Contratar",()=>{
     const person=workforce.hire(inspectionKey);
     if(!person){notify("Sem adultos disponíveis na rede viária");return;}
     routesDirty=true;
     updateSchooling();
     syncAgents();
     toastStaff(person.name+" contratado");
   });
   hire.disabled=site.staff.length>=site.capacity;
   const auto=workspaceButton("settings",city.town.auto?"Contratação automática ativa":"Contratação manual",()=>{
     city.town.auto=!city.town.auto;
     buildWorkforce();
     syncAgents();
     toastStaff(city.town.auto?"Contratação automática ativada":"Contratação manual ativada");
   });
   panel.replaceChildren(title,rows,list,hire,auto);
 }
 function toastStaff(message) {
   notify(message);
   if(city.tiles[inspectionKey])renderStaff(city.tiles[inspectionKey]);
   save();
 }
 $("staffToggle").onclick=()=>{
   $("staffPanel").classList.toggle("hidden");
   if(!$("staffPanel").classList.contains("hidden"))renderStaff(city.tiles[inspectionKey]);
 };

 function reviseProgress(action,xp) {
   if(!city.town)return;
   city.town.xp+=xp;
   record("xp",{action,xp,total:city.town.xp});
   const milestones=[
     ["firstRoad","Abrir uma rota",()=>Object.values(city.tiles).some(t=>t.type==="road"),10],
     ["firstIndustry","Instalar uma oficina",()=>Object.values(city.tiles).some(t=>C.catalog[t.type].product),15],
     ["firstMaterials","Produzir materiais",()=>action==="production",20],["foodChain","Abastecer a fronteira",()=>C.countType(city,"farm")&&C.countType(city,"bakery")&&C.countType(city,"market"),35],["warmTown","Preparar o inverno",()=>C.countType(city,"tailor")>0&&C.countType(city,"cottage")>0,25],["firstSchool","Ensinar a geração",()=>C.countType(city,"school")>0,30],["funeralCare","Cuidar da memória",()=>C.countType(city,"funeral")&&C.countType(city,"cemetery"),25]
   ];
   for(const [id,title,completed,reward] of milestones){
     if(city.town.claims[id]||!completed())continue;
     city.town.claims[id]=true;
     city.town.xp+=reward;
     city.cash+=reward;
     W.entry(career,world.elapsed,"Missão — "+title+" · +"+reward+" XP");
     notify(title+" · +"+reward+" XP");
     record("mission",{id,reward});
   }
 }

 function refreshEvents() {
   const list=$("occurrenceList");
   list.replaceChildren();
   const active=$("occurrenceFilter").value==="active";
   const entries=city.town.events.filter(event=>!active||!["done","closed"].includes(event.status)).slice().reverse();
   if(!entries.length){list.textContent="Nenhuma ocorrência neste filtro.";return;}
   for(const event of entries){
     const row=document.createElement("p");
     const tile=city.tiles[event.key];
     const officer=residents.find(person=>person.id===event.team);
     row.textContent=F.causes[event.type].label+" · "+(event.type==="illness"&&event.leg==="return"?(event.status==="travel"?"Transporte à clínica":event.status==="work"?"Tratamento na clínica":F.statuses[event.status]):F.statuses[event.status])+" · gravidade "+event.severity+
       " · "+dateLabel(W.calendar(event.started))+(officer?" · "+officer.name:"")+
       (event.dispatched!==undefined?" · resposta "+Math.floor(event.dispatched-event.started)+" min":"")+
       (event.reward?" · +$ "+event.reward:event.cost?" · custo $ "+event.cost:"");
     if(tile)row.append(workspaceButton("move","Localizar",()=>{
       cam.target.set(tile.x,0,tile.z);
       $("occurrencePanel").classList.add("hidden");
     }));
     list.append(row);
   }
 }
 function onIncident(event) {
   routesDirty=true;
   record("incident",{...event});
   W.entry(career,world.elapsed,F.causes[event.type].label+" · "+F.statuses[event.status]);
   if(event.status==="waiting")notify(F.causes[event.type].label+" · atendimento automático");
   if(!fastForward&&["travel","work","done","closed"].includes(event.status))syncAgents();
 }
 function syncFireEffects(dt) {
   for(const event of city.town.events){
     const active=event.type==="fire"&&!["done","closed"].includes(event.status), tile=city.tiles[event.key];
     const existing=fireEffects.get(event.id);
     if(!active||!tile){if(existing){clearNode(existing);fireEffects.delete(event.id);}continue;}
     if(!existing){
       const root=new B.TransformNode("incendio "+event.id,scene);
       const bounds=objects.get(event.key)?.getHierarchyBoundingVectors(true);
       root.position.set(tile.x,(bounds?.max.y??.7)-.04,tile.z);
       for(let i=0;i<3;i++){
         const flame=B.MeshBuilder.CreateCylinder("flame",{diameterTop:.02,diameterBottom:.24-i*.045,height:.43-i*.06,tessellation:5},scene);
         flame.parent=root;
         flame.position.set((i-1)*.13,.17,(i%2)*.13);
         flame.material=i===1?fireCore:ember;
         flame.isPickable=false;
       }
       fireEffects.set(event.id,root);
     }
     const flame=fireEffects.get(event.id);
     flame.rotation.z=-conditions.x*.017;
     flame.scaling.y=(event.status==="work"?.65:1)*(1+.15*Math.sin(performance.now()/90));
     if(effects.length<particleBudget()&&random()<dt*3)emitAirborne(smokeMat,tile.x,flame.position.y+.28,tile.z,1.8,.099);
   }
 }
 $("occurrences").innerHTML=icon("alert");
 $("occurrences").setAttribute("aria-label","Ocorrências urbanas");
 $("occurrences").onclick=()=>{
   $("occurrencePanel").classList.toggle("hidden");
   refreshEvents();
 };
 $("occurrenceClose").onclick=()=>$("occurrencePanel").classList.add("hidden");
 $("occurrenceFilter").onchange=refreshEvents;

 let freightModel=null, freightPath=[];
 function makeFreight(kind="freight") {
   const wagon=new B.TransformNode("carroça madeireira",scene);
   box("wagon bed",.39,.10,.47,0,.27,-.26,M.wood,wagon);
   for(const x of [-.19,.19])box("wagon side",.034,.16,.48,x,.354,-.26,M.light,wagon);
   const wheels=[];
   for(const x of [-.224,.224])for(const z of [-.43,-.10]){
     const wheel=new B.TransformNode("wagon wheel",scene);
     wheel.parent=wagon;wheel.position.set(x,.148,z);
     const rim=B.MeshBuilder.CreateTorus("iron tire",{diameter:.267,thickness:.023,tessellation:14},scene);
     rim.parent=wheel;rim.rotation.z=Math.PI/2;rim.material=M.dark;rim.isPickable=false;
     for(let i=0;i<4;i++){
       const spoke=box("oak spoke",.019,.126,.019,0,0,0,M.wood,wheel,false);
       spoke.rotation.x=i*Math.PI/4;
     }
     wheels.push(wheel);
   }
   for(const x of [-.14,.14])box("drawbar",.029,.03,.44,x,.212,.04,M.dark,wagon,false);
   if(kind==="freight"){for(let i=0;i<3;i++){
     const log=cyl("freight log",.077,.42,(i-1)*.103,.367,-.26,M.wood,wagon,7);
     log.rotation.x=Math.PI/2;
   }}else if(kind==="fire"){cyl("water barrel",.25,.25,0,.42,-.26,M.wood,wagon,12);box("pump",.08,.12,.25,0,.58,-.25,M.metal,wagon,false);}
   else {box("medical stretcher",.29,.045,.40,0,.36,-.26,M.light,wagon,false);box("medical canopy",.37,.05,.44,0,.67,-.26,M.light,wagon,false);for(const x of [-.15,.15])for(const z of [-.43,-.10])box("canopy support",.025,.32,.025,x,.5,z,M.dark,wagon,false);}
   if(kind!=="freight"){box("driver body",.12,.17,.10,0,.47,-.01,kind==="fire"?M.roof:M.light,wagon,false);cyl("driver head",.10,.10,0,.60,-.01,M.wood,wagon,8);cyl("driver hat",.16,.025,0,.66,-.01,M.dark,wagon,8);}
   const horse=new B.TransformNode("draft horse",scene);
   horse.parent=wagon;horse.position.set(0,0,.36);
   box("horse torso",.212,.245,.399,0,.381,0,M.horse,horse);
   const neck=box("horse neck",.119,.232,.157,0,.488,.154,M.horse,horse);
   neck.rotation.x=-.35;
   const head=box("horse head",.105,.115,.179,0,.586,.237,M.horse,horse);
   head.rotation.x=.22;
   box("horse mane",.071,.235,.053,0,.506,.098,M.dark,horse);
   for(const x of [-.034,.034])box("horse ear",.025,.073,.03,x,.657,.205,M.horse,horse);
   box("horse tail",.036,.16,.043,0,.318,-.222,M.dark,horse);
   box("harness",.227,.052,.075,0,.389,.114,M.dark,horse);
   const legs=[];
   for(const x of [-.074,.074])for(const z of [-.13,.144]){
     const pivot=new B.TransformNode("horse leg",scene);
     pivot.parent=horse;pivot.position.set(x,.274,z);
     box("horse shank",.045,.23,.056,0,-.105,0,M.horse,pivot,false);
     box("hoof",.055,.042,.067,0,-.221,.012,M.dark,pivot,false);
     legs.push(pivot);
   }
   return {wagon,wheels,legs,head};
 }
 function startFreight(amount,source) {
   if(amount<=0||!source||city.town.shipment)return;
   for(const [key,tile] of Object.entries(city.tiles).sort(([,a],[,b])=>Number(b.type==="depot")-Number(a.type==="depot"))){
     if(!["depot","store","general"].includes(tile.type))continue;
     const path=F.route(city,C,source,key);
     if(path.length<2)continue;
     city.wood-=amount;
     city.town.shipment={source,destination:key,amount,elapsed:world.elapsed,duration:Math.max(2,path.length*.7)};
     freightPath=path;
     record("freight-dispatch",{source,destination:key,amount});
     return;
   }
 }
 function finishFreight() {
   const shipment=city.town.shipment;
   if(!shipment)return;
   if(!freightPath.length||freightPath.some(tile=>C.at(city,tile.x,tile.z)?.type!=="road")){
     freightPath=F.route(city,C,shipment.source,shipment.destination);
   }
   if(freightPath.length<2){if(!shipment.blocked){shipment.blocked=true;record("freight-blocked",{source:shipment.source,destination:shipment.destination});}if(freightModel)freightModel.wagon.setEnabled(false);return;}
   if(shipment.blocked){shipment.blocked=false;shipment.elapsed=world.elapsed;shipment.duration=Math.max(2,freightPath.length*.7);if(freightModel)freightModel.wagon.setEnabled(true);}
   if(world.elapsed<shipment.elapsed+shipment.duration)return;
   const arrived=Math.min(shipment.amount,Math.max(0,C.stats(city).storage-city.wood));
   city.wood+=arrived;
   shipment.amount-=arrived;
   if(shipment.amount)return;
   delete city.town.shipment;
   freightPath=[];
   if(freightModel){clearNode(freightModel.wagon);freightModel=null;}
   record("freight-complete",{amount:arrived,destination:shipment.destination});
 }
 function animateFreight() {
   const shipment=city.town.shipment;
   if(!shipment||freightPath.length<2)return;
   freightModel??=makeFreight();freightModel.wagon.setEnabled(!shipment.blocked);
   const step=Math.max(0,Math.min(freightPath.length-1.001,(world.elapsed-shipment.elapsed)/shipment.duration*(freightPath.length-1)));
   const index=Math.floor(step), offset=step-index;
   const a=freightPath[index],b=freightPath[index+1],dx=b.x-a.x,dz=b.z-a.z;
   const {wagon,wheels,legs,head}=freightModel;
   wagon.position.set(a.x+dx*offset+dz*.17,0,a.z+dz*offset-dx*.17);
   wagon.rotation.y=Math.atan2(dx,dz);
   wheels.forEach(wheel=>wheel.rotation.x=step*6);
   legs.forEach((leg,i)=>leg.rotation.x=.36*Math.sin(step*19+(i%2===Math.floor(i/2)?0:Math.PI)));
   head.rotation.x=.22+Math.sin(step*14)*.08;
 }
 const emergencyWagons=new Map();
 function animateEmergencyWagons(){
   const wanted=new Set();
   for(const event of city.town.events){
     if(!["fire","illness"].includes(event.type)||event.status!=="travel")continue;
     const path=(event.route||[]).map(k=>city.tiles[k]);
     if(!path.length||path.some(p=>p?.type!=="road"))continue;
     wanted.add(event.id);
     let model=emergencyWagons.get(event.id);
     if(!model){model=makeFreight(event.type);emergencyWagons.set(event.id,model);}
     const {wagon,wheels,legs,head}=model,step=Math.max(0,Math.min(path.length-1,(world.elapsed-(event.departed??event.dispatched))/Math.max(1,event.due-(event.departed??event.dispatched))*(path.length-1)));
     const i=Math.floor(step),a=path[i],b=path[Math.min(i+1,path.length-1)],offset=step-i,dx=b.x-a.x,dz=b.z-a.z;
     wagon.position.set(a.x+dx*offset+dz*.17,0,a.z+dz*offset-dx*.17);
     if(dx||dz)wagon.rotation.y=Math.atan2(dx,dz);
     wheels.forEach(w=>w.rotation.x=step*6);legs.forEach((leg,j)=>leg.rotation.x=.36*Math.sin(step*19+(j%2===Math.floor(j/2)?0:Math.PI)));head.rotation.x=.22+Math.sin(step*14)*.08;
   }
   for(const [id,model] of emergencyWagons)if(!wanted.has(id)){clearNode(model.wagon);emergencyWagons.delete(id);}
 }
 function tickTown(steps=1,fast=false) {
   const before=city.cash;
   processLifeDays(fast);
   finishFreight();
   const wood=city.wood;
   const date=W.calendar(world.elapsed), stats=C.stats(city);
   operation=F.activity(city,date,workforce,stats,conditions);
   const constructionChanged=F.constructionTick(city,C,workforce,operation,stats,world.elapsed,(event,p)=>{record("construction-"+event,{type:p.type,x:p.x,z:p.z,stage:p.stage});if(event==="complete"){reviseProgress("construction",12);W.entry(career,world.elapsed,"Obra concluída — "+C.catalog[p.type].name);} });
   if(constructionChanged){if(fast&&document.hidden){buildWorkforce();advanceDirty=true;}else rebuild();if(!fast)save();}else if(Object.keys(city.town.construction.plots).length&&!(fast&&document.hidden))syncAgents();
   F.eventTick(city,C,residents,workforce,operation.effective,conditions,world.elapsed,onIncident);
   const completed=city.queue.find(job=>job.left<=steps*(operation.effective[C.key(job.x,job.z)]?.rate||0));
   C.tick(city,operation,steps);
   const made=Math.max(0,city.wood-wood);
   if(made){
     reviseProgress("production",6);
     if(completed)startFreight(made,C.key(completed.x,completed.z));
   }
   sampleCareer(city.cash-before,made);
   if(fast)return;
   const active=city.town.events.filter(event=>!["done","closed"].includes(event.status)).length;
   $("occurrences").dataset.count=active||"";
   if(!$("occurrencePanel").classList.contains("hidden"))refreshEvents();
   updateDestinations();
   if(city.ticks%10===0)record("npc-motion",{hour:date.hour,minute:date.minute,population:residents.length,rendered:agents.length,visible:agents.filter(a=>a.p.isEnabled()).length,moving:agents.filter(a=>a.path.length>0&&!a.blocked).length,blocked:agents.filter(a=>a.blocked).length,states:agents.reduce((n,a)=>(n[a.state]=(n[a.state]||0)+1,n),{})});
   refresh();
   if(city.ticks%5===0)save();
 }

 const W = FrontierWorld;
 let fastForward=false,stopAdvance=false,advanceDirty=false,advanceTimer=null,advanceResolve=null,advanceLastSave=0,advanceLastNotice=0;
 let world = null, career = null, worldLast = 0, conditions = W.weather(1880,0);
 let nextWeather = 0, adminTab = 0, manualNight = null;
 const lighting = {wet:0,snow:0};
 const snowMaterial=mat("soft snow","#EDF5F7");snowMaterial.alpha=0;const snowGround=B.MeshBuilder.CreateGround("snow cover",{width:32,height:32},scene);snowGround.position.set(15.5,-.025,15.5);snowGround.material=snowMaterial;snowGround.isPickable=false;snowGround.setEnabled(false);const snowflakes=[];
 const profiles = {Econômico:[.72,24,false],Equilibrado:[1,48,true],Alto:[1.15,80,true],Ultra:[1.35,120,true]};
 let quality = "Equilibrado";
 const rainPool = [], impactPool = [], tumbleweeds = [];
 let impactCursor=0, nextGust=0;
 const splashMaterial = mat("rain impacts","#BDD1DE");
 splashMaterial.disableLighting=true;
 splashMaterial.emissiveColor.set(.3,.44,.56);
 splashMaterial.alpha=.37;
 function particleBudget(){return Math.max(12,Math.floor(profiles[quality][1]*.83*qualityScale));}
 function impact(x,z,y) {
   if(!impactPool.length)return;
   const hit=impactPool[impactCursor++%impactPool.length];
   hit.life=.55;
   hit.mesh.position.set(x,y,z);
   hit.mesh.scaling.setAll(.38);
   hit.mesh.setEnabled(true);
 }
 function initTumbleweeds(){
   if(tumbleweeds.length)return;
   for(let i=0;i<5;i++){
     const root=new B.TransformNode("rolling sagebrush",scene);
     for(let j=0;j<11;j++){
       const a=j*2.4;
       const start=new B.Vector3(Math.cos(a)*.08,(j%3)*.07,Math.sin(a)*.09);
       limb(root,start,start.add(new B.Vector3(Math.cos(a)*.13,.09,Math.sin(a)*.15)),.012,straw);
     }
     root.position.set(9+i*4,.14,9+i*2);
     tumbleweeds.push(root);
   }
 }

 const rainMaterial = mat("rain streaks","#BECDE1");
 rainMaterial.disableLighting = true;
 rainMaterial.emissiveColor.set(.39,.54,.67);
 rainMaterial.alpha = .58;

 function processLifeDays(fast=false){
   const life=city.town.life,day=W.calendar(world.elapsed).index;if(!life||life.lastDay>=day)return;
   let changed=false;while(life.lastDay<day){const next=life.lastDay+1,weather=W.weather(world.seed,next*W.DAY-480+720);F.lifeDay(city,C,workforce,C.stats(city),weather,next,e=>{const title={birth:"Nascimento",death:"Falecimento",burial:"Sepultamento",adult:"Tornou-se adulto",retirement:"Aposentadoria"}[e.kind];if(e.kind==="adult"||e.kind==="retirement")notify(e.name+" · "+title);record("life-"+e.kind,e);W.entry(career,next*W.DAY-480,title+" — "+e.name);});buildWorkforce();changed=true;}
   if(changed){if(fast&&document.hidden)advanceDirty=true;else{rebuild();refresh();}if(!fast)save();}
 }
 function advanceNative(method,...args){try{return window.EFGAdvance?.[method](...args);}catch(e){record("advance-native-error",{method,message:String(e)});}}
 function finishAdvance(failed=false){
   if(advanceTimer!==null){clearTimeout(advanceTimer);advanceTimer=null;}
   fastForward=false;worldLast=performance.now();delete city.advance;
   if(started){if(!document.hidden){rebuild();updateWeather();refresh();advanceDirty=false;}else advanceDirty=true;
     const saved=save();const complete=!stopAdvance&&!failed&&saved;advanceNative("finish",complete);if(!document.hidden)notify(!saved?"Falha ao salvar o avanço":complete?"Calendário atualizado":"Avanço interrompido");}
   $("advancePanel").classList.add("hidden");const done=advanceResolve;advanceResolve=null;done?.();
 }
 function pumpAdvance(){
   if(!started||!fastForward)return;
   const job=city.advance;if(!W.validAdvance(job,world.elapsed)){stopAdvance=true;finishAdvance(true);return;}
   if(stopAdvance||advanceNative("cancelled")===true){stopAdvance=true;finishAdvance();return;}
   try{
     const now=Date.now(),cap=document.hidden?8:1,budget=W.advanceBudget(job,world.elapsed,now,cap),startedAt=performance.now();
     for(let i=0;i<budget&&world.elapsed<job.target;i++){
       const minutes=Math.min(job.step,job.target-world.elapsed),prior=W.calendar(world.elapsed).index;
       world.elapsed+=minutes;conditions=W.weather(world.seed,world.elapsed);
       tickTown(Math.max(1,Math.round(minutes*world.rate/1000)),true);
       job.due+=job.interval;
       if(W.calendar(world.elapsed).index!==prior||Date.now()-advanceLastSave>=2000){if(!save())throw Error("Não foi possível salvar o avanço");advanceLastSave=Date.now();}
       if(performance.now()-startedAt>45)break;
     }
     if(!document.hidden){if(advanceDirty){rebuild();advanceDirty=false;}if(budget){updateDestinations();refresh();updateWeather();}}
     const progress=Math.min(100,Math.floor(100*(world.elapsed-job.initial)/(job.target-job.initial)));
     if(!document.hidden)$("advanceStatus").textContent=progress+"% · "+dateLabel(W.calendar(world.elapsed));
     if(Date.now()-advanceLastNotice>=1000||progress===100){advanceNative("progress",progress);advanceLastNotice=Date.now();}
     if(world.elapsed>=job.target){finishAdvance();return;}
     if(advanceTimer!==null)clearTimeout(advanceTimer);
     advanceTimer=setTimeout(()=>{advanceTimer=null;pumpAdvance();},document.hidden?250:Math.max(15,Math.min(job.interval,job.due-Date.now())));
   }catch(e){stopAdvance=true;record("calendar-error",{message:String(e)});finishAdvance(true);}
 }
 window.__efgBackgroundPump=()=>{if(fastForward&&document.hidden)pumpAdvance();};
 function startAdvance(job){
   selectMode(null);$("weatherPanel").classList.add("hidden");$("cityAdmin").classList.add("hidden");$("advancePanel").classList.remove("hidden");
   city.advance=job;fastForward=true;stopAdvance=false;advanceLastSave=Date.now();advanceLastNotice=0;
   if(!save()){stopAdvance=true;finishAdvance(true);return Promise.resolve();}
   advanceNative("start",city.name);
   return new Promise(resolve=>{advanceResolve=resolve;pumpAdvance();});
 }
 async function advanceCalendar(days){
   if(!started||fastForward)return;
   const job=W.beginAdvance(world.elapsed,days,Date.now());if(job)return startAdvance(job);
 }
 $("batchUpgrade").onclick=()=>{if(fastForward)return;const category=$("batchCategory").value,level=Number($("batchLevel").value);const result=C.upgradeBatch(city,category,level);for(const key of result.upgraded){reviseProgress("upgrade",10);record("batch-upgrade",{key,category,level});}if(result.upgraded.length){rebuild();refresh();save();}notify(result.upgraded.length+" melhorias · "+result.skipped+" sem requisitos");renderWeather();};
 $("expandTerritory").onclick=()=>{if(fastForward)return;if(F.expandTerritory(city,C)){record("territory-expansion",{size:C.territorySize(city)});rebuild();refresh();save();notify("Território ampliado");renderWeather();}else notify("Requisitos de expansão insuficientes");};
 $("zonePlan").onclick=()=>{const enabled=!zoneOverlay.isEnabled();if(enabled)drawZonePlan();zoneOverlay.setEnabled(enabled);$("zonePlan").textContent=enabled?"Ocultar setores":"Mostrar setores";$("weatherPanel").classList.add("hidden");};
 $("autoBuild").onchange=()=>{city.town.construction.auto=$("autoBuild").checked;save();};
 $("stagedBuild").onchange=()=>{city.town.construction.manual=$("stagedBuild").checked;save();};
 for(const b of document.querySelectorAll("[data-advance]"))b.onclick=()=>advanceCalendar(Number(b.dataset.advance));
 $("stopAdvance").onclick=()=>{stopAdvance=true;pumpAdvance();};
 function dateLabel(date) {
   const pad = n => String(n).padStart(2,"0");
   return pad(date.day)+"/"+pad(date.month)+"/"+date.year+" · "+pad(date.hour)+":"+pad(date.minute);
 }
 function initWorld(migrated) {
   const seed = Array.from(city.name).reduce((n,ch)=>Math.imul(n,31)+ch.codePointAt(0)|0,1880);
   const pending=W.validAdvance(city.advance,city.world?.elapsed);world = W.restore(city.world,pending?city.world.stamp:Date.now(),seed);if(pending)world.stamp=Date.now();else delete city.advance;
   city.world = world;
   F.initialize(city,C,migrated,world.elapsed);
   F.enableLife(city,C,W.calendar(world.elapsed).index);
   F.enableConstruction(city,world.elapsed);
   $("autoBuild").checked=city.town.construction.auto;$("stagedBuild").checked=city.town.construction.manual;
   buildWorkforce();
   const first = !city.career;
   career = W.career(city.career,world.elapsed,city.cash,migrated);
   city.career = career;
   if(!Number.isFinite(career.initialPop))career.initialPop=C.stats(city).pop;
   if(first) W.entry(career,world.elapsed,migrated?"Início da coleta em uma cidade existente":"Fundação municipal");
   quality = Object.hasOwn(profiles,city.graphics)?city.graphics:"Equilibrado";
   applyGrade();
   for(const [id,k,v] of [["waterVolume","water",.22],["musicVolume","music",.38],["ambientVolume","ambient",.25],["effectsVolume","effects",.35]])$(id).value=Number.isFinite(city.audio?.[k])?city.audio[k]:v;
   $("graphics").value = quality;
   profileScale=profiles[quality][0];
   shadows.usePercentageCloserFiltering=profiles[quality][2];
   fitResolution();
   initTumbleweeds();
   worldLast = performance.now();
   sampleCareer();
   updateWeather();
 }
 function sampleCareer(delta=0,produced=0,label="",investment=false,upgraded=false) {
   if(!career)return;
   const stats = C.stats(city), previous = career.days.at(-1);
   if(previous&&stats.level>previous.level) W.entry(career,world.elapsed,"Nível "+stats.level);
   if(previous&&stats.pop!==previous.pop) W.entry(career,world.elapsed,"População: "+stats.pop);
   if(label) W.entry(career,world.elapsed,label);
   if(investment) career.invested+=Math.max(-delta,0);
   if(upgraded) career.upgrades++;
   if(city.cash>career.recordCash)career.recordCash=city.cash;
   W.sample(career,world.elapsed,stats,city.cash,delta,produced);
 }
 function updateWeather() {
   conditions = W.weather(world.seed,world.elapsed);
   const date = W.calendar(world.elapsed), sunlight = W.light(world.elapsed);
   $("weatherBrief").textContent = dateLabel(date)+" · "+Math.round(conditions.temperature)+" °C · "+conditions.label+" · "+directionName(conditions.from)+" "+conditions.speed.toFixed(1)+" m/s";
   const daylight = manualNight===null?sunlight.daylight:manualNight?0:1;
   const gold = sunlight.warmth*daylight;
   sun.direction.set(-Math.cos((date.hour+date.minute/60-6)*Math.PI/12),-.18-Math.max(0,sunlight.elevation),.52).normalize();
   sun.intensity = .12+.83*daylight*(1-.62*conditions.cloud);
   ambient.intensity = .22+.35*daylight;
   sun.diffuse.set(1,.86+.14*(1-gold),.72+.28*(1-gold));
   scene.clearColor.set(.085+.58*daylight,.11+.61*daylight,.19+.64*daylight,1);
   scene.fogColor.set(.27+.42*daylight,.29+.43*daylight,.34+.36*daylight);
   if(conditions.dust>.4)scene.fogColor.set(.63,.47,.32);
   scene.fogDensity = .0045+conditions.rain*.017+conditions.dust*.061;
   lighting.wet += (conditions.rain-lighting.wet)*.22;
   lighting.snow+= (Math.max(city.town?.life?.snowpack||0,(conditions.snow||0)*.5)-lighting.snow)*.12;snowGround.setEnabled(lighting.snow>.015);snowMaterial.alpha=lighting.snow*.72;
   puddleMaterial.alpha=lighting.wet*.62;
   for(const material of roadSurfaces.values()){
     material.diffuseColor.set(1-lighting.wet*.36,1-lighting.wet*.36,1-lighting.wet*.36+lighting.snow*.10);
     material.specularColor.setAll(.028+lighting.wet*.18);
   }
   riverMat.specularColor.setAll(.08+.22*daylight+.15*lighting.wet);
   if(graphicsReady)visual.illuminate(daylight);
   M.window.emissiveColor.set((1-daylight)*.16,(1-daylight)*.08,(1-daylight)*.03);
   electricGlass.emissiveColor.set((1-daylight)*.88,(1-daylight)*.47,(1-daylight)*.14);
   oilGlow.emissiveColor.set((1-daylight)*.81,(1-daylight)*.32,(1-daylight)*.07);
   if(!$("weatherPanel").classList.contains("hidden"))renderWeather();
   if(!$("cityAdmin").classList.contains("hidden"))renderAdmin();
 }
 const zoneOverlay=B.MeshBuilder.CreateGround("urban zoning overlay",{width:32,height:32},scene);zoneOverlay.position.set(15.5,.13,15.5);zoneOverlay.isPickable=false;const zoneTexture=new B.DynamicTexture("urban zoning texture",{width:512,height:512},scene,false);const zoneMat=new B.StandardMaterial("urban zoning material",scene);zoneMat.diffuseTexture=zoneTexture;zoneMat.emissiveTexture=zoneTexture;zoneMat.disableLighting=true;zoneMat.alpha=.45;zoneMat.specularColor=B.Color3.Black();zoneOverlay.material=zoneMat;zoneOverlay.setEnabled(false);
 function syncTerritory(){const size=C.territorySize(city);if(size===renderedTerritory)return;renderedTerritory=size;const factor=size/32,mid=(size-1)/2;ground.scaling.x=ground.scaling.z=factor;ground.position.x=ground.position.z=mid;zoneOverlay.scaling.x=zoneOverlay.scaling.z=factor;zoneOverlay.position.x=zoneOverlay.position.z=mid;snowGround.scaling.x=snowGround.scaling.z=factor;snowGround.position.x=snowGround.position.z=mid;const enabled=buildGrid.isEnabled();buildGrid.dispose();buildGrid=createBuildGrid(size);buildGrid.setEnabled(enabled);if(zoneOverlay.isEnabled())drawZonePlan();clampCamera();}
 function drawZonePlan(){const ctx=zoneTexture.getContext(),size=C.territorySize(city),unit=512/size,colors={residential:"#60A65D",commerce:"#D9A63D",civic:"#B0A6E8",industry:"#9C6545",energy:"#E0D441",water:"#479ED1",sanitation:"#5F9A9A",waste:"#777777",food:"#8DA84D"};ctx.clearRect(0,0,512,512);for(let z=0;z<size;z++)for(let x=0;x<size;x++){const use=F.landUse(C,x,z);ctx.fillStyle=use==="avenue"?"#EED6A0":use==="street"?"#795B3E":use==="reserve"?"#556D42":use==="plaza"?"#91D369":colors[F.districtAt(C,x,z)];ctx.fillRect(x*unit,(size-1-z)*unit,unit+.3,unit+.3);}zoneTexture.update();}
 function renderWeather() {
   if(!world)return;
   const date = W.calendar(world.elapsed);
   const rows = [["Calendário",date.weekday+" · "+dateLabel(date)+" · "+date.season],
     ["Período",W.light(world.elapsed).phase],["Condição",conditions.label],
     ["Temperatura",conditions.temperature.toFixed(1)+" °C"],["Umidade",Math.round(conditions.humidity*100)+"%"],
     ["Nebulosidade",Math.round(conditions.cloud*100)+"%"],["Vento de "+directionName(conditions.from),conditions.speed.toFixed(1)+" m/s"]];
   for(let i=1;i<=3;i++){
     const forecast = W.weatherSlot(world.seed,conditions.slot+i);
     const time = (conditions.slot+i)*W.SLOT-480;
     rows.push([dateLabel(W.calendar(time)),forecast.label]);
   }
   const q=F.expansionQuote(city,C);rows.push(["Território",q.size+" × "+q.size+" · "+q.size*q.size+" lotes"]);$("expandTerritory").disabled=!q.ok;$("expandTerritory").textContent=q.next?"Expandir para "+q.next+" × "+q.next+" · $ "+q.cost+" · Nível "+q.minLevel+" / "+q.minPop+" moradores":"Território máximo";$("weatherDetails").replaceChildren(infoRows(rows));
   const list=$("constructionList");list.replaceChildren();const projects=Object.entries(city.town.construction?.plots||{});for(const [key,p] of projects){const row=document.createElement("div");row.textContent=C.catalog[p.type].name+" · "+p.status+" · "+Math.floor(p.work/240*100)+"% · "+p.workers.length+" trabalhadores ";const cancel=document.createElement("button");cancel.textContent="Cancelar";cancel.onclick=()=>{if(F.cancelConstruction(city,C,key)){rebuild();save();renderWeather();}};row.append(cancel);list.append(row);}if(!projects.length)list.textContent="Nenhuma obra ativa.";const reason=document.createElement("p");reason.textContent=city.town.construction?.reason||"Aguardando planejamento";list.append(reason);
 }
 function directionName(degrees) {
   return ["N","NE","L","SE","S","SO","O","NO"][Math.round(degrees/45)%8];
 }
 function infoRows(rows) {
   const details = document.createElement("dl");
   details.className = "world-rows";
   for(const [label,value] of rows){
     const title = document.createElement("dt"), data = document.createElement("dd");
     title.textContent = label;
     data.textContent = value;
     details.append(title,data);
   }
   return details;
 }
 function trend(name,key,color) {
   const label = document.createElement("p");
   label.textContent = name;
   const chart = document.createElement("canvas");
   chart.className = "city-chart";
   chart.width = 380;
   chart.height = 64;
   chart.setAttribute("aria-label",name);
   const values = career.days.map(row=>row[key]);
   const min = Math.min(...values), max = Math.max(...values);
   const ctx = chart.getContext("2d");
   ctx.strokeStyle = color;
   ctx.lineWidth = 2;
   ctx.beginPath();
   for(const [index,value] of values.entries()){
     const x = 5+370*index/Math.max(1,values.length-1);
     const y = 59-54*(value-min)/Math.max(1,max-min);
     if(index===0)ctx.moveTo(x,y);
     else ctx.lineTo(x,y);
   }
   if(values.length===1)ctx.lineTo(12,59);
   ctx.stroke();
   $("adminContent").append(label,chart);
 }
 function renderAdmin() {
   const stats = C.stats(city), date = W.calendar(world.elapsed), tiles = Object.values(city.tiles);
   const demo=F.demographics(residents,workforce,city.town.hires);
   const homes = tiles.filter(tile=>C.isHome(tile.type));
   const money = n=>"$ "+n.toLocaleString("pt-BR");
   const count = type=>tiles.filter(tile=>tile.type===type).length;
   const property = tiles.reduce((sum,t)=>sum+C.catalog[t.type].cost+(t.level-1)*100,0);
   const duration = Math.floor(world.elapsed-worldBeginning());
   const totals = career.months.filter(row=>Math.floor(row.key/12)===Math.floor(date.index/(12*W.MONTH)));
   const balance = rows=>money(rows.reduce((sum,row)=>sum+row.income-row.expense,0));
   const services = ["water","power","sewage","waste","health","security","fire"];
   const serviceRows = services.map(id=>{
     const label = C.categories[categoryById(id)].name;
     const utility = stats[id];
     const covered = Object.values(stats.local[id]||{}).filter(Boolean).length;
     return [label,utility?utility.supplied+"/"+utility.demand+" atendidos · "+utility.capacity+" capacidade · "+utility.coverage+"%":
       covered+"/"+homes.length+" moradias atendidas"];
   });
   const sections = [
     [["Cidade",city.name],["Nível",stats.level],["Administração",stats.level<5?"Conselho pioneiro":"Prefeitura"],
      [career.migrated?"Fundação anterior à coleta":"Fundação",career.migrated?"Data indisponível":dateLabel(W.calendar(0))],
      ["Tempo registrado",Math.floor(duration/1440)+" d · "+Math.floor(duration%1440/60)+" h"],
      ["Missões pendentes",["firstRoad","firstIndustry","firstMaterials","foodChain","warmTown","firstSchool","funeralCare"].reduce((total,key)=>total+Number(!city.town.claims[key]),0)],
      ["Próximo nível",stats.level===50?"Nível máximo":F.progression(city.town.xp).remaining+" XP"],["Experiência",city.town.xp+" XP"],
      ["População",stats.pop],["Felicidade",stats.satisfaction+"%"],["Patrimônio estimado",money(city.cash+property)]],
     [["População",stats.pop],["Capacidade residencial",homes.reduce((sum,t)=>sum+C.homePopulation(t),0)],
      ["Nascimentos",city.town.life?.births||0],["Falecimentos",city.town.life?.deaths||0],["Sepultamentos",city.town.life?.buried||0],["Aguardando sepultamento",city.town.life?.pending.length||0],["Com fome",city.town.life?.metrics.hungry||0],["Com frio",city.town.life?.metrics.cold||0],["Famílias",demo.families],["Crianças",demo.children],["Adultos",demo.adults],["Idosos",demo.elders],["Responsáveis pelo lar",demo.caregivers],["Mão de obra disponível",demo.active],["Empregados",demo.employed],["Desempregados",demo.unemployed],["Vagas de trabalho",demo.vacancies],["Taxa de emprego",demo.active?Math.round(100*demo.employed/demo.active)+"%":"—"],["Residências",homes.length],...[1,2,3].map(level=>["Nível "+level,homes.filter(t=>t.level===level).length]),
      ["Crescimento desde a coleta",stats.pop-(career.initialPop??stats.pop)],
      ["Prontas para aprimorar",homes.filter(t=>C.canUpgrade(city,t.x,t.z,stats)).length]],
     [["Caixa",money(city.cash)],["Receitas",money(career.income)],["Despesas",money(career.expenses)],["Recorde de caixa",money(career.recordCash)],
      ["Saldo diário",balance(career.days.slice(-1))],["Saldo mensal",balance(career.months.slice(-1))],
      ["Saldo anual",balance(totals)],["Investimentos",money(career.invested)],["Materiais produzidos",career.produced],
      ["Estoque",city.wood+"/"+stats.storage],["Alimentos disponíveis",city.town.life?.metrics.food||0],["Pães",city.town.life?.metrics.bread||0],["Carnes preparadas",city.town.life?.metrics.meat||0],["Cereais",city.town.life?.metrics.grain||0]],
     [...serviceRows,["Escolas",schooling?.schools.length??0],["Crianças em idade escolar",schooling?.students??0],["Matriculadas",schooling?.enrolled??0],["Vagas escolares operacionais",schooling?.capacity??0],["Cobertura escolar",Math.round(100*(schooling?.coverage??0))+"%"]],
     [["Edifícios",tiles.length-count("road")],["Extensão viária",count("road")+" trechos"],
      ["Aprimoramentos registrados",career.upgrades],["Moradias afetadas por poluição",Object.values(stats.pollution).filter(n=>n>0).length],
      ["Valor imobiliário médio",homes.length?Math.round(Object.values(stats.landValue).reduce((a,b)=>a+b,0)/homes.length)+"/100":"Sem moradias"],
      ...C.categories.map(cat=>[cat.name,cat.types.reduce((n,type)=>n+count(type),0)])],
     [["Início da coleta",dateLabel(W.calendar(career.since))],...career.events.slice().reverse().map(e=>[dateLabel(W.calendar(e.elapsed)),e.label])]
   ];
   $("adminContent").replaceChildren(infoRows(sections[adminTab]));
   if(adminTab===0)trend("Felicidade · amostras diárias","happy","#efc871");
   if(adminTab===1)trend("População · amostras diárias","pop","#a5cd80");
   if(adminTab===2)trend("Caixa · amostras diárias","cash","#efc871");
   if(adminTab===3)for(const [i,id] of services.entries()){
     const label = document.createElement("label"), bar = document.createElement("progress");
     label.textContent = serviceRows[i][0]+" ";
     bar.max=100;
     bar.value=stats[id]?.coverage??(homes.length?100*Object.values(stats.local[id]).filter(Boolean).length/homes.length:0);
     label.append(bar);
     $("adminContent").append(label);
   }
 }
 function worldBeginning(){return career.migrated?career.since:0;}
 for(const [i,label] of ["Visão geral","Demografia","Economia","Serviços","Desenvolvimento","Histórico"].entries()){
   const button = workspaceButton(["government","people","money","services","construct","diagnostics"][i],label,()=>{
     adminTab=i;
     for(const tab of $("adminTabs").children)tab.classList.toggle("active",tab===button);
     renderAdmin();
   });
   button.classList.toggle("active",i===0);
   $("adminTabs").append(button);
 }
 $("cityName").onclick=()=>{
   if(!world)return;
   closeCategory();
   $("weatherPanel").classList.add("hidden");
   $("cityAdmin").classList.remove("hidden");
   renderAdmin();
 };
 $("worldHud").onclick=()=>{
   if(!world)return;
   $("cityAdmin").classList.add("hidden");
   $("occurrencePanel").classList.add("hidden");
   $("weatherPanel").classList.toggle("hidden");
   renderWeather();
 };
 $("adminClose").onclick=()=>$("cityAdmin").classList.add("hidden");
 $("weatherClose").onclick=()=>$("weatherPanel").classList.add("hidden");
 function applyGrade() {
   const grade=city.town.grade||{};
   const processing=scene.imageProcessingConfiguration;
   processing.exposure=grade.exposure??1;
   processing.contrast=grade.contrast??1.04;
   processing.toneMappingEnabled=!!grade.tone;
   processing.colorCurvesEnabled=grade.saturation!==undefined&&grade.saturation!==0;
   processing.colorCurves??=new B.ColorCurves();
   processing.colorCurves.globalSaturation=grade.saturation??0;
   for(const id of ["exposure","contrast","saturation"])$(id).value=processing.colorCurves&&id==="saturation"?grade.saturation??0:processing[id];
   $("tone").checked=!!grade.tone;
 }
 for(const id of ["exposure","contrast","saturation","tone"]){
   $(id).onchange=()=>{
     const value=id==="tone"?$(id).checked:Number($(id).value);
     city.town.grade={...city.town.grade,[id]:value};
     applyGrade();
     save();
   };
 }
 $("graphics").onchange=()=>{
   quality=$("graphics").value;
   city.graphics=quality;
   profileScale=profiles[quality][0];
   shadows.usePercentageCloserFiltering=profiles[quality][2];
   fitResolution();
   save();
 };

 function environmentalFrame(now,dt) {
   if(!world||document.hidden)return;
   if(!fastForward)world.elapsed+=Math.max(0,now-worldLast)/world.rate;
   worldLast=now;
   if(now>=nextWeather){updateWeather();nextWeather=now+500;}
   // North is world +Z. Rotate it into the camera's screen basis.
   $("compass").style.transform="rotate("+(-cam.alpha-Math.PI/2)+"rad)";
   $("compass").title="N ↑ · S ↓ · L → · O ←";
   $("worldHud").setAttribute("aria-label","Estação meteorológica. Vento de "+directionName(conditions.from)+" "+conditions.speed.toFixed(1)+" m/s");
   for(const flag of windProps){
     flag.rotation.y=Math.atan2(conditions.x,conditions.z)+Math.sin(now*.008)*.15;
     flag.rotation.x=.18*Math.sin(now*.011+flag.position.z)*Math.min(1,conditions.speed/5);
   }
   const snowCount=Math.min(60,Math.round((conditions.snow||0)*profiles[quality][1]*qualityScale));
   while(snowflakes.length<snowCount){const flake=box("snowflake",.035,.035,.035,0,-1,0,M.light,null,false);flake.receiveShadows=false;snowflakes.push(flake);}
   for(const [i,p] of snowflakes.entries()){p.setEnabled(i<snowCount);if(i>=snowCount)continue;p.position.y-=dt*.9;p.position.x+=conditions.x*dt*.12;p.position.z+=conditions.z*dt*.12;if(p.position.y<.1)p.position.set(cam.target.x+(random()-.5)*20,3+random()*5,cam.target.z+(random()-.5)*20);}
   const count = Math.round(conditions.rain*profiles[quality][1]*qualityScale);
   while(rainPool.length<count){
     const drop = box("rain particle",.013,.23,.013,0,0,0,rainMaterial,null,false);
     drop.receiveShadows=false;
     rainPool.push(drop);
   }
   while(impactPool.length<Math.min(24,Math.ceil(count/4))){
     const mesh=B.MeshBuilder.CreateTorus("splash ring",{diameter:.24,thickness:.009,tessellation:10},scene);
     mesh.material=splashMaterial;mesh.isPickable=false;mesh.setEnabled(false);
     impactPool.push({life:0,mesh});
   }
   for(const hit of impactPool)if(hit.life>0){
     hit.life-=dt;
     hit.mesh.scaling.addInPlaceFromFloats(dt*1.8,0,dt*1.8);
     if(hit.life<=0)hit.mesh.setEnabled(false);
   }
   for(const [i,drop] of rainPool.entries()){
     drop.setEnabled(i<count);
     if(i>=count)continue;
     drop.position.x+=conditions.x*dt*.27;
     drop.position.y-=dt*9;
     drop.position.z+=conditions.z*dt*.27;
     drop.rotation.z=conditions.x*.035;
     drop.rotation.x=conditions.z*.035;
     const tile=C.at(city,Math.round(drop.position.x),Math.round(drop.position.z));
     const hit=tile&&tile.type!=="road"?.65+(tile.level-1)*.18:.018;
     if(drop.position.y<=hit){
       if(drop.position.y>-1&&(i%3===0))impact(drop.position.x,drop.position.z,hit+.022);
       drop.position.set(cam.target.x+(random()-.5)*22,4+random()*7,cam.target.z+(random()-.5)*22);
     }
   }
   for(const item of tumbleweeds){
     const active=conditions.rain<.1&&conditions.speed>2.1;
     item.setEnabled(active);
     if(!active)continue;
     const x=item.position.x+conditions.x*dt*.29,z=item.position.z+conditions.z*dt*.29;
     const tile=C.at(city,Math.round(x),Math.round(z));
     if(x<-.5||x>C.territorySize(city)||z<-.5||z>C.territorySize(city)||(tile&&tile.type!=="road")){
       item.position.x=cam.target.x+(random()-.5)*21;
       item.position.z=cam.target.z+(random()-.5)*21;
       continue;
     }
     item.position.x=x;item.position.z=z;
     item.rotation.x+=conditions.z*dt*1.8;
     item.rotation.z-=conditions.x*dt*1.8;
   }
   if(now>nextGust&&conditions.dust>.15&&effects.length<particleBudget()){
     nextGust=now+125;
     emitAirborne(smokeMat,cam.target.x+(random()-.5)*19,.16,cam.target.z+(random()-.5)*19,1.55,.16);
   }

 }

 function plantWorld(){
   let seed=611;
   const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   for(let index=0;index<1300;index++){
     const x=next()*42-8,z=next()*42-5,scale=.48+next()*.94,angle=next()*Math.PI*2;
     if(Math.abs(x+5.8-Math.sin(z*.21)*1.05)<1.85)continue;
     if(next()>.60+.25*Math.sin(x*.76+z*.31))continue;
     worldGrass.push({x,z,scale,angle});
   }
   // Replace existing trees in place; never change the underlying lot coordinates.
   for(const entry of treeRoots.filter(t=>["cottonwood","willow"].includes(t.kind)).slice(0,36)){
     const {p,x,z,scale}=entry,tree=visual.spawn("cottonwood","frontier cottonwood",x,z,{foliage:true});
     if(!tree)continue;
     tree.scaling.setAll(scale);tree.rotation.y=p.rotation.y;
     const old=scenery.find(s=>s.p===p);
     if(old)old.p=tree;
     const wi=wind.findIndex(w=>w.p===p);if(wi>=0)wind.splice(wi,1);
     clearNode(p);
   }
   for(const [x,z] of [[1.2,16.8],[7.8,18.1],[11.4,17.6],[22.2,9.1],[26.3,24.2]]){
     const hay=visual.spawn("hay","frontier hay",x,z);
     if(hay)scenery.push({p:hay,x:Math.round(x),z:Math.round(z)});
   }
 }
 const slotKey=n=>"efg.cawboy.save."+n;
 function readSlot(n){
   try{const raw=localStorage.getItem(slotKey(n));return {raw,city:raw?C.restore(raw):null};}
   catch(error){return {raw:"unreadable",city:null};}
 }
 let saved=null;
 function selectSlot(n){
   if(started||!Number.isInteger(n)||n<1||n>3)return;
   activeSlot=n;storage=slotKey(n);
   const result=readSlot(n);saved=result.city;city=saved||C.newCity();
   $("name").value=city.name;$("name").disabled=!!saved;
   $("start").textContent=saved?"Continuar cidade":"Fundar cidade";
   $("start").disabled=!!result.raw&&!saved;
   $("startStatus").textContent=result.raw&&!saved?"Save inválido ou indisponível. Preservado sem sobrescrever.":"";
   for(const button of $("saveSlots").querySelectorAll("button")){
     const index=Number(button.dataset.slot),data=readSlot(index);button.disabled=false;
     button.classList.toggle("active",index===n);button.setAttribute("aria-pressed",String(index===n));
     button.replaceChildren();
     const title=document.createElement("strong");title.textContent="Slot "+index;
     const label=document.createElement("span");label.textContent=data.city?data.city.name:data.raw?"Save indisponível":"Nova cidade";
     const detail=document.createElement("small");detail.textContent=data.city?C.stats(data.city).pop+" moradores · Nível "+C.level(data.city):data.raw?"Preservado":"Vazio";
     button.append(title,label,detail);
   }
 }
 try{const preferred=Number(sessionStorage.getItem("efg.cawboy.activeSlot"));if(preferred>=1&&preferred<=3)activeSlot=preferred;}catch{}
 for(const button of $("saveSlots").querySelectorAll("button"))button.onclick=()=>selectSlot(Number(button.dataset.slot));
 selectSlot(activeSlot);
 $("start").onclick=async()=>{
   if(started||$("start").disabled)return;
   $("start").disabled=true;$("name").disabled=true;
   for(const button of $("saveSlots").querySelectorAll("button"))button.disabled=true;
   $("startStatus").textContent="Carregando os gráficos da cidade…";
   try{
     await visual.load();
     visual.river(riverMat);visual.terrain(outskirts);ground.material=outskirts.material;
     plantWorld();graphicsReady=true;
   }catch(error){record("graphics-load-error",{message:String(error)});graphicsReady=false;}
   if(!saved)city.name=$("name").value.trim().slice(0,40)||"Nova Fronteira";
   try{sessionStorage.setItem("efg.cawboy.activeSlot",String(activeSlot));}catch{}
   try{started=true;initWorld(!!saved);rebuild();refresh();}catch(error){started=false;record("city-start-error",{message:String(error),slot:activeSlot});$("startStatus").textContent="Falha ao abrir a cidade. Save preservado. Reabra o menu.";console.error(error);return;}
   $("intro").classList.add("hidden");save();
   record("start",{slot:activeSlot,graphics:graphicsReady,assets:visual.metrics()});if(W.validAdvance(city.advance,world.elapsed)){city.advance.due=Math.max(Date.now()-60000,Math.min(Date.now(),city.advance.due));startAdvance(city.advance);}
   if(!graphicsReady)notify("Gráficos avançados indisponíveis; cidade preservada.");
 };
 $("exitCity").onclick=()=>{
   if(!started)return;
   if(fastForward){stopAdvance=true;notify("Avanço interrompido; toque novamente para sair.");return;}
   if(!save()){notify("Não foi possível salvar. Saída cancelada.");return;}
   try{sessionStorage.setItem("efg.cawboy.activeSlot",String(activeSlot));}catch{}
   started=false;location.reload();
 };
 setInterval(()=>{if(started&&!fastForward&&!document.hidden)tickTown();if(window.EFGUpdate){try{const s=JSON.parse(window.EFGUpdate.status());$("updateStatus").textContent=s.message+" "+s.progress+"%";$("updateAvailable").classList.toggle("hidden",!s.available);}catch(e){record("update-error",{message:String(e)});}}},1000);
 document.addEventListener("visibilitychange",()=>{if(!started)return;if(document.hidden){save();}else{worldLast=performance.now();if(advanceDirty){rebuild();advanceDirty=false;updateWeather();refresh();}if(fastForward)pumpAdvance();}});window.addEventListener("resize",()=>{fitResolution();engine.resize();});
 let firstRenderMs=0,nextWaterAudio=0;
 engine.runRenderLoop(()=>{if(document.hidden){lastFrame=performance.now();return;}const now=performance.now(),dt=Math.min(.05,(now-lastFrame)/1000);lastFrame=now;if(frames.length>=180)frames.shift();frames.push(Math.round(engine.getDeltaTime()*10)/10);
 if(started && !document.hidden && frames.length===180 && now-qualityCheck>5000){
   qualityCheck=now;
   const slow=frames.filter(ms=>ms>22).length;
   const next=slow>100?Math.max(.65,qualityScale-.1):slow<12?Math.min(1,qualityScale+.05):qualityScale;
   if(next!==qualityScale){qualityScale=next;fitResolution();record("render-quality",{scale:qualityScale});}
 }
 environmentalFrame(now,dt);
 if(graphicsReady&&started)visual.update(cam,conditions,dt,now,quality);
 if(started){syncFireEffects(dt);animateFreight();animateEmergencyWagons();animateInfrastructure(dt);if(now>=nextWaterAudio){nextWaterAudio=now+100;waterSound.update();}}
 if(started&&!document.hidden)animateAgents(Math.min(.15,Math.max(0,engine.getDeltaTime()/1000)));if(!fingers.size&&now-lastGesture<220&&Math.hypot(velocity.x,velocity.z)>.002){cam.target.x+=velocity.x*.16;cam.target.z+=velocity.z*.16;velocity.x*=.82;velocity.z*=.82;clampCamera();}
 for(const w of wind)if(w.p.isEnabled()){const sway=(.7+.3*Math.sin(now*.0018+w.phase))*w.amount;w.p.rotation.z=-conditions.x*sway*.18;w.p.rotation.x=conditions.z*sway*.18;}
 for(const r of ripples){r.z+=dt*(.45+conditions.z*.024);if(r.z>48)r.z=-19;r.o.position.z=r.z;r.o.position.x=-5.8+Math.sin(r.z*.21)*1.05+r.offset;}
 for(const b of birds){const t=now*.00012+b.phase;b.p.position.set(15+Math.cos(t)*13,4.5+Math.sin(t*2)*.5,15+Math.sin(t)*13);b.p.rotation.y=-t;for(let j=0;j<2;j++)b.wings[j].rotation.z=Math.sin(now*.012+b.phase)*.45*(j?1:-1);}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.left-=dt;e.p.position.y+=dt*.5;e.p.position.x+=dt*conditions.x*.11;e.p.position.z+=dt*conditions.z*.11;e.p.scaling.scaleInPlace(1+dt);if(e.left<=0){e.p.setEnabled(false);airbornePool.push(e.p);effects.splice(i,1);}}M.blue.emissiveColor.b=.7+.25*Math.sin(now/180);powerMat.emissiveColor.r=.7+.25*Math.sin(now/160);for(const p of mills){
   if(p.name==="serra da oficina"){
     if(operation?.effective[p.parent?.name]?.rate>0&&city.queue.some(job=>C.key(job.x,job.z)===p.parent.name))p.rotation.z+=dt*8;
   }else p.rotation.z+=dt*(.3+conditions.speed*.18);
 }if(started&&effects.length<particleBudget()&&Math.floor(now/350)!==Math.floor((now-dt*1000)/350)){
   const workingChimneys=smokes.filter(source=>operation?.effective[source.p.name]?.rate>0);
   if(workingChimneys.length){
     const source=workingChimneys[Math.floor(random()*workingChimneys.length)];
     const point=B.Vector3.TransformCoordinates(new B.Vector3(source.x,source.y,source.z),source.p.getWorldMatrix());
     emitAirborne(smokeMat,point.x,point.y,point.z,1.9,.065);
   }
   if(conditions.rain<.05&&agents.length&&effects.length<particleBudget()){
     const walker=agents[Math.floor(random()*agents.length)].p.position;
     emitAirborne(M.dust,walker.x,.05,walker.z,.29,.038);
   }
 }scene.render();if(!firstRenderMs)firstRenderMs=performance.now();positionPlacement();});
 refresh();
 // Test hook only on local CI HTTP origin, not Android production origin.
 const metrics=location.hostname==="127.0.0.1"?new B.SceneInstrumentation(scene):null;
 if(metrics)window.__cityTest={loadGraphicsBake:()=>visual.load(),graphicsState:()=>({active:graphicsReady,models:[...objects.values()].filter(node=>node.metadata?.graphicsAsset).map(node=>node.metadata.graphicsAsset),trees:scene.transformNodes.filter(n=>n.metadata?.graphicsAsset==="cottonwood"&&n.isEnabled()).length,hay:scene.transformNodes.filter(n=>n.metadata?.graphicsAsset==="hay"&&n.isEnabled()).length,freight:!!freightModel,slot:activeSlot,...visual.metrics()}),selectionKey:()=>inspectionKey,rebuildScene:rebuild,worldState:()=>({elapsed:world.elapsed,weather:conditions,sun:sun.intensity,rain:rainPool.filter(m=>m.isEnabled()).length,snow:snowflakes.filter(m=>m.isEnabled()).length}),
 inspectWorld:(elapsed)=>{world.elapsed=elapsed;if(city.town.life)city.town.life.lastDay=W.calendar(elapsed).index;updateWeather();},advanceCalendar,constructionState:()=>({data:city.town.construction,models:[...constructionModels].map(([key,v])=>({key,stage:v.stage})),workers:agents.filter(a=>a.state==="Construindo").map(a=>({id:a.person.id,goal:a.goal,visible:a.p.isEnabled()}))}),lifeState:()=>city.town.life,
 emergencyState:()=>({events:city.town.events.map(e=>({...e})),wagons:emergencyWagons.size}),demographics:()=>F.demographics(residents,workforce,city.town.hires),educationState:()=>({students:schooling.students,enrolled:schooling.enrolled,capacity:schooling.capacity,schools:schooling.schools}),refreshNpcRoutes:()=>{routesDirty=true;updateDestinations();},npcState:()=>agents.map(a=>({id:a.person.id,state:a.state,visible:a.p.isEnabled(),x:a.p.position.x,z:a.p.position.z,path:a.path.length,home:a.person.home,goal:a.goal,blocked:a.blocked,routeChanges:a.routeChanges,distanceTravelled:a.distanceTravelled,road:{x:a.x,z:a.z},phase:a.phase})),
 renderMetrics:()=>({fps:engine.getFps(),frames:frames.slice(),meshes:scene.meshes.length,activeMeshes:scene.getActiveMeshes().length,indices:scene.getActiveIndices(),drawCalls:metrics.drawCallsCounter.current,heap:performance.memory?.usedJSHeapSize??null,width:engine.getRenderWidth(),height:engine.getRenderHeight(),initialLoadMs:Math.round(firstRenderMs)}),
 catalogTypes:()=>Object.keys(C.catalog),iconGlyphs:()=>WEST_ICONS,prepareBake:(type,tier=1,asset=null)=>{if(started||!C.catalog[type]||![1,2,3].includes(tier))throw Error("Invalid bake request");if(window.__bakeModel){clearNode(window.__bakeModel);window.__bakeModel=null;}mills.length=0;smokes.length=0;windProps.length=0;for(const m of scene.meshes)m.setEnabled(false);scene.fogEnabled=false;scene.clearColor=new B.Color4(.91,.83,.68,1);const p=asset?visual.spawn(asset,"graphics thumbnail",15,15,{preview:true}):model({type,x:15,z:15,level:tier});window.__bakeModel=p;box("catalogue display base",1.12,.065,1.12,0,-.04,0,M.green,p,false);p.computeWorldMatrix(true);for(const m of p.getChildMeshes())m.computeWorldMatrix(true);const bounds=p.getHierarchyBoundingVectors(true),center=bounds.min.add(bounds.max).scale(.5),ext=bounds.max.subtract(bounds.min);cam.lowerRadiusLimit=.2;cam.alpha=Math.PI/4;cam.beta=1.04;cam.target.copyFrom(center);cam.radius=Math.max(ext.x,ext.y,ext.z)*2.5;cam.fov=.73;sun.position.set(13,20,22);sun.direction.set(.2,-1,-.5);window.__bakeFrame=scene.getFrameId();return {meshes:p.getChildMeshes().length};},bakeReady:()=>!!window.__bakeModel&&scene.getFrameId()>window.__bakeFrame+2&&window.__bakeModel.getChildMeshes().every(m=>m.isReady(true)),choose,confirm,selectMode,roadPreview,state:()=>city,stats:()=>C.stats(city),fps:()=>engine.getFps(),cameraRadius:()=>cam.radius,cameraState:()=>({x:cam.target.x,z:cam.target.z,alpha:cam.alpha,radius:cam.radius}),renderSize:()=>({width:engine.getRenderWidth(),height:engine.getRenderHeight()}),terrainSampling:()=>({graphics:graphicsReady,advancedMaterial:outskirts.material.name==="EFG dry loam and floodplain",u:soil.wrapU,v:soil.wrapV,outerU:outerTex.wrapU,outerV:outerTex.wrapV,repeat:B.Texture.WRAP_ADDRESSMODE,outerScale:outerUVScale*soil.uScale,sharedMaterial:outskirts.material===ground.material,sharedTexture:outskirts.material.diffuseTexture===soil,textureReady:soil.isReady(),outerVisible:outskirts.isEnabled()&&outskirts.isVisible&&outskirts.material.isReady(outskirts),outerSize}),waterSegments:()=>network.length,waterState:()=>({edges:waterSegmentsData,pulses:waterPulses.map(p=>({phase:p.phase,x:p.pulse.position.x,z:p.pulse.position.z,amount:p.amount})),upgrades:upgradeMotion.size,audio:waterSound.state(),overlay,layer}),setLayer,artState:()=>({guide:!!$("guidePortrait").naturalWidth,icons:document.querySelectorAll(".wicon[data-icon]").length,rasterIcons:document.querySelectorAll("img.wicon").length,categoryIcons:$("catTabs").querySelectorAll(".wicon").length}),previewState:()=>({exists:!!preview,meshes:preview?preview.getChildMeshes().length:0,grey:greyOriginals.size,area:!!previewArea,selected,mode}),wideView:()=>{cam.target.set(15.5,0,15.5);cam.radius=65;},outerRay:(x,z)=>new B.Ray(new B.Vector3(x,100,z),new B.Vector3(0,-1,0),200).intersectsMesh(outskirts).hit};
})();

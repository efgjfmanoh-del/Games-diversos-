(function game(){
 const B=BABYLON,C=City,$=id=>document.getElementById(id),canvas=$("view"),storage="efg.cawboy.save.1";let city=C.newCity(),started=false,mode=null,selected=null,overlay=false,layer="water",categoryIndex=0,night=false,noticeTimer,logs=[],frames=[],lastFrame=performance.now();
 function record(type,data={}){logs.push({time:Date.now(),tick:city.ticks,type,data});if(logs.length>2500)logs.shift();}
 window.addEventListener("error",e=>record("error",{message:e.message}));window.addEventListener("unhandledrejection",e=>record("promise",{message:String(e.reason)}));
 function notify(t){$("notice").textContent=t;$("notice").classList.remove("hidden");clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$("notice").classList.add("hidden"),2400);}
 const engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:true});let qualityScale=1, qualityCheck=0;function fitResolution(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;const density=Math.min(devicePixelRatio||1,1920/Math.max(w,h),1080/Math.min(w,h));engine.setHardwareScalingLevel(1/Math.max(.55,density*qualityScale));}fitResolution();const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.70,.79,.85,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.0045;scene.fogColor=new B.Color3(.69,.76,.73);
 const cam=new B.ArcRotateCamera("camera",-Math.PI/4,Math.PI/3.8,11,new B.Vector3(15,0,15),scene);cam.lowerRadiusLimit=4.5;cam.upperRadiusLimit=65;cam.maxZ=450;cam.lowerBetaLimit=.48;cam.upperBetaLimit=1.32;cam.panningSensibility=95;cam.wheelDeltaPercentage=.025;cam.pinchDeltaPercentage=.009;cam.inputs.clear();cam.inertia=0;
 const sun=new B.DirectionalLight("sun",new B.Vector3(-.6,-1,.4),scene);sun.position=new B.Vector3(15,32,-15);sun.intensity=.85;const ambient=new B.HemisphericLight("sky",new B.Vector3(0,1,0),scene);ambient.intensity=.55;ambient.groundColor=new B.Color3(.42,.27,.14);
 const shadows=new B.ShadowGenerator(1536,sun);shadows.usePercentageCloserFiltering=true;shadows.bias=.0015;shadows.normalBias=.025;
 const mat=(n,hex)=>{const m=new B.StandardMaterial(n,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.025,.025,.025);return m;};
 const M={sand:mat("sand","#B89A60"),dust:mat("dust","#D7B981"),road:mat("road","#927342"),edge:mat("edge","#C9A673"),wood:mat("wood","#9B6036"),light:mat("plank","#D1A065"),dark:mat("trim","#4C3427"),roof:mat("roof","#67452F"),metal:mat("metal","#767D79"),window:mat("glass","#E6B76E"),green:mat("green","#7A853F"),water:mat("water","#4797BF"),blue:mat("network","#2BB6F0"),rock:mat("rock","#9D775B"),shirt:mat("shirt","#52647D"),skin:mat("skin","#D5A576"),horse:mat("horse","#815330")};M.blue.emissiveColor=new B.Color3(.05,.55,.8);const leaf=mat("sage foliage","#657B3C"),leafLight=mat("sunlit foliage","#8E9D4E"),bark=mat("bark","#65462E"),soilDark=mat("road ruts","#80603F"),stone=mat("stone","#8D8A78"),reed=mat("dry grass","#AAA05B"),riverMat=mat("river","#428C89");riverMat.specularColor=new B.Color3(.15,.19,.18);
 const ground=B.MeshBuilder.CreateGround("ground",{width:32,height:32},scene);ground.position.set(15.5,-.04,15.5);ground.material=M.sand;ground.visibility=0;
 const soil=new B.DynamicTexture("frontier terrain atlas",{width:1024,height:1024},scene,true);const ctx=soil.getContext();let seed=123;const pr=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};ctx.fillStyle="#B6A074";ctx.fillRect(0,0,1024,1024);
 for(let i=0;i<650;i++){const x=pr()*1024,y=pr()*1024,r=12+pr()*100;const gr=ctx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,["#78894a88","#9d985e99","#d0ae7788","#866c4b66"][i%4]);gr.addColorStop(1,"#9e945b00");ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,r*2,r*2);}
 for(let i=0;i<35000;i++){const x=pr()*1024,y=pr()*1024;ctx.fillStyle=["#54472b33","#efd6a44d","#7c835233","#65553930"][i%4];ctx.fillRect(x,y,.8+pr()*3,.8+pr()*2);}
 soil.update();soil.wrapU=B.Texture.WRAP_ADDRESSMODE;soil.wrapV=B.Texture.WRAP_ADDRESSMODE;soil.anisotropicFilteringLevel=8;soil.uScale=2;soil.vScale=2;M.sand.diffuseTexture=soil;M.sand.diffuseColor=B.Color3.White();
 const dirtTex=new B.DynamicTexture("packed road",{width:512,height:512},scene,true);const dc=dirtTex.getContext();dc.fillStyle="#9B7650";dc.fillRect(0,0,512,512);for(let i=0;i<12000;i++){dc.fillStyle=i%3===0?"#67492f30":"#d1aa7738";dc.fillRect(pr()*512,pr()*512,1+pr()*4,1+pr()*3);}dirtTex.update();dirtTex.wrapU=B.Texture.WRAP_ADDRESSMODE;dirtTex.wrapV=B.Texture.WRAP_ADDRESSMODE;dirtTex.anisotropicFilteringLevel=8;M.road.diffuseTexture=dirtTex;M.road.diffuseColor=B.Color3.White();
 const timber=new B.DynamicTexture("weathered timber",{width:512,height:512},scene,true);const tc=timber.getContext();tc.fillStyle="#A77648";tc.fillRect(0,0,512,512);for(let i=0;i<12;i++){const y=i*43;tc.fillStyle=["#91613a","#b68a5a","#a27144"][i%3];tc.fillRect(0,y,512,41);tc.fillStyle="#6b472c";tc.fillRect(0,y+40,512,2);}for(let i=0;i<950;i++){tc.fillStyle=i%2?"#6b472c35":"#e1b77a50";tc.fillRect(pr()*512,pr()*512,10+pr()*75,1);}timber.update();timber.wrapU=B.Texture.WRAP_ADDRESSMODE;timber.wrapV=B.Texture.WRAP_ADDRESSMODE;timber.anisotropicFilteringLevel=8;M.wood.diffuseTexture=timber;M.wood.diffuseColor=B.Color3.White();
 // Render one continuous surface, with a separate invisible build-picking plane.
 const outerSize=320,outerUVScale=outerSize/32,outerUVOffset=(1-outerUVScale)/2;
 const outskirts=B.MeshBuilder.CreateGround("outskirts",{width:outerSize,height:outerSize},scene);outskirts.position.set(15.5,-.04,15.5);
 const outerUV=outskirts.getVerticesData(B.VertexBuffer.UVKind);for(let i=0;i<outerUV.length;i++)outerUV[i]=outerUV[i]*outerUVScale+outerUVOffset;outskirts.setVerticesData(B.VertexBuffer.UVKind,outerUV);
 outskirts.material=M.sand;outskirts.isPickable=false;outskirts.receiveShadows=true;
 const outerTex=soil;
 function box(n,w,h,d,x,y,z,m,parent=null,cast=true){const o=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=m;o.parent=parent;o.isPickable=false;if(cast)shadows.addShadowCaster(o);o.receiveShadows=true;return o;}
 function cyl(n,diam,h,x,y,z,m,parent=null,tess=12){const o=B.MeshBuilder.CreateCylinder(n,{diameter:diam,height:h,tessellation:tess},scene);o.position.set(x,y,z);o.material=m;o.parent=parent;o.isPickable=false;shadows.addShadowCaster(o);return o;}
 let rng=42;const random=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296;};
 const scenery=[],wind=[],birds=[];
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
 function bush(x,z,scale){const p=new B.TransformNode("sagebrush",scene);p.position.set(x,0,z);p.scaling.setAll(scale);for(let i=0;i<3;i++){const m=sceneryInstance("foliage",i===1?leafLight:leaf,()=>B.MeshBuilder.CreateSphere("foliage",{diameter:.34,segments:5},scene));m.parent=p;m.position.set((i-1)*.14,.19+Math.sin(i)*.08,Math.cos(i)*.09);m.scaling.set(1,.75,1);}wind.push({p,phase:random()*6,amount:.055});return p;}
 function tree(x,z,scale){const p=new B.TransformNode("cottonwood",scene);p.position.set(x,0,z);p.scaling.setAll(scale);cyl("trunk",.14,1.02,0,.51,0,bark,p,7);for(let i=0;i<5;i++){const m=sceneryInstance("tree crown",i%2?leafLight:leaf,()=>B.MeshBuilder.CreateSphere("tree crown",{diameter:.72,segments:7},scene));m.parent=p;m.position.set(Math.cos(i*2.4)*.34,.95+(i%3)*.18,Math.sin(i*2.4)*.34);m.scaling.set(1,.85,1);shadows.addShadowCaster(m);}wind.push({p,phase:random()*6,amount:.022});return p;}
 function rock(x,z,s){const m=sceneryInstance("weathered stone",stone,()=>B.MeshBuilder.CreateSphere("weathered stone",{diameter:1,segments:4},scene));m.position.set(x,s*.18,z);m.scaling.set(s,s*.43,s*.7);m.rotation.y=random()*6;return m;}
 for(let i=0;i<190;i++){let x=random()*32-.3,z=random()*32-.3;if(Math.hypot(x-15.5,z-15.5)<2.8)continue;const p=i%7===0?tree(x,z,.65+random()*.4):i%3===0?rock(x,z,.18+random()*.26):bush(x,z,.42+random()*.48);scenery.push({p,x:Math.round(x),z:Math.round(z)});}
 for(let i=0;i<85;i++){let x=random()*52-10,z=random()*52-10;if(x>=-1&&x<=32&&z>=-1&&z<=32)continue;if(x<-3&&x>-8)continue;i%4===0?tree(x,z,1+random()*.6):bush(x,z,.6+random());}
 // A winding river outside the city boundary: real water mesh with animated surface highlights.
 const rv=[],bankLeft=[],bankRight=[];for(let i=0;i<=400;i++){const z=-144+i*.79,x=-5.8+Math.sin(z*.21)*1.05,w=1.5+.18*Math.sin(z*.13);rv.push([new B.Vector3(x-w,-.018,z),new B.Vector3(x+w,-.018,z)]);bankLeft.push([new B.Vector3(x-w-.48,-.064,z),new B.Vector3(x-w+.08,-.026,z)]);bankRight.push([new B.Vector3(x+w-.08,-.026,z),new B.Vector3(x+w+.48,-.064,z)]);}
 const bankMat=mat("river bank","#9B8D58");for(const [name,pathArray] of [["west bank",bankLeft],["east bank",bankRight]]){const bank=B.MeshBuilder.CreateRibbon(name,{pathArray,sideOrientation:B.Mesh.DOUBLESIDE},scene);bank.material=bankMat;bank.isPickable=false;}
 const river=B.MeshBuilder.CreateRibbon("frontier river",{pathArray:rv,sideOrientation:B.Mesh.DOUBLESIDE},scene);river.material=riverMat;river.isPickable=false;
 const rippleMat=mat("water highlights","#B2D9C6");rippleMat.alpha=.47;
 const ripples=[];for(let i=0;i<30;i++){const z=random()*65-19;const o=box("river ripple",.35+random()*.55,.008,.035,-5.8+Math.sin(z*.21)*1.05+(random()-.5)*2.1,.002,z,rippleMat,null,false);ripples.push({o,z,offset:o.position.x-(-5.8+Math.sin(z*.21)*1.05)});}
 for(let i=0;i<14;i++){const angle=i/14*Math.PI*2,r=35+random()*9,cx=15+Math.cos(angle)*r,cz=15+Math.sin(angle)*r;const pos=[],idx=[],rings=5,n=18,height=3+random()*5,rad=4+random()*4;for(let j=0;j<rings;j++){for(let k=0;k<n;k++){const an=k/n*Math.PI*2,rr=rad*(1-j*.20)*(1+.14*Math.sin(k*2.7+i)+.07*Math.cos(j*3+k));pos.push(cx+Math.cos(an)*rr,j/(rings-1)*height*(.88+.12*Math.sin(k*1.3+i)),cz+Math.sin(an)*rr);}}for(let j=0;j<rings-1;j++)for(let k=0;k<n;k++){const v=j*n+k,w=j*n+(k+1)%n;idx.push(v,w,v+n,w,w+n,v+n);}for(let k=1;k<n-1;k++)idx.push((rings-1)*n,(rings-1)*n+k,(rings-1)*n+k+1);const mesh=new B.Mesh("eroded sandstone ridge",scene),vd=new B.VertexData();vd.positions=pos;vd.indices=idx;vd.normals=[];B.VertexData.ComputeNormals(pos,idx,vd.normals);vd.applyToMesh(mesh);mesh.material=M.rock;mesh.isPickable=false;}
 for(let i=0;i<5;i++){const p=new B.TransformNode("distant bird",scene);const wings=[box("wing",.19,.025,.055,-.10,0,0,M.dark,p,false),box("wing",.19,.025,.055,.10,0,0,M.dark,p,false)];birds.push({p,wings,phase:i*1.2});}
 const objects=new Map(),network=[],agents=[],effects=[],roadGhosts=[];let roadStart=null,roadEnd=null;let gridVisible=false,navOnly=false;
 const gridLines=[];for(let i=0;i<=32;i++){gridLines.push([new B.Vector3(i-.5,.015,-.5),new B.Vector3(i-.5,.015,31.5)]);gridLines.push([new B.Vector3(-.5,.015,i-.5),new B.Vector3(31.5,.015,i-.5)]);}const buildGrid=B.MeshBuilder.CreateLineSystem("build grid",{lines:gridLines},scene);buildGrid.color=B.Color3.FromHexString("#E6D4A4");buildGrid.alpha=.38;buildGrid.isPickable=false;buildGrid.setEnabled(false);const originalColors=new Map(Object.values(M).filter(m=>m!==M.blue).map(m=>[m,m.diffuseColor.clone()]));
 const powerMat=mat("power network","#F2C44B");powerMat.emissiveColor=new B.Color3(.8,.48,.02);const coverageMat=mat("coverage","#6BC579");coverageMat.alpha=.45;const badLand=mat("pollution area","#C95A38");badLand.alpha=.29;const goodLand=mat("good land","#77B866");goodLand.alpha=.52;const midLand=mat("medium land","#D4B158");midLand.alpha=.52;const wallMats=["#B48253","#D3BA8E","#7D8B78","#A65D45","#B1A093","#806346"].map((c,i)=>mat("house wall "+i,c));const roofMats=["#634733","#934C3D","#536756","#77685B","#59463E","#906D43"].map((c,i)=>mat("roof "+i,c));const mills=[],smokes=[];const smokeMat=mat("chimney smoke","#796F62");smokeMat.alpha=.4;const sewageMat=mat("sewage network","#B79A78");sewageMat.emissiveColor=new B.Color3(.35,.19,.08);const wasteMat=mat("waste network","#B18BD5");wasteMat.emissiveColor=new B.Color3(.37,.14,.48);const unserved=mat("unserved","#CA563B");unserved.emissiveColor=new B.Color3(.5,.07,.02);const ghost=box("preview",.92,.035,.92,0,.025,0,M.blue,null,false);ghost.isVisible=false;ghost.material=mat("valid","#82C378");ghost.material.alpha=.65;let preview=null,previewOutline=null,previewArea=null;const ghostValid=mat("western ghost valid","#83DB72"),ghostInvalid=mat("western ghost invalid","#E36147");ghostValid.alpha=.67;ghostInvalid.alpha=.67;ghostValid.emissiveColor=new B.Color3(.14,.35,.07);ghostInvalid.emissiveColor=new B.Color3(.34,.08,.03);const previewMaterials=new Map();const grey=mat("planning neutral","#B8BEC1");grey.specularColor=B.Color3.Black();const greyOriginals=new Map();
 function model(t){const p=new B.TransformNode(C.key(t.x,t.z),scene);p.position.set(t.x,0,t.z);
 if(t.type==="road"){box("roadbed",.94,.018,.94,0,.013,0,M.road,p,false);for(const x of [-.45,.45])for(const z of [-.39,.39])box("road gravel",.035,.014,.045,x,.031,z,M.rock,p,false);const horizontal=C.at(city,t.x-1,t.z)?.type==="road"||C.at(city,t.x+1,t.z)?.type==="road",vertical=C.at(city,t.x,t.z-1)?.type==="road"||C.at(city,t.x,t.z+1)?.type==="road";if(horizontal)for(const z of [-.23,.23])box("track",.94,.008,.045,0,.05,z,soilDark,p,false);if(vertical||!horizontal)for(const x of [-.23,.23])box("track",.045,.008,.94,x,.05,0,soilDark,p,false);for(const [x,z] of C.neighbors(t.x,t.z)){if(C.at(city,x,z)?.type==="road")box("join",x===t.x?.94:.13,.018,z===t.z?.94:.13,(x-t.x)*.49,.013,(z-t.z)*.49,M.road,p,false);}return p;}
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
 if(t.type==="house"){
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
 const v=C.variant(t),house=t.type==="house",H=house?.55+.20*(t.level-1)+(v%3)*.08:t.type==="mill"?.72:["saloon","hotel","hall","hospital","marshal","firecentral"].includes(t.type)?1.22:t.type==="store"?.87:1.02;const walls=house?wallMats[v]:t.type==="sheriff"?wallMats[1]:t.type==="clinic"?wallMats[4]:t.type==="fire"?wallMats[3]:t.type==="store"?wallMats[2]:M.wood;const roofMaterial=house?roofMats[v]:t.type==="saloon"?roofMats[1]:M.roof;const trim=house&&v%2===0?wallMats[1]:M.light;
 box("foundation",.94,.1,.91,0,.05,0,M.rock,p);box("walls",.76,H,.72,0,H/2+.07,0,walls,p);
 for(let j=0;j<Math.floor(H/.10);j++)box("siding",.77,.013,.73,0,.13+j*.10,0,house?walls:M.light,p,false);
 for(const side of [-1,1]){const roof=box("roof slope",.54,.065,.88,side*.22,H+.19,0,roofMaterial,p);roof.rotation.z=-side*.44;for(let i=0;i<5;i++){const rib=box("roof seam",.53,.023,.016,0,.043,-.36+i*.18,M.dark,roof,false);}}const ridge=box("ridge",.075,.065,.91,0,H+.315,0,M.dark,p);for(const z of [-.365,.365]){const gable=new B.Mesh("gable",scene);const vd=new B.VertexData();vd.positions=[-.38,H+.065,z,.38,H+.065,z,0,H+.285,z];vd.indices=[0,1,2,2,1,0];vd.normals=[0,0,1,0,0,1,0,0,1];vd.applyToMesh(gable);gable.material=walls;gable.parent=p;gable.isPickable=false;}
 box("door",.16,.35,.035,0,.24,.38,M.dark,p);for(const x of [-.24,.24]){box("window",.16,.18,.04,x,.44,.38,M.dark,p);box("glass",.115,.13,.045,x,.44,.40,M.window,p);box("frame",.025,.15,.05,x,.44,.425,M.dark,p);}
 box("porch",.82,.07,.19,0,.08,.46,M.light,p);for(const x of [-.34,.34]){box("corner trim",.055,H+.04,.055,x,H/2+.07,.36,M.dark,p);box("rear trim",.055,H+.04,.055,x,H/2+.07,-.36,M.dark,p);}
 for(const side of [-1,1]){box("side window",.035,.19,.18,side*.386,.44,0,M.dark,p);box("side glazing",.038,.135,.125,side*.407,.44,0,M.window,p);box("sill",.08,.035,.23,side*.41,.335,0,M.light,p);}
 box("chimney",.13,.39,.14,-.24,H+.27,-.21,M.rock,p);box("chimney cap",.17,.045,.18,-.24,H+.47,-.21,M.dark,p);
 if(t.type==="house"&&v!==2){for(const x of [-.32,.32])box("porch pillar",.045,.53,.045,x,.35,.50,M.dark,p);box("porch awning",.86,.065,.29,0,.66,.46,M.roof,p);box("step",.28,.04,.12,0,.025,.60,M.light,p);}if(t.type!=="house"){box("front sign",.82,.20,.06,0,H+.05,.40,M.dark,p);const tex=new B.DynamicTexture("sign",{width:256,height:64},scene,false);tex.drawText(C.catalog[t.type].name.toUpperCase(),null,42,"bold 25px Arial","#F8DCAA","#4C3427",true);const signmat=new B.StandardMaterial("signmat",scene);signmat.diffuseTexture=tex;signmat.emissiveTexture=tex;signmat.specularColor=B.Color3.Black();const sign=B.MeshBuilder.CreatePlane("signtext",{width:.76,height:.18},scene);sign.rotation.y=Math.PI;sign.position.set(0,H+.05,.435);sign.parent=p;sign.material=signmat;sign.isPickable=false;}
 if(house){if(v===1||v===4){box("side lean-to",.22,.35,.48,.34,.23,-.07,walls,p);box("lean-to roof",.26,.045,.55,.36,.43,-.07,roofMaterial,p);}if(v===2||v===5){box("front parapet",.78,.24,.05,0,H+.14,.38,walls,p);box("parapet trim",.81,.055,.07,0,H+.28,.40,M.dark,p);}if(v===3){for(const x of [-.27,.27])box("shutter",.07,.20,.03,x,.44,.435,roofMaterial,p);}if(t.level>1){box("upper balcony",.82,.07,.21,0,H-.17,.43,M.light,p);for(const x of [-.34,-.17,0,.17,.34])box("baluster",.025,.17,.026,x,H-.05,.52,M.dark,p);box("rail",.77,.035,.04,0,H+.04,.52,M.dark,p);}if(t.level===3)box("decorative cornice",.86,.07,.81,0,H-.03,0,M.light,p);}
 if(civic){box("civic porch",.95,.09,.25,0,.10,.46,M.rock,p);for(const x of [-.37,-.13,.13,.37]){box("column pedestal",.10,.07,.10,x,.18,.52,M.light,p);box("civic column",.055,H*.65,.055,x,.20+H*.325,.52,wallMats[1],p);box("column capital",.11,.05,.11,x,.20+H*.65,.52,M.light,p);}box("civic entablature",.98,.13,.31,0,.25+H*.65,.48,M.light,p);if(t.type==="council"||t.type==="hall"){if(t.type==="hall"){box("municipal annex",.23,.70,.74,-.36,.38,-.01,walls,p);box("annex roof",.28,.07,.81,-.36,.76,-.01,roofMaterial,p);for(const x of [-.25,.25]){box("municipal upper window",.16,.19,.045,x,H-.18,.40,M.dark,p);box("municipal upper glass",.12,.15,.05,x,H-.18,.43,M.window,p);}}box("clock tower",.29,.49,.28,0,H+.34,-.05,wallMats[1],p);box("tower trim",.34,.055,.34,0,H+.59,-.05,M.dark,p);const cup=B.MeshBuilder.CreateCylinder("cupola",{diameterTop:0,diameterBottom:.47,height:.27,tessellation:4},scene);cup.parent=p;cup.position.set(0,H+.74,-.05);cup.rotation.y=Math.PI/4;cup.material=roofMaterial;cup.isPickable=false;const clock=cyl("clock face",.16,.03,0,H+.39,.105,M.light,p,16);clock.rotation.x=Math.PI/2;box("clock hands",.012,.063,.012,0,H+.40,.126,M.dark,p);box("flagpole",.025,.28,.025,0,H+.99,-.05,M.metal,p);box("flag",.16,.10,.015,.08,H+1.08,-.05,roofMats[1],p);}}if(commercial){box("western false front",.86,.31,.075,0,H+.12,.39,walls,p);box("false front cornice",.92,.065,.10,0,H+.29,.43,M.light,p);for(const x of [-.37,.37])box("facade upright",.055,H,.07,x,H*.55,.42,trim,p);for(let i=0;i<8;i++)box("striped awning",.105,.05,.26,-.367+i*.105,.64,.53,i%2===0?roofMats[1]:wallMats[1],p);for(const x of [-.34,.34])box("awning support",.04,.52,.04,x,.33,.63,M.dark,p);if(t.type==="hotel"){for(const x of [-.24,0,.24]){box("hotel upper window",.12,.18,.045,x,H-.17,.44,M.dark,p);box("hotel glazing",.08,.12,.05,x,H-.17,.47,M.window,p);}box("hotel veranda",.92,.055,.27,0,H-.40,.52,M.light,p);for(let i=0;i<7;i++)box("veranda railing",.022,.16,.025,-.39+i*.13,H-.29,.63,M.dark,p);}}if(house){for(const x of [-.33,.33]){box("eave bracket",.05,.10,.08,x,H+.035,.40,trim,p);box("front window trim",.20,.035,.07,x*.73,.34,.43,trim,p);}if(v===0||v===3){const porch=box("veranda deck",.93,.055,.29,0,.075,.46,trim,p);for(let i=0;i<4;i++)box("veranda plank",.88,.012,.009,0,.11,.35+i*.07,M.dark,p,false);}if(v===4||t.level===3){box("bay window",.25,.28,.13,.19,.40,.43,walls,p);box("bay glass",.16,.18,.025,.19,.43,.51,M.window,p);box("bay roof",.29,.045,.18,.19,.57,.45,roofMaterial,p);}if(v===5){box("dormer",.21,.17,.23,0,H+.20,.16,walls,p);box("dormer cap",.26,.045,.27,0,H+.30,.16,roofMaterial,p);}}
 if(t.type==="clinic"||t.type==="hospital"){box("clinic cross vertical",.045,.18,.05,0,H-.12,.44,wallMats[3],p);box("clinic cross horizontal",.15,.045,.05,0,H-.12,.44,wallMats[3],p);}
 if(t.type==="fire"||t.type==="firecentral"){box("apparatus door",.36,.48,.045,0,.32,.43,M.dark,p);box("bell stand",.06,.36,.06,.27,H+.30,0,M.dark,p);cyl("bell",.14,.13,.27,H+.50,0,M.metal,p);}
 if(t.type==="mill"){smokes.push({p,x:.23,z:-.2,y:H+.46});box("log",.50,.14,.17,.1,.14,.56,M.dark,p);box("log",.50,.14,.17,.1,.30,.56,M.wood,p);cyl("chimney",.12,.48,.23,H+.21,-.2,M.metal,p);}
 if(t.type==="saloon"){for(const x of [-.35,.35])box("post",.05,.61,.05,x,.35,.5,M.dark,p);box("awning",.83,.075,.30,0,.67,.48,M.roof,p);}
 return p;}
 function restoreWorld(){for(const [m,original] of greyOriginals){if(!m.isDisposed())m.material=original;}greyOriginals.clear();}
 function tintWorld(){restoreWorld();if(!overlay&&workspace.kind!=="category")return;const excluded=new Set([ghost,buildGrid,...network,...roadGhosts,...(preview?preview.getChildMeshes():[]),previewOutline,previewArea]);const types=C.categories[workspace.index]?.types||[];
 for(const [key, node] of objects)if(types.includes(city.tiles[key]?.type)){
   for(const mesh of node.getChildMeshes())excluded.add(mesh);
 }
 for(const m of scene.meshes){if(m instanceof B.InstancedMesh||m.name==="status icon"||excluded.has(m)||!m.material||m.isDisposed())continue;greyOriginals.set(m,m.material);m.material=grey;}}
 function clearNode(p){for(const m of p.getChildMeshes()){shadows.removeShadowCaster(m);if(m.name==="signtext"){m.material?.dispose(false,true);}m.dispose();}p.dispose();}
 function rebuild(){restoreWorld();mills.length=0;smokes.length=0;for(const s of scenery)s.p.setEnabled(!C.at(city,s.x,s.z));for(const p of objects.values())clearNode(p);objects.clear();for(const t of Object.values(city.tiles))objects.set(C.key(t.x,t.z),model(t));rebuildNetwork();syncAgents();tintWorld();}
 const cityBadges=new Map(),statusMaterials=new Map();function statusBadge(t,n){let m=statusMaterials.get(n);if(!m){const tex=new B.DynamicTexture("status "+n,{width:128,height:128},scene,false);const ctx=tex.getContext();ctx.clearRect(0,0,128,128);ctx.font="96px Noto Color Emoji, Apple Color Emoji, Segoe UI Emoji, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(WEST_ICONS[n],64,64);tex.update();tex.hasAlpha=true;m=new B.StandardMaterial("status "+n,scene);m.diffuseTexture=tex;m.emissiveTexture=tex;m.useAlphaFromDiffuseTexture=true;m.disableLighting=true;m.backFaceCulling=false;statusMaterials.set(n,m);}const p=B.MeshBuilder.CreatePlane("status icon",{size:.34},scene);p.position.set(t.x,1.8+(t.level-1)*.25,t.z);p.billboardMode=B.Mesh.BILLBOARDMODE_ALL;p.material=m;p.isPickable=false;return p;}
 function refreshCityBadges(st) {
   const wanted = new Map();
   if (started && !overlay && !mode) {
     for (const tile of Object.values(city.tiles)) {
       if (tile.type !== "house") continue;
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
 function rebuildNetwork(){while(network.length)network.pop().dispose();if(!overlay)return;const st=C.stats(city);const show=m=>{m.renderingGroupId=2;network.push(m);};
 if(["water","power","sewage","waste"].includes(layer)){const u=st[layer],mat=layer==="water"?M.blue:layer==="power"?powerMat:layer==="sewage"?sewageMat:wasteMat,need=layer==="power"?"power":"water",active=new Set(u.lines);for(const k of u.lines){const r=city.tiles[k];show(box("service junction",.18,.05,.18,r.x,.13,r.z,mat,null,false));for(const [x,z] of C.neighbors(r.x,r.z)){const k2=C.key(x,z);if(active.has(k2)||u.served[k2]||u.connectedSources[k2])show(box("service line",x===r.x?.13:.59,.055,z===r.z?.13:.59,(r.x+x)/2,.13,(r.z+z)/2,mat,null,false));}}for(const t of Object.values(city.tiles)){if(!C.catalog[t.type][need])continue;show(statusBadge(t,u.served[C.key(t.x,t.z)]?layer:"alert"));}}
 else {for(const t of Object.values(city.tiles)){const c=C.catalog[t.type],k=C.key(t.x,t.z),radius=layer==="pollution"?c.pollution:c.service===layer?c.range:0;if(radius&&(layer==="pollution"||C.adjacentRoad(city,t.x,t.z)&&(!c.water||st.water.served[k])&&(!c.power||st.power.served[k]))){const m=B.MeshBuilder.CreateDisc("area",{radius,tessellation:48,sideOrientation:B.Mesh.DOUBLESIDE},scene);m.rotation.x=Math.PI/2;m.position.set(t.x,.09,t.z);m.material=layer==="pollution"?badLand:coverageMat;m.isPickable=false;show(m);}if(t.type==="house"){let m=layer==="pollution"?(st.pollution[k]>0?unserved:coverageMat):layer==="value"?(st.landValue[k]>=75?goodLand:st.landValue[k]>=45?midLand:badLand):(st.local[layer][k]?coverageMat:unserved);show(statusBadge(t,m===unserved||m===badLand?"alert":m===midLand?"happy":"confirm"));if(layer==="value")show(box("land value",.9,.025,.9,t.x,.10,t.z,m,null,false));}}}}
 function syncAgents(){const roads=Object.values(city.tiles).filter(t=>t.type==="road");const count=Math.min(24,Math.floor(C.stats(city).pop/5));while(agents.length>count||(!roads.length&&agents.length)){clearNode(agents.pop().p);}while(agents.length<count&&roads.length){const p=new B.TransformNode("pioneer",scene);const r=roads[agents.length%roads.length];p.position.set(r.x,.05,r.z);box("body",.13,.22,.09,0,.19,0,M.shirt,p);cyl("head",.105,.1,0,.35,0,M.skin,p,8);cyl("hat",.19,.035,0,.42,0,M.dark,p,10);cyl("crown",.105,.065,0,.46,0,M.dark,p,8);const legs=[box("leg",.045,.15,.05,-.04,.075,0,M.dark,p),box("leg",.045,.15,.05,.04,.075,0,M.dark,p)];agents.push({p,legs,x:r.x,z:r.z,target:null,phase:0});}}
 function animateAgents(dt){for(const a of agents){if(!a.target||C.at(city,a.target.x,a.target.z)?.type!=="road"){const opts=C.neighbors(a.x,a.z).filter(([x,z])=>C.at(city,x,z)?.type==="road");if(!opts.length)continue;const [x,z]=opts[Math.floor(random()*opts.length)];a.target={x,z};}const v=new B.Vector3(a.target.x-a.p.position.x,0,a.target.z-a.p.position.z);if(v.length()<.03){a.x=a.target.x;a.z=a.target.z;a.target=null;continue;}a.p.rotation.y=Math.atan2(v.x,v.z);a.p.position.addInPlace(v.normalize().scale(Math.min(.55*dt,v.length())));a.phase+=dt*12;a.legs[0].rotation.x=Math.sin(a.phase)*.55;a.legs[1].rotation.x=-Math.sin(a.phase)*.55;}}
 function dust(x,z){for(let i=0;i<10;i++){let p=B.MeshBuilder.CreateSphere("dust",{diameter:.035+random()*.075,segments:4},scene);p.position.set(x+(random()-.5)*.65,.08,z+(random()-.5)*.65);p.material=M.dust;p.isPickable=false;effects.push({p,left:.6+random()*.4});}}
 function save(){try{localStorage.setItem(storage,JSON.stringify(city));record("save");return true;}catch(e){record("save-error",{message:String(e)});notify("Falha ao salvar");return false;}}
 const WEST_ICONS=Object.freeze({"money":"🪙","people":"👥","happy":"😊","materials":"🪵","level":"🏅","roads":"🛤️","homes":"🏠","commerce":"🏪","industry":"🏭","water":"💧","power":"⚡","sewage":"🚰","waste":"🗑️","fire":"🚒","security":"⭐","health":"🩺","government":"🏛️","amenity":"🌳","construct":"🔨","remove":"⛏️","move":"🧭","confirm":"✅","cancel":"❌","lock":"🔒","upgrade":"⬆️","settings":"⚙️","zoomIn":"🔍","zoomOut":"🔎","rotate":"🔄","left":"◀️","right":"▶️","save":"💾","night":"🌙","download":"📥","alert":"⚠️","pollution":"🌫️","value":"💰","services":"🗺️","unlocked":"🔓","production":"🛠️","diagnostics":"📋","install":"📦","checkUpdate":"🔃","queue":"⏳","satisfied":"🟢","invalid":"🔴"});let rasterAtlas=null;function icon(n){if(!Object.hasOwn(WEST_ICONS,n))throw Error("Unknown icon "+n);const source=$("rasterIcons");if(source)rasterAtlas??=JSON.parse(source.textContent);const png=rasterAtlas?.[n];return png?'<img class="wicon" data-icon="'+n+'" alt="" aria-hidden="true" src="'+png+'">':'<span class="wicon emoji-icon" data-icon="'+n+'" aria-hidden="true">'+WEST_ICONS[n]+'</span>';}
 document.addEventListener("selectstart",e=>{if(!e.target.closest?.("input,textarea,[contenteditable=true]"))e.preventDefault();},true);document.addEventListener("contextmenu",e=>{if(!e.target.closest?.("input,textarea,[contenteditable=true]"))e.preventDefault();},true);document.addEventListener("dragstart",e=>{if(!e.target.closest?.("input,textarea,[contenteditable=true]"))e.preventDefault();},true);document.addEventListener("selectionchange",()=>{if(document.activeElement?.matches("input,textarea,[contenteditable=true]"))return;const s=window.getSelection();if(s&&!s.isCollapsed)s.removeAllRanges();});
 function iconButton(id,n,label){const b=$(id);b.innerHTML=icon(n)+(label?'<span>'+label+'</span>':"");const names={settings:"Configurações",zoomIn:"Aproximar",zoomOut:"Afastar",rotate:"Girar câmera",catPrev:"Categoria anterior",catNext:"Próxima categoria",catClose:"Fechar catálogo",cancel:"Cancelar construção",confirm:"Confirmar construção"};b.setAttribute("aria-label",label||names[id]||id);}
 function stat(id,n,label,value){$(id).innerHTML=icon(n)+'<span><small>'+label+'</small><b>'+value+'</b></span>';}
 function refresh(){const st=C.stats(city);$("cityName").textContent=city.name;stat("money","money","Dinheiro",city.cash.toLocaleString("pt-BR"));stat("people","people","Moradores",st.pop);stat("happy","happy","Felicidade",st.satisfaction+"%");stat("wood","materials","Materiais",city.wood+"/"+st.storage);refreshWorkspace(st);updateCards();const tasks=["No HUB, abra Estradas e escolha Traçar. Arraste do início ao fim e confirme.","Posicione uma residência junto à estrada.","Instale uma torre de água ao lado da mesma rede.","Construa uma serraria longe das moradias.","Selecione a serraria para produzir; melhore residências com madeira."];let tip=tasks[Math.min(city.step,4)];if(city.step>=3&&st.power.coverage<100)tip="Construa um gerador eólico ou usina a carvão.";else if(city.step>=4&&Object.values(st.pollution).some(x=>x>=15))tip="Moradores reclamam da poluição. Abra Indústria para localizar o impacto.";else if(city.step>=4&&!Object.keys(st.local.security).length)tip="Construa uma delegacia de xerife.";else if(city.step>=4&&st.satisfaction<95)tip="Veja Saúde, Bombeiros e Valor no mapa de serviços.";$("tutorial").innerHTML="<strong>"+icon("alert")+" Guia do pioneiro</strong>"+tip;
 const label={water:"Água",power:"Energia",sewage:"Esgoto",waste:"Resíduos",pollution:"Poluição",security:"Segurança",health:"Saúde",fire:"Bombeiros",amenity:"Praças",value:"Valor imobiliário"}[layer];let detail="";if(["water","power","sewage","waste"].includes(layer)){const u=st[layer],max=Math.max(1,u.capacity,u.demand);detail="<div class='capacityrow'>Capacidade <b>"+u.capacity+"</b><div class='meter'><i style='background:#91c66b;width:"+100*u.capacity/max+"%'></i></div></div><div class='capacityrow'>Demanda <b>"+u.demand+"</b><div class='meter'><i style='width:"+100*u.demand/max+"%'></i></div></div><div class='tip'>Cobertura: "+u.coverage+"% • atendido "+u.supplied+"</div>";}else if(layer==="pollution")detail=Object.values(st.pollution).filter(x=>x>0).length+" residências afetadas";else if(layer==="value")detail="Verde: alto · amarelo: médio · vermelho: baixo";else detail=Object.keys(st.local[layer]).length+" residências atendidas";$("waterPanel").innerHTML="<strong>"+icon(layer)+" "+label+"</strong><div>"+detail+"</div>";}
 const workspace = {kind:"city", index:-1, tool:null};
 const hubShortcuts = ["roads","homes","commerce","industry","services","government","amenity"];
 const serviceGroups = [
   ["Serviços públicos", ["power","water","sewage","waste","fire","security","health","government"]],
   ["Especializações", ["amenity"]]
 ];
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
   items.classList.toggle("contextual",workspace.index >= 0);
   if (workspace.index < 0) {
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
   $("serviceCenter").classList.toggle("hidden",kind !== "services");
   if (kind === "services") renderServices();
   $("menu").classList.add("hidden");
   $("bulletin").classList.add("hidden");
   const titles = {removal:"Remoção",inspection:"Inspeção",upgrade:"Aprimoramento"};
   $("contextTitle").textContent = titles[kind] || "";
   $("contextTitle").classList.toggle("hidden",!titles[kind]);
   renderHub();
   if(started) refreshWorkspace(C.stats(city));
 }

 function renderServices() {
   const center = $("serviceCenter");
   center.replaceChildren();
   for (const [label,ids] of serviceGroups) {
     const title = document.createElement("h2");
     title.textContent = label;
     center.append(title);
     const grid = document.createElement("div");
     grid.className = "service-grid";
     for (const id of ids) {
       const index = categoryById(id), category = C.categories[index];
       const unlock = Math.min(...category.types.map(type => C.catalog[type].unlock || 1));
       const locked = C.level(city) < unlock;
       const button = workspaceButton(id,category.name+(locked?" · Nível "+unlock:""),() => openCategory(index));
       button.dataset.service = id;
       button.disabled = locked;
       grid.append(button);
     }
     center.append(grid);
   }
 }

 function refreshWorkspace(st) {
   refreshCityBadges(st);
   const pop = st.pop;
   const progress = st.level === 50 ? 100 : Math.floor((pop % 24) / 24 * 100);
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
     const houses = Object.values(city.tiles).filter(tile => tile.type === "house");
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
 function makePreview(type,x,z,allowed){clearPreview();const a=mills.length,b=smokes.length;preview=model({type,x,z,level:1});mills.length=a;smokes.length=b;for(const m of preview.getChildMeshes()){shadows.removeShadowCaster(m);previewMaterials.set(m,m.material);m.material=allowed?ghostValid:ghostInvalid;m.visibility=1;m.renderingGroupId=2;}const color=B.Color3.FromHexString(allowed?"#80DE62":"#EF573C");const pts=[[-.49,-.49],[.49,-.49],[.49,.49],[-.49,.49],[-.49,-.49]].map(([a,b])=>new B.Vector3(x+a,.10,z+b));previewOutline=B.MeshBuilder.CreateLines("placement border",{points:pts},scene);previewOutline.color=color;previewOutline.isPickable=false;previewOutline.renderingGroupId=2;const c=C.catalog[type],radius=c.pollution||c.range;if(radius){previewArea=B.MeshBuilder.CreateDisc("projected influence",{radius,tessellation:64,sideOrientation:B.Mesh.DOUBLESIDE},scene);previewArea.rotation.x=Math.PI/2;previewArea.position.set(x,.09,z);previewArea.material=c.pollution?badLand:coverageMat;previewArea.renderingGroupId=2;previewArea.isPickable=false;}tintWorld();}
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
 function roadPreview(a,b){if(workspace.kind!=="placement")setWorkspace("placement",workspace.index);while(roadGhosts.length)roadGhosts.pop().dispose();roadStart=a;roadEnd=b;selected=b;ghost.isVisible=false;const q=C.roadQuote(city,a,b);ghost.material.diffuseColor=B.Color3.FromHexString(q.ok?"#79CB80":"#D55B43");for(const cell of q.cells){const m=box("road preview",.92,.045,.92,cell.x,.065,cell.z,ghost.material,null,false);roadGhosts.push(m);} $("action").classList.remove("hidden");$("confirm").disabled=!q.ok;document.body.classList.add("placing");iconButton("confirm","confirm","");$("selection").textContent="Estrada • "+q.fresh.length+" trechos • $"+q.cost;$("placementInfo").textContent=$("selection").textContent;$("placementInfo").classList.remove("hidden");positionPlacement();record("road-preview",{a,b,cost:q.cost,ok:q.ok});}
 function selectMode(t){
   const index=workspace.index;
   setWorkspace(t==="remove"?"removal":t==="road"?"roads":t?"positioning":index<0?"city":"category",index);
clearPreview();clearRoad();document.body.classList.remove("placing");mode=t;refreshCityBadges(C.stats(city));selected=null;ghost.isVisible=false;buildGrid.setEnabled(!!t);$("navigate").classList.toggle("active",navOnly);$("action").classList.add("hidden");for(const b of $("catalog").querySelectorAll("[data-type]"))b.classList.toggle("active",b.dataset.type===t);record("mode",{t});}
 function choose(x,z){if(!started||!C.valid(x,z)||workspace.kind==="services")return;if(mode==="road"){roadPreview({x,z},{x,z});return;}selected={x,z};const t=C.at(city,x,z);if(!mode)setWorkspace(t?.type==="house"&&workspace.tool==="upgrade"?"upgrade":t?"inspection":workspace.index<0?"city":"category",workspace.index);const allowed=mode==="remove"?!!t:mode?C.canBuild(city,mode,x,z):!!t;ghost.position.set(x,.03,z);ghost.material.diffuseColor=B.Color3.FromHexString(allowed?"#79CB80":"#D55B43");ghost.isVisible=!!mode||!!t;if(mode&&mode!=="remove")makePreview(mode,x,z,allowed);document.body.classList.toggle("placing",!!mode);if(mode&&mode!=="remove"&&workspace.kind!=="placement")setWorkspace("placement",workspace.index);$("action").classList.toggle("hidden",!mode&&!t);$("confirm").disabled=!allowed;if(mode)iconButton("confirm","confirm","");else if(C.catalog[t?.type]?.product)iconButton("confirm","production","Produzir ($20)");else if(t?.type==="house"){iconButton("confirm","upgrade","Melhorar");$("confirm").disabled=!C.canUpgrade(city,x,z);}else iconButton("confirm","confirm","Fechar");$("selection").textContent=mode==="remove"?"Remover construção":mode?C.catalog[mode].name+" • $"+C.catalog[mode].cost:t?C.catalog[t.type].name+(C.catalog[t.type].product?" • fila "+city.queue.filter(j=>j.x===x&&j.z===z).length:""):"";if(mode&&C.catalog[mode]?.pollution){const c=C.catalog[mode],n=Object.values(city.tiles).filter(h=>h.type==="house"&&Math.hypot(h.x-x,h.z-z)<c.pollution).length;$("selection").textContent+=" • "+n+" casas afetadas";}else if(!mode&&t?.type==="house"){const a=C.stats(city),k=C.key(x,z);$("selection").textContent+=" • água "+(a.water.served[k]?"✓":"!")+" • energia "+(a.power.served[k]?"✓":"!")+" • valor "+a.landValue[k]+" • poluição "+a.pollution[k];}if(mode){$("placementInfo").textContent=$("selection").textContent;$("placementInfo").classList.remove("hidden");positionPlacement();}record("select",{x,z,mode,allowed});}
 function confirm(){if(!selected)return;const {x,z}=selected,t=C.at(city,x,z);let ok=false;if(mode==="remove")ok=C.remove(city,x,z);else if(mode==="road"&&roadStart&&roadEnd)ok=C.buildRoad(city,roadStart,roadEnd);else if(mode)ok=C.build(city,mode,x,z);else if(C.catalog[t?.type]?.product)ok=C.produce(city,x,z);else if(t?.type==="house")ok=C.upgrade(city,x,z);else {selectMode(null);return;}record("action",{x,z,mode,ok});if(ok){clearPreview();dust(x,z);rebuild();refresh();save();notify(mode==="remove"?"Removido":mode?"Construído":"Pedido confirmado");selectMode(mode);}else notify("Requisitos insuficientes");}
 let catalogueAtlas=null;function thumbnail(type){const atlas=document.getElementById("renderedCatalogue");if(atlas){const image=(catalogueAtlas??=JSON.parse(atlas.textContent))[type];if(image)return '<img class="building-thumb" alt="" src="'+image+'">';}const cat=C.categories.find(c=>c.types.includes(type));return '<span class="building-fallback">'+icon(cat?.id||"homes")+'</span>';}
 function updateCards(){for(const b of $("catalog").querySelectorAll("[data-type]")){const type=b.dataset.type,c=C.catalog[type],locked=!C.unlocked(city,type),full=c.unique&&C.countType(city,type)>0;b.classList.toggle("locked",locked||full);b.disabled=locked||!!full;b.querySelector(".cost").innerHTML=locked?icon("lock")+" Nível "+c.unlock:full?icon("lock")+" 1/1 construído":icon("money")+" "+c.cost+(c.unique?" • 0/1":"");}}
 function openCategory(i){$("menu").classList.add("hidden");navOnly=false;categoryIndex=(i+C.categories.length)%C.categories.length;const cat=C.categories[categoryIndex];workspace.index=categoryIndex;selectMode(null);$("catalog").classList.remove("hidden");document.body.classList.add("catalog-open");$("catTitle").innerHTML=icon(cat.id)+" "+cat.name;$("advisor").textContent="Velho pioneiro — "+cat.tip;$("catItems").replaceChildren();for(const type of cat.types){const c=C.catalog[type],b=document.createElement("button");b.dataset.type=type;b.innerHTML=thumbnail(type)+"<strong>"+c.name+"</strong><small class='cost'></small><small>"+(c.supply?"+"+c.supply+" água":c.energy?"+"+c.energy+" energia":c.sewageSupply?"+"+c.sewageSupply+" esgoto":c.wasteSupply?"+"+c.wasteSupply+" resíduos":c.range?"Alcance "+c.range:c.pollution?"Poluição "+c.pollution:"")+"</small>";b.onclick=()=>{selectMode(type);notify("Escolha o terreno e confirme");};$("catItems").append(b);}for(const b of $("catTabs").children){const active=Number(b.dataset.index)===categoryIndex;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));if(active){const tabs=$("catTabs");tabs.scrollLeft=Math.max(0,b.offsetLeft-tabs.clientWidth/2+b.offsetWidth/2);}}if(cat.id==="homes")refreshWorkspace(C.stats(city));updateCards();if(cat.layer)setLayer(cat.layer,true);else if(overlay)setLayer(layer,false);tintWorld();record("category",{id:cat.id});}
 function closeCategory(){setWorkspace("city");selectMode(null);$("catalog").classList.add("hidden");document.body.classList.remove("catalog-open");if(overlay)setLayer(layer,false);else restoreWorld();}
 for(const [i,c] of C.categories.entries()){const b=document.createElement("button");b.dataset.index=i;b.dataset.category=c.id;if(c.layer)b.dataset.layer=c.layer;b.innerHTML=icon(c.id)+"<span>"+c.name+"</span>";b.setAttribute("aria-label",c.name);b.onclick=()=>openCategory(i);$("catTabs").append(b);}
 for(const [id,n,label] of [["settings","settings",""],["zoomIn","zoomIn",""],["zoomOut","zoomOut",""],["rotate","rotate",""],["navigate","move","Mover"],["water","water","Água"],["services","services","Serviços"],["demolish","remove","Remover"],["construct","construct","Construir"],["catPrev","left",""],["catNext","right",""],["catClose","cancel",""],["cancel","cancel",""],["confirm","confirm",""],["save","save","Salvar"],["night","night","Dia / noite"],["diagnostics","diagnostics","Exportar caixa-preta"],["checkUpdate","checkUpdate","Consultar atualização"],["getUpdate","download","Baixar"],["installUpdate","install","Instalar"],["start","construct","Fundar cidade"]])iconButton(id,n,label);
 $("catPrev").onclick=()=>openCategory(categoryIndex-1);$("catNext").onclick=()=>openCategory(categoryIndex+1);$("catClose").onclick=closeCategory;
 $("construct").onclick=()=>{$("catalog").classList.contains("hidden")?openCategory(categoryIndex):closeCategory();};$("confirm").onclick=confirm;$("cancel").onclick=()=>selectMode(null);$("demolish").onclick=()=>{closeCategory();selectMode("remove");};$("zoomIn").onclick=()=>cam.radius=Math.max(4.5,cam.radius-2);$("zoomOut").onclick=()=>cam.radius=Math.min(65,cam.radius+3);$("rotate").onclick=()=>cam.alpha+=Math.PI/4;$("navigate").onclick=()=>{navOnly=!navOnly;$("navigate").classList.toggle("active",navOnly);iconButton("navigate","move",navOnly?"Mover ativo":"Mover");notify(navOnly?"Arraste para mover, pinça para zoom e gire dois dedos.":"Ferramenta de construção ativa.");};
 function setLayer(n,enabled=!(overlay&&layer===n)){restoreWorld();overlay=enabled;layer=n;$("waterPanel").classList.toggle("hidden",!overlay);$("water").classList.toggle("active",overlay&&layer==="water");$("services").classList.toggle("active",overlay&&layer!=="water");refresh();rebuildNetwork();tintWorld();record("overlay",{overlay,layer});}
 function openService(n){const i=C.categories.findIndex(c=>c.layer===n);openCategory(i<0?C.categories.findIndex(c=>c.id==="power"):i);}
 $("water").onclick=()=>openService("water");$("services").onclick=()=>{const open=workspace.kind==="services";closeCategory();if(!open)setWorkspace("services");};
 $("settings").onclick=()=>{$("bulletin").classList.add("hidden");$("menu").classList.toggle("hidden");};$("save").onclick=()=>{if(save())notify("Cidade salva");};$("night").onclick=()=>{night=!night;sun.intensity=night?.16:.85;ambient.intensity=night?.32:.55;scene.clearColor=night?new B.Color4(.09,.12,.19,1):new B.Color4(.70,.79,.85,1);M.window.emissiveColor=night?new B.Color3(.8,.5,.15):B.Color3.Black();record("night",{night});};
 $("diagnostics").onclick=()=>{const report=JSON.stringify({version:"0.1.14",city:city.name,counts:Object.keys(city.tiles).length,fps:engine.getFps(),frameMs:frames,events:logs},null,2);if(window.EFGDiagnostics){window.EFGDiagnostics.exportReport(report);return;}const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([report],{type:"application/json"}));a.download="cawboy-diagnostics.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
 for(const [id,fn] of [["checkUpdate","check"],["getUpdate","download"],["installUpdate","install"]])$(id).onclick=()=>{if(window.EFGUpdate)window.EFGUpdate[fn]();else notify("Disponível no aplicativo Android");};
 // Independent camera controller: one-finger pan, two-finger centroid/pinch/twist, road drag or explicit navigation.
 const fingers=new Map();let multi=false,roadDrag=false,velocity={x:0,z:0},lastGesture=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function clampCamera(){cam.target.x=clamp(cam.target.x,-.5,31.5);cam.target.z=clamp(cam.target.z,-.5,31.5);cam.radius=clamp(cam.radius,4.5,65);}
 function pan(dx,dy){const scale=2*cam.radius*Math.tan(cam.fov/2)/Math.max(1,canvas.clientHeight);const ca=Math.cos(cam.alpha),sa=Math.sin(cam.alpha);const x=dx*sa*scale-dy*ca*scale/Math.max(.25,Math.cos(cam.beta));const z=-dx*ca*scale-dy*sa*scale/Math.max(.25,Math.cos(cam.beta));cam.target.x+=x;cam.target.z+=z;clampCamera();velocity={x,z};lastGesture=performance.now();}
 function pickCell(e){const r=canvas.getBoundingClientRect(),p=scene.pick(e.clientX-r.left,e.clientY-r.top,m=>m===ground);if(!p.hit)return null;const x=Math.round(p.pickedPoint.x),z=Math.round(p.pickedPoint.z);return C.valid(x,z)?{x,z}:null;}
 const pair=()=>{const [a,b]=[...fingers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),a:Math.atan2(b.y-a.y,b.x-a.x)};};
 canvas.addEventListener("pointerdown",e=>{if(!started||fingers.size>=2)return;canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false});velocity={x:0,z:0};if(fingers.size===2){multi=true;roadDrag=false;return;}multi=false;roadDrag=mode==="road"&&!navOnly;const cell=pickCell(e);if(mode&&mode!=="road"&&mode!=="remove"&&!navOnly&&cell){fingers.get(e.pointerId).place=true;fingers.get(e.pointerId).cell=cell;choose(cell.x,cell.z);}if(roadDrag&&cell){fingers.get(e.pointerId).cell=cell;roadPreview(cell,cell);}});
 canvas.addEventListener("pointermove",e=>{const f=fingers.get(e.pointerId);if(!f)return;const old=fingers.size===2?pair():null,dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;if(Math.hypot(f.x-f.sx,f.y-f.sy)>6)f.moved=true;if(old){const next=pair();cam.radius=clamp(cam.radius*old.d/next.d,4.5,65);let angle=next.a-old.a;angle=Math.atan2(Math.sin(angle),Math.cos(angle));cam.alpha-=angle;pan(next.x-old.x,next.y-old.y);return;}if(multi)return;if(f.place){const cell=pickCell(e);if(cell&&(cell.x!==f.cell.x||cell.z!==f.cell.z)){f.cell=cell;choose(cell.x,cell.z);}return;}if(roadDrag&&f.cell){const cell=pickCell(e);if(cell&&(!roadEnd||cell.x!==roadEnd.x||cell.z!==roadEnd.z))roadPreview(f.cell,cell);}else if(f.moved)pan(dx,dy);});
 canvas.addEventListener("pointerup",e=>{const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);if(multi){if(!fingers.size){multi=false;velocity={x:0,z:0};}return;}if(roadDrag&&f.cell){const p=pickCell(e);if(p)roadPreview(f.cell,p);}else if(f.place){const p=pickCell(e);if(p&&(!selected||selected.x!==p.x||selected.z!==p.z))choose(p.x,p.z);}else if(!f.moved&&!navOnly){const p=pickCell(e);if(p)choose(p.x,p.z);}roadDrag=false;});
 canvas.addEventListener("pointercancel",e=>{fingers.delete(e.pointerId);if(!fingers.size){multi=false;roadDrag=false;velocity={x:0,z:0};}});
 canvas.addEventListener("wheel",e=>{e.preventDefault();cam.radius=clamp(cam.radius*Math.exp(e.deltaY*.001),4.5,65);},{passive:false});
 const saved=(()=>{try{return C.restore(localStorage.getItem(storage));}catch{return null;}})();if(saved){city=saved;$("name").value=city.name;$("start").textContent="Continuar cidade";}
 $("start").onclick=()=>{if(!saved)city.name=$("name").value.trim().slice(0,40)||"Nova Fronteira";started=true;$("intro").classList.add("hidden");rebuild();refresh();save();record("start");};
 setInterval(()=>{if(started){C.tick(city);refresh();if(city.ticks%5===0)save();}if(window.EFGUpdate){try{const s=JSON.parse(window.EFGUpdate.status());$("updateStatus").textContent=s.message+" "+s.progress+"%";$("updateAvailable").classList.toggle("hidden",!s.available);}catch(e){record("update-error",{message:String(e)});}}},1000);
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&started)save();});window.addEventListener("resize",()=>{fitResolution();engine.resize();});
 engine.runRenderLoop(()=>{const now=performance.now(),dt=Math.min(.05,(now-lastFrame)/1000);lastFrame=now;if(frames.length>=180)frames.shift();frames.push(Math.round(engine.getDeltaTime()*10)/10);
 if(started && !document.hidden && frames.length===180 && now-qualityCheck>5000){
   qualityCheck=now;
   const slow=frames.filter(ms=>ms>22).length;
   const next=slow>100?Math.max(.65,qualityScale-.1):slow<12?Math.min(1,qualityScale+.05):qualityScale;
   if(next!==qualityScale){qualityScale=next;fitResolution();record("render-quality",{scale:qualityScale});}
 }
 animateAgents(dt);if(!fingers.size&&now-lastGesture<220&&Math.hypot(velocity.x,velocity.z)>.002){cam.target.x+=velocity.x*.16;cam.target.z+=velocity.z*.16;velocity.x*=.82;velocity.z*=.82;clampCamera();}
 for(const w of wind)if(w.p.isEnabled())w.p.rotation.z=Math.sin(now*.0018+w.phase)*w.amount;
 for(const r of ripples){r.z+=dt*.45;if(r.z>48)r.z=-19;r.o.position.z=r.z;r.o.position.x=-5.8+Math.sin(r.z*.21)*1.05+r.offset;}
 for(const b of birds){const t=now*.00012+b.phase;b.p.position.set(15+Math.cos(t)*13,4.5+Math.sin(t*2)*.5,15+Math.sin(t)*13);b.p.rotation.y=-t;for(let j=0;j<2;j++)b.wings[j].rotation.z=Math.sin(now*.012+b.phase)*.45*(j?1:-1);}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.left-=dt;e.p.position.y+=dt*.5;e.p.scaling.scaleInPlace(1+dt);if(e.left<=0){e.p.dispose();effects.splice(i,1);}}M.blue.emissiveColor.b=.7+.25*Math.sin(now/180);powerMat.emissiveColor.r=.7+.25*Math.sin(now/160);for(const p of mills)p.rotation.z+=dt*.8;if(started&&smokes.length&&effects.length<45&&Math.floor(now/350)!==Math.floor((now-dt*1000)/350)){const src=smokes[Math.floor(random()*smokes.length)],p=B.MeshBuilder.CreateSphere("smoke",{diameter:.065,segments:5},scene);p.position.copyFrom(B.Vector3.TransformCoordinates(new B.Vector3(src.x,src.y,src.z),src.p.getWorldMatrix()));p.material=smokeMat;p.isPickable=false;effects.push({p,left:1.9});}scene.render();positionPlacement();});
 refresh();
 // Test hook only on local CI HTTP origin, not Android production origin.
 if(location.hostname==="127.0.0.1")window.__cityTest={catalogTypes:()=>Object.keys(C.catalog),iconGlyphs:()=>WEST_ICONS,prepareBake:(type,tier=1)=>{if(started||!C.catalog[type]||![1,2,3].includes(tier))throw Error("Invalid bake request");if(window.__bakeModel){clearNode(window.__bakeModel);window.__bakeModel=null;}mills.length=0;smokes.length=0;for(const m of scene.meshes)m.setEnabled(false);scene.fogEnabled=false;scene.clearColor=new B.Color4(.91,.83,.68,1);const p=model({type,x:15,z:15,level:tier});window.__bakeModel=p;box("catalogue display base",1.12,.065,1.12,0,-.04,0,M.green,p,false);p.computeWorldMatrix(true);for(const m of p.getChildMeshes())m.computeWorldMatrix(true);const bounds=p.getHierarchyBoundingVectors(true),center=bounds.min.add(bounds.max).scale(.5),ext=bounds.max.subtract(bounds.min);cam.lowerRadiusLimit=.2;cam.alpha=Math.PI/4;cam.beta=1.04;cam.target.copyFrom(center);cam.radius=Math.max(ext.x,ext.y,ext.z)*2.5;cam.fov=.73;sun.position.set(13,20,22);sun.direction.set(.2,-1,-.5);window.__bakeFrame=scene.getFrameId();return {meshes:p.getChildMeshes().length};},bakeReady:()=>!!window.__bakeModel&&scene.getFrameId()>window.__bakeFrame+2&&window.__bakeModel.getChildMeshes().every(m=>m.isReady(true)),choose,confirm,selectMode,roadPreview,state:()=>city,stats:()=>C.stats(city),fps:()=>engine.getFps(),cameraRadius:()=>cam.radius,cameraState:()=>({x:cam.target.x,z:cam.target.z,alpha:cam.alpha,radius:cam.radius}),renderSize:()=>({width:engine.getRenderWidth(),height:engine.getRenderHeight()}),terrainSampling:()=>({u:soil.wrapU,v:soil.wrapV,outerU:outerTex.wrapU,outerV:outerTex.wrapV,repeat:B.Texture.WRAP_ADDRESSMODE,outerScale:outerUVScale*soil.uScale,sharedMaterial:outskirts.material===ground.material,sharedTexture:outskirts.material.diffuseTexture===soil,textureReady:soil.isReady(),outerVisible:outskirts.isEnabled()&&outskirts.isVisible&&outskirts.material.isReady(outskirts),outerSize}),waterSegments:()=>network.length,setLayer,artState:()=>({guide:!!$("guidePortrait").naturalWidth,icons:document.querySelectorAll(".wicon[data-icon]").length,rasterIcons:document.querySelectorAll("img.wicon").length,categoryIcons:$("catTabs").querySelectorAll(".wicon").length}),previewState:()=>({exists:!!preview,meshes:preview?preview.getChildMeshes().length:0,grey:greyOriginals.size,area:!!previewArea,selected,mode}),wideView:()=>{cam.target.set(15.5,0,15.5);cam.radius=65;},outerRay:(x,z)=>new B.Ray(new B.Vector3(x,100,z),new B.Vector3(0,-1,0),200).intersectsMesh(outskirts).hit};
})();

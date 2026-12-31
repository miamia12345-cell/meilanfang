// Unit: metre. East = +X, south = +Z. A fixed seed keeps views consistent.
function buildResidence(T,redraw,layout) {
 const world=new T.Scene(), V=T.Vector3, PI=Math.PI;
 let seed=1904;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const groups=new Map(),jade='#21504b',teal='#306862',red='#9f3725',gold='#d5a353',wood='#593321',stone='#bfb6a5',slate='#4c4945';
 const rect=new T.BoxGeometry(),sphere=new T.IcosahedronGeometry(1,0),leaf=new T.PlaneGeometry(1,1);
 const cyl=new T.CylinderGeometry(1,1,1,12),rod=new T.CylinderGeometry(.64,1,1,6),axis=new V(0,1,0);
 const tmp=new T.Object3D(), mat=new T.Matrix4();
 let parent=new T.Matrix4(),scope='out';
 function at(x,y,z,rot,fn){
  let prev=parent;parent=parent.clone().multiply(new T.Matrix4().makeRotationY(rot).setPosition(x,y,z));fn();parent=prev;
 }
 // Instances share geometry, materials and shadow rendering.
 function shape(g,c,x,y,z,a,b,d,rx=0,rz=0,ry=0){
  const key=(g===rect && Math.max(a,d)>1 && b>.5 && ['#a6a39a','#a7a396','#aaa597','#8a8b87','#777775','#9a9a90'].includes(c)?'brick':scope)+g.uuid;
  if(!groups.has(key))groups.set(key,{g,scope:key.startsWith('brick')?'brick':scope,list:[]});
  tmp.position.set(x,y,z);tmp.scale.set(a,b,d);
  if(rx.isQuaternion)tmp.quaternion.copy(rx);else tmp.rotation.set(rx,ry,rz);
  tmp.updateMatrix();mat.multiplyMatrices(parent,tmp.matrix);
  groups.get(key).list.push([mat.clone(),new T.Color(c)]);
 }
 const box=(...p)=>shape(rect,...p),round=(c,x,y,z,r,h)=>shape(cyl,c,x,y,z,r,h,r);
 function line(a,b,r,c,g=rod){
  const d=b.clone().sub(a),m=a.clone().lerp(b,.5);
  shape(g,c,...m.toArray(),r,d.length(),r,new T.Quaternion().setFromUnitVectors(axis,d.normalize()));
 }

 // A photographed gate inset is recessed between the two granite piers.
 function gatePanel(){
  const map=new T.TextureLoader().load(tourTextures.gate,redraw);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  map.repeat.set(.78,.734);map.offset.set(.11,.059);
  const panel=new T.Mesh(new T.PlaneGeometry(3.84,3.38),new T.MeshBasicMaterial({map}));
  panel.position.set(0,1.75,.63);panel.applyMatrix4(parent);world.add(panel);
  for(let s of [-1,1]){
   box('#c6bbab',s*1.68,.43,.65,.37,.82,.18);
   box('#bcb7ad',s*.61,.23,.87,.18,.43,.26);
   round(stone,s*.61,.44,.87,.102,.078);
  }
 }
 function roof(w,d,y,r){
  // Broad, shallow eaves transition to a steeper ridge.
  let n=Math.ceil(w/.167),step=w/n;
  for(let s of [-1,1]){
   for(let k=0;k<3;k++){
    let t=k/3,u=(k+1)/3,ht=v=>y+r*(1-1.52*v+.52*v*v),diff=ht(t)-ht(u),z=s*d*(t+u)/4,h=(ht(t)+ht(u))/2;
    let a=s*Math.atan2(diff,d/6),l=Math.hypot(diff,d/6);
    box(slate,0,h,z,w,.125,l+.04,a);
    for(let i=0;i<=n;i++){
     let x=-w/2+i*step;
     let shade=.34+rand()*.16;
     const tint=new T.Color().setRGB(shade,shade*.985,shade*.95,T.SRGBColorSpace);
     shape(cyl,tint,x,h+.076,z,.058,l+.045,.058,a+PI/2);
     for(let q=0;q<l/.365;q++){
       let t=q*.365-l/2;
       shape(cyl,tint.clone().multiplyScalar(1.3),x,h+.08-Math.sin(a)*t,z+Math.cos(a)*t,.061,.026,.061,a+PI/2);
     }
     if(k===2)shape(cyl,'#96948c',x,y+.063,s*d/2,.057,.09,.057,PI/2);
    }
    for(let side of [-1,1])box('#9a9b93',side*w/2,h+.14,z,.17,.22,l+.07,a);
   }
   box(wood,0,y-.1,s*(d/2-.12),w,.18,.17);
   box(red,0,y-.16,s*(d/2-.23),w-.16,.1,.19);
   for(let i=0;i<n;i++)box('#e1c797',-w/2+(i+.5)*step,y-.153,s*(d/2-.209),.07,.055,.2);
   for(let i=1;i<=4;i++)box('#737574',s*(w/2-.44+i*.11),y+r+.19+.019*i*i,0,.155,.17,.32,0,s*i*.14);
  }
  box('#454850',0,y+r+.09,0,w+.12,.23,.37);
  box('#848483',0,y+r+.22,0,w+.16,.09,.3);
 }
 function steps(w,z){
   for(let i=0;i<3;i++)box(stone,0,.065*(3-i),z+i*.32,w,.13*(3-i),.36);
 }
 function facade(w,d,h,bays,main=false){
  box('#a69e90',0,.18,0,w+.22,.36,d+.18);
  for(let s of [-1,1]){
   box('#a7a396',s*(w/2-.12),h/2,0,.24,h,d);
   box('#8a8b87',s*w/2,.56,0,.1,1.1,d+.04);
  }
  box('#aaa597',0,h/2,-d/2+.11,w,h,.22);
  // Close the gable ends under the curved tiles.
  for(let side of [-1,1])for(let i=-12;i<=12;i++){
    const u=Math.abs(i)*d/25/(d/2+.74);
    const rise=Math.min(1.76,d*.235)*(1-1.52*u+.52*u*u);
    box('#a7a396',side*(w/2-.12),h+rise*.5-.03,i*d/25,.24,rise+.08,d/25+.006);
  }
  const z=d/2,unit=(w-.4)/bays;
  for(let i=0;i<bays;i++){
   let x=unit*(i-(bays-1)/2),door=i===Math.floor(bays/2);
   if(main && door){
    box(red,0,1.76,z-.13,unit,2.86,.16);box(jade,0,2.23,z-.03,unit-.5,1.42,.07);
    for(let i=-2;i<=2;i++)box(wood,i*.24,2.23,z+.01,.03,1.4,.07);
    for(let s of [-1,1]){
     let cx=s*(unit/2-.32);
     box(red,cx,1.72,z-.12,.64,2.79,.18);
     box('#762d21',cx,.87,z-.12,.49,.82,.205);
     box('#c49966',cx,2.25,z-.12,.5,1.36,.21);
     for(let j=-1;j<2;j++)box(jade,cx+j*.14,2.25,z-.12,.034,1.36,.25);
     for(let j=-3;j<4;j++)box(jade,cx,2.25+j*.18,z-.12,.53,.035,.25);
    }
    box(red,0,.39,z-.145,unit,.135,.28);
    box(red,0,2.94,z-.12,unit,.195,.25);
    continue;
   }
   box(door?red:'#939188',x,1,z-.11,unit,1.47,.21);
   box(jade,x,2.18,z-.12,unit,1.94,.16);
   for(let side of [-1,1]){
    let cx=x+side*unit*.242;
    box(door?'#9d815a':'#dbbc85',cx,2.22,z-.022,unit*.42,1.54,.065);
    for(let j=-2;j<=2;j++)box(jade,cx+j*unit*.076,2.72,z+.017,.028,.57,.05);
    for(let yy of [1.5,2.48,2.72,2.96])box(jade,cx,yy,z+.022,unit*.44,.04,.06);
    if(door){
     box(red,cx,1.07,z+.035,unit*.47,1.25,.12);
     box('#80291e',cx,1.06,z+.11,unit*.39,.91,.045);
     box(red,cx,1.06,z+.14,unit*.36,.84,.03);
     box(red,cx+side*unit*.198,2.21,z+.1,.094,1.54,.08);
     shape(sphere,gold,side*.12,1.58,z+.2,.055,.06,.05);
    }
   }
   if(door)box(red,x,1.68,z+.09,.08,2.65,.09);
   box(red,x,1.3,z+.04,unit,.09,.17);
  }
  for(let i=0;i<=bays;i++){
   let x=(i-bays*.5)*unit;
   round(red,x,1.97,z+.225,.127,3.24);round(stone,x,.48,z+.225,.18,.25);
   box(jade,x,3.28,z+.2,.43,.35,.55);
   box(gold,x,3.29,z+.49,.21,.21,.05,0,PI/4);
   for(let s of [-1,1])box(teal,x+s*.25,3.28,z+.24,.52,.12,.35,0,s*.45);
  }
  box(red,0,3.11,z,w,.15,.31);box(jade,0,3.42,z,w,.52,.28);
  box(teal,0,3.42,z+.32,w,.24,.14);box(gold,0,3.56,z+.38,w,.042,.04);
  for(let i=-bays*4;i<=bays*4;i++)box('#d6a559',i*unit/8,3.42,z+.405,.084,.084,.02,0,PI/4);
  if(main){
   const map=new T.TextureLoader().load(tourTextures.north,redraw);
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   map.repeat.set(.226,.303);map.offset.set(.384,.186);
   const panel=new T.Mesh(new T.PlaneGeometry(3.02,2.72),new T.MeshBasicMaterial({map}));
   panel.position.set(0,1.75,z+.09);panel.applyMatrix4(parent);world.add(panel);
   for(const s of [-1,1])box('#b4aa98',s*1.87,.22,z+.53,.31,.16,1.21,.33);
  }
  steps(unit+.45,z+.23);
  roof(w+.44,d+1.48,h,Math.min(1.76,d*.235));
 }
 function wall(x,z,w,h=2.56){
  box('#a6a39a',x,h/2,z,w,h,.28);box('#777775',x,.28,z,w,.56,.31);
  box('#51555a',x,h,z,w+.04,.18,.48);
  for(let i=0;i<w/.28;i++)box('#737679',x-w/2+.11+i*.28,h+.08,z,.13,.09,.51);
 }
 function gate(x,z,entry){
  at(x,0,z,0,()=>{
   for(let s of [-1,1]){
    box('#9a9a90',s*1.82,1.7,0,.39,3.4,1.5);
    round(red,s*1.42,1.67,.44,.15,3.34);
    box(gold,s*1.42,2.97,.44,.34,.125,.35);
    if(entry){
     box(red,s*.708,1.47,.05,1.407,2.92,.17);
     box('#b1462b',s*.72,1.47,.15,1.22,2.75,.045);
     shape(sphere,gold,s*.15,1.28,.21,.07,.08,.05);
    }
   }
   box(jade,0,3.16,0,3.64,.64,1.16);box(red,0,2.86,0,3.64,.1,1.24);
   if(entry && !layout)gatePanel();
   else box(teal,0,3.16,.6,2.8,.36,.06);
   roof(4.45,2.85,3.55,.69)
  });
 }
 function tree(x,z,s){
  at(x,0,z,rand()*6,()=>{
   const a=new V(0,0,0),b=new V(.16*s,2.75*s,.09*s);
   line(a,b,.225*s,'#634d39');
   for(let i=0;i<7;i++){
    let t=i*2.37,r=(1+rand()*1.4)*s;
    const c=new V(Math.sin(t)*r,(4.1+rand()*2.7)*s,Math.cos(t)*r);
    line(b,c,.126*s,'#584533');
    for(let j=0;j<5;j++){
     let p=c.clone().add(new V((rand()-.5)*2.35*s,rand()*1.3*s,(rand()-.5)*2.35*s));
     line(c,p,.065*s,'#644e39');

     for(let k=0;k<9;k++){
       const v=p.clone().add(new V((rand()-.5)*1.73*s,(rand()-.45)*1.44*s,(rand()-.5)*1.68*s));
       line(p,v,.018*s,'#46362b');
       let color=['#a1a952','#7e963e','#b6ad52','#5f7329','#91982e'][Math.floor(rand()*5)];
       shape(leaf,color,...v.toArray(),1.42*s,1.34*s,1,rand()*PI,rand()*PI,rand()*PI);
     }
    }
   }
   round('#a6a18b',0,.08,0,.75*s,.16);round('#665641',0,.17,0,.66*s,.025);
  })
 }
 if(layout){
  layout({box,round,roof,at,wall,facade,gate,tree,pot,rand});
 }else{
 // Plan dimensions from Xicheng district. Setbacks, heights, lane and auxiliary rooms are approximations.
 box('#4d3021',0,-.53,.85,28,.8,33.7);box('#ab9266',0,-.35,.85,28.08,.09,33.78);
 box('#96724e',0,-.105,.85,28,.2,33.7);
 for(let i=-10;i<=10;i++)for(let j=-14;j<=14;j++){
  box(['#c5bdaa','#cbc3af','#d3cbb9','#cfc6b2'][Math.floor(rand()*4)],i*1.235,0,j*1.01,1.218,.04,.99);
 }
 for(let j=0;j<5;j++)for(let i=-17;i<=17;i++)box(j%2?'#a89d8e':'#b0a79a',i*.797,.01,14.64+j*.66,.783,.05,.65);
 wall(0,-14.3,26.2);wall(-2.83,14.15,20.5);wall(11.89,14.15,2.5);
 for(let s of [-1,1])at(s*13,0,0,PI/2,()=>wall(0,0,28.5));
 at(0,0,-9.35,0,()=>facade(9.8,8,3.69,3,true));
 for(let s of [-1,1]){
  at(s*9,0,0,-s*PI/2,()=>facade(9.7,6,3.69,3));
  at(s*7.57,0,-9.22,0,()=>facade(4.72,6,3.69,2));
  wall(s*7.37,6.38,11.27);tree(s*3.72,-3.27,s>0?.85:1);
 }
 gate(0,6.38,false);gate(9,14.15,true);
 wall(9,10.67,4.3,2.65);
 box('#6d6860',9,1.46,10.827,3.47,1.74,.07);box('#b7ad99',9,1.46,10.89,3.32,1.61,.08);
 box('#766556',9,1.46,10.95,.82,.82,.06,0,PI/4);
 box('#beae93',9,1.46,10.99,.7,.7,.06,0,PI/4);
 at(-3.5,0,11.28,PI,()=>facade(12.8,4.76,3.69,5));
 tree(4.72,8.76,.86);tree(-10.9,8.4,.74);tree(-10.96,-10.22,.81);tree(-7.44,15.3,.77);tree(11.35,-10.14,.7);
 }
 function pot(x,z){
   round('#71412d',x,.32,z,.32,.62);round('#a6643f',x,.59,z,.38,.1);
   for(let i=0;i<21;i++){
    let t=i*2.39,r=rand()*.41;shape(sphere,i%2?'#567442':'#748440',x+Math.cos(t)*r,.74+rand()*.54,z+Math.sin(t)*r,.14,.27,.13,rand(),t);
   }
 }
 if(!layout){
 for(let s of [-1,1]){pot(s*2.25,-4.61);pot(s*5.48,2.66);pot(s*2.54,5.95)}
 for(let i=0;i<150;i++)shape(sphere,i%2?'#b79043':'#94834a',(rand()-.5)*11,.034,(rand()-.5)*10,.078,.01,.041,0,0,rand()*6);
 }
 const shadowCanvas=document.createElement('canvas');
 shadowCanvas.width=shadowCanvas.height=128;
 const shadowCtx=shadowCanvas.getContext('2d'),grad=shadowCtx.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'rgba(45,19,6,.57)');grad.addColorStop(.54,'rgba(50,27,13,.32)');grad.addColorStop(1,'rgba(50,27,13,0)');
 shadowCtx.fillStyle=grad;shadowCtx.fillRect(0,0,128,128);
 const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false});
 function under(x,z,w,d){
   let m=new T.Mesh(new T.PlaneGeometry(w,d),shadowMat);
   m.rotation.x=-PI/2;m.position.set(x,.042,z);m.applyMatrix4(parent);world.add(m);
 }

 // Soft contact shadows surround the walls and trees.
 if(layout)layout.shadows(under);
 else{
 under(0,-9.4,27,13);under(-3.5,11.3,20,9);under(0,6.36,28,3);under(0,14.2,28,4);
 for(let s of [-1,1]){under(s*9,0,10,17);under(s*3.72,-3.27,6,5);under(s*13,0,2,31)}
 }
 const cv=document.createElement('canvas');cv.width=cv.height=256;
 const ctx=cv.getContext('2d');
 for(let i=0;i<340;i++){
  const t=rand()*PI*2,r=Math.sqrt(rand())*116;
  let a=138+Math.round(rand()*117);ctx.fillStyle='rgb('+a+','+a+','+a+')';
  ctx.beginPath();ctx.ellipse(128+r*Math.cos(t),128+r*Math.sin(t),4+rand()*5,2+rand()*3,rand()*PI,0,2*PI);ctx.fill();
 }
 const foliage=new T.MeshLambertMaterial({map:new T.CanvasTexture(cv),alphaTest:.45,side:T.DoubleSide});
 const paint=new T.MeshLambertMaterial();
 const masonry=paint.clone();
 masonry.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 p;varying vec3 n;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n p=(instanceMatrix*vec4(position,1.)).xyz;n=mat3(instanceMatrix)*normal;');
   shader.fragmentShader='varying vec3 p;varying vec3 n;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 tile=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y)/vec2(.38,.135);
     tile.x+=mod(floor(tile.y),2.)*.5;
     vec2 f=fract(tile);
     float k=fract(sin(dot(floor(tile),vec2(27.71,84.27)))*654.76);
     float mortar=smoothstep(0.,.065,min(f.x*2.,f.y));
     diffuseColor.rgb*=.55+(.15+k*.33)*mortar;
   `);
 };

 for(let {g,scope,list} of groups.values()){
  const mesh=new T.InstancedMesh(g,g===leaf?foliage:scope==="brick"?masonry:paint,list.length);
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
  mesh.castShadow=true;mesh.receiveShadow=true;world.add(mesh);

 }
 const hemi=new T.HemisphereLight(0xfff6e6,0xc2b0a1,1.92);world.add(hemi);
 const sun=new T.DirectionalLight(0xffe2bd,3.25);sun.position.set(-20,26,12);
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:.5,far:85});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.026;sun.shadow.radius=3;world.add(sun);
 const floor=new T.Mesh(new T.PlaneGeometry(160,160),new T.ShadowMaterial({opacity:.22}));
 floor.rotation.x=-PI/2;floor.position.y=-.945;floor.receiveShadow=true;world.add(floor);
 return world;
}

'use strict';
// Interpretive open model, all measurements approximate.
function buildTheatre(T,redraw){
 const world=new T.Scene(),shell=new T.Group(),inside=new T.Group();
 world.add(shell,inside);
 const PI=Math.PI,V=T.Vector3,obj=new T.Object3D(),cube=new T.BoxGeometry(),
 cylinder=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,16,10);
 const brass='#d6a353',wood='#6e3926',red='#942e20',black='#33221a',slate='#5b5551',stone='#b5a690';
 const batches=new Map(),loader=new T.TextureLoader(),textures={};
 let parent=world,seed=1915;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function piece(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,brick=false){
  const key=parent.id+g.uuid+brick;
  if(!batches.has(key))batches.set(key,{g,parent,brick,items:[]});
  obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix();
  batches.get(key).items.push([obj.matrix.clone(),new T.Color(c)]);
 }
 const box=(...a)=>piece(cube,...a);
 const wall=(x,y,z,w,h,d)=>piece(cube,'#94887a',x,y,z,w,h,d,0,0,0,true);
 const post=(color,x,y,z,r,h)=>piece(cylinder,color,x,y,z,r,h,r);
 function lamp(x,y,z,r){
  post(black,x,y+r*1.45,z,.019,1.5*r);
  piece(ball,'#d95027',x,y,z,r,r*.91,r);
  for(const sign of [-1,1])post(brass,x,y+sign*r*.83,z,r*.55,.08);
  post('#cd7f2d',x,y-1.34*r,z,.045,r*.8);
 }
 // Project a selected rectangle of the concept panorama onto a 3D surface.
 function panel(name,crop,x,y,z,w,h,outline){
  if(!textures[name]){
   textures[name]=loader.load(tourTextures[name],redraw);
   textures[name].colorSpace=T.SRGBColorSpace;textures[name].anisotropy=8;
  }
  const [l,t,r,b]=crop;
  let geo;
  if(outline){
   const path=new T.Shape(outline.map(([a,b])=>new T.Vector2((a-.5)*w,(.5-b)*h)));
   geo=new T.ShapeGeometry(path);
  }else geo=new T.PlaneGeometry(w,h);
  const {position:p,uv}=geo.attributes;
  for(let i=0;i<uv.count;i++){
   uv.setXY(i,l+(r-l)*(.5+p.getX(i)/w),1-b+(b-t)*(.5+p.getY(i)/h));
  }
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:textures[name],side:T.DoubleSide}));
  mesh.position.set(x,y,z);parent.add(mesh);
 }

 box('#573621',0,-.42,1,20,.78,23);
 box(brass,0,-.23,1,20.04,.046,23.04);
 for(let i=-9;i<=9;i++)for(let j=-10;j<=11;j++)
  box(rand()<.5?'#b4a28b':'#c3b29d',i*1.05,0,j+.49,1.041,.08,.99);
 const blue='#165051';
 function roof(w,d,h,r){
  for(let s of [-1,1]){
   for(let k=0;k<4;k++){
    let a=k/4,b=a+.25,H=t=>h+r*(1-t)*(1-.55*t);
    let y=(H(a)+H(b))/2,z=s*d*(a+b)/4,A=s*Math.atan2(H(a)-H(b),d/8),l=Math.hypot(H(a)-H(b),d/8);
    box(slate,0,y,z,w,.12,l+.04,A);
    for(let i=-35;i<=35;i++){
     let x=i*w/70,lift=.31*Math.pow(i/35,10)*b*b;
     piece(cylinder,rand()<.5?'#80776d':'#726b64',x,y+.091+lift,z,.074,l+.055,.074,A+PI/2);
    }
    for(let side of [-1,1])box('#888178',side*w/2,y+.18,z,.19,.32,l+.04,A);
   }
   for(let k=0;k<4;k++)box(stone,s*(w/2-.36+.1*k),h+r+.18+k*k*.023,0,.14,.2,.34,0,0,s*k*.19);
  }
  box('#766957',0,h+r+.12,0,w,.26,.39);
 }
 parent=shell;
 roof(13.1,8.46,6.58,1.22);roof(11.25,6.89,8.16,1.78);
 box(blue,0,7.59,0,10.46,1.08,6.22);
 for(let j=0;j<2;j++){
  const y=6.23+j*1.6;
  box(blue,0,y,0,12-j,.58,7.62-j);
  for(let s of [-1,1]){
   box(brass,0,y-.21,s*(3.83-j*.5),12-j,.047,.08);
   for(let i=-11;i<=11;i++){
    box('#25585b',i*.48,y,s*(3.84-j*.5),.3,.34,.35,0,0,PI/4);
    box(brass,i*.48,y,s*(4.04-j*.5),.14,.14,.04,0,0,PI/4);
   }
  }
 }
 shell.position.z=-5.68;
 parent=world;
 wall(0,3.1,-9.31,11.6,6,.32);
 box(wood,0,.72,-5.6,11.5,1.44,7.54);
 for(let i=-18;i<=18;i++)box(rand()<.5?'#ae7344':'#c48a52',i*.31,1.49,-5.6,.305,.1,7.55);
 panel('gate',[.54,.352,.821,.521],0,3.82,-9.1,10.3,4.55);
 panel('gate',[.529,.308,.831,.344],0,6.18,-1.81,10.95,.62);
 panel('hall',[.354,.296,.644,.331],0,6.12,-1.84,10.83,.62);
 panel('hall',[.366,.603,.64,.64],0,.76,-1.81,9.4,1.18);
 for(let s of [-1,1]){
  for(let x of [3.46,5.29])for(let z of [-2.43,-8.25]){
   post(red,s*x,3.83,z,.234,4.67);post(stone,s*x,1.71,z,.336,.36);post(brass,s*x,5.89,z,.282,.13)
  }
  for(let i=0;i<6;i++)box(stone,s*5.39,(6-i)*.123,-1.65+i*.33,1.1,(6-i)*.246,.35);
  wall(s*7.95,1.12,2,3.15,2.24,19.9);
  box(wood,s*7.95,2.31,2,3.21,.16,20);
  wall(s*9.38,3.96,2,.19,3.36,19.95);
  for(let i=0;i<=8;i++){
   const z=-7.86+i*2.46;
   post(red,s*6.46,3.98,z,.113,3.32);
   box(blue,s*6.46,5.39,z,.36,.42,.59);
   if(i<8){
    box(black,s*9.25,3.97,z+1.23,.17,2.54,2.08);
    for(let k=-5;k<=5;k++)box(wood,s*9.14,4,z+1.23+k*.177,.08,2.51,.049);
   }
  }
  for(let y of [2.5,2.91,3.22,5.5])box(red,s*6.45,y,2,.16,.1,19.9);
  for(let i=0;i<64;i++)box(wood,s*6.44,2.79,-7.85+i*.31,.062,.83,.065);
  for(let side of [-1,1]){
   let x=s*7.94+side*1.03;
   box(slate,x,5.92,2,2.23,.16,20.53,0,0,-side*.31);
   for(let i=-60;i<=60;i++)piece(cylinder,i%3?'#887f76':'#6b6259',x,6.046,2+i*.17,.073,2.24,.073,0,0,PI/2-side*.31)
  }
 }
 for(let j=0;j<6;j++)for(let i=-1;i<=1;i++){
  const z=.02+j*1.98,x=i*3.36;
  for(let k of [0,1]){
   let h=k?.49:.85;
   box(wood,x,h,z+k*.83,3.12,.12,.43);
   for(let d of [-1,1])box(black,x+d*1.28,h/2,z+k*.83,.13,h,.34);
  }
  post('#ebddbc',x,.99,z,.112,.16);post(blue,x,1.06,z,.113,.035);
 }
 const mat=new T.MeshLambertMaterial(),brickMat=mat.clone();
 brickMat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 p,n;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np=(instanceMatrix*vec4(position,1.)).xyz;n=mat3(instanceMatrix)*normal;');
  shader.fragmentShader='varying vec3 p,n;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 t=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y)/vec2(.36,.13);
    t.x+=mod(floor(t.y),2.)*.5;
    vec2 f=fract(t);
    float k=fract(sin(dot(floor(t),vec2(27.71,84.27)))*654.76);
    diffuseColor.rgb*=.35+(.15+k*.32)*smoothstep(0.,.074,min(f.x*2.,f.y));`);
 };
 for(let {g,parent,items,brick} of batches.values()){
  const m=new T.InstancedMesh(g,brick?brickMat:mat,items.length);
  items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)});
  m.receiveShadow=m.castShadow=true;parent.add(m);
 }
 world.add(new T.HemisphereLight(0xfff8eb,0xbd9981,2));
 const sun=new T.DirectionalLight(0xffe7c7,2.7);sun.position.set(17,26,16);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-20,right:20,bottom:-20,top:20,near:.1,far:80});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;sun.shadow.bias=-.0003;world.add(sun);
 const ground=new T.Mesh(new T.PlaneGeometry(130,130),new T.ShadowMaterial({opacity:.19}));
 ground.rotation.x=-PI/2;ground.position.y=-.86;ground.receiveShadow=true;world.add(ground);
 world.userData.cutaway=enabled=>{shell.visible=!enabled};
 world.userData.cutaway(false);
 return world;
}

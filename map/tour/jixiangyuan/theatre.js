'use strict';
// Metres. Only the early stage dimensions have documentary support.
// The hall, side galleries, roof and street are a spatial interpretation.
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
 // Pavement and a dark wood display plinth.
 box('#543421',0,-.44,.75,19,.8,26.8);box('#ad814e',0,-.29,.75,19.03,.045,26.84);
 for(let i=-9;i<=9;i++)for(let j=-12;j<=13;j++){
  const shade=.59+rand()*.15;
  box(new T.Color().setRGB(shade,shade*.93,shade*.84,T.SRGBColorSpace),i,-.035,j+.25,.985,.09,.985);
 }
 box('#78442d',0,.06,0,14.8,.1,22);
 for(let j=-22;j<=21;j++)box(j%3?wood:'#774831',0,.122,j*.495+.245,14.3,.036,.487);
 for(let s of [-1,1]){
  wall(s*7.36,1.6,0,.32,3.2,22);
  for(let l=0;l<2;l++)for(let j=0;j<9;j++){
   const z=-9.4+j*2.34,x=s*(l?5.94:7.53),y=l?4.7:1.68;
   parent=l?shell:world;
   box(wood,x,y,z,.09,1.58,1.46);box(black,x+s*.08,y,z,.09,1.39,1.27);
   for(let k=-3;k<=3;k++){
    box('#865338',x+s*.14,y,z+k*.162,.055,1.37,.034);
    box('#865338',x+s*.14,y+k*.184,z,.05,.038,1.27);
   }
   box(stone,x+s*.09,y-.82,z,.24,.105,1.64);
   wall(x-s*.08,y,z+1.17,.45,l?2.6:3.25,.23);
  }
  parent=shell;
  wall(s*5.8,4.66,0,.3,2.88,21.9);
  // Lean-to eaves and curved barrel tiles along the main roof.
  for(let [run,rise,cx,cy] of [[2,.76,6.86,3.52],[6.36,2.16,3.18,7.05]]){
   const a=-s*Math.atan2(rise,run),len=Math.hypot(run,rise);
   box(slate,s*cx,cy,0,len,.19,21.91,0,0,a);
   for(let k=-64;k<=64;k++){
    const c=['#80776e','#706762','#676563','#766c61'][Math.floor(rand()*4)];
    piece(cylinder,c,s*cx,cy+.107,k*.171,.06,len+.07,.06,0,0,a-PI/2);
   }
   for(let j=-10;j<=10;j++)box('#544f48',s*cx,cy+.102,j*1.03,len,.04,.03,0,0,a);
   for(let z of [-11.12,10.88])box('#877d71',s*cx,cy+.15,z,len,.28,.21,0,0,a);
  }
 }
 parent=shell;
 box('#6d645e',0,8.24,0,.29,.28,22.18);
 box(stone,0,8.396,0,.31,.064,22.18);
 wall(0,3,-10.93,14.88,6,.32);
 for(let j=0;j<20;j++)wall(0,6+j*.105,-10.93,11.8*(1-j/20),.12,.31);
 wall(0,3.68,10.91,11.36,7.36,.44);
 wall(0,7.62,10.91,6.92,.9,.44);
 for(let x of [-4.8,4.8])wall(x,1.65,10.85,5.25,3.3,.32);
 // Keep the historic crest and five scalloped arches legible on the maquette.
 panel('gate',[.19,.157,.64,.805],0,4.54,11.17,11.5,8.66,
  [[0,1],[0,.18],[.07,.18],[.07,.15],[.2,.15],[.2,.06],[.26,.06],[.26,.115],[.3,.075],[.37,.06],[.43,.035],[.5,0],[.56,.02],[.65,.08],[.75,.12],[.75,.07],[.83,.07],[.83,.16],[.99,.18],[1,1]]);
 for(let s of [-1,1]){
  for(let a of [3.48,5.52]){
   wall(s*a,4.2,11.19,.3,8,.27);
   for(let y of [3.12,5.74,7.48,8.23])box('#a49683',s*a,y,11.22,.48,.12,.42);
  }
  for(let x of [1.8,2.99]){
   post(red,s*x,1.49,11.36,.122,2.68);post(stone,s*x,.29,11.36,.18,.37);
   lamp(s*x,2.23,11.72,.292);
  }
 }
 box(wood,0,2.97,11.43,7.15,.23,.88);
 box('#514943',0,3.11,11.43,7.62,.12,1.09);
 post(black,0,9.64,11.15,.033,1.69);piece(ball,brass,0,10.51,11.15,.09,.09,.09);
 parent=world;
 for(let j=0;j<3;j++)box(stone,0,.07*(3-j),11.58+j*.36,7.2,.14*(3-j),.46);
 for(let s of [-1,1]){wall(s*6.46,1.56,10.94,2.1,3.12,.35);wall(s*6.46,1.56,-10.94,2.1,3.12,.35)}
 parent=inside;
 // Rear stage house and side alley details
 parent=shell;
 wall(0,7.15,-8.51,11.96,3.94,5.05);
 for(let s of [-1,1]){
  box('#554b40',0,9.62,-8.51+s*1.43,12.68,.21,3.13,s*.33);
  for(let i=-35;i<=35;i++)piece(cylinder,i%2?slate:'#766e61',i*.178,9.725,-8.51+s*1.43,.065,3.14,.065,PI/2+s*.33);
  for(let j=-1;j<2;j++){
   const z=-8.5+j*1.43;
   box(black,s*6,8.31,z,.11,.83,1.1);
   for(let k=-2;k<=2;k++){
    box(wood,s*6.08,8.31,z+k*.19,.065,.86,.039);
    box(wood,s*6.08,8.31+k*.15,z,.065,.04,1.09);
   }
  }
 }
 box(stone,0,10.24,-8.51,12.84,.18,.26);
 // A small rickshaw by the ticket window, as in the design illustration.
 const wheel=new T.TorusGeometry(.48,.044,7,36);
 for(let s of [-1,1]){
  const x=-6.1+s*.599;
  piece(wheel,black,x,.53,12.17,1,1,1,0,PI/2);
  for(let i=0;i<11;i++)box('#ae8152',x,.53,12.17,.024,.92,.019,PI*i/11);
  box(wood,x,.485,12.93,.059,.07,2.33,.27);
  box(black,x,1.28,11.86,.044,1.33,.045);
 }
 box(wood,-6.1,.59,12.13,1.16,.35,.77);box(red,-6.1,.87,12.13,1.16,.14,.77);
 box(wood,-6.1,1.16,11.74,1.16,.89,.11);
 box('#9d805c',-6.1,1.92,12.1,1.31,.14,1.03,.12);
 parent=inside;
 // Pool seating, aisles and side boxes are interpretive, not a measured floor plan.
 for(let s of [-1,1]){
  for(let i=0;i<7;i++){
   let z=-7.7+i*2.85;
   post(red,s*5.27,1.64,z,.107,3.15);
   post(brass,s*5.27,2.92,z,.142,.12);
   lamp(s*4.96,2.47,z,.23);
  }
  box(wood,s*6.07,3.17,.4,2.24,.24,20.7);
  box(red,s*5.05,3.64,.4,.14,.88,20.7);
  box(brass,s*5.05,4.13,.4,.19,.085,20.7);
  for(let j=-9;j<=10;j++)box(brass,s*4.967,3.65,j,.04,.8,.049);
 }
 for(let i=-2;i<=2;i++)for(let j=0;j<5;j++){
  const x=i*1.8,z=-2.34+j*2.26;
  box('#96603a',x,.86,z,1.27,.095,.6);
  for(let s of [-1,1]){
   const u=x+s*.41;
   for(let k of [-1,1])box(wood,u,.49,z+k*.21,.072,.74,.072);
   box('#743f28',u,.54,z+.7,.59,.08,.53);box('#663523',u,.76,z+.962,.56,.54,.082);
   for(let a of [-1,1])for(let b of [-1,1])box(wood,u+.235*a,.34,z+.7+b*.2,.057,.41,.057);
   post('#ede4c7',u,.964,z,.076,.125);
  }
 }
 // Narrow benches near the stage, and a suggested orchestra platform to one side.
 for(let s of [-1,1]){
  box('#93532c',s*2,.763,-3.86,3.45,.075,.32);
  box('#652f1a',s*2,.48,-3.49,3.44,.1,.27);
  for(let j of [-1,1]){
   box(wood,s*2+1.47*j,.434,-3.86,.074,.62,.24);
   box(wood,s*2+1.47*j,.29,-3.49,.074,.3,.21);
  }
  // Upper box seating.
  for(let i=0;i<6;i++){
   const z=-5+i*2.7;
   box('#965022',s*5.84,3.98,z,.6,.092,1.52);
   for(let j of [-1,1]){
    box(wood,s*5.84,3.61,z+j*.6,.24,.69,.12);
    box(wood,s*6.54,3.72,z+j*.37,.62,.09,.58);
    box(wood,s*6.83,3.79,z+j*.37,.07,.98,.58);
    post('#f0dbb5',s*5.77,4.083,z+j*.43,.073,.114);
   }
  }
 }
 box('#76351c',-4.05,.56,-7.13,1.97,.93,2.42);
 box('#c88c55',-4.05,1.05,-7.13,2.04,.08,2.46);
 for(let s of [-1,1]){
  post(wood,-4.32,1.3,-7.15+s*.71,.223,.43);
  post('#ba7036',-4.32,1.56,-7.15+s*.71,.29,.11);
 }
 post(red,-3.67,1.38,-7.2,.28,.56);post('#f6d39b',-3.67,1.69,-7.2,.292,.06);
 // W 5.5 m x D 6 m, clear opening H 4 m.
 box('#904321',0,.56,-7.64,5.5,.92,6);
 box('#cc9558',0,1.04,-7.64,5.5,.09,6);
 box(brass,0,.95,-4.63,5.51,.06,.07);
 for(let s of [-1,1]){
  box(wood,s*1.79,1.4,-4.64,1.87,.066,.06);
  for(let i=0;i<7;i++){
   const x=s*(.88+i*.3);
   post(wood,x,1.24,-4.64,.027,.34);
   if(i%3===0)post(brass,x,1.48,-4.64,.05,.115);
  }
 }
 panel('hall',[.378,.29,.621,.519],0,3.078,-10.55,5.5,4);
 for(let s of [-1,1]){
  for(let i=0;i<6;i++)post(i%2?'#78191b':'#b33227',s*2.95,3.094,-5.22-i*.78,.24,4.05);
  for(let i=0;i<3;i++)box(stone,s*3.22,.16*(3-i),-4.96+i*.31,.82,.32*(3-i),.34);
 }
 box('#a62a1e',0,5.37,-4.83,6.33,.54,.32);box(brass,0,5.12,-4.8,6.34,.07,.36);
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
 world.userData.cutaway=enabled=>{shell.visible=!enabled;inside.visible=enabled};
 world.userData.cutaway(false);
 return world;
}

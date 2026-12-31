// Modern theatre maquette. +Z faces the curved entrance.
function buildTheatre(T){
 const scene=new T.Scene(),parts=[],obj=new T.Object3D();
 const boxes=new T.BoxGeometry(),shaft=new T.CylinderGeometry(.90,1,1,24),disc=new T.CylinderGeometry(1,1,1,24);
 function block(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,geometry=boxes){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);
  obj.updateMatrix();parts.push([obj.matrix.clone(),new T.Color(c),geometry]);
 }
 function round(c,x,y,z,r,h,g=disc){block(c,x,y,z,r,h,r,0,0,0,g)}

 const slate='#374353',red='#bb3428',bronze='#a8754a';
 block('#472b20',0,-.49,1,24,.89,26);
 block(bronze,0,-.25,1,24.06,.065,26.06);
 for(let i=-11;i<=11;i++)for(let j=-12;j<=12;j++)
  block(['#cfcabe','#ccc6b9','#c7bfb1'][Math.abs(i+j*j)%3],i*1.03,0,j*1.01+1,1.018,.06,.992);
 // Back of house, stage tower and perforated side screens.
 function volume(w,h,depth,z){
  block('#625450',0,h/2,z,w,h,depth);
  block('#565353',0,h,z,w+.14,.18,depth+.1);
  block('#83807d',0,h+.13,z,w-.6,.12,depth-.6);
  for(const s of [-1,1]){
   block('#42444b',s*w/2,h/2,z,.11,h-.42,depth-.3);
   for(let j=0;j<depth*2;j++){
    let zz=z-depth/2+.22+j*.5;
    block('#aa8c72',s*(w/2+.1),h/2,zz,.1,h,.078);
    for(let i=0;i<h-1;i++)
     block('#a48a73',s*(w/2+.1),i+.55+j%2*.4,zz+.25,.1,.066,.48);
   }
  }
 }
 volume(17.8,8.87,10.5,-1.75);
 volume(15.8,11.9,4.2,-8.94);
 for(let x=-6;x<=6;x+=2){
  block('#353843',x,5.94,-11.1,1.57,10.9,.18);
  for(let j=1;j<12;j++)block('#a48a73',x,j,-11.24,1.57,.08,.11);
 }
 for(let s of [-1,1]){
  block('#747575',s*4.9,9.48,-2,2.9,.69,4);
  for(let i=-5;i<=5;i++)block('#4b4947',s*4.9,9.84,-2+i*.32,2.6,.05,.13);
 }
 // Screen across the fly tower and roof service parapet.
 for(let i=-23;i<=23;i++){
  block('#a38b70',i*.33,10.32,-6.76,.048,3.08,.095);
  for(let j=0;j<4;j++)block('#af997f',i*.33,9.16+j*.7+.25*(i%2),-6.76,.33,.04,.095);
 }
 for(let j=0;j<3;j++)block(slate,0,9.18+j*1.26,-6.79,15.8,.12,.16);
 for(let s of [-1,1])block(slate,0,12.13,-8.94+2*s,15.87,.22,.1);
 // Rounded front. Vertical mullions follow the tangent of the curtain wall.
 const glass=new T.MeshPhysicalMaterial({color:0xb4d6e0,transparent:true,opacity:.29,metalness:.15,roughness:.18,depthWrite:false});
 function arc(y,height,radius,c,thickness=.09){
  const n=48,step=Math.PI/n;
  for(let j=0;j<n;j++){
   const a=(j+.5)*step-Math.PI/2;
   block(c,radius*Math.sin(a),y,3+radius*Math.cos(a),radius*step+.03,height,thickness,0,a);
  }
 }
 for(let i=0;i<3;i++){
  let y=i*2.6;
  round('#ead8b7',0,y+.13,3,8.92,.21);
  arc(y+1.4,2.55,6.91,i===1?'#cf6943':'#f2b576');
  arc(y+.65,.89,7.14,red);
  arc(y+1.11,.07,7.18,bronze);
  arc(y+2.36,.18,8.48,'#fff4cd');
  arc(y+.21,.29,8.92,'#d2dce0');
  arc(y+1.41,.048,8.95,slate);
  arc(y+2.57,.085,8.95,slate);
  for(let j=-10;j<=10;j++){
   const a=j*Math.PI/20;
   round(red,7.81*Math.sin(a),y+1.34,3+7.81*Math.cos(a),.126,2.55);
   round('#fff5d9',8.38*Math.sin(a),y+2.28,3+8.38*Math.cos(a),.09,.18);
  }
 }
 const skin=new T.Mesh(new T.CylinderGeometry(8.94,8.94,7.79,48,1,true,-Math.PI/2,Math.PI),glass);
 skin.position.set(0,3.96,3);scene.add(skin);
 for(let j=-18;j<=18;j++){
  const a=j*Math.PI/36;
  round(slate,8.97*Math.sin(a),3.96,3+8.97*Math.cos(a),.036,7.84);
 }
 round(slate,0,7.94,3,9.09,.23);round('#b4a997',0,8.09,3,8.91,.1);
 round('#d2a77a',0,8.91,3,7.95,1.64);
 round('#f8dcaa',0,9.77,3,8.04,.12);
 round('#92837a',0,9.84,3,7.86,.08);
 for(let i=0;i<52;i++){
  const a=i*Math.PI/26;
  block('#b59e84',3.98*Math.sin(a),9.89,3+3.98*Math.cos(a),.026,.028,7.72,0,a);
 }
 round('#544b47',0,9.95,3,2.83,.16);
 round('#817979',0,10.07,3,2.65,.1);
 for(let i=-4;i<=4;i++)block('#5e5652',i*.51,10.14,3,.07,.05,2*Math.sqrt(6.8-i*i*.26));
 for(let j=-2;j<=2;j++){
  const x=j*.93;
  block('#384651',x,1.14,11.97,.92,2.25,.15);
  for(const s of [-1,1]){
   block('#798887',x+s*.214,1.19,12.06,.38,1.88,.06);
   block(bronze,x+s*.065,1,12.11,.03,.45,.04);
  }
 }
 block('#604b40',0,2.46,12.05,5.43,.19,1.39);
 block('#e2b975',0,2.37,12.72,5.44,.075,.11);
 for(const s of [-1,1])for(const j of [0,1,2]){
  const x=s*(4.45+j*2.05),z=11.95-j*1.26;
  round('#83634e',x,.27,z,.68,.53);round('#385444',x,.69,z,.65,.48);
  round('#664d37',x,1.35,z,.065,2.2);
  for(let i=0;i<8;i++)round(i%2?'#587047':'#6f864e',x+.42*Math.cos(i*2.4),2.18+.33*Math.sin(i*1.71),z+.42*Math.sin(i*2.4),.41,.74,shaft);
 }
 [...'梅兰芳大剧院'].forEach((ch,i)=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#9b201b';ctx.font='bold 162px KaiTi,SimSun,serif';ctx.textAlign='center';ctx.fillText(ch,96,151);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const letter=new T.Mesh(new T.PlaneGeometry(1.43,1.43),new T.MeshBasicMaterial({map,transparent:true}));
  const a=(i-2.5)*.185;
  letter.position.set(8.02*Math.sin(a),8.92,3+8.02*Math.cos(a));letter.rotation.y=a;scene.add(letter);
 });
 for(const g of [boxes,shaft,disc]){
  const list=parts.filter(p=>p[2]===g);
  const batch=new T.InstancedMesh(g,new T.MeshLambertMaterial(),list.length);
  list.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
  batch.castShadow=batch.receiveShadow=true;scene.add(batch);
 }
 const sun=new T.DirectionalLight(0xffe2b9,3.2);sun.position.set(-16,25,16);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.1,far:80});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;sun.shadow.bias=-.00016;
 scene.add(sun,new T.HemisphereLight(0xfff5e7,0xdac4aa,1.94));
 const shadow=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShadowMaterial({opacity:.22}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.94;shadow.receiveShadow=true;scene.add(shadow);
 return scene;
}

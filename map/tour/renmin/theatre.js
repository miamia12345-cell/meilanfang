// Stylised massing after the present-day street photograph, entrance on +Z.
function buildTheatre(T){
 const scene=new T.Scene(),parts=[],obj=new T.Object3D();
 const red='#a04335',stone='#d6c7b0',trim='#f2e1c0',blue='#244542',tile='#343c42',brass='#e2b869';
 function block(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);
  obj.updateMatrix();parts.push([obj.matrix.clone(),new T.Color(c)]);
 }
 // Walnut base, stone paving and front stair.
 block('#503222',0,-.49,1,24,.88,26);
 block('#c3995d',0,-.31,1,24.06,.064,26.06);
 for(let i=0;i<24;i++)for(let j=0;j<26;j++)
  block(['#c6b9a4','#cdbfab','#c1b5a4'][(i*7+j*j)%3],i-11.5,0,j-11.5,.988,.09,.988);
 function wing(w,d,z,h){
  block(red,0,h/2,z,w,h,d);
  block('#938e88',0,.95,z,w+.12,1.88,d+.12);
  block(stone,0,1.87,z,w+.2,.14,d+.2);
  block(blue,0,h-.22,z,w+.3,.38,d+.34);
  block(brass,0,h-.34,z,w+.4,.042,d+.44);
  block(tile,0,h,z,w+1.08,.14,d+1.08);
  // Sloped roof with rows of glazed tiles and turned-up corners.
  const depth=d/2+.5,peak=d>8?1.65:.69;
  block('#28383a',0,h+peak+.1,z,w+1.14,.22,.27);
  block('#647373',0,h+peak+.23,z,w+1.22,.06,.23);
  for(let j=0;j<20;j++){
   const t=(j+.5)/20;
   block('#61453c',0,h+peak*t/2,z,w-.07,peak*t,2*depth*(1-t));
  }
  
  for(const s of [-1,1]){
   for(let i=0;i<=Math.round((w+1)*8);i++){
    const x=i/8-(w+1)/2;
    const rise=.41*Math.pow(Math.abs(x)/(w/2+.5),10);
    const length=Math.hypot(depth,peak-rise),angle=s*Math.atan2(peak-rise,depth);
    block(i%3?'#425258':'#4b5859',x,h+(peak+rise)/2,z+s*depth/2,.129,.13,length+.04,angle);
    block('#536369',x,h+(peak+rise)/2+.085,z+s*depth/2,.054,.066,length+.05,angle);
    for(let j=1;j<length/.48;j++){
     const t=j*.48/length;
     block('#667779',x,h+peak*(1-t)+rise*t+.091,z+s*depth*t,.078,.066,.032,angle);
    }
    block(blue,x,h+.06+rise,z+s*(d/2+.51),.116,.12,.14);
    if(i%3===0)block(brass,x,h-.12,z+s*(d/2+.23),.09,.11,.43);
   }
   for(let i=0;i<d*8;i++)
    block('#384b52',s*w/2,h+.23,z+i/8-d/2,1.15,.12,.115,0,0,-s*.34);
  }
 }
 wing(16.8,13,-3.2,6.05);wing(19,5.1,5.5,7.38);wing(12.8,4,6.8,7.9);
 function windowBay(x,y,z,side=0){
  function panel(c,u,v,a,w,h,d){
   if(side)block(c,x+side*a,y+v,z+u,d,h,w);
   else block(c,x+u,y+v,z+a,w,h,d);
  }
  panel('#542f27',0,0,.05,1.32,1.57,.14);
  for(let i=-1;i<=1;i++)for(let j of [-1,1])
   panel(j===1?'#849599':'#53626b',i*.4,j*.36,.13,.352,.66,.04);
  panel(stone,0,-.85,.09,1.5,.14,.2);
  panel(trim,0,.84,.07,1.42,.085,.14);
 }
 for(const s of [-1,1]){
  for(let i=0;i<7;i++){
   const z=-8.7+i*1.8;
   for(const y of [1.18,3.13,5])windowBay(s*8.4,y,z,s);
   block('#893629',s*8.51,3.01,z-.86,.28,5.8,.25);
  }
  for(const y of [2.91,4.79,6.54]){
   for(const z of [4.25,6.52])windowBay(s*9.5,y,z,s);
   windowBay(s*7.98,y,8.05);
   for(const x of [1.05,3.04])windowBay(s*x,y,8.8);
  }
  block(stone,s*5.2,4.92,8.86,1.45,5.05,.16);
  for(let j=0;j<5;j++)block(trim,s*5.2,3.07+j*.92,8.98,.56,.56,.11,0,0,Math.PI/4);
  for(let i=0;i<3;i++)windowBay(s*(2+i*2.3),3.7,-9.7);
 }
 for(let i=0;i<4;i++)block(stone,0,.085*(4-i),10.5+i*.36,10.1,.17*(4-i),.4);
 block('#bcb1a3',0,.35,9.63,10.1,.66,1.85);
 for(let i=-2;i<=2;i++){
  block('#582721',i*1.82,1.9,8.95,1.7,2.5,.21);
  for(const s of [-1,1]){
   block('#463e37',i*1.82+s*.39,2.27,9.07,.67,1.45,.08);
   block(brass,i*1.82+s*.085,1.73,9.13,.04,.39,.045);
  }
 }
 for(let i=-2.5;i<=2.5;i++){
  block(trim,i*1.82,2,10.17,.37,2.7,.45);
  for(let y of [.83,3.17])block(stone,i*1.82,y,10.17,.53,.31,.64);
 }
 block(stone,0,3.51,9.77,10.1,.58,2.25);
 block(trim,0,3.84,9.77,10.36,.14,2.44);
 const sign=document.createElement('canvas');sign.width=1024;sign.height=160;
 const ctx=sign.getContext('2d');ctx.fillStyle='#652820';ctx.fillRect(0,0,1024,160);
 ctx.strokeStyle='#e8bd6e';ctx.lineWidth=5;ctx.strokeRect(8,8,1008,144);
 ctx.fillStyle='#ffe1a4';ctx.font='bold 122px KaiTi, SimSun, serif';ctx.textAlign='center';
 [...'人民剧场'].forEach((ch,i)=>ctx.fillText(ch,206+i*204,122));
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
 const plaque=new T.Mesh(new T.PlaneGeometry(6.4,1),new T.MeshBasicMaterial({map}));
 plaque.position.set(0,4.42,10.7);scene.add(plaque);
 block('#5a3528',0,4.42,10.55,6.46,1.04,.27);
 for(const s of [-1,1]){
  for(const z of [10,1,-6]){
   const x=s*10.58;
   block('#453831',x,1.38,z,.09,2.7,.09);
   block('#453831',x,.28,z,.3,.5,.3);
   block('#fff2c8',x,2.8,z,.35,.51,.35);
   block(tile,x,3.1,z,.48,.1,.48);
  }
  for(let i=0;i<2;i++){
   const x=s*(6.35+1.65*i);
   block('#736152',x,.42,9.5,1.48,.78,.92);
   for(let j=0;j<6;j++)block(j%2?'#466042':'#667849',x-.59+.23*j,1.04,9.5,.32,.54+.13*Math.sin(j),.81);
  }
 }
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),parts.length);
 parts.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
 batch.castShadow=batch.receiveShadow=true;scene.add(batch);
 const sun=new T.DirectionalLight(0xffe2b9,3.2);sun.position.set(-16,25,16);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.1,far:80});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;sun.shadow.bias=-.00016;
 scene.add(sun,new T.HemisphereLight(0xfff5e7,0xdac4aa,1.94));
 const shadow=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShadowMaterial({opacity:.22}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.94;shadow.receiveShadow=true;scene.add(shadow);
 return scene;
}

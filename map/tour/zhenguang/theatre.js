// Interpretive maquette based on the modern facade. +Z faces the street.
function buildTheatre(T){
 const scene=new T.Scene(),parts=[],obj=new T.Object3D();
 const cream='#f1e5cd',stone='#cdbfa9',trim='#a49781',dark='#403a33',gold='#c99e5c',brick='#9a7056';
 const boxes=new T.BoxGeometry(),shaft=new T.CylinderGeometry(.90,1,1,24),disc=new T.CylinderGeometry(1,1,1,24);
 function block(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,geometry=boxes){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);
  obj.updateMatrix();parts.push([obj.matrix.clone(),new T.Color(c),geometry]);
 }
 function round(c,x,y,z,r,h,g=disc){block(c,x,y,z,r,h,r,0,0,0,g)}
 // Paving and plinth
 block('#4a2a1b',0,-.49,1,23,.89,27);
 block(gold,0,-.29,1,23.03,.055,27.04);
 for(let x=-11;x<=11;x++)for(let z=-12;z<=14;z++)
  block(['#c9beab','#d7cab5','#c6bba8'][Math.abs(x+z*z)%3],x,0,z,.989,.075,.984);
 // Auditorium and raised fly tower
 function shell(w,d,h,z){
  block(brick,0,h/2,z,w,h,d);
  for(const y of [.31,h-.68,h-.3,h])
   block(y===h?dark:stone,0,y,z,w+.32,y===.31?.55:.16,d+.34);
  for(const s of [-1,1]){
   const a=.27;
   block('#484943',s*w/4,h+.69,z,w*.53,.17,d+.5,0,0,-s*a);
   for(let i=0;i<=d*5;i++)
    block(i%2?'#575752':'#62625d',s*w/4,h+.8,z-d/2+i*.2,w*.53,.094,.088,0,0,-s*a);
   for(let i=0;i<16;i++)block(brick,0,h+.04+i*.075,z,w*(1-i/16),.086,d);
   for(let j=0;j<Math.floor(d/2);j++){
    let p=z-d/2+1+j*2;
    block('#aa7050',s*(w/2+.05),h*.5,p-.81,.23,h-.75,.24);
    for(const y of [1.98,h-2.06]){
     block(dark,s*(w/2+.05),y,p,.16,1.93,1.16);
     for(const t of [-1,1])for(const u of [-1,1])
      block(u===1?'#81918c':'#566364',s*(w/2+.14),y+.44*u,p+.255*t,.034,.81,.44);
     for(const u of [-1,1])block(stone,s*(w/2+.12),y+u*1.02,p,.29,.13,1.39);
    }
   }
  }
  block('#323b3b',0,h+1.47,z,.24,.18,d+.59);
 }
 shell(10.8,13,6.35,-.3);shell(11.4,4.8,8.33,-9.19);

 // Street block, central arched window, paired roundels.
 block(brick,0,4.21,7.2,19.6,8.42,3.8);
 block(dark,0,8.43,7.2,19.86,.15,3.95);
 block(stone,0,.44,7.27,19.85,.88,3.92);
 for(let j=1;j<=14;j++)block('#c29a79',0,.48+j*.55,7.21,19.68,.045,3.84);
 function arch(x,y,r,a,b,z,w,c,n=48){
  const step=(b-a)/n;
  for(let i=0;i<n;i++){
   const t=a+(i+.5)*step;
   block(c,x+r*Math.cos(t),y+r*Math.sin(t),z,(r+w/2)*step*1.05,w,w,0,0,t+Math.PI/2);
  }
 }
 function disk(x,y,z,r,c){block(c,x,y,z,r,.09,r,Math.PI/2,0,0,disc)}
 block(brick,0,5.02,8.02,9.8,10.04,2.62);
 block(brick,0,6.04,8.15,4.92,2.6,4.92,Math.PI/2,0,0,disc);
 arch(0,6.04,4.98,.48,Math.PI-.48,9.54,.19,cream);
 arch(0,6.04,4.63,.45,Math.PI-.45,9.54,.11,gold);
 disk(0,5.55,9.54,3.22,'#344149');
 block('#344149',0,4.24,9.54,6.44,2.62,.12);
 for(let j=1;j<=12;j++)arch(0,5.55,j*.263,0,Math.PI,9.64,.042,'#211e1c');
 for(let j=0;j<=24;j++){
  const t=j*Math.PI/24;
  block('#261e18',1.61*Math.cos(t),5.55+1.61*Math.sin(t),9.68,3.22,.047,.055,0,0,t);
 }
 for(let i=-12;i<=12;i++)block(dark,i*.263,4.49,9.66,.04,2.13,.06);
 for(let i=0;i<9;i++)block(dark,0,5.55-i*.26,9.67,6.44,.04,.06);
 arch(0,5.55,3.36,0,Math.PI,9.67,.29,cream);
 arch(0,5.55,3.59,0,Math.PI,9.64,.08,stone);
 for(const s of [-1,1]){
  block(cream,s*3.36,4.48,9.67,.29,2.14,.29);
  block(stone,s*1.19,6.02,9.71,.105,5.05,.12);
  const x=s*4.48;
  block(brick,x,5.51,8.97,2.07,11.02,2.19);
  for(let j of [.45,3.62,5.7,9.72,10.9])block(cream,x,j,8.97,2.29,.17,2.38);
  disk(x,9.47,10.16,.57,'#3b4849');
  arch(x,9.47,.64,0,Math.PI*2,10.27,.17,cream);
  for(const t of [-1,1]){
   block(cream,x+t*.82,7.53,10.16,.12,3.75,.23);
   block(brick,x+t*.79,11.19,9.01,.44,.52,2.22);
   block(dark,x+t*.79,11.48,9.01,.54,.08,2.32);
  }
  for(const y of [2.03,4.63,6.42,7.65]){
   block(cream,x,y,10.17,.95,1.03,.19);
   block('#4b5252',x,y,10.28,.64,.78,.06);
   block(stone,x,y-.54,10.29,1.14,.13,.32);
  }
  for(let j=0;j<3;j++){
   const y=1.67+j*2.6;
   round(stone,s*5.99,y,9.05,.86,2.54);
   for(const t of [-.64,0,.64])
    block(dark,s*5.99+.87*Math.sin(t),y,9.05+.87*Math.cos(t),.38,1.51,.09,0,t);
   round(cream,s*5.99,y+1.12,9.05,1,.19);
   for(let i=0;i<2;i++){
    const xx=s*(7.24+i*1.56);
    block('#394449',xx,y,9.18,.64,1.6,.13);
    for(const t of [-1,1]){
     block(cream,xx+t*.36,y,9.23,.094,1.64,.15);
     block(cream,xx,y+t*.85,9.23,.96,.12,.19);
    }
   }
  }
  for(let j=0;j<3;j++)block(stone,s*8,.1+j*.09,9.73-j*.18,2.22,.19+j*.18,.57);
  block('#4d3629',s*8,1.53,9.31,1.5,2.2,.16);
  block(cream,s*8,2.76,9.42,1.91,.18,.44);
 }
 for(let i=-1;i<=1;i++){
  const x=i*2.44;
  block('#4e2b1b',x,1.83,9.92,2.39,2.76,.22);
  for(let j=-2;j<=2;j++)for(let t=0;t<4;t++)block('#394448',x+j*.424,1.05+t*.54,10.04,.356,.45,.08);
  arch(x,2.31,.84,0,Math.PI,10.1,.065,gold);
 }
 for(const i of [-3,-1,1,3]){
  round(cream,i*1.25,1.94,10.95,.172,2.97,shaft);
  for(const y of [.6,3.28])round(stone,i*1.25,y,10.95,.26,.22);
 }
 for(let j=0;j<4;j++)block(stone,0,.077*(4-j),11.14+j*.33,8.75,.154*(4-j),.59);
 block(trim,0,.29,10.47,8.6,.58,1.45);
 block(stone,0,3.85,10.34,8.36,.98,2);
 for(const y of [3.44,4.32])block(cream,0,y,10.34,8.64,.16,2.17);
 for(const s of [-1,1])block(cream,s*.94,4.81,11.28,2.18,.16,.24,0,0,-s*.47);
 const sign=document.createElement('canvas');sign.width=1024;sign.height=160;
 const ctx=sign.getContext('2d');ctx.fillStyle='#203e3d';ctx.fillRect(0,0,1024,160);
 ctx.strokeStyle='#e8bd6e';ctx.lineWidth=5;ctx.strokeRect(8,8,1008,144);
 ctx.fillStyle='#ffe1a4';ctx.font='bold 122px KaiTi, SimSun, serif';ctx.textAlign='center';
 [...'真光劇場'].forEach((ch,i)=>ctx.fillText(ch,206+i*204,122));
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
 const plaque=new T.Mesh(new T.PlaneGeometry(4.68,.73),new T.MeshBasicMaterial({map}));
 plaque.position.set(0,3.88,11.54);scene.add(plaque);
 block('#5a3528',0,3.88,11.39,4.76,.8,.35);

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

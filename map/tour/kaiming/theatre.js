// Interpretive model. Curved bays and giant order based on the Xicheng street image.
function buildTheatre(T){
 const scene=new T.Scene(),parts=[],obj=new T.Object3D();
 const cream='#f1e5cd',stone='#cdbfa9',trim='#a49781',dark='#403a33',gold='#c99e5c',brick='#88533d';
 const boxes=new T.BoxGeometry(),shaft=new T.CylinderGeometry(.90,1,1,24),disc=new T.CylinderGeometry(1,1,1,24);
 function block(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,geometry=boxes){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);
  obj.updateMatrix();parts.push([obj.matrix.clone(),new T.Color(c),geometry]);
 }
 function round(c,x,y,z,r,h,g=disc){block(c,x,y,z,r,h,r,0,0,0,g)}
 // Paving and plinth
 block('#4a2a1b',0,-.49,1,19,.89,27);
 block(gold,0,-.29,1,19.03,.055,27.04);
 for(let x=-9;x<=9;x++)for(let z=-12;z<=14;z++)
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
 block(stone,0,5.12,6.74,10.98,10.24,1.3);
 // Concave joints between angled pieces follow a circular street frontage.
 function arc(c,y,h,r,depth,extent=.73){
  for(let i=-20;i<=20;i++){
   const a=i*extent/20;
   block(c,Math.sin(a)*r,y,Math.cos(a)*r+.95,(r+depth/2)*extent/19.7,h,depth,0,a);
  }
 }
 arc(stone,5.48,10.9,7.76,1.66);
 for(const [y,h,r,c] of [[.25,.43,8.72,trim],[3.65,.29,8.75,cream],[4.57,.15,8.96,trim],[4.77,.27,9.03,cream],[5.01,.17,8.93,stone],[9.96,.25,8.96,cream],[10.27,.4,9.04,stone],[10.56,.16,9.21,cream],[11.04,.17,8.86,cream]])arc(c,y,h,r,.44);
 for(let i=0;i<5;i++)block('#afa38e',0,.07*(5-i),9.84+i*.31,9.2,.14*(5-i),.4);
 for(let i=-2;i<=2;i++){
  let a=i*.242;
  function local(c,y,w,h,r,d){block(c,r*Math.sin(a),y,.95+r*Math.cos(a),w,h,d,0,a)}
  local('#502c21',2.01,1.68,2.94,8.65,.17);
  local('#35454a',2.45,1.42,1.67,8.75,.06);
  local('#723824',2.06,.062,2.82,8.8,.07);
  local(gold,1.65,.13,.28,8.84,.05);
  for(let y of [6.32,8.54]){
   local(cream,y,1.59,1.98,8.64,.18);
   local('#3b4544',y,1.37,1.75,8.75,.066);
   local('#98744a',y,.05,1.72,8.80,.06);
   local('#98744a',y+.34,1.34,.05,8.8,.06);
   local(cream,y-.93,1.77,.14,8.84,.24);
  }
 }
 for(const a of [-.688,-.587,-.38,-.134,.134,.38,.587,.688]){
  const x=9.03*Math.sin(a),z=.95+9.03*Math.cos(a);
  round(cream,x,7.52,z,.235,4.78,shaft);
  for(let y of [5.11,5.27,9.66,9.84]){
   round(stone,x,y,z,.309,.16);round(cream,x,y+.08,z,.335,.073);
  }
  block(cream,x,5.46,z,.64,.66,.64,0,a);
  block(cream,x,10.89,z-.24,.52,.9,.58,0,a);
  round(gold,x,11.44,z-.24,.117,.2);
 }
 for(let i=-18;i<=18;i++){
  const a=i*.033;
  block(cream,9.02*Math.sin(a),5.51,.95+9.02*Math.cos(a),.085,.76,.11,0,a);
  block(cream,8.58*Math.sin(a),11.05+.62*(1-Math.pow(i/18,2)),.95+8.58*Math.cos(a),.32,.16,.41,0,a,-i*.011);
 }
 arc(cream,5.88,.117,9.02,.21,.625);
 for(const s of [-1,1]){
  const x=s*7.2;
  round(dark,x,1.59,10,.065,3.1);round(dark,x,.41,10,.18,.81);
  round('#ffe3a5',x,3.23,10,.26,.51);round(dark,x,3.54,10,.32,.12);
  for(let i=0;i<3;i++)block('#986944',x,1.13,7.18+i*.14,1.37,2.2,.11);
  block('#e2c590',x,1.21,7.57,1.18,1.76,.09);
  block('#984329',x,1.61,7.64,.82,.57,.04);
  for(let i=0;i<4;i++)block(dark,x,.55+i*.14,7.64,.69,.048,.04);
 }
 const sign=document.createElement('canvas');sign.width=1024;sign.height=160;
 const ctx=sign.getContext('2d');ctx.fillStyle='#652820';ctx.fillRect(0,0,1024,160);
 ctx.strokeStyle='#e8bd6e';ctx.lineWidth=5;ctx.strokeRect(8,8,1008,144);
 ctx.fillStyle='#ffe1a4';ctx.font='bold 122px KaiTi, SimSun, serif';ctx.textAlign='center';
 [...'開明戲院'].forEach((ch,i)=>ctx.fillText(ch,206+i*204,122));
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
 const plaque=new T.Mesh(new T.PlaneGeometry(4.68,.73),new T.MeshBasicMaterial({map}));
 plaque.position.set(0,4.16,10.11);scene.add(plaque);
 block('#5a3528',0,4.16,9.92,4.76,.8,.35);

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

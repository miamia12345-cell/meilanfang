// +Z is the street side. Massing is interpretive, not a survey.
function buildTheatre(T){
 function layout({box,round,roof,at,facade,pot}){
  const red='#963425',teal='#225350',stone='#b9af9a',gold='#dbae5c',wood='#5b2b1c';
  box('#4b2f1d',0,-.49,1,22,.88,28);
  box('#af955c',0,-.29,1,22.04,.055,28.04);
  for(let i=-10;i<=10;i++)for(let j=-13;j<=13;j++)
   box(['#c2baa9','#bfb39e','#c5b8a5'][Math.abs(i+j*j)%3],i*1.04,0,j+1,1.025,.06,.984);
  // Double-height auditorium with lower side aisles.
  box('#8a8b87',0,3.73,-2.2,12.9,7.46,18.2);
  at(0,0,-2.2,Math.PI/2,()=>roof(19.22,14.2,7.48,2.23));
  for(const s of [-1,1]){
   for(let i=0;i<32;i++){
    const u=(i+.5)/32;
    box('#a7a396',0,7.43+u*1.12,-2.2+9.02*s,12.86*(1-1.32*u+.32*u*u),.105,.18);
   }
   at(s*6.94,0,-2.4,s*Math.PI/2,()=>facade(16.94,3.55,3.69,7));
   for(let j=-4;j<=4;j++){
    const p=j*1.99-2.2;
    box(wood,s*6.49,5.99,p,.16,1.84,1.51);
    box('#c79762',s*6.59,6,p,.07,1.57,1.31);
    for(let k=-3;k<=3;k++)box(teal,s*6.65,6,p+k*.18,.05,1.58,.04);
    for(let k=-2;k<=2;k++)box(teal,s*6.65,6+k*.28,p,.05,.05,1.4);
    round(red,s*6.63,5.72,p+.88,.097,3.32);
   }
   box(teal,s*6.54,7.05,-2.2,.39,.32,18.15);
   pot(s*7.21,10.52);
  }
  // Front block with a raised central parapet and painted tiled eaves.
  box('#a7a396',0,3.7,7.87,17.5,7.4,4.52);
  box('#545554',0,7.45,7.86,17.8,.2,4.8);
  for(let i=-3;i<=3;i++){
   const x=i*2.38;
   box(wood,x,1.94,10.16,2.21,3.45,.19);
   for(let k=-1;k<=1;k++){
    box(red,x+k*.67,1.89,10.29,.63,3.08,.11);
    box('#c19462',x+k*.67,2.39,10.365,.55,1.62,.07);
    box('#6b2d1d',x+k*.67,.97,10.36,.5,.92,.07);
    for(let j=-1;j<=1;j++)box(wood,x+k*.67+j*.16,2.39,10.42,.028,1.65,.05);
   }
   for(let j=-2;j<=2;j++)box(wood,x,2.39+j*.32,10.43,2.08,.047,.04);
   box('#f0e5cf',x,6.11,10.21,2.33,2.87,.22);
   if(i){
    box(teal,x,6.13,10.35,1.68,1.91,.11);
    box('#ad9171',x,6.13,10.43,1.49,1.73,.06);
    for(let k=-3;k<=3;k++)box(wood,x+k*.2,6.13,10.5,.045,1.76,.08);
    for(let j=-2;j<=2;j++)box(wood,x,6.13+j*.31,10.5,1.49,.046,.08);
   }
  }
  for(let j=-3.5;j<=3.5;j++){
   const x=j*2.38;
   round(red,x,2.04,10.86,.174,3.65);round(stone,x,.36,10.86,.24,.58);
   box(teal,x,3.79,10.87,.61,.48,.77);
   box(gold,x,3.83,11.28,.2,.2,.05,0,Math.PI/4);
   box(stone,x,6.1,10.35,.21,3.02,.4);
  }
  for(const x of [-5.95,-3.57,3.57,5.95]){
   round('#c33b1d',x,3.02,11.13,.328,.69);
   for(let y of [2.69,3.35])round(gold,x,y,11.13,.26,.09);
   round(gold,x,2.43,11.13,.045,.43);
  }
  at(0,0,10.46,0,()=>roof(18.28,2.78,4,.57));
  box('#eee1c8',0,7.75,8.01,17.8,.3,4.86);
  box('#d5c7ad',0,8.06,10.14,5.96,.51,.47);
  box('#efe4cf',0,8.45,10.14,3.86,.34,.47);
  box('#625f56',0,7.95,7.73,17.46,.15,4.18);
  for(let i=-42;i<=42;i++)box('#848177',i*.204,8.05,7.73,.064,.07,4.17);
  for(let j=0;j<3;j++)box(stone,0,.067*(3-j),10.75+j*.36,6.57,.134*(3-j),.44);
 }
 layout.shadows=under=>{under(0,-2,21,25);under(0,9,21,7)};
 const scene=buildResidence(T,null,layout);
 const cv=document.createElement('canvas');cv.width=256;cv.height=820;
 const ctx=cv.getContext('2d');ctx.fillStyle='#213e3a';ctx.fillRect(0,0,256,820);
 ctx.strokeStyle='#d5ae62';ctx.lineWidth=8;ctx.strokeRect(10,10,236,800);
 ctx.fillStyle='#ffe1a3';ctx.font='bold 182px KaiTi,SimSun,serif';ctx.textAlign='center';
 [...'中和園'].forEach((ch,i)=>ctx.fillText(ch,128,226+i*247));
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(1.11,3.55),new T.MeshBasicMaterial({map}));
 sign.position.set(0,6.6,10.57);scene.add(sign);
 return scene;
}

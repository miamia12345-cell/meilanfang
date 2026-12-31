// Interpretive single courtyard. Dimensions are for the maquette only.
function southCourt({box,at,wall,facade,gate,tree,pot,rand}){
 const colors=['#b8afa0','#b9ae9d','#b3ab9d','#bcb3a4'];
 box('#482e22',0,-.49,1,21,.9,23);
 box('#b99257',0,-.31,1,21.04,.055,23.04);
 box('#8a6141',0,-.09,1,21,.16,23);
 for(let j=0;j<32;j++)for(let i=0;i<19;i++)
  box(colors[Math.floor(rand()*4)],(i-9)*1.08,0,(j-15.5)*.7+1,1.062,.04,.687);
 wall(0,-9.45,19);
 wall(-3.4,9,12.2);wall(8.1,9,2.8);
 for(const side of [-1,1]){
  at(side*9.5,0,-.22,Math.PI/2,()=>wall(0,0,18.6));
  at(side*7,0,1,-side*Math.PI/2,()=>facade(8.4,4.3,3.69,3));
  pot(side*2.42,-2.84);
  pot(side*4.38,4.52);
 }
 at(0,0,-6.43,0,()=>facade(11,5.35,3.69,3));
 gate(4.7,9,true);
 tree(-3.04,1.83,1.1);
 // Stone edging around the tree well and doorstep.
 for(const s of [-1,1]){
  box('#928978',-3.04+s*.74,.11,1.83,.13,.18,1.6);
  box('#928978',-3.04,.11,1.83+s*.74,1.42,.18,.13);
  box('#ad9f8c',4.7+s*1.45,.39,9.84,.38,.74,.55);
 }
 box('#aba295',4.7,.09,10,2.66,.15,.56);
}
southCourt.shadows=under=>{
 under(0,-6,18,10);under(-3,1.83,5,5);under(0,9,21,4);
 for(const s of [-1,1])under(s*7,1,9,14);
};

'use strict';
const routeIds=['guanghelou','qingyun','jixiangyuan','zhenguang','kaiming','zhonghe','memorial','renmin','meitheatre'];
const historyParams=new URLSearchParams(location.hash.slice(1));
const footprint=new Set((historyParams.get('visits')||'').split(',').filter(id=>routeIds.includes(id)));
footprint.add('meitheatre');
const placeName=id=>window.MEI_MAP_PLACES.find(p=>p.id===id).name;
let guest='';
function ticket(){
 const count=footprint.size;
 show(`<div class="ticket"><img id="preview" alt="纪念票 · 已到访${[...footprint].map(placeName).join('、')}">
 <section><small>北京 · 一生一城</small><h2 id="title">我的漫游足迹</h2>
 <p id="count">已到访 ${count} / 9 站。朱红色标出本次到访的地点。${count===9?'九站已走遍！':'可从顶部导航继续探索。'}</p>
 <label>票面署名（可选）<input id="guest" maxlength="12" placeholder="留空使用「观众」" autocomplete="off"></label>
 <div class="buttons"><button class="primary" id="save">保存纪念票</button><button class="prev" id="end">${parent===window?'回地图':'看尾声'}</button></div>
 <p>PNG 图片 · 署名只在本机绘制。若浏览器未下载，可长按或右键保存票面。</p></section></div>`);
 const input=$('#guest'),preview=$('#preview');
 input.value=guest;
 function renderTicket(){
  guest=input.value;
  const cv=document.createElement('canvas');cv.width=1440;cv.height=900;
  const c=cv.getContext('2d'),ink='#382821',red='#932f29',gold='#c6a063',paper='#fbefd6';
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function label(str,x,y,size,color,align='left',max=1350){
   c.fillStyle=color;c.font='bold '+size+'px "Songti SC",SimSun,serif';c.textAlign=align;c.fillText(str,x,y,max);
  }
  rect(0,0,1440,900,paper);rect(0,0,1440,260,red);
  c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(21,21,1398,858);c.lineWidth=1;c.strokeRect(30,30,1380,840);
  // Plum bough, flowers and buds.
  c.strokeStyle='#622525';c.lineWidth=14;c.beginPath();c.moveTo(1415,216);c.bezierCurveTo(1300,102,1140,218,923,58);c.stroke();
  c.lineWidth=6;c.beginPath();c.moveTo(1260,159);c.quadraticCurveTo(1190,70,1095,39);c.moveTo(1133,148);c.lineTo(1000,209);c.stroke();
  for(const [x,y,r] of [[1280,153,40],[1182,88,28],[1124,144,42],[1040,189,24],[989,104,29],[1084,44,10],[938,60,14],[1347,193,17]]){
   c.save();c.translate(x,y);c.rotate(x);
   for(let i=0;i<5;i++){c.rotate(Math.PI*2/5);c.beginPath();c.ellipse(0,-r*.65,r*.47,r*.61,0,0,Math.PI*2);c.fillStyle=paper;c.fill()}
   c.beginPath();c.arc(0,0,r*.27,0,Math.PI*2);c.fillStyle=gold;c.fill();c.restore();
  }
  label('以 身 入 境    /    北 京 九 址',78,94,34,'#f2d39e');
  label('梅兰芳 · 漫游纪念票',74,205,84,paper);
  const today=new Date(),date=[today.getFullYear(),today.getMonth()+1,today.getDate()].map(v=>('0'+v).slice(v>99?-4:-2)).join('.');
  label(guest.trim()||'观众',80,343,48,ink,'left',650);
  label('到访  '+count+' / 9',838,340,38,red);
  label(date,1350,340,36,ink,'right');
  c.strokeStyle=gold;c.lineWidth=2;c.setLineDash([8,9]);c.beginPath();c.moveTo(70,385);c.lineTo(1370,385);c.stroke();c.setLineDash([]);
  routeIds.forEach((id,i)=>{
   const x=82+434*(i%3),y=464+113*Math.floor(i/3),on=footprint.has(id),color=on?red:'#a89a86';
   c.strokeStyle=color;c.lineWidth=3;c.strokeRect(x,y-37,73,73);
   if(on)rect(x+5,y-32,63,63,color);
   label('0'+(i+1),x+36,y+11,32,on?paper:color,'center');
   label(placeName(id),x+94,y+14,40,color);
  });
  rect(72,776,1296,2,gold);
  label('一 生 一 城    ·    梅 兰 芳 与 北 京',80,840,28,red);
  label('数字漫游留念   /   非入场凭证',1350,840,26,ink,'right');
  preview.src=cv.toDataURL('image/png');return cv;
 }
 input.oninput=renderTicket;renderTicket();
 $('#save').onclick=()=>{
  renderTicket().toBlob(blob=>{
   if(!blob)return;
   const link=document.createElement('a');link.href=URL.createObjectURL(blob);
   link.download='梅兰芳北京漫游纪念票.png';
   article.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  },'image/png');
 };
 $('#end').onclick=()=>{modal.close();finishStation()};
}

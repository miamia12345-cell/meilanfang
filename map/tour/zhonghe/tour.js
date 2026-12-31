'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','hall','stage'],labels=['中和戏院','池座','戏台'];
const scenes=[
 ['北京 · 前门粮食店街','中和戏院','1928 年 4 月 6 日，梅兰芳在中和园首演《凤还巢》，饰程雪娥。穿过红柱，去看半圆形的台唇。','走进池座'],
 ['池座 · 面向戏台','出将入相','台上有两道门帘。按传统京剧的习惯，演员通常从哪一道门上场？点选门帘或下方门名。','入相'],
 ['台上 · 面向观众','换个方向看','刚才在观众右边的上场门，如今在你左后方。试着用一桌二椅布置舞台，再走一次上下场。','摆桌走位']
];
let completed=false;
let renderer,scene,camera,quad,materials={},model=false,stage=0,busy=false;
let width,height,tall,yaw,pitch,zoom,span,vertical,bias,anim,raf=0;
const fingers=new Map();
const spots=['door','left','right'].map(id=>$('#'+id));
function setup(){
 try{
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  view.prepend(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();staticOnly()});
  camera=new T.OrthographicCamera(-1,1,1,-1,.1,180);
  // A rotating cylindrical lens, sampled from full equirectangular textures.
  const loader=new T.TextureLoader();
  for(const name of names.slice(1)){
   const map=loader.load(tourTextures[name],draw,undefined,staticOnly);
   map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
   materials[name]=new T.ShaderMaterial({
    uniforms:{bias:{value:0},pano:{value:map},angle:{value:new T.Vector2()},size:{value:new T.Vector2()}},
    vertexShader:'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(coord,0.,1.);}',
    fragmentShader:`varying vec2 coord;
    uniform float bias;uniform vec2 angle,size;
    uniform sampler2D pano;
    void main(){
      float lon=coord.x*size.x;
      vec3 ray=normalize(vec3(sin(lon),(coord.y-bias)*size.y,cos(lon)));
      float c=cos(angle.y),s=sin(angle.y);
      ray.yz=mat2(c,-s,s,c)*ray.yz;
      float u=fract(.5+(atan(ray.x,ray.z)+angle.x)/6.28318531);
      float v=.5+asin(clamp(ray.y,-1.,1.))/3.14159265;
      vec4 pixel=texture2D(pano,vec2(u,v));
      float edge=min(u,1.-u);
      if(edge<.006) pixel=mix(pixel,texture2D(pano,vec2(1.-u,v)),.5*(1.-smoothstep(0.,.006,edge)));
      gl_FragColor=pixel;
      #include <colorspace_fragment>
    }`
   });
  }
  quad=new T.Mesh(new T.PlaneGeometry(2,2),materials.hall);quad.frustumCulled=false;
 }catch(e){console.warn('浏览器将使用静态导览',e);staticOnly()}
}
function staticOnly(){
 renderer?.domElement.remove();renderer=null;model=false;document.body.classList.add('flat');
 if(width){reset();ui()}
}
function resize(){
 width=view.clientWidth;height=view.clientHeight;
 tall=height>620 && (width<=800 || width<=height);

 renderer?.setSize(width,height,false);draw();
}
function draw(){if(!raf)raf=requestAnimationFrame(render)}
function home(){
 if(!stage)return [-.42,.43,.96];
 return stage===1?[0,-.01,tall?.91:.88]:[-.52,-.20,.9];
}
function reset(){anim=null;[yaw,pitch,zoom]=home();draw()}
function focus(){
 if(short.matches||!renderer)return reset();
 const target=home();target[0]=yaw+Math.atan2(Math.sin(target[0]-yaw),Math.cos(target[0]-yaw));
 anim={time:performance.now(),from:[yaw,pitch,zoom],to:target};draw();
}
function point(i,x,y,visible=true){
 const spot=spots[i];
 const lower=tall?height-204:height-(stage===1?88:76);
 const blocked=x>width-135&&y>height*.87-174;
 spot.hidden=blocked || !visible || x<37 || x>width-37 || y<(tall?160:124) || y>lower ||
  (x<$('#copy').getBoundingClientRect().right+20 && y>$('#copy').getBoundingClientRect().top-15 && (!stage||height<620));
 if(!spot.hidden){spot.style.left=x+'px';spot.style.top=y+'px'}
}
// Apply the inverse rotation and the same lens to each image-space landmark.
function project(i,u,v){
 const lon=(u-.5)*2*PI-yaw,lat=(.5-v)*PI;
 const x=Math.sin(lon)*Math.cos(lat),z=Math.cos(lon)*Math.cos(lat),y=Math.sin(lat);
 const a=z*Math.cos(pitch)+y*Math.sin(pitch),b=y*Math.cos(pitch)-z*Math.sin(pitch);
 point(i,width*.5*(1+Math.atan2(x,a)/span),height*.5*(1-bias-b/Math.hypot(x,a)/vertical));
}
function render(time){
 raf=0;
 if(anim){
  const t=clamp((time-anim.time)/700,0,1),q=t*t*(3-2*t);
  [yaw,pitch,zoom]=anim.to.map((n,i)=>anim.from[i]*(1-q)+n*q);
  if(t<1)draw();else anim=null;
 }
 spots.forEach(el=>el.hidden=true);
 if(!stage&&!model){
  const r=still.getBoundingClientRect(),w=Math.min(r.width,r.height*16/9);
  still.querySelector('img').style.width=w+'px';
  point(0,r.left+r.width/2+.096*w,r.top+r.height/2+.185*w*9/16,!tall);
  return;
 }
 if(!renderer){
   const w=stage===1?Math.min(width*1.68,height*2):Math.max(width,height*2),pos=.5;
   if(stage===1){
    const img=still.querySelector('img');
    img.style.width=w+'px';img.style.height='auto';
   }
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*w,height/2+(y-.5)*w/2);
   if(stage===1){pin(1,.299,.48);pin(2,.702,.48)}else pin(0,.5,.65);
   return;
 }
 if(model){
  if(!scene){scene=buildTheatre(T);renderer.shadowMap.needsUpdate=true}
  const size=Math.min(width*(tall ? 0.97:.685)/35,height*(tall ? 0.47:.75)/24)*zoom;
  const cx=width*(tall ? 0.5:.642),cy=height*(tall ? 0.36:.49);
  Object.assign(camera,{left:-cx/size,right:(width-cx)/size,top:cy/size,bottom:(cy-height)/size});
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(75,PI/2-pitch,yaw).add(new T.Vector3(0,3.7,1));
  camera.lookAt(0,3.7,1);renderer.render(scene,camera);
  const gate=new T.Vector3(0,1.92,11.05).project(camera);
  point(0,(gate.x+1)*width/2,(1-gate.y)*height/2,Math.cos(yaw)>.32&&pitch<1.14);
  return;
 }
 const ratio=width/height;
 span=stage===1?1.62/zoom:clamp(ratio*.77,tall?.84:1.08,1.57)/zoom;
 bias=tall ? 0.19:stage===1?0:.085;
 vertical=clamp(span/ratio,.54/zoom,1.44/zoom);
 quad.material=materials[names[stage]];
 const {size,angle}=quad.material.uniforms;
 quad.material.uniforms.bias.value=bias;size.value.set(span,vertical);angle.value.set(yaw,pitch);
 renderer.render(quad,camera);
 if(stage===1){project(1,.299,.48);project(2,.702,.48)}else project(0,.43,.714);
}
function ui(){
 document.body.classList.toggle('cover',!stage&&!model);
 document.body.classList.toggle('model',model);
 const flat=!renderer||(!stage&&!model);
 still.hidden=!flat;still.querySelector('img').style.width='';still.querySelector('img').style.height='';still.querySelector('img').style.objectPosition='';
 still.querySelector('img').src='assets/'+names[stage]+'.webp';
 still.querySelector('img').alt=labels[stage]+'艺术复原';
 if(renderer)renderer.domElement.hidden=flat;
 const content=scenes[stage];
 ['#kicker','h1','#story','#next'].forEach((q,i)=>$(q).textContent=content[i]);
 $('#toggle').hidden=!stage&&!renderer;
 updateControls();
 $('#mark').textContent=!renderer?'静态导览 · AI 艺术复原':model?'三维模型 · 部分推定':stage?'360° 全景 · AI 艺术复原':'剧场模型 · 布局推定';
 $('#hint').textContent=!renderer?'当前浏览器未能开启三维显示':flat?'剧场布局为示意':(model?'拖动旋转':'拖动环视')+'　·　滚轮或双指缩放';

 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',String(i===stage)));
 draw();
}
async function go(id){
 if(busy)return;
 busy=true;fingers.clear();anim=null;
 const wait=n=>new Promise(r=>setTimeout(r,n));
 main.classList.add('switch');if(!short.matches)await wait(250);
 stage=id;model=!!renderer&&!stage;ui();reset();
 requestAnimationFrame(()=>{main.classList.remove('switch');busy=false});
}
function updateControls(){
 $('#toggle').textContent=['正面查看','出将','前往故居'][stage];
 spots[0].querySelector('span').textContent=$('#next').textContent;
 if(stage===2&&completed){
  $('#story').textContent='从出将门上场，在台口亮相，再从入相门下场。回望池座，想想刚才的路线。';
  $('#next').textContent='再练一次';
 }
}
function chooseDoor(right){
 if(busy||stage!==1)return;
 if(right)return go(2);
 $('#story').textContent='“入相”通常是下场门。现在你坐在台下，请找观众右边的“出将”门。';
 if(renderer){anim=null;yaw=1.27;pitch=0;zoom=1;draw()}
}
function toggle(){
 if(stage===2)return finishStation();
 if(stage===1)return chooseDoor(true);
 anim=null;yaw=0;pitch=.18;zoom=1.13;draw();
}
function advance(){
 if(!stage)return go(1);
 if(stage===1)return chooseDoor(false);
 exercise();
}
function magnify(factor){
 if(!renderer)return;
 
 anim=null;zoom=clamp(zoom*factor,model ? 0.72:.88,model?3:1.9);draw();
}
function move(dx,dy){
 if(!renderer)return;
 
 anim=null;
 yaw-=dx*(model?5:2*span||2)/width;
 pitch=clamp(pitch+dy*(model?2:2*vertical||1.5)/height,model ? 0.12:-1.43,model?1.42:1.43);draw();
}
// Click the object itself, including the area around the pin. Dragging never advances.
let tap;
view.onpointerdown=e=>{
 if(e.button!==0||busy)return;
 tap=fingers.size===0?[e.clientX,e.clientY]:null;
 view.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);
};
view.onpointermove=e=>{
 const old=fingers.get(e.pointerId);if(!old)return;
 const x=e.clientX,y=e.clientY;
 if(tap&&Math.hypot(x-tap[0],y-tap[1])<5)return;tap=null;
 if(fingers.size===2){
  const other=Array.from(fingers.values()).find(p=>p!==old);
  const distance=(a,b)=>Math.max(5,Math.hypot(a-other[0],b-other[1]));
  magnify(distance(x,y)/distance(...old));
 }else if(fingers.size===1)move(x-old[0],y-old[1]);
 fingers.set(e.pointerId,[x,y]);
};
view.onlostpointercapture=view.onpointercancel=e=>{fingers.delete(e.pointerId);tap=null};
view.onpointerup=e=>{
 fingers.delete(e.pointerId);
 if(!tap)return;
 tap=null;
 if(main.classList.contains('clean'))return;
 const near=spots.find((el,i)=>{
  if(el.hidden)return false;
  const factor=stage&&renderer?width/(span*2):width*.4;
  const dx=clamp(factor*(i===2 ? 0.35:.16),26,130);
  const dy=clamp(factor*(i===2 ? 0.14:i===1 ? 0.32:.21),26,130);
  return Math.abs(e.clientX-el.offsetLeft)<dx && Math.abs(e.clientY-el.offsetTop)<dy;
 });
 near?.click();
};
view.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-200,200)*.0014))},{passive:false});
$('#plus').onclick=()=>magnify(1.17);$('#minus').onclick=()=>magnify(1/1.17);
$('#reset').onclick=focus;$('#toggle').onclick=toggle;$('#next').onclick=advance;
spots[0].onclick=advance;spots[1].onclick=()=>chooseDoor(false);spots[2].onclick=()=>chooseDoor(true);
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(+b.dataset.id));
function clean(value){
 main.classList.toggle('clean',value);
 $('#clean').setAttribute('aria-pressed',String(value));
 $('#clean').title=value?'显示导览':'隐藏导览';
 $('#clean').setAttribute('aria-label',$('#clean').title);
}
$('#clean').onclick=()=>clean(!main.classList.contains('clean'));
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#full').hidden=true}};
window.addEventListener('resize',resize);
function show(html){
 article.innerHTML=html;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
$('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
window.addEventListener('keydown',e=>{
 if(modal.open)return;
 if(e.key==='Escape')clean(false);
 if(e.ctrlKey||e.metaKey||e.altKey||busy)return;
 const actions={ArrowLeft:()=>move(32,0),ArrowRight:()=>move(-32,0),ArrowUp:()=>move(0,30),ArrowDown:()=>move(0,-30),'+':()=>magnify(1.1),'-':()=>magnify(.9),Home:focus};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
});
$('#plan').onclick=()=>show(`<h2 id="title">粮食店街的中和园</h2>
<p>1928 年 4 月 6 日，梅兰芳在这里首演《凤还巢》，饰程雪娥。街巷资料中有 3 号、5 号两种门牌记载，地图标示粮食店街一带。</p>
<p>西城区档案资料记载，中和园为二层砖木建筑，戏台坐西朝东，台宽 13 米、进深 9 米，台口宽 6 米，台唇向观众席呈半圆形。尺寸所属时期尚待核定。</p>
<p>上场门称“出将”，下场门称“入相”。台上面向观众时，出将在左，入相在右。走位和摆设练习是通用示意，不代表《凤还巢》首演调度。</p>
<p><a target="_blank" rel="noopener" href="https://www.bjxch.gov.cn/file/20210630/1625040089343012318.pdf#page=37">西城区 · 档案记忆西城</a>　<a target="_blank" rel="noopener" href="https://www.cnpoc.cn/cnpoc/gjkt/200902/18a29b5bcc684dafa6dfbdae93517d04.shtml">国家京剧院 · 传统的京剧舞台什么样？</a></p>`);
$('#ref').onclick=()=>show(`<h2 id="title">从粮食店街进戏园</h2><div class="pair">
<figure><figcaption>中和戏院门面局部 · 北京日报</figcaption><img src="../../assets/zhonghe-now.webp" alt="门面红柱和彩绘挑檐"></figure>
<figure><figcaption>粮食店街街区资料 · 北京日报</figcaption><img src="../../assets/zhonghe-street.webp" alt="粮食店街说明牌"></figure></div>
<p>模型参考街景中的红柱、彩绘挑檐和竖排招牌。建筑规模、立面、屋顶和侧后方为推定。池座与台上是两个独立的艺术演绎视角，座席、桌椅位置和帷幕细节可能不同。</p>`);

function exercise(){
 show(`<div class="exercise">
 <svg id="board" viewBox="0 0 560 446" aria-label="从观众席看戏台的俯视练习图"></svg>
 <section><small id="step"></small><h2 id="title"></h2>
 <p id="instruction"></p><p id="result" aria-live="polite"></p>
 <div class="buttons"><button id="redo" class="prev">重摆</button><button id="help" class="prev">看示范</button><button id="continue" class="primary">练走位</button></div>
 </section></div>`);
 const board=$('#board'),next=$('#continue'),result=$('#result');
 const coords=[[116,212],[444,212],[225,108],[335,108],[225,312],[335,312]];
 const route=[[460,44,'出将'],[280,330,'亮相'],[100,44,'入相']];
 let seats=[4,5],selected=0,walking=false,progress=0,drag;
 function placed(){return seats.includes(0)&&seats.includes(1)}
 function drawBoard(){
  const furniture=coords.map(([x,y],i)=>{
   const n=seats.indexOf(i),occupied=n!==-1,active=occupied&&n===selected;
   if(walking&&!occupied)return '';
   const label=['桌左','桌右','左后','右后','左前','右前'][i];
   return `<g transform="translate(${x} ${y})" ${walking?'':`tabindex="0" role="button" data-pos="${i}" aria-label="${label}${occupied?'椅子'+(n+1):'空位'}"`}>
   <rect class="place" x="-43" y="-36" width="86" height="72" rx="9"/>
   ${occupied?`<rect x="-36" y="-30" width="72" height="60" rx="5" fill="${active&&!walking?'#ae482e':'#47221c'}" stroke="#f6d49a" stroke-width="3"/>
   <path d="M-32 17V-21H32V17 M-32 -14H32" fill="none" stroke="#e7b16c" stroke-width="4"/>
   <text y="13">椅${n+1}</text>`:`<text y="8">${label}</text>`}</g>`;
  }).join('');
  const walk=walking?`<path d="${['M460 44','M460 44','M460 44 C558 100 540 254 465 284 Q390 330 280 330','M460 44 C558 100 540 254 465 284 Q390 330 280 330 Q170 330 95 284 C20 254 2 100 100 44'][progress]}" fill="none" stroke="#ffdc91" stroke-width="6" stroke-dasharray="9 6"/>
   ${route.map(([x,y,label],i)=>`<g transform="translate(${x} ${y})" data-pos="${i}" role="button" tabindex="0" aria-label="${label}"><rect x="-46" y="-28" width="92" height="56" rx="8" fill="${i<progress?'#1e6863':'#842e23'}" stroke="#ffe3a1" stroke-width="2"/><text y="7">${label}</text></g>`).join('')}`:'';
  board.innerHTML=`<defs><linearGradient id="wood" x2="0" y2="1"><stop stop-color="#613321"/><stop offset="1" stop-color="#aa6c41"/></linearGradient>
   <pattern id="floor" width="52" height="84" patternUnits="userSpaceOnUse"><path d="M0 0V84M26 0V84M0 15H26M26 55H52" stroke="#401e1552" fill="none" stroke-width="2"/></pattern>
   <path id="apron" d="M18 15H542V283Q525 404 280 404Q35 404 18 283Z"/></defs>
   <rect width="560" height="446" rx="10" fill="#30201b"/><use href="#apron" fill="url(#wood)" stroke="#d2a469" stroke-width="5"/><use href="#apron" fill="url(#floor)"/>
   <path d="M19 16H541V62H19Z" fill="#671e19"/><text x="280" y="46">后　台</text>
   <text x="280" y="435">观 众 席　↑</text>
   <rect x="195" y="166" width="170" height="92" rx="6" fill="#842b1c" stroke="#f2c579" stroke-width="4"/>
   <rect x="203" y="174" width="154" height="76" rx="3" fill="none" stroke="#d4a361" stroke-width="2"/>
   <text x="280" y="220">桌</text>${furniture}${walk}`;
  next.disabled=walking?progress<3:!placed();
  next.style.opacity=next.disabled?'.52':'1';
  $('#step').textContent=walking?'走位练习　'+progress+' / 3':'摆台练习　'+seats.filter(n=>n<2).length+' / 2';
  $('#title').textContent=walking?'从出将到入相':'一桌二椅';
  $('#instruction').textContent=walking?'图下方是观众席。依次点选上场门、台口亮相处和下场门，走完一条示意路线。':'给两位隔桌交谈的人摆座。先选一把椅子，再点空位，或直接拖动，让两把椅子分列桌子左右。';
  $('#redo').textContent=walking?'重走':'重摆';
  next.textContent=walking?'回到台上':'练走位';
 }
 function act(i){
  if(walking){
   if(progress===3)return;
   if(i===progress)progress++;
   result.textContent=progress===3?'走完了！从观众席看，右边上场，左边下场。':['从“出将”门起步。','走到台口中央亮相。','从“入相”门退场。'][progress];
  }else{
   const n=seats.indexOf(i);
   if(n!==-1){selected=n;result.textContent='已选椅'+(n+1)+'，点一个虚线空位。'}
   else{
    seats[selected]=i;selected=1-selected;
    result.textContent=placed()?'两椅分列桌旁，可以隔桌交谈。':i<2?'另一把椅子放在桌子的另一侧。':'这是桌前或桌后。再试试桌子的左右两侧。';
   }
  }
  drawBoard();
 }
 function position(e){return e.target.closest('[data-pos]')}
 board.onpointerdown=e=>{
  const g=position(e);if(!g||walking||drag)return;
  const n=seats.indexOf(+g.dataset.pos);if(n<0)return;
  selected=n;drag={g,n,id:e.pointerId};g.setPointerCapture(e.pointerId);
 };
 board.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
  drag.g.setAttribute('transform','translate('+p.x+' '+p.y+')');
 };
 board.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
  const target=coords.findIndex(([x,y])=>Math.abs(x-p.x)<50&&Math.abs(y-p.y)<45);
  const source=seats[drag.n];drag=null;
  act(target<0||seats.includes(target)?source:target);
 };
 board.onpointercancel=()=>{drag=null;drawBoard()};
 board.onclick=e=>{const g=position(e);if(g)act(+g.dataset.pos)};
 board.onkeydown=e=>{
  const g=position(e);
  if(g&&['Enter',' '].includes(e.key)){
   e.preventDefault();const i=+g.dataset.pos;act(i);
   board.querySelector('[data-pos="'+i+'"]')?.focus();
  }
 };
 $('#redo').onclick=()=>{if(!walking){seats=[4,5];selected=0}progress=0;result.textContent='';drawBoard()};
 $('#help').onclick=()=>{
  if(walking){progress=3;result.textContent='出将 → 台口亮相 → 入相。点“重走”可以自己再试。'}
  else{seats=[0,1];result.textContent='一桌居中，两椅分列。点“重摆”可以自己再试。'}
  drawBoard();
 };
 next.onclick=()=>{
  if(!walking){walking=true;result.textContent='';drawBoard();return}
  completed=true;modal.close();updateControls();focus();
 };
 drawBoard();
}
setup();model=!!renderer;resize();ui();reset();

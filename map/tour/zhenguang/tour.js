'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','hall','sea'],labels=['真光剧场','池座','海底舞台'];
const scenes=[
 ['北京 · 东安门大街','真光剧场','1923 年 11 月，梅兰芳在这里首演《廉锦枫》。一座戏台，怎样演出《镜花缘》里的海底奇遇？','走进池座'],
 ['池座 · 舞台换景','潮起入海','为母亲寻海参，廉锦枫来到海边。试着换下海岸布景，让浪头漫过舞台。','换上海底景'],
 ['海底 · 寻蚌','珊瑚深处','在水草与珊瑚之间，藏着一只粉白相间的蚌。转动视角，找到它并点一下。','提示位置']
];
let changeStart=0,underwater=false,reveal=false,found=false;
let flowing=!short.matches,seconds=0,previous=0;
let renderer,scene,camera,quad,materials={},model=false,stage=0,busy=false;
let width,height,tall,yaw,pitch,zoom,span,vertical,bias,anim,raf=0;
const fingers=new Map();
const spots=['door'].map(id=>$('#'+id));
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
    uniforms:{sea:{value:null},phase:{value:0},clock:{value:0},deck:{value:name==='sea'?1:0},bias:{value:0},pano:{value:map},angle:{value:new T.Vector2()},size:{value:new T.Vector2()}},
    vertexShader:'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(coord,0.,1.);}',
    fragmentShader:`varying vec2 coord;
    uniform float bias,phase,clock,deck;uniform vec2 angle,size;
    uniform sampler2D pano,sea;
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
      // Raise the waterline only in the painted opening; preserve the proscenium.
      vec2 uv=vec2(u,1.-v);
      float front=.63-.41*phase+.012*sin(u*91.+clock*3.)+.005*sin(u*185.-clock);
      float side=.121+.039*smoothstep(.30,.49,uv.y);
      float setMask=(1.-smoothstep(side-.002,side,abs(u-.5)))*smoothstep(.297,.303,uv.y)*(1.-smoothstep(.573,.579,uv.y));
      float wet=max(deck,setMask*smoothstep(front-.016,front+.016,uv.y));
      if(wet>0.){
       vec2 st=mix(vec2(.5+(u-.5)*2.15,.18+(uv.y-.30)*1.66),uv,deck);
       vec3 color=texture2D(sea,vec2(st.x,1.-st.y)).rgb;
       float t=clock;
       float a=sin(st.x*81.+sin(st.y*67.+t)*1.9+t*.73);
       float b=sin(st.y*101.+sin(st.x*63.-t)*2.3-t*1.2);
       float glow=pow(1.-abs(.5*(a+b)),9.);
       float rays=pow(.5+.5*sin(st.x*131.+st.y*13.+2.*sin(st.x*50.+t*.61)),4.);
       float lit=(1.-smoothstep(.33,.41,abs(st.x-.5)))*smoothstep(.11,.22,st.y)*(1.-smoothstep(.81,.92,st.y));
       color+=vec3(.09,.46,.51)*lit*(.19*glow+.16*rays);
       color+=vec3(.42,.85,.87)*(1.-smoothstep(0.,.012,abs(uv.y-front)))*(1.-deck);
       pixel.rgb=mix(pixel.rgb,color,wet);
      }
      gl_FragColor=pixel;
      #include <colorspace_fragment>
    }`
   });
  }
  for(const mat of Object.values(materials))mat.uniforms.sea.value=materials.sea.uniforms.pano.value;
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
 if(!stage)return [-.43,.35,.97];
 return stage===1?[0,.04,.88]:[reveal?.48:tall?-.09:-.33,-.11,.96];
}
function reset(){anim=null;[yaw,pitch,zoom]=home();draw()}
function focus(){
 if(short.matches||!renderer)return reset();
 const target=home();target[0]=yaw+Math.atan2(Math.sin(target[0]-yaw),Math.cos(target[0]-yaw));
 anim={time:performance.now(),from:[yaw,pitch,zoom],to:target};draw();
}
function point(i,x,y,visible=true){
 const spot=spots[i];
 const lower=tall?height-204:height-(i===2?134:76);
 const blocked=x>width-135&&y>height*.87-174;
 spot.hidden=blocked || !visible || x<59 || x>width-59 || y<(tall?160:124) || y>lower ||
  (x<$('#copy').getBoundingClientRect().right+20 && y>$('#copy').getBoundingClientRect().top-15 && (!stage||height<620||i===2));
 if(!spot.hidden){spot.style.left=x+'px';spot.style.top=y+'px'}
}
// Apply the inverse rotation and the same lens to each image-space landmark.
function project(i,u,v){
 const lon=(u-.5)*2*PI-yaw,lat=(.5-v)*PI;
 const x=Math.sin(lon)*Math.cos(lat),z=Math.cos(lon)*Math.cos(lat),y=Math.sin(lat);
 const a=z*Math.cos(pitch)+y*Math.sin(pitch),b=y*Math.cos(pitch)-z*Math.sin(pitch);
 point(i,width*.5*(1+Math.atan2(x,a)/span),height*.5*(1-bias-b/Math.hypot(x,a)/vertical));
}
let waterTimer;
function scheduleWater(){clearTimeout(waterTimer);waterTimer=setTimeout(draw,42)}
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
  point(0,r.left+r.width/2+.112*w,r.top+r.height/2+.185*w*9/16,!tall);
  return;
 }
 if(!renderer){
   const w=Math.max(width,height*2),pos=stage===2?.578:.5;
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*w,height/2+(y-.5)*w/2);
   if(stage===1)pin(0,.5,.5);else pin(0,.578,.571);
   return;
 }
 if(model){
  if(!scene){scene=buildTheatre(T);renderer.shadowMap.needsUpdate=true}
  const size=Math.min(width*(tall ? 0.97:.685)/35,height*(tall ? 0.47:.75)/24)*zoom;
  const cx=width*(tall ? 0.5:.642),cy=height*(tall ? 0.36:.49);
  Object.assign(camera,{left:-cx/size,right:(width-cx)/size,top:cy/size,bottom:(cy-height)/size});
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(75,PI/2-pitch,yaw).add(new T.Vector3(0,4.5,1));
  camera.lookAt(0,4.5,1);renderer.render(scene,camera);
  const gate=new T.Vector3(0,1.92,11.1).project(camera);
  point(0,(gate.x+1)*width/2,(1-gate.y)*height/2,Math.cos(yaw)>.32&&pitch<1.14);
  return;
 }
 const ratio=width/height;
 span=clamp(ratio*.77,tall ? 0.84:1.08,1.57)/zoom;
 bias=tall ? 0.19:stage===1?0:.085;
 vertical=clamp(span/ratio,.54/zoom,1.44/zoom);
 quad.material=materials[names[stage]];
 const phase=changeStart?clamp((time-changeStart)/1900,0,1):underwater?1:0;
 if(changeStart&&phase===1){changeStart=0;updateControls()}
 if(flowing&&previous)seconds+=clamp((time-previous)/1000,0,.1);
 previous=time;
 quad.material.uniforms.phase.value=phase;
 quad.material.uniforms.clock.value=seconds;
 if(changeStart||((underwater||stage===2)&&flowing&&!modal.open)){
  if(changeStart||anim)draw();else scheduleWater();
 }
 const {size,angle}=quad.material.uniforms;
 quad.material.uniforms.bias.value=bias;size.value.set(span,vertical);angle.value.set(yaw,pitch);
 renderer.render(quad,camera);
 if(stage===2)project(0,.578,.571);else if(!changeStart)project(0,.5,.50);
}
function ui(){
 document.body.classList.toggle('cover',!stage&&!model);
 document.body.classList.toggle('model',model);
 const flat=!renderer||(!stage&&!model);
 still.hidden=!flat;still.querySelector('img').style.width='';still.querySelector('img').style.objectPosition='';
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
 stage=id;underwater=false;changeStart=0;reveal=false;model=!!renderer&&!stage;ui();reset();
 requestAnimationFrame(()=>{main.classList.remove('switch');busy=false});
}
function updateControls(){
 const switching=!!changeStart;
 $('#next').disabled=switching;
 $('#waves').hidden=!renderer||(!underwater&&stage!==2);
 $('#waves').textContent=flowing?'暂停水光':'开启水光';
 if(stage===1){
  $('#next').textContent=!renderer?'进入海底':switching?'换景中…':underwater?'走上舞台':'换上海底景';
  $('#story').textContent=underwater?'海水漫过了岸边。走上舞台，穿过珊瑚，看看廉锦枫遇见了什么。':scenes[1][2];
  if(!renderer){$('#story').textContent='廉锦枫为母亲入海寻参。进入下一景，在珊瑚间找一找蚌。';$('#toggle').hidden=true}
 }
 if(stage===2){
  $('#next').textContent=found?'重看剧照':reveal?'查看答案':'提示位置';
  $('#story').textContent=found?'找到了！回到池座可以再看一次换景。':reveal?'看红珊瑚下方。点一下粉白色的蚌，看看戏里的“刺蚌”。':scenes[2][2];
 }
 $('#toggle').hidden=!renderer&&stage!==2;
 $('#toggle').textContent=['正面查看',underwater?'还原海岸':'直接入海',found?'前往开明':'回到池座'][stage];
 spots[0].classList.toggle('search',stage===2&&!reveal&&!found);
 spots[0].querySelector('span').textContent=stage===2?'蚌壳':$('#next').textContent;
}
$('#waves').onclick=()=>{flowing=!flowing;updateControls();draw()};
modal.addEventListener('close',draw);
function toggle(){
 if(stage===2)return found?finishStation():go(1);
 if(stage===1){
  if(!underwater)return go(2);
  underwater=false;changeStart=0;updateControls();focus();return;
 }
 anim=null;yaw=0;pitch=.14;zoom=1.12;draw();
}
function advance(){
 if(busy||changeStart)return;
 if(!stage)return go(1);
 if(stage===2){
  if(reveal||found)return role();
  reveal=true;focus();updateControls();return;
 }
 if(underwater||!renderer)return go(2);
 underwater=true;changeStart=short.matches?0:performance.now();updateControls();focus();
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
// Invert the cylindrical view so even a partly visible shell accepts a tap.
function hitShell(x,y){
 let u,v;
 if(renderer){
  const lon=(2*x/width-1)*span,dy=(1-2*y/height-bias)*vertical;
  const z=Math.cos(lon),c=Math.cos(pitch),s=Math.sin(pitch);
  const a=Math.atan2(Math.sin(lon),c*z-s*dy)+yaw;
  u=.5+Math.atan2(Math.sin(a),Math.cos(a))/(2*PI);
  v=.5-Math.asin(clamp((s*z+c*dy)/Math.hypot(1,dy),-1,1))/PI;
 }else{
  const w=Math.max(width,2*height);
  u=.578+(x-.578*width)/w;v=.5+2*(y-height/2)/w;
 }
 return Math.hypot((u-.577)/.051,(v-.572)/.088)<=1;
}
view.onpointerup=e=>{
 fingers.delete(e.pointerId);
 if(!tap)return;
 tap=null;
 if(main.classList.contains('clean'))return;
 if(stage===2){
  if(hitShell(e.clientX,e.clientY))role();
  else if(!found)$('#story').textContent='再找找看。在红珊瑚下找粉白色的扇形蚌壳。';
  return;
 }
 const near=spots.find((el,i)=>{
  if(el.hidden)return false;
  const factor=stage&&renderer?width/(span*2):width*.4;
  const dx=clamp(factor*(stage===2?.285:.16),26,180);
  const dy=clamp(factor*.21,26,160);
  return Math.abs(e.clientX-el.offsetLeft)<dx && Math.abs(e.clientY-el.offsetTop)<dy;
 });
 near?.click();
};
view.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-200,200)*.0014))},{passive:false});
$('#plus').onclick=()=>magnify(1.17);$('#minus').onclick=()=>magnify(1/1.17);
$('#reset').onclick=focus;$('#toggle').onclick=toggle;$('#next').onclick=advance;
spots[0].onclick=()=>stage===2?role():advance();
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
$('#plan').onclick=()=>show(`<h2 id="title">《廉锦枫》与真光剧场</h2>
<p>1923 年 11 月，梅兰芳在真光剧场首演《廉锦枫》。齐如山从《镜花缘》中取材，将孝女入海寻参、与蚌精交锋的故事搬上京剧舞台。</p>
<p>同年 12 月 21 日的《申报》提到真光院演出与海底双舞、“刺蚌”等场面。今天看到的水光、换景和蚌壳是为网页设计的互动。</p>
<p><a href="https://zh.wikisource.org/zh-hans/申報/1923/12/21" target="_blank" rel="noopener">读《申报》转录</a>　<a href="https://scripts.xikao.com/play/02007027" target="_blank" rel="noopener">查看《廉锦枫》资料</a></p>`);
$('#ref').onclick=()=>show(`<h2 id="title">东安门大街的拱窗</h2><div class="pair">
<figure><figcaption>中国儿童剧场现貌 · 中国儿童艺术剧院</figcaption><img src="../../assets/zhenguang-building.jpg" alt="真光剧场旧址今貌"></figure>
<figure><figcaption>真光剧场 · 三维示意模型</figcaption><img src="assets/gate.webp" alt="真光剧场三维模型"></figure></div>
<p>今天的东安门大街 64 号是中国儿童剧场。大拱窗、两侧塔楼和圆窗参考现址外观。建筑经过改造，模型的比例、侧后方体量与招牌均为推定。池座和海底舞台为艺术演绎。</p>`);
function role(){
 found=true;reveal=true;updateControls();draw();
 show(`<div class="book"><figure><img src="../../assets/zhenguang-lianjin.webp" alt="梅兰芳饰廉锦枫，俯身伸手"><figcaption>梅兰芳饰廉锦枫 · 梨园百年琐记</figcaption></figure>
 <section><small>《廉锦枫》 · 海底寻蚌</small><h2 id="title">看她的指尖</h2>
 <p>戏里，廉锦枫在海底与蚌精交锋，有一场“刺蚌”。这张角色照只留下一个身段。顺着她的目光，找到伸向斜下方的手，再看另一侧屈起的手臂。</p>
 <p>如果拿掉满台的水光和珊瑚，你会把蚌放在她的哪个方向？</p>
 <div class="buttons"><button class="prev">重看换景</button><button class="primary">前往开明戏院</button></div></section></div>`);
 $('.prev').onclick=()=>{modal.close();found=false;go(1)};
 $('.primary').onclick=()=>{modal.close();finishStation()};
}
setup();model=!!renderer;resize();ui();reset();

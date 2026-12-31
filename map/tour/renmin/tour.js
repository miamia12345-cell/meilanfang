'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','backstage','hall'], labels=['人民剧场','后台','观众席'];
const scenes=[
 ['北京 · 护国寺街 74 号','人民剧场','从护国寺街的家中到这座剧场，梅兰芳把排演了约两个月的新戏《穆桂英挂帅》带上了舞台。','走进后台'],
 ['后台 · 开演前','披挂上阵','先看镜前的翎子，再向右转，找找衣架上的靠旗。对照剧照，看看它们如何勾勒出穆桂英的身形。','看翎子'],
 ['观众席 · 1959 年 5 月 25 日首演','穆桂英挂帅','末场《发兵》 · 25 分 38 秒。梅兰芳原声，选自央视 2023 年音配像节目，非首演现场录音。','入席听戏']
];
const audio=$('audio'),seen=new Set();
let renderer,scene,camera,quad,materials={},model=false,stage=0,busy=false;
let width,height,tall,yaw,pitch,zoom,span,vertical,bias,anim,raf=0;
const fingers=new Map();
const spots=['door','flags','plume'].map(id=>$('#'+id));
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
  quad=new T.Mesh(new T.PlaneGeometry(2,2),materials.backstage);quad.frustumCulled=false;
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
 if(!stage)return [-.49,.43,1];
 return stage===1?[tall?.08:.24,.03,.92]:[0,.08,tall?.9:.91];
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
  point(0,r.left+r.width/2+.117*w,r.top+r.height/2+.128*w*9/16,!tall);
  return;
 }
 if(!renderer){
   const w=Math.max(width,height*2),pos=.5;
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*w,height/2+(y-.5)*w/2);
   if(stage===1){pin(1,.7,.355);pin(2,.42,.354)}else pin(0,.5,.54)
   return;
 }
 if(model){
  if(!scene){scene=buildTheatre(T);renderer.shadowMap.needsUpdate=true}
  const size=Math.min(width*(tall ? 0.97:.685)/35,height*(tall ? 0.47:.75)/24)*zoom;
  const cx=width*(tall ? 0.5:.642),cy=height*(tall ? 0.36:.49);
  Object.assign(camera,{left:-cx/size,right:(width-cx)/size,top:cy/size,bottom:(cy-height)/size});
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(75,PI/2-pitch,yaw).add(new T.Vector3(0,3.5,1));
  camera.lookAt(0,3.5,1);renderer.render(scene,camera);
  const gate=new T.Vector3(0,1.9,10.5).project(camera);
  point(0,(gate.x+1)*width/2,(1-gate.y)*height/2,Math.cos(yaw)>.32&&pitch<1.14);
  return;
 }
 const ratio=width/height;
 span=clamp(ratio*.77,tall ? 0.84:1.08,1.57)/zoom;
 bias=tall ? 0.19:stage===1?0:.085;
 vertical=clamp(span/ratio,.54/zoom,1.44/zoom);
 quad.material=materials[names[stage]];
 const {size,angle}=quad.material.uniforms;
 quad.material.uniforms.bias.value=bias;size.value.set(span,vertical);angle.value.set(yaw,pitch);
 renderer.render(quad,camera);
 if(stage===2)project(0,.5,.54);
 else{
  project(1,.701,.35);
  project(2,.42,.354);
 }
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
 $('#toggle').textContent=['正面查看','直接入席','去大剧院'][stage];
 audio.hidden=$('#repeat').hidden=stage!==2;

 if(stage!==2){audio.pause();$('#error').textContent=''}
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
 if(stage===1){
  $('#kicker').textContent='后台 · 辨认行头　'+seen.size+' / 2';
  $('#next').textContent=!seen.has(0)?'看翎子':!seen.has(1)?'找靠旗':'入席听戏';
  $('#toggle').hidden=seen.size===2;
  if(seen.size===2)$('#story').textContent='翎子随头部动作起伏，靠旗向两侧展开。行头认齐了，去台下听一听穆桂英的唱腔。';
 }
 const label=audio.paused?'入席听戏':'暂停播放';
 if(stage===2)$('#next').textContent=label;
 spots[0].querySelector('span').textContent=stage===2?label:'走进后台';
}
function toggle(){
 if(stage===2){audio.pause();return finishStation()}
 if(stage===1)return go(2);
 anim=null;yaw=0;pitch=.17;zoom=1.14;draw();
}
function advance(){
 if(!stage)return go(1);
 if(stage===1)return seen.size===2?go(2):detail(seen.has(0)?1:0);
 if(!audio.paused)return audio.pause();
 audio.play().catch(err=>{if(err.name!=='AbortError')audioError()});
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
spots[0].onclick=advance;spots[1].onclick=()=>detail(1);spots[2].onclick=()=>detail(0);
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
 if(modal.open||e.target===audio)return;
 if(e.key==='Escape')clean(false);
 if(e.ctrlKey||e.metaKey||e.altKey||busy)return;
 const actions={ArrowLeft:()=>move(32,0),ArrowRight:()=>move(-32,0),ArrowUp:()=>move(0,30),ArrowDown:()=>move(0,-30),'+':()=>magnify(1.1),'-':()=>magnify(.9),Home:focus};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
});
$('#plan').onclick=()=>show('<h2 id="title">护国寺街上的两次登台</h2><p>1955 年 5 月 4 日，人民剧场开幕。梅兰芳登台演出《穆柯寨》，接下来两天又演了《洛神》《奇双会》。</p><p>1959 年 5 月 25 日，《穆桂英挂帅》在这里首演。沿着护国寺街往回走，就能找到梅兰芳排演这出戏的院子。</p><img src="../../assets/renmin-muguaying.webp" alt="梅兰芳饰穆桂英"><small>梅兰芳饰穆桂英 · 年谱资料</small>');
$('#ref').onclick=()=>show(`<h2 id="title">今天的人民剧场</h2><div class="pair">
 <figure><figcaption>剧场外观 · 国家京剧院</figcaption><img src="../../assets/renmin-now.webp" alt="红墙与柱廊"></figure>
 <figure><figcaption>当代展陈空间 · 国家京剧院</figcaption><img src="../../assets/renmin-hall.webp" alt="剧场展厅"></figure></div>
 <p>外观参考现址照片，建筑比例、背面和屋顶为推定。后台、观众席、行头及军帐布景为 AI 艺术演绎，未按首演现场复原。</p>`);
function detail(id){
 const [item,clue,description,regions]=id?
  ['靠旗','找一找肩后向两边展开的三角旗。','靠旗插在背后。留意两边旗尖的高度，想一想，转身时它们会怎样扫过舞台？',[[.04,.37,.34,.59],[.65,.37,.9,.56]]]:
  ['翎子','找一找盔头上方两根细长、弯曲的羽毛。','这对翎子把头部的动作延伸到空中。试着沿羽毛的弧线看过去，再把目光收回到穆桂英的眼神。',[[.28,.103,.403,.249],[.53,.065,.7,.25]]];
 show(`<div class="book"><figure><div class="photo"><img src="../../assets/renmin-muguaying.webp" alt="梅兰芳饰穆桂英，头戴翎子，背插靠旗"></div><figcaption>梅兰芳饰穆桂英 · 年谱资料</figcaption></figure>
 <section><small>后台 · 对照剧照</small><h2 id="title">辨认${item}</h2>
 <p id="answer" aria-live="polite">在剧照中点出${item}。${clue}</p>
 <div class="buttons"><button class="prev">提示位置</button><button class="primary">回到后台</button></div></section></div>`);
 const photo=$('.photo'),answer=$('#answer');
 function reveal(hint){
  if(photo.childElementCount>1)return;
  for(const [x,y,u,v] of regions){
   const mark=document.createElement('i');
   mark.style.cssText='left:'+100*x+'%;top:'+100*y+'%;width:'+100*(u-x)+'%;height:'+100*(v-y)+'%';
   photo.append(mark);
  }
  answer.textContent=(hint?'金圈标出的是'+item+'。':'找到了！')+description;
  seen.add(id);updateControls();
  $('.prev').hidden=true;
  $('.primary').textContent=seen.size===2?'去观众席':id?'再找翎子':'再找靠旗';
  $('.primary').onclick=()=>{
   modal.close();
   if(seen.size===2)return go(2);
   if(!renderer)return detail(1-id);
   anim=null;yaw=id?0:1.37;pitch=.06;zoom=1;draw();
  };
  $('.primary').focus({preventScroll:true});
 }
 photo.onclick=e=>{
  const rect=photo.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
  if(regions.some(([a,b,c,d])=>x>=a-.035&&x<=c+.035&&y>=b-.035&&y<=d+.035))reveal(false);
  else if(photo.childElementCount===1)answer.textContent='再看看。'+clue;
 };
 $('.prev').onclick=()=>reveal(true);
 $('.primary').onclick=()=>modal.close();
}
// Keep the selection local to the station. Never autoplay on arrival.
let start=null,end=null;
const repeat=$('#repeat');
function clock(t){
 return [Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
}
function clearLoop(){
 start=end=null;repeat.textContent='标记起点';
}
repeat.onclick=()=>{
 if(end!==null)return clearLoop();
 if(start===null){
  start=audio.currentTime;
  repeat.textContent='标记终点 · 从 '+clock(start)+' 起';
 }else if(audio.currentTime-start<1){
  clearLoop();repeat.textContent='重新标记起点 · 至少选 1 秒';
 }else{
  end=audio.currentTime;
  repeat.textContent='取消复听 · '+clock(start)+' – '+clock(end);
  audio.currentTime=start;audio.play().catch(audioError);
 }
};
audio.addEventListener('timeupdate',()=>{
 if(end!==null&&!audio.paused&&audio.currentTime>=end)audio.currentTime=start;
});
function audioError(){
 if(stage!==2)return;
 $('#error').innerHTML='暂时无法播放。<a href="https://tv.cctv.com/2023/05/08/VIDEytZDDlkPS8EEnDR5qEa0230508.shtml" target="_blank" rel="noopener">查看央视节目</a>';
}
audio.addEventListener('error',audioError);
audio.addEventListener('play',updateControls);
audio.addEventListener('pause',updateControls);
audio.addEventListener('playing',()=>$('#error').textContent='');
window.addEventListener('pagehide',()=>audio.pause());
setup();model=!!renderer;resize();ui();reset();

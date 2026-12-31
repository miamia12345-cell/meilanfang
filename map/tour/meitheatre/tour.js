'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','lobby','hall'],labels=['梅兰芳大剧院','大厅','观众厅'];
const scenes=[
 ['北京 · 平安里西大街 32 号','梅兰芳大剧院','2007 年 11 月 28 日，这座以梅兰芳命名的剧院开门迎客。走过弧形玻璃幕墙，去大厅看看他的坐像。','走进大厅'],
 ['大厅 · 艺术传承','与先生相遇','看看坐像上抬起的手，再看看金色壁画中的人物。点开两处展品，和实景照片作个对照。','看展品'],
 ['观众厅 · 最后一站','梅香满座','从前门戏园到今天的剧场，台下又坐了一代人。回看梅兰芳的舞台足迹，把这一程收进纪念票。','我的纪念票']
];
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
 if(!stage)return [-.43,.34,.94];
 return stage===1?[.36,-.03,.94]:[0,-.02,.89];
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
   const w=stage===1?Math.min(width*1.68,height*2):Math.max(width,height*2),pos=stage===1?.56:.5;
   if(stage===1){
    const img=still.querySelector('img');
    img.style.left=((width-w)*pos)+"px";img.style.width=w+'px';img.style.height='auto';
   }
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*w,height/2+(y-.5)*w/2);
   if(stage===1){pin(1,.45,.551);pin(2,.673,.46)}else pin(0,.5,.51);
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
  const gate=new T.Vector3(0,1.24,12.1).project(camera);
  point(0,(gate.x+1)*width/2,(1-gate.y)*height/2,Math.cos(yaw)>.32&&pitch<1.14);
  return;
 }
 const ratio=width/height;
 span=stage===1?(tall?1.12:1.48)/zoom:clamp(ratio*.77,tall?.84:1.08,1.57)/zoom;
 bias=tall ? 0.19:stage===1?0:.085;
 vertical=clamp(span/ratio,.54/zoom,1.44/zoom);
 quad.material=materials[names[stage]];
 const {size,angle}=quad.material.uniforms;
 quad.material.uniforms.bias.value=bias;size.value.set(span,vertical);angle.value.set(yaw,pitch);
 renderer.render(quad,camera);
 if(stage===1){project(1,.45,.551);project(2,.673,.46)}else project(0,.5,.51);
}
function ui(){
 document.body.classList.toggle('cover',!stage&&!model);
 document.body.classList.toggle('model',model);
 const flat=!renderer||(!stage&&!model);
 still.hidden=!flat;still.querySelector('img').style.left='';still.querySelector('img').style.width='';still.querySelector('img').style.height='';still.querySelector('img').style.objectPosition='';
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
 $('#toggle').textContent=['正面查看','进观众厅','生涯回顾'][stage];
 spots[0].querySelector('span').textContent=$('#next').textContent;
}
function toggle(){
 if(stage===2)return review(0);
 if(stage===1)return go(2);
 anim=null;yaw=0;pitch=.18;zoom=1.10;draw();
}
function advance(){
 if(!stage)return go(1);
 if(stage===1)return exhibit(0);
 ticket();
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
spots[0].onclick=advance;spots[1].onclick=()=>exhibit(0);spots[2].onclick=()=>exhibit(1);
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
$('#plan').onclick=ticket;
$('#ref').onclick=()=>show(`<h2 id="title">走近梅兰芳大剧院</h2><div class="pair">
<figure><figcaption>夜色中的弧形幕墙 · 北京旅游网</figcaption><img src="../../assets/meitheatre-exterior.png" alt="剧院外景"></figure>
<figure><figcaption>大厅与回廊 · 北京旅游网</figcaption><img src="../../assets/meitheatre-lobby.png" alt="剧院大厅"></figure></div>
<p>模型依据建筑正面照片推定侧面、背面与尺度。大厅参考实景重组，展品位置为漫游设计。观众厅和梅花幕为艺术演绎。剧院在梅兰芳逝世后建成，纪念他对京剧艺术的贡献。</p>`);
function exhibit(i){
 const [image,title,body]=i?
 ['now','金色壁画','画中人物的红袍迎风扬起，马头微微低垂。看看衣摆和长髯的方向，再想想演员怎样用身段表现骑马。']:
 ['statue','一只抬起的手','梅兰芳坐在扶手椅上，一只手轻轻抬到胸前。沿着手指看向他的面庞，这个坐姿让你想起他在舞台上的哪个动作？'];
 show(`<div class="book"><figure><img src="../../assets/meitheatre-${image}.webp" alt="${title}"><figcaption>大厅实景 · 北京旅游网</figcaption></figure>
 <section><small>大厅展品　0${i+1} / 02</small><h2 id="title">${title}</h2><p>${body}</p>
 <div class="buttons"><button class="prev">${i?'看坐像':'回大厅'}</button><button class="primary">${i?'进观众厅':'看壁画'}</button></div></section></div>`);
 $('.prev').onclick=()=>i?exhibit(0):modal.close();
 $('.primary').onclick=()=>{if(!i)return exhibit(1);modal.close();go(2)};
}
const acts=[
 ['1904','第一次登台','guanghelou-playbill.webp','梅兰芳在广和楼登台，演《长生殿·鹊桥密誓》。眼前的广和茶楼戏单印于 1907 年，比首次登台晚三年。','广和茶楼戏单 · 上海图书馆藏'],
 ['1915','月下的嫦娥','jixiang-change.jpg','在吉祥园，梅兰芳首演《嫦娥奔月》。从初登台到编演新戏，灯光、衣袖和身段都成了讲故事的手段。','《嫦娥奔月》角色照 · 沈阳师范大学梅兰芳艺术研究所'],
 ['1924','一扇知音','kaiming-fan.webp','看完《洛神》，泰戈尔为梅兰芳题诗。戏台上的相遇，留在这一柄团扇上。','题诗团扇展照 · 恭王府博物馆'],
 ['1959','再度挂帅','renmin-muguaying.webp','从护国寺街的家中排演，到人民剧场首演，梅兰芳将穆桂英重披战袍的故事带到观众眼前。','梅兰芳饰穆桂英 · 年谱资料'],
 ['2007 至今','今天，谁来听戏？','meitheatre-lobby.png','梅兰芳大剧院开业后，演出、公众开放日和戏曲课堂让新的观众走进剧场。今天的听众里，也有你。','梅兰芳大剧院大厅 · 北京旅游网']
];
function review(i){
 const [date,title,img,body,caption]=acts[i],last=i===acts.length-1;
 show(`<div class="book"><figure><img src="../../assets/${img}" alt="${caption}"><figcaption>${caption}</figcaption></figure><section>
 <small>${date}　·　0${i+1} / 05</small><h2 id="title">${title}</h2><p>${body}</p><div class="buttons"><button class="prev">${i?'上一页':'回座位'}</button><button class="primary">${last?'领取纪念票':'下一页'}</button></div></section></div>`);
 $('.prev').onclick=()=>i?review(i-1):modal.close();
 $('.primary').onclick=()=>last?ticket():review(i+1);
}
setup();model=!!renderer;resize();ui();reset();
if(historyParams.get('ticket')==='1')ticket();

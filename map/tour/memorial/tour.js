'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','courtyard','room'], labels=['门楼与院落','双树正院','北房会客厅'];
const scenes=[
 ['北京 · 护国寺街 9 号','梅兰芳故居','沿着护国寺街，找到东南角的朱门。绕过影壁，穿过二门，便是梅兰芳晚年生活的院子。','走进正院'],
 ['第二进 · 正院','两树之间','梅兰芳曾在这座院子里排演《穆桂英挂帅》。穿过两棵树，沿着石阶进北房，看看他平日练功的地方。','走进北房'],
 ['北房 · 会客厅','镜前的功夫','圆桌左边有一面穿衣镜。梅兰芳在家练功时，常对着它揣摩身段。','走近镜子'],
 ['北房 · 穿衣镜','一招一式','看镜子里的自己，手抬得有多高，身体转过多少，都能再斟酌。回到桌前，翻翻他的舞台往事。','回到圆桌'],
 ['北房 · 圆桌','一册往事','圆桌上放着一本为这次漫游编排的相册。从一张戏单开始，看看他一路走来的舞台。','翻开相册']
];
const notes=[
 '东南角的朱门、彩绘门楣和门墩参考实景。三维模型的门楼正面使用了实景照片。院距、树木和影壁位置为推定。',
 '两棵树、红柱、窗格和台阶参考正院实景。两侧厢房、背面院墙和树影由 AI 补绘。',
 '左侧穿衣镜和正中圆桌都有实景依据。镜中倒影和室内其他方向由 AI 补绘，桌上相册和封面照片是为漫游虚构的道具。'
];
let renderer,scene,camera,quad,materials={},model=false,stage=0,part=0,busy=false;
let width,height,tall,yaw,pitch,zoom,span,vertical,bias,anim,raf=0;
const fingers=new Map();
const spots=['door','mirror','album'].map(id=>$('#'+id));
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
  quad=new T.Mesh(new T.PlaneGeometry(2,2),materials.courtyard);quad.frustumCulled=false;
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
 if(!stage)return [.47,.56,1];
 if(stage===1)return [0,-.02,1];
 if(part===3)return [-.801,0,1.29];
 if(part===4)return [.09,-.465,1.17];
 return [-.343,-.117,1];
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
  point(0,r.left+r.width/2+.059*w,r.top+r.height/2+.282*w*9/16,!tall);
  return;
 }
 if(!renderer){
   const scale=Math.max(width/16,height/9);
   const pos=part===3 ? .27 : part===4 ? .55 : .5;
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*16*scale,height/2+(y-.5)*9*scale);
   if(stage===1)pin(0,.5,.52);else {pin(1,.27,.4);pin(2,.55,.65)}
   return;
 }
 if(model){
  if(!scene){scene=buildResidence(T,()=>{renderer&&(renderer.shadowMap.needsUpdate=true);draw()});renderer.shadowMap.needsUpdate=true}
  const size=Math.min(width*(tall ? 0.97:.685)/42,height*(tall ? 0.47:.75)/30)*zoom;
  const cx=width*(tall ? 0.5:.642),cy=height*(tall ? 0.36:.49);
  Object.assign(camera,{left:-cx/size,right:(width-cx)/size,top:cy/size,bottom:(cy-height)/size});
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(75,PI/2-pitch,yaw).add(new T.Vector3(0,1.4,1));
  camera.lookAt(0,1.4,1);renderer.render(scene,camera);
  const gate=new T.Vector3(9,1.7,14.85).project(camera);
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
 if(stage===1)project(0,.502,.534);
 else{
  if(part!==3)project(1,.371,.49);
  project(2,.515,.65);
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
 const content=scenes[part];
 ['#kicker','h1','#story','#next'].forEach((q,i)=>$(q).textContent=content[i]);
 $('#toggle').hidden=!!stage||!renderer;
 $('#toggle').textContent=model?'返回效果图':'旋转模型';
 $('#mark').textContent=!renderer?'静态导览 · AI 艺术复原':model?'三维模型 · 部分推定':stage?'360° 全景 · AI 艺术复原':'微缩效果图 · AI 艺术复原';
 $('#hint').textContent=!renderer?'当前浏览器未能开启三维显示':flat?'拖动院落查看三维模型':(model?'拖动旋转':'拖动环视')+'　·　滚轮或双指缩放';
 spots[0].querySelector('span').textContent=stage?'走进北房':'走进正院';
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',String(i===stage)));
 draw();
}
async function go(id){
 if(busy)return;
 busy=true;fingers.clear();anim=null;
 const wait=n=>new Promise(r=>setTimeout(r,n));
 main.classList.add('switch');if(!short.matches)await wait(250);
 stage=part=id;model=false;ui();reset();
 requestAnimationFrame(()=>{main.classList.remove('switch');busy=false});
}
function room(id){part=id;ui();focus()}
function toggle(){
 if(!renderer||stage)return;
 model=!model;ui();reset();
}
function advance(){
 if(stage<2)return go(stage+1);
 if(part===4)return album(0);
 room(part+1);
}
function magnify(factor){
 if(!renderer)return;
 if(!stage&&!model)toggle();
 anim=null;zoom=clamp(zoom*factor,model ? 0.72:.88,model?3:1.9);draw();
}
function move(dx,dy){
 if(!renderer)return;
 if(!stage&&!model){if(!dx&&!dy)return;toggle()}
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
spots[0].onclick=advance;spots[1].onclick=()=>room(3);spots[2].onclick=()=>album(0);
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
$('#plan').onclick=()=>show('<h2 id="title">从朱门到北房</h2><img class="map" src="plan.svg" alt="从东南角入口经二门到正院，向北进入会客厅"><p>沿虚线看参观路线。北房与东西厢房采用公开资料中的长宽，院距、附属建筑和高度为推定。</p>');
$('#ref').onclick=()=>{
 const n=names[stage],title=labels[stage];
 show(`<h2 id="title">${title}</h2><div class="pair">
 <figure><figcaption>纪念馆实景 · 北京市政府图集</figcaption><a target="_blank" rel="noopener" href="assets/memorial-${n}.jpg"><img src="assets/memorial-${n}.jpg" alt="${title}实景"></a></figure>
 <figure><figcaption>AI 艺术复原 · 设计效果图</figcaption><a target="_blank" rel="noopener" href="assets/${n}.webp"><img src="assets/${n}.webp" alt="${title}效果图"></a></figure></div>
 <p>${notes[stage]}</p><p><a href="https://www.beijing.gov.cn/tsbj/rwjg/tushuomingrenguju/202406/t20240603_3702922.html" target="_blank" rel="noopener">查看北京市政府《图说名人故居》</a></p>`);
};
const pages=[
 ['guanghelou-playbill.webp','广和茶楼戏单 · 上海图书馆藏','初登戏台','1904 年，梅兰芳在北京广和楼首次登台。眼前这张戏单印于 1907 年，比他初登台晚了三年。'],
 ['jixiang-change.jpg','《嫦娥奔月》角色照 · 沈阳师范大学梅兰芳艺术研究所','月下嫦娥','1915 年，梅兰芳在吉祥园首演《嫦娥奔月》。看这张角色照，留意他的目光、手指和衣袖。'],
 ['kaiming-fan.webp','题诗团扇 · 恭王府博物馆展览资料','一柄团扇','1924 年，梅兰芳为来访的诗人泰戈尔加演《洛神》。后来，泰戈尔把这柄题了诗的团扇送给了他。'],
 ['renmin-muguaying.webp','梅兰芳饰穆桂英 · 课程年谱资料','再度挂帅','1959 年，《穆桂英挂帅》在附近的人民剧场首演。从嫦娥到穆桂英，同样一双手，怎样演出一位统帅的气度？'],
 ['memorial-gate.jpg','梅兰芳纪念馆入口现貌 · 北京市政府图集','故居开门','1986 年 10 月 27 日，梅兰芳纪念馆正式开放。合上相册，我们又回到护国寺街的朱门前。']
];
function album(i){
 const [img,caption,title,body]=pages[i],last=i===pages.length-1;
 show(`<div class="book"><figure><img src="assets/${img}" alt="${caption}"><figcaption>${caption}</figcaption></figure>
 <section aria-live="polite"><small>漫游相册　0${i+1} / 0${pages.length}</small>
 <h2 id="title">${title}</h2><p>${body}</p><div class="buttons">
 <button class="prev" ${i?'':'disabled'}>上一页</button><button class="primary">${last?'合上相册 · 尾声':'下一页'}</button></div></section></div>`);
 $('.prev').onclick=()=>album(i-1);
 $('.primary').onclick=()=>{if(last){modal.close();finishStation()}else album(i+1)};
 $('.primary').focus({preventScroll:true});
}
window.addEventListener('keydown',e=>{
 if(modal.open){
  if($('.book')&&['ArrowLeft','ArrowRight'].includes(e.key))$(e.key==='ArrowLeft'?'.prev':'.primary').click();
  return;
 }
 if(e.key==='Escape')clean(false);
 if(e.ctrlKey||e.metaKey||e.altKey||busy)return;
 const actions={ArrowLeft:()=>move(32,0),ArrowRight:()=>move(-32,0),ArrowUp:()=>move(0,30),ArrowDown:()=>move(0,-30),'+':()=>magnify(1.1),'-':()=>magnify(.9),Home:focus};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
});
setup();resize();ui();reset();

'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','hall','fan'],labels=['开明戏院','池座','会客室'];
const scenes=[
 ['北京 · 珠市口西大街','开明戏院','1924 年，诗人泰戈尔在北京看了一场《洛神》。这里依照开明戏院一说展开，真光剧场一说仍待核实。','走进池座'],
 ['池座 · 一九二四年五月','洛水初逢','圆弧形台口前，黑绒幕低垂。拉开大幕，看看我们为《洛神》设想的月夜。','拉开大幕'],
 ['会客室 · 艺术演绎','一扇知音','案头的素扇是故事的引子。点开它，看看泰戈尔题诗的团扇，再读梅兰芳的回礼。','赏题诗扇']
];
let opening=0,opened=false;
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
    uniforms:{drape:{value:1},bias:{value:0},pano:{value:map},angle:{value:new T.Vector2()},size:{value:new T.Vector2()}},
    vertexShader:'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(coord,0.,1.);}',
    fragmentShader:`varying vec2 coord;
    uniform float bias,drape;uniform vec2 angle,size;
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
      // Velvet in panorama coordinates, so the drapes stay on the stage as the visitor turns.
      float x=abs(u-.5), y=1.-v;
      float frame=.207-.044*pow(max(0.,(.385-y)*7.6),2.);
      float hem=.613-.043*pow(x*4.95,2.);
      float gap=.214*drape*(1.+.08*sin(y*10.));
      float folds=(x-gap)*393./(1.-.54*drape)+sin(y*12.)*.24;
      float wave=.5+.5*cos(folds);
      float light=.006+.024*wave*wave+.005*sin(folds*2.4)+.016*(.6-y);
      vec3 velvet=vec3(.87,.79,.91)*light;
      if(hem-y<.009||x-gap<.0015)velvet=vec3(.59,.34,.10)*(.34+.55*wave);
      if(drape<1.&&x<frame&&x>=gap&&y>.252&&y<hem)pixel.rgb=velvet;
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
 if(!stage)return [-.53,.36,1.04];
 return stage===1?[0,.05,.89]:[-.035,.08,.93];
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
  point(0,r.left+r.width/2+.112*w,r.top+r.height/2+.185*w*9/16,!tall);
  return;
 }
 if(!renderer){
   const w=Math.max(width,height*2),pos=.5;
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*w,height/2+(y-.5)*w/2);
   pin(0,.5,stage===1?.49:.46);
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
  const gate=new T.Vector3(0,1.92,10.1).project(camera);
  point(0,(gate.x+1)*width/2,(1-gate.y)*height/2,Math.cos(yaw)>.32&&pitch<1.14);
  return;
 }
 const ratio=width/height;
 span=clamp(ratio*.77,tall ? 0.84:1.08,1.57)/zoom;
 bias=tall ? 0.19:stage===1?0:.085;
 vertical=clamp(span/ratio,.54/zoom,1.44/zoom);
 quad.material=materials[names[stage]];
 if(stage===1){
  const t=opening?clamp((time-opening)/1550,0,1):opened?1:0;
  quad.material.uniforms.drape.value=t*t*(3-2*t);
  if(opening){if(t<1)draw();else opening=0}
 }
 const {size,angle}=quad.material.uniforms;
 quad.material.uniforms.bias.value=bias;size.value.set(span,vertical);angle.value.set(yaw,pitch);
 renderer.render(quad,camera);
 project(0,.5,stage===1?.49:.46);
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
 stage=id;opened=false;opening=0;model=!!renderer&&!stage;ui();reset();
 requestAnimationFrame(()=>{main.classList.remove('switch');busy=false});
}
function updateControls(){
 const closed=stage===1&&!opened&&renderer;
 if(stage===1){
  $('#story').textContent=closed?scenes[1][2]:'一轮明月映在洛水上。点开梅兰芳的角色照，看看他的手臂与衣袖怎样画出两道弧线。';
  $('#next').textContent=closed?'拉开大幕':'看《洛神》';
 }
 $('#toggle').textContent=['正面查看','去会客室','前往中和戏院'][stage];
 spots[0].querySelector('span').textContent=$('#next').textContent;
}
function toggle(){
 if(stage===2)return finishStation();
 if(stage===1)return go(2);
 anim=null;yaw=0;pitch=.14;zoom=1.19;draw();
}
function advance(){
 if(!stage)return go(1);
 if(stage===2)return fan(0);
 if(opened||!renderer)return role();
 focus();
 opened=true;opening=short.matches?0:performance.now();updateControls();draw();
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
spots[0].onclick=advance;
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
$('#plan').onclick=()=>show(`<h2 id="title">这场《洛神》在哪里演出？</h2>
<p>清华大学校史馆记述，1924 年 5 月 19 日，梅兰芳请泰戈尔一行到开明戏院观看《洛神》。新华网的文章也记作开明剧院。本次漫游采用这一说法。</p>
<p>原项目另记有真光剧场一说，尚未查到对应的原始出处，暂存疑。两个剧场的名字都出现在梅兰芳的演出史中。1923 年，梅兰芳在真光剧场演的是《廉锦枫》。</p>
<p><a href="https://xsg.tsinghua.edu.cn/info/1003/1177.htm" target="_blank" rel="noopener">清华大学校史馆 · 1924：泰戈尔中国行</a>　<a href="https://www.xinhuanet.com/politics/2016-09/15/c_129282291.htm" target="_blank" rel="noopener">新华网 · 梅兰芳与泰戈尔的友谊</a></p>`);
$('#ref').onclick=()=>show(`<h2 id="title">弧形门面与圆柱</h2><div class="pair">
<figure><figcaption>珠市口街景 · 《西城通讯》2013 年第 3 期</figcaption><img src="../../assets/kaiming-building.png" alt="开明戏院旧影"></figure>
<figure><figcaption>三维示意 · 从街角看戏院</figcaption><img src="assets/gate.webp" alt="开明戏院模型"></figure></div>
<p>街景照片拍摄年代未明。弧形门面和圆柱参考照片，侧后方建筑、尺度和题字为推定。黑绒幕与圆形台口参考<a href="https://www.museum.bj.cn/xsyj/content/2009-05/14/content_22158.htm" target="_blank" rel="noopener">首都博物馆资料</a>。洛水布景与会客室为艺术演绎，赠扇发生在观剧之后。</p>`);
function role(){
 show(`<div class="book"><figure><img src="../../assets/kaiming-luoshen.webp" alt="梅兰芳饰洛神"><figcaption>《洛神》角色照 · 北京市梅兰芳艺术基金会供图</figcaption></figure>
 <section><small>一九二四 · 五月十九日</small><h2 id="title">衣袖里的水波</h2>
 <p>从高举的右手往下看，长袖垂落，另一只手又将它托起。想象这双手慢慢移开，水波会往哪边荡去？</p>
 <p>看完《洛神》，泰戈尔到后台向梅兰芳致谢。两人还谈起了舞台布景的用色。</p>
 <div class="buttons"><button class="prev">重看启幕</button><button class="primary">去会客室</button></div></section></div>`);
 $('.prev').hidden=!renderer;
 $('.prev').onclick=()=>{modal.close();go(1)};
 $('.primary').onclick=()=>{modal.close();go(2)};
}
const pages=[
 ['诗人题扇','一柄扇，三种文字','泰戈尔把诗写在团扇上。扇面汇集了孟加拉文、英文和中文。放大照片，转一转，找找横排的笔迹和竖排的字列。','读题诗'],
 ['诗意选读','云雾中的山峰','“认不出你，亲爱的……” 诗里，陌生的语言像一层面纱。隔着语言望去，眼前的人仿佛是一座掩在云雾里的山峰。','看回礼'],
 ['梅兰芳回赠','另一把扇子','泰戈尔用毛笔在团扇上写外文，梅兰芳则用钢笔在折扇上写下洛神登场时的唱词。徐志摩把唱词译给诗人听，舞台上的相遇又延续到临别时。','前往中和戏院']
];
function fan(i){
 const [label,title,body,next]=pages[i];
 show(`<div class="book"><figure><div id="glass"><img src="../../assets/kaiming-${i===2?'tagore':'fan'}.webp" alt="${i===2?'访华期间的泰戈尔':'泰戈尔赠梅兰芳题诗团扇'}"></div>
 <figcaption>${i===2?'泰戈尔访华期间照片 · 清华大学校史馆':'题诗团扇展照 · 恭王府博物馆'}</figcaption>
 ${i===2?'':'<div id="lens"><button id="turn">旋转 90°</button><label>放大<input type="range" min="1" max="3" step=".1" value="1"></label><button id="restore">复位</button></div>'}</figure>
 <section aria-live="polite"><small>0${i+1} / 03　${label}</small><h2 id="title">${title}</h2><p>${body}</p>
 <p><a target="_blank" rel="noopener" href="${['https://artsandculture.google.com/asset/duplicate-of-tuanshan-silk-fan-given-by-tagore-to-mei-lanfang/zQEGueHuYGLE_A?hl=zh-cn','https://www.ccphistory.org.cn/shds/hsrw/content/c84fe23c-b45c-424d-9f00-543bd772de52.html','https://xsg.tsinghua.edu.cn/info/1003/1177.htm'][i]}">${['题扇资料 · 仿制品说明','译句出处 · 上海党史网','回赠记述 · 清华大学校史馆'][i]}</a></p>
 <div class="buttons"><button class="prev">${i?'上一页':'回到桌前'}</button><button class="primary">${next}</button></div></section></div>`);
 if(i<2){
  let angle=0;
  const slider=$('#lens input');
  function adjust(){$('#glass img').style.transform='scale('+slider.value+') rotate('+angle+'deg)'}
  slider.oninput=adjust;
  $('#turn').onclick=()=>{angle+=90;adjust()};
  $('#restore').onclick=()=>{angle=0;slider.value=1;adjust()};
 }
 $('.prev').onclick=()=>i?fan(i-1):modal.close();
 $('.primary').onclick=()=>{if(i<2)return fan(i+1);modal.close();finishStation()};
}
setup();model=!!renderer;resize();ui();reset();

'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','courtyard','room'], labels=['青云胡同','南院','书房'];
const scenes=[
 ['北京 · 约 1915 — 1923','青云胡同旧居','从前门的戏园回到胡同。青年梅兰芳曾住在这里的南院，推开院门，去书房翻一翻那几年的新戏。','走进南院'],
 ['南院 · 艺术复原','一院槐荫','住在青云胡同的几年里，梅兰芳陆续推出了《天女散花》《霸王别姬》等作品。穿过树影，进屋翻翻戏本。','走进书房'],
 ['书房 · 叙事场景','案头有戏','翻开蓝布戏本，比一比两张角色照里的手势。再拿起旁边的粉绸，试着画一道弧线。','翻开戏本']
];
let renderer,scene,camera,quad,materials={},model=false,stage=0,busy=false;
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
 if(!stage)return [.46,.70,1];
 return stage===1?[0,-.02,1]:[.28,-.57,1];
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
  point(0,r.left+r.width/2+.052*w,r.top+r.height/2+.21*w*9/16,!tall);
  return;
 }
 if(!renderer){
   const w=Math.max(width,height*2),pos=stage===1?.5:.55;
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*w,height/2+(y-.5)*w/2);
   if(stage===1)pin(0,.5,.52);else {pin(1,.633,.708);pin(2,.492,.713)}
   return;
 }
 if(model){
  if(!scene){scene=buildResidence(T,()=>{renderer&&(renderer.shadowMap.needsUpdate=true);draw()},southCourt);renderer.shadowMap.needsUpdate=true}
  const size=Math.min(width*(tall ? 0.97:.685)/31,height*(tall ? 0.47:.75)/24)*zoom;
  const cx=width*(tall ? 0.5:.642),cy=height*(tall ? 0.36:.49);
  Object.assign(camera,{left:-cx/size,right:(width-cx)/size,top:cy/size,bottom:(cy-height)/size});
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(75,PI/2-pitch,yaw).add(new T.Vector3(0,1.4,1));
  camera.lookAt(0,1.4,1);renderer.render(scene,camera);
  const gate=new T.Vector3(4.7,1.7,9.3).project(camera);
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
  project(1,.633,.708);
  project(2,.492,.713);
 }
}
function ui(){
 courtyardSound.scene(stage);
 document.body.classList.toggle('cover',!stage&&!model);
 document.body.classList.toggle('model',model);
 const flat=!renderer||(!stage&&!model);
 still.hidden=!flat;still.querySelector('img').style.width='';still.querySelector('img').style.objectPosition='';
 still.querySelector('img').src='assets/'+names[stage]+'.webp';
 still.querySelector('img').alt=labels[stage]+'艺术复原';
 if(renderer)renderer.domElement.hidden=flat;
 const content=scenes[stage];
 ['#kicker','h1','#story','#next'].forEach((q,i)=>$(q).textContent=content[i]);
 $('#toggle').hidden=stage===1||(!stage&&!renderer);
 $('#toggle').textContent=stage?'试舞长绸':'俯瞰院落';
 $('#mark').textContent=!renderer?'静态导览 · AI 艺术复原':model?'三维模型 · 部分推定':stage?'360° 全景 · AI 艺术复原':'院落模型 · 布局推定';
 $('#hint').textContent=!renderer?'当前浏览器未能开启三维显示':flat?'院落布局为示意':(model?'拖动旋转':'拖动环视')+'　·　滚轮或双指缩放';
 spots[0].querySelector('span').textContent=stage?'走进书房':'走进南院';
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
function toggle(){
 if(stage===2)return silk();
 if(!renderer||stage)return;
 anim=null;yaw=0;pitch=1.35;zoom=1;draw();
}
function advance(){
 if(stage<2)return go(stage+1);
 album(0);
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
spots[0].onclick=advance;spots[1].onclick=silk;spots[2].onclick=()=>album(0);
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
$('#plan').onclick=()=>show('<h2 id="title">青云胡同的百年变迁</h2><p>约 1915 — 1923　梅兰芳住在青云胡同南院。这段居住期与多部新戏的创作期重合，具体排练地点尚难确定。</p><p>2018 年起　胡同恢复性修建，旧院落整合为青云贰拾叁艺术中心。</p><p>2025 年　院子里办起公益放映，街坊们又聚在了一起。</p><img src="../../assets/qingyun-screening.jpg" alt="东城区政府发布的公益放映海报">');
$('#ref').onclick=()=>show(`<h2 id="title">今天的青云胡同</h2><div class="pair">
 <figure><figcaption>更新后的巷道 · 人民日报</figcaption><img src="../../assets/qingyun-lane.webp" alt="青云胡同巷道"></figure>
 <figure><figcaption>修缮后的院落 · 北京日报</figcaption><img src="../../assets/qingyun-now.webp" alt="修缮后的院子"></figure></div>
 <p>照片记录的是更新后的 23—29 号院。模型按北京一进院布局推定，南院、书房全景由 AI 演绎。树木、室内陈设、戏本和绸带均为叙事设计。</p>`);
const pages=[
 ['jixiang-change.jpg','《嫦娥奔月》· 沈阳师范大学梅兰芳艺术研究所','指尖的方向','1915 年，《嫦娥奔月》在吉祥园首演。先看看嫦娥的手，再顺着手势找一找她的目光。'],
 ['jixiang-yiluma.jpg','《一缕麻》· 梨园百年琐记','换一个角色','这一页是《一缕麻》里的林纫芬。和上一页相比，衣袖与双手的位置有什么变化？合上戏本，用一段粉绸试试手腕的转折。']
];
function album(i){
 const [img,caption,title,body]=pages[i],last=i===pages.length-1;
 show(`<div class="book"><figure><img src="../../assets/${img}" alt="${caption}"><figcaption>${caption}</figcaption></figure>
 <section aria-live="polite"><small>新戏选页　0${i+1} / 0${pages.length}</small>
 <h2 id="title">${title}</h2><p>${body}</p><div class="audition"><small>同期剧目选听</small>
 <button data-opera="天女散花" aria-pressed="false">《天女散花》</button>
 <button data-opera="霸王别姬" aria-pressed="false">《霸王别姬》</button>
 <audio hidden controls preload="none" id="excerpt"></audio>
 <div role="status" id="excerptNote"></div></div><div class="buttons">
 <button class="prev" ${i?'':'disabled'}>上一页</button><button class="primary">${last?'试舞长绸':'下一页'}</button></div></section></div>`);
 courtyardSound.book();
 $('.prev').onclick=()=>album(i-1);
 $('.primary').onclick=()=>{if(last){silk()}else album(i+1)};
 $('.primary').focus({preventScroll:true});
}
window.addEventListener('keydown',e=>{
 if(e.target.closest('#soundBox,audio'))return;
 if(modal.open){
  if($('.book')&&['ArrowLeft','ArrowRight'].includes(e.key))$(e.key==='ArrowLeft'?'.prev':'.primary').click();
  return;
 }
 if(e.key==='Escape')clean(false);
 if(e.ctrlKey||e.metaKey||e.altKey||busy)return;
 const actions={ArrowLeft:()=>move(32,0),ArrowRight:()=>move(-32,0),ArrowUp:()=>move(0,30),ArrowDown:()=>move(0,-30),'+':()=>magnify(1.1),'-':()=>magnify(.9),Home:focus};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
});
setup();model=!!renderer;resize();ui();reset();
function silk(){
 courtyardSound.leave();
 show(`<small>灵感取自《天女散花》 · 自由描摹</small><h2 id="title">让长绸飞起来</h2>
 <p>按住画面拖动，沿虚线画一个横向的「8」。也可以自由挥动，看看绸面怎样随转折翻飞。</p>
 <svg id="silk" style="display:block;width:100%;height:auto;touch-action:none;cursor:crosshair;background:#30232a;margin-top:16px" viewBox="0 0 640 290" aria-label="长绸轨迹画板">
 <defs><linearGradient id="pink" x2="0" y2="1"><stop stop-color="#fff1bd"/><stop offset=".48" stop-color="#fbaaaa"/><stop offset="1" stop-color="#b84057"/></linearGradient></defs>
 <path d="M320 145 C-30 -168 -30 458 320 145 S670 458 320 145" fill="none" stroke="#fbe1bb" stroke-opacity=".55" stroke-width="2" stroke-dasharray="5 7"/>
 <path id="trail" fill="url(#pink)" stroke="#ffdda7" stroke-width="1"/>
 </svg>
 <div class="buttons" style="flex-wrap:wrap"><button class="prev" id="example">看示范</button><button class="prev" id="clear">重画</button><button class="primary">前往吉祥园</button></div>`);
 const pad=$('#silk'),trail=$('#trail'),guide=pad.querySelector('path');
 let points=[],pointer=null;
 function paint(){
  const edge=sign=>points.map(([x,y],i)=>{
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const half=sign*(3+12*Math.abs(Math.sin(i*.119)))*Math.min(1,(i+1)/6);
   return [x-Math.sin(angle)*half,y+Math.cos(angle)*half].join(',');
  });
  trail.setAttribute('d','M'+edge(1).concat(edge(-1).reverse()).join(' L')+' Z');
 }
 function trace(e){
  if(pointer!==e.pointerId)return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(pad.getScreenCTM().inverse());
  const [x,y]=points.at(-1)||[p.x,p.y],len=Math.hypot(p.x-x,p.y-y);
  if(points.length&&len<3)return;
  if(len>=3)courtyardSound.wave();
  const steps=Math.max(1,Math.round(len/5));
  for(let i=1;i<=steps;i++)points.push([x+(p.x-x)*i/steps,y+(p.y-y)*i/steps]);
  points=points.slice(-350);paint();
 }
 pad.onpointerdown=e=>{
  if(pointer!==null)return;
  pointer=e.pointerId;pad.setPointerCapture(pointer);points=[];trace(e);
 };
 pad.onpointermove=trace;
 pad.onlostpointercapture=()=>pointer=null;
 $('#clear').onclick=()=>{points=[];trail.removeAttribute('d')};
 $('#example').onclick=()=>{
  courtyardSound.wave();
  const length=guide.getTotalLength();
  points=Array.from({length:241},(_,i)=>{
   const p=guide.getPointAtLength(i*length/240);return [p.x,p.y];
  });paint();
 };
 $('.primary').onclick=()=>{modal.close();finishStation()};
 $('#example').focus({preventScroll:true});
}

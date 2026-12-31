'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','hall','wing'],labels=['戏楼全貌','池座','台柱旁'];
const scenes=[
 ['前门 · 肉市街','广和楼','1904 年 8 月 17 日，梅兰芳第一次登台。循着两侧的长廊，去台下找个座位。','坐进池座'],
 ['台下 · 长凳与茶桌','一纸戏单','茶碗旁放着一张广和茶楼的旧戏单。低头看看，能找到这座戏园的名字吗？','低头看戏单'],
 ['台上 · 红柱旁','第一次登台','那天，梅兰芳在《长生殿·鹊桥密誓》中饰演织女。站到台柱旁，眼前的桌椅忽然变成了观众席。','鸣锣开场'],
 ['池座 · 1907 年','三年之后','这是上海图书馆收藏的 1907 年戏单，比梅兰芳初登台晚了三年。点纸面查看原件照片。','走到台柱旁'],
 ['台上 · 回望','从台下到台上','再看一眼刚才坐过的茶桌。离开广和楼，沿街走进青年梅兰芳生活过的青云胡同。','前往青云胡同']
];
let cut=false;
const localFile=path=>window.tourFiles?.[path]||path;
const special=$('#special');

let renderer,scene,camera,quad,materials={},model=false,stage=0,part=0,busy=false;
let width,height,tall,yaw,pitch,zoom,span,vertical,bias,anim,raf=0;
const fingers=new Map();
const spots=['door','pillar','archive'].map(id=>$('#'+id));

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

  const bill=loader.load(tourTextures.bill,draw);
  bill.colorSpace=T.SRGBColorSpace;
  for(const name of names.slice(1)){
   const map=loader.load(tourTextures[name],draw,undefined,staticOnly);
   map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
   materials[name]=new T.ShaderMaterial({
    uniforms:{bill:{value:bill},hall:{value:name==='hall'},bias:{value:0},pano:{value:map},angle:{value:new T.Vector2()},size:{value:new T.Vector2()}},
    vertexShader:'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(coord,0.,1.);}',
    fragmentShader:`varying vec2 coord;
    uniform float bias;uniform vec2 angle,size;
    uniform sampler2D pano,bill;uniform bool hall;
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
      if(hall){
        // Texture the tabletop sheet in panorama coordinates so the printing stays on it.
        float row=(.256-v)/.085;
        float col=(u-.518)/mix(.103,.14,row)+.5;
        if(row>=0.&&row<=1.&&col>=0.&&col<=1.){
          vec3 ink=texture2D(bill,vec2(.188+col*.62,.85-row*.54)).rgb;
          pixel.rgb*=clamp(.06+ink*2.32,.06,1.05);
        }
      }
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
 if(!stage)return cut?[.28,1.03,1]:[.39,.435,1];
 return [[0,0,1],[0,.035,.78],[-1.23,-.06,.84],[.102,-.89,1.24],[-.35,-.19,.82]][part];
}

function reset(){anim=null;[yaw,pitch,zoom]=home();draw()}
function focus(){
 if(short.matches||!renderer)return reset();
 const target=home();target[0]=yaw+Math.atan2(Math.sin(target[0]-yaw),Math.cos(target[0]-yaw));
 anim={time:performance.now(),from:[yaw,pitch,zoom],to:target};draw();
}
function point(i,x,y,visible=true){
 const spot=spots[i];
 const lower=tall?height-204:height-(i===2?107:76);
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
  point(0,r.left+r.width/2+.035*w,r.top+r.height/2+.166*w*9/16,!tall);
  return;
 }
 if(!renderer){
   const r=still.getBoundingClientRect();
   const pos=part===2 ? .365 : .5;
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   if(stage===1)point(2,width*pos+.017*Math.max(width,height*2),height*.77);
   return;
 }
 if(model){
  if(!scene){scene=buildTheatre(T,()=>{renderer&&(renderer.shadowMap.needsUpdate=true);draw()});renderer.shadowMap.needsUpdate=true}
  scene.userData.cutaway(cut);
  const size=Math.min(width*(tall ? .98 : .676)/31,height*(tall ? .46 : .76)/(cut?30:21))*zoom;
  const cx=width*(tall ? 0.5:.642),cy=height*(tall ? 0.36:.49);
  Object.assign(camera,{left:-cx/size,right:(width-cx)/size,top:cy/size,bottom:(cy-height)/size});
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(75,PI/2-pitch,yaw).add(new T.Vector3(0,cut?1:3.6,1));
  camera.lookAt(0,cut?1:3.4,1);renderer.render(scene,camera);
  const gate=(cut?new T.Vector3(0,1,2):new T.Vector3(0,1,4)).project(camera);
  point(0,(gate.x+1)*width/2,(1-gate.y)*height/2,pitch>.21);
  return;
 }
 const ratio=width/height;
 span=clamp(ratio*.77,tall ? 0.84:1.08,1.57)/zoom;
 bias=tall ? .19 : .024;
 vertical=clamp(span/ratio,.54/zoom,1.44/zoom);
 // Match horizontal and vertical scale at the centre of the stage even on narrow phones.
 if(part===3){
  vertical=clamp(span/ratio,height<550 ? .89/zoom : .77/zoom,1.15/zoom);
  span=vertical*ratio;
 }
 quad.material=materials[names[stage]];
 const {size,angle}=quad.material.uniforms;
 quad.material.uniforms.bias.value=bias;size.value.set(span,vertical);angle.value.set(yaw,pitch);
 renderer.render(quad,camera);
 if(stage===1){project(2,.517,.786);if(part===1)project(0,.5,.614)}
 if(part===2)project(1,.213,.472);
}
function ui(){
 theatreSound.scene(part,cut);
 document.body.classList.toggle('cover',!stage&&!model);
 document.body.classList.toggle('model',model);
 const flat=!renderer||(!stage&&!model);
 still.hidden=!flat;
 const img=still.querySelector('img');img.style.width='';img.style.objectPosition='';
 img.src=localFile('assets/'+names[stage]+'.webp');img.alt=labels[stage]+'艺术复原';
 if(renderer)renderer.domElement.hidden=flat;
 const content=cut?['戏楼 · 俯看','双柱戏台','台柱立在戏台前沿，沿两侧游廊看过去，柱子会挡住部分视线。座席和建筑尺度为示意。','坐进池座']:scenes[part];
 ['#kicker','h1','#story','#next'].forEach((q,i)=>$(q).textContent=content[i]);
 $('#toggle').hidden=!!stage||!renderer;
 $('#toggle').textContent=model?'效果图':'旋转模型';
 special.hidden=!model&&part!==3&&part!==4&&part!==2;
 special.textContent=model?(cut?'合上屋顶':'揭开屋顶'):part===3?'读戏单':part===2?'静音回望':'再鸣一锣';
 if(part===2||part===4)$('#kicker').textContent='台口 · 合成锣声';
 $('#mark').textContent=(model?'三维模型 · 布局推定':(!renderer?'静态导览':stage?'360° 全景':'微缩效果图')+' · AI 艺术复原');
 $('#hint').textContent=!renderer?'静态导览':flat?'拖动戏楼查看三维模型':(model?'拖动旋转':'拖动环视')+'　·　滚轮或双指缩放';
 $('#door span').textContent=stage?'看向茶桌':'入池座';
 $('#pillar span').textContent='鸣锣开场';
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',String(i===stage)));
 draw();
}

async function go(id){
 if(busy)return;
 busy=true;fingers.clear();anim=null;
 const wait=n=>new Promise(r=>setTimeout(r,n));
 main.classList.add('switch');if(!short.matches)await wait(250);
 stage=part=id;model=cut=false;ui();reset();
 requestAnimationFrame(()=>{main.classList.remove('switch');busy=false});
}
function room(id){part=id;ui();focus()}
function toggle(){
 if(!renderer||stage)return;
 model=!model;cut=false;if(renderer)renderer.shadowMap.needsUpdate=true;ui();reset();
}
special.onclick=()=>{
 if(model){cut=!cut;renderer.shadowMap.needsUpdate=true;ui();focus()}
 else if(part===3)showBill();else if(part===2)room(4);else gong();
};
// Short synthetic metal strike, played only by an explicit action.
let previousHit;
async function gong(){
 try{
  const strike=theatreSound.strike();if(!strike)return;
  const sound=strike.context;
  if(sound.state==='suspended')await sound.resume();
  const now=sound.currentTime;
  if(previousHit!==undefined&&now-previousHit<.55)return;
  previousHit=now;
  for(const [f,v,d] of [[182,.072,2.4],[264,.066,2.1],[354,.04,1.7],[359,.033,1.55],[483,.04,1.25],[611,.025,1.1],[792,.017,.86],[1132,.018,.52],[1663,.012,.31],[2438,.009,.18],[3421,.009,.12]]){
   const o=sound.createOscillator(),g=sound.createGain();
   o.frequency.setValueAtTime(f*1.052,now);
   o.frequency.exponentialRampToValueAtTime(f,now+.29);
   g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(v,now+.006);
   g.gain.exponentialRampToValueAtTime(.0001,now+d);
   o.connect(g).connect(strike.output);o.start(now);o.stop(now+d+.01);
  }
 }catch{$('#kicker').textContent='台口 · 当前设备无法播放锣声'}
}
function advance(){
 if(part===1)return room(3);
 if(part===2){room(4);gong();return}
 if(part===4)return finishStation();
 go(part===0?1:2);
}
function magnify(factor){
 if(!renderer)return;
 if(!stage&&!model)toggle();
 anim=null;zoom=clamp(zoom*factor,model ? 0.72:.74,model?3:1.9);draw();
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
spots[0].onclick=advance;spots[1].onclick=advance;spots[2].onclick=showBill;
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
 article.innerHTML=html.replace(/(href|src)="(assets\/[^"]+|plan\.svg)"/g,(_,attr,path)=>attr+'="'+localFile(path)+'"');
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
$('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
$('#plan').onclick=()=>show(`<h2 id="title">两次看向戏台</h2><div class="pair">
<figure><figcaption>① 池座 · 找到茶桌上的戏单</figcaption><img src="assets/hall.webp" alt="池座全景展开图"></figure>
<figure><figcaption>② 台口 · 从红柱旁回望</figcaption><img src="assets/wing.webp" alt="台口全景展开图"></figure></div>
<p>两个位置按讲述顺序切换，台柱与座席间距为推定。点击画面中的标记或左下角主按钮即可继续。</p>`);
$('#ref').onclick=()=>show(`<h2 id="title">广和楼的台柱</h2><div class="pair">
<figure><figcaption>复建后的广和楼 · 北京旅游网</figcaption><img src="assets/guanghelou-now.webp" alt="复建后的广和楼"></figure>
<figure><figcaption>AI 艺术复原 · ${labels[stage]}</figcaption><img src="assets/${names[stage]}.webp" alt="复原图"></figure></div>
<p>灰瓦、红柱、两侧游廊参考复建照片。1904 年的屋顶、座席、布景与空间尺度尚无法核实。这里选用仙鹤图案作舞台装饰。</p>
<p><a href="https://www.visitbeijing.com.cn/article/47QkKX45aoQ" target="_blank" rel="noopener">复建照片出处</a>　<a href="https://cflac.org.cn/rwsy/wysmr/zgysmr/201305/t20130513_189376.html" target="_blank" rel="noopener">中国文艺网 · 梅兰芳年谱</a></p>`);
function showBill(){
 theatreSound.paper();
 show(`<div class="book"><figure><div class="ticket"><img src="assets/guanghelou-playbill.webp" alt="1907 年广和茶楼戏单"><i hidden></i></div><figcaption>1907 年 5 月 21 日 · 上海图书馆藏</figcaption></figure>
 <section><small>池座 · 戏单细读</small><h2 id="title">戏园在哪里？</h2><p id="note" aria-live="polite">从右往左看，第一行写着前门外的地址。紧接着的一行，藏着这座戏园的名字。</p>
 <div class="buttons"><button class="prev">找出园名</button><button class="primary">回到池座</button></div></section></div>`);
 $('.prev').onclick=()=>{$('.ticket i').hidden=false;$('#note').textContent='“廣和茶樓”四字就在这里。再往下一行写着光绪三十三年，即 1907 年。这是另一场演出的戏单。';$('.prev').hidden=true};
 $('.primary').onclick=()=>{modal.close();room(3)};
}
window.addEventListener('keydown',e=>{
 if(modal.open||e.target.closest('#soundBox'))return;
 if(e.key==='Escape')clean(false);
 if(e.ctrlKey||e.metaKey||e.altKey||busy)return;
 const actions={ArrowLeft:()=>move(32,0),ArrowRight:()=>move(-32,0),ArrowUp:()=>move(0,30),ArrowDown:()=>move(0,-30),'+':()=>magnify(1.1),'-':()=>magnify(.9),Home:focus};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
});

setup();resize();ui();reset();

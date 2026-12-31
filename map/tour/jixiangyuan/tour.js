'use strict';
const $=s=>document.querySelector(s);
const main=$('main'),view=$('#view'),still=$('#still'),modal=$('dialog'),article=$('article');
const T=window.THREE,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const short=matchMedia('(prefers-reduced-motion: reduce)');
const names=['gate','hall','wing'],labels=['吉祥园门脸','池座与戏台','帘后的侧台'];
const scenes=[
 ['王府井 · 金鱼胡同','吉祥园','1915 年，梅兰芳在这里首演《嫦娥奔月》。认准匾下的一排拱窗，进戏园寻个好座。','入池座'],
 ['池座 · 《嫦娥奔月》','月上戏台','从茶桌前望去，台口没有立柱遮挡。点亮一束追光，看看灯光如何牵动观众的目光。','点亮追光'],
 ['侧台 · 帘后','临上场前','从帘后回望，方才的池座就在眼前。衣架上垂着长袖，戏箱上搁着头面。走近看一看。','走近戏衣'],
 ['池座 · 《嫦娥奔月》','梅兰芳饰嫦娥','追光落在扬起的水袖上。幕中人取自梅兰芳的角色照，拍摄场次待考。点击右上角可看原照。','去侧台'],
 ['侧台 · 衣箱','戏里的嫦娥','这里的戏衣和头面是为漫游设计的。翻看梅兰芳的角色照，找找照片里的发饰和衣袖。','看角色照'],
 ['池座 · 茶桌','桌上一纸戏单','按旧式横排的读法，从右往左辨认剧名。桌上的图像取自项目所收戏单局部，具体演出场次待核。','点亮追光'],
 ['侧台 · 帘外','回望池座','从帘边望过去，观众坐在一张张茶桌前。转回身，看看演员上场前的行头。','走近戏衣']
];
let cut=false,lightStart=null,checkedFrame=false,useStill=false;
const localFile=path=>window.tourFiles?.[path]||path;
const special=$('#special');

let renderer,scene,camera,quad,materials={},model=false,stage=0,part=0,busy=false;
let width,height,tall,yaw,pitch,zoom,span,vertical,bias,anim,raf=0;
const fingers=new Map();
const spots=['door','costume','archive'].map(id=>$('#'+id));
// A separate vector aperture in coordinates of the original 550 x 784 photograph.
function stageAperture(){
 const canvas=document.createElement('canvas');
 canvas.width=550;canvas.height=784;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='black';ctx.fillRect(0,0,550,784);
 ctx.fillStyle='white';
 ctx.fill(new Path2D(`M253 784 L264 704 Q271 668 270 604 L276 533
 Q279 481 283 457 L280 423 Q263 414 264 395 L269 369
 L262 351 259 323 254 318 Q222 310 201 291 L201 312
 Q200 329 174 319 L168 314 164 278 Q135 250 103 211
 L116 162 Q114 156 117 150 L141 94 148 84 163 72 186 94
 L191 111 194 103 199 103 200 117 195 123 Q206 165 226 229
 L230 244 248 236 266 232 262 213 243 203 236 187
 L230 183 226 172 Q217 154 223 130 Q201 123 218 102
 Q193 93 214 76 Q231 58 256 69 L260 72 260 83
 Q272 83 271 98 L280 106 Q302 114 308 146 L313 151
 Q318 159 309 171 L316 191 333 213 370 228 Q382 232 390 248
 L393 261 405 278 416 305 420 337 Q438 356 452 391
 L451 403 432 413 438 447 442 457 441 471 456 512
 L468 548 467 589 454 580 437 599 423 579
 Q423 638 440 732 L451 784 Z`));
 ctx.fill(new Path2D('M240 193 L245 204 Q252 210 244 213 L242 208 244 204 Z'));
 return new T.CanvasTexture(canvas);
}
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
  const role=loader.load(tourTextures.role,draw,undefined,staticOnly);
  if(!tourTextures.role)throw new Error('缺少角色照');
  role.colorSpace=T.SRGBColorSpace;
  const aperture=stageAperture();
  const bill=loader.load(tourTextures.bill,draw);
  bill.colorSpace=T.SRGBColorSpace;
  for(const name of names.slice(1)){
   const map=loader.load(tourTextures[name],draw,undefined,staticOnly);
   map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
   materials[name]=new T.ShaderMaterial({
    uniforms:{role:{value:role},aperture:{value:aperture},bill:{value:bill},hall:{value:name==='hall'},beam:{value:-1},bias:{value:0},pano:{value:map},angle:{value:new T.Vector2()},size:{value:new T.Vector2()}},
    vertexShader:'varying vec2 coord;void main(){coord=position.xy;gl_Position=vec4(coord,0.,1.);}',
    fragmentShader:`varying vec2 coord;
    uniform float beam,bias;uniform vec2 angle,size;
    uniform sampler2D pano,bill,role,aperture;uniform bool hall;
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
        float row=(.254-v)/.158;
        float col=(u-.495)/mix(.114,.185,row)+.5;
        if(row>=0.&&row<=1.&&col>=0.&&col<=1.){
          vec3 ink=texture2D(bill,vec2(col,1.-row)).rgb;
          pixel.rgb*=clamp(.12+ink*1.25,.12,1.08);
        }
      }
      if(beam>=0.){
        // Light follows the painted stage, independently of the viewing direction.
        vec2 p=vec2((u-.5)*2.,v-.5);
        float t=smoothstep(.055,.88,beam);
        float x=mix(-.202,-.026,t);
        float level=smoothstep(0.,.11,beam);
        float spot=length((p-vec2(x,.054+.041*t))/vec2(.096,.138));
        float cone=abs(p.x-mix(x,-.275,clamp((p.y-.048)*2.9,0.,1.)));
        float shaft=(1.-smoothstep(.016,.098-.078*clamp((p.y-.048)*2.9,0.,1.),cone))*smoothstep(-.025,.035,p.y)*(1.-smoothstep(.21,.39,p.y));
        vec3 amber=vec3(1.,.8,.48);
        float falloff=1.-smoothstep(.64,1.19,spot);
        float foot=length((p-vec2(x,-.037))/vec2(.097,.016));
        pixel.rgb=mix(pixel.rgb,pixel.rgb*(.36+falloff*1.03)+amber*(shaft*.047+falloff*.083+.23*exp(-foot*foot)),level);
        // The slide is fixed in stage coordinates, only the lamp changes.
        if(abs(p.x+.026)<.13 && p.y>-.056 && p.y<.235){
          vec2 slide=vec2((p.x+.026)*3.141593,tan(p.y*3.141593-.13));
          vec2 uv=(slide-vec2(0.,-.267))/vec2(.609,.868)+vec2(.5,0.);
          float mask=texture2D(aperture,uv).r*smoothstep(.012,.169,uv.y);
          vec3 photo=texture2D(role,uv).rgb;
          float reveal=smoothstep(.27,.79,beam)*smoothstep(.0,.52,falloff);
          pixel.rgb=mix(pixel.rgb,photo,mask*reveal);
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
 if(!stage)return cut?[.32,.91,1]:[.46,.32,1];
 if(part===5)return [0,-.95,1.1];
 if(part===6)return [1.86,-.062,1.1];
 if(stage===1)return [0,part===3 ? .13 : -.036,part===3 ? 1.08 : .8];
 if(part===4)return [-.609,.06,1.12];
 return [tall?-.301:-.035,.024,.89];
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
// Check the projected white sleeve once at the home view. Some embedded
// browsers create the GL context but silently fail to sample the photo texture.
function checkProjection(){
 if(checkedFrame||anim||Math.abs(Math.sin(yaw/2))>.001||Math.abs(pitch-.13)>.001||Math.abs(zoom-1.08)>.001)return;
 checkedFrame=true;
 const gl=renderer.getContext(),rgba=new Uint8Array(4);
 const x=.5*(1-.059*PI/span);
 const y=.5*(1+bias+Math.tan(.154*PI-.13)/vertical);
 try{
  gl.readPixels(Math.floor(x*gl.drawingBufferWidth),Math.floor(y*gl.drawingBufferHeight),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
  if(Math.min(rgba[0],rgba[1],rgba[2])>165)return;
 }catch(e){console.warn('无法核对角色投影',e)}
 useStill=true;ui();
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
  point(0,r.left+r.width/2-.073*w,r.top+r.height/2+.198*w*9/16,!tall);
  return;
 }
 if(part===3&&(!renderer||useStill))return;
 if(!renderer){
   const scale=Math.max(width/18,height/9);
   const pos=stage===1 ? .5 : part===4 ? .351 : .433;
   still.querySelector('img').style.objectPosition=(pos*100)+'% 50%';
   const pin=(i,x,y)=>point(i,width*pos+(x-pos)*18*scale,height/2+(y-.5)*9*scale);
   if(stage===1){if(part!==3)pin(0,.5,.45);pin(2,.5,.818)}else {if(part!==4)pin(1,.36,.42);pin(2,.53,.55)}
   return;
 }
 if(model){
  if(!scene){scene=buildTheatre(T,()=>{renderer&&(renderer.shadowMap.needsUpdate=true);draw()});renderer.shadowMap.needsUpdate=true}
  scene.userData.cutaway(cut);
  const size=Math.min(width*(tall ? .98 : .676)/31,height*(tall ? .46 : .76)/(cut?30:21))*zoom;
  const cx=width*(tall ? 0.5:.642),cy=height*(tall ? 0.36:.49);
  Object.assign(camera,{left:-cx/size,right:(width-cx)/size,top:cy/size,bottom:(cy-height)/size});
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(75,PI/2-pitch,yaw).add(new T.Vector3(0,cut?1:3.4,1));
  camera.lookAt(0,cut?1:3.4,1);renderer.render(scene,camera);
  const gate=(cut?new T.Vector3(0,1,2):new T.Vector3(0,1.55,11.85)).project(camera);
  point(0,(gate.x+1)*width/2,(1-gate.y)*height/2,cut||Math.cos(yaw)>.32&&pitch<1.14);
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
 const amount=part!==3||lightStart===null ? -1 : short.matches ? 1 : clamp((time-lightStart)/2900,0,1);
 quad.material.uniforms.beam.value=stage===1?amount:-1;
 if(amount>=0&&amount<1)draw();
 renderer.render(quad,camera);
 if(amount===1)checkProjection();
 if(stage===1){
   if(part===1)project(0,.5,.465);
   else if(part===3)project(0,.643,.46);
   project(2,.495,.81);
 }else{
   if(part!==4)project(1,.361,.414);
   project(2,.528,.553);
 }
}

function ui(){
 document.body.classList.toggle('cover',!stage&&!model);
 document.body.classList.toggle('model',model);
 const flat=!renderer||(!stage&&!model);
 const backup=part===3&&(!renderer||useStill);
 $('#stillRole').hidden=!backup;
 $('aside').hidden=backup;
 main.classList.toggle('backup',backup);
 $('#ref').lastChild.textContent=part===3?'角色原照':'史料对照';
 still.hidden=backup||!flat;still.querySelector('img').style.width='';still.querySelector('img').style.objectPosition='';
 still.querySelector('img').src=localFile('assets/'+names[stage]+'.webp');
 still.querySelector('img').alt=labels[stage]+'艺术复原';
 if(renderer)renderer.domElement.hidden=flat;
 const content=cut?['王府井 · 戏园剖视','揭开屋顶','台前没有立柱。乐队在旁边的小方台上，正中的戏台留给演员。席位数量和侧台位置为示意。','入池座']:scenes[part];
 ['#kicker','h1','#story','#next'].forEach((q,i)=>$(q).textContent=content[i]);
 $('#toggle').hidden=!!stage||!renderer;
 $('#toggle').textContent=model?'效果图':'旋转模型';
 special.hidden=!model&&!([1,2,3,5,6].includes(part)&&renderer);
 special.textContent=model?(cut?'合上屋顶':'揭开屋顶'):({1:'低头看戏单',2:'回望池座',3:'再看一次',5:'读戏单',6:'回到帘后'})[part];
 if(part===1&&!renderer){
   $('#next').textContent='点亮追光';
   $('#story').textContent='舞台前没有立柱遮挡。1915 年，梅兰芳在这里试着用灯光引导观众的视线。';
 }
 if(backup)$('#story').textContent='梅兰芳在《嫦娥奔月》中的扮相。照片拍摄场次待考，点击右上角查看原照。';
 if(special.hidden)special.textContent='';
 $('#costume span').textContent='看戏衣';
 $('#archive span').textContent=stage===1?'读戏单':'看角色照';
 $('#door span').textContent=!stage?'入池座':part===3?'去侧台':'点亮追光';
 $('#mark').textContent=!renderer?'静态导览 · AI 艺术复原':model?(cut?'剖视示意 · 布局推定':'三维模型 · 部分推定'):stage?'360° 全景 · AI 艺术复原':'微缩效果图 · AI 艺术复原';
 if(part===3)$('#mark').textContent='真实角色照 · AI 复原舞台';
 $('#hint').textContent=!renderer?'当前浏览器未能开启三维显示':flat?'拖动戏园查看三维模型':(model?'拖动旋转':'拖动环视')+'　·　滚轮或双指缩放';

 if(backup)$('#hint').textContent='追光定格画面 · 可查看角色原照';
 if(part===1)$('#kicker').textContent='池座 · 嫦娥追光';
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',String(i===stage)));
 draw();
}
async function go(id){
 if(busy)return;
 busy=true;fingers.clear();anim=null;
 const wait=n=>new Promise(r=>setTimeout(r,n));
 main.classList.add('switch');if(!short.matches)await wait(250);
 stage=part=id;model=cut=false;lightStart=null;ui();reset();
 requestAnimationFrame(()=>{main.classList.remove('switch');busy=false});
}
function room(id){part=id;ui();focus()}
function toggle(){
 if(!renderer||stage)return;
 model=!model;cut=false;if(renderer)renderer.shadowMap.needsUpdate=true;ui();reset();
}
function shine(){
 checkedFrame=false;useStill=false;
 lightStart=performance.now()+(part===5?680:200);part=3;ui();focus();
}
special.onclick=()=>{
 if(model){cut=!cut;renderer.shadowMap.needsUpdate=true;ui();focus()}
 else if(part===1)room(5);
 else if(part===2)room(6);
 else if(part===5)showBill();
 else if(part===6)room(2);
 else shine();
};
function advance(){
 if(!stage)return go(1);
 if(part===1||part===5)return shine();
 if(part===3)return go(2);
 if(part===2||part===6)return room(4);
 archive(0);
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
spots[0].onclick=advance;spots[1].onclick=()=>room(4);spots[2].onclick=()=>stage===1?showBill():archive(0);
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
$('#plan').onclick=()=>show(`<h2 id="title">从池座到侧台</h2>
<a href="plan.svg" target="_blank" rel="noopener"><img class="map" src="plan.svg" alt="中间是池座，左右为包厢，前方有戏台和侧台"></a>
<p>早期戏台宽 5.5 米、深 6 米，台口高 4 米。乐队另有小方台，具体方位、座席数量与后台格局为示意。两处观察点之间直接切换。</p>`);
const refs=[
 ['facade.jpg','旧门脸 · 吉祥大戏院供图','匾额上方的卷草轮廓和下方的拱窗取自这张旧照。拍摄年份待核，首层入口、侧墙和屋顶为推定。','https://news.bjd.com.cn/2026/04/29/11716557.shtml','北京日报 · 吉祥戏院'],
 ['jixiang-now.webp','新吉祥大戏院 · 现代内景','这张照片展示今天的剧场。早期舞台尺寸、池座与包厢参考文字记载。月景幕、红帘、茶桌陈设和追光轨迹是艺术设计。','https://www.visitbeijing.com.cn/article/47dB58pqyHp','北京旅游网 · 新戏与追光'],
 ['jixiang-change.jpg','梅兰芳饰嫦娥 · 角色照','角色照可用来观察扮相，拍摄地点和场次待核。帘后的衣架、头面、戏箱和服饰均为艺术想象。','https://mlfyjs.synu.edu.cn/2024/1106/c6594a96457/page.htm','沈阳师范大学 · 梅兰芳年谱']
];
$('#ref').onclick=()=>{
 if(part===3){
  show(`<div class="book"><figure><a href="assets/jixiang-change.jpg" target="_blank" rel="noopener"><img src="assets/jixiang-change.jpg" alt="梅兰芳饰嫦娥，抬起水袖的黑白角色照"></a><figcaption>梅兰芳饰嫦娥 · 角色照</figcaption></figure>
  <section><small>吉祥园 · 影像资料</small><h2 id="title">《嫦娥奔月》</h2>
  <p>沿着水袖看向梅兰芳的手，再看他的目光。追光演示把这张照片中的人物投在月景幕上。舞台与光路为艺术设计，照片的拍摄地点和场次待核。</p>
  <p><a href="${refs[2][3]}" target="_blank" rel="noopener">图源 · 沈阳师范大学梅兰芳艺术研究所</a></p>
  <div class="buttons"><button class="primary">回到戏台</button></div></section></div>`);
  $('.primary').onclick=()=>modal.close();
  return;
 }
 const [file,cap,desc,url,link]=refs[stage];
 const fig=(path,label)=>`<figure><figcaption>${label}</figcaption><a href="assets/${path}" target="_blank" rel="noopener"><img src="assets/${path}" alt="${label}"></a></figure>`;
 show(`<h2 id="title">${labels[stage]}</h2><div class="pair">${fig(file,cap)}${fig(names[stage]+'.webp','AI 艺术复原 · '+(stage?'全景展开':'微缩外景'))}</div><p>${desc}</p><p><a href="${url}" target="_blank" rel="noopener">${link}</a></p>`);
};
function showBill(){
 show(`<div class="book"><figure><img src="assets/program.png" alt="戏单局部"><figcaption>《嫦娥奔月》戏单局部 · 课程资料</figcaption></figure><section><small>茶桌上的线索</small><h2 id="title">从右往左读</h2>
 <p>看下方四个大字，从右往左正是“嫦娥奔月”。这张戏单的场次尚未核实，不能据此认定它出自 1915 年的首演。</p>
 <div class="buttons"><button class="primary">回到池座</button></div></section></div>`);
 $('.primary').onclick=()=>{modal.close();room(part===3?3:1)};
}
const pages=[
 ['jixiang-change.jpg','梅兰芳饰嫦娥 · 沈阳师范大学梅兰芳艺术研究所','月下的扮相','对照帘后的戏衣，看看照片中人物的衣褶与发饰。照片留下了角色的样子，后台的摆设则是我们的想象。'],
 ['program.png','《嫦娥奔月》戏单局部 · 课程资料','戏单上的新戏','从右往左读最下方的大字，便是《嫦娥奔月》。1915 年，吉祥园的观众在这出戏里看到了追光。图中戏单的具体场次待核。'],
 ['jixiang-yiluma.jpg','梅兰芳饰林纫芬 · 《一缕麻》角色照','从神话到人间','1916 年，梅兰芳在吉祥园演出时装新戏《一缕麻》。同一座戏园，舞台上的人从神话里的嫦娥变成了生活中的林纫芬。']
];
function archive(i){
 const [img,caption,title,body]=pages[i],last=i===pages.length-1;
 show(`<div class="book"><figure><a href="assets/${img}" target="_blank" rel="noopener"><img src="assets/${img}" alt="${caption}"></a><figcaption>${caption}</figcaption></figure>
 <section aria-live="polite"><small>吉祥园影录　0${i+1} / 0${pages.length}</small>
 <h2 id="title">${title}</h2><p>${body}</p><div class="buttons">
 <button class="prev" ${i?'':'disabled'}>上一页</button><button class="primary">${last?'前往真光剧场':'下一页'}</button></div></section></div>`);
 $('.prev').onclick=()=>archive(i-1);
 $('.primary').onclick=()=>{if(last){modal.close();finishStation()}else archive(i+1)};
 $('.primary').focus({preventScroll:true});
}
window.addEventListener('keydown',e=>{
 if(modal.open){
  if($('.prev')&&['ArrowLeft','ArrowRight'].includes(e.key))$(e.key==='ArrowLeft'?'.prev':'.primary').click();
  return;
 }
 if(e.key==='Escape')clean(false);
 if(e.ctrlKey||e.metaKey||e.altKey||busy)return;
 const actions={ArrowLeft:()=>move(32,0),ArrowRight:()=>move(-32,0),ArrowUp:()=>move(0,30),ArrowDown:()=>move(0,-30),'+':()=>magnify(1.1),'-':()=>magnify(.9),Home:focus};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
});
if(document.documentElement.dataset.start==='hall')stage=part=1;
setup();resize();ui();reset();

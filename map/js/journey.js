(()=>{
 'use strict';
 const places=new Map(window.MEI_MAP_PLACES.map(p=>[p.id,p]));
 const stops=['guanghelou','jixiangyuan','memorial'];
 const names=['广和楼','吉祥园','梅兰芳故居'];
 const chapters=[
   ['前门 → 王府井','从初登台到编新戏',['qingyun']],
   ['王府井 → 西城','新戏走进更多戏园',['zhenguang','kaiming','zhonghe']],
   ['西城 · 尾声','舞台上的回声',['renmin','meitheatre']]
 ];
 const dialog=document.createElement('dialog');
 dialog.id='journey';
 dialog.setAttribute('aria-label','一生一城 · 全景漫游');
 dialog.innerHTML=`<div class="trip-bar">
 <button class="trip-close">← 返回地图</button><nav aria-label="选择漫游站点">
 ${names.map((name,i)=>`<button data-stop="${i}"><small>0${i+1}</small>${name}</button>`).join('')}
 </nav><button class="trip-next">下一站 →</button></div>
 <div class="trip-body"></div>`;
 document.body.append(dialog);
 const body=dialog.querySelector('.trip-body'),next=dialog.querySelector('.trip-next');
 let ownsFullscreen=false,index=0,frame=null,transition=false,opener,timer;
 function dispose(){
   clearTimeout(timer);
   frame=null;
   body.replaceChildren();
 }
 function exit(){dialog.close()}
 dialog.onclose=()=>{
   dispose();document.body.classList.remove('in-tour');
   if(ownsFullscreen&&document.fullscreenElement===document.body)document.exitFullscreen().catch(()=>{});
   ownsFullscreen=false;
   opener?.focus({preventScroll:true});
 };
 function visit(i){
   dispose();index=i;transition=false;
   dialog.querySelectorAll('[data-stop]').forEach((btn,n)=>btn.setAttribute('aria-current',n===i?'step':'false'));
   next.textContent=i===2?'看尾声 →':'下一站 →';
   const note=document.createElement('div');note.className='trip-load';
   note.textContent='正在进入'+names[i]+'…';body.append(note);
   frame=document.createElement('iframe');
   frame.title=names[i]+'全景漫游';
   frame.allow='fullscreen *';
   frame.src='./tour/'+stops[i]+'/index.html';
   body.append(frame);
   timer=setTimeout(()=>{
     note.innerHTML='<p>场景加载较慢，请检查漫游文件是否完整。</p><button>重新加载</button>';
     note.querySelector('button').onclick=()=>visit(index);
   },10000);
 }
 function advance(){
   if(transition){if(index===2)exit();else visit(index+1);return}
   transition=true;dispose();
   const [zone,title,ids]=chapters[index];
   const label=index===2?'回到九址地图':'进入'+names[index+1];
   next.textContent=index===2?'结束漫游':'进入下一站';
   body.innerHTML=`<div class="trip-page"><div class="trip-geo" aria-label="北京九址地图"></div>
    <section><small>0${index+1} / 03　　${zone}</small><h2>${title}</h2>
    ${ids.map(id=>{const p=places.get(id);return `<div class="trip-memory"><strong>${p.name}</strong><p>${p.lead}</p></div>`}).join('')}
    <button class="trip-enter">${label}　→</button>
    ${index===2?'<button class="trip-again">从广和楼重游</button>':''}
    </section></div>`;
   const enter=body.querySelector('.trip-enter');
   enter.onclick=advance;enter.focus({preventScroll:true});
   const again=body.querySelector('.trip-again');if(again)again.onclick=()=>visit(0);
   const geo=body.querySelector('.trip-geo');
   // Match the bounds of the atlas's offline OSM sheet.
   const point=id=>{const [lat,lng]=places.get(id).coordinates;return [(lng-116.325)/.12*1000,(39.965-lat)*10000]};
   const path=stops.map(point).join(' ');
   geo.innerHTML=`<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
     <polyline points="${path}" fill="none" stroke="#9c8266" stroke-width="4" stroke-dasharray="9 9"/>
     <polyline class="route-stroke" points="${stops.slice(0,index+2).map(point).join(' ')}" fill="none" stroke="#902e24" stroke-width="7" pathLength="1"/>
     </svg><small>参观顺序示意 · © OpenStreetMap 贡献者</small>`;
   for(const [id,p] of places){
     const [x,y]=point(id),i=stops.indexOf(id),pin=document.createElement('span');
     pin.className=i>=0?'trip-pin':'trip-dot';
     if(ids.includes(id))pin.classList.add('lit');
     pin.style.left=x/10+'%';pin.style.top=y/10+'%';pin.title=p.name;
     if(i>=0){pin.textContent=i+1;const name=document.createElement('b');name.textContent=names[i];pin.append(name)}
     geo.append(pin);
   }
 }
 dialog.querySelector('.trip-close').onclick=exit;next.onclick=advance;
 dialog.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>visit(+b.dataset.stop));
 document.addEventListener('click',e=>{
   const button=e.target.closest('[data-tour]');if(!button)return;
   launch(button.dataset.tour,button);
 });
 function launch(id,button){
   const i=stops.indexOf(id);if(i<0)return;
   opener=button;
   document.querySelectorAll('audio,video').forEach(el=>el.pause());
   document.body.classList.add('in-tour');dialog.showModal();visit(i);
 }
 const requested=new URLSearchParams(location.search).get('tour');
 if(stops.includes(requested))launch(requested,document.querySelector('.tour-launch'));
 window.addEventListener('message',e=>{
   if(!dialog.open||!frame||e.source!==frame.contentWindow||(location.protocol!=="file:"&&e.origin!==location.origin))return;
   if(e.data==='mei:ready'){clearTimeout(timer);body.querySelector('.trip-load')?.remove();frame.focus()}
   if(e.data==='mei:next')advance();
   if(e.data==='mei:exit')exit();
   if(e.data==='mei:full'){
     if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
     else document.body.requestFullscreen?.().then(()=>{ownsFullscreen=true}).catch(()=>{});
   }
 });
})();

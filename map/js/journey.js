(()=>{
 'use strict';
 const places=new Map(window.MEI_MAP_PLACES.map(p=>[p.id,p]));
 const stops=['guanghelou','qingyun','jixiangyuan','zhenguang','kaiming','zhonghe','memorial','renmin','meitheatre'];
 const names=stops.map(id=>places.get(id).name);
 const last=stops.length-1;
 const visited=new Set(),key='mei.journey.stops.v1';
 try{
  const saved=JSON.parse(sessionStorage.getItem(key));
  if(Array.isArray(saved))for(const id of saved)if(stops.includes(id))visited.add(id);
 }catch{} // File viewers may disable storage.
 function record(){
  visited.add(stops[index]);
  try{sessionStorage.setItem(key,JSON.stringify([...visited]))}catch{}
 }
 const chapters=[
   ['前门 · 青云胡同','散戏后，走进胡同',['qingyun']],
   ['青云胡同 → 王府井','从书案到戏台',['jixiangyuan']],
   ['王府井 → 东安门','从月宫到海底',['zhenguang']],
   ['东安门 → 珠市口','从《廉锦枫》到《洛神》',['kaiming']],
   ['珠市口 → 粮食店街','回到前门，看《凤还巢》',['zhonghe']],
   ['粮食店街 → 护国寺街','从戏园走进晚年故居',['memorial']],
   ['护国寺街 · 9 号 → 74 号','从家中排演到登台',['renmin']],
   ['护国寺街 → 平安里','一座以他命名的剧院',['meitheatre']],
   ['北京 · 尾声','梅香留在京城',[]]
 ];
 const dialog=document.createElement('dialog');
 dialog.id='journey';
 dialog.setAttribute('aria-label','一生一城 · 全景漫游');
 dialog.innerHTML=`<div class="trip-bar">
 <button class="trip-close">← 返回地图</button><nav aria-label="选择漫游站点">
 ${names.map((name,i)=>`<button aria-label="${name}" data-stop="${i}"><small>0${i+1}</small><span class="trip-long">${name}</span><span class="trip-short">${name.replace("青云胡同旧居","青云").replace("梅兰芳纪念馆","故居").replace("人民剧场","人民").replace("开明戏院","开明").replace("真光剧场","真光").replace("中和戏院","中和").replace("梅兰芳大剧院","大剧院")}</span></button>`).join('')}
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
 function visit(i,ticket=false){
   dispose();index=i;transition=false;
   dialog.querySelectorAll('[data-stop]').forEach((btn,n)=>btn.setAttribute('aria-current',n===i?'step':'false'));
   dialog.querySelector('[aria-current=step]').scrollIntoView({block:'nearest',inline:'nearest'});
   next.textContent=i===last?'看尾声 →':'下一站 →';
   const note=document.createElement('div');note.className='trip-load';
   note.textContent='正在进入'+names[i]+'…';body.append(note);
   frame=document.createElement('iframe');
   frame.title=names[i]+'全景漫游';
   frame.allow='fullscreen *';
   frame.src='./tour/'+stops[i]+'/index.html';
   if(i===last)frame.src+='#'+new URLSearchParams({visits:[...visited].join(','),ticket:ticket?'1':'0'});
   body.append(frame);
   timer=setTimeout(()=>{
     note.innerHTML='<p>场景加载较慢，请检查漫游文件是否完整。</p><button>重新加载</button>';
     note.querySelector('button').onclick=()=>visit(index);
   },10000);
 }
 function advance(){
   if(transition){if(index===last)exit();else visit(index+1);return}
   transition=true;dispose();
   const [zone,title,ids]=chapters[index];
   const label=index===last?'回到九址地图':'进入'+names[index+1];
   next.textContent=index===last?'结束漫游':'进入下一站';
   body.innerHTML=`<div class="trip-page"><div class="trip-geo" aria-label="北京九址地图"></div>
    <section><small>0${index+1} / 0${stops.length}　　${zone}</small><h2>${title}</h2>
    ${ids.map(id=>{const p=places.get(id);return `<div class="trip-memory"><strong>${p.name}</strong><p>${p.lead}</p></div>`}).join('')}
    <button class="trip-enter">${label}　→</button>
    ${index===last?'<button class="trip-again">从广和楼重游</button>':''}
    </section></div>`;
   const enter=body.querySelector('.trip-enter');
   enter.onclick=advance;enter.focus({preventScroll:true});
   const again=body.querySelector('.trip-again');if(again)again.onclick=()=>visit(0);
   if(index===last){
    const recap=document.createElement('div');
    recap.className='trip-memory';
    recap.innerHTML='<strong>本次到访 '+visited.size+' / '+stops.length+' 站</strong><p>从广和楼的第一声锣响，到今天仍亮着灯的大剧院，梅兰芳的故事还在台上延续。</p><p>朱红印记代表已到访的地点。点击地图上的站点可继续漫游。</p><button class="trip-ticket">保存漫游纪念票</button>';
    enter.before(recap);
    recap.querySelector('button').onclick=()=>visit(last,true);
   }
   const geo=body.querySelector('.trip-geo');
   // Match the bounds of the atlas's offline OSM sheet.
   const point=id=>{const [lat,lng]=places.get(id).coordinates;return [(lng-116.325)/.12*1000,(39.965-lat)*10000]};
   const path=stops.map(point).join(' ');
   geo.innerHTML=`<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
     <polyline points="${path}" fill="none" stroke="#9c8266" stroke-width="4" stroke-dasharray="9 9"/>
     <polyline class="route-stroke" points="${(index===last?[...visited]:stops.slice(0,index+2)).map(point).join(' ')}" fill="none" stroke="#902e24" stroke-width="7" pathLength="1"/>
     </svg><small>${index===last?"首次到访顺序":"参观顺序"}示意 · © OpenStreetMap 贡献者</small>`;
   for(const [id,p] of places){
     const [x,y]=point(id),i=stops.indexOf(id),pin=document.createElement('span');
     pin.dataset.place=id;pin.className=i>=0?'trip-pin':'trip-dot';
     if(ids.includes(id))pin.classList.add('lit');
     pin.style.left=x/10+'%';pin.style.top=y/10+'%';pin.title=p.name;
     if(i>=0){pin.textContent=i+1;const name=document.createElement('b');name.textContent=names[i];pin.append(name)}
     if(index===last&&i>=0){
      pin.classList.toggle('unseen',!visited.has(id));
      pin.tabIndex=0;pin.setAttribute('role','button');
      pin.setAttribute('aria-label',names[i]+(visited.has(id)?' 已到访':' 未到访'));
      pin.onclick=()=>visit(i);
      pin.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();visit(i)}};
     }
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
   if(e.data==='mei:ready'){record();clearTimeout(timer);body.querySelector('.trip-load')?.remove();frame.focus()}
   if(e.data==='mei:next')advance();
   if(e.data==='mei:exit')exit();
   if(e.data==='mei:full'){
     if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
     else document.body.requestFullscreen?.().then(()=>{ownsFullscreen=true}).catch(()=>{});
   }
 });
})();

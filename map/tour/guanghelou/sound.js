'use strict';
// 独立运行和 file:// 内嵌都通过本地脚本按需取得音轨。
const theatreSound=(()=>{
 const el=id=>document.getElementById(id);
 const listen=el('listen'),mix=el('mix'),panel=el('levels'),box=el('soundBox');
 const buses={},buffers={},tracks={};
 let ctx,master,loading,enabled=false,muted=false,played=false,scene=0,roof=false,reading=false;
 function expand(open){
   panel.hidden=!open;mix.setAttribute('aria-expanded',String(open));
 }
 mix.onclick=()=>expand(panel.hidden);
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))expand(false)});
 box.addEventListener('focusout',e=>{if(!box.contains(e.relatedTarget))expand(false)});
 window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!panel.hidden){e.stopImmediatePropagation();expand(false);mix.focus()}
 },true);
 function label(){
   const title=enabled?'关闭声音':'开启声音';
   listen.title=title;listen.setAttribute('aria-label',title);
   listen.querySelector('span').textContent=title;
   listen.setAttribute('aria-pressed',String(enabled));
 }
 function fade(node,value,time=.12){
   node.gain.setTargetAtTime(value,ctx.currentTime,time);
 }
 function init(){
   if(ctx)return;
   ctx=new AudioContext();
   master=ctx.createGain();master.connect(ctx.destination);
   for(const id of ['ambience','effects','music']){
     const input=el(id),bus=buses[id]=ctx.createGain();
     bus.connect(master);bus.gain.value=input.value/100;
     input.oninput=()=>fade(bus,input.value/100,.02);
   }
 }
 function load(){
   if(loading)return loading;
   loading=new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.src='assets/sounds.js';
     script.onerror=reject;
     script.onload=async()=>{
       try{
         await Promise.all(Object.entries(window.guangheSamples).map(async([key,data])=>{
           const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
           buffers[key]=await ctx.decodeAudioData(bytes.buffer);
         }));
         delete window.guangheSamples;resolve();
       }catch(err){reject(err)}
     };
     document.head.append(script);
   });
   return loading;
 }
 function play(key,bus,loop=false){
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   gain.gain.value=loop?0:1;
   if(key==="paper")source.playbackRate.value=.72;
   source.buffer=buffers[key];source.loop=loop;
   source.connect(gain).connect(buses[bus]);
   const track=tracks[key]={source,gain};
   source.onended=()=>{if(tracks[key]===track)delete tracks[key]};
   source.start();
   return track;
 }
 function stop(key,seconds=.45){
   const track=tracks[key];if(!track)return;
   fade(track.gain,0,seconds/6);
   track.source.stop(ctx.currentTime+seconds);delete tracks[key];
 }
 function update(){
   if(!enabled||!buffers.tea||!buffers.street||!buffers.opening)return;
   const hall=scene===1||scene===3;
   const street=tracks.street||play('street','ambience',true);
   const tea=tracks.tea||play('tea','ambience',true);
   fade(street.gain,scene===0?(roof? .23:1):0,.22);
   fade(tea.gain,reading? .26:hall? .8:roof? .65:scene===2? .16:0,.2);
   if(!hall)stop('opening',.65);
   else if(!played&&+el('music').value>0){play('opening','music');played=true}
   if(tracks.opening)fade(tracks.opening.gain,reading? .23:scene===3? .63:1);
 }
 listen.onclick=async()=>{
   enabled=!enabled;muted=!enabled;label();
   if(!enabled){
     fade(master,0,.012);stop('opening',.12);stop('paper',.1);
     return;
   }
   try{
     init();fade(master,1,.04);
     await Promise.all([ctx.resume(),load()]);
     el('soundNote').textContent='';update();
   }catch{
     enabled=false;loading=null;label();expand(true);
     el('soundNote').textContent='未能播放声音，请重新开启。';
   }
 };
 el('modal').addEventListener('close',()=>{reading=false;update()});
 document.addEventListener('visibilitychange',()=>{
   if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{});
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&ctx)ctx.resume()});
 window.addEventListener('pagehide',()=>ctx?.suspend());
 return {
   scene(part,cut){scene=part;roof=cut;update()},
   paper(){
     reading=true;update();
     if(enabled&&buffers.paper){stop('paper',.05);play('paper','effects')}
   },
   // 默认安静时，仍允许游客主动鸣锣。明确关闭声音后同步静音。
   strike(){
     if(muted)return null;
     init();return {context:ctx,output:buses.effects}
   }
 };
})();

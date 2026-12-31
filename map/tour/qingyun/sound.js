'use strict';
// 独立运行和 file:// 内嵌都通过本地脚本按需取得音轨。
const courtyardSound=(()=>{
 const el=id=>document.getElementById(id);
 const listen=el('listen'),mix=el('mix'),panel=el('levels'),box=el('soundBox');
 const buses={},buffers={},tracks={};
 let ctx,master,loading,enabled=false,played=false,scene=0,player=null,recover,lastSweep=-1;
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
         await Promise.all(Object.entries(window.qingyunSamples).map(async([key,data])=>{
           const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
           buffers[key]=await ctx.decodeAudioData(bytes.buffer);
         }));
         delete window.qingyunSamples;resolve();
       }catch(err){reject(err)}
     };
     document.head.append(script);
   });
   return loading;
 }
 function play(key,bus,loop=false){
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   gain.gain.value=loop?0:1;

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
   if(!enabled||!buffers.garden||!buffers.lane)return;
   const street=tracks.lane||play('lane','ambience',true);
   const garden=tracks.garden||play('garden','ambience',true);
   fade(street.gain,scene===0?1:0,.21);
   fade(garden.gain,scene===1?1:scene===2?.23:.09,.23);
 }
 listen.onclick=async()=>{
   enabled=!enabled;label();
   if(!enabled){fade(master,0,.02);stop('silk');return}
   try{
     init();fade(master,player?0:1,.04);
     await Promise.all([ctx.resume(),load()]);
     el('soundNote').textContent='';update();
   }catch{
     enabled=false;loading=null;label();expand(true);
     el('soundNote').textContent='声音暂时不可用，请重新开启。';
   }
 };
 function release(){
   clearTimeout(recover);
   if(player){
     player.pause();player=null;
     if(enabled)fade(master,1,.24);
   }
 }
 function leave(){
   release();stop('silk');stop('sweep',.12);stop('turn',.1);
 }
 function select(audio){
   clearTimeout(recover);
   if(player!==audio)player?.pause();
   player=audio;
   if(ctx)fade(master,0,.012);
 }
 function book(){
   leave();
   if(enabled&&buffers.turn)play('turn','effects');
   const audio=el('excerpt'),note=el('excerptNote');
   const buttons=document.querySelectorAll('[data-opera]');
   buttons.forEach(button=>button.onclick=()=>{
     const title=button.dataset.opera;
     if(audio.dataset.title!==title){
       audio.pause();audio.dataset.title=title;
       audio.src='../../../assets/audio/'+title+'.m4a';
       audio.setAttribute('aria-label','《'+title+'》选段');
       buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
     }
     audio.hidden=false;note.textContent='';select(audio);
     audio.play().catch(err=>{
       if(err.name==='AbortError'||!audio.isConnected)return;
       release();note.textContent='暂时无法播放，请检查浏览器音频支持。';
     });
   });
   audio.onplay=()=>{if(audio.isConnected)select(audio)};
   audio.onended=()=>{if(player===audio)recover=setTimeout(release,2000)};
   audio.onerror=()=>{if(player===audio){release();note.textContent='暂时无法读取选段。'}};
 }
 function wave(){
   if(!enabled||!buffers.silk||!buffers.sweep||player)return;
   if(!played&&+el('music').value>0){played=true;play('silk','music')}
   if(ctx.currentTime-lastSweep<.8)return;
   lastSweep=ctx.currentTime;
   stop('sweep',.08);
   const swish=play('sweep','effects');
   swish.source.playbackRate.value=.86;
   swish.gain.gain.value=.53;
 }
 el('modal').addEventListener('close',leave);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden)player?.pause();
   if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{});
 });
 window.addEventListener('pagehide',()=>{leave();ctx?.suspend()});
 window.addEventListener('pageshow',e=>{if(e.persisted&&ctx)ctx.resume()});
 return {scene(id){scene=id;update()},book,wave,leave};
})();

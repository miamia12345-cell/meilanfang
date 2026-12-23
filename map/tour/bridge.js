function finishStation(){
 if(parent===window){location.href='../../index.html';return}
 parent.postMessage('mei:next','*');
}
if(parent!==window){
 const full=document.getElementById('full');
 full.onclick=()=>parent.postMessage('mei:full','*');
 window.addEventListener('keydown',event=>{
   if(event.key!=='Escape'||document.querySelector('dialog[open]')||document.fullscreenElement)return;
   event.preventDefault();
   parent.postMessage('mei:exit','*');
 },true);
 parent.postMessage('mei:ready','*');
}

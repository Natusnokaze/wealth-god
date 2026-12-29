// Core scene is inlined. Mature tree and decorative drifting leaves load only after a visible mature state.
(()=>{
 const tree=document.getElementById('mature'),leaves=document.querySelector('.leaves')
 let token=0,maturePending=false,leafStarted=false,nextAttempt=0
 const lite='__MATURE_FALLBACK__';
 const assets={mature:'assets/mature-v13.webp',fallback:'assets/mature-lite-v13.webp',leaves:'assets/leaves-v13.webp'}
 const start=(url,success,fail)=>{const img=new Image();img.onload=()=>success(img.src);img.onerror=fail;img.src=url}
 const later=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:3000}):setTimeout(fn,1200)
 function loadTree(){
  if(tree.hidden||maturePending||tree.dataset.loaded==='yes'||Date.now()<nextAttempt)return
  maturePending=true;const id=++token;tree.src=lite;tree.classList.remove('stage-fallback')
  function done(src,full){if(id!==token)return;maturePending=false;if(!full)nextAttempt=Date.now()+30000;tree.src=src;tree.classList.remove('stage-fallback');tree.dataset.loaded=full?'yes':'lite';loadLeaves()}
  function fallback(){done(lite,false)}
  start(assets.mature,src=>done(src,true),()=>setTimeout(()=>start(assets.mature+'?retry=1',src=>done(src,true),fallback),600))
 }
 function loadLeaves(){if(tree.hidden||leafStarted||tree.dataset.loaded!=='yes')return;leafStarted=true;later(()=>{if(tree.hidden){leafStarted=false;return}start(assets.leaves,src=>{leaves.src=src},()=>{leafStarted=false})})}
 function update(){if(!tree.hidden){loadTree();loadLeaves()}}
 new MutationObserver(update).observe(tree,{attributes:true,attributeFilter:['hidden']})
 addEventListener('online',()=>{nextAttempt=0;update()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});update()
 if('serviceWorker' in navigator && isSecureContext){
  // No automatic reload: an open timer must keep running. New releases take effect on next navigation.
  addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(r=>{r.update().catch(()=>{});navigator.serviceWorker.ready.then(reg=>{setTimeout(()=>later(()=>{const c=navigator.connection;if(navigator.onLine!==false&&!c?.saveData&&!['slow-2g','2g','3g'].includes(c?.effectiveType))reg.active?.postMessage('warm-assets')}),15000)});document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{})},{once:true})
 }
})()

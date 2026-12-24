const $=q=>document.querySelector(q),page=$('#page'),main=$('#begin'),box=$('#overlay'),body=$('#sheet-content'),world=$('.world'),key='morning-isle.v11',now=()=>Date.now()
let d={tasks:[],log:[],run:null,end:null,fast:false,big:false},local=true,busy=false,job,toastTimer,phaseTimer,sequence
try{d=JSON.parse(localStorage.getItem(key))||d;localStorage.setItem(key,JSON.stringify(d))}catch{local=false}
function sync(){
 if(!local)return false
 try{const raw=localStorage.getItem(key);if(raw&&raw!==JSON.stringify(d)){d=JSON.parse(raw);return true}}catch{local=false}
 return false
}
window.addEventListener('storage',e=>{if(e.key===key&&sync()){if(job){clearInterval(sequence);job=null;main.classList.remove('fill')}if(!box.hidden)hide();render()}})
window.addEventListener('pageshow',()=>{if(sync())render()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sync()){if(job){clearInterval(sequence);job=null;main.classList.remove('fill')}if(!box.hidden)hide();render()}else if(!document.hidden)tick()})
const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const task=id=>d.tasks.find(t=>t.id===id),count=()=>d.tasks.filter(t=>t.done).length,uid=()=>now().toString(36)+Math.random().toString(36).slice(2)
const pad=v=>String(v).padStart(2,'0'),clock=n=>[Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(pad).join(':'),stamp=n=>new Date(n).toLocaleTimeString('zh-CN',{hour12:false}),date=n=>new Date(n).toLocaleDateString('zh-CN')
const duration=n=>n<60000?Math.floor(n/1000)+'秒':(n>=3600000?Math.floor(n/3600000)+'小时':'')+Math.floor(n/60000)%60+'分钟'
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;toastTimer=setTimeout(()=>$('#toast').textContent='',2100)}
function save(){try{localStorage.setItem(key,JSON.stringify(d));local=true}catch{local=false}render()}
function tick(){
 const mid=new Date().setHours(0,0,0,0),n=now()
 let sum=d.log.reduce((a,r)=>a+Math.max(0,Math.min(n,r.end)-Math.max(mid,r.start)),0)
 if(d.run){sum+=Math.max(0,n-Math.max(mid,d.run.start));$('#timer').textContent=clock(Math.max(0,n-d.run.start))}
 $('#effort').textContent=sum?duration(sum):'0分钟'
}
function render(){
 const n=count(),run=d.run,big=d.big||n>=100
 page.classList.toggle('running',!!run)
 $('#mature').hidden=!big;$('#seedling').hidden=big
 $('#seedling').style.width=(9+Math.min(15,Math.sqrt(n)*1.6))+'%'
 $('.growth').hidden=!!run;$('#timer').hidden=!run
 $('#growth-name').textContent=big?(n>=100?'金叶满枝':'成树预览'):n?'金芽初长':'初生幼苗'
 $('#growth-count').textContent=n;$('#pending-count').textContent=d.tasks.length-n
 $('.prototype-note').textContent=local?'数据仅存本机':'当前无法保存，关闭页面会丢失记录'
 $('.brand p').textContent=run?'正在工作中':'你先开工，我再显灵。'
 $('.daily').textContent=run?(task(run.id)?.title||'专注当下')+' · '+stamp(run.start)+' 开工':d.end?'上次收工的成果还没填完。':'今天宜行动，忌一直准备行动。'
 if(!job)main.innerHTML='<span>◇</span>'+(run?'收工':d.end?'填写成果':'开工接财')+'<span>◇</span>'
 tick()
}
$('.basin-hot').insertAdjacentHTML('beforeend','<i></i><i></i>')
for(let k=0;k<18;k++){
 const el=document.createElement('i'); el.style.cssText='left:'+(47+Math.random()*6)+'%;top:'+(50+Math.random()*18)+'%;animation-delay:-'+k*.3+'s';$('.rays').append(el)
}
function hide(){box.hidden=true;box.style.bottom='';$('.sheet').style.maxHeight='';page.inert=false;body.innerHTML='';main.focus({preventScroll:true})}
function show(title,html){$("#toast").textContent="";$('#sheet-title').textContent=title;body.innerHTML=html;box.hidden=false;page.inert=true;$('.sheet').scrollTop=0;($('input')||$('textarea')||$('#close')).focus({preventScroll:true})}
const btn=(a,t,c='')=>'<button class="panel-btn '+c+'" data-act="'+a+'">'+t+'</button>'
function openSheet(type){
 if(type==='add'){
 show('添加待办','<form><input aria-label="待办名称" maxlength="90" placeholder="记下一件想做的事" required><button class="panel-btn solid">记下来</button></form><small>未完成的事会一直留在纸鸢里。</small>')
 $('form').onsubmit=e=>{e.preventDefault();let title=$('input').value.trim();if(!title)return
 if(sync()&&d.run)render()
 d.tasks.unshift({title,id:uid(),created:now()});save();$('input').value='';$('input').focus()
 const b=$('form button');b.textContent='记下了 ✓';b.classList.remove('fill');void b.offsetWidth;if(!d.fast)b.classList.add('fill');clearTimeout(phaseTimer);phaseTimer=setTimeout(()=>{b.textContent='记下来';b.classList.remove('fill')},d.fast?500:2000)}
 }else if(type==='pending'){
 const list=d.tasks.filter(t=>!t.done)
 show('待办事项 · '+list.length,list.map(t=>{
 const logs=d.log.filter(l=>l.id===t.id),sum=logs.reduce((a,r)=>a+r.end-r.start,0)
 return '<div class="row"><button class="check" aria-label="标记完成" data-act="ok:'+t.id+'">○</button><div>'+safe(t.title)+'<small>'+date(t.created)+(logs.length?' · 已投入 '+duration(sum):'')+'</small><small>'+safe(logs.at(-1)?.note)+'</small></div><button class="play" aria-label="开始工作" data-act="go:'+t.id+'">▶</button></div>'}).join('')+(!list.length?'<p>还没有待办。也可以回到首页直接开工。</p>':'')+btn('add','＋ 添加待办'))
 }else if(type==='harvest'){
 const list=d.tasks.filter(t=>t.done).sort((a,b)=>b.done-a.done)
 show('聚宝盆','<div class="banner">已完成 '+count()+' 件事 · '+count()+' 枚金币</div>'+list.map(t=>'<div class="row"><div><b>'+safe(t.title)+'</b><small>'+date(t.done)+' '+stamp(t.done)+'</small>'+d.log.filter(r=>r.id===t.id&&r.note&&r.note!==t.title).map(r=>'<small>'+safe(r.note)+'</small>').join('')+'</div></div>').join('')+(!list.length?'<p>完成第一件事，收下第一枚金币。</p>':'')+btn('logs','查看全部工作记录'))
 }else if(type==='logs'){
 show('工作记录','<small>累计开工 '+d.log.length+' 次 · 已记录 '+duration(d.log.reduce((a,r)=>a+r.end-r.start,0))+'</small>'+d.log.slice().reverse().map(r=>'<div class="row"><div><b>'+safe(task(r.id)?.title||r.note||'未命名工作')+'</b><small>'+date(r.start)+' '+stamp(r.start)+' — '+(date(r.end)!==date(r.start)?date(r.end)+' ':'')+stamp(r.end)+' · '+duration(r.end-r.start)+'</small><small>'+safe(task(r.id)?.title!==r.note?r.note:'')+'</small></div></div>').join('')+btn('harvest','查看聚宝盆'))
 }else if(type==='settings'){
 show('设置',btn('size',d.big?'恢复实际树形':'预览成熟摇钱树')+btn('motion','仪式动画 · '+(d.fast?'已关闭':'已开启'))+'<small>开发预览：预览树形不会更改金币。当前版本仅展示幼苗和成树两个阶段。工作数据仅保留在当前浏览器，清除本地数据后无法恢复。</small>')
 }else if(type==='finish'){
 const r=d.end
 show('今日收获','<b>'+safe(task(r.id)?.title||'刚才做了什么？')+'</b><p>'+stamp(r.start)+' — '+stamp(r.end)+' · '+duration(r.end-r.start)+'</p><textarea maxlength="500" rows="3" placeholder="写下这次的成果或进展…" aria-label="工作成果">'+safe(r.note)+'</textarea>'+btn('done','已完成，收下金币','solid')+btn('pause','暂时收工，下次继续')+(!r.id?btn('only','仅记录时间'):'')+btn('resume','误触了，继续计时'))
 $('textarea').oninput=e=>{if(sync()){hide();render();return toast('记录已同步，请重新打开成果')}r.note=e.target.value;save()}
 }
}
function ritual(start){
 const lines=start?['正在拨开迷雾','正在汇聚财气','万事俱备，只欠你动手']:['正在清点今日收获','正在整理你的努力','今天，又向前走了一步']
 job=()=>{clearInterval(sequence);job=null;main.classList.remove('fill');render();if(!start)openSheet('finish')}
 if(d.fast)return job()
 main.classList.add('fill');let t=now()
 const advance=()=>{const i=Math.floor((now()-t)/2000);if(i>=3)return job();main.textContent=lines[Math.max(i,0)]}
 advance();sequence=setInterval(advance,120)
}
function start(id){if(d.run||d.end)return;hide();d.run={id,start:now()};save();ritual(true)}
function reward(){
 if(d.fast||matchMedia('(prefers-reduced-motion: reduce)').matches)return toast('已完成 · 金币 +1')
 busy=true
 const draw=(name,frames,ms,delay=0)=>{let node=document.createElement('div');node.className=name;world.append(node);let a=node.animate(frames,{duration:ms,delay,fill:'both'});a.onfinish=()=>node.remove()}
 const big=!$('#mature').hidden
 draw('leaf',[{transform:big?'translate(-90%,-490%) rotate(-35deg)':'translate(-215%,-80%) scale(.55)',opacity:0},{opacity:1,offset:.15},{transform:'translate(-160%,-240%) rotate(73deg)',offset:.65},{transform:'translate(-84%,-155%) rotate(160deg) scale(.4)',opacity:0}],1080)
 draw('coin',[{opacity:0,transform:'translate(-84%,-155%) scale(.4)'},{opacity:1,transform:'translate(-61%,-134%) scale(1.2)',offset:.24},{opacity:1,transform:'translate(0,0) rotateY(360deg) scale(.52)',offset:.9},{opacity:0,transform:'translate(0,15%) scale(.15)'}],880,920)
 for(let i=0;i<12;i++){let a=i*Math.PI/6;draw('glint',[{left:'68.5%',top:'65%',opacity:1},{left:68.5+Math.cos(a)*10+'%',top:65+Math.sin(a)*7+'%',opacity:0}],690,1680)}
 setTimeout(()=>{busy=false;toast('已完成 · 金币 +1')},1860)
}
function finish(mode){
 let r=d.end;if(!r)return
 r.note=$('textarea').value.trim()
 if(!r.id&&mode!=='only'){if(!r.note){$('textarea').placeholder='先写下这件事的名称';$('textarea').focus();return}
 r.id=uid();d.tasks.unshift({id:r.id,title:r.note,created:r.start})}
 if(mode==='done')task(r.id).done=r.end
 d.log.push(r);d.end=null;save();hide();if(mode==='done')reward();else toast('已记录本次工作')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(busy)return
 if(sync()){if(job){clearInterval(sequence);job=null;main.classList.remove('fill')}if(!box.hidden)hide();render();return toast('记录已同步，请再操作一次')}
 if(e.target===box||b?.id==='close')return hide()
 if(!b||b.closest('form'))return
 if(job){job();return}
 const [a,id]=(b.dataset.act||b.dataset.open||'').split(':')
 if(a==='begin'){
 if(d.end)return openSheet('finish')
 if(!d.run)return start(null)
 d.end={...d.run,end:now(),note:''};d.run=null;save();ritual(false)
 }else if(a==='resume'){d.run={start:d.end.start,id:d.end.id};d.end=null;hide();save()}
 else if(['done','pause','only'].includes(a))finish(a)
 else if(a==='size'||a==='motion'){const p=a==='size'?'big':'fast';d[p]=!d[p];save();hide()}
 else if(a==='go'||a==='ok'){
 if(d.end||d.run)return toast('请先完成本次收工')
 if(a==='go')return start(id)
 if(!task(id).done){task(id).done=now();save();hide();reward()}
 }else openSheet(a)
})
document.onkeydown=e=>{if(e.key==='Escape'&&!box.hidden)hide()}
if(window.visualViewport){
 const fit=()=>{const v=window.visualViewport;if(box.hidden)return;box.style.bottom=Math.max(0,window.innerHeight-v.height-v.offsetTop)+'px';$('.sheet').style.maxHeight=Math.max(120,v.height-30)+'px'}
 visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit);
}
render();setInterval(tick,500)

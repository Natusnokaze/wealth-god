const $=q=>document.querySelector(q),page=$('#page'),main=$('#begin'),box=$('#overlay'),body=$('#sheet-content'),world=$('.world'),key='morning-isle.v11',now=()=>Date.now()
const defaults=()=>({tasks:[],log:[],run:null,end:null,fast:false,big:false})
let d=defaults(),lastGood=JSON.stringify(d),local=true,busy=false,job,toastTimer,phaseTimer,sequence,closeTimer,scrollTop=0,locked=false,lastToggle=-Infinity
const validState=v=>v&&Array.isArray(v.tasks)&&Array.isArray(v.log)
try{const raw=localStorage.getItem(key);if(raw){const v=JSON.parse(raw);if(!validState(v))throw Error('bad storage');d=v;lastGood=raw}}catch{local=false}
function withLock(fn){return navigator.locks?.request?navigator.locks.request(key,{mode:'exclusive'},fn):Promise.resolve().then(fn)}

function sync(){
 if(!local)return false
 try{const raw=localStorage.getItem(key);if(raw&&raw!==JSON.stringify(d)){const v=JSON.parse(raw);if(!validState(v))throw Error('bad storage');d=v;lastGood=raw;return true}}catch{local=false}
 return false
}
window.addEventListener('storage',e=>{if(e.key===key&&sync()){if(job){clearInterval(sequence);job=null;main.classList.remove('fill')}if(!box.hidden)hide();render()}})
window.addEventListener('pageshow',()=>{if(sync())render()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sync()){if(job){clearInterval(sequence);job=null;main.classList.remove('fill')}if(!box.hidden)hide();render()}else if(!document.hidden)tick()})
const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const task=id=>d.tasks.find(t=>t.id===id),pending=()=>d.tasks.filter(t=>!t.done&&!t.deleted),count=()=>d.tasks.filter(t=>t.done).length,uid=()=>now().toString(36)+Math.random().toString(36).slice(2)
const pad=v=>String(v).padStart(2,'0'),clock=n=>[Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(pad).join(':'),stamp=n=>new Date(n).toLocaleTimeString('zh-CN',{hour12:false}),date=n=>new Date(n).toLocaleDateString('zh-CN')
const duration=n=>n===0?'0分钟':n<60000?Math.floor(n/1000)+'秒':(n>=3600000?Math.floor(n/3600000)+'小时':'')+Math.floor(n/60000)%60+'分钟'
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;toastTimer=setTimeout(()=>$('#toast').textContent='',2100)}
// New records retain wall timestamps and closed effective intervals. Old rows are read as one interval, without rewriting them.
const isPaused=r=>!!r&&Array.isArray(r.segments)&&r.activeSince===null
function intervals(r,until=now()){
 if(!r)return []
 if(!Array.isArray(r.segments))return [[r.start,Math.max(r.start,r.end??until)]]
 const stop=r.end??until
 const parts=r.segments.map(([a,b])=>[a,Math.max(a,Math.min(b,stop))])
 if(r.end==null&&Number.isFinite(r.activeSince))parts.push([r.activeSince,Math.max(r.activeSince,until)])
 return parts
}
const sumIntervals=parts=>parts.reduce((n,[a,b])=>n+Math.max(0,b-a),0)
const baseTime=(r,until=now())=>sumIntervals(intervals(r,until))
const maxDeduct=r=>Math.floor(baseTime(r)/60000)
const deduction=r=>Math.max(0,Math.min(maxDeduct(r),Number.isFinite(r?.deductMinutes)?Math.floor(r.deductMinutes):0))*60000
function effective(r,until=now()){
 const parts=intervals(r,until);let left=deduction(r)
 for(let i=parts.length-1;i>=0&&left;i--){const take=Math.min(left,parts[i][1]-parts[i][0]);parts[i][1]-=take;left-=take}
 return parts
}
const actual=(r,until=now())=>sumIntervals(effective(r,until))
const pausedTime=(r,until=now())=>Math.max(0,(r.end??until)-r.start-baseTime(r,until))
const inRange=(r,lo,hi)=>effective(r,hi).reduce((n,[a,b])=>n+Math.max(0,Math.min(hi,b)-Math.max(lo,a)),0)
const asRun=r=>Array.isArray(r.segments)?{...r,segments:r.segments.map(x=>x.slice())}:{...r,segments:[],activeSince:r.start}
function closeRun(r,at){let v=asRun(r);if(Number.isFinite(v.activeSince)){v.segments.push([v.activeSince,Math.max(v.activeSince,at)]);v.activeSince=null}return v}
function save(){
 if(!local){toast('当前无法保存，未写入记录');render();return false}
 try{const raw=JSON.stringify(d);localStorage.setItem(key,raw);lastGood=raw;render();return true}
 catch{d=JSON.parse(lastGood);local=false;render();toast('保存失败，原有记录未被清空');return false}
}
function tick(){
 const mid=new Date(now()).setHours(0,0,0,0),n=now()
 let sum=d.log.reduce((a,r)=>a+inRange(r,mid,n),0)
 if(d.end)sum+=inRange(d.end,mid,n)
 if(d.run){sum+=inRange(d.run,mid,n);$('#timer').textContent=clock(actual(d.run,n))}
 $('#effort').textContent=sum?duration(sum):'0分钟'
}
function render(){
 const n=count(),run=d.run,paused=isPaused(run),big=d.big||n>=100
 page.classList.toggle('running',!!run&&!paused);page.classList.toggle('paused',paused)
 $('#mature').hidden=!big;$('#seedling').hidden=big
 $('#seedling').style.width=(9+Math.min(15,Math.sqrt(n)*1.6))+'%'
 $('.growth').hidden=!!run;$('#timer').hidden=!run
 $('#growth-name').textContent=big?(n>=100?'金叶满枝':'成树预览'):n?'金芽初长':'初生幼苗'
 $('#growth-count').textContent=n;$('#pending-count').textContent=pending().length
 $('.prototype-note').textContent=local?'数据仅存本机':'当前无法保存，原记录不会被清空'
 $('.brand p').textContent=run?(paused?'已暂停':'正在工作中'):'你先开工，我再显灵。'
 $('.daily').textContent=run?(run.title||task(run.id)?.title||'专注当下')+' · '+stamp(run.start)+' 开工':d.end?'上次收工的成果还没填完。':'今天宜行动，忌一直准备行动。'
 main.hidden=!!run&&!job;$('#work-controls').hidden=!run||!!job;$('#paused-hint').hidden=!paused||!!job
 $('#toggle-work').textContent=paused?'继续工作':'暂停';$('#toggle-work').classList.toggle('secondary-main',!paused)
 $('#end-work').classList.toggle('secondary-main',paused)
 if(!job)main.innerHTML='<span>◇</span>'+(d.end?'填写成果':'开工接财')+'<span>◇</span>'
 tick()
}
$('.basin-hot').insertAdjacentHTML('beforeend','<i></i><i></i>')
for(let k=0;k<18;k++){
 const el=document.createElement('i'); el.style.cssText='left:'+(47+Math.random()*6)+'%;top:'+(50+Math.random()*18)+'%;animation-delay:-'+k*.3+'s';$('.rays').append(el)
}
function fit(){
 if(box.hidden)return
 const v=window.visualViewport
 if(v){box.style.top=v.offsetTop+'px';box.style.height=v.height+'px';box.style.bottom='auto'}
}
function hide(immediate=false){
 if(box.hidden)return
 if(document.activeElement?.matches('input,textarea'))document.activeElement.blur()
 clearTimeout(closeTimer);box.classList.add('closing');document.body.classList.remove('modal-open')
 const done=()=>{box.hidden=true;box.classList.remove('closing');box.style.top='';box.style.height='';box.style.bottom='';page.inert=false;page.removeAttribute('aria-hidden');body.innerHTML='';$('.sheet').classList.remove('archive-sheet','archive-detail-sheet');
  if(locked){document.body.style.position='';document.body.style.top='';document.body.style.width='';document.body.style.overflow='';locked=false;window.scrollTo(0,scrollTop)}}
 if(immediate||matchMedia('(prefers-reduced-motion: reduce)').matches)done();else closeTimer=setTimeout(done,280)
}
function show(title,html){
 clearTimeout(closeTimer);clearTimeout(phaseTimer);box.classList.remove('closing');$('#toast').textContent='';
 if(!locked){scrollTop=window.scrollY;locked=true;document.body.style.position='fixed';document.body.style.top=-scrollTop+'px';document.body.style.width='100%';document.body.style.overflow='hidden'}
 $('.sheet').classList.remove('archive-sheet','archive-detail-sheet');$('#sheet-title').textContent=title;body.innerHTML=html;box.hidden=false;page.inert=true;page.setAttribute('aria-hidden','true');document.body.classList.add('modal-open');$('.sheet').scrollTop=0;fit()
}
const btn=(a,t,c='')=>'<button class="panel-btn '+c+'" data-act="'+a+'">'+t+'</button>'
function openSheet(type){
 if(type==='add'){
 show('添加待办','<form><input aria-label="待办名称" maxlength="90" placeholder="记下一件想做的事" required><button class="panel-btn solid">记下来</button></form><small>未完成的事，仙鹤替你记着。</small>')
 $('form').onsubmit=e=>{e.preventDefault();const input=e.currentTarget.querySelector('input'),title=input.value.trim();if(!title||!local)return
 input.value='';withLock(()=>{sync();d.tasks.unshift({title,id:uid(),created:now()});if(!save()){if(input.isConnected)input.value=title;return}
 if(!input.isConnected)return;const b=input.form.querySelector('button');b.textContent='记下了 ✓';b.classList.remove('fill');void b.offsetWidth;if(!d.fast)b.classList.add('fill');clearTimeout(phaseTimer);phaseTimer=setTimeout(()=>{b.textContent='记下来';b.classList.remove('fill')},d.fast?500:2000)})}
 }else if(type==='pending'){
 const list=pending()
 show('待办事项 · '+list.length,list.map(t=>{
 const logs=d.log.filter(l=>l.id===t.id),sum=logs.reduce((a,r)=>a+actual(r),0)
 return '<div class="row"><button class="check" aria-label="标记完成" data-act="ok:'+t.id+'">○</button><div>'+safe(t.title)+'<small>'+date(t.created)+(logs.length?' · 已投入 '+duration(sum):'')+'</small><small>'+safe(logs.at(-1)?.note)+'</small></div><button class="play" aria-label="开始工作" data-act="go:'+t.id+'">▶</button><button class="more-todo" aria-label="更多待办操作" data-act="todo-menu:'+t.id+'">···</button></div>'}).join('')+(!list.length?'<p>还没有待办。也可以回到首页直接开工。</p>':'')+btn('add','＋ 添加待办'))
 }else if(type==='harvest'||type==='logs'){
 archiveView.tab=type==='logs'?'work':'harvest'
 openArchive(true)
 }else if(type==='settings'){
 show('设置',btn('size',d.big?'恢复实际树形':'预览成熟摇钱树')+btn('motion','仪式动画 · '+(d.fast?'已关闭':'已开启'))+'<small>开发预览：预览树形不会更改金币。当前版本仅展示幼苗和成树两个阶段。工作数据仅保留在当前浏览器，清除本地数据后无法恢复。</small>')
 }else if(type==='finish'){
 const r=d.end;if(!r)return
 show('今日收获','<b>'+safe(task(r.id)?.title||'刚才做了什么？')+'</b><div class="time-ledger"><div>开工时间 <b>'+date(r.start)+' '+stamp(r.start)+'</b></div><div>收工时间 <b>'+date(r.end)+' '+stamp(r.end)+'</b></div><div>系统已记录暂停 <b>'+duration(pausedTime(r))+'</b></div><div>手动补扣 <b id="deduct-display">'+duration(deduction(r))+'</b></div><div class="actual">实际投入 <b id="actual-display">'+duration(actual(r))+'</b></div></div><textarea maxlength="500" rows="3" placeholder="写下这次的成果或进展…" aria-label="工作成果">'+safe(r.note)+'</textarea><details><summary>忘记暂停？补扣中断时间</summary><label for="deduct">补扣时间（分钟）</label><input id="deduct" type="number" min="0" max="'+maxDeduct(r)+'" step="1" inputmode="numeric" value="'+deduction(r)/60000+'"><small>已自动扣除暂停时间，最多可再扣 '+maxDeduct(r)+' 分钟。跨日从最近的有效时段开始扣除。</small></details>'+btn('done','已完成，收下金币','solid')+btn('partial','暂时收工，下次继续')+(!r.id?btn('only','仅记录时间'):'')+btn('resume','误触了，继续计时'))
 $('textarea').oninput=e=>{if(sync()){hide(true);render();return toast('记录已同步，请重新打开成果')}r.note=e.target.value;save()}
 $('#deduct').oninput=e=>{if(sync()){hide(true);render();return toast('记录已同步，请重新打开成果')}const input=e.target,n=Number(input.value);r.deductMinutes=Number.isFinite(n)?Math.max(0,Math.min(maxDeduct(r),Math.floor(n))):0
 if(input.value!==''&&String(r.deductMinutes)!==input.value)input.value=r.deductMinutes
 $('#deduct-display').textContent=duration(deduction(r));$('#actual-display').textContent=duration(actual(r));save()}

 }
}
// V1.3: no destructive migration. Existing names are captured only on a rename,
// before the task title is changed. Historical records and original IDs stay intact.
function lockedTask(id){return d.run?.id===id||d.end?.id===id}
function todoAction(a,id){
 const t=task(id);if(!t||t.done||t.deleted)return openSheet('pending')
 const actions=(parts)=>parts.join('')
 if(a==='todo-menu')return show('待办操作','<p class="todo-picked">'+safe(t.title)+'</p>'+actions([btn('todo-edit:'+id,'编辑待办'),btn('todo-delete:'+id,'删除待办','danger-text'),btn('pending','取消')]))
 if(a==='todo-edit'){
  show('编辑待办','<label for="edit-task">待办名称</label><input id="edit-task" aria-label="待办名称" maxlength="90" value="'+safe(t.title)+'">'+btn('todo-save:'+id,'保存修改','solid')+btn('pending','取消'))
  $('#edit-task').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();body.querySelector('[data-act="todo-save:'+id+'"]').click()}})
  return
 }
 if(a==='todo-save'){
  const title=$('#edit-task')?.value.trim();if(!title)return toast('待办名称不能为空')
  if(title===t.title)return openSheet('pending')
  // Old records never stored a name separately; the pre-edit task name is
  // their existing linked name and can be preserved without inventing data.
  for(const r of [...d.log,d.run,d.end])if(r&&r.id===id&&!r.title)r.title=t.title
  t.title=title;if(save())openSheet('pending');return
 }
 if(lockedTask(id))return toast('这件事还在进行中，请先收工。')
 if(a==='todo-delete')return show('确定删除这件待办吗？','<p class="todo-picked">'+safe(t.title)+'</p><p>已经投入的时间和工作记录<br>仍然会被保留。</p>'+btn('pending','取消')+btn('todo-delete-confirm:'+id,'确认删除','danger-text'))
 if(a==='todo-delete-confirm'){t.deleted=now();if(save())openSheet('pending')}
}
const archiveView={tab:'harvest',harvest:{month:null,query:'',limit:20,scroll:0},work:{month:null,query:'',limit:20,scroll:0}}
const av=()=>archiveView[archiveView.tab]
const localParts=n=>{if(!Number.isFinite(n))return null;const z=new Date(n);return Number.isFinite(z.getTime())?[z.getFullYear(),z.getMonth()+1,z.getDate()]:null}
const monthOf=n=>{const k=localParts(n);return k?k[0]+'-'+pad(k[1]):'unknown'}
const dayOf=n=>{const k=localParts(n);return k?k[0]+'-'+pad(k[1])+'-'+pad(k[2]):'unknown'}
const shortDate=n=>{const k=localParts(n);return k?k[1]+'月'+k[2]+'日 星期'+'日一二三四五六'[new Date(n).getDay()]:'日期未记录'}
const shortTime=n=>{if(!Number.isFinite(n))return '';const z=new Date(n);return Number.isFinite(z.getTime())?pad(z.getHours())+':'+pad(z.getMinutes()):''}
const fullTime=n=>Number.isFinite(n)?date(n)+' '+stamp(n):''
const monthText=m=>m==='unknown'?'日期未记录':m.slice(0,4)+'年'+Number(m.slice(5))+'月'
const logName=r=>r.title||task(r.id)?.title||r.note||'未命名工作'
let visibleArchiveRows=[]
function archiveData(){
 const logs=new Map()
 for(const r of d.log)if(r.id){if(!logs.has(r.id))logs.set(r.id,[]);logs.get(r.id).push(r)}
 const items=archiveView.tab==='harvest'?d.tasks.filter(t=>t.done).map(t=>({t,time:t.done, title:t.title, logs:logs.get(t.id)||[]})):d.log.map((r,i)=>({r,index:i,time:r.start,title:logName(r)}))
 return items.sort((a,b)=>(b.time||0)-(a.time||0))
}
function archiveRemember(){const x=$('#archive-scroll');if(x)av().scroll=x.scrollTop}
function openArchive(reset=false){
 const v=av();if(reset){v.query='';v.month=null;v.limit=20;v.scroll=0}
 const countLabel='已完成 '+count()+' 件事<br><span>已攒下 '+count()+' 枚金币</span>'
 show('聚宝盆','<div class="archive-top"><div class="banner archive-banner">'+countLabel+'</div><nav class="archive-tabs" aria-label="记录类别">'+btn('archive-tab:harvest','收获记录',archiveView.tab==='harvest'?'selected':'')+btn('archive-tab:work','工作记录',archiveView.tab==='work'?'selected':'')+'</nav><input class="archive-search" id="archive-search" type="search" maxlength="90" placeholder="搜索任务名称、工作成果" aria-label="搜索记录" value="'+safe(v.query)+'">'+(archiveView.tab==='work'?'<small>累计开工 '+d.log.length+' 次 · 已记录 '+duration(d.log.reduce((a,r)=>a+actual(r),0))+'</small>':'')+'</div><div id="archive-scroll" class="archive-scroll" tabindex="0"></div>')
 $('.sheet').classList.add('archive-sheet')
 $('#archive-search').oninput=e=>{v.query=e.target.value;v.limit=20;v.scroll=0;paintArchive()}
 paintArchive()
}
function paintArchive(){
 const v=av(),scroll=$('#archive-scroll'),rows=archiveData(),months=new Map()
 for(const x of rows){const m=monthOf(x.time);if(!months.has(m))months.set(m,[]);months.get(m).push(x)}
 const cur=monthOf(now())
 if(v.month===null)v.month=months.has(cur)?cur:[...months.keys()][0]||''
 visibleArchiveRows=[];let lastDay=''
 function list(items){
  lastDay='';let html=''
  for(const x of items.slice(Math.max(0,v.limit-20),v.limit)){
   const k=dayOf(x.time)
   if(k!==lastDay){html+='<h3 class="archive-day">'+safe(shortDate(x.time))+'</h3>';lastDay=k}
   const i=visibleArchiveRows.push(x)-1
   html+='<button class="archive-row" data-act="archive-detail:'+i+'"><span class="archive-line"><span class="archive-name">'+safe(x.title)+'</span><span class="archive-time">'+(x.r?duration(actual(x.r)):shortTime(x.time))+'</span></span>'+(x.r?'<small>'+safe(shortTime(x.r.start))+'—'+(dayOf(x.r.start)!==dayOf(x.r.end)?safe(shortDate(x.r.end))+' ':'')+safe(shortTime(x.r.end))+'</small>':'')+'</button>'
  }
  return (v.limit>20?btn('archive-prev','上一页'):'')+html+(items.length>v.limit?btn('archive-more','查看更多（剩余 '+(items.length-v.limit)+' 条）'):'')
 }
 const q=v.query.trim().toLocaleLowerCase()
 if(q){
  const matches=rows.filter(x=>[x.title,x.r?.note,...(x.logs||[]).flatMap(r=>[r.title,r.note])].some(z=>String(z??'').toLocaleLowerCase().includes(q)))
  scroll.innerHTML='<small class="archive-results">找到 '+matches.length+' 条记录</small>'+list(matches)+(!matches.length?'<p>没有匹配的记录。</p>':'')
 }else{
  scroll.innerHTML=[...months].map(([m,l])=>'<button class="archive-month" aria-expanded="'+(m===v.month)+'" data-act="archive-month:'+m+'"><b>'+monthText(m)+'</b><span>'+l.length+(archiveView.tab==='work'?'次':'件')+'　'+(m===v.month?'⌄':'›')+'</span></button>'+(m===v.month?list(l):'')).join('')+(!rows.length?'<p>'+ (archiveView.tab==='work'?'还没有工作记录。':'完成第一件事，收下第一枚金币。')+'</p>':'')
 }
 scroll.scrollTop=v.scroll
}
const detailField=(label,value)=>value===null||value===''||value===undefined?'':'<div class="archive-field"><small>'+label+'</small><div>'+safe(value)+'</div></div>'
function archiveDetail(x){
 if(!x)return
 archiveRemember()
 let html=detailField('任务名称',x.title)
 if(x.r){
  const r=x.r
  html+=detailField('开工时间',fullTime(r.start))+detailField('收工时间',fullTime(r.end))
  if(Array.isArray(r.segments))html+=detailField('暂停累计时长',duration(pausedTime(r)))
  if(Number.isFinite(r.deductMinutes))html+=detailField('手动补扣时长',duration(deduction(r)))
  html+=detailField('实际工作时长',Number.isFinite(r.start)&&Number.isFinite(r.end)?duration(actual(r)):null)+detailField('本次工作成果',r.note)
  const completion=typeof r.completed==='boolean'?r.completed:task(r.id)?.done===r.end&&Number.isFinite(r.end)?true:null
  html+=detailField('本次是否完成事项',completion===null?null:completion?'已完成':'尚未完成')
 }else{
  const t=x.t
  html+=detailField('创建时间',fullTime(t.created))+detailField('完成时间',fullTime(t.done))
  if(x.logs.length){html+=detailField('累计投入时间',duration(x.logs.reduce((a,r)=>a+actual(r),0)))+detailField('关联工作次数',x.logs.length+' 次')+x.logs.map((r,i)=>detailField('工作成果 '+(i+1),r.note)).join('')}
  html+=detailField('获得金币数量','1 枚')
 }
 show(archiveView.tab==='work'?'工作记录详情':'收获详情',btn('archive-back','‹ 返回记录')+html);$('.sheet').classList.add('archive-detail-sheet')
}
function archiveAction(a,id){
 const v=av()
 if(a==='archive-back')return openArchive(false)
 if(a==='archive-detail')return archiveDetail(visibleArchiveRows[Number(id)])
 archiveRemember()
 if(a==='archive-tab'){archiveView.tab=id==='work'?'work':'harvest';return openArchive(false)}
 if(a==='archive-month'){v.month=v.month===id?'':id;v.limit=20;v.scroll=0;return paintArchive()}
 if(a==='archive-more'||a==='archive-prev'){v.limit=Math.max(20,v.limit+(a==='archive-more'?20:-20));v.scroll=0;return paintArchive()}
}

function ritual(start){
 const lines=start?['正在拨开迷雾','正在汇聚财气','万事俱备，只欠你动手']:['正在清点今日收获','正在整理你的努力','今天，又向前走了一步']
 job=()=>{clearInterval(sequence);job=null;main.classList.remove('fill');render();if(!start)openSheet('finish')}
 render()
 if(d.fast)return job()
 main.classList.add('fill');let t=now()
 const advance=()=>{const i=Math.floor((now()-t)/2000);if(i>=3)return job();main.textContent=lines[Math.max(i,0)]}
 advance();sequence=setInterval(advance,120)
}
function start(id,at=now()){if(d.run||d.end||!local)return;hide(true);d.run={id,title:task(id)?.title??null,start:at,segments:[],activeSince:at};if(save())ritual(true)}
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
 if(!r.id&&mode!=='only'){if(!r.note){$('textarea').placeholder='先写下这件事的名称';return toast('请填写事项名称')}
 r.id=uid();d.tasks.unshift({id:r.id,title:r.note,created:r.start})}
 const earn=mode==='done'&&!task(r.id)?.done
 if(earn)task(r.id).done=r.end
 r.title=r.title||task(r.id)?.title||null;r.completed=earn;d.log.push(r);d.end=null;if(!save())return;hide(true);if(earn)reward();else toast('已记录本次工作')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button'),at=now()
 if(document.activeElement?.matches('input,textarea')&&!e.target.closest('input,textarea,label'))document.activeElement.blur()
 if(e.target===box||b?.id==='close')return hide()
 if(!b||b.closest('form')||busy)return
 if(job){if(b===main)job();return}
 const [a,id]=(b.dataset.act||b.dataset.open||'').split(':')
 if(!a)return
 withLock(()=>{
  if(sync()){if(job){clearInterval(sequence);job=null;main.classList.remove('fill')}if(!box.hidden)hide(true);render();return toast('记录已同步，请再操作一次')}
  if(!local&&['todo-save','todo-delete-confirm','begin','end-work','toggle-work','resume','done','partial','only','size','motion','go','ok'].includes(a))return toast('当前无法保存，未修改记录')
  if(a==='begin'){
   if(d.end)return openSheet('finish')
   if(!d.run)return start(null,at)
  }else if(a==='toggle-work'){
   if(!d.run||at-lastToggle<250)return
   lastToggle=at
   if(isPaused(d.run)){d.run=asRun(d.run);d.run.activeSince=Math.max(at,d.run.start,d.run.segments.at(-1)?.[1]||0)}
   else d.run=closeRun(d.run,at)
   save()
  }else if(a==='end-work'){
   if(!d.run||d.end)return
   const wasPaused=isPaused(d.run),r=closeRun(d.run,at)
   d.end={...r,end:Math.max(at,r.start,r.segments.at(-1)?.[1]||0),note:'',deductMinutes:0,endedPaused:wasPaused};d.run=null
   if(save())ritual(false)
  }else if(a==='resume'){
   if(!d.end||d.run)return
   const r=d.end, v=Array.isArray(r.segments)?r.segments.map(x=>x.slice()):[[r.start,r.end]]
   d.run={start:r.start,id:r.id,title:r.title??task(r.id)?.title??null,segments:v,activeSince:r.endedPaused?null:r.end};d.end=null;hide(true);save()
  }else if(['done','partial','only'].includes(a)){if(d.end)finish(a)}
  else if(a==='size'||a==='motion'){const p=a==='size'?'big':'fast';d[p]=!d[p];if(save())hide()}
  else if(a==='todo-menu'||a==='todo-edit'||a==='todo-delete'||a==='todo-save'||a==='todo-delete-confirm'){todoAction(a,id)}
  else if(a==='archive-tab'||a==='archive-month'||a==='archive-more'||a==='archive-prev'||a==='archive-detail'||a==='archive-back'){archiveAction(a,id)}
  else if(a==='go'||a==='ok'){
   if(d.end||d.run)return toast('请先完成本次收工')
   if(!task(id)||task(id).done||task(id).deleted)return
   if(a==='go')return start(id,at)
   task(id).done=at;if(save()){hide(true);reward()}
  }else openSheet(a)
 }).catch(()=>toast('操作暂未保存，请重试'))
})
document.onkeydown=e=>{if(e.key==='Escape'&&!box.hidden)hide()}
if(window.visualViewport){
 visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit)
}
render();setInterval(tick,500)

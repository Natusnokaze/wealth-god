// Continuous wingbeats with a slight delay at the feather tips.
(()=>{
 const ns='http://www.w3.org/2000/svg', bird=document.querySelector('.bird')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const poses=Array.from({length:33},(_,i)=>{const t=i/32,phase=2*Math.PI*t+.4;return [t,.23+.73*Math.sin(phase),.18+.76*Math.sin(phase-.37)]})
 function draw(){
 for(const side of [-1,1]){
 const layer=bird.querySelector(side===1?'.near':'.distant')
 layer.replaceChildren()
 const shape=(fill,make)=>{
 const path=document.createElementNS(ns,'path')
 const frames=poses.map(([t,a,b])=>{
 const u=side===1?1:.79
 const x=110-side*(14+19*Math.cos(a)),y=115-u*a*54-side*3
 const tip=(dx,dy)=>[Math.round(x+dx-side*16*Math.cos(b)),Math.round(y-u*b*dy-side*3)].join(' ')
 return make(Math.round(x),Math.round(y),tip)
 })
 path.setAttribute('d',frames[0]);path.setAttribute('fill',fill)
 if(!motion.matches){
 const anim=document.createElementNS(ns,'animate')
 for(const [k,v] of Object.entries({attributeName:'d',values:frames.join(';'),keyTimes:poses.map(p=>p[0]).join(';'),dur:'1.6s',repeatCount:'indefinite'}))anim.setAttribute(k,v)
 path.append(anim)
 }
 layer.append(path)
 }
 for(let i=0;i<9;i++){
 const dx=-35+i*6,dy=40+24*Math.sin(i*.34)
 shape(i<6?'url(#ink)':'url(#silk)',(x,y,p)=>`M${x+17} ${y} Q${p(dx-8,dy*.72)} ${p(dx,dy)} Q${p(dx+8,dy*.7)} ${x+30} ${y+4}Z`)
 }
 shape(side===1?'url(#snow)':'url(#silk)',(x,y,p)=>`M74 117 Q${x-8} ${y+6} ${p(-9,18)} Q${p(15,17)} ${p(19,38)} C${x+32} ${y-3} ${x+37} ${y} 136 111 Q125 132 74 117Z`)
 }
 }
 draw()
 motion.addEventListener?.('change',draw)
})()

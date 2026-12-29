// Wing paths are calculated once at build time from the approved V1.2.3 crane.
(()=> {
 const bird=document.querySelector('.bird'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 const refresh=()=>{if(!bird)return; if(motion.matches||document.hidden)bird.pauseAnimations?.();else bird.unpauseAnimations?.()}
 refresh();motion.addEventListener?.('change',refresh);if(!motion.addEventListener)motion.addListener?.(refresh);
 document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',refresh)
})()

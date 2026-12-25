import { useEffect } from "react";

const TARGETS = ".hero-chat-border-shell, .hero-printer-btn, .hero-agent-btn";
export default function useAccumulatingSnow(overlayRef, enabled) {
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!enabled || !overlay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = overlay.parentElement;
    const flakes = [...overlay.querySelectorAll(".christmas-snowflake")];
    const depths = new Map();
    let bounds = { width: 0, height: 0 };
    let surfaces = [];
    let lastMeasure = -Infinity, lastTime = performance.now(), frame, serial = 0, inView = true;
    const observer = new IntersectionObserver(([entry]) => { inView = entry?.isIntersecting ?? true; });
    observer.observe(overlay);

    function measure(now) {
      if (now - lastMeasure < 180) return;
      lastMeasure = now;
      const root = overlay.getBoundingClientRect();
      bounds = { width: root.width, height: root.height };
      surfaces = [...hero.querySelectorAll(TARGETS)].map(el => {
        const r = el.getBoundingClientRect();
        if (!depths.has(el)) {
          depths.set(el, 0);
          el.style.setProperty("--settled-snow", "0");
        }
        return { el, left: r.left-root.left, right: r.right-root.left, top: r.top-root.top };
      }).filter(s => s.right > s.left && s.top > 10).sort((a,b) => a.top-b.top);
    }

    function spawn(p, starting = false, aimRequired = false) {
      const aim = surfaces.length && (aimRequired || Math.random() < .72) ? surfaces[serial++ % surfaces.length] : null;
      p.aimEl = aim?.el || null;
      p.x = aim ? aim.left+(aim.right-aim.left)*(.19+Math.random()*.62) : Math.random()*bounds.width;
      p.y = starting ? -10-Math.random()*Math.min(100,bounds.height*.15) : -10-Math.random()*75;
      p.speed=55+Math.random()*50; p.sway=(Math.random()-.5)*13; p.phase=Math.random()*Math.PI*2;
      p.landedUntil=0; p.el.style.opacity=".78";
    }
    measure(performance.now());
    const particles = flakes.map(el=>({el,x:0,y:0,speed:0,sway:0,phase:0,landedUntil:0}));
    particles.forEach(p=>spawn(p,true));

    function draw(now) {
      const dt = Math.min((now-lastTime)/1000,.045); lastTime=now;
      if (inView && !document.hidden) {
        const previouslyMeasured = surfaces.length > 0;
        measure(now);
        const count = window.innerWidth <=700 ? 14 : particles.length;
        if (!previouslyMeasured && surfaces.length) particles.slice(0,Math.min(count,12)).forEach(p=>spawn(p,true,true));
        particles.forEach((p,i)=>{
          if(i>=count) return;
          if (p.landedUntil) {
            if (now < p.landedUntil) return;
            spawn(p);
          }
          const oldY=p.y;
          p.y+=p.speed*dt;
          const x=p.x+Math.sin(now/1200+p.phase)*p.sway;
          // Separate depth lanes let flakes drift behind higher controls before
          // reaching the lower ones; untargeted flakes hit the first surface.
          const surface=surfaces.find(s=>(!p.aimEl||s.el===p.aimEl)&&oldY<s.top-4 && p.y>=s.top-4 && x>=s.left+10 && x<=s.right-10);
          if(surface){
            // A flake physically crosses the top edge: leave a small visible
            // deposit, then recycle the flake. No time-based cap growth.
            p.y=surface.top-4;
            p.landedUntil=now+280;
            const next=Math.min(1,(depths.get(surface.el)||0)+.105);
            depths.set(surface.el,next);
            surface.el.style.setProperty("--settled-snow",next.toFixed(3));
          }else if(p.y>bounds.height+12 || x < -20 || x>bounds.width+20){
            spawn(p);
          }
          p.el.style.transform=`translate3d(${x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
        });
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return ()=>{
      cancelAnimationFrame(frame);observer.disconnect();
      depths.forEach((_,el)=>el.style.removeProperty("--settled-snow"));
    };
  },[overlayRef,enabled]);
}

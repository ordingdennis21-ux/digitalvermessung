"use strict";
// Bewegung: Scroll-Einblendungen (data-reveal), hochzählende Kennzahlen, Kopfzeile beim Scrollen.
// Ohne JS und bei reduzierter Bewegung bleibt alles sofort sichtbar.
(function(){
  const root=document.documentElement;
  const mq=matchMedia('(prefers-reduced-motion:reduce)');
  const canIO='IntersectionObserver' in window;
  const STEP=60,MAXSTEP=6; // Staffelung 60 ms, höchstens 6 Stufen

  // Kopfzeile
  const top=document.querySelector('.top');
  if(top){
    let ticking=false;
    const upd=()=>{ticking=false;top.classList.toggle('top--scrolled',scrollY>8)};
    addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(upd)}},{passive:true});
    upd();
  }

  if(!canIO||mq.matches) return; // alles bleibt sichtbar, Zahlen stehen auf Endwert

  const inView=el=>{const r=el.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0};
  const done=el=>el.classList.add('is-in','is-done');

  // Einblendungen
  const items=[];
  document.querySelectorAll('[data-reveal]').forEach(el=>{
    if(el.getAttribute('data-reveal')==='group'){
      Array.from(el.children).forEach((ch,i)=>{ch.style.setProperty('--reveal-delay',Math.min(i,MAXSTEP)*STEP+'ms');items.push(ch)});
    }else items.push(el);
  });
  // Was beim Laden schon sichtbar ist, wird nicht versteckt (kein Flackern)
  items.forEach(el=>{if(inView(el)) done(el)});
  const ro=new IntersectionObserver(entries=>{
    const hits=entries.filter(e=>e.isIntersecting).map(e=>e.target)
      .sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
    let n=0;
    hits.forEach(el=>{
      ro.unobserve(el);
      const own=el.getAttribute('data-reveal-delay');
      if(own!==null) el.style.setProperty('--reveal-delay',(parseInt(own,10)||0)+'ms');
      else if(!el.parentElement||el.parentElement.getAttribute('data-reveal')!=='group'){
        el.style.setProperty('--reveal-delay',Math.min(n++,MAXSTEP)*STEP+'ms'); // gleichzeitig sichtbare Elemente gestaffelt
      }
      el.addEventListener('animationend',()=>el.classList.add('is-done'),{once:true});
      el.classList.add('is-in');
    });
  },{rootMargin:'0px 0px -8% 0px',threshold:.12});
  items.forEach(el=>{if(!el.classList.contains('is-in')) ro.observe(el)});

  // Kennzahlen: "500+", "98 %", "500.000 m²", "1,5 km" werden zerlegt, Endtext bleibt exakt erhalten
  const RX=/^(\D*?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?(.*)$/s;
  const counters=[];
  document.querySelectorAll('.facts b, .lead-ref .num b').forEach(el=>{
    const txt=el.textContent,m=txt.trim()===txt?RX.exec(txt):null;
    if(!m||el.children.length) return; // nur reiner Text, sonst unverändert lassen
    const grouped=m[2].indexOf('.')>-1,dec=m[3]?m[3].length:0;
    const val=parseFloat(m[2].replace(/\./g,'')+(dec?'.'+m[3]:''));
    if(!isFinite(val)||val===0) return;
    const nf=new Intl.NumberFormat('de-DE',{useGrouping:grouped,minimumFractionDigits:dec,maximumFractionDigits:dec});
    counters.push({el,txt,pre:m[1],post:m[4],val,nf});
  });
  // Vorbereiten: Screenreader lesen den Originaltext, sichtbar steht die laufende Zahl
  function prep(c){
    const sr=document.createElement('span');sr.className='mo-sr';sr.textContent=c.txt;
    c.vis=document.createElement('span');c.vis.setAttribute('aria-hidden','true');
    c.vis.textContent=c.pre+c.nf.format(0)+c.post;
    c.el.classList.add('mo-count');c.el.textContent='';c.el.append(sr,c.vis);
  }
  function finish(c){c.el.textContent=c.txt;c.el.classList.remove('mo-count')} // exakt der Originaltext
  function run(c){
    const D=Math.min(1600,900+String(Math.round(c.val)).length*120);
    let t0=null;
    const tick=t=>{
      if(t0===null) t0=t;
      const p=Math.min(1,(t-t0)/D),e=1-Math.pow(1-p,3); // ease-out
      if(p<1&&!mq.matches){c.vis.textContent=c.pre+c.nf.format(c.val*e)+c.post;requestAnimationFrame(tick)}
      else finish(c);
    };
    requestAnimationFrame(tick);
  }
  const co=new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(!e.isIntersecting) return;co.unobserve(e.target);const c=counters.find(k=>k.el===e.target);if(c) run(c)});
  },{threshold:.6});
  counters.forEach(c=>{if(!inView(c.el)){prep(c);co.observe(c.el)}});

  root.classList.add('mo');

  // Nutzer schaltet reduzierte Bewegung live ein: alles sofort zeigen
  mq.addEventListener&&mq.addEventListener('change',e=>{
    if(!e.matches) return;
    ro.disconnect();co.disconnect();
    items.forEach(done);
    counters.forEach(c=>{if(c.vis) finish(c)});
    root.classList.remove('mo');
  });
})();

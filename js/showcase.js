"use strict";
// Showcase-Tabs für #workflow und #zielgruppen.
// Tabs nach WAI-ARIA (Pfeiltasten, Pos1, Ende, automatische Aktivierung).
// Optionaler Selbstlauf (data-sc-auto): Takt kommt aus der CSS-Animation "sc-run" des Fortschrittsbalkens.
// Pausiert bei Hover, Fokus, außerhalb des Sichtbereichs, verstecktem Tab, per Knopf und bei reduzierter Bewegung.
(function(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const KEY='sc-flow-paused';
  const store={
    get(){try{return sessionStorage.getItem(KEY)==='1'}catch(e){return false}},
    set(v){try{sessionStorage.setItem(KEY,v?'1':'0')}catch(e){}}
  };

  function init(root){
    const list=root.querySelector('[role="tablist"]');
    const tabs=Array.from(list.querySelectorAll('[role="tab"]'));
    const panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
    if(!tabs.length||panels.some(p=>!p))return;
    let cur=0;

    function select(i,focus){
      cur=(i+tabs.length)%tabs.length;
      tabs.forEach((t,k)=>{
        const on=k===cur;
        t.setAttribute('aria-selected',on?'true':'false');
        t.tabIndex=on?0:-1;
        panels[k].hidden=!on;
      });
      if(focus)tabs[cur].focus();
    }

    root.classList.add('sc-js');
    select(Math.max(0,tabs.findIndex(t=>t.getAttribute('aria-selected')==='true')),false);

    // Selbstlauf
    const auto=root.hasAttribute('data-sc-auto');
    const section=root.closest('section');
    const btn=auto&&section?section.querySelector('[data-sc-play]'):null;
    const btnTxt=btn?btn.querySelector('[data-sc-play-txt]'):null;
    const holds=new Set();
    const sync=()=>root.classList.toggle('sc-hold',holds.size>0);
    const hold=(why,on)=>{on?holds.add(why):holds.delete(why);sync()};

    function setUser(paused,remember){
      hold('user',paused);
      if(remember)store.set(paused);
      if(btn){
        btn.toggleAttribute('data-paused',paused);
        btn.setAttribute('aria-label',paused?'Abspielen, automatischer Wechsel der Stationen':'Pause, automatischer Wechsel der Stationen');
        if(btnTxt)btnTxt.textContent=paused?'Abspielen':'Pause';
      }
    }

    function applyMotion(){
      const on=auto&&!reduce.matches;
      root.classList.toggle('sc-auto',on);
      if(btn)btn.hidden=!on;
    }

    if(auto){
      applyMotion();
      if(reduce.addEventListener)reduce.addEventListener('change',applyMotion);
      setUser(store.get(),false);
      if(btn)btn.addEventListener('click',()=>setUser(!holds.has('user'),true));

      root.addEventListener('animationend',e=>{
        if(e.animationName==='sc-run'&&root.classList.contains('sc-auto')&&!holds.size)select(cur+1,false);
      });
      root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold('hover',true)});
      root.addEventListener('pointerleave',()=>hold('hover',false));
      root.addEventListener('focusin',()=>hold('focus',true));
      root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget))hold('focus',false)});
      document.addEventListener('visibilitychange',()=>hold('page',document.hidden));
      if('IntersectionObserver' in window){
        hold('view',true);
        new IntersectionObserver(en=>hold('view',!en[0].isIntersecting),{threshold:.35}).observe(root);
      }
    }

    // Bedienung: wer selbst wählt, stoppt den Selbstlauf
    const manual=(i,focus)=>{select(i,focus);if(auto&&!holds.has('user'))setUser(true,false)};
    tabs.forEach((t,k)=>t.addEventListener('click',()=>manual(k,false)));
    list.addEventListener('keydown',e=>{
      let i=null;
      switch(e.key){
        case 'ArrowRight':case 'ArrowDown':i=cur+1;break;
        case 'ArrowLeft':case 'ArrowUp':i=cur-1;break;
        case 'Home':i=0;break;
        case 'End':i=tabs.length-1;break;
        default:return;
      }
      e.preventDefault();
      manual(i,true);
    });
  }

  document.querySelectorAll('[data-sc-tabs]').forEach(init);
})();

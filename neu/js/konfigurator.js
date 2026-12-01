"use strict";
// Projekt-Anfrage-Assistent: fünf Schritte, Versand als mailto wie das Kontaktformular
(function(){
  const root=document.getElementById('kf');
  const form=document.getElementById('kfForm');
  if(!root||!form) return;

  const N=5;
  const panels=Array.from(form.querySelectorAll('[data-kf-step]'));
  const dots=Array.from(form.querySelectorAll('[data-kf-dot]'));
  const btnBack=document.getElementById('kfBack');
  const btnNext=document.getElementById('kfNext');
  const btnSend=document.getElementById('kfSend');
  const nowEl=document.getElementById('kf-now');
  const reviewEl=document.getElementById('kf-review');
  const sideEl=document.getElementById('kf-side');
  const still=matchMedia('(prefers-reduced-motion:reduce)');
  const EMPTY='noch nicht gewählt';
  let step=1;

  root.classList.add('kf-js');

  const one=v=>String(v||'').replace(/[\r\n]+/g,' ').trim();

  function read(){
    const f=new FormData(form);
    const stufe=one(f.get('flaeche'));
    const genau=one(f.get('flaeche_genau')).replace(/[^0-9.,\s]/g,'').trim();
    let flaeche=stufe==='noch unbekannt'?'noch unbekannt':stufe;
    if(genau) flaeche='ca. '+genau+' m²'+(stufe&&stufe!=='noch unbekannt'?' (Bereich '+stufe+')':'');
    return {
      objekt:one(f.get('objekt')),
      flaeche:flaeche,
      ergebnis:one(f.get('ergebnis')),
      zusatz:f.getAll('zusatz').map(one).join(', '),
      detail:one(f.get('detail')),
      termin:one(f.get('termin')),
      name:one(f.get('name')),
      firma:one(f.get('firma')),
      email:one(f.get('email')),
      tel:one(f.get('tel')),
      ort:one(f.get('ort')),
      nachricht:String(f.get('nachricht')||'').trim()
    };
  }

  // Zeilen der Zusammenfassung: Bezeichnung, Feld, Schritt
  const ROWS=[
    ['Objektart','objekt',1],
    ['Fläche','flaeche',2],
    ['Ergebnis','ergebnis',3],
    ['Zusätze','zusatz',4],
    ['Detailgrad','detail',4],
    ['Zeitrahmen','termin',4]
  ];

  function render(){
    const d=read();
    reviewEl.textContent='';sideEl.textContent='';
    ROWS.forEach(([label,key,s])=>{
      const val=d[key];
      // Seitenleiste
      const sdt=document.createElement('dt');sdt.textContent=label;
      const sdd=document.createElement('dd');sdd.textContent=val||EMPTY;
      if(!val) sdd.className='kf-empty';
      sideEl.append(sdt,sdd);
      // Zusammenfassung in Schritt 5
      const wrap=document.createElement('div');wrap.className='kf-dl-row';
      const dt=document.createElement('dt');dt.textContent=label;
      const dd=document.createElement('dd');
      const txt=document.createElement('span');txt.textContent=val||'keine Angabe';
      if(!val) txt.className='kf-empty';
      const edit=document.createElement('button');
      edit.type='button';edit.className='kf-edit';edit.dataset.kfGo=String(s);
      edit.textContent='Ändern';
      const sr=document.createElement('span');sr.className='kf-sr';sr.textContent=': '+label;
      edit.append(sr);
      dd.append(txt,edit);wrap.append(dt,dd);reviewEl.append(wrap);
    });
  }

  function setError(n,msg,fields){
    const el=document.getElementById('kf-err-'+n);
    if(el) el.textContent=msg||'';
    const panel=panels[n-1];
    panel.querySelectorAll('[aria-invalid]').forEach(i=>i.removeAttribute('aria-invalid'));
    (fields||[]).forEach(i=>i.setAttribute('aria-invalid','true'));
  }

  function validate(n){
    const d=read();
    const panel=panels[n-1];
    if(n===1&&!d.objekt){
      const r=Array.from(panel.querySelectorAll('input[name="objekt"]'));
      setError(1,'Bitte wählen Sie eine Objektart.',r);return r[0];
    }
    if(n===2&&!d.flaeche){
      const r=Array.from(panel.querySelectorAll('input[name="flaeche"]'));
      setError(2,'Bitte wählen Sie einen Bereich oder „Weiß ich noch nicht“.',r);return r[0];
    }
    if(n===3&&!d.ergebnis){
      const r=Array.from(panel.querySelectorAll('input[name="ergebnis"]'));
      setError(3,'Bitte wählen Sie ein Ergebnis oder „Noch offen“.',r);return r[0];
    }
    if(n===5){
      const name=form.elements.name,mail=form.elements.email,bad=[];
      if(!d.name) bad.push(name);
      if(!d.email||!mail.checkValidity()) bad.push(mail);
      if(bad.length){
        const msg=!d.name&&bad.length===2?'Bitte geben Sie Ihren Namen und eine gültige E-Mail-Adresse an.':
          !d.name?'Bitte geben Sie Ihren Namen an.':'Bitte geben Sie eine gültige E-Mail-Adresse an.';
        setError(5,msg,bad);return bad[0];
      }
    }
    setError(n,'');
    return null;
  }

  function show(n,focus){
    step=Math.max(1,Math.min(N,n));
    root.dataset.step=String(step);
    panels.forEach((p,i)=>{
      const on=i+1===step;
      p.hidden=!on;
      p.classList.remove('kf-enter');
      if(on&&!still.matches){void p.offsetWidth;p.classList.add('kf-enter')}
    });
    dots.forEach((d,i)=>{
      if(i+1===step) d.setAttribute('aria-current','step'); else d.removeAttribute('aria-current');
      d.classList.toggle('kf-done',i+1<step);
    });
    nowEl.textContent=String(step);
    btnBack.hidden=step===1;
    btnNext.hidden=step===N;
    btnSend.hidden=step!==N;
    if(step===N) render();
    if(focus){
      const lg=panels[step-1].querySelector('.kf-legend');
      if(lg) lg.focus({preventScroll:true});
      const top=form.getBoundingClientRect().top;
      if(top<0||top>innerHeight*.6) form.scrollIntoView({block:'start',behavior:still.matches?'auto':'smooth'});
    }
  }

  function next(){
    const bad=validate(step);
    if(bad){bad.focus();return}
    show(step+1,true);
  }

  btnNext.addEventListener('click',next);
  btnBack.addEventListener('click',()=>show(step-1,true));

  reviewEl.addEventListener('click',e=>{
    const b=e.target.closest('[data-kf-go]');
    if(b) show(parseInt(b.dataset.kfGo,10),true);
  });

  form.addEventListener('change',e=>{
    render();
    const p=e.target.closest('[data-kf-step]');
    if(p&&p.querySelector('[aria-invalid]')){
      const n=parseInt(p.dataset.kfStep,10);
      if(!validate(n)) setError(n,'');
    }
  });
  form.addEventListener('input',e=>{
    if(e.target.name==='flaeche_genau') render();
    if(e.target.getAttribute('aria-invalid')==='true') validate(step);
  });

  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(step<N){next();return}
    for(let n=1;n<=N;n++){
      const bad=validate(n);
      if(bad){show(n,true);bad.focus();return}
    }
    const d=read();
    const line=(k,v)=>k+': '+(v||'keine Angabe');
    const body=[
      'Projektanfrage über den Anfrage-Assistenten auf digitalevermessung.de','',
      line('Objektart',d.objekt),
      line('Fläche',d.flaeche),
      line('Ergebnis',d.ergebnis),
      line('Zusätze',d.zusatz),
      line('Detailgrad',d.detail),
      line('Zeitrahmen',d.termin),
      line('Ort des Objekts',d.ort),'',
      line('Name',d.name),
      line('Unternehmen',d.firma),
      line('E-Mail',d.email),
      line('Telefon',d.tel),'',
      'Nachricht:',d.nachricht||'keine Angabe'
    ].join('\n');
    const subject='Projektanfrage: '+d.objekt+', '+d.ergebnis;
    location.href='mailto:info@digitalevermessung.de?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  });

  render();
  show(1,false);
})();
